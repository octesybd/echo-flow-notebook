import { useMemo, useState } from "react";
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
      .filter((n) => {
        if (!q) return true;
        return `${n.title} ${n.content} ${n.category}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
  }, [notes, colorFilter, searchQuery]);

  const { overdueList, todayList, upcomingList, completedList } =
    useMemo(() => {
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);
      const endOfTodayMs = endOfToday.getTime();

      const overdue: Note[] = [];
      const today: Note[] = [];
      const upcoming: Note[] = [];
      const completed: Note[] = [];

      for (const item of reminderItems) {
        if (item.reminderDone) {
          completed.push(item);
          continue;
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
        (a, b) =>
          (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt),
      );
      return {
        overdueList: overdue,
        todayList: today,
        upcomingList: upcoming,
        completedList: completed,
      };
    }, [reminderItems, now]);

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

  const handleClearCompleted = async () => {
    for (const item of completedList) {
      await onDeleteReminder(item);
    }
  };

  const activeToneMeta =
    NOTIFICATION_TONES.find((t) => t.id === defaultTone) ??
    NOTIFICATION_TONES[0];

  const renderReminderCard = (item: Note) => {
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

    return (
      <div
        key={item.id}
        className={`relative rounded-xl border p-3.5 sm:p-4 transition-all ${
          item.reminderDone ? "opacity-60" : "shadow-xs hover:shadow-md"
        }`}
        style={{
          backgroundColor: cardBg,
          borderColor: cardBorder,
          borderLeftWidth: "4px",
          borderLeftColor: pal.swatch,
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
            className="mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform hover:scale-110 cursor-pointer"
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
                  <h3
                    className={`text-sm font-semibold truncate group-hover:underline ${
                      item.reminderDone ? "line-through opacity-75" : ""
                    }`}
                  >
                    {item.title}
                  </h3>
                  <span
                    className="text-[10.5px] font-medium px-2 py-0.5 rounded-md border shrink-0"
                    style={{
                      borderColor: `${pal.swatch}66`,
                      color: pal.swatch,
                      backgroundColor: `${pal.swatch}14`,
                    }}
                  >
                    {pal.label}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] shrink-0">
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

            {/* Action bar */}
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

                {/* Snooze shortcuts */}
                {!item.reminderDone && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleSnooze(item, "5m")}
                      className="px-2 py-1 rounded-md border border-black/10 dark:border-white/12 hover:bg-black/6 dark:hover:bg-white/8 cursor-pointer"
                    >
                      +5m
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSnooze(item, "10m")}
                      className="px-2 py-1 rounded-md border border-black/10 dark:border-white/12 hover:bg-black/6 dark:hover:bg-white/8 cursor-pointer"
                    >
                      +10m
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSnooze(item, "15m")}
                      className="px-2 py-1 rounded-md border border-black/10 dark:border-white/12 hover:bg-black/6 dark:hover:bg-white/8 cursor-pointer"
                    >
                      +15m
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSnooze(item, "1h")}
                      className="px-2 py-1 rounded-md border border-black/10 dark:border-white/12 hover:bg-black/6 dark:hover:bg-white/8 cursor-pointer"
                    >
                      +1h
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSnooze(item, "tomorrow")}
                      className="px-2 py-1 rounded-md border border-black/10 dark:border-white/12 hover:bg-black/6 dark:hover:bg-white/8 cursor-pointer"
                    >
                      Tomorrow
                    </button>
                  </>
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
                    <span>{toneMeta.label}</span>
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
                  <span>Full Note</span>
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
  };

  const selectedPalette = resolvePalette(selectedColor, customPalettes);

  return (
    <div className="space-y-6">
      {/* Reminder Status & Notification Tone Studio Bar */}
      <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/75 dark:bg-[#151820] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Summary Counters */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400 font-semibold tabular-nums">
              <AlarmClock className="h-3.5 w-3.5" />
              {overdueList.length} Overdue
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
              <CalendarClock className="h-3.5 w-3.5" />
              {todayList.length} Today
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/8 text-[#4B5563] dark:text-[#C4CBD6] font-medium tabular-nums">
              {upcomingList.length} Upcoming
            </span>
            {completedList.length > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
                {completedList.length} Done
              </span>
            )}
          </div>

          {/* Notification Tone & Desktop Alert Controls */}
          <div className="flex flex-wrap items-center gap-2">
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
              <span>Alert Tone: {activeToneMeta.label}</span>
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

        {/* Beautiful Interactive Notification Tone Selector Panel */}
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
          {/* Overdue */}
          {overdueList.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-rose-500 flex items-center gap-2">
                <AlarmClock className="h-3.5 w-3.5" />
                Overdue ({overdueList.length})
              </h2>
              <div className="space-y-2.5">
                {overdueList.map(renderReminderCard)}
              </div>
            </section>
          )}

          {/* Today */}
          {todayList.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--echo-accent)] flex items-center gap-2">
                <CalendarClock className="h-3.5 w-3.5" />
                Today ({todayList.length})
              </h2>
              <div className="space-y-2.5">
                {todayList.map(renderReminderCard)}
              </div>
            </section>
          )}

          {/* Upcoming */}
          {upcomingList.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#8E96A4]">
                Upcoming ({upcomingList.length})
              </h2>
              <div className="space-y-2.5">
                {upcomingList.map(renderReminderCard)}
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
                <div className="space-y-2">
                  {completedList.map(renderReminderCard)}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
