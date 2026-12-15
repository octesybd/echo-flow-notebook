import { useMemo, useState } from "react";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flame,
  NotebookPen,
  Plus,
} from "lucide-react";
import type { CustomColorScheme, Note } from "../types";
import { resolvePalette } from "../lib/palettes";

interface CalendarNotesViewProps {
  notes: Note[];
  customPalettes: CustomColorScheme[];
  onSelectNote: (note: Note) => void;
  onOpenDailyNote: (date: Date) => void;
}

function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function CalendarNotesView({
  notes,
  customPalettes,
  onSelectNote,
  onOpenDailyNote,
}: CalendarNotesViewProps) {
  const today = useMemo(() => new Date(), []);
  const todayStr = dayKey(today);

  const [cursorMonth, setCursorMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDayStr, setSelectedDayStr] = useState<string>(todayStr);

  const year = cursorMonth.getFullYear();
  const month = cursorMonth.getMonth();

  // Map YYYY-MM-DD -> reminders and activity notes
  const { dueByDay, updatedByDay } = useMemo(() => {
    const due = new Map<string, Note[]>();
    const upd = new Map<string, Note[]>();
    for (const n of notes) {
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

  const selectedDue = dueByDay.get(selectedDayStr) ?? [];
  const selectedUpdated = (updatedByDay.get(selectedDayStr) ?? []).filter(
    (u) => !selectedDue.some((d) => d.id === u.id),
  );

  // 16-week Habit & Writing Activity Heatmap
  const heatmapData = useMemo(() => {
    const scoreByDay = new Map<string, number>();
    for (const n of notes) {
      if (n.deletedAt) continue;
      const ck = dayKey(new Date(n.createdAt));
      scoreByDay.set(ck, (scoreByDay.get(ck) ?? 0) + 1);
      const uk = dayKey(new Date(n.updatedAt));
      if (uk !== ck) {
        scoreByDay.set(uk, (scoreByDay.get(uk) ?? 0) + 1);
      }
      if (n.completedAt) {
        const dk = dayKey(new Date(n.completedAt));
        scoreByDay.set(dk, (scoreByDay.get(dk) ?? 0) + 1);
      }
    }

    const weeksCount = 16;
    const endSunday = new Date(today);
    endSunday.setHours(0, 0, 0, 0);
    // Align to Sunday of the current week, then go back 15 weeks
    const currentWeekStart = new Date(endSunday);
    currentWeekStart.setDate(
      currentWeekStart.getDate() - currentWeekStart.getDay(),
    );
    const startDate = new Date(currentWeekStart);
    startDate.setDate(startDate.getDate() - (weeksCount - 1) * 7);

    const weeks: Array<
      Array<{ date: Date; key: string; count: number; future: boolean }>
    > = [];
    let activeDays = 0;
    let totalEvents = 0;

    for (let w = 0; w < weeksCount; w += 1) {
      const col: Array<{
        date: Date;
        key: string;
        count: number;
        future: boolean;
      }> = [];
      for (let d = 0; d < 7; d += 1) {
        const dt = new Date(startDate);
        dt.setDate(startDate.getDate() + w * 7 + d);
        const key = dayKey(dt);
        const future = dt.getTime() > today.getTime();
        const count = future ? 0 : (scoreByDay.get(key) ?? 0);
        if (count > 0) {
          activeDays += 1;
          totalEvents += count;
        }
        col.push({ date: dt, key, count, future });
      }
      weeks.push(col);
    }

    return { weeks, activeDays, totalEvents };
  }, [notes, today]);

  const monthTitle = cursorMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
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

              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => setSelectedDayStr(dk)}
                  className={`min-h-[78px] sm:min-h-[90px] p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/10 ring-1 ring-[var(--echo-accent)]"
                      : "border-black/6 dark:border-white/6 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                  } ${!inMonth ? "opacity-40" : ""}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-semibold tabular-nums h-6 w-6 rounded-md inline-flex items-center justify-center ${
                        isToday
                          ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                          : ""
                      }`}
                    >
                      {date.getDate()}
                    </span>
                    {dueNotes.length > 0 && (
                      <CalendarClock className="h-3 w-3 text-[var(--echo-accent)] shrink-0" />
                    )}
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

        {/* 16-Week Writing & Task Habit Heatmap */}
        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.015] dark:bg-white/[0.02] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[var(--echo-accent)]" />
              <h3 className="text-sm font-semibold tracking-tight">
                16-Week Writing &amp; Completion Activity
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
                updates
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
                            : cell.count === 3
                              ? 0.8
                              : 1;
                    const label = `${cell.date.toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}: ${cell.count} ${cell.count === 1 ? "activity" : "activities"}`;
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
                            ? { backgroundColor: "var(--echo-accent)", opacity }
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

      {/* Selected Day Agenda & Daily Note Launcher */}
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

        {/* Reminders on this date */}
        <div>
          <div className="text-xs font-semibold text-[#6B7280] dark:text-[#8E96A4] mb-2 flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
            <span>Reminders ({selectedDue.length})</span>
          </div>
          {selectedDue.length === 0 ? (
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
              No reminders scheduled for this date.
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
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: pal.swatch }}
                      />
                      <span className="text-xs font-semibold truncate">
                        {n.title || "Untitled Note"}
                      </span>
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
  );
}
