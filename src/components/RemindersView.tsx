import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlarmClock,
  Bell,
  BellOff,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Music2,
  Pencil,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { parseNaturalReminderInput } from "../lib/naturalDate";
import type {
  CustomColorScheme,
  Note,
  NoteColorKey,
  NoteFolder,
  NotificationToneId,
  RecurrenceRule,
} from "../types";
import {
  BUILT_IN_COLOR_KEYS,
  BUILT_IN_PALETTES,
  resolvePalette,
} from "../lib/palettes";
import { NOTIFICATION_TONES, soundscapeEngine } from "../lib/soundscapes";
import { formatLeadLabel, REMINDER_LEAD_OPTIONS } from "./ReminderPopup";

interface RemindersViewProps {
  notes: Note[];
  folders: NoteFolder[];
  customPalettes: CustomColorScheme[];
  isDark: boolean;
  defaultTone: NotificationToneId;
  defaultLeadMinutes?: number;
  notificationsEnabled: boolean;
  searchQuery: string;
  colorFilter: NoteColorKey | null;
  onChangeColorFilter: (color: NoteColorKey | null) => void;
  onCreateReminder: (input: {
    title: string;
    details: string;
    dueAt: number;
    color: NoteColorKey;
    recurrence: RecurrenceRule;
    category: string;
    notificationTone: NotificationToneId;
    notifyBeforeMinutes: number;
  }) => Promise<void> | void;
  onUpdateReminder: (updated: Note) => Promise<void> | void;
  onDeleteReminder: (note: Note) => Promise<void> | void;
  onEditReminder?: (note: Note) => void;
  onOpenAsNote: (note: Note) => void;
  onChangeDefaultTone: (tone: NotificationToneId) => void;
  onToggleNotifications: () => Promise<void> | void;
  onTestPopup?: () => void;
  onNotify: (msg: string) => void;
}

function toLocalInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function formatDueRelative(
  dueAt: number,
  now: number,
): { label: string; overdue: boolean } {
  const diff = dueAt - now;
  const absMins = Math.round(Math.abs(diff) / 60_000);
  const absHours = Math.floor(absMins / 60);
  const d = new Date(dueAt);
  const timeStr = d.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  const dateStr = d.toLocaleDateString([], { month: "short", day: "numeric" });

  if (diff < 0) {
    if (absMins < 60)
      return { label: `Overdue ${absMins}m · ${timeStr}`, overdue: true };
    if (absHours < 24)
      return { label: `Overdue ${absHours}h · ${timeStr}`, overdue: true };
    return { label: `Overdue · ${dateStr}, ${timeStr}`, overdue: true };
  }
  if (absMins < 60)
    return {
      label: `In ${Math.max(1, absMins)}m · ${timeStr}`,
      overdue: false,
    };
  const today = new Date(now);
  if (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  ) {
    return { label: `Today · ${timeStr}`, overdue: false };
  }
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate()
  ) {
    return { label: `Tomorrow · ${timeStr}`, overdue: false };
  }
  return { label: `${dateStr} · ${timeStr}`, overdue: false };
}

function formatStreamTime(dueAt: number): { time: string; sub: string } {
  const d = new Date(dueAt);
  const now = new Date();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return { time, sub: "Today" };
  }
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate()
  ) {
    return { time, sub: "Tom" };
  }
  return {
    time,
    sub: d.toLocaleDateString([], { month: "short", day: "numeric" }),
  };
}

