import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlarmClock,
  ArrowUpDown,
  Bell,
  BellOff,
  Calendar,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Flag,
  FolderOpen,
  Layers,
  LayoutGrid,
  ListChecks,
  Music2,
  Pencil,
  Pin,
  Plus,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { parseNaturalReminderInput } from "../lib/naturalDate";
import type {
  CustomColorScheme,
  Note,
  NoteColorKey,
  NoteFolder,
  NotificationToneId,
  RecurrenceRule,
  ReminderPriority,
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
    priority?: ReminderPriority;
    pinned?: boolean;
    tags?: string[];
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

type ViewLayout = "timeline" | "board" | "cards" | "week";
type BucketFilter = "all" | "overdue" | "today" | "upcoming" | "done";
type SortMode = "due" | "priority" | "color" | "newest";

const CONTEXT_TAGS = ["@desk", "@errands", "@quick-5m", "@calls", "@deep"];

const PRIORITY_META: Record<
  ReminderPriority,
  { label: string; rank: number; dot: string; badge: string; border: string }
> = {
  low: {
    label: "Low",
    rank: 0,
    dot: "bg-slate-400",
    badge:
      "bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-400/25",
    border: "border-slate-400/30",
  },
  normal: {
    label: "Normal",
    rank: 1,
    dot: "bg-sky-400",
    badge: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-400/25",
    border: "border-sky-400/30",
  },
  high: {
    label: "High",
    rank: 2,
    dot: "bg-amber-500",
    badge:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/35",
    border: "border-amber-400/40",
  },
  urgent: {
    label: "Urgent",
    rank: 3,
    dot: "bg-rose-500",
    badge: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40",
    border: "border-rose-400/45",
  },
};

const PRIORITY_ORDER: ReminderPriority[] = ["low", "normal", "high", "urgent"];

const STARTER_TEMPLATES: {
  title: string;
  details: string;
  offsetMins: number;
  recurrence: RecurrenceRule;
  color: NoteColorKey;
  priority: ReminderPriority;
  icon: string;
}[] = [
  {
    title: "Morning Focus Block",
    details: "Silence notifications and tackle the single most important task.",
    offsetMins: 60,
    recurrence: "daily",
    color: "cobalt",
    priority: "high",
    icon: "🎯",
  },
  {
    title: "Hydration & Posture Break",
    details: "Drink a glass of water, stretch shoulders, rest eyes for 60s.",
    offsetMins: 30,
    recurrence: "daily",
    color: "teal",
    priority: "normal",
    icon: "💧",
  },
  {
    title: "Evening Plan & Reflection",
    details: "Review completed tasks and pick tomorrow’s top 3 priorities.",
    offsetMins: 180,
    recurrence: "daily",
    color: "violet",
    priority: "normal",
    icon: "🌙",
  },
  {
    title: "Quick Follow-Up Call",
    details: "Check in on open action items and confirm next milestone.",
    offsetMins: 45,
    recurrence: "none",
    color: "amber",
    priority: "normal",
    icon: "📞",
  },
];

function toLocalInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function getDayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

function formatCountdownClock(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, Math.abs(targetMs - nowMs));
  const totalSecs = Math.floor(diff / 1000);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    const remH = hrs % 24;
    return `${days}d ${pad(remH)}h`;
  }
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function formatDueRelative(
  dueAt: number,
  now: number,
): { label: string; overdue: boolean; imminent: boolean } {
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
      return {
        label: `${absMins}m overdue · ${timeStr}`,
        overdue: true,
        imminent: false,
      };
    if (absHours < 24)
      return {
        label: `${absHours}h overdue · ${timeStr}`,
        overdue: true,
        imminent: false,
      };
    return { label: `Overdue · ${dateStr}`, overdue: true, imminent: false };
  }
  if (absMins <= 30) {
    return {
      label: `In ${Math.max(1, absMins)}m · ${timeStr}`,
      overdue: false,
      imminent: true,
    };
  }
  if (absMins < 60) {
    return {
      label: `In ${absMins}m · ${timeStr}`,
      overdue: false,
      imminent: false,
    };
  }
  const today = new Date(now);
  if (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  ) {
    return { label: `Today · ${timeStr}`, overdue: false, imminent: false };
  }
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate()
  ) {
    return { label: `Tomorrow · ${timeStr}`, overdue: false, imminent: false };
  }
  return { label: `${dateStr} · ${timeStr}`, overdue: false, imminent: false };
}

function formatStreamTime(dueAt: number): { time: string; sub: string } {
  const d = new Date(dueAt);
  const now = new Date();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (getDayKey(dueAt) === getDayKey(now.getTime())) {
    return { time, sub: "Today" };
  }
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (getDayKey(dueAt) === getDayKey(tomorrow.getTime())) {
    return { time, sub: "Tom" };
  }
  return {
    time,
    sub: d.toLocaleDateString([], { month: "short", day: "numeric" }),
  };
}

