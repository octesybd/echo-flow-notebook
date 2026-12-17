import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Trash2,
  Trophy,
} from "lucide-react";
import {
  computeBestHabitStreak,
  computeHabitCompletionRate,
  computeHabitStreak,
  formatHabitDayKey,
  HABIT_COLORS,
  type HabitStore,
} from "../lib/habits";

interface HabitTrackerViewProps {
  habitStore: HabitStore;
  onToggleHabit: (dayKey: string, habitId: string) => void;
  onAddHabit: (label: string, colorHex: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onOpenCalendar?: () => void;
}

export function HabitTrackerView({
  habitStore,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
  onOpenCalendar,
}: HabitTrackerViewProps) {
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const todayKey = useMemo(() => formatHabitDayKey(today), [today]);

  const [weekOffset, setWeekOffset] = useState(0);
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState<string>(HABIT_COLORS[0]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Build 7-day rolling window ending at (today - weekOffset * 7 days)
  const weekDays = useMemo(() => {
    const end = new Date(today);
    end.setDate(end.getDate() - weekOffset * 7);
    const list: Array<{
      date: Date;
      key: string;
      shortDay: string;
      dayNum: number;
      isToday: boolean;
      isFuture: boolean;
    }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(end);
      d.setDate(end.getDate() - i);
      const key = formatHabitDayKey(d);
      list.push({
        date: d,
        key,
        shortDay: d.toLocaleDateString(undefined, { weekday: "short" }),
        dayNum: d.getDate(),
        isToday: key === todayKey,
        isFuture: d.getTime() > today.getTime(),
      });
    }
    return list;
  }, [today, todayKey, weekOffset]);

  // 12-week combined consistency matrix (last 84 days)
  const twelveWeekGrid = useMemo(() => {
    const totalHabits = Math.max(1, habitStore.habits.length);
    const weeks: Array<
      Array<{
        date: Date;
        key: string;
        doneCount: number;
        ratio: number;
        future: boolean;
      }>
    > = [];

    const currentSunday = new Date(today);
    currentSunday.setDate(currentSunday.getDate() - currentSunday.getDay());
    const start = new Date(currentSunday);
    start.setDate(start.getDate() - 11 * 7);

    for (let w = 0; w < 12; w += 1) {
      const col: Array<{
        date: Date;
        key: string;
        doneCount: number;
        ratio: number;
        future: boolean;
      }> = [];
      for (let d = 0; d < 7; d += 1) {
        const dt = new Date(start);
        dt.setDate(start.getDate() + w * 7 + d);
        const key = formatHabitDayKey(dt);
        const future = dt.getTime() > today.getTime();
        const doneCount = future
          ? 0
          : (habitStore.completions[key]?.length ?? 0);
        col.push({
          date: dt,
          key,
          doneCount,
          ratio: future ? 0 : Math.min(1, doneCount / totalHabits),
          future,
        });
      }
      weeks.push(col);
    }
    return weeks;
  }, [habitStore.completions, habitStore.habits.length, today]);

  const summary = useMemo(() => {
    const total = habitStore.habits.length;
    const todayDoneSet = new Set(habitStore.completions[todayKey] ?? []);
    const completedToday = habitStore.habits.filter((h) =>
      todayDoneSet.has(h.id),
    ).length;
    let bestCurrentStreak = 0;
    let avg30DayRate = 0;

    for (const h of habitStore.habits) {
      const cur = computeHabitStreak(habitStore, h.id, today);
      if (cur > bestCurrentStreak) bestCurrentStreak = cur;
      avg30DayRate += computeHabitCompletionRate(habitStore, h.id, 30, today);
    }
    if (total > 0) avg30DayRate = Math.round(avg30DayRate / total);

    return { total, completedToday, bestCurrentStreak, avg30DayRate };
  }, [habitStore, today, todayKey]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newLabel.trim();
    if (!clean) return;
    onAddHabit(clean, newColor);
    setNewLabel("");
    setNewColor(
      HABIT_COLORS[(habitStore.habits.length + 1) % HABIT_COLORS.length],
    );
  };

  const todayPct =
    summary.total > 0
      ? Math.round((summary.completedToday / summary.total) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Overview Metrics + Quick Add Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-2">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8E96A4]">
              Today&apos;s Completion
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <div
                className="text-2xl font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {summary.completedToday}/{summary.total}
              </div>
              <span className="text-xs font-mono tabular-nums text-[var(--echo-accent)]">
                {todayPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[var(--echo-accent)] transition-all duration-300"
                style={{ width: `${todayPct}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-2">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8E96A4]">
              Top Active Streak
            </div>
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-[var(--echo-accent)] shrink-0" />
              <div
                className="text-2xl font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {summary.bestCurrentStreak}d
              </div>
            </div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
              Consecutive active days
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-2">
            <div className="text-xs font-medium text-[#6B7280] dark:text-[#8E96A4]">
              30-Day Consistency
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-emerald-500 shrink-0" />
              <div
                className="text-2xl font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {summary.avg30DayRate}%
              </div>
            </div>
            <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
              Synced with Calendar heatmap
            </div>
          </div>
        </div>

        {/* Create New Daily Habit Card */}
        <form
          onSubmit={handleAddSubmit}
          className="lg:col-span-5 p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">Add Daily Habit</span>
            <div className="flex items-center gap-1.5">
              {HABIT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setNewColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`h-4 w-4 rounded-full transition-transform cursor-pointer ${
                    newColor === hex
                      ? "scale-125 ring-2 ring-offset-1 ring-current"
                      : "opacity-75 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="new-habit-input"
              type="text"
              maxLength={40}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Morning Walk, Meditate 10m…"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#181C26] focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
            />
            <button
              type="submit"
              disabled={!newLabel.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </div>

      {/* 7-Day Interactive Habit Matrix */}
      <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              className="text-base font-semibold tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Weekly Routine Matrix
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
              Tap any day cell to check off or update completions across
              Calendar &amp; Heatmap.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Previous 7 days"
              className="p-1.5 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={weekOffset === 0}
              onClick={() => setWeekOffset(0)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-45 cursor-pointer"
            >
              This Week
            </button>
            <button
              type="button"
              disabled={weekOffset === 0}
              onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
              aria-label="Next 7 days"
              className="p-1.5 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-45 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {habitStore.habits.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium">No habits tracked yet</p>
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
              Use the &ldquo;Add Daily Habit&rdquo; box above to create your
              first routine.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[560px]">
              {/* Column Headers */}
              <div className="grid grid-cols-[minmax(180px,1.6fr)_repeat(7,minmax(44px,1fr))_108px_40px] gap-2 items-center pb-2.5 border-b border-black/8 dark:border-white/8 text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4]">
                <div>Habit</div>
                {weekDays.map((wd) => (
                  <div
                    key={wd.key}
                    className={`text-center leading-tight ${
                      wd.isToday
                        ? "text-[var(--echo-accent)] font-semibold"
                        : ""
                    }`}
                  >
                    <div>{wd.shortDay}</div>
                    <div className="tabular-nums text-[10.5px] mt-0.5">
                      {wd.dayNum}
                    </div>
                  </div>
                ))}
                <div className="text-right">Streak · 30d</div>
                <div />
              </div>

              {/* Habit Rows */}
              <div className="divide-y divide-black/6 dark:divide-white/6">
                {habitStore.habits.map((h) => {
                  const streak = computeHabitStreak(habitStore, h.id, today);
                  const best = computeBestHabitStreak(habitStore, h.id);
                  const rate = computeHabitCompletionRate(
                    habitStore,
                    h.id,
                    30,
                    today,
                  );
                  const todayDone = (
                    habitStore.completions[todayKey] ?? []
                  ).includes(h.id);

                  return (
                    <div
                      key={h.id}
                      className="grid grid-cols-[minmax(180px,1.6fr)_repeat(7,minmax(44px,1fr))_108px_40px] gap-2 items-center py-3"
                    >
                      {/* Habit Title & Quick Today Toggle */}
                      <button
                        type="button"
                        onClick={() => onToggleHabit(todayKey, h.id)}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                      >
                        <span
                          className="h-3 w-3 rounded-sm shrink-0"
                          style={{ backgroundColor: h.colorHex }}
                        />
                        <span
                          className={`text-sm font-medium truncate group-hover:underline ${
                            todayDone ? "text-[#14161A] dark:text-white" : ""
                          }`}
                        >
                          {h.label}
                        </span>
                      </button>

                      {/* 7 Day Completion Checkboxes */}
                      {weekDays.map((wd) => {
                        const done = (
                          habitStore.completions[wd.key] ?? []
                        ).includes(h.id);
                        return (
                          <div key={wd.key} className="flex justify-center">
                            <button
                              type="button"
                              disabled={wd.isFuture}
                              onClick={() => onToggleHabit(wd.key, h.id)}
                              aria-label={`${h.label} on ${wd.date.toDateString()}: ${done ? "completed" : "not completed"}`}
                              className={`h-9 w-9 sm:h-9 sm:w-9 rounded-xl border flex items-center justify-center transition-all ${
                                wd.isFuture
                                  ? "opacity-25 border-black/8 dark:border-white/8 cursor-default"
                                  : done
                                    ? "border-transparent text-white shadow-xs cursor-pointer active:scale-95"
                                    : wd.isToday
                                      ? "border-[var(--echo-accent)]/50 bg-[var(--echo-accent)]/5 hover:bg-[var(--echo-accent)]/12 cursor-pointer active:scale-95"
                                      : "border-black/12 dark:border-white/12 hover:border-black/30 dark:hover:border-white/30 cursor-pointer active:scale-95"
                              }`}
                              style={
                                done
                                  ? { backgroundColor: h.colorHex }
                                  : undefined
                              }
                            >
                              {done && (
                                <Check className="h-4 w-4 stroke-[2.5]" />
                              )}
                            </button>
                          </div>
                        );
                      })}

                      {/* Streak & Rate */}
                      <div className="text-right tabular-nums leading-tight">
                        <div className="text-xs font-semibold">
                          {streak}d{" "}
                          <span className="font-normal text-[#6B7280] dark:text-[#8E96A4]">
                            (best {best}d)
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#6B7280] dark:text-[#8E96A4]">
                          {rate}% 30d
                        </div>
                      </div>

                      {/* Remove Action */}
                      <div className="flex justify-end">
                        {confirmDeleteId === h.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteHabit(h.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 rounded-md text-[10.5px] font-semibold bg-rose-600 text-white cursor-pointer"
                          >
                            Del
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(h.id)}
                            title={`Remove ${h.label}`}
                            aria-label={`Remove ${h.label}`}
                            className="p-2 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-rose-500/12 hover:text-rose-500 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 12-Week Habit Consistency Grid + Calendar Link */}
      <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[var(--echo-accent)]" />
            <h3 className="text-sm font-semibold tracking-tight">
              12-Week Habit Rhythm
            </h3>
          </div>
          <div className="overflow-x-auto pb-1">
            <div className="inline-flex gap-1.5">
              {twelveWeekGrid.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((cell) => (
                    <span
                      key={cell.key}
                      title={
                        cell.future
                          ? "Upcoming"
                          : `${cell.date.toLocaleDateString(undefined, {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                            })}: ${cell.doneCount} habits completed`
                      }
                      className={`h-3.5 w-3.5 rounded-[3px] ${
                        cell.future
                          ? "opacity-20 bg-black/6 dark:bg-white/6"
                          : cell.doneCount === 0
                            ? "bg-black/8 dark:bg-white/10"
                            : ""
                      }`}
                      style={
                        !cell.future && cell.doneCount > 0
                          ? {
                              backgroundColor: "var(--echo-accent)",
                              opacity: Math.max(0.3, Math.min(1, cell.ratio)),
                            }
                          : undefined
                      }
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {onOpenCalendar && (
          <button
            type="button"
            onClick={onOpenCalendar}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <CalendarDays className="h-4 w-4 text-[var(--echo-accent)]" />
            <span>View Full Calendar &amp; Time-Blocks</span>
          </button>
        )}
      </div>
    </div>
  );
}