export function RemindersView({
  notes,
  folders,
  customPalettes,
  isDark,
  defaultTone,
  defaultLeadMinutes = 10,
  notificationsEnabled,
  searchQuery,
  colorFilter,
  onChangeColorFilter,
  onCreateReminder,
  onUpdateReminder,
  onDeleteReminder,
  onEditReminder,
  onOpenAsNote,
  onChangeDefaultTone,
  onToggleNotifications,
  onTestPopup,
  onNotify,
}: RemindersViewProps) {
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [dueInput, setDueInput] = useState(() =>
    toLocalInputValue(Date.now() + 60 * 60 * 1000),
  );
  const [selectedColor, setSelectedColor] = useState<NoteColorKey>(
    colorFilter ?? "amber",
  );
  const [recurrence, setRecurrence] = useState<RecurrenceRule>("none");
  const [category, setCategory] = useState(
    () =>
      folders.find((f) => f.name === "Work")?.name ??
      folders[0]?.name ??
      "Ideas",
  );
  const [tone, setTone] = useState<NotificationToneId>(defaultTone);
  const presetMatch = REMINDER_LEAD_OPTIONS.some(
    (o) => o.minutes === defaultLeadMinutes,
  );
  const [leadSelect, setLeadSelect] = useState<string>(
    presetMatch ? String(defaultLeadMinutes) : "custom",
  );
  const [customLeadMins, setCustomLeadMins] = useState<number>(
    defaultLeadMinutes > 0 ? defaultLeadMinutes : 10,
  );
  const [showTonePicker, setShowTonePicker] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [colorPickerNoteId, setColorPickerNoteId] = useState<string | null>(
    null,
  );
  const [manualScheduleOverride, setManualScheduleOverride] = useState(false);
  const [contextFilter, setContextFilter] = useState<string | null>(null);
  const [expandedSubtasksId, setExpandedSubtasksId] = useState<string | null>(
    null,
  );
  const [newSubtaskDraft, setNewSubtaskDraft] = useState("");

  const CONTEXT_TAGS = ["@desk", "@errands", "@quick-5m", "@calls", "@deep"];

  // Celebratory momentum burst when checking off a task
  const [celebratePulse, setCelebratePulse] = useState(0);
  const [showBurst, setShowBurst] = useState(false);
  const burstTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    };
  }, []);

  const triggerCelebration = () => {
    setCelebratePulse((c) => c + 1);
    setShowBurst(true);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setShowBurst(false), 1100);
  };

  const parsedQuickInput = useMemo(
    () => parseNaturalReminderInput(title, folders),
    [title, folders],
  );

  const now = Date.now();

  const reminderItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes
      .filter((n) => !n.deletedAt && !n.archived && Boolean(n.dueAt))
      .filter((n) => (colorFilter ? n.color === colorFilter : true))
      .filter((n) =>
        contextFilter
          ? (n.contextTags ?? []).includes(contextFilter) ||
            `${n.title} ${n.content}`.toLowerCase().includes(contextFilter)
          : true,
      )
      .filter((n) => {
        if (!q) return true;
        return `${n.title} ${n.content} ${n.category}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
  }, [notes, colorFilter, contextFilter, searchQuery]);

  const {
    overdueList,
    todayList,
    upcomingList,
    completedList,
    todayDoneCount,
    todayTotalCount,
  } = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTodayMs = startOfToday.getTime();
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    const endOfTodayMs = endOfToday.getTime();

    const overdue: Note[] = [];
    const today: Note[] = [];
    const upcoming: Note[] = [];
    const completed: Note[] = [];
    let doneToday = 0;

    for (const item of reminderItems) {
      if (item.reminderDone) {
        completed.push(item);
        const refTs = item.completedAt ?? item.dueAt ?? 0;
        if (refTs >= startOfTodayMs && refTs <= endOfTodayMs) {
          doneToday += 1;
        }
        continue;
      }
      // Also count recurring tasks completed earlier today (completedAt is today, dueAt bumped ahead)
      if (
        item.completedAt &&
        item.completedAt >= startOfTodayMs &&
        item.completedAt <= endOfTodayMs
      ) {
        doneToday += 1;
      }
      const due = item.dueAt ?? 0;
      if (due < now) {
        overdue.push(item);
      } else if (due <= endOfTodayMs) {
        today.push(item);
      } else {
        upcoming.push(item);
      }
    }
    completed.sort(
      (a, b) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt),
    );
    const remainingToday = today.length;
    return {
      overdueList: overdue,
      todayList: today,
      upcomingList: upcoming,
      completedList: completed,
      todayDoneCount: doneToday,
      todayTotalCount: remainingToday + doneToday,
    };
  }, [reminderItems, now]);

  const todayPercent =
    todayTotalCount > 0
      ? Math.min(100, Math.round((todayDoneCount / todayTotalCount) * 100))
      : 0;
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - todayPercent / 100);

  const applyQuickPreset = (preset: "15m" | "1h" | "tonight" | "tomorrow") => {
    setManualScheduleOverride(true);
    const d = new Date();
    if (preset === "15m") {
      setDueInput(toLocalInputValue(Date.now() + 15 * 60_000));
    } else if (preset === "1h") {
      setDueInput(toLocalInputValue(Date.now() + 60 * 60_000));
    } else if (preset === "tonight") {
      d.setHours(19, 0, 0, 0);
      if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
      setDueInput(toLocalInputValue(d.getTime()));
    } else if (preset === "tomorrow") {
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
      setDueInput(toLocalInputValue(d.getTime()));
    }
  };

  const applyParsedSuggestion = () => {
    if (parsedQuickInput.dueAt) {
      setDueInput(toLocalInputValue(parsedQuickInput.dueAt));
    }
    if (parsedQuickInput.recurrence) {
      setRecurrence(parsedQuickInput.recurrence);
    }
    if (parsedQuickInput.category) {
      setCategory(parsedQuickInput.category);
    }
    if (parsedQuickInput.cleanTitle) {
      setTitle(parsedQuickInput.cleanTitle);
    }
    setManualScheduleOverride(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawTrimmed = title.trim();
    if (!rawTrimmed) {
      onNotify("Enter a reminder title first.");
      return;
    }

    const useNatural =
      !manualScheduleOverride && parsedQuickInput.summaryParts.length > 0;
    const finalTitle =
      useNatural && parsedQuickInput.cleanTitle
        ? parsedQuickInput.cleanTitle
        : rawTrimmed;
    const parsedDue = dueInput
      ? new Date(dueInput).getTime()
      : Date.now() + 60 * 60_000;
    const dueAt =
      useNatural && parsedQuickInput.dueAt
        ? parsedQuickInput.dueAt
        : Number.isFinite(parsedDue)
          ? parsedDue
          : Date.now() + 60 * 60_000;
    const finalRecurrence =
      useNatural && parsedQuickInput.recurrence
        ? parsedQuickInput.recurrence
        : recurrence;
    const finalCategory =
      useNatural && parsedQuickInput.category
        ? parsedQuickInput.category
        : category;

    const resolvedLead =
      leadSelect === "custom"
        ? Math.max(0, Math.min(1440, Math.round(customLeadMins || 0)))
        : Number(leadSelect);

    await onCreateReminder({
      title: finalTitle,
      details: details.trim(),
      dueAt,
      color: selectedColor,
      recurrence: finalRecurrence,
      category: finalCategory,
      notificationTone: tone,
      notifyBeforeMinutes: resolvedLead,
    });

    setTitle("");
    setDetails("");
    setManualScheduleOverride(false);
    setDueInput(toLocalInputValue(Date.now() + 60 * 60_000));
  };

  const handleToggleDone = async (item: Note) => {
    if (
      !item.reminderDone &&
      (item.recurrence === "daily" || item.recurrence === "weekly")
    ) {
      const stepMs =
        item.recurrence === "daily"
          ? 24 * 60 * 60 * 1000
          : 7 * 24 * 60 * 60 * 1000;
      const base = Math.max(item.dueAt ?? Date.now(), Date.now());
      const nextDue = base + stepMs;
      triggerCelebration();
      await onUpdateReminder({
        ...item,
        dueAt: nextDue,
        reminderDone: false,
        completedAt: Date.now(),
        updatedAt: Date.now(),
        dirty: true,
      });
      onNotify(
        `Completed! Next ${item.recurrence} reminder set for ${new Date(nextDue).toLocaleDateString()}.`,
      );
      return;
    }

    const nextDone = !item.reminderDone;
    if (nextDone) triggerCelebration();
    await onUpdateReminder({
      ...item,
      reminderDone: nextDone,
      completedAt: nextDone ? Date.now() : undefined,
      updatedAt: Date.now(),
      dirty: true,
    });
    if (nextDone) {
      onNotify(`Completed "${item.title}".`);
    }
  };

  const handleSnooze = async (
    item: Note,
    preset: "5m" | "10m" | "15m" | "1h" | "tomorrow",
  ) => {
    let nextDue = Date.now() + 15 * 60_000;
    let snoozeMins = 15;
    if (preset === "5m") {
      snoozeMins = 5;
      nextDue = Date.now() + 5 * 60_000;
    }
    if (preset === "10m") {
      snoozeMins = 10;
      nextDue = Date.now() + 10 * 60_000;
    }
    if (preset === "1h") {
      snoozeMins = 60;
      nextDue = Date.now() + 60 * 60_000;
    }
    if (preset === "tomorrow") {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
      nextDue = d.getTime();
      snoozeMins = Math.round((nextDue - Date.now()) / 60_000);
    }
    const currentLead = item.notifyBeforeMinutes ?? defaultLeadMinutes;
    await onUpdateReminder({
      ...item,
      dueAt: nextDue,
      notifyBeforeMinutes:
        snoozeMins <= currentLead ? 0 : item.notifyBeforeMinutes,
      reminderDone: false,
      updatedAt: Date.now(),
      dirty: true,
    });
    onNotify(
      `Snoozed "${item.title}" to ${new Date(nextDue).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })}.`,
    );
  };

  const handleChangeItemColor = async (item: Note, nextColor: NoteColorKey) => {
    setColorPickerNoteId(null);
    await onUpdateReminder({
      ...item,
      color: nextColor,
      updatedAt: Date.now(),
      dirty: true,
    });
  };

  const handleToggleSubtask = async (item: Note, subId: string) => {
    const list = (item.subtasks ?? []).map((s) =>
      s.id === subId ? { ...s, done: !s.done } : s,
    );
    await onUpdateReminder({
      ...item,
      subtasks: list,
      updatedAt: Date.now(),
      dirty: true,
    });
  };

  const handleAddSubtask = async (item: Note, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const nextList = [
      ...(item.subtasks ?? []),
      {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        text: clean,
        done: false,
      },
    ];
    await onUpdateReminder({
      ...item,
      subtasks: nextList,
      updatedAt: Date.now(),
      dirty: true,
    });
    setNewSubtaskDraft("");
  };

  const handleToggleContextTag = async (item: Note, tag: string) => {
    const cur = item.contextTags ?? [];
    const next = cur.includes(tag)
      ? cur.filter((t) => t !== tag)
      : [...cur, tag];
    await onUpdateReminder({
      ...item,
      contextTags: next,
      updatedAt: Date.now(),
      dirty: true,
    });
  };

  const handleClearCompleted = async () => {
    for (const item of completedList) {
      await onDeleteReminder(item);
    }
  };

  const activeToneMeta =
    NOTIFICATION_TONES.find((t) => t.id === defaultTone) ??
    NOTIFICATION_TONES[0];

  const renderTimelineItem = (
    item: Note,
    idx: number,
    totalInGroup: number,
    options?: { timeline?: boolean; isOverdue?: boolean },
  ) => {
    const pal = resolvePalette(item.color, customPalettes);
    const cardBg = isDark ? pal.darkBg : pal.lightBg;
    const cardBorder = isDark ? pal.darkBorder : pal.lightBorder;
    const { label: dueLabel, overdue } = formatDueRelative(
      item.dueAt ?? now,
      now,
    );
    const toneMeta = NOTIFICATION_TONES.find(
      (t) => t.id === (item.notificationTone ?? defaultTone),
    );
    const streamStamp = formatStreamTime(item.dueAt ?? now);
    const useTimeline = options?.timeline ?? true;
    const isLast = idx === totalInGroup - 1;

    const cardNode = (
      <div
        className={`relative flex-1 min-w-0 rounded-2xl border p-3.5 sm:p-4 transition-all ${
          item.reminderDone ? "opacity-60" : "shadow-xs hover:shadow-md"
        }`}
        style={{
          backgroundColor: cardBg,
          borderColor: cardBorder,
        }}
      >
        <div className="flex items-start gap-3">
          {/* Complete circular checkbox */}
          <button
            type="button"
            onClick={() => void handleToggleDone(item)}
            aria-label={
              item.reminderDone ? "Mark as not done" : "Mark reminder complete"
            }
            className="mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            style={{
              borderColor: pal.swatch,
              backgroundColor: item.reminderDone ? pal.swatch : "transparent",
            }}
          >
            {item.reminderDone && (
              <Check className="h-3 w-3 text-[#14161A] stroke-[3]" />
            )}
          </button>

          {/* Content (click to open Reminder & To-Do Editor) */}
          <div className="flex-1 min-w-0">
            <div
              onClick={() => (onEditReminder ?? onOpenAsNote)(item)}
              className="cursor-pointer group"
              title="Click to edit reminder, checklist & schedule"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: pal.swatch }}
                  />
                  <h3
                    className={`text-sm font-semibold truncate group-hover:underline ${
                      item.reminderDone ? "line-through opacity-75" : ""
                    }`}
                  >
                    {item.title}
                  </h3>
                  <span
                    className="text-[10.5px] font-medium opacity-75 shrink-0"
                    style={{ color: pal.swatch }}
                  >
                    · {pal.label}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                      !item.reminderDone && overdue
                        ? "text-rose-500 font-semibold"
                        : "text-[#6B7280] dark:text-[#98A0AE]"
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    {dueLabel}
                  </span>
                  {(item.notifyBeforeMinutes ?? defaultLeadMinutes) > 0 && (
                    <span
                      title={`Popup alert ${item.notifyBeforeMinutes ?? defaultLeadMinutes} min before & at due time`}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/14 text-amber-700 dark:text-amber-300 text-[10px] font-medium"
                    >
                      {formatLeadLabel(
                        item.notifyBeforeMinutes ?? defaultLeadMinutes,
                      )}
                    </span>
                  )}
                  {item.recurrence && item.recurrence !== "none" && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/8 dark:bg-white/10 text-[10px] font-medium capitalize">
                      <Repeat className="h-2.5 w-2.5" />
                      {item.recurrence}
                    </span>
                  )}
                </div>
              </div>

              {item.content.trim() && (
                <p className="mt-1 text-xs text-[#525866] dark:text-[#A5AEBD] line-clamp-2">
                  {item.content.trim()}
                </p>
              )}
            </div>

            {/* Subtasks rollup bar & inline nested editor */}
            {(() => {
              const subs = item.subtasks ?? [];
              const subDone = subs.filter((s) => s.done).length;
              const pct =
                subs.length > 0 ? Math.round((subDone / subs.length) * 100) : 0;
              const blockedBy = (item.dependsOnIds ?? [])
                .map((id) => notes.find((n) => n.id === id))
                .filter((n): n is Note =>
                  Boolean(n && !n.reminderDone && !n.deletedAt),
                );
              const isExpanded = expandedSubtasksId === item.id;
              return (
                <div className="mt-2 space-y-1.5">
                  {blockedBy.length > 0 && (
                    <p className="text-[10.5px] font-medium text-amber-600 dark:text-amber-300">
                      Blocked by:{" "}
                      {blockedBy.map((b) => b.title || "Untitled").join(", ")}
                    </p>
                  )}
                  {(subs.length > 0 || isExpanded) && (
                    <div className="space-y-1">
                      {subs.length > 0 && (
                        <div className="flex items-center gap-2 text-[10.5px] font-mono tabular-nums opacity-80">
                          <div className="flex-1 h-1.5 rounded-full bg-black/10 dark:bg-white/12 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span>
                            {subDone}/{subs.length} ({pct}%)
                          </span>
                        </div>
                      )}
                      {isExpanded && (
                        <div className="pt-1 space-y-1">
                          {subs.map((sub) => (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() =>
                                void handleToggleSubtask(item, sub.id)
                              }
                              className="flex items-center gap-2 w-full text-left text-xs py-0.5 cursor-pointer hover:opacity-90"
                            >
                              <span
                                className={`h-3.5 w-3.5 rounded border flex items-center justify-center shrink-0 ${
                                  sub.done
                                    ? "bg-emerald-500 border-emerald-500 text-white"
                                    : "border-black/25 dark:border-white/25"
                                }`}
                              >
                                {sub.done && <Check className="h-2.5 w-2.5" />}
                              </span>
                              <span
                                className={
                                  sub.done ? "line-through opacity-55" : ""
                                }
                              >
                                {sub.text}
                              </span>
                            </button>
                          ))}
                          <div className="flex items-center gap-1.5 pt-1">
                            <input
                              type="text"
                              value={newSubtaskDraft}
                              onChange={(e) =>
                                setNewSubtaskDraft(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void handleAddSubtask(item, newSubtaskDraft);
                                }
                              }}
                              placeholder="Add subtask step + Enter…"
                              className="flex-1 min-w-0 px-2 py-1 rounded-md border border-black/12 dark:border-white/14 bg-white/70 dark:bg-black/25 text-[11px] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                void handleAddSubtask(item, newSubtaskDraft)
                              }
                              className="px-2 py-1 rounded-md text-[11px] font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
                            >
                              Add
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1 pt-1">
                            {CONTEXT_TAGS.map((tg) => {
                              const on = (item.contextTags ?? []).includes(tg);
                              return (
                                <button
                                  key={tg}
                                  type="button"
                                  onClick={() =>
                                    void handleToggleContextTag(item, tg)
                                  }
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                                    on
                                      ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/15 text-[var(--echo-accent)] font-semibold"
                                      : "border-black/10 dark:border-white/12 opacity-60 hover:opacity-100"
                                  }`}
                                >
                                  {tg}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSubtasksId((cur) =>
                        cur === item.id ? null : item.id,
                      )
                    }
                    className="text-[10.5px] font-medium opacity-65 hover:opacity-100 cursor-pointer"
                  >
                    {isExpanded
                      ? "Hide subtasks & context"
                      : `+ Subtasks / context (${subs.length})`}
                  </button>
                </div>
              );
            })()}

            {/* Action bar with quick-snooze chips */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {/* Quick color switcher */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setColorPickerNoteId((id) =>
                        id === item.id ? null : item.id,
                      )
                    }
                    title="Change color code"
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-black/10 dark:border-white/12 hover:bg-black/6 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: pal.swatch }}
                    />
                    <span>Color</span>
                  </button>
                  {colorPickerNoteId === item.id && (
                    <div className="absolute left-0 top-8 z-20 flex items-center gap-1.5 p-2 rounded-xl border border-black/12 dark:border-white/15 bg-white dark:bg-[#161A22] shadow-xl">
                      {BUILT_IN_COLOR_KEYS.map((k) => {
                        const cp = BUILT_IN_PALETTES[k];
                        return (
                          <button
                            key={k}
                            type="button"
                            title={`${cp.label} (${cp.suggestedTag})`}
                            onClick={() => void handleChangeItemColor(item, k)}
                            className={`h-5 w-5 rounded-full cursor-pointer transition-transform ${
                              item.color === k
                                ? "ring-2 ring-offset-1 ring-[#E5A235] scale-110"
                                : "hover:scale-110"
                            }`}
                            style={{ backgroundColor: cp.swatch }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Swipe-style quick snooze chips */}
                {!item.reminderDone && (
                  <div className="inline-flex items-center gap-1 rounded-lg bg-black/[0.03] dark:bg-white/[0.04] p-0.5 border border-black/8 dark:border-white/10">
                    {(
                      [
                        { id: "5m", label: "+5m" },
                        { id: "10m", label: "+10m" },
                        { id: "1h", label: "+1h" },
                        { id: "tomorrow", label: "Tomorrow" },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => void handleSnooze(item, s.id)}
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium hover:bg-black/8 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}

                {toneMeta && (
                  <button
                    type="button"
                    onClick={() =>
                      soundscapeEngine.playNotificationTone(toneMeta.id)
                    }
                    title={`Tone: ${toneMeta.label} (click to preview)`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-black/10 dark:border-white/12 text-[#6B7280] dark:text-[#98A0AE] hover:text-[#14161A] dark:hover:text-white cursor-pointer"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span className="hidden sm:inline">{toneMeta.label}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1">
                {onEditReminder && (
                  <button
                    type="button"
                    onClick={() => onEditReminder(item)}
                    title="Edit reminder, tasks & schedule"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-[var(--echo-accent)]/15 text-[var(--echo-accent)] hover:bg-[var(--echo-accent)]/25 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenAsNote(item)}
                  title="Open in Full Notebook editor"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                >
                  <FileText className="h-3 w-3" />
                  <span className="hidden sm:inline">Full Note</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteReminder(item)}
                  aria-label="Delete reminder"
                  title="Delete reminder"
                  className="p-1.5 rounded-md text-[#6B7280] hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );

    if (!useTimeline) {
      return <div key={item.id}>{cardNode}</div>;
    }

    return (
      <div
        key={item.id}
        className="relative flex gap-2.5 sm:gap-4 items-stretch"
      >
        {/* Chronological Time-Stream Gutter & Node */}
        <div className="relative w-14 sm:w-20 shrink-0 flex flex-col items-end pt-3.5 pr-3 sm:pr-4">
          <span
            className={`text-[11px] font-mono font-semibold tabular-nums leading-tight ${
              options?.isOverdue
                ? "text-rose-500"
                : "text-[#14161A] dark:text-[#E5E7EB]"
            }`}
          >
            {streamStamp.time}
          </span>
          <span className="text-[10px] text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
            {streamStamp.sub}
          </span>

          {/* Vertical Timeline Rail */}
          {!isLast && (
            <span
              aria-hidden="true"
              className="absolute right-[5px] sm:right-[7px] top-7 bottom-0 w-px bg-black/12 dark:bg-white/12"
            />
          )}
          {/* Timeline Node Marker */}
          <span
            aria-hidden="true"
            className="absolute right-0 sm:right-[2px] top-4 h-3 w-3 rounded-full ring-4 ring-[#F6F5F1] dark:ring-[#0B0D10]"
            style={{
              backgroundColor: options?.isOverdue ? "#F43F5E" : pal.swatch,
            }}
          />
        </div>

        <div className="flex-1 min-w-0 pb-3">{cardNode}</div>
      </div>
    );
  };

  const selectedPalette = resolvePalette(selectedColor, customPalettes);

  return (
    <div className="space-y-6">
      {/* Today Momentum Ring + Alert Controls Header */}
      <div className="relative overflow-hidden rounded-2xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#151820]/90 backdrop-blur-sm p-4 sm:p-5 space-y-4">
        {/* Subtle celebratory shimmer wave when checking off a task */}
        <AnimatePresence>
          {showBurst && (
            <motion.div
              key={`shimmer-${celebratePulse}`}
              initial={{ x: "-100%", opacity: 0.7 }}
              animate={{ x: "130%", opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent skew-x-[-20deg]"
            />
          )}
        </AnimatePresence>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Today Momentum Circular SVG Ring */}
          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 flex items-center justify-center">
              <svg
                width="64"
                height="64"
                viewBox="0 0 64 64"
                className="-rotate-90"
              >
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    isDark ? "rgba(255,255,255,0.09)" : "rgba(20,22,26,0.08)"
                  }
                  strokeWidth="5.5"
                />
                <motion.circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    todayPercent === 100 ? "#34D399" : "var(--echo-accent)"
                  }
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  initial={false}
                  animate={{ strokeDashoffset: ringDashOffset }}
                  transition={{ type: "spring", stiffness: 160, damping: 24 }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-mono font-bold tabular-nums">
                {todayTotalCount > 0 ? `${todayPercent}%` : "—"}
              </span>

              {/* Celebratory radial burst particles */}
              <AnimatePresence>
                {showBurst && (
                  <motion.svg
                    key={`burst-${celebratePulse}`}
                    width="88"
                    height="88"
                    viewBox="0 0 88 88"
                    initial={{ scale: 0.6, opacity: 1 }}
                    animate={{ scale: 1.18, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.75, ease: "easeOut" }}
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3"
                  >
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                      const rad = (deg * Math.PI) / 180;
                      const x1 = 44 + Math.cos(rad) * 28;
                      const y1 = 44 + Math.sin(rad) * 28;
                      const x2 = 44 + Math.cos(rad) * 40;
                      const y2 = 44 + Math.sin(rad) * 40;
                      return (
                        <line
                          key={deg}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={deg % 90 === 0 ? "#34D399" : "#E5A235"}
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                      );
                    })}
                  </motion.svg>
                )}
              </AnimatePresence>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  className="text-base font-semibold tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Today Momentum
                </h2>
                {todayTotalCount > 0 && (
                  <span className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                    {todayDoneCount}/{todayTotalCount}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                {todayTotalCount === 0
                  ? "Clear day ahead — add a timed reminder below."
                  : todayPercent === 100
                    ? "Everything scheduled for today is complete."
                    : `${todayList.length} remaining today · keep the streak moving`}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11.5px] tabular-nums text-[#4B5563] dark:text-[#C4CBD6]">
                <span
                  className={
                    overdueList.length > 0 ? "text-rose-500 font-semibold" : ""
                  }
                >
                  {overdueList.length} Overdue
                </span>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className="font-medium text-[var(--echo-accent)]">
                  {todayList.length} Today
                </span>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span>{upcomingList.length} Upcoming</span>
                {completedList.length > 0 && (
                  <>
                    <span aria-hidden="true" className="opacity-40">
                      ·
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {completedList.length} Done
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Notification Tone & Desktop Alert Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowTonePicker((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                showTonePicker
                  ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/12 text-[var(--echo-accent)]"
                  : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
              }`}
            >
              <Music2 className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
              <span>Tone: {activeToneMeta.label}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showTonePicker ? "rotate-180" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                soundscapeEngine.playNotificationTone(defaultTone);
                onNotify(`Playing "${activeToneMeta.label}" alert tone.`);
              }}
              title="Preview active alert tone"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Test Sound</span>
            </button>

            {onTestPopup && (
              <button
                type="button"
                onClick={onTestPopup}
                title="Preview floating reminder popup & sound"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
              >
                <AlarmClock className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                <span className="hidden sm:inline">Test Popup</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void onToggleNotifications()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                notificationsEnabled
                  ? "border-transparent bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                  : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
              }`}
            >
              {notificationsEnabled ? (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  <span>Alerts On</span>
                </>
              ) : (
                <>
                  <BellOff className="h-3.5 w-3.5" />
                  <span>Enable Alerts</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Interactive Notification Tone Selector Panel */}
        {showTonePicker && (
          <div className="pt-3 border-t border-black/8 dark:border-white/10">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4]">
                Choose Reminder Notification Tone (Click to preview)
              </span>
              <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                Plays automatically when reminders arrive
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {NOTIFICATION_TONES.map((t) => {
                const selected = defaultTone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onChangeDefaultTone(t.id);
                      setTone(t.id);
                      soundscapeEngine.playNotificationTone(t.id);
                      onNotify(`Selected "${t.label}" reminder tone.`);
                    }}
                    className={`flex items-start justify-between gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/12 ring-1 ring-[var(--echo-accent)]"
                        : "border-black/10 dark:border-white/10 hover:bg-black/4 dark:hover:bg-white/6"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <Volume2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            selected
                              ? "text-[var(--echo-accent)]"
                              : "opacity-60"
                          }`}
                        />
                        <span className="truncate">{t.label}</span>
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5 truncate">
                        {t.description}
                      </div>
                    </div>
                    {selected && (
                      <Check className="h-3.5 w-3.5 text-[var(--echo-accent)] shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Quick Add Reminder Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors"
        style={{
          backgroundColor: isDark
            ? selectedPalette.darkBg
            : selectedPalette.lightBg,
          borderColor: isDark
            ? selectedPalette.darkBorder
            : selectedPalette.lightBorder,
        }}
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 space-y-2">
            <input
              id="quick-reminder-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!e.target.value.trim()) {
                  setManualScheduleOverride(false);
                }
              }}
              placeholder="Try: 'Submit report tomorrow 5pm #work every week' or 'Call Alex in 20m'"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium border border-black/12 dark:border-white/12 bg-white/80 dark:bg-black/25 focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
            />
            {parsedQuickInput.summaryParts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[var(--echo-accent)]/12 border border-[var(--echo-accent)]/25 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-[var(--echo-accent)] shrink-0" />
                  <span className="font-semibold text-[var(--echo-accent)]">
                    Smart detect:
                  </span>
                  {parsedQuickInput.summaryParts.map((part: string) => (
                    <span
                      key={part}
                      className="px-1.5 py-0.5 rounded bg-white/75 dark:bg-black/35 font-medium"
                    >
                      {part}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={applyParsedSuggestion}
                  className="font-semibold text-[var(--echo-accent)] hover:underline cursor-pointer shrink-0"
                >
                  Fill fields
                </button>
              </div>
            )}
            <input
              type="text"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Optional short note or checklist details…"
              className="w-full px-3.5 py-2 rounded-xl text-xs border border-black/10 dark:border-white/10 bg-white/60 dark:bg-black/20 focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
            />
          </div>

          <div className="sm:w-64 space-y-2 shrink-0">
            <input
              type="datetime-local"
              value={dueInput}
              onChange={(e) => {
                setDueInput(e.target.value);
                setManualScheduleOverride(true);
              }}
              aria-label="Reminder date and time"
              className="w-full px-3 py-2.5 rounded-xl text-xs font-medium border border-black/12 dark:border-white/12 bg-white/80 dark:bg-black/25 focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
            />
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "15m", label: "+15m" },
                  { id: "1h", label: "+1h" },
                  { id: "tonight", label: "Tonight 7p" },
                  { id: "tomorrow", label: "Tom 9a" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyQuickPreset(p.id)}
                  className="px-2 py-1 rounded-md text-[11px] font-medium border border-black/12 dark:border-white/15 bg-white/60 dark:bg-black/20 hover:bg-white dark:hover:bg-black/35 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Composer Row: Color Codes + Repeat + Folder + Tone + Add Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            {/* Color Code Picker */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-medium opacity-75 mr-1">
                Color:
              </span>
              {BUILT_IN_COLOR_KEYS.map((k) => {
                const pal = BUILT_IN_PALETTES[k];
                const active = selectedColor === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedColor(k)}
                    title={`${pal.label} · ${pal.suggestedTag}`}
                    aria-label={`Color ${pal.label}`}
                    className={`h-6 w-6 rounded-full cursor-pointer transition-transform ${
                      active
                        ? "ring-2 ring-offset-2 ring-[var(--echo-accent)] scale-110"
                        : "opacity-80 hover:opacity-100 hover:scale-105"
                    }`}
                    style={{ backgroundColor: pal.swatch }}
                  />
                );
              })}
              <span className="ml-1 text-[11px] font-medium opacity-80 hidden md:inline">
                {selectedPalette.label} · {selectedPalette.suggestedTag}
              </span>
            </div>

            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
              aria-label="Repeat frequency"
              className="px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/15 bg-white/80 dark:bg-[#171A21] cursor-pointer"
            >
              <option value="none">One-time</option>
              <option value="daily">Repeat Daily</option>
              <option value="weekly">Repeat Weekly</option>
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Reminder folder"
              className="px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/15 bg-white/80 dark:bg-[#171A21] cursor-pointer"
            >
              {folders.map((f) => (
                <option key={f.id} value={f.name}>
                  {f.name}
                </option>
              ))}
              {folders.length === 0 && <option value="General">General</option>}
            </select>

            <select
              value={leadSelect}
              onChange={(e) => setLeadSelect(e.target.value)}
              aria-label="Early popup alert timing"
              title="When to show advance reminder popup before due time"
              className="px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/15 bg-white/80 dark:bg-[#171A21] cursor-pointer"
            >
              {REMINDER_LEAD_OPTIONS.map((opt) => (
                <option key={opt.minutes} value={String(opt.minutes)}>
                  Alert: {opt.label}
                </option>
              ))}
              <option value="custom">Alert: Custom mins…</option>
            </select>

            {leadSelect === "custom" && (
              <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs border border-black/12 dark:border-white/15 bg-white/80 dark:bg-[#171A21]">
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={customLeadMins}
                  onChange={(e) =>
                    setCustomLeadMins(
                      Math.max(1, Math.min(1440, Number(e.target.value) || 1)),
                    )
                  }
                  className="w-12 bg-transparent text-xs font-medium focus:outline-none tabular-nums"
                  aria-label="Custom minutes before reminder"
                />
                <span className="text-[11px] opacity-75">m before</span>
              </label>
            )}

            <select
              value={tone}
              onChange={(e) => {
                const nextTone = e.target.value as NotificationToneId;
                setTone(nextTone);
                soundscapeEngine.playNotificationTone(nextTone);
              }}
              aria-label="Reminder notification tone"
              className="px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/15 bg-white/80 dark:bg-[#171A21] cursor-pointer"
            >
              {NOTIFICATION_TONES.map((t) => (
                <option key={t.id} value={t.id}>
                  Tone: {t.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Add Reminder</span>
          </button>
        </div>
      </form>

      {/* Color Code Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => onChangeColorFilter(null)}
          className={`px-3 py-1.5 rounded-lg font-medium border transition-colors cursor-pointer ${
            colorFilter === null
              ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] border-transparent"
              : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8"
          }`}
        >
          All Colors
        </button>
        {BUILT_IN_COLOR_KEYS.map((k) => {
          const pal = BUILT_IN_PALETTES[k];
          const active = colorFilter === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => onChangeColorFilter(active ? null : k)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/12 font-semibold"
                  : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: pal.swatch }}
              />
              <span>{pal.label}</span>
            </button>
          );
        })}

        <span className="h-4 w-px bg-black/12 dark:bg-white/12 mx-1" />

        {CONTEXT_TAGS.map((tg) => {
          const active = contextFilter === tg;
          return (
            <button
              key={tg}
              type="button"
              onClick={() => setContextFilter(active ? null : tg)}
              className={`px-2 py-1 rounded-lg font-mono text-[11px] border transition-colors cursor-pointer ${
                active
                  ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/18 text-[var(--echo-accent)] font-semibold"
                  : "border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
              }`}
            >
              {tg}
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {reminderItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 py-14 px-6 text-center">
          <CalendarClock className="h-10 w-10 mx-auto mb-3 text-[var(--echo-accent)] opacity-80" />
          <h3 className="text-base font-semibold">
            No reminders scheduled yet
          </h3>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-[#8E96A4] max-w-md mx-auto">
            Add a timed reminder above, pick a color code and notification tone,
            and EchoFlow will automatically save and alert you when it is due.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overdue Time-Stream */}
          {overdueList.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-rose-500 flex items-center gap-2">
                <AlarmClock className="h-3.5 w-3.5" />
                Overdue ({overdueList.length})
              </h2>
              <div>
                {overdueList.map((item, idx) =>
                  renderTimelineItem(item, idx, overdueList.length, {
                    timeline: true,
                    isOverdue: true,
                  }),
                )}
              </div>
            </section>
          )}

          {/* Today Time-Stream */}
          {todayList.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--echo-accent)] flex items-center gap-2">
                <CalendarClock className="h-3.5 w-3.5" />
                Today Time-Stream ({todayList.length})
              </h2>
              <div>
                {todayList.map((item, idx) =>
                  renderTimelineItem(item, idx, todayList.length, {
                    timeline: true,
                  }),
                )}
              </div>
            </section>
          )}

          {/* Upcoming Time-Stream */}
          {upcomingList.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#8E96A4]">
                Upcoming ({upcomingList.length})
              </h2>
              <div>
                {upcomingList.map((item, idx) =>
                  renderTimelineItem(item, idx, upcomingList.length, {
                    timeline: true,
                  }),
                )}
              </div>
            </section>
          )}

          {/* Completed (collapsible) */}
          {completedList.length > 0 && (
            <section className="space-y-2.5 pt-2 border-t border-black/8 dark:border-white/8">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowCompleted((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white cursor-pointer"
                >
                  {showCompleted ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                  Completed ({completedList.length})
                </button>
                {showCompleted && (
                  <button
                    type="button"
                    onClick={() => void handleClearCompleted()}
                    className="text-xs text-rose-500 hover:underline cursor-pointer"
                  >
                    Clear completed
                  </button>
                )}
              </div>
              {showCompleted && (
                <div className="space-y-2.5">
                  {completedList.map((item, idx) =>
                    renderTimelineItem(item, idx, completedList.length, {
                      timeline: false,
                    }),
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
