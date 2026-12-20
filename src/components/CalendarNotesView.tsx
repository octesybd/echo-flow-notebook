import { useMemo, useState } from "react";
import {
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  GripVertical,
  NotebookPen,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { CustomColorScheme, Note } from "../types";
import { resolvePalette } from "../lib/palettes";
import {
  computeHabitStreak,
  HABIT_COLORS,
  type HabitStore,
} from "../lib/habits";

interface CalendarNotesViewProps {
  notes: Note[];
  customPalettes: CustomColorScheme[];
  habitStore: HabitStore;
  onToggleHabit: (dayKey: string, habitId: string) => void;
  onAddHabit: (label: string, colorHex: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onSelectNote: (note: Note) => void;
  onOpenDailyNote: (date: Date) => void;
  onUpdateNote: (note: Note) => void;
  onNotify?: (msg: string) => void;
  isDark?: boolean;
}

const AGENDA_HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00 .. 22:00

function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatHourSlot(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

export function CalendarNotesView({
  notes,
  customPalettes,
  habitStore,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
  onSelectNote,
  onOpenDailyNote,
  onUpdateNote,
  onNotify,
}: CalendarNotesViewProps) {
  const today = useMemo(() => new Date(), []);
  const todayStr = dayKey(today);

  const [viewTab, setViewTab] = useState<"month" | "agenda">("month");
  const [cursorMonth, setCursorMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDayStr, setSelectedDayStr] = useState<string>(todayStr);

  // Habits add form state (store is lifted & synchronized with App.tsx)
  const [addingHabit, setAddingHabit] = useState(false);
  const [newHabitLabel, setNewHabitLabel] = useState("");

  // Time-Blocking Agenda state
  const [selectedTaskForBlock, setSelectedTaskForBlock] = useState<
    string | null
  >(null);
  const [dragOverHour, setDragOverHour] = useState<number | null>(null);

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();

  // Map YYYY-MM-DD -> reminders and activity notes
  const { dueByDay, updatedByDay } = useMemo(() => {
    const due = new Map<string, Note[]>();
    const upd = new Map<string, Note[]>();
    for (const n of notes) {
      if (n.deletedAt) continue;
      if (n.dueAt) {
        const dk = dayKey(new Date(n.dueAt));
        const arr = due.get(dk) ?? [];
        arr.push(n);
        due.set(dk, arr);
      }
      const uk = dayKey(new Date(n.updatedAt));
      const uArr = upd.get(uk) ?? [];
      uArr.push(n);
      upd.set(uk, uArr);
    }
    return { dueByDay: due, updatedByDay: upd };
  }, [notes]);

  // Project recurring daily/weekly time-blocks automatically onto the selected date
  const recurringForSelectedDay = useMemo(() => {
    const [sy, sm, sd] = selectedDayStr.split("-").map(Number);
    const selStart = new Date(sy, (sm || 1) - 1, sd || 1, 0, 0, 0, 0);
    const directIds = new Set(
      (dueByDay.get(selectedDayStr) ?? []).map((n) => n.id),
    );
    const extra: Note[] = [];
    for (const n of notes) {
      if (n.deletedAt || n.archived || !n.dueAt || directIds.has(n.id))
        continue;
      if (n.recurrence !== "daily" && n.recurrence !== "weekly") continue;
      const orig = new Date(n.dueAt);
      const origDay = new Date(
        orig.getFullYear(),
        orig.getMonth(),
        orig.getDate(),
        0,
        0,
        0,
        0,
      );
      if (selStart.getTime() <= origDay.getTime()) continue;
      if (n.recurrence === "daily" || selStart.getDay() === origDay.getDay()) {
        extra.push(n);
      }
    }
    return extra;
  }, [notes, dueByDay, selectedDayStr]);

  const cells = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const grid: Array<{ date: Date; inMonth: boolean }> = [];

    for (let i = firstWeekday - 1; i >= 0; i -= 1) {
      grid.push({
        date: new Date(year, month, -i),
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      grid.push({
        date: new Date(year, month, d),
        inMonth: true,
      });
    }
    while (grid.length % 7 !== 0) {
      const offset = grid.length - firstWeekday - daysInMonth + 1;
      grid.push({
        date: new Date(year, month + 1, offset),
        inMonth: false,
      });
    }
    return grid;
  }, [year, month]);

  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedDayStr.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }, [selectedDayStr]);

  const selectedDue = useMemo(
    () =>
      [
        ...(dueByDay.get(selectedDayStr) ?? []),
        ...recurringForSelectedDay,
      ].sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0)),
    [dueByDay, selectedDayStr, recurringForSelectedDay],
  );

  const selectedUpdated = (updatedByDay.get(selectedDayStr) ?? []).filter(
    (u) => !selectedDue.some((d) => d.id === u.id),
  );

  const selectedHabitsDone = useMemo(
    () => new Set(habitStore.completions[selectedDayStr] ?? []),
    [habitStore.completions, selectedDayStr],
  );

  // Unscheduled tasks / notes ready for time-blocking
  const unscheduledQueue = useMemo(() => {
    const candidates = notes.filter((n) => {
      if (
        n.deletedAt ||
        n.archived ||
        n.reminderDone ||
        n.boardStatus === "done"
      )
        return false;
      return !n.dueAt;
    });
    return candidates
      .sort((a, b) => {
        const aIsTask =
          a.boardStatus === "in_progress" ||
          a.boardStatus === "todo" ||
          a.tags.includes("todo") ||
          a.tags.includes("reminder") ||
          a.content.includes("- [ ]");
        const bIsTask =
          b.boardStatus === "in_progress" ||
          b.boardStatus === "todo" ||
          b.tags.includes("todo") ||
          b.tags.includes("reminder") ||
          b.content.includes("- [ ]");
        if (aIsTask !== bIsTask) return aIsTask ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      })
      .slice(0, 24);
  }, [notes, selectedDayStr]);

  const scheduledByHour = useMemo(() => {
    const map = new Map<number, Note[]>();
    const offHours: Note[] = [];
    for (const n of selectedDue) {
      if (!n.dueAt) continue;
      const h = new Date(n.dueAt).getHours();
      if (h < 6 || h > 22) {
        offHours.push(n);
      } else {
        const arr = map.get(h) ?? [];
        arr.push(n);
        map.set(h, arr);
      }
    }
    return { byHour: map, offHours };
  }, [selectedDue]);

  // 16-week Habit + Writing Activity Heatmap
  const heatmapData = useMemo(() => {
    const noteScoreByDay = new Map<string, number>();
    const habitScoreByDay = new Map<string, number>();

    for (const n of notes) {
      if (n.deletedAt) continue;
      const ck = dayKey(new Date(n.createdAt));
      noteScoreByDay.set(ck, (noteScoreByDay.get(ck) ?? 0) + 1);
      const uk = dayKey(new Date(n.updatedAt));
      if (uk !== ck) {
        noteScoreByDay.set(uk, (noteScoreByDay.get(uk) ?? 0) + 1);
      }
      if (n.completedAt) {
        const dk = dayKey(new Date(n.completedAt));
        noteScoreByDay.set(dk, (noteScoreByDay.get(dk) ?? 0) + 1);
      }
    }

    for (const [dk, ids] of Object.entries(habitStore.completions)) {
      if (Array.isArray(ids) && ids.length > 0) {
        habitScoreByDay.set(dk, ids.length);
      }
    }

    const weeksCount = 16;
    const endSunday = new Date(today);
    endSunday.setHours(0, 0, 0, 0);
    const currentWeekStart = new Date(endSunday);
    currentWeekStart.setDate(
      currentWeekStart.getDate() - currentWeekStart.getDay(),
    );
    const startDate = new Date(currentWeekStart);
    startDate.setDate(startDate.getDate() - (weeksCount - 1) * 7);

    const weeks: Array<
      Array<{
        date: Date;
        key: string;
        count: number;
        noteCount: number;
        habitCount: number;
        future: boolean;
      }>
    > = [];
    let activeDays = 0;
    let totalEvents = 0;

    for (let w = 0; w < weeksCount; w += 1) {
      const col: Array<{
        date: Date;
        key: string;
        count: number;
        noteCount: number;
        habitCount: number;
        future: boolean;
      }> = [];
      for (let d = 0; d < 7; d += 1) {
        const dt = new Date(startDate);
        dt.setDate(startDate.getDate() + w * 7 + d);
        const key = dayKey(dt);
        const future = dt.getTime() > today.getTime();
        const noteCount = future ? 0 : (noteScoreByDay.get(key) ?? 0);
        const habitCount = future ? 0 : (habitScoreByDay.get(key) ?? 0);
        const count = noteCount + habitCount;
        if (count > 0) {
          activeDays += 1;
          totalEvents += count;
        }
        col.push({ date: dt, key, count, noteCount, habitCount, future });
      }
      weeks.push(col);
    }

    return { weeks, activeDays, totalEvents };
  }, [notes, habitStore.completions, today]);

  const monthTitle = cursorMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  const handleToggleHabit = (habitId: string) => {
    onToggleHabit(selectedDayStr, habitId);
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newHabitLabel.trim();
    if (!label) return;
    const colorHex =
      HABIT_COLORS[habitStore.habits.length % HABIT_COLORS.length];
    onAddHabit(label, colorHex);
    setNewHabitLabel("");
    setAddingHabit(false);
  };

  const handleScheduleNoteAtHour = (noteId: string, hour: number) => {
    const target = notes.find((n) => n.id === noteId);
    if (!target) return;
    const slotDate = new Date(selectedDateObj);
    slotDate.setHours(hour, 0, 0, 0);
    onUpdateNote({
      ...target,
      dueAt: slotDate.getTime(),
      reminderDone: false,
      boardStatus: target.boardStatus ?? "todo",
      updatedAt: Date.now(),
      dirty: true,
    });
    setSelectedTaskForBlock(null);
    setDragOverHour(null);
    onNotify?.(
      `Blocked "${target.title || "Task"}" at ${formatHourSlot(hour)}.`,
    );
  };

  const handleUnscheduleNote = (note: Note) => {
    onUpdateNote({
      ...note,
      dueAt: undefined,
      updatedAt: Date.now(),
      dirty: true,
    });
    onNotify?.(`Removed "${note.title || "Task"}" from time block.`);
  };

  const handleResizeDuration = (note: Note, mins: number) => {
    onUpdateNote({
      ...note,
      durationMinutes: mins,
      updatedAt: Date.now(),
      dirty: true,
    });
    onNotify?.(`Resized "${note.title || "Task"}" to ${mins}m.`);
  };

  const handleCycleRecurrence = (note: Note) => {
    const order: Array<"none" | "daily" | "weekly"> = [
      "none",
      "daily",
      "weekly",
    ];
    const cur =
      note.recurrence === "daily" || note.recurrence === "weekly"
        ? note.recurrence
        : "none";
    const next = order[(order.indexOf(cur) + 1) % order.length];
    onUpdateNote({
      ...note,
      recurrence: next,
      updatedAt: Date.now(),
      dirty: true,
    });
    onNotify?.(
      next === "none"
        ? "Time block set to one-time."
        : `Time block repeats ${next}.`,
    );
  };

  const handleToggleAgendaTaskDone = (note: Note) => {
    const nextDone = !note.reminderDone;
    onUpdateNote({
      ...note,
      reminderDone: nextDone,
      boardStatus: nextDone ? "done" : "todo",
      completedAt: nextDone ? Date.now() : undefined,
      updatedAt: Date.now(),
      dirty: true,
    });
  };

  const shiftSelectedDay = (deltaDays: number) => {
    const next = new Date(selectedDateObj);
    next.setDate(next.getDate() + deltaDays);
    setSelectedDayStr(dayKey(next));
    setCursorMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  };

  return (
    <div className="space-y-5">
      {/* Top Sub-Mode Switcher: Month & Heatmap vs Time-Block Agenda */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04]">
          <button
            type="button"
            onClick={() => setViewTab("month")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              viewTab === "month"
                ? "bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs font-semibold"
                : "text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
            <span>Month &amp; Habits</span>
          </button>
          <button
            type="button"
            onClick={() => setViewTab("agenda")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              viewTab === "agenda"
                ? "bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs font-semibold"
                : "text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
            }`}
          >
            <Clock className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
            <span>Time-Block Agenda</span>
          </button>
        </div>

        <div className="text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
          {selectedHabitsDone.size}/{habitStore.habits.length} habits ·{" "}
          {selectedDue.length} scheduled on{" "}
          <strong className="text-[#14161A] dark:text-white">
            {selectedDateObj.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            })}
          </strong>
        </div>
      </div>

      {viewTab === "agenda" ? (
        /* TIME-BLOCKING DAILY AGENDA VIEW */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Hourly Schedule Grid */}
          <div className="xl:col-span-8 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--echo-accent)]">
                  {selectedDayStr === todayStr
                    ? "Today · Hourly Time-Blocking"
                    : "Daily Time-Block Schedule"}
                </div>
                <h2
                  className="text-lg font-semibold tracking-tight mt-0.5"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {selectedDateObj.toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </h2>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => shiftSelectedDay(-1)}
                  aria-label="Previous day"
                  className="p-2 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDayStr(todayStr);
                    setCursorMonth(
                      new Date(today.getFullYear(), today.getMonth(), 1),
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => shiftSelectedDay(1)}
                  aria-label="Next day"
                  className="p-2 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {selectedTaskForBlock && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--echo-accent)]/40 bg-[var(--echo-accent)]/12 text-xs">
                <span>
                  Tap any hour row below to block{" "}
                  <strong>
                    {notes.find((n) => n.id === selectedTaskForBlock)?.title ||
                      "selected task"}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTaskForBlock(null)}
                  className="text-[11px] font-semibold underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            {scheduledByHour.offHours.length > 0 && (
              <div className="p-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] space-y-1.5">
                <div className="text-[11px] font-semibold text-[#6B7280] dark:text-[#8E96A4]">
                  Early Morning / Late Night
                </div>
                <div className="flex flex-wrap gap-2">
                  {scheduledByHour.offHours.map((n) => {
                    const pal = resolvePalette(n.color, customPalettes);
                    return (
                      <div
                        key={n.id}
                        className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-white dark:bg-[#171B24] text-xs"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: pal.swatch }}
                        />
                        <button
                          type="button"
                          onClick={() => onSelectNote(n)}
                          className={`font-medium cursor-pointer hover:underline ${n.reminderDone ? "line-through opacity-55" : ""}`}
                        >
                          {n.title || "Untitled"}
                        </button>
                        <span className="text-[10.5px] opacity-65 tabular-nums">
                          {n.dueAt
                            ? new Date(n.dueAt).toLocaleTimeString([], {
                                hour: "numeric",
                                minute: "2-digit",
                              })
                            : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUnscheduleNote(n)}
                          aria-label="Unschedule"
                          className="p-0.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="divide-y divide-black/6 dark:divide-white/6 border border-black/8 dark:border-white/8 rounded-xl overflow-hidden bg-white/60 dark:bg-[#12161F]/60">
              {AGENDA_HOURS.map((hour) => {
                const items = scheduledByHour.byHour.get(hour) ?? [];
                const isDropActive = dragOverHour === hour;
                return (
                  <div
                    key={hour}
                    onDragOver={(e) => {
                      if (
                        e.dataTransfer.types.includes(
                          "text/echoflow-schedule-note-id",
                        )
                      ) {
                        e.preventDefault();
                        setDragOverHour(hour);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverHour === hour) setDragOverHour(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const noteId = e.dataTransfer.getData(
                        "text/echoflow-schedule-note-id",
                      );
                      if (noteId) handleScheduleNoteAtHour(noteId, hour);
                      else setDragOverHour(null);
                    }}
                    onClick={() => {
                      if (selectedTaskForBlock) {
                        handleScheduleNoteAtHour(selectedTaskForBlock, hour);
                      }
                    }}
                    className={`flex items-stretch min-h-[54px] transition-colors ${
                      isDropActive
                        ? "bg-[var(--echo-accent)]/15"
                        : selectedTaskForBlock
                          ? "hover:bg-[var(--echo-accent)]/10 cursor-pointer"
                          : ""
                    }`}
                  >
                    <div className="w-16 sm:w-20 shrink-0 px-3 py-2.5 text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4] border-r border-black/6 dark:border-white/6 flex items-start justify-end">
                      {formatHourSlot(hour)}
                    </div>
                    <div className="flex-1 min-w-0 p-1.5 flex flex-wrap gap-1.5 items-center">
                      {items.length === 0 ? (
                        <span className="text-[11px] text-[#9CA3AF] dark:text-[#5B6372] px-2 select-none">
                          {selectedTaskForBlock
                            ? "Tap to block here"
                            : "Drop task here"}
                        </span>
                      ) : (
                        items.map((n) => {
                          const pal = resolvePalette(n.color, customPalettes);
                          return (
                            <div
                              key={n.id}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  "text/echoflow-schedule-note-id",
                                  n.id,
                                );
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className={`flex-1 min-w-[200px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-colors ${
                                n.reminderDone
                                  ? "border-black/8 dark:border-white/8 bg-black/[0.03] dark:bg-white/[0.03] opacity-65"
                                  : "border-black/12 dark:border-white/12 bg-white dark:bg-[#191E2A] shadow-2xs"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => handleToggleAgendaTaskDone(n)}
                                  aria-label={
                                    n.reminderDone
                                      ? "Mark incomplete"
                                      : "Mark complete"
                                  }
                                  className={`h-4 w-4 rounded flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
                                    n.reminderDone
                                      ? "bg-emerald-500 border-emerald-500 text-white"
                                      : "border-black/25 dark:border-white/25 hover:border-[var(--echo-accent)]"
                                  }`}
                                >
                                  {n.reminderDone && (
                                    <Check className="h-3 w-3" />
                                  )}
                                </button>
                                <span
                                  className="h-2.5 w-2.5 rounded-sm shrink-0"
                                  style={{ backgroundColor: pal.swatch }}
                                />
                                <button
                                  type="button"
                                  onClick={() => onSelectNote(n)}
                                  className={`font-semibold truncate text-left cursor-pointer hover:underline ${
                                    n.reminderDone ? "line-through" : ""
                                  }`}
                                >
                                  {n.title || "Untitled"}
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                                <select
                                  value={n.durationMinutes ?? 60}
                                  onChange={(e) =>
                                    handleResizeDuration(
                                      n,
                                      Number(e.target.value),
                                    )
                                  }
                                  aria-label="Block duration"
                                  className="px-1.5 py-0.5 rounded border border-black/10 dark:border-white/12 bg-transparent text-[10px] font-mono tabular-nums cursor-pointer"
                                >
                                  <option
                                    value={30}
                                    className="bg-white dark:bg-[#171B24]"
                                  >
                                    30m
                                  </option>
                                  <option
                                    value={60}
                                    className="bg-white dark:bg-[#171B24]"
                                  >
                                    60m
                                  </option>
                                  <option
                                    value={90}
                                    className="bg-white dark:bg-[#171B24]"
                                  >
                                    90m
                                  </option>
                                  <option
                                    value={120}
                                    className="bg-white dark:bg-[#171B24]"
                                  >
                                    2h
                                  </option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleCycleRecurrence(n)}
                                  title="Click to cycle recurrence: one-time / daily / weekly"
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium border cursor-pointer ${
                                    n.recurrence === "daily" ||
                                    n.recurrence === "weekly"
                                      ? "border-[var(--echo-accent)]/50 text-[var(--echo-accent)] bg-[var(--echo-accent)]/10"
                                      : "border-black/10 dark:border-white/12 text-[#6B7280] dark:text-[#8E96A4]"
                                  }`}
                                >
                                  {n.recurrence === "daily"
                                    ? "Daily"
                                    : n.recurrence === "weekly"
                                      ? "Weekly"
                                      : "Once"}
                                </button>
                                <span className="text-[10.5px] font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4]">
                                  {n.dueAt
                                    ? new Date(n.dueAt).toLocaleTimeString([], {
                                        hour: "numeric",
                                        minute: "2-digit",
                                      })
                                    : ""}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleUnscheduleNote(n)}
                                  title="Unschedule time block"
                                  aria-label="Unschedule time block"
                                  className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10 text-[#6B7280] dark:text-[#8E96A4] cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Unscheduled Kanban / Reminders Dock */}
          <aside className="xl:col-span-4 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Unscheduled Tasks</h3>
                <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                  Drag onto an hour slot or tap &ldquo;Block&rdquo; for touch.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4]">
                {unscheduledQueue.length}
              </span>
            </div>

            {unscheduledQueue.length === 0 ? (
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] py-4">
                Every active task is scheduled or completed.
              </p>
            ) : (
              <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                {unscheduledQueue.map((n) => {
                  const pal = resolvePalette(n.color, customPalettes);
                  const isPicking = selectedTaskForBlock === n.id;
                  return (
                    <div
                      key={n.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          "text/echoflow-schedule-note-id",
                          n.id,
                        );
                      }}
                      className={`p-3 rounded-xl border transition-colors ${
                        isPicking
                          ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/12"
                          : "border-black/10 dark:border-white/10 bg-white/75 dark:bg-[#171B24]/80 hover:border-black/25 dark:hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical className="h-3.5 w-3.5 opacity-40 shrink-0 cursor-grab" />
                          <span
                            className="h-2.5 w-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: pal.swatch }}
                          />
                          <button
                            type="button"
                            onClick={() => onSelectNote(n)}
                            className="text-xs font-semibold truncate text-left hover:underline cursor-pointer"
                          >
                            {n.title || "Untitled Note"}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTaskForBlock(isPicking ? null : n.id)
                          }
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer shrink-0 ${
                            isPicking
                              ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                              : "bg-black/6 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/14"
                          }`}
                        >
                          {isPicking ? "Picking…" : "Block"}
                        </button>
                      </div>
                      <div className="mt-1.5 pl-5 flex items-center gap-2 text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
                        <span>{n.category}</span>
                        {n.boardStatus && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">
                              {n.boardStatus.replace("_", " ")}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* MONTH GRID + HABITS + 16-WEEK HEATMAP VIEW */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Monthly Grid + Activity Heatmap */}
          <div className="xl:col-span-8 space-y-6">
            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <h2
                    className="text-lg font-semibold tracking-tight"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {monthTitle}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCursorMonth(
                        new Date(today.getFullYear(), today.getMonth(), 1),
                      );
                      setSelectedDayStr(todayStr);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setCursorMonth(new Date(year, month - 1, 1))}
                    aria-label="Previous month"
                    className="p-1.5 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCursorMonth(new Date(year, month + 1, 1))}
                    aria-label="Next month"
                    className="p-1.5 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Day of week headers */}
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4] pb-2">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              {/* Calendar day cells */}
              <div className="grid grid-cols-7 gap-1.5">
                {cells.map(({ date, inMonth }) => {
                  const dk = dayKey(date);
                  const isToday = dk === todayStr;
                  const isSelected = dk === selectedDayStr;
                  const dueNotes = dueByDay.get(dk) ?? [];
                  const updNotes = updatedByDay.get(dk) ?? [];
                  const doneHabits = habitStore.completions[dk] ?? [];

                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => setSelectedDayStr(dk)}
                      className={`min-h-[82px] sm:min-h-[94px] p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                        isSelected
                          ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/10 ring-1 ring-[var(--echo-accent)]"
                          : "border-black/6 dark:border-white/6 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                      } ${!inMonth ? "opacity-40" : ""}`}
                    >
                      <div className="flex items-center justify-between w-full gap-1">
                        <span
                          className={`text-xs font-semibold tabular-nums h-6 w-6 rounded-md inline-flex items-center justify-center ${
                            isToday
                              ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                              : ""
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        <div className="flex items-center gap-1">
                          {doneHabits.length > 0 && (
                            <span
                              title={`${doneHabits.length} habits done`}
                              className="inline-flex items-center gap-0.5"
                            >
                              {doneHabits.slice(0, 3).map((hid) => {
                                const h = habitStore.habits.find(
                                  (x) => x.id === hid,
                                );
                                return (
                                  <span
                                    key={hid}
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{
                                      backgroundColor: h?.colorHex ?? "#5EA37A",
                                    }}
                                  />
                                );
                              })}
                            </span>
                          )}
                          {dueNotes.length > 0 && (
                            <CalendarClock className="h-3 w-3 text-[var(--echo-accent)] shrink-0" />
                          )}
                        </div>
                      </div>

                      <div className="space-y-0.5 mt-1 w-full overflow-hidden">
                        {dueNotes.slice(0, 2).map((n) => (
                          <div
                            key={`due-${n.id}`}
                            className="text-[10px] font-medium truncate text-[var(--echo-accent)]"
                          >
                            • {n.title || "Untitled"}
                          </div>
                        ))}
                        {dueNotes.length < 2 &&
                          updNotes
                            .filter((u) => !dueNotes.some((d) => d.id === u.id))
                            .slice(0, 2 - dueNotes.length)
                            .map((n) => (
                              <div
                                key={`upd-${n.id}`}
                                className="text-[10px] truncate text-[#6B7280] dark:text-[#98A0AE]"
                              >
                                {n.title || "Untitled"}
                              </div>
                            ))}
                        {dueNotes.length + updNotes.length > 2 && (
                          <div className="text-[9.5px] opacity-55 tabular-nums">
                            +{dueNotes.length + updNotes.length - 2} more
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 16-Week Habit, Writing & Task Completion Heatmap */}
            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-[var(--echo-accent)]" />
                  <h3 className="text-sm font-semibold tracking-tight">
                    16-Week Habits, Writing &amp; Completion Heatmap
                  </h3>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                  <span className="tabular-nums">
                    <strong className="text-[#14161A] dark:text-[#F3F4F6]">
                      {heatmapData.activeDays}
                    </strong>{" "}
                    active days ·{" "}
                    <strong className="text-[#14161A] dark:text-[#F3F4F6]">
                      {heatmapData.totalEvents}
                    </strong>{" "}
                    events
                  </span>
                  <div className="flex items-center gap-1">
                    <span>Less</span>
                    <span className="h-2.5 w-2.5 rounded-[3px] bg-black/8 dark:bg-white/10" />
                    <span
                      className="h-2.5 w-2.5 rounded-[3px]"
                      style={{
                        backgroundColor: "var(--echo-accent)",
                        opacity: 0.3,
                      }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-[3px]"
                      style={{
                        backgroundColor: "var(--echo-accent)",
                        opacity: 0.6,
                      }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-[3px]"
                      style={{
                        backgroundColor: "var(--echo-accent)",
                        opacity: 0.95,
                      }}
                    />
                    <span>More</span>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="inline-flex gap-1.5">
                  {heatmapData.weeks.map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-1.5">
                      {week.map((cell) => {
                        const isSelected = cell.key === selectedDayStr;
                        const opacity =
                          cell.count === 0
                            ? undefined
                            : cell.count === 1
                              ? 0.32
                              : cell.count === 2
                                ? 0.56
                                : cell.count <= 4
                                  ? 0.8
                                  : 1;
                        const label = `${cell.date.toLocaleDateString(
                          undefined,
                          {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          },
                        )}: ${cell.noteCount} note/task · ${cell.habitCount} habits`;
                        return (
                          <button
                            key={cell.key}
                            type="button"
                            disabled={cell.future}
                            title={cell.future ? "Upcoming" : label}
                            onClick={() => {
                              setSelectedDayStr(cell.key);
                              setCursorMonth(
                                new Date(
                                  cell.date.getFullYear(),
                                  cell.date.getMonth(),
                                  1,
                                ),
                              );
                            }}
                            className={`h-3.5 w-3.5 rounded-[3px] transition-transform ${
                              cell.future
                                ? "opacity-20 bg-black/6 dark:bg-white/6 cursor-default"
                                : cell.count === 0
                                  ? "bg-black/8 dark:bg-white/10 hover:scale-125 cursor-pointer"
                                  : "hover:scale-125 cursor-pointer"
                            } ${isSelected ? "ring-1.5 ring-offset-1 ring-[#14161A] dark:ring-white" : ""}`}
                            style={
                              !cell.future && cell.count > 0
                                ? {
                                    backgroundColor: "var(--echo-accent)",
                                    opacity,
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
            </div>
          </div>

          {/* Selected Day Habits, Agenda & Daily Note Launcher */}
          <aside className="xl:col-span-4 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--echo-accent)]">
                  {selectedDayStr === todayStr ? "Today" : "Selected Date"}
                </div>
                <h3
                  className="text-lg font-semibold tracking-tight mt-0.5"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {selectedDateObj.toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenDailyNote(selectedDateObj)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                <NotebookPen className="h-3.5 w-3.5" />
                {selectedDayStr === todayStr ? "Today's Note" : "Daily Note"}
              </button>
            </div>

            {/* Daily Habits & Routines */}
            <div className="pt-3 border-t border-black/8 dark:border-white/8">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="text-xs font-semibold text-[#6B7280] dark:text-[#8E96A4] flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                  <span>
                    Daily Habits ({selectedHabitsDone.size}/
                    {habitStore.habits.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingHabit((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--echo-accent)] hover:underline cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Add habit
                </button>
              </div>

              {addingHabit && (
                <form
                  onSubmit={handleAddHabit}
                  className="flex items-center gap-1.5 mb-2.5"
                >
                  <input
                    type="text"
                    autoFocus
                    maxLength={40}
                    value={newHabitLabel}
                    onChange={(e) => setNewHabitLabel(e.target.value)}
                    placeholder="e.g. Meditate 10m"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs border border-black/14 dark:border-white/14 bg-white dark:bg-[#171B24] focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
                  >
                    Save
                  </button>
                </form>
              )}

              <div className="space-y-1.5">
                {habitStore.habits.map((h) => {
                  const checked = selectedHabitsDone.has(h.id);
                  const streak = computeHabitStreak(habitStore, h.id, today);
                  return (
                    <div
                      key={h.id}
                      className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors ${
                        checked
                          ? "border-emerald-500/35 bg-emerald-500/10"
                          : "border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleHabit(h.id)}
                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <span
                          className={`h-4.5 w-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? "border-transparent text-white"
                              : "border-black/25 dark:border-white/25"
                          }`}
                          style={
                            checked
                              ? { backgroundColor: h.colorHex }
                              : undefined
                          }
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span
                          className={`text-xs font-medium truncate ${checked ? "line-through opacity-75" : ""}`}
                        >
                          {h.label}
                        </span>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4]">
                          {streak > 0 ? `${streak}d` : "0d"}
                        </span>
                        {habitStore.habits.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteHabit(h.id)}
                            title={`Remove ${h.label}`}
                            aria-label={`Remove ${h.label}`}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-500/15 hover:text-rose-500 transition-opacity cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reminders on this date */}
            <div className="pt-4 border-t border-black/8 dark:border-white/8">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="text-xs font-semibold text-[#6B7280] dark:text-[#8E96A4] flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                  <span>Scheduled ({selectedDue.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setViewTab("agenda")}
                  className="text-[11px] font-medium text-[var(--echo-accent)] hover:underline cursor-pointer"
                >
                  Time-block day →
                </button>
              </div>
              {selectedDue.length === 0 ? (
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                  No reminders or time blocks on this date.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedDue.map((n) => {
                    const pal = resolvePalette(n.color, customPalettes);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onSelectNote(n)}
                        className="w-full p-3 rounded-xl border border-black/10 dark:border-white/10 hover:border-[var(--echo-accent)] text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: pal.swatch }}
                            />
                            <span
                              className={`text-xs font-semibold truncate ${n.reminderDone ? "line-through opacity-60" : ""}`}
                            >
                              {n.title || "Untitled Note"}
                            </span>
                          </div>
                          {n.dueAt && (
                            <span className="text-[10.5px] font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4] shrink-0">
                              {new Date(n.dueAt).toLocaleTimeString([], {
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-1">
                          {n.category}
                          {n.recurrence && n.recurrence !== "none"
                            ? ` · Repeats ${n.recurrence}`
                            : ""}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Notes updated on this date */}
            <div className="pt-4 border-t border-black/8 dark:border-white/8">
              <div className="text-xs font-semibold text-[#6B7280] dark:text-[#8E96A4] mb-2 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                <span>Notes Activity ({selectedUpdated.length})</span>
              </div>
              {selectedUpdated.length === 0 ? (
                <div className="text-xs text-[#6B7280] dark:text-[#8E96A4] space-y-2">
                  <p>No notes updated on this day yet.</p>
                  <button
                    type="button"
                    onClick={() => onOpenDailyNote(selectedDateObj)}
                    className="inline-flex items-center gap-1 text-[var(--echo-accent)] font-medium hover:underline cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Start a daily journal entry
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedUpdated.map((n) => {
                    const pal = resolvePalette(n.color, customPalettes);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => onSelectNote(n)}
                        className="w-full p-3 rounded-xl border border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: pal.swatch }}
                          />
                          <span className="text-xs font-semibold truncate">
                            {n.title || "Untitled Note"}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5 truncate">
                          {n.category} · Updated{" "}
                          {new Date(n.updatedAt).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