function SoundBars({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
      {[0.45, 0.9, 0.65, 1].map((h, i) => (
        <motion.span
          key={i}
          className="w-[2px] rounded-full bg-current"
          animate={
            active
              ? { height: ["3px", `${Math.round(h * 12)}px`, "3px"] }
              : { height: `${Math.max(3, Math.round(h * 8))}px` }
          }
          transition={
            active
              ? {
                  duration: 0.55,
                  repeat: Infinity,
                  delay: i * 0.1,
                  ease: "easeInOut",
                }
              : { duration: 0.2 }
          }
        />
      ))}
    </span>
  );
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
  // Live 1-second clock for countdown ticker
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Composer state
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [showDetailsInput, setShowDetailsInput] = useState(false);
  const [dueInput, setDueInput] = useState(() =>
    toLocalInputValue(Date.now() + 60 * 60 * 1000),
  );
  const [selectedColor, setSelectedColor] = useState<NoteColorKey>(
    colorFilter ?? "amber",
  );
  const [recurrence, setRecurrence] = useState<RecurrenceRule>("none");
  const [priority, setPriority] = useState<ReminderPriority>("normal");
  const [pinOnCreate, setPinOnCreate] = useState(false);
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
  const [manualScheduleOverride, setManualScheduleOverride] = useState(false);
  const [composerFocused, setComposerFocused] = useState(false);

  // View & filters state
  const [viewLayout, setViewLayout] = useState<ViewLayout>("timeline");
  const [bucketFilter, setBucketFilter] = useState<BucketFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<
    ReminderPriority | "all"
  >("all");
  const [folderFilter, setFolderFilter] = useState<string>("all");
  const [contextFilter, setContextFilter] = useState<string | null>(null);
  const [selectedWeekDay, setSelectedWeekDay] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("due");
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [showTonePicker, setShowTonePicker] = useState(false);
  const [previewingTone, setPreviewingTone] =
    useState<NotificationToneId | null>(null);
  const [showCompleted, setShowCompleted] = useState(false);

  // Per-item UI popovers
  const [colorPickerNoteId, setColorPickerNoteId] = useState<string | null>(
    null,
  );
  const [priorityPickerNoteId, setPriorityPickerNoteId] = useState<
    string | null
  >(null);
  const [snoozeMenuNoteId, setSnoozeMenuNoteId] = useState<string | null>(null);
  const [expandedSubtasksId, setExpandedSubtasksId] = useState<string | null>(
    null,
  );
  const [newSubtaskDraft, setNewSubtaskDraft] = useState("");

  // Celebration burst state
  const [celebratePulse, setCelebratePulse] = useState(0);
  const [showBurst, setShowBurst] = useState(false);
  const burstTimerRef = useRef<number | null>(null);
  const toneTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      if (toneTimerRef.current) window.clearTimeout(toneTimerRef.current);
    };
  }, []);

  const triggerCelebration = () => {
    setCelebratePulse((c) => c + 1);
    setShowBurst(true);
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setShowBurst(false), 1150);
  };

  const previewToneSound = (toneId: NotificationToneId) => {
    soundscapeEngine.playNotificationTone(toneId);
    setPreviewingTone(toneId);
    if (toneTimerRef.current) window.clearTimeout(toneTimerRef.current);
    toneTimerRef.current = window.setTimeout(
      () => setPreviewingTone(null),
      1300,
    );
  };

  const parsedQuickInput = useMemo(
    () => parseNaturalReminderInput(title, folders),
    [title, folders],
  );

  // All live reminder notes (for KPI stats + week strip counts)
  const allReminders = useMemo(
    () => notes.filter((n) => !n.deletedAt && !n.archived && Boolean(n.dueAt)),
    [notes],
  );

  // Filtered + sorted reminder items
  const reminderItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allReminders
      .filter((n) => (colorFilter ? n.color === colorFilter : true))
      .filter((n) =>
        priorityFilter === "all"
          ? true
          : (n.priority ?? "normal") === priorityFilter,
      )
      .filter((n) =>
        folderFilter === "all" ? true : n.category === folderFilter,
      )
      .filter((n) =>
        contextFilter
          ? (n.contextTags ?? []).includes(contextFilter) ||
            `${n.title} ${n.content}`.toLowerCase().includes(contextFilter)
          : true,
      )
      .filter((n) =>
        selectedWeekDay && viewLayout === "week"
          ? getDayKey(n.dueAt ?? 0) === selectedWeekDay
          : true,
      )
      .filter((n) => {
        if (!q) return true;
        return `${n.title} ${n.content} ${n.category} ${(n.tags ?? []).join(" ")}`
          .toLowerCase()
          .includes(q);
      });

    return [...list].sort((a, b) => {
      // Pinned items always float to the top
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      if (sortMode === "priority") {
        const prA = PRIORITY_META[a.priority ?? "normal"].rank;
        const prB = PRIORITY_META[b.priority ?? "normal"].rank;
        if (prA !== prB) return prB - prA;
      } else if (sortMode === "color") {
        if (a.color !== b.color) return a.color.localeCompare(b.color);
      } else if (sortMode === "newest") {
        return b.createdAt - a.createdAt;
      }
      return (a.dueAt ?? 0) - (b.dueAt ?? 0);
    });
  }, [
    allReminders,
    colorFilter,
    priorityFilter,
    folderFilter,
    contextFilter,
    selectedWeekDay,
    viewLayout,
    searchQuery,
    sortMode,
  ]);

  // Buckets
  const {
    overdueList,
    todayList,
    tomorrowList,
    upcomingList,
    laterList,
    completedList,
    todayDoneCount,
    todayTotalCount,
    nextActiveItem,
  } = useMemo(() => {
    const startOfToday = new Date(nowTick);
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTodayMs = startOfToday.getTime();
    const endOfToday = new Date(nowTick);
    endOfToday.setHours(23, 59, 59, 999);
    const endOfTodayMs = endOfToday.getTime();
    const endOfTomorrow = new Date(endOfToday);
    endOfTomorrow.setDate(endOfTomorrow.getDate() + 1);
    const endOfTomorrowMs = endOfTomorrow.getTime();

    const overdue: Note[] = [];
    const today: Note[] = [];
    const tomorrow: Note[] = [];
    const upcoming: Note[] = [];
    const later: Note[] = [];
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
      if (
        item.completedAt &&
        item.completedAt >= startOfTodayMs &&
        item.completedAt <= endOfTodayMs
      ) {
        doneToday += 1;
      }
      const due = item.dueAt ?? 0;
      if (due < nowTick) {
        overdue.push(item);
      } else if (due <= endOfTodayMs) {
        today.push(item);
      } else {
        upcoming.push(item);
        if (due <= endOfTomorrowMs) {
          tomorrow.push(item);
        } else {
          later.push(item);
        }
      }
    }
    completed.sort(
      (a, b) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt),
    );

    const futureSorted = reminderItems
      .filter((i) => !i.reminderDone && (i.dueAt ?? 0) >= nowTick)
      .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
    const nextItem = futureSorted[0] ?? overdue[0] ?? null;

    return {
      overdueList: overdue,
      todayList: today,
      tomorrowList: tomorrow,
      upcomingList: upcoming,
      laterList: later,
      completedList: completed,
      todayDoneCount: doneToday,
      todayTotalCount: today.length + doneToday,
      nextActiveItem: nextItem,
    };
  }, [reminderItems, nowTick]);

  // 7-day strip data
  const weekDays = useMemo(() => {
    const out: {
      key: string;
      weekday: string;
      dayNum: number;
      monthShort: string;
      isToday: boolean;
      items: Note[];
      ts: number;
    }[] = [];
    const base = new Date(nowTick);
    base.setHours(9, 0, 0, 0);
    const todayKey = getDayKey(nowTick);
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const key = getDayKey(d.getTime());
      out.push({
        key,
        weekday: d.toLocaleDateString([], { weekday: "short" }),
        dayNum: d.getDate(),
        monthShort: d.toLocaleDateString([], { month: "short" }),
        isToday: key === todayKey,
        items: allReminders.filter(
          (n) => !n.reminderDone && getDayKey(n.dueAt ?? 0) === key,
        ),
        ts: d.getTime(),
      });
    }
    return out;
  }, [allReminders, nowTick]);

  const activeCount =
    overdueList.length + todayList.length + upcomingList.length;
  const todayPercent =
    todayTotalCount > 0
      ? Math.min(100, Math.round((todayDoneCount / todayTotalCount) * 100))
      : 0;

  // Countdown ring visual math
  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const nextIsOverdue = Boolean(
    nextActiveItem && (nextActiveItem.dueAt ?? 0) < nowTick,
  );
  const nextIsImminent = Boolean(
    nextActiveItem &&
    !nextIsOverdue &&
    (nextActiveItem.dueAt ?? 0) - nowTick <= 30 * 60_000,
  );
  const ringProgress = useMemo(() => {
    if (!nextActiveItem) return todayPercent / 100;
    const due = nextActiveItem.dueAt ?? nowTick;
    if (due < nowTick) return 1;
    const rem = due - nowTick;
    const windowMs = Math.max(rem, 4 * 60 * 60 * 1000);
    return Math.max(0.08, Math.min(1, 1 - rem / windowMs));
  }, [nextActiveItem, nowTick, todayPercent]);
  const ringDashOffset = ringCircumference * (1 - ringProgress);

  const hasActiveFilters =
    Boolean(colorFilter) ||
    priorityFilter !== "all" ||
    folderFilter !== "all" ||
    Boolean(contextFilter) ||
    bucketFilter !== "all" ||
    Boolean(selectedWeekDay);

  const clearAllFilters = () => {
    onChangeColorFilter(null);
    setPriorityFilter("all");
    setFolderFilter("all");
    setContextFilter(null);
    setBucketFilter("all");
    setSelectedWeekDay(null);
  };

  // Actions
  const applyQuickPreset = (
    preset: "15m" | "1h" | "tonight" | "tomorrow" | "weekend" | "nextmon",
  ) => {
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
    } else if (preset === "weekend") {
      const daysUntilSat = (6 - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + daysUntilSat);
      d.setHours(10, 0, 0, 0);
      setDueInput(toLocalInputValue(d.getTime()));
    } else if (preset === "nextmon") {
      const daysUntilMon = (1 - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + daysUntilMon);
      d.setHours(9, 0, 0, 0);
      setDueInput(toLocalInputValue(d.getTime()));
    }
  };

  const applyParsedSuggestion = () => {
    if (parsedQuickInput.dueAt)
      setDueInput(toLocalInputValue(parsedQuickInput.dueAt));
    if (parsedQuickInput.recurrence) setRecurrence(parsedQuickInput.recurrence);
    if (parsedQuickInput.category) setCategory(parsedQuickInput.category);
    if (parsedQuickInput.cleanTitle) setTitle(parsedQuickInput.cleanTitle);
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
      priority,
      pinned: pinOnCreate,
      tags: parsedQuickInput.tags,
    });

    setTitle("");
    setDetails("");
    setShowDetailsInput(false);
    setPinOnCreate(false);
    setPriority("normal");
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
    if (nextDone) onNotify(`Completed "${item.title}".`);
  };

  const handleSnooze = async (
    item: Note,
    preset: "5m" | "10m" | "15m" | "1h" | "tonight" | "tomorrow" | "nextmon",
  ) => {
    setSnoozeMenuNoteId(null);
    let nextDue = Date.now() + 15 * 60_000;
    let snoozeMins = 15;
    if (preset === "5m") {
      snoozeMins = 5;
      nextDue = Date.now() + 5 * 60_000;
    } else if (preset === "10m") {
      snoozeMins = 10;
      nextDue = Date.now() + 10 * 60_000;
    } else if (preset === "1h") {
      snoozeMins = 60;
      nextDue = Date.now() + 60 * 60_000;
    } else if (preset === "tonight") {
      const d = new Date();
      d.setHours(19, 0, 0, 0);
      if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
      nextDue = d.getTime();
      snoozeMins = Math.round((nextDue - Date.now()) / 60_000);
    } else if (preset === "tomorrow") {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
      nextDue = d.getTime();
      snoozeMins = Math.round((nextDue - Date.now()) / 60_000);
    } else if (preset === "nextmon") {
      const d = new Date();
      const days = (1 - d.getDay() + 7) % 7 || 7;
      d.setDate(d.getDate() + days);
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
      `Rescheduled "${item.title}" to ${new Date(nextDue).toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })}.`,
    );
  };

  const handleBulkRescheduleOverdue = async (mode: "1h" | "tomorrow") => {
    for (const item of overdueList) {
      await handleSnooze(item, mode);
    }
    onNotify(
      mode === "1h"
        ? `Moved ${overdueList.length} overdue reminder(s) to +1 hour.`
        : `Moved ${overdueList.length} overdue reminder(s) to tomorrow 9 AM.`,
    );
  };

  const handleTogglePin = async (item: Note) => {
    await onUpdateReminder({
      ...item,
      pinned: !item.pinned,
      updatedAt: Date.now(),
      dirty: true,
    });
    onNotify(
      item.pinned
        ? `Unpinned "${item.title}".`
        : `Pinned "${item.title}" to top.`,
    );
  };

  const handleDuplicate = async (item: Note) => {
    await onCreateReminder({
      title: `${item.title} (copy)`,
      details: item.content,
      dueAt: Math.max(
        Date.now() + 60 * 60_000,
        item.dueAt ?? Date.now() + 60 * 60_000,
      ),
      color: item.color,
      recurrence: item.recurrence ?? "none",
      category: item.category,
      notificationTone: item.notificationTone ?? defaultTone,
      notifyBeforeMinutes: item.notifyBeforeMinutes ?? defaultLeadMinutes,
      priority: item.priority ?? "normal",
      pinned: false,
      tags: item.tags?.filter((t) => t !== "reminder"),
    });
  };

  const handleChangePriority = async (
    item: Note,
    nextPrio: ReminderPriority,
  ) => {
    setPriorityPickerNoteId(null);
    await onUpdateReminder({
      ...item,
      priority: nextPrio,
      updatedAt: Date.now(),
      dirty: true,
    });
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

  const handleDeleteSubtask = async (item: Note, subId: string) => {
    const nextList = (item.subtasks ?? []).filter((s) => s.id !== subId);
    await onUpdateReminder({
      ...item,
      subtasks: nextList,
      updatedAt: Date.now(),
      dirty: true,
    });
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

  const handleCopyAgenda = async () => {
    const lines = [
      `# EchoFlow Agenda — ${new Date().toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}`,
      "",
    ];
    const pushGroup = (label: string, list: Note[]) => {
      if (list.length === 0) return;
      lines.push(`## ${label} (${list.length})`);
      for (const n of list) {
        const time = n.dueAt
          ? new Date(n.dueAt).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })
          : "";
        const pr =
          n.priority && n.priority !== "normal"
            ? ` [${n.priority.toUpperCase()}]`
            : "";
        lines.push(`- [ ] ${time ? `**${time}** ` : ""}${n.title}${pr}`);
      }
      lines.push("");
    };
    pushGroup("Overdue", overdueList);
    pushGroup("Today", todayList);
    pushGroup("Upcoming", upcomingList.slice(0, 8));
    try {
      await navigator.clipboard.writeText(lines.join("\n").trim());
      onNotify("Copied agenda as Markdown.");
    } catch {
      onNotify("Could not access clipboard.");
    }
  };

  const handleClearCompleted = async () => {
    for (const item of completedList) {
      await onDeleteReminder(item);
    }
    onNotify(`Cleared ${completedList.length} completed reminder(s).`);
  };

  const activeToneMeta =
    NOTIFICATION_TONES.find((t) => t.id === defaultTone) ??
    NOTIFICATION_TONES[0];

  const surfaceGlass = isDark
    ? "bg-[#101420]/62 border-white/10 shadow-[0_14px_40px_rgba(0,0,0,0.28)]"
    : "bg-white/74 border-black/8 shadow-[0_12px_32px_rgba(15,23,42,0.07)]";

  const subtleChip = isDark
    ? "bg-white/6 border-white/10 text-[#C8CFDA] hover:bg-white/12 hover:text-white"
    : "bg-black/[0.035] border-black/8 text-[#4B5563] hover:bg-black/[0.07] hover:text-[#111827]";

  // Reusable animated reminder card
  const renderReminderCard = (
    item: Note,
    opts?: {
      idx?: number;
      total?: number;
      timeline?: boolean;
      compact?: boolean;
      isOverdue?: boolean;
    },
  ) => {
    const pal = resolvePalette(item.color, customPalettes);
    const {
      label: dueLabel,
      overdue,
      imminent,
    } = formatDueRelative(item.dueAt ?? nowTick, nowTick);
    const prio: ReminderPriority = item.priority ?? "normal";
    const prioMeta = PRIORITY_META[prio];
    const toneMeta = NOTIFICATION_TONES.find(
      (t) => t.id === (item.notificationTone ?? defaultTone),
    );
    const subtasks = item.subtasks ?? [];
    const subDone = subtasks.filter((s) => s.done).length;
    const subPct =
      subtasks.length > 0 ? Math.round((subDone / subtasks.length) * 100) : 0;
    const streamStamp = formatStreamTime(item.dueAt ?? nowTick);
    const useTimeline = Boolean(opts?.timeline);
    const isLast =
      opts?.idx !== undefined &&
      opts?.total !== undefined &&
      opts.idx === opts.total - 1;
    const isExpandedSub = expandedSubtasksId === item.id;
    const cardTint = isDark ? `${pal.swatch}14` : `${pal.swatch}10`;
    const cardBorderColor =
      overdue || opts?.isOverdue
        ? isDark
          ? "rgba(244,63,94,0.42)"
          : "rgba(244,63,94,0.38)"
        : item.pinned
          ? `${pal.swatch}80`
          : isDark
            ? "rgba(255,255,255,0.11)"
            : "rgba(15,23,42,0.09)";

    const cardBody = (
      <motion.div
        layout
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95, y: -6 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className={`group relative rounded-2xl border backdrop-blur-xl transition-all duration-200 hover:-translate-y-[1px] ${
          opts?.compact ? "p-3.5" : "p-4"
        } ${
          isDark
            ? "hover:shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
            : "hover:shadow-[0_12px_28px_rgba(15,23,42,0.1)]"
        }`}
        style={{
          background: isDark
            ? `linear-gradient(135deg, ${cardTint} 0%, rgba(16,20,32,0.72) 55%)`
            : `linear-gradient(135deg, ${cardTint} 0%, rgba(255,255,255,0.88) 55%)`,
          borderColor: cardBorderColor,
        }}
      >
        {/* Left color accent bar */}
        <span
          className="absolute left-0 top-3.5 bottom-3.5 w-[3px] rounded-r-full transition-all group-hover:top-2.5 group-hover:bottom-2.5"
          style={{ backgroundColor: overdue ? "#F43F5E" : pal.swatch }}
        />

        <div className="flex items-start gap-3 pl-1.5">
          {/* Animated checkbox */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.82 }}
            onClick={() => void handleToggleDone(item)}
            aria-label={
              item.reminderDone ? "Mark as incomplete" : "Mark as done"
            }
            className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              item.reminderDone
                ? "bg-emerald-500 border-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                : overdue
                  ? "border-rose-400/80 hover:bg-rose-500/20"
                  : "border-black/25 dark:border-white/30 hover:border-(--echo-accent) hover:bg-(--echo-accent)/15"
            }`}
          >
            {item.reminderDone && <Check className="h-3 w-3 stroke-[3]" />}
          </motion.button>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.pinned && (
                    <Pin
                      className="h-3.5 w-3.5 shrink-0 fill-current"
                      style={{ color: pal.swatch }}
                    />
                  )}
                  <h4
                    className={`font-semibold leading-snug break-words ${
                      opts?.compact ? "text-[13px]" : "text-[14px]"
                    } ${item.reminderDone ? "line-through opacity-55" : ""}`}
                  >
                    {item.title}
                  </h4>
                  {prio !== "normal" && !item.reminderDone && (
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold uppercase tracking-wide border ${prioMeta.badge}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${prioMeta.dot}`}
                      />
                      {prioMeta.label}
                    </span>
                  )}
                </div>

                {item.content && !opts?.compact && (
                  <p className="text-[12px] text-[#5B6472] dark:text-[#A3ACB9] mt-1 line-clamp-2 leading-relaxed">
                    {item.content}
                  </p>
                )}
              </div>

              {/* Live countdown pill */}
              {!item.reminderDone && item.dueAt && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10.5px] font-semibold tabular-nums shrink-0 border ${
                    overdue
                      ? "bg-rose-500/15 border-rose-400/40 text-rose-600 dark:text-rose-300"
                      : imminent
                        ? "bg-amber-500/18 border-amber-400/45 text-amber-700 dark:text-amber-300 animate-pulse"
                        : isDark
                          ? "bg-white/6 border-white/10 text-[#C8CFDA]"
                          : "bg-black/[0.04] border-black/8 text-[#4B5563]"
                  }`}
                >
                  <Clock className="h-2.5 w-2.5" />
                  {overdue ? "-" : ""}
                  {formatCountdownClock(item.dueAt, nowTick)}
                </span>
              )}
            </div>

            {/* Meta badges */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span
                className={`inline-flex items-center gap-1 text-[10.5px] font-medium px-2 py-0.5 rounded-full border ${
                  overdue
                    ? "bg-rose-500/12 border-rose-400/30 text-rose-600 dark:text-rose-300"
                    : isDark
                      ? "bg-white/5 border-white/8 text-[#B7C0CE]"
                      : "bg-black/[0.03] border-black/8 text-[#4B5563]"
                }`}
              >
                <CalendarClock className="h-2.5 w-2.5" />
                {dueLabel}
              </span>

              <span className="inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full border border-black/8 dark:border-white/8 bg-black/[0.025] dark:bg-white/[0.04] text-[#5B6472] dark:text-[#A3ACB9]">
                <FolderOpen
                  className="h-2.5 w-2.5"
                  style={{ color: pal.swatch }}
                />
                {item.category}
              </span>

              {item.recurrence && item.recurrence !== "none" && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-medium px-2 py-0.5 rounded-full border border-violet-400/30 bg-violet-500/10 text-violet-700 dark:text-violet-300 capitalize">
                  <Repeat className="h-2.5 w-2.5" />
                  {item.recurrence}
                </span>
              )}

              {toneMeta && !opts?.compact && (
                <button
                  type="button"
                  onClick={() => previewToneSound(toneMeta.id)}
                  title="Preview notification chime"
                  className="inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full border border-black/8 dark:border-white/8 bg-black/[0.025] dark:bg-white/[0.04] hover:border-(--echo-accent)/45 text-[#5B6472] dark:text-[#A3ACB9] transition-colors cursor-pointer"
                >
                  <Volume2 className="h-2.5 w-2.5" />
                  {toneMeta.label}
                </button>
              )}

              {(item.notifyBeforeMinutes ?? defaultLeadMinutes) > 0 &&
                !opts?.compact && (
                  <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full text-[#6B7280] dark:text-[#8E96A4]">
                    <Bell className="h-2.5 w-2.5" />
                    {formatLeadLabel(
                      item.notifyBeforeMinutes ?? defaultLeadMinutes,
                    )}
                  </span>
                )}

              {subtasks.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSubtasksId(isExpandedSub ? null : item.id)
                  }
                  className="inline-flex items-center gap-1.5 text-[10.5px] font-medium px-2 py-0.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                >
                  <ListChecks className="h-2.5 w-2.5" />
                  {subDone}/{subtasks.length}
                  <span className="w-8 h-1 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
                    <span
                      className="block h-full bg-emerald-500 transition-all"
                      style={{ width: `${subPct}%` }}
                    />
                  </span>
                </button>
              )}
            </div>

            {/* Action bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-black/6 dark:border-white/6">
              {/* Quick actions */}
              <div className="flex items-center gap-1 flex-wrap">
                {!item.reminderDone && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setSnoozeMenuNoteId(
                          snoozeMenuNoteId === item.id ? null : item.id,
                        )
                      }
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer ${subtleChip}`}
                    >
                      <AlarmClock className="h-3 w-3" />
                      Snooze
                    </button>
                    <AnimatePresence>
                      {snoozeMenuNoteId === item.id && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.96 }}
                          transition={{ duration: 0.14 }}
                          className={`absolute left-0 bottom-full mb-1.5 z-40 p-1.5 rounded-xl border backdrop-blur-xl shadow-2xl flex flex-wrap gap-1 w-[210px] ${
                            isDark
                              ? "bg-[#141926]/95 border-white/15"
                              : "bg-white/95 border-black/10"
                          }`}
                        >
                          {(
                            [
                              ["5m", "+5m"],
                              ["10m", "+10m"],
                              ["15m", "+15m"],
                              ["1h", "+1h"],
                              ["tonight", "Tonight"],
                              ["tomorrow", "Tom 9a"],
                              ["nextmon", "Next Mon"],
                            ] as const
                          ).map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => void handleSnooze(item, key)}
                              className="px-2 py-1 rounded-lg text-[10.5px] font-medium bg-black/[0.04] dark:bg-white/[0.07] hover:bg-(--echo-accent) hover:text-(--echo-accent-fg) transition-colors cursor-pointer"
                            >
                              {label}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setExpandedSubtasksId(isExpandedSub ? null : item.id)
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer ${
                    isExpandedSub
                      ? "border-(--echo-accent)/50 bg-(--echo-accent)/12 text-(--echo-accent)"
                      : subtleChip
                  }`}
                >
                  <ListChecks className="h-3 w-3" />
                  Steps
                  {subtasks.length > 0
                    ? ` (${subDone}/${subtasks.length})`
                    : ""}
                </button>

                {/* Priority popover */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setPriorityPickerNoteId(
                        priorityPickerNoteId === item.id ? null : item.id,
                      )
                    }
                    title="Change priority"
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer ${subtleChip}`}
                  >
                    <Flag className="h-3 w-3" />
                    <span className="hidden sm:inline">{prioMeta.label}</span>
                  </button>
                  <AnimatePresence>
                    {priorityPickerNoteId === item.id && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.96 }}
                        className={`absolute left-0 bottom-full mb-1.5 z-40 p-1 rounded-xl border backdrop-blur-xl shadow-2xl flex items-center gap-1 ${
                          isDark
                            ? "bg-[#141926]/95 border-white/15"
                            : "bg-white/95 border-black/10"
                        }`}
                      >
                        {PRIORITY_ORDER.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => void handleChangePriority(item, p)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                              prio === p
                                ? "bg-(--echo-accent) text-(--echo-accent-fg)"
                                : "hover:bg-black/6 dark:hover:bg-white/10"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${PRIORITY_META[p].dot}`}
                            />
                            {PRIORITY_META[p].label}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Color popover */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setColorPickerNoteId(
                        colorPickerNoteId === item.id ? null : item.id,
                      )
                    }
                    title="Change color"
                    className={`inline-flex items-center gap-1 p-1.5 rounded-lg border transition-colors cursor-pointer ${subtleChip}`}
                  >
                    <span
                      className="h-3 w-3 rounded-full ring-1 ring-black/10 dark:ring-white/20"
                      style={{ backgroundColor: pal.swatch }}
                    />
                  </button>
                  <AnimatePresence>
                    {colorPickerNoteId === item.id && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.96 }}
                        className={`absolute left-0 bottom-full mb-1.5 z-40 p-1.5 rounded-xl border backdrop-blur-xl shadow-2xl flex items-center gap-1 ${
                          isDark
                            ? "bg-[#141926]/95 border-white/15"
                            : "bg-white/95 border-black/10"
                        }`}
                      >
                        {BUILT_IN_COLOR_KEYS.map((key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() =>
                              void handleChangeItemColor(item, key)
                            }
                            className={`h-5 w-5 rounded-full transition-transform hover:scale-115 cursor-pointer ${
                              item.color === key
                                ? "ring-2 ring-(--echo-accent) scale-110"
                                : ""
                            }`}
                            style={{
                              backgroundColor: BUILT_IN_PALETTES[key].swatch,
                            }}
                            aria-label={`Set color ${BUILT_IN_PALETTES[key].label}`}
                          />
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Icon utility row */}
              <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => void handleTogglePin(item)}
                  title={item.pinned ? "Unpin reminder" : "Pin to top"}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    item.pinned
                      ? "text-(--echo-accent) bg-(--echo-accent)/12"
                      : "text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/6 dark:hover:bg-white/8 hover:text-(--echo-accent)"
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDuplicate(item)}
                  title="Duplicate reminder"
                  className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/6 dark:hover:bg-white/8 hover:text-current transition-colors cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                {onEditReminder && (
                  <button
                    type="button"
                    onClick={() => onEditReminder(item)}
                    title="Edit details"
                    className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/6 dark:hover:bg-white/8 hover:text-current transition-colors cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenAsNote(item)}
                  title="Open as full note"
                  className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/6 dark:hover:bg-white/8 hover:text-current transition-colors cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteReminder(item)}
                  title="Delete reminder"
                  className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-rose-500/12 hover:text-rose-500 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Expandable inline subtask checklist + context tags */}
            <AnimatePresence initial={false}>
              {isExpandedSub && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 pt-3 border-t border-black/6 dark:border-white/8 space-y-2">
                    {subtasks.length > 0 && (
                      <div className="space-y-1.5">
                        {subtasks.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex items-center gap-2 group/sub px-2 py-1 rounded-lg hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                void handleToggleSubtask(item, sub.id)
                              }
                              className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                sub.done
                                  ? "bg-emerald-500 border-emerald-500 text-white"
                                  : "border-black/25 dark:border-white/25"
                              }`}
                            >
                              {sub.done && (
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              )}
                            </button>
                            <span
                              className={`text-[12px] flex-1 ${
                                sub.done ? "line-through opacity-50" : ""
                              }`}
                            >
                              {sub.text}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteSubtask(item, sub.id)
                              }
                              className="opacity-0 group-hover/sub:opacity-100 p-0.5 text-[#8E96A4] hover:text-rose-500 cursor-pointer"
                              aria-label="Remove step"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newSubtaskDraft}
                        onChange={(e) => setNewSubtaskDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleAddSubtask(item, newSubtaskDraft);
                          }
                        }}
                        placeholder="Add a checklist step & press Enter..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg text-[11.5px] border border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.04] outline-none focus:border-(--echo-accent)/60"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleAddSubtask(item, newSubtaskDraft)
                        }
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-(--echo-accent) text-(--echo-accent-fg) cursor-pointer hover:opacity-90"
                      >
                        Add
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      <Tag className="h-3 w-3 text-[#8E96A4] mr-0.5" />
                      {CONTEXT_TAGS.map((tag) => {
                        const on = (item.contextTags ?? []).includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() =>
                              void handleToggleContextTag(item, tag)
                            }
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium border transition-colors cursor-pointer ${
                              on
                                ? "border-(--echo-accent)/50 bg-(--echo-accent)/15 text-(--echo-accent)"
                                : "border-black/8 dark:border-white/10 text-[#6B7280] dark:text-[#8E96A4] hover:text-current"
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    );

    if (!useTimeline) return <div key={item.id}>{cardBody}</div>;

    return (
      <div key={item.id} className="flex gap-3 sm:gap-4 items-stretch">
        {/* Time rail */}
        <div className="hidden sm:flex flex-col items-end w-[72px] shrink-0 pt-3.5 text-right">
          <span
            className={`font-mono text-[11.5px] font-semibold tabular-nums ${
              overdue ? "text-rose-500" : ""
            }`}
          >
            {streamStamp.time}
          </span>
          <span className="text-[10px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
            {streamStamp.sub}
          </span>
        </div>

        {/* Glowing vertical node & spine */}
        <div className="hidden sm:flex flex-col items-center shrink-0 pt-4">
          <span
            className={`h-3 w-3 rounded-full ring-4 shrink-0 ${
              overdue ? "animate-pulse" : ""
            }`}
            style={{
              backgroundColor: overdue ? "#F43F5E" : pal.swatch,
              boxShadow: `0 0 12px ${overdue ? "rgba(244,63,94,0.6)" : `${pal.swatch}90`}`,
              ["--tw-ring-color" as string]: overdue
                ? "rgba(244,63,94,0.18)"
                : `${pal.swatch}28`,
            }}
          />
          {!isLast && (
            <span className="w-[2px] flex-1 mt-1.5 rounded-full bg-gradient-to-b from-black/15 dark:from-white/18 to-transparent min-h-[20px]" />
          )}
        </div>

        <div className="flex-1 min-w-0 pb-3">{cardBody}</div>
      </div>
    );
  };

  // Determine which sections to show in Timeline/Cards views based on bucketFilter
  const showOverdueSection =
    bucketFilter === "all" || bucketFilter === "overdue";
  const showTodaySection = bucketFilter === "all" || bucketFilter === "today";
  const showUpcomingSection =
    bucketFilter === "all" || bucketFilter === "upcoming";
  const showOnlyDone = bucketFilter === "done";

  const groupHeading = (
    label: string,
    count: number,
    accentClass: string,
    dotColor: string,
  ) => (
    <div className="flex items-center gap-2 mb-2.5 px-1">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: dotColor, boxShadow: `0 0 10px ${dotColor}` }}
      />
      <h3
        className={`text-[11px] font-bold uppercase tracking-[0.14em] ${accentClass}`}
      >
        {label}
      </h3>
      <span className="px-1.5 py-0.5 rounded-full font-mono text-[10px] font-semibold bg-black/[0.05] dark:bg-white/[0.07] text-[#6B7280] dark:text-[#9CA3AF]">
        {count}
      </span>
      <span className="flex-1 h-px bg-black/6 dark:bg-white/8" />
    </div>
  );

  return (
    <div className="space-y-5 pb-12 max-w-[1180px] mx-auto">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-tight leading-none">
              Reminders
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10.5px] font-mono font-semibold border border-(--echo-accent)/30 bg-(--echo-accent)/12 text-(--echo-accent)">
              {activeCount} active
            </span>
          </div>
          <p className="text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF] mt-1">
            Live countdowns, natural language scheduling &amp; offline chimes —
            saved locally
          </p>
        </div>

        {/* View switcher pill */}
        <div
          className={`inline-flex items-center gap-1 p-1 rounded-2xl border backdrop-blur-xl ${surfaceGlass}`}
        >
          {(
            [
              { id: "timeline" as ViewLayout, label: "Timeline", icon: Clock },
              { id: "board" as ViewLayout, label: "Board", icon: Layers },
              { id: "cards" as ViewLayout, label: "Cards", icon: LayoutGrid },
              { id: "week" as ViewLayout, label: "Week", icon: CalendarDays },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = viewLayout === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setViewLayout(id);
                  if (id !== "week") setSelectedWeekDay(null);
                }}
                className={`relative px-3 py-1.5 rounded-xl text-[11.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? "text-(--echo-accent-fg)"
                    : "text-[#6B7280] dark:text-[#9CA3AF] hover:text-current"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="reminders-view-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-(--echo-accent) shadow-md"
                  />
                )}
                <Icon className="h-3.5 w-3.5 relative z-10" />
                <span className="relative z-10 hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* HERO COMMAND DECK */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={`relative rounded-3xl border backdrop-blur-2xl p-4 sm:p-5 overflow-hidden ${surfaceGlass}`}
      >
        {/* Ambient corner glow */}
        <div
          className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full blur-3xl opacity-25"
          style={{
            background: nextIsOverdue
              ? "radial-gradient(circle, #F43F5E 0%, transparent 70%)"
              : nextIsImminent
                ? "radial-gradient(circle, #F59E0B 0%, transparent 70%)"
                : "radial-gradient(circle, var(--echo-accent) 0%, transparent 70%)",
          }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center gap-5">
          {/* Live Countdown Ring + Next Up */}
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="relative h-[78px] w-[78px] shrink-0 flex items-center justify-center">
              <svg className="h-[78px] w-[78px] -rotate-90" viewBox="0 0 78 78">
                <circle
                  cx="39"
                  cy="39"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    isDark ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.08)"
                  }
                  strokeWidth="5.5"
                />
                <motion.circle
                  cx="39"
                  cy="39"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    nextIsOverdue
                      ? "#F43F5E"
                      : nextIsImminent
                        ? "#F59E0B"
                        : todayPercent === 100 && !nextActiveItem
                          ? "#10B981"
                          : "var(--echo-accent)"
                  }
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  animate={{ strokeDashoffset: ringDashOffset }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>

              {/* Radial burst on task completion */}
              <AnimatePresence>
                {showBurst && (
                  <motion.div
                    key={celebratePulse}
                    initial={{ scale: 0.6, opacity: 1 }}
                    animate={{ scale: 1.9, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                    className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400"
                  />
                )}
              </AnimatePresence>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                {nextActiveItem && nextActiveItem.dueAt ? (
                  <>
                    <span
                      className={`font-mono text-[11px] font-bold tabular-nums leading-none ${
                        nextIsOverdue
                          ? "text-rose-500"
                          : nextIsImminent
                            ? "text-amber-500"
                            : ""
                      }`}
                    >
                      {formatCountdownClock(nextActiveItem.dueAt, nowTick)}
                    </span>
                    <span className="text-[8.5px] uppercase tracking-wider text-[#6B7280] dark:text-[#8E96A4] mt-1">
                      {nextIsOverdue ? "late" : "next"}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[15px] font-extrabold leading-none">
                      {todayTotalCount > 0 ? `${todayPercent}%` : "—"}
                    </span>
                    <span className="text-[8.5px] uppercase tracking-wider text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                      done
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-(--echo-accent)">
                <Sparkles className="h-3 w-3" />
                {nextActiveItem
                  ? nextIsOverdue
                    ? "Needs attention"
                    : "Up next"
                  : "Momentum"}
              </div>
              <h2 className="text-[17px] sm:text-[18px] font-bold tracking-tight truncate mt-0.5">
                {nextActiveItem
                  ? nextActiveItem.title
                  : todayTotalCount > 0 && todayDoneCount === todayTotalCount
                    ? "All caught up for today!"
                    : "Clear day ahead"}
              </h2>
              <p className="text-[12px] text-[#6B7280] dark:text-[#9CA3AF] truncate mt-0.5">
                {nextActiveItem && nextActiveItem.dueAt
                  ? `${formatDueRelative(nextActiveItem.dueAt, nowTick).label} · ${nextActiveItem.category}`
                  : "Add a natural-language reminder below to start your flow."}
              </p>

              {/* Progress bar */}
              {todayTotalCount > 0 && (
                <div className="mt-2.5 flex items-center gap-2 max-w-[260px]">
                  <div className="flex-1 h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${todayPercent}%` }}
                      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-(--echo-accent) to-emerald-400"
                    />
                  </div>
                  <span className="font-mono text-[10px] font-semibold tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                    {todayDoneCount}/{todayTotalCount}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 4 Clickable Bento KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 lg:w-[440px] shrink-0">
            {(
              [
                {
                  key: "overdue" as BucketFilter,
                  label: "Overdue",
                  val: overdueList.length,
                  tint: "from-rose-500/18 to-rose-500/5 border-rose-400/25",
                  num: "text-rose-600 dark:text-rose-300",
                },
                {
                  key: "today" as BucketFilter,
                  label: "Today",
                  val: todayList.length,
                  tint: "from-amber-500/18 to-amber-500/5 border-amber-400/25",
                  num: "text-amber-700 dark:text-amber-300",
                },
                {
                  key: "upcoming" as BucketFilter,
                  label: "Upcoming",
                  val: upcomingList.length,
                  tint: "from-sky-500/18 to-sky-500/5 border-sky-400/25",
                  num: "text-sky-700 dark:text-sky-300",
                },
                {
                  key: "done" as BucketFilter,
                  label: "Done",
                  val: completedList.length,
                  tint: "from-emerald-500/18 to-emerald-500/5 border-emerald-400/25",
                  num: "text-emerald-700 dark:text-emerald-300",
                },
              ] as const
            ).map((kpi) => {
              const selected = bucketFilter === kpi.key;
              return (
                <motion.button
                  key={kpi.key}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setBucketFilter(selected ? "all" : kpi.key)}
                  className={`text-left p-3 rounded-2xl border bg-gradient-to-br transition-all cursor-pointer ${
                    kpi.tint
                  } ${selected ? "ring-2 ring-(--echo-accent) shadow-md" : "opacity-90 hover:opacity-100"}`}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A3ACB9]">
                    {kpi.label}
                  </div>
                  <div
                    className={`font-mono text-[22px] font-extrabold leading-tight mt-0.5 tabular-nums ${kpi.num}`}
                  >
                    {kpi.val}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Utility / Alert Controls Strip */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 mt-4 pt-3.5 border-t border-black/6 dark:border-white/8">
          <div className="flex flex-wrap items-center gap-2">
            {/* Tone picker toggle */}
            <button
              type="button"
              onClick={() => setShowTonePicker((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11.5px] font-medium transition-colors cursor-pointer ${
                showTonePicker
                  ? "border-(--echo-accent)/50 bg-(--echo-accent)/12 text-(--echo-accent)"
                  : subtleChip
              }`}
            >
              <Music2 className="h-3.5 w-3.5" />
              <span>Tone: {activeToneMeta.label}</span>
              <SoundBars active={Boolean(previewingTone)} />
              <ChevronDown
                className={`h-3 w-3 transition-transform ${showTonePicker ? "rotate-180" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => previewToneSound(defaultTone)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11.5px] font-medium transition-colors cursor-pointer ${subtleChip}`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              Test Sound
            </button>

            {onTestPopup && (
              <button
                type="button"
                onClick={onTestPopup}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11.5px] font-medium transition-colors cursor-pointer ${subtleChip}`}
              >
                <AlarmClock className="h-3.5 w-3.5" />
                Test Popup
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleCopyAgenda()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11.5px] font-medium transition-colors cursor-pointer ${subtleChip}`}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Agenda
            </button>
          </div>

          <button
            type="button"
            onClick={() => void onToggleNotifications()}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11.5px] font-semibold transition-all cursor-pointer shadow-sm ${
              notificationsEnabled
                ? "bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-92"
                : "border border-black/15 dark:border-white/15 bg-black/[0.04] dark:bg-white/[0.06] text-[#6B7280] dark:text-[#A3ACB9]"
            }`}
          >
            {notificationsEnabled ? (
              <Bell className="h-3.5 w-3.5" />
            ) : (
              <BellOff className="h-3.5 w-3.5" />
            )}
            {notificationsEnabled ? "Alerts On" : "Alerts Off"}
          </button>
        </div>

        {/* Expandable 16-Tone Studio Grid */}
        <AnimatePresence initial={false}>
          {showTonePicker && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="overflow-hidden"
            >
              <div className="mt-3.5 pt-3.5 border-t border-black/6 dark:border-white/8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {NOTIFICATION_TONES.map((t) => {
                  const selected = defaultTone === t.id;
                  const playing = previewingTone === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onChangeDefaultTone(t.id);
                        setTone(t.id);
                        previewToneSound(t.id);
                      }}
                      className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? "border-(--echo-accent) bg-(--echo-accent)/12 ring-1 ring-(--echo-accent)/35"
                          : "border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] hover:border-(--echo-accent)/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11.5px] font-semibold truncate">
                          {t.label}
                        </span>
                        {playing ? (
                          <span className="text-(--echo-accent)">
                            <SoundBars active />
                          </span>
                        ) : selected ? (
                          <Check className="h-3 w-3 text-(--echo-accent) shrink-0" />
                        ) : (
                          <Volume2 className="h-3 w-3 opacity-40 shrink-0" />
                        )}
                      </div>
                      <div className="text-[10px] text-[#6B7280] dark:text-[#8E96A4] truncate mt-0.5">
                        {t.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* FROSTED GLASS QUICK-ADD COMPOSER */}
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        className={`relative rounded-3xl border backdrop-blur-2xl p-4 sm:p-5 transition-all ${surfaceGlass} ${
          composerFocused
            ? "ring-2 ring-(--echo-accent)/45 border-(--echo-accent)/45"
            : ""
        }`}
        style={{
          backgroundImage: `radial-gradient(ellipse at top left, ${resolvePalette(selectedColor, customPalettes).swatch}18, transparent 58%)`,
        }}
      >
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Smart title input */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="relative">
              <Sparkles className="h-4 w-4 text-(--echo-accent) absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-80" />
              <input
                type="text"
                value={title}
                onFocus={() => setComposerFocused(true)}
                onBlur={() => setComposerFocused(false)}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (manualScheduleOverride && e.target.value.trim() === "") {
                    setManualScheduleOverride(false);
                  }
                }}
                placeholder="Try 'Submit report tomorrow 5pm #work every week' or 'Call Alex in 20m'"
                className="w-full pl-10 pr-24 py-3 rounded-2xl text-[13.5px] font-medium border border-black/10 dark:border-white/12 bg-white/65 dark:bg-black/25 outline-none focus:border-(--echo-accent)/60 placeholder:text-[#8E96A4]"
              />
              <button
                type="button"
                onClick={() => setShowDetailsInput((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 rounded-lg text-[10.5px] font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:bg-black/6 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                {showDetailsInput ? "Hide Note" : "+ Note"}
              </button>
            </div>

            {/* Live detected NLP chips */}
            <AnimatePresence initial={false}>
              {parsedQuickInput.summaryParts.length > 0 &&
                !manualScheduleOverride && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex flex-wrap items-center gap-1.5 px-1 overflow-hidden"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-(--echo-accent)">
                      Detected:
                    </span>
                    {parsedQuickInput.summaryParts.map((part) => (
                      <span
                        key={part}
                        className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold border border-(--echo-accent)/30 bg-(--echo-accent)/12 text-(--echo-accent)"
                      >
                        {part}
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={applyParsedSuggestion}
                      className="text-[10.5px] font-semibold underline underline-offset-2 text-[#6B7280] dark:text-[#A3ACB9] hover:text-current cursor-pointer ml-1"
                    >
                      Lock in fields
                    </button>
                  </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence initial={false}>
              {showDetailsInput && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <input
                    type="text"
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Optional short note, link, or context..."
                    className="w-full px-3.5 py-2.5 rounded-xl text-[12.5px] border border-black/10 dark:border-white/10 bg-white/55 dark:bg-black/20 outline-none focus:border-(--echo-accent)/55 placeholder:text-[#8E96A4]"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Date/time + quick presets */}
          <div className="lg:w-[270px] shrink-0 space-y-2">
            <input
              type="datetime-local"
              value={dueInput}
              onChange={(e) => {
                setManualScheduleOverride(true);
                setDueInput(e.target.value);
              }}
              className="w-full px-3 py-2.5 rounded-2xl text-[12.5px] font-mono border border-black/10 dark:border-white/12 bg-white/65 dark:bg-black/25 outline-none focus:border-(--echo-accent)/60"
            />
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ["15m", "+15m"],
                  ["1h", "+1h"],
                  ["tonight", "Tonight"],
                  ["tomorrow", "Tom 9a"],
                  ["weekend", "Wknd"],
                  ["nextmon", "Mon"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyQuickPreset(key)}
                  className={`px-2 py-1 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer ${subtleChip}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3.5 border-t border-black/6 dark:border-white/8">
          <div className="flex flex-wrap items-center gap-2">
            {/* Color swatches */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/6 dark:border-white/8">
              {BUILT_IN_COLOR_KEYS.map((key) => {
                const active = selectedColor === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedColor(key)}
                    title={BUILT_IN_PALETTES[key].label}
                    className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${
                      active
                        ? "scale-115 ring-2 ring-current"
                        : "opacity-75 hover:opacity-100 hover:scale-105"
                    }`}
                    style={{ backgroundColor: BUILT_IN_PALETTES[key].swatch }}
                    aria-label={`Color ${BUILT_IN_PALETTES[key].label}`}
                  />
                );
              })}
            </div>

            {/* Priority segmented pill */}
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/6 dark:border-white/8">
              {PRIORITY_ORDER.map((p) => {
                const active = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-white dark:bg-white/15 shadow-sm text-[#111827] dark:text-white"
                        : "text-[#6B7280] dark:text-[#9CA3AF] hover:text-current"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${PRIORITY_META[p].dot}`}
                    />
                    {PRIORITY_META[p].label}
                  </button>
                );
              })}
            </div>

            {/* Selects */}
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
              aria-label="Recurrence"
              className="px-2.5 py-1.5 rounded-xl text-[11.5px] border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#151A28] cursor-pointer outline-none"
            >
              <option value="none">One-time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Folder"
              className="px-2.5 py-1.5 rounded-xl text-[11.5px] border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#151A28] cursor-pointer outline-none"
            >
              {folders.map((f) => (
                <option key={f.id} value={f.name}>
                  {f.name}
                </option>
              ))}
            </select>

            <select
              value={leadSelect}
              onChange={(e) => setLeadSelect(e.target.value)}
              aria-label="Alert lead time"
              className="px-2.5 py-1.5 rounded-xl text-[11.5px] border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#151A28] cursor-pointer outline-none"
            >
              {REMINDER_LEAD_OPTIONS.map((o) => (
                <option key={o.minutes} value={String(o.minutes)}>
                  {o.label}
                </option>
              ))}
              <option value="custom">Custom…</option>
            </select>

            {leadSelect === "custom" && (
              <input
                type="number"
                min={0}
                max={1440}
                value={customLeadMins}
                onChange={(e) => setCustomLeadMins(Number(e.target.value))}
                className="w-16 px-2 py-1.5 rounded-xl text-[11.5px] font-mono border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#151A28]"
                aria-label="Custom alert lead minutes"
              />
            )}

            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as NotificationToneId)}
              aria-label="Notification chime"
              className="px-2.5 py-1.5 rounded-xl text-[11.5px] border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#151A28] cursor-pointer outline-none"
            >
              {NOTIFICATION_TONES.map((t) => (
                <option key={t.id} value={t.id}>
                  ♪ {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setPinOnCreate((v) => !v)}
              title="Pin on create"
              className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${
                pinOnCreate
                  ? "border-(--echo-accent) bg-(--echo-accent)/15 text-(--echo-accent)"
                  : subtleChip
              }`}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
          </div>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-(--echo-accent) text-(--echo-accent-fg) text-[12.5px] font-bold shadow-lg cursor-pointer hover:opacity-95 shrink-0"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Add Reminder
          </motion.button>
        </div>
      </motion.form>

      {/* FILTER & SORT RIBBON */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Compact color swatch filter dots */}
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl border backdrop-blur-xl ${surfaceGlass}`}
            >
              <button
                type="button"
                onClick={() => onChangeColorFilter(null)}
                className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold cursor-pointer transition-colors ${
                  colorFilter === null
                    ? "bg-(--echo-accent) text-(--echo-accent-fg)"
                    : "text-[#6B7280] dark:text-[#9CA3AF] hover:text-current"
                }`}
              >
                All
              </button>
              {BUILT_IN_COLOR_KEYS.map((key) => {
                const active = colorFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeColorFilter(active ? null : key)}
                    title={`Filter ${BUILT_IN_PALETTES[key].label}`}
                    className={`h-4 w-4 rounded-full transition-transform cursor-pointer ${
                      active
                        ? "scale-125 ring-2 ring-current"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: BUILT_IN_PALETTES[key].swatch }}
                    aria-label={`Filter color ${BUILT_IN_PALETTES[key].label}`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowFiltersPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border backdrop-blur-xl text-[11.5px] font-medium transition-colors cursor-pointer ${
                showFiltersPanel ||
                priorityFilter !== "all" ||
                folderFilter !== "all" ||
                contextFilter
                  ? "border-(--echo-accent)/50 bg-(--echo-accent)/12 text-(--echo-accent)"
                  : surfaceGlass
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border backdrop-blur-xl ${surfaceGlass}`}
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#9CA3AF]" />
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort reminders"
              className="bg-transparent text-[11.5px] font-medium outline-none cursor-pointer"
            >
              <option value="due">Due Soon</option>
              <option value="priority">Priority</option>
              <option value="color">Color</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {showFiltersPanel && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div
                className={`rounded-2xl border backdrop-blur-xl p-3 flex flex-wrap items-center gap-3 ${surfaceGlass}`}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#8E96A4]">
                    Priority
                  </span>
                  {(["all", ...PRIORITY_ORDER] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriorityFilter(p)}
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium border cursor-pointer transition-colors capitalize ${
                        priorityFilter === p
                          ? "bg-(--echo-accent) text-(--echo-accent-fg) border-(--echo-accent)"
                          : subtleChip
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#8E96A4]">
                    Folder
                  </span>
                  <select
                    value={folderFilter}
                    onChange={(e) => setFolderFilter(e.target.value)}
                    className="px-2 py-1 rounded-lg text-[11px] border border-black/10 dark:border-white/10 bg-white/60 dark:bg-[#151A28] cursor-pointer"
                  >
                    <option value="all">All Folders</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#8E96A4] mr-0.5">
                    Tags
                  </span>
                  {CONTEXT_TAGS.map((tag) => {
                    const active = contextFilter === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setContextFilter(active ? null : tag)}
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium border cursor-pointer transition-colors ${
                          active
                            ? "bg-(--echo-accent) text-(--echo-accent-fg) border-(--echo-accent)"
                            : subtleChip
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* BULK OVERDUE RECOVERY BANNER */}
      <AnimatePresence initial={false}>
        {overdueList.length > 0 && !showOnlyDone && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-2xl border border-rose-400/35 bg-rose-500/12 backdrop-blur-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-rose-700 dark:text-rose-200">
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
              {overdueList.length} overdue reminder
              {overdueList.length === 1 ? "" : "s"} ready to reschedule
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleBulkRescheduleOverdue("1h")}
                className="px-3 py-1 rounded-xl text-[11px] font-semibold bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-rose-700 dark:text-rose-100 border border-rose-400/30 cursor-pointer transition-colors"
              >
                All +1 Hour
              </button>
              <button
                type="button"
                onClick={() => void handleBulkRescheduleOverdue("tomorrow")}
                className="px-3 py-1 rounded-xl text-[11px] font-semibold bg-rose-500 text-white hover:bg-rose-600 cursor-pointer transition-colors shadow-sm"
              >
                All Tomorrow 9 AM
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WEEK STRIP (shown in Week view) */}
      <AnimatePresence initial={false}>
        {viewLayout === "week" && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`rounded-3xl border backdrop-blur-2xl p-3 sm:p-4 ${surfaceGlass}`}
          >
            <div className="flex items-center justify-between mb-2.5 px-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#9CA3AF] inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Next 7 Days
              </span>
              {selectedWeekDay && (
                <button
                  type="button"
                  onClick={() => setSelectedWeekDay(null)}
                  className="text-[11px] font-semibold text-(--echo-accent) hover:underline cursor-pointer"
                >
                  Show all 7 days
                </button>
              )}
            </div>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
              {weekDays.map((day) => {
                const selected = selectedWeekDay === day.key;
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => {
                      setSelectedWeekDay(selected ? null : day.key);
                      setDueInput(toLocalInputValue(day.ts));
                      setManualScheduleOverride(true);
                    }}
                    className={`rounded-2xl p-2 sm:p-3 border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      selected
                        ? "bg-(--echo-accent) text-(--echo-accent-fg) border-(--echo-accent) shadow-md scale-[1.03]"
                        : day.isToday
                          ? "border-(--echo-accent)/50 bg-(--echo-accent)/12"
                          : "border-black/8 dark:border-white/8 bg-black/[0.025] dark:bg-white/[0.03] hover:border-(--echo-accent)/35"
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase opacity-75">
                      {day.weekday}
                    </span>
                    <span className="font-mono text-[16px] sm:text-[18px] font-extrabold leading-none">
                      {day.dayNum}
                    </span>
                    <div className="flex items-center gap-1 min-h-[8px] mt-0.5">
                      {day.items.slice(0, 4).map((item) => (
                        <span
                          key={item.id}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: selected
                              ? "currentColor"
                              : resolvePalette(item.color, customPalettes)
                                  .swatch,
                          }}
                        />
                      ))}
                      {day.items.length > 4 && (
                        <span className="text-[8px] font-bold">
                          +{day.items.length - 4}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN CONTENT AREA */}
      {showOnlyDone ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            {groupHeading(
              "Completed",
              completedList.length,
              "text-emerald-600 dark:text-emerald-400",
              "#10B981",
            )}
            {completedList.length > 0 && (
              <button
                type="button"
                onClick={() => void handleClearCompleted()}
                className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer shrink-0 ml-3"
              >
                Clear All
              </button>
            )}
          </div>
          {completedList.length === 0 ? (
            <div
              className={`rounded-3xl border backdrop-blur-xl p-10 text-center text-[13px] text-[#6B7280] dark:text-[#9CA3AF] ${surfaceGlass}`}
            >
              No completed reminders yet. Check one off to build momentum!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <AnimatePresence>
                {completedList.map((item) =>
                  renderReminderCard(item, { compact: true }),
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      ) : activeCount === 0 ? (
        /* STARTER EMPTY STATE */
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-3xl border backdrop-blur-2xl p-6 sm:p-8 ${surfaceGlass}`}
        >
          <div className="text-center max-w-md mx-auto mb-6">
            <div className="h-12 w-12 rounded-2xl bg-(--echo-accent)/15 text-(--echo-accent) mx-auto flex items-center justify-center mb-3">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="text-[18px] font-bold">
              {hasActiveFilters
                ? "No reminders match your filters"
                : "Ready for a calm, focused day"}
            </h3>
            <p className="text-[12.5px] text-[#6B7280] dark:text-[#9CA3AF] mt-1">
              {hasActiveFilters
                ? "Try resetting your active filters to see all scheduled reminders."
                : "Type above with natural language, or tap a 1-click starter template below:"}
            </p>
          </div>

          {!hasActiveFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {STARTER_TEMPLATES.map((tpl) => {
                const pal = resolvePalette(tpl.color, customPalettes);
                return (
                  <motion.button
                    key={tpl.title}
                    type="button"
                    whileHover={{ y: -3, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() =>
                      void onCreateReminder({
                        title: tpl.title,
                        details: tpl.details,
                        dueAt: Date.now() + tpl.offsetMins * 60_000,
                        color: tpl.color,
                        recurrence: tpl.recurrence,
                        category: folders[0]?.name ?? "Ideas",
                        notificationTone: defaultTone,
                        notifyBeforeMinutes: defaultLeadMinutes,
                        priority: tpl.priority,
                      })
                    }
                    className="text-left p-4 rounded-2xl border transition-all cursor-pointer group"
                    style={{
                      background: isDark
                        ? `${pal.swatch}14`
                        : `${pal.swatch}10`,
                      borderColor: `${pal.swatch}38`,
                    }}
                  >
                    <div className="text-2xl mb-2">{tpl.icon}</div>
                    <div className="text-[13px] font-bold leading-snug">
                      {tpl.title}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-1 line-clamp-2">
                      {tpl.details}
                    </div>
                    <div
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold mt-3 group-hover:translate-x-0.5 transition-transform"
                      style={{ color: pal.swatch }}
                    >
                      <Plus className="h-3 w-3" />
                      In{" "}
                      {tpl.offsetMins >= 60
                        ? `${tpl.offsetMins / 60}h`
                        : `${tpl.offsetMins}m`}
                      {tpl.recurrence !== "none" ? ` · ${tpl.recurrence}` : ""}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.div>
      ) : viewLayout === "board" ? (
        /* 3-COLUMN KANBAN BOARD VIEW */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {(
            [
              {
                label: "Overdue & Urgent",
                dot: "#F43F5E",
                items: overdueList.concat(
                  todayList.filter((i) => i.priority === "urgent"),
                ),
                empty: "Nothing overdue — nice!",
              },
              {
                label: "Today",
                dot: "#F59E0B",
                items: todayList.filter((i) => i.priority !== "urgent"),
                empty: "Today is clear.",
              },
              {
                label: "Upcoming",
                dot: "#38BDF8",
                items: upcomingList,
                empty: "No upcoming reminders.",
              },
            ] as const
          ).map((col) => (
            <div
              key={col.label}
              className={`rounded-3xl border backdrop-blur-2xl p-3.5 space-y-2.5 ${surfaceGlass}`}
            >
              {groupHeading(
                col.label,
                col.items.length,
                "text-current opacity-85",
                col.dot,
              )}
              {col.items.length === 0 ? (
                <div className="py-8 text-center text-[12px] text-[#6B7280] dark:text-[#8E96A4] border border-dashed border-black/10 dark:border-white/10 rounded-2xl">
                  {col.empty}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <AnimatePresence>
                    {col.items.map((item) =>
                      renderReminderCard(item, { compact: true }),
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : viewLayout === "cards" ? (
        /* BENTO CARDS GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          <AnimatePresence>
            {[
              ...(showOverdueSection ? overdueList : []),
              ...(showTodaySection ? todayList : []),
              ...(showUpcomingSection ? upcomingList : []),
            ].map((item) => renderReminderCard(item, { compact: false }))}
          </AnimatePresence>
        </div>
      ) : (
        /* TIMELINE & WEEK STREAM VIEW */
        <div className="space-y-6">
          {showOverdueSection && overdueList.length > 0 && (
            <section>
              {groupHeading(
                "Overdue",
                overdueList.length,
                "text-rose-500",
                "#F43F5E",
              )}
              <AnimatePresence>
                {overdueList.map((item, idx) =>
                  renderReminderCard(item, {
                    idx,
                    total: overdueList.length,
                    timeline: true,
                    isOverdue: true,
                  }),
                )}
              </AnimatePresence>
            </section>
          )}

          {showTodaySection && todayList.length > 0 && (
            <section>
              {groupHeading(
                "Today",
                todayList.length,
                "text-amber-600 dark:text-amber-400",
                "#F59E0B",
              )}
              <AnimatePresence>
                {todayList.map((item, idx) =>
                  renderReminderCard(item, {
                    idx,
                    total: todayList.length,
                    timeline: true,
                  }),
                )}
              </AnimatePresence>
            </section>
          )}

          {showUpcomingSection && tomorrowList.length > 0 && (
            <section>
              {groupHeading(
                "Tomorrow",
                tomorrowList.length,
                "text-sky-600 dark:text-sky-400",
                "#38BDF8",
              )}
              <AnimatePresence>
                {tomorrowList.map((item, idx) =>
                  renderReminderCard(item, {
                    idx,
                    total: tomorrowList.length,
                    timeline: true,
                  }),
                )}
              </AnimatePresence>
            </section>
          )}

          {showUpcomingSection && laterList.length > 0 && (
            <section>
              {groupHeading(
                "Upcoming",
                laterList.length,
                "text-violet-600 dark:text-violet-400",
                "#8B5CF6",
              )}
              <AnimatePresence>
                {laterList.map((item, idx) =>
                  renderReminderCard(item, {
                    idx,
                    total: laterList.length,
                    timeline: true,
                  }),
                )}
              </AnimatePresence>
            </section>
          )}
        </div>
      )}

      {/* COLLAPSIBLE COMPLETED DRAWER */}
      {!showOnlyDone && completedList.length > 0 && (
        <section className="pt-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowCompleted((v) => !v)}
              className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#6B7280] dark:text-[#9CA3AF] hover:text-current cursor-pointer py-1"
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
                className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
              >
                Clear Completed
              </button>
            )}
          </div>
          <span className="block h-px bg-black/8 dark:bg-white/10 mt-1 mb-3" />

          <AnimatePresence initial={false}>
            {showCompleted && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 opacity-85">
                  {completedList.map((item) =>
                    renderReminderCard(item, { compact: true }),
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      )}
    </div>
  );
}
