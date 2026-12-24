import { useMemo } from "react";
import {
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  Flame,
  GraduationCap,
  Headphones,
  Plus,
  SunMedium,
  Timer,
} from "lucide-react";
import type { FocusLogEntry, Note } from "../types";
import {
  computeHabitStreak,
  formatHabitDayKey,
  isHabitScheduledOnDate,
  type HabitStore,
} from "../lib/habits";
import { extractFlashcardsFromNotes } from "../lib/flashcards";
import { getSrsSummary } from "../lib/spacedRepetition";

interface DailyBriefViewProps {
  displayName: string;
  notes: Note[];
  decryptedMap: Record<string, string>;
  habitStore: HabitStore;
  focusLog: FocusLogEntry[];
  todayWords: number;
  dailyWordGoal: number;
  onToggleHabit: (dayKey: string, habitId: string) => void;
  onToggleTaskDone: (note: Note) => void;
  onOpenNote: (note: Note) => void;
  onOpenFlashcards: () => void;
  onOpenFocus: () => void;
  onNewNote: () => void;
}

export function DailyBriefView({
  displayName,
  notes,
  decryptedMap,
  habitStore,
  focusLog,
  todayWords,
  dailyWordGoal,
  onToggleHabit,
  onToggleTaskDone,
  onOpenNote,
  onOpenFlashcards,
  onOpenFocus,
  onNewNote,
}: DailyBriefViewProps) {
  const now = useMemo(() => new Date(), []);
  const todayKey = formatHabitDayKey(now);
  const startOfToday = useMemo(() => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, [now]);
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000;

  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 17
        ? "Good afternoon"
        : "Good evening";

  const summary = useMemo(() => {
    const live = notes.filter((n) => !n.deletedAt && !n.archived);
    const dueTodayTasks = live
      .filter(
        (n) =>
          !n.reminderDone &&
          typeof n.dueAt === "number" &&
          n.dueAt < endOfToday,
      )
      .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0))
      .slice(0, 8);

    const doneIds = new Set(habitStore.completions[todayKey] ?? []);
    const scheduledHabits = habitStore.habits.filter((h) =>
      isHabitScheduledOnDate(h, now),
    );
    const habitsDoneCount = scheduledHabits.filter((h) =>
      doneIds.has(h.id),
    ).length;

    const todayFocusMins = focusLog
      .filter((e) => e.completedAt >= startOfToday)
      .reduce((acc, e) => acc + e.minutes, 0);

    const cards = extractFlashcardsFromNotes(live, decryptedMap);
    const srs = getSrsSummary(cards);

    const recentNotes = live
      .slice()
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 5);

    return {
      dueTodayTasks,
      doneIds,
      scheduledHabits,
      habitsDoneCount,
      todayFocusMins,
      dueFlashcards: srs.dueCount,
      totalFlashcards: cards.length,
      recentNotes,
    };
  }, [
    notes,
    decryptedMap,
    habitStore,
    focusLog,
    todayKey,
    now,
    startOfToday,
    endOfToday,
  ]);

  const wordPct = Math.min(
    100,
    Math.round((todayWords / Math.max(1, dailyWordGoal)) * 100),
  );
  const focusGoalMins = 90;
  const focusPct = Math.min(
    100,
    Math.round((summary.todayFocusMins / focusGoalMins) * 100),
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-2">
      {/* Calm Greeting Header */}
      <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#12161E] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E5A235]">
            <SunMedium className="h-4 w-4" />
            <span>
              {now.toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </span>
          </div>
          <h2
            className="text-2xl font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {greeting}
            {displayName ? `, ${displayName}` : ""}.
          </h2>
          <p className="text-sm text-[#6B7280] dark:text-[#8E96A4]">
            {summary.dueTodayTasks.length} task
            {summary.dueTodayTasks.length === 1 ? "" : "s"} due ·{" "}
            {summary.dueFlashcards} card{summary.dueFlashcards === 1 ? "" : "s"}{" "}
            to review · {summary.habitsDoneCount}/
            {summary.scheduledHabits.length} habits checked
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenFocus}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
          >
            <Headphones className="h-3.5 w-3.5 text-[#E5A235]" />
            Start Focus
          </button>
          <button
            type="button"
            onClick={onNewNote}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Note
          </button>
        </div>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#12161E] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#8E96A4]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Timer className="h-3.5 w-3.5 text-[#E5A235]" />
              Focus Goal
            </span>
            <span className="tabular-nums font-semibold">
              {summary.todayFocusMins}/{focusGoalMins}m
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#E5A235] transition-all"
              style={{ width: `${focusPct}%` }}
            />
          </div>
          <div className="text-[11px] opacity-60">
            Writing goal: {todayWords}/{dailyWordGoal}w ({wordPct}%)
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenFlashcards}
          className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#12161E] p-4 text-left hover:border-[#E5A235]/50 transition-colors cursor-pointer space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#8E96A4]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <GraduationCap className="h-3.5 w-3.5 text-emerald-500" />
              Flashcards Due
            </span>
            <span className="text-[11px] text-[#E5A235] font-semibold">
              Study →
            </span>
          </div>
          <div className="text-2xl font-semibold tabular-nums">
            {summary.dueFlashcards}
          </div>
          <div className="text-[11px] opacity-60">
            {summary.totalFlashcards} total active-recall cards
          </div>
        </button>

        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#12161E] p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#8E96A4]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Flame className="h-3.5 w-3.5 text-rose-400" />
              Habit Check-ins
            </span>
          </div>
          <div className="text-2xl font-semibold tabular-nums">
            {summary.habitsDoneCount}/{summary.scheduledHabits.length}
          </div>
          <div className="text-[11px] opacity-60">Scheduled for today</div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Tasks */}
        <section className="lg:col-span-7 rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#12161E] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold inline-flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#E5A235]" />
              Due Today &amp; Overdue
            </h3>
            <span className="text-xs opacity-60 tabular-nums">
              {summary.dueTodayTasks.length}
            </span>
          </div>

          {summary.dueTodayTasks.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#6B7280] dark:text-[#8E96A4] flex flex-col items-center gap-2">
              <CheckCircle2 className="h-6 w-6 text-emerald-500 opacity-80" />
              <span>
                All clear for today. Enjoy calm, uninterrupted writing.
              </span>
            </div>
          ) : (
            <div className="space-y-2">
              {summary.dueTodayTasks.map((task) => {
                const overdue =
                  typeof task.dueAt === "number" && task.dueAt < startOfToday;
                return (
                  <div
                    key={task.id}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-black/8 dark:border-white/8 hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTaskDone(task)}
                      aria-label="Mark task done"
                      className="h-5 w-5 rounded-md border border-black/20 dark:border-white/25 hover:border-emerald-500 flex items-center justify-center cursor-pointer shrink-0"
                    />
                    <button
                      type="button"
                      onClick={() => onOpenNote(task)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="text-xs font-semibold truncate">
                        {task.title || "Untitled Task"}
                      </div>
                      <div
                        className={`text-[10.5px] ${overdue ? "text-rose-500 font-medium" : "opacity-60"}`}
                      >
                        {overdue ? "Overdue · " : ""}
                        {task.dueAt
                          ? new Date(task.dueAt).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}{" "}
                        · {task.category}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Habits + Recent Notes */}
        <div className="lg:col-span-5 space-y-5">
          <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#12161E] p-5 space-y-3">
            <h3 className="text-sm font-semibold inline-flex items-center gap-2">
              <Flame className="h-4 w-4 text-rose-400" />
              Today&apos;s Habits
            </h3>
            <div className="space-y-2">
              {summary.scheduledHabits.map((h) => {
                const done = summary.doneIds.has(h.id);
                const streak = computeHabitStreak(habitStore, h.id, now);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onToggleHabit(todayKey, h.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                      done
                        ? "border-emerald-500/35 bg-emerald-500/10"
                        : "border-black/8 dark:border-white/8 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-4.5 w-4.5 rounded-md flex items-center justify-center border shrink-0"
                        style={{
                          borderColor: done ? "#10b981" : h.colorHex,
                          backgroundColor: done ? "#10b981" : "transparent",
                        }}
                      >
                        {done && <Check className="h-3 w-3 text-white" />}
                      </span>
                      <span
                        className={`text-xs font-medium truncate ${done ? "line-through opacity-70" : ""}`}
                      >
                        {h.label}
                      </span>
                    </span>
                    <span className="text-[10.5px] opacity-65 tabular-nums shrink-0">
                      {streak}d
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#12161E] p-5 space-y-2.5">
            <h3 className="text-sm font-semibold inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#4F86E8]" />
              Pick Up Where You Left Off
            </h3>
            <div className="space-y-1.5">
              {summary.recentNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onOpenNote(n)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  <span className="text-xs font-medium truncate">
                    {n.title || "Untitled"}
                  </span>
                  <span className="text-[10.5px] opacity-55 shrink-0">
                    {n.category}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
