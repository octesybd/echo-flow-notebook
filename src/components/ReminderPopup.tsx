import { AnimatePresence, motion } from "motion/react";
import {
  AlarmClock,
  BellRing,
  Check,
  Clock,
  ExternalLink,
  FileText,
  Lock,
  Paperclip,
  X,
} from "lucide-react";
import type { CustomColorScheme, Note } from "../types";
import { resolvePalette } from "../lib/palettes";

export interface ActiveReminderPopup {
  key: string;
  note: Note;
  phase: "early" | "due";
  leadMinutes: number;
  triggeredAt: number;
}

export const REMINDER_LEAD_OPTIONS = [
  { minutes: 0, label: "At exact time" },
  { minutes: 5, label: "5 min before" },
  { minutes: 10, label: "10 min before" },
  { minutes: 15, label: "15 min before" },
  { minutes: 30, label: "30 min before" },
  { minutes: 60, label: "1 hour before" },
] as const;

export function formatLeadLabel(minutes?: number): string {
  const m =
    typeof minutes === "number" && Number.isFinite(minutes)
      ? Math.max(0, Math.round(minutes))
      : 0;
  if (m === 0) return "At exact time";
  if (m === 60) return "1 hr early";
  if (m > 60 && m % 60 === 0) return `${m / 60} hr early`;
  return `${m}m early`;
}

function stripMarkdownPreview(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, "[Code]")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/<\/?(?:u|mark)>/gi, "")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a)
    .replace(/[*_~`>]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface ReminderPopupProps {
  alerts: ActiveReminderPopup[];
  customPalettes: CustomColorScheme[];
  isDark: boolean;
  onOpenNote: (alert: ActiveReminderPopup) => void;
  onMarkDone: (alert: ActiveReminderPopup) => void;
  onSnooze: (alert: ActiveReminderPopup, minutes: number) => void;
  onDismiss: (key: string) => void;
}

export function ReminderPopup({
  alerts,
  customPalettes,
  isDark,
  onOpenNote,
  onMarkDone,
  onSnooze,
  onDismiss,
}: ReminderPopupProps) {
  if (alerts.length === 0) return null;

  const visible = alerts.slice(0, 3);

  return (
    <div
      className="fixed top-20 right-4 sm:right-6 z-[60] w-[calc(100vw-2rem)] sm:w-[380px] space-y-2.5 pointer-events-none no-print"
      aria-live="polite"
      aria-label="Scheduled reminder notifications"
    >
      <AnimatePresence>
        {visible.map((alert) => {
          const { note, phase, leadMinutes } = alert;
          const pal = resolvePalette(note.color, customPalettes);
          const cardBg = isDark ? pal.darkBg : pal.lightBg;
          const cardBorder = isDark ? pal.darkBorder : pal.lightBorder;
          const dueMs = note.dueAt ?? alert.triggeredAt;
          const dueTimeStr = new Date(dueMs).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          });
          const minsUntilDue = Math.max(
            1,
            Math.round((dueMs - Date.now()) / 60_000),
          );
          const preview = note.isEncrypted
            ? ""
            : stripMarkdownPreview(note.content || "");

          return (
            <motion.div
              key={alert.key}
              initial={{ opacity: 0, x: 28, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.95 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              role="alertdialog"
              aria-label={`Reminder: ${note.title}`}
              className="pointer-events-auto rounded-2xl border shadow-2xl overflow-hidden backdrop-blur-md"
              style={{
                backgroundColor: cardBg,
                borderColor: cardBorder,
                borderLeftWidth: "5px",
                borderLeftColor: pal.swatch,
              }}
            >
              <div className="p-3.5 sm:p-4 space-y-2.5">
                {/* Top Status Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        phase === "due"
                          ? "bg-rose-500/18 text-rose-600 dark:text-rose-300"
                          : "bg-amber-500/18 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {phase === "due" ? (
                        <BellRing className="h-3 w-3 animate-pulse" />
                      ) : (
                        <AlarmClock className="h-3 w-3" />
                      )}
                      <span>
                        {phase === "due"
                          ? `Due Now · ${dueTimeStr}`
                          : `In ${minsUntilDue || leadMinutes}m · ${dueTimeStr}`}
                      </span>
                    </span>
                    <span className="text-[10.5px] font-medium opacity-70 truncate">
                      {note.category}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDismiss(alert.key)}
                    aria-label="Dismiss reminder popup"
                    className="p-1 rounded-lg opacity-65 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Title & Readable Note/Reminder Snippet */}
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenNote(alert)}
                    className="text-left group cursor-pointer w-full"
                  >
                    <h4 className="text-sm font-bold leading-snug group-hover:underline flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 shrink-0 opacity-75" />
                      <span className="truncate">
                        {note.title || "Scheduled Reminder"}
                      </span>
                    </h4>
                  </button>

                  {note.isEncrypted ? (
                    <p className="mt-1 text-xs opacity-75 inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      Encrypted note — click Open Note to unlock and read.
                    </p>
                  ) : preview ? (
                    <p className="mt-1 text-xs text-[#4B5563] dark:text-[#C4CBD6] line-clamp-3 leading-relaxed">
                      {preview}
                    </p>
                  ) : null}

                  {note.attachments.length > 0 && (
                    <div className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] opacity-75">
                      <Paperclip className="h-3 w-3" />
                      <span>
                        {note.attachments.length} attachment
                        {note.attachments.length === 1 ? "" : "s"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Quick Actions: Open Note · Done · Snooze */}
                <div className="pt-1.5 border-t border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenNote(alert)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>{note.dueAt ? "Open Reminder" : "Open Item"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkDone(alert)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-black/12 dark:border-white/15 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      <Check className="h-3 w-3" />
                      <span>Done</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1 text-[10.5px]">
                    <Clock className="h-3 w-3 opacity-60 mr-0.5" />
                    {[5, 10, 15].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => onSnooze(alert, mins)}
                        title={`Snooze ${mins} minutes`}
                        className="px-1.5 py-1 rounded-md border border-black/10 dark:border-white/12 hover:bg-black/8 dark:hover:bg-white/10 font-medium cursor-pointer"
                      >
                        +{mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
      {alerts.length > 3 && (
        <div className="pointer-events-auto text-center text-[11px] font-medium px-3 py-1 rounded-lg bg-[#14171D]/90 text-white shadow-lg border border-white/10">
          +{alerts.length - 3} more active reminder
          {alerts.length - 3 === 1 ? "" : "s"}
        </div>
      )}
    </div>
  );
}
