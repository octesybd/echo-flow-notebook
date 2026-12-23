import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  MessageSquare,
  Plus,
  Snowflake,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import {
  buildAnnualHabitMosaic,
  computeBestHabitStreak,
  computeHabitCompletionRate,
  computeHabitStreak,
  describeHabitSchedule,
  formatHabitDayKey,
  HABIT_COLORS,
  isHabitScheduledOnDate,
  WEEKDAY_SHORT,
  type HabitFrequency,
  type HabitStore,
} from "../lib/habits";

interface HabitTrackerViewProps {
  habitStore: HabitStore;
  onToggleHabit: (dayKey: string, habitId: string) => void;
  onAddHabit: (
    label: string,
    colorHex: string,
    schedule?: {
      frequency: HabitFrequency;
      weeklyTarget?: number;
      weekdays?: number[];
    },
  ) => void;
  onDeleteHabit: (habitId: string) => void;
  onToggleFreeze?: (dayKey: string, habitId: string) => void;
  onSetHabitNote?: (dayKey: string, habitId: string, text: string) => void;
  onSetReminderTime?: (habitId: string, hhmm: string) => void;
  quietHoursActive?: boolean;
  onOpenCalendar?: () => void;
}

export function HabitTrackerView({
  habitStore,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
  onToggleFreeze,
  onSetHabitNote,
  onSetReminderTime,
  quietHoursActive = false,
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
  const [newFreq, setNewFreq] = useState<HabitFrequency>("daily");
  const [weeklyTarget, setWeeklyTarget] = useState(4);
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1, 3, 5]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [mosaicHabitFilter, setMosaicHabitFilter] = useState<string>("all");
  const [activeNoteCell, setActiveNoteCell] = useState<{
    dayKey: string;
    habitId: string;
    label: string;
    dateLabel: string;
  } | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  const freezeTokens = habitStore.freezeTokens ?? 3;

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

  // 53-week GitHub-style Annual Habit Mosaic
  const annualMosaic = useMemo(
    () =>
      buildAnnualHabitMosaic(
        habitStore,
        mosaicHabitFilter === "all" ? null : mosaicHabitFilter,
        today,
      ),
    [habitStore, mosaicHabitFilter, today],
  );

  const summary = useMemo(() => {
    const total = habitStore.habits.length;
    const todayDoneSet = new Set(habitStore.completions[todayKey] ?? []);
    const scheduledToday = habitStore.habits.filter((h) =>
      isHabitScheduledOnDate(h, today),
    );
    const completedToday = scheduledToday.filter((h) =>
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

    return {
      total,
      scheduledToday: scheduledToday.length,
      completedToday,
      bestCurrentStreak,
      avg30DayRate,
    };
  }, [habitStore, today, todayKey]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newLabel.trim();
    if (!clean) return;
    onAddHabit(clean, newColor, {
      frequency: newFreq,
      weeklyTarget: newFreq === "weekly_target" ? weeklyTarget : undefined,
      weekdays: newFreq === "weekdays" ? selectedWeekdays : undefined,
    });
    setNewLabel("");
    setNewColor(
      HABIT_COLORS[(habitStore.habits.length + 1) % HABIT_COLORS.length],
    );
  };

  const toggleWeekday = (wd: number) => {
    setSelectedWeekdays((prev) =>
      prev.includes(wd)
        ? prev.length > 1
          ? prev.filter((x) => x !== wd)
          : prev
        : [...prev, wd].sort((a, b) => a - b),
    );
  };

  const openNoteEditor = (
    dayKey: string,
    habitId: string,
    label: string,
    dateLabel: string,
  ) => {
    const existing = habitStore.notes?.[dayKey]?.[habitId] ?? "";
    setNoteDraft(existing);
    setActiveNoteCell({ dayKey, habitId, label, dateLabel });
  };

  const saveNoteDraft = () => {
    if (!activeNoteCell || !onSetHabitNote) {
      setActiveNoteCell(null);
      return;
    }
    onSetHabitNote(activeNoteCell.dayKey, activeNoteCell.habitId, noteDraft);
    setActiveNoteCell(null);
  };

  const todayPct =
    summary.scheduledToday > 0
      ? Math.round((summary.completedToday / summary.scheduledToday) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Overview Metrics + Flexible Habit Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-2">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4]">
              Today
            </div>
            <div
              className="text-2xl font-semibold tabular-nums"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {summary.completedToday}/{summary.scheduledToday}
            </div>
            <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[var(--echo-accent)] transition-all duration-300"
                style={{ width: `${todayPct}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-2">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4]">
              Best Run
            </div>
            <div className="flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-[var(--echo-accent)] shrink-0" />
              <div
                className="text-2xl font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {summary.bestCurrentStreak}
              </div>
            </div>
            <div className="text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
              Active streak
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-2">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4]">
              30-Day
            </div>
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-emerald-500 shrink-0" />
              <div
                className="text-2xl font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {summary.avg30DayRate}%
              </div>
            </div>
            <div className="text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
              Consistency
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-2">
            <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4]">
              Rest Tokens
            </div>
            <div className="flex items-center gap-1.5">
              <Snowflake className="h-4 w-4 text-sky-400 shrink-0" />
              <div
                className="text-2xl font-semibold tabular-nums"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {freezeTokens}
              </div>
            </div>
            <div className="text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
              Streak freezes
            </div>
          </div>
        </div>

        {/* Flexible Habit Builder */}
        <form
          onSubmit={handleAddSubmit}
          className="lg:col-span-6 p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#141821]/75 flex flex-col justify-between gap-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">Add Flexible Habit</span>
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
                      : "opacity-70 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              id="new-habit-input"
              type="text"
              maxLength={40}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Gym, Spanish, Evening Walk…"
              className="flex-1 min-w-[160px] px-3 py-2 rounded-xl text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#181C26] focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
            />
            <select
              value={newFreq}
              onChange={(e) => setNewFreq(e.target.value as HabitFrequency)}
              aria-label="Habit frequency"
              className="px-2.5 py-2 rounded-xl text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#181C26] focus:outline-none cursor-pointer"
            >
              <option value="daily">Daily</option>
              <option value="weekly_target">X times / week</option>
              <option value="weekdays">Specific days</option>
            </select>
            <button
              type="submit"
              disabled={!newLabel.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>

          {newFreq === "weekly_target" && (
            <div className="flex items-center gap-2 text-[11px] text-[#6B7280] dark:text-[#98A0AE]">
              <span>Weekly goal:</span>
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setWeeklyTarget(n)}
                  className={`px-2 py-0.5 rounded-md border font-mono cursor-pointer ${
                    weeklyTarget === n
                      ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/15 text-[#14161A] dark:text-white font-semibold"
                      : "border-black/10 dark:border-white/12"
                  }`}
                >
                  {n}×
                </button>
              ))}
            </div>
          )}

          {newFreq === "weekdays" && (
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              {WEEKDAY_SHORT.map((lbl, idx) => {
                const active = selectedWeekdays.includes(idx);
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => toggleWeekday(idx)}
                    className={`px-2 py-0.5 rounded-md border cursor-pointer ${
                      active
                        ? "border-[var(--echo-accent)] bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-semibold"
                        : "border-black/10 dark:border-white/12 text-[#6B7280] dark:text-[#98A0AE]"
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>
          )}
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
              Tap a cell to check off. Tap the note icon below any day to log
              progress or freeze a rest day.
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

        {/* Inline Micro-log / Rest Day editor bar */}
        {activeNoteCell && (
          <div className="rounded-xl border border-[var(--echo-accent)]/40 bg-[var(--echo-accent)]/[0.06] p-3 flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[200px] space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span>
                  {activeNoteCell.label} · {activeNoteCell.dateLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveNoteCell(null)}
                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                autoFocus
                maxLength={200}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveNoteDraft();
                  if (e.key === "Escape") setActiveNoteCell(null);
                }}
                placeholder="Micro-log: e.g. '3.2 km run' or 'Skipped — travel day'"
                className="w-full px-3 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#161A24] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {onToggleFreeze && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleFreeze(
                      activeNoteCell.dayKey,
                      activeNoteCell.habitId,
                    );
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-sky-400/50 text-sky-600 dark:text-sky-300 hover:bg-sky-500/12 cursor-pointer whitespace-nowrap"
                >
                  <Snowflake className="h-3.5 w-3.5" />
                  <span>
                    {(
                      habitStore.frozenDays?.[activeNoteCell.dayKey] ?? []
                    ).includes(activeNoteCell.habitId)
                      ? "Unfreeze"
                      : "Rest Day"}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={saveNoteDraft}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer whitespace-nowrap"
              >
                Save Log
              </button>
            </div>
          </div>
        )}

        {habitStore.habits.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium">No habits tracked yet</p>
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
              Use the &ldquo;Add Flexible Habit&rdquo; box above to create your
              first routine.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="grid grid-cols-[minmax(190px,1.6fr)_repeat(7,minmax(46px,1fr))_112px_40px] gap-2 items-center pb-2.5 border-b border-black/8 dark:border-white/8 text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4]">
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
                  const isWeekly = h.frequency === "weekly_target";
                  const scheduleLabel = describeHabitSchedule(h);

                  return (
                    <div
                      key={h.id}
                      className="grid grid-cols-[minmax(190px,1.6fr)_repeat(7,minmax(46px,1fr))_112px_40px] gap-2 items-center py-3"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleHabit(todayKey, h.id)}
                        className="flex items-start gap-2.5 min-w-0 text-left cursor-pointer group"
                      >
                        <span
                          className="h-3 w-3 rounded-sm shrink-0 mt-1"
                          style={{ backgroundColor: h.colorHex }}
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium truncate group-hover:underline">
                            {h.label}
                          </span>
                          <span className="block text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
                            {scheduleLabel}
                          </span>
                          {onSetReminderTime && (
                            <span
                              className="mt-1 inline-flex items-center gap-1 text-[10px] opacity-75"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="time"
                                value={h.reminderTime ?? ""}
                                onChange={(e) =>
                                  onSetReminderTime(h.id, e.target.value)
                                }
                                title={
                                  quietHoursActive
                                    ? "Daily reminder time (currently paused by Quiet Hours)"
                                    : "Daily habit reminder (respects Quiet Hours & Focus DND)"
                                }
                                className="bg-transparent border border-black/10 dark:border-white/10 rounded px-1 py-0.5 text-[10px] outline-none"
                              />
                              {quietHoursActive && h.reminderTime && (
                                <span className="text-amber-500 font-medium">
                                  DND
                                </span>
                              )}
                            </span>
                          )}
                        </span>
                      </button>

                      {weekDays.map((wd) => {
                        const done = (
                          habitStore.completions[wd.key] ?? []
                        ).includes(h.id);
                        const frozen = (
                          habitStore.frozenDays?.[wd.key] ?? []
                        ).includes(h.id);
                        const scheduled = isHabitScheduledOnDate(h, wd.date);
                        const microNote = habitStore.notes?.[wd.key]?.[h.id];
                        return (
                          <div
                            key={wd.key}
                            className="flex flex-col items-center gap-0.5"
                          >
                            <button
                              type="button"
                              disabled={wd.isFuture}
                              onClick={() => onToggleHabit(wd.key, h.id)}
                              title={
                                microNote ||
                                (frozen
                                  ? "Rest day (streak frozen)"
                                  : undefined)
                              }
                              aria-label={`${h.label} on ${wd.date.toDateString()}: ${done ? "completed" : frozen ? "rest day" : "not completed"}`}
                              className={`relative h-9 w-9 rounded-xl border flex items-center justify-center transition-all ${
                                wd.isFuture
                                  ? "opacity-20 border-black/8 dark:border-white/8 cursor-default"
                                  : done
                                    ? "border-transparent text-white shadow-xs cursor-pointer active:scale-95"
                                    : frozen
                                      ? "border-sky-400/60 bg-sky-500/15 text-sky-400 cursor-pointer active:scale-95"
                                      : !scheduled
                                        ? "border-dashed border-black/10 dark:border-white/10 opacity-45 hover:opacity-80 cursor-pointer"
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
                              {done ? (
                                <Check className="h-4 w-4 stroke-[2.5]" />
                              ) : frozen ? (
                                <Snowflake className="h-3.5 w-3.5" />
                              ) : null}
                            </button>
                            {!wd.isFuture &&
                              (onSetHabitNote || onToggleFreeze) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openNoteEditor(
                                      wd.key,
                                      h.id,
                                      h.label,
                                      wd.date.toLocaleDateString(undefined, {
                                        weekday: "short",
                                        month: "short",
                                        day: "numeric",
                                      }),
                                    )
                                  }
                                  aria-label={`Log note for ${h.label} on ${wd.key}`}
                                  className={`p-0.5 rounded transition-opacity cursor-pointer ${
                                    microNote
                                      ? "text-[var(--echo-accent)] opacity-100"
                                      : "opacity-25 hover:opacity-80"
                                  }`}
                                >
                                  <MessageSquare className="h-2.5 w-2.5" />
                                </button>
                              )}
                          </div>
                        );
                      })}

                      <div className="text-right tabular-nums leading-tight">
                        <div className="text-xs font-semibold">
                          {streak}
                          {isWeekly ? "w" : "d"}{" "}
                          <span className="font-normal text-[#6B7280] dark:text-[#8E96A4]">
                            (best {best}d)
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[#6B7280] dark:text-[#8E96A4]">
                          {rate}% 30d
                        </div>
                      </div>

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

      {/* 1-Year GitHub-Style Annual Habit Mosaic */}
      <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[var(--echo-accent)]" />
            <h3 className="text-sm font-semibold tracking-tight">
              Annual Habit Mosaic (53 Weeks)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={mosaicHabitFilter}
              onChange={(e) => setMosaicHabitFilter(e.target.value)}
              aria-label="Filter annual mosaic by habit"
              className="px-2.5 py-1 rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#161A22] text-xs cursor-pointer"
            >
              <option value="all">All habits combined</option>
              {habitStore.habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.label}
                </option>
              ))}
            </select>

            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CalendarDays className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                <span>Calendar &amp; Agenda</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-[3px]">
            {annualMosaic.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-[3px]">
                {week.map((cell) => {
                  const ratio = cell.total > 0 ? cell.count / cell.total : 0;
                  const title = `${cell.date.toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}: ${cell.count}/${cell.total}${cell.frozen ? " (rest day)" : ""}${cell.hasNote ? " • has note" : ""}`;

                  const activeHabitColor =
                    mosaicHabitFilter !== "all"
                      ? (habitStore.habits.find(
                          (h) => h.id === mosaicHabitFilter,
                        )?.colorHex ?? "var(--echo-accent)")
                      : "var(--echo-accent)";

                  return (
                    <span
                      key={cell.key}
                      title={title}
                      className={`h-[11px] w-[11px] rounded-[2px] ${
                        cell.count === 0
                          ? cell.frozen
                            ? "bg-sky-400/35"
                            : "bg-black/8 dark:bg-white/10"
                          : ""
                      }`}
                      style={
                        cell.count > 0
                          ? {
                              backgroundColor: activeHabitColor,
                              opacity: Math.max(0.32, Math.min(1, ratio)),
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
          <span>52 weeks ago</span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-sky-400/35 inline-block" />{" "}
              Rest day
            </span>
            <span>Less</span>
            <span className="inline-flex gap-0.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-black/8 dark:bg-white/10" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--echo-accent)] opacity-35" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--echo-accent)] opacity-65" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--echo-accent)]" />
            </span>
            <span>More</span>
          </span>
        </div>
      </div>
    </div>
  );
}
