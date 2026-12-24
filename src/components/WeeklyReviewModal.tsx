import React, { useMemo, useState } from "react";
import {
  BookOpenCheck,
  CalendarRange,
  CheckCircle2,
  Flame,
  NotebookPen,
  Timer,
  X,
} from "lucide-react";
import type { FocusLogEntry, Note } from "../types";
import type { HabitStore } from "../lib/habits";
import { computeHabitCompletionRate, formatHabitDayKey } from "../lib/habits";
import { extractFlashcardsFromNotes } from "../lib/flashcards";
import { getSrsSummary } from "../lib/spacedRepetition";

interface WeeklyReviewModalProps {
  open: boolean;
  onClose: () => void;
  notes: Note[];
  decryptedMap: Record<string, string>;
  habits: HabitStore;
  focusLog: FocusLogEntry[];
  isDark: boolean;
  onSaveAsJournal: (title: string, markdown: string) => void;
}

export const WeeklyReviewModal: React.FC<WeeklyReviewModalProps> = ({
  open,
  onClose,
  notes,
  decryptedMap,
  habits,
  focusLog,
  isDark,
  onSaveAsJournal,
}) => {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [savedNotice, setSavedNotice] = useState(false);

  const days = period === "week" ? 7 : 30;
  const now = Date.now();
  const cutoff = now - days * 24 * 60 * 60 * 1000;

  const stats = useMemo(() => {
    const activeNotes = notes.filter((n) => !n.deletedAt);
    const created = activeNotes.filter((n) => n.createdAt >= cutoff);
    const edited = activeNotes.filter((n) => n.updatedAt >= cutoff);
    const totalWords = edited.reduce(
      (sum, n) =>
        sum +
        ((n.isEncrypted ? decryptedMap[n.id] : n.content) || "")
          .trim()
          .split(/\s+/)
          .filter(Boolean).length,
      0,
    );

    const tasks = activeNotes.filter((n) => Boolean(n.dueAt) || n.boardStatus);
    const completedTasks = tasks.filter(
      (n) => n.reminderDone && (n.completedAt ?? n.updatedAt) >= cutoff,
    );
    const overdueTasks = tasks.filter(
      (n) => !n.reminderDone && typeof n.dueAt === "number" && n.dueAt < now,
    );

    // Focus ledger
    const periodFocus = focusLog.filter((e) => e.completedAt >= cutoff);
    const focusMinutes = periodFocus.reduce((acc, e) => acc + e.minutes, 0);
    const distractions = periodFocus.reduce(
      (acc, e) => acc + (e.distractions ?? 0),
      0,
    );
    const byFolder = new Map<string, number>();
    for (const entry of periodFocus) {
      byFolder.set(
        entry.folder || "General",
        (byFolder.get(entry.folder || "General") ?? 0) + entry.minutes,
      );
    }
    const topFolders = Array.from(byFolder.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    // Unified Deduped Activity Threads (noteId / taskId / taskTitle linked to Focus Ledger — zero double-counting)
    const threadMap = new Map<
      string,
      {
        id: string;
        title: string;
        folder: string;
        focusMinutes: number;
        sessions: number;
        done: boolean;
        sources: string[];
      }
    >();
    const addOrMergeThread = (
      key: string,
      info: {
        title: string;
        folder: string;
        focusMinutes?: number;
        sessions?: number;
        done?: boolean;
        source: string;
      },
    ) => {
      const existing = threadMap.get(key);
      if (existing) {
        existing.focusMinutes += info.focusMinutes ?? 0;
        existing.sessions += info.sessions ?? 0;
        existing.done = existing.done || Boolean(info.done);
        if (!existing.sources.includes(info.source))
          existing.sources.push(info.source);
      } else {
        threadMap.set(key, {
          id: key,
          title: info.title,
          folder: info.folder,
          focusMinutes: info.focusMinutes ?? 0,
          sessions: info.sessions ?? 0,
          done: Boolean(info.done),
          sources: [info.source],
        });
      }
    };
    for (const t of completedTasks) {
      addOrMergeThread(`note:${t.id}`, {
        title: t.title || "Untitled Task",
        folder: t.category,
        done: true,
        source: "Task",
      });
    }
    for (const e of periodFocus) {
      const matchedId = e.noteId || e.taskId;
      const key = matchedId
        ? `note:${matchedId}`
        : `title:${(e.taskTitle || e.folder || "Focus Session").trim().toLowerCase()}`;
      addOrMergeThread(key, {
        title:
          e.taskTitle ||
          activeNotes.find((n) => n.id === matchedId)?.title ||
          e.folder ||
          "Focus Session",
        folder: e.folder || "General",
        focusMinutes: e.minutes,
        sessions: 1,
        source: "Focus",
      });
    }
    const unifiedThreads = Array.from(threadMap.values())
      .sort(
        (a, b) =>
          b.focusMinutes - a.focusMinutes || Number(b.done) - Number(a.done),
      )
      .slice(0, 6);

    // Habit completion rate
    const habitRates = habits.habits.map((h) => ({
      id: h.id,
      label: h.label,
      colorHex: h.colorHex,
      rate: computeHabitCompletionRate(habits, h.id, days),
    }));
    const avgHabitRate =
      habitRates.length > 0
        ? Math.round(
            habitRates.reduce((acc, h) => acc + h.rate, 0) / habitRates.length,
          )
        : 0;

    // Flashcards / SM-2
    const cards = extractFlashcardsFromNotes(activeNotes, decryptedMap);
    const srs = getSrsSummary(cards);

    return {
      createdCount: created.length,
      editedCount: edited.length,
      totalWords,
      completedCount: completedTasks.length,
      overdueCount: overdueTasks.length,
      overdueTitles: overdueTasks
        .slice(0, 5)
        .map((t) => t.title || "Untitled Task"),
      focusMinutes,
      focusSessions: periodFocus.length,
      distractions,
      topFolders,
      unifiedThreads,
      habitRates,
      avgHabitRate,
      cardsCount: cards.length,
      srs,
    };
  }, [notes, decryptedMap, habits, focusLog, cutoff, days, now]);

  if (!open) return null;

  const handleSaveJournal = () => {
    const label = period === "week" ? "Weekly Review" : "Monthly Review";
    const stamp = formatHabitDayKey(new Date());
    const title = `${label} — ${stamp}`;
    const folderLines =
      stats.topFolders.length > 0
        ? stats.topFolders
            .map(([folder, mins]) => `- **${folder}**: ${mins}m`)
            .join("\n")
        : "- No recorded focus sessions yet";
    const habitLines =
      stats.habitRates.length > 0
        ? stats.habitRates.map((h) => `- ${h.label}: **${h.rate}%**`).join("\n")
        : "- No habits tracked";
    const overdueLines =
      stats.overdueTitles.length > 0
        ? stats.overdueTitles.map((t) => `- [ ] ${t}`).join("\n")
        : "- All caught up!";

    const markdown = [
      `# ${title}`,
      "",
      `## Highlights (${period === "week" ? "Past 7 Days" : "Past 30 Days"})`,
      `- **Notes Created:** ${stats.createdCount} · **Edited:** ${stats.editedCount}`,
      `- **Words Touched:** ${stats.totalWords.toLocaleString()}`,
      `- **Tasks Completed:** ${stats.completedCount} · **Overdue:** ${stats.overdueCount}`,
      `- **Deep Work Focus:** ${(stats.focusMinutes / 60).toFixed(1)} hrs (${stats.focusSessions} sessions, ${stats.distractions} interruptions)`,
      `- **Habit Consistency:** ${stats.avgHabitRate}%`,
      `- **Recall Retention:** ${stats.srs.retentionRate}% (${stats.srs.masteredCount}/${stats.cardsCount} mastered)`,
      "",
      "## Focus Ledger by Folder",
      folderLines,
      "",
      "## Habit Consistency",
      habitLines,
      "",
      "## Overdue Carry-Over",
      overdueLines,
      "",
      "## Reflection",
      "- What gave me momentum?",
      "- What should I simplify next cycle?",
    ].join("\n");

    onSaveAsJournal(title, markdown);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  const surface = isDark
    ? "bg-[#12151B] border-white/10 text-neutral-100"
    : "bg-white border-black/10 text-neutral-900";
  const tile = isDark
    ? "bg-[#0E1116] border-white/10"
    : "bg-[#F8F6F1] border-black/10";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden ${surface}`}
      >
        <div
          className={`flex items-center justify-between px-5 py-3.5 border-b ${isDark ? "border-white/10" : "border-black/10"}`}
        >
          <div className="flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Automated Review Studio</h2>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`flex items-center rounded-lg p-0.5 ${isDark ? "bg-white/5" : "bg-black/5"}`}
            >
              {(["week", "month"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap ${
                    period === p
                      ? "bg-amber-500 text-neutral-950"
                      : "opacity-65 hover:opacity-100"
                  }`}
                >
                  {p === "week" ? "7 Days" : "30 Days"}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg opacity-65 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Metric Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={`rounded-xl border p-3 ${tile}`}>
              <div className="flex items-center gap-1.5 text-[11px] opacity-60">
                <NotebookPen className="w-3.5 h-3.5 text-amber-500" />
                <span>Notes</span>
              </div>
              <div className="mt-1 text-xl font-semibold tabular-nums">
                {stats.editedCount}
              </div>
              <div className="text-[10.5px] opacity-55 tabular-nums">
                {stats.createdCount} new
              </div>
            </div>

            <div className={`rounded-xl border p-3 ${tile}`}>
              <div className="flex items-center gap-1.5 text-[11px] opacity-60">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Tasks Done</span>
              </div>
              <div className="mt-1 text-xl font-semibold tabular-nums">
                {stats.completedCount}
              </div>
              <div className="text-[10.5px] opacity-55 tabular-nums">
                {stats.overdueCount} overdue
              </div>
            </div>

            <div className={`rounded-xl border p-3 ${tile}`}>
              <div className="flex items-center gap-1.5 text-[11px] opacity-60">
                <Flame className="w-3.5 h-3.5 text-rose-400" />
                <span>Habits</span>
              </div>
              <div className="mt-1 text-xl font-semibold tabular-nums">
                {stats.avgHabitRate}%
              </div>
              <div className="text-[10.5px] opacity-55 tabular-nums">
                {habits.habits.length} tracked
              </div>
            </div>

            <div className={`rounded-xl border p-3 ${tile}`}>
              <div className="flex items-center gap-1.5 text-[11px] opacity-60">
                <Timer className="w-3.5 h-3.5 text-sky-400" />
                <span>Focus</span>
              </div>
              <div className="mt-1 text-xl font-semibold tabular-nums">
                {(stats.focusMinutes / 60).toFixed(1)}h
              </div>
              <div className="text-[10.5px] opacity-55 tabular-nums">
                {stats.focusSessions} sessions
              </div>
            </div>
          </div>

          {/* Habit Breakdown */}
          <div className={`rounded-xl border p-4 space-y-2.5 ${tile}`}>
            <div className="text-xs font-semibold">Habit Consistency</div>
            {stats.habitRates.length === 0 ? (
              <p className="text-xs opacity-55">No habits configured yet.</p>
            ) : (
              <div className="space-y-2">
                {stats.habitRates.map((h) => (
                  <div key={h.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span>{h.label}</span>
                      <span className="tabular-nums opacity-75">{h.rate}%</span>
                    </div>
                    <div
                      className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? "bg-white/10" : "bg-black/10"}`}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${h.rate}%`,
                          backgroundColor: h.colorHex,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Focus Ledger & Recall Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className={`rounded-xl border p-4 space-y-2 ${tile}`}>
              <div className="text-xs font-semibold">Focus Time Ledger</div>
              {stats.topFolders.length === 0 ? (
                <p className="text-xs opacity-55">
                  Complete a Focus Studio session to populate your folder
                  ledger.
                </p>
              ) : (
                stats.topFolders.map(([folder, mins]) => (
                  <div
                    key={folder}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="truncate">{folder}</span>
                    <span className="tabular-nums font-medium text-amber-500">
                      {mins}m
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className={`rounded-xl border p-4 space-y-2 ${tile}`}>
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <BookOpenCheck className="w-3.5 h-3.5 text-violet-400" />
                <span>Spaced Repetition</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-semibold tabular-nums">
                  {stats.srs.retentionRate}%
                </span>
                <span className="text-[11px] opacity-60">retention</span>
              </div>
              <div className="text-[11px] opacity-65 tabular-nums">
                {stats.srs.masteredCount} mastered · {stats.srs.dueCount} due ·{" "}
                {stats.cardsCount} total cards
              </div>
            </div>
          </div>

          {/* Unified Deduped Threads */}
          {stats.unifiedThreads.length > 0 && (
            <div className={`rounded-xl border p-4 space-y-2 ${tile}`}>
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold">
                  Unified Task &amp; Focus Threads (Deduped)
                </div>
                <span className="text-[10.5px] opacity-60">
                  Merged by noteId &amp; title
                </span>
              </div>
              <div className="space-y-1.5">
                {stats.unifiedThreads.map((th) => (
                  <div
                    key={th.id}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${th.done ? "bg-emerald-500" : "bg-amber-500"}`}
                      />
                      <span className="truncate font-medium">{th.title}</span>
                      <span className="text-[10px] opacity-55 shrink-0">
                        {th.sources.join(" + ")}
                      </span>
                    </div>
                    <span className="tabular-nums text-[11px] opacity-80 shrink-0">
                      {th.focusMinutes > 0 ? `${th.focusMinutes}m` : "Done"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Overdue */}
          {stats.overdueTitles.length > 0 && (
            <div className={`rounded-xl border p-4 space-y-1.5 ${tile}`}>
              <div className="text-xs font-semibold text-rose-400">
                Carry-Over / Overdue
              </div>
              {stats.overdueTitles.map((t, idx) => (
                <div key={idx} className="text-xs opacity-80 truncate">
                  • {t}
                </div>
              ))}
            </div>
          )}

          {/* Save CTA */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs opacity-60 tabular-nums">
              {stats.totalWords.toLocaleString()} words touched this {period}
            </span>
            <button
              type="button"
              onClick={handleSaveJournal}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              {savedNotice ? "Saved to Journal!" : "Save as Journal Note"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
