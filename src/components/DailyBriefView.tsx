import { useEffect, useMemo, useState, type DragEvent, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  GripVertical,
  Headphones,
  LayoutGrid,
  Maximize2,
  Minimize2,
  MoonStar,
  Plus,
  RotateCcw,
  Sparkles,
  SunMedium,
  Timer,
  Volume2,
} from 'lucide-react';
import type { FocusLogEntry, Note } from '../types';
import {
  computeHabitStreak,
  formatHabitDayKey,
  isHabitScheduledOnDate,
  type HabitStore,
} from '../lib/habits';
import { extractFlashcardsFromNotes } from '../lib/flashcards';
import { getSrsSummary } from '../lib/spacedRepetition';
import {
  PRAYER_META,
  computePrayerStreak,
  countPrayersDone,
  formatCountdown,
  formatPrayerDayKey,
  getNextPrayerInfo,
  type PrayerConfig,
  type PrayerKey,
  type PrayerLog,
  type TasbihStore,
} from '../lib/prayerTimes';
import { PrayerTimesWidget } from './PrayerTimesWidget';
import { PrayerCounterWidget } from './PrayerCounterWidget';
import { OnThisDayWidget } from './OnThisDayWidget';
import { YearlyHeatmapWidget } from './YearlyHeatmapWidget';

export type DashboardWidgetId =
  | 'activity-chart'
  | 'mini-calendar'
  | 'prayer-times'
  | 'prayer-counter'
  | 'yearly-heatmap'
  | 'on-this-day'
  | 'task-timeline'
  | 'category-donut'
  | 'due-tasks'
  | 'habits'
  | 'ai-brief'
  | 'recent-notes';

type WidgetSpan = 'sm' | 'md' | 'lg';

interface WidgetLayoutItem {
  id: DashboardWidgetId;
  visible: boolean;
  span: WidgetSpan;
}

const LAYOUT_STORAGE_KEY = 'echoflow_dashboard_layout_v1';

const WIDGET_META: Record<DashboardWidgetId, { label: string; desc: string; defaultSpan: WidgetSpan }> = {
  'activity-chart': { label: 'Focus & Activity Chart', desc: 'Weekly / Monthly rounded bars', defaultSpan: 'md' },
  'mini-calendar': { label: 'Mini Calendar', desc: 'Month grid with dots & streak', defaultSpan: 'sm' },
  'prayer-times': { label: 'Prayer Times', desc: 'Animated sky arc & alerts', defaultSpan: 'md' },
  'prayer-counter': { label: 'Tasbih Counter', desc: 'Animated bead ring & daily count', defaultSpan: 'sm' },
  'yearly-heatmap': { label: 'Activity Heatmap', desc: '26-week writing, study & prayer mosaic', defaultSpan: 'md' },
  'on-this-day': { label: 'On This Day', desc: 'Memories, mood & gratitude stamp', defaultSpan: 'sm' },
  'task-timeline': { label: 'Task Timeline', desc: 'Drag tasks across days', defaultSpan: 'lg' },
  'due-tasks': { label: 'Due Tasks & Score', desc: 'Checklist + momentum meter', defaultSpan: 'md' },
  'category-donut': { label: 'Category Breakdown', desc: 'Donut ring of live notes', defaultSpan: 'sm' },
  'ai-brief': { label: 'Ask EchoChatbot', desc: 'Quick AI summary & prompts', defaultSpan: 'sm' },
  habits: { label: "Today's Habits", desc: 'Inline habit check-offs', defaultSpan: 'sm' },
  'recent-notes': { label: 'Recent Notes', desc: 'Jump back into writing', defaultSpan: 'sm' },
};

const DEFAULT_LAYOUT: WidgetLayoutItem[] = [
  { id: 'activity-chart', visible: true, span: 'md' },
  { id: 'mini-calendar', visible: true, span: 'sm' },
  { id: 'prayer-times', visible: true, span: 'md' },
  { id: 'prayer-counter', visible: true, span: 'sm' },
  { id: 'yearly-heatmap', visible: true, span: 'md' },
  { id: 'on-this-day', visible: true, span: 'sm' },
  { id: 'task-timeline', visible: true, span: 'lg' },
  { id: 'due-tasks', visible: true, span: 'md' },
  { id: 'category-donut', visible: true, span: 'sm' },
  { id: 'ai-brief', visible: true, span: 'sm' },
  { id: 'habits', visible: true, span: 'sm' },
  { id: 'recent-notes', visible: true, span: 'sm' },
];

function loadDashboardLayout(): WidgetLayoutItem[] {
  try {
    const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return DEFAULT_LAYOUT;
    const parsed = JSON.parse(raw) as WidgetLayoutItem[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_LAYOUT;
    const validIds = new Set<DashboardWidgetId>(Object.keys(WIDGET_META) as DashboardWidgetId[]);
    const seen = new Set<DashboardWidgetId>();
    const cleaned: WidgetLayoutItem[] = [];
    for (const item of parsed) {
      if (!validIds.has(item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      cleaned.push({
        id: item.id,
        visible: typeof item.visible === 'boolean' ? item.visible : true,
        span: item.span === 'sm' || item.span === 'md' || item.span === 'lg' ? item.span : WIDGET_META[item.id].defaultSpan,
      });
    }
    for (const def of DEFAULT_LAYOUT) {
      if (!seen.has(def.id)) cleaned.push(def);
    }
    return cleaned;
  } catch {
    return DEFAULT_LAYOUT;
  }
}

function saveDashboardLayout(layout: WidgetLayoutItem[]): void {
  try {
    window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // ignore
  }
}

function spanToClass(span: WidgetSpan): string {
  switch (span) {
    case 'lg':
      return 'lg:col-span-12';
    case 'md':
      return 'lg:col-span-8';
    case 'sm':
    default:
      return 'lg:col-span-4';
  }
}

function nextSpan(span: WidgetSpan): WidgetSpan {
  if (span === 'sm') return 'md';
  if (span === 'md') return 'lg';
  return 'sm';
}

const DONUT_COLORS = ['#E5A235', '#4F86E8', '#10B981', '#F43F5E', '#A78BFA', '#14B8A6', '#94A3B8'];
const TIMELINE_COLORS = ['#E5A235', '#F97316', '#3B82F6', '#10B981', '#EC4899', '#8B5CF6'];

function HeroPrayerCountdown({ config }: { config: PrayerConfig }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const info = getNextPrayerInfo(now, config);
  return (
    <span className="tabular-nums">
      {PRAYER_META[info.nextKey].name} in {formatCountdown(info.remainingMs)}
    </span>
  );
}

interface DailyBriefViewProps {
  displayName: string;
  notes: Note[];
  decryptedMap: Record<string, string>;
  habitStore: HabitStore;
  focusLog: FocusLogEntry[];
  todayWords: number;
  dailyWordGoal: number;
  prayerConfig: PrayerConfig;
  prayerLog: PrayerLog;
  tasbihStore: TasbihStore;
  onUpdatePrayerConfig: (next: PrayerConfig) => void;
  onTogglePrayerDone: (dayKey: string, prayer: PrayerKey) => void;
  onTestPrayerAlert: (prayer: PrayerKey) => void;
  onUpdateTasbih: (next: TasbihStore) => void;
  onToggleHabit: (dayKey: string, habitId: string) => void;
  onToggleTaskDone: (note: Note) => void;
  onRescheduleTask: (task: Note, newDueAt: number) => void;
  onOpenNote: (note: Note) => void;
  onOpenFlashcards: () => void;
  onOpenFocus: () => void;
  onOpenHabits: () => void;
  onOpenStudyHub: () => void;
  onOpenRamadan?: () => void;
  onOpenSoundStudio: () => void;
  onOpenChatbot: (starterPrompt?: string) => void;
  onNewNote: () => void;
  onNewJournalNote?: (moodLabel?: string, gratitude?: string) => void;
  onNotify: (msg: string) => void;
}

export function DailyBriefView({
  displayName,
  notes,
  decryptedMap,
  habitStore,
  focusLog,
  todayWords,
  dailyWordGoal,
  prayerConfig,
  prayerLog,
  tasbihStore,
  onUpdatePrayerConfig,
  onTogglePrayerDone,
  onTestPrayerAlert,
  onUpdateTasbih,
  onToggleHabit,
  onToggleTaskDone,
  onRescheduleTask,
  onOpenNote,
  onOpenFlashcards,
  onOpenFocus,
  onOpenHabits,
  onOpenStudyHub,
  onOpenRamadan,
  onOpenSoundStudio,
  onOpenChatbot,
  onNewNote,
  onNewJournalNote,
  onNotify,
}: DailyBriefViewProps) {
  const now = useMemo(() => new Date(), []);
  const todayKey = formatHabitDayKey(now);
  const prayerDayKey = formatPrayerDayKey(now);
  const startOfToday = useMemo(() => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, [now]);
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000;

  const [layout, setLayout] = useState<WidgetLayoutItem[]>(() => loadDashboardLayout());
  const [showCustomize, setShowCustomize] = useState(false);
  const [draggedWidgetId, setDraggedWidgetId] = useState<DashboardWidgetId | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState<DashboardWidgetId | null>(null);

  // Activity bar chart controls
  const [chartMode, setChartMode] = useState<'weekly' | 'monthly'>('weekly');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  // Mini calendar month state
  const [calOffsetMonths, setCalOffsetMonths] = useState(0);

  // Timeline drag-to-reschedule state
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropDayKey, setDropDayKey] = useState<string | null>(null);

  useEffect(() => {
    saveDashboardLayout(layout);
  }, [layout]);

  const greeting =
    now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

  const live = useMemo(() => notes.filter((n) => !n.deletedAt && !n.archived), [notes]);

  const summary = useMemo(() => {
    const openTasks = live.filter((n) => !n.reminderDone && typeof n.dueAt === 'number');
    const overdueCount = openTasks.filter((n) => (n.dueAt ?? 0) < startOfToday).length;
    const dueTodayTasks = openTasks
      .filter((n) => (n.dueAt ?? 0) < endOfToday)
      .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0))
      .slice(0, 8);

    const doneIds = new Set(habitStore.completions[todayKey] ?? []);
    const scheduledHabits = habitStore.habits.filter((h) => isHabitScheduledOnDate(h, now));
    const habitsDoneCount = scheduledHabits.filter((h) => doneIds.has(h.id)).length;

    const todayFocusMins = focusLog
      .filter((e) => e.completedAt >= startOfToday)
      .reduce((acc, e) => acc + e.minutes, 0);

    const cards = extractFlashcardsFromNotes(live, decryptedMap);
    const srs = getSrsSummary(cards);

    const recentNotes = live
      .slice()
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 5);

    // Category breakdown for Donut Chart
    const catCounts = new Map<string, number>();
    for (const n of live) {
      const cat = n.category || 'General';
      catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
    }
    const categories = Array.from(catCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      openTasks,
      overdueCount,
      dueTodayTasks,
      doneIds,
      scheduledHabits,
      habitsDoneCount,
      todayFocusMins,
      dueFlashcards: srs.dueCount,
      totalFlashcards: cards.length,
      recentNotes,
      categories,
    };
  }, [live, decryptedMap, habitStore, focusLog, todayKey, now, startOfToday, endOfToday]);

  const prayersDone = useMemo(() => countPrayersDone(prayerLog, prayerDayKey), [prayerLog, prayerDayKey]);
  const prayerStreak = useMemo(() => computePrayerStreak(prayerLog, now), [prayerLog, now]);
  const todayDhikr = tasbihStore.dailyCounts[prayerDayKey] ?? 0;

  const focusGoalMins = 90;
  const focusPct = Math.min(100, Math.round((summary.todayFocusMins / focusGoalMins) * 100));
  const wordPct = Math.min(100, Math.round((todayWords / Math.max(1, dailyWordGoal)) * 100));

  // Daily Momentum Score (0..100) for vertical-tick score meter
  const momentumScore = useMemo(() => {
    const pPart = (prayersDone / 5) * 35;
    const hPart =
      summary.scheduledHabits.length > 0
        ? (summary.habitsDoneCount / summary.scheduledHabits.length) * 25
        : 15;
    const fPart = Math.min(1, summary.todayFocusMins / focusGoalMins) * 25;
    const wPart = Math.min(1, todayWords / Math.max(1, dailyWordGoal)) * 15;
    return Math.round(Math.min(100, pPart + hPart + fPart + wPart));
  }, [prayersDone, summary.scheduledHabits.length, summary.habitsDoneCount, summary.todayFocusMins, todayWords, dailyWordGoal]);

  // Activity bar chart dataset (Weekly: last 10 days, Monthly: last 6 months)
  const chartData = useMemo(() => {
    if (chartMode === 'weekly') {
      const bars: Array<{ label: string; value: number; notes: number; isCurrent: boolean }> = [];
      for (let i = 9; i >= 0; i -= 1) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const start = d.getTime();
        const end = start + 86400000;
        const mins = focusLog
          .filter((e) => e.completedAt >= start && e.completedAt < end)
          .reduce((s, e) => s + e.minutes, 0);
        const updatedNotes = live.filter((n) => n.updatedAt >= start && n.updatedAt < end).length;
        bars.push({
          label: i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' }),
          value: mins,
          notes: updatedNotes,
          isCurrent: i === 0,
        });
      }
      return bars;
    }

    const bars: Array<{ label: string; value: number; notes: number; isCurrent: boolean }> = [];
    for (let i = 7; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = d.getTime();
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
      const mins = focusLog
        .filter((e) => e.completedAt >= start && e.completedAt < end)
        .reduce((s, e) => s + e.minutes, 0);
      const updatedNotes = live.filter((n) => n.updatedAt >= start && n.updatedAt < end).length;
      bars.push({
        label: d.toLocaleDateString(undefined, { month: 'short' }),
        value: mins,
        notes: updatedNotes,
        isCurrent: i === 0,
      });
    }
    return bars;
  }, [chartMode, focusLog, live, now]);

  const maxBarValue = useMemo(
    () => Math.max(30, ...chartData.map((b) => Math.max(b.value, b.notes * 8))),
    [chartData]
  );

  const totalChartFocus = useMemo(() => chartData.reduce((s, b) => s + b.value, 0), [chartData]);
  const peakIdx = useMemo(() => {
    let best = chartData.length - 1;
    let bestScore = -1;
    chartData.forEach((b, idx) => {
      const score = Math.max(b.value, b.notes * 8);
      if (score >= bestScore) {
        bestScore = score;
        best = idx;
      }
    });
    return best;
  }, [chartData]);

  // Mini Calendar days
  const calendarModel = useMemo(() => {
    const viewDate = new Date(now.getFullYear(), now.getMonth() + calOffsetMonths, 1);
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstWeekday = viewDate.getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; key: string; isToday: boolean; hasActivity: boolean; prayerDone: number }> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ day: null, key: `pad-${i}`, isToday: false, hasActivity: false, prayerDone: 0 });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dt = new Date(year, month, d);
      const pKey = formatPrayerDayKey(dt);
      const hKey = formatHabitDayKey(dt);
      const dayStart = dt.getTime();
      const dayEnd = dayStart + 86400000;
      const hasTask = summary.openTasks.some((t) => (t.dueAt ?? 0) >= dayStart && (t.dueAt ?? 0) < dayEnd);
      const hasHabit = (habitStore.completions[hKey]?.length ?? 0) > 0;
      const pDone = countPrayersDone(prayerLog, pKey);
      cells.push({
        day: d,
        key: pKey,
        isToday: pKey === prayerDayKey,
        hasActivity: hasTask || hasHabit,
        prayerDone: pDone,
      });
    }
    return {
      title: viewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
      cells,
    };
  }, [now, calOffsetMonths, summary.openTasks, habitStore.completions, prayerLog, prayerDayKey]);

  // 10-day rolling Timeline window (2 days ago -> 7 days ahead)
  const timelineDays = useMemo(() => {
    const arr: Array<{ key: string; date: Date; label: string; dayNum: number; isToday: boolean }> = [];
    for (let i = -2; i <= 7; i += 1) {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() + i);
      arr.push({
        key: formatPrayerDayKey(d),
        date: d,
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        dayNum: d.getDate(),
        isToday: i === 0,
      });
    }
    return arr;
  }, [startOfToday]);

  const timelineTasks = useMemo(() => {
    const winStart = timelineDays[0].date.getTime();
    const winEnd = timelineDays[timelineDays.length - 1].date.getTime() + 86400000;
    return summary.openTasks
      .filter((t) => (t.dueAt ?? 0) >= winStart && (t.dueAt ?? 0) < winEnd)
      .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0))
      .slice(0, 7);
  }, [summary.openTasks, timelineDays]);

  // Widget drag & drop handlers
  const handleWidgetDragStart = (e: DragEvent, id: DashboardWidgetId) => {
    setDraggedWidgetId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `widget:${id}`);
  };

  const handleWidgetDragOver = (e: DragEvent, id: DashboardWidgetId) => {
    if (!draggedWidgetId || draggedWidgetId === id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverWidgetId !== id) setDragOverWidgetId(id);
  };

  const handleWidgetDrop = (e: DragEvent, targetId: DashboardWidgetId) => {
    e.preventDefault();
    const sourceId = draggedWidgetId;
    setDraggedWidgetId(null);
    setDragOverWidgetId(null);
    if (!sourceId || sourceId === targetId) return;
    setLayout((prev) => {
      const next = [...prev];
      const fromIdx = next.findIndex((w) => w.id === sourceId);
      const toIdx = next.findIndex((w) => w.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleToggleWidgetVisible = (id: DashboardWidgetId) => {
    setLayout((prev) => prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)));
  };

  const handleCycleWidgetSpan = (id: DashboardWidgetId) => {
    setLayout((prev) => prev.map((w) => (w.id === id ? { ...w, span: nextSpan(w.span) } : w)));
  };

  const handleResetLayout = () => {
    setLayout(DEFAULT_LAYOUT);
    onNotify('Dashboard layout reset to default.');
  };

  // Timeline task drag & drop
  const handleTaskDropOnDay = (targetDay: Date) => {
    setDropDayKey(null);
    if (!draggedTaskId) return;
    const task = summary.openTasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task) return;
    const prevDue = new Date(task.dueAt ?? Date.now());
    const updated = new Date(targetDay);
    updated.setHours(prevDue.getHours() || 10, prevDue.getMinutes() || 0, 0, 0);
    onRescheduleTask(task, updated.getTime());
    onNotify(`Moved "${task.title || 'Task'}" to ${updated.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}.`);
  };

  // Donut SVG segments
  const donutTotal = Math.max(1, summary.categories.reduce((s, c) => s + c.count, 0));
  const donutR = 54;
  const donutCirc = 2 * Math.PI * donutR;

  const renderWidget = (id: DashboardWidgetId): ReactNode => {
    switch (id) {
      case 'activity-chart': {
        const activeIdx = hoveredBarIdx ?? peakIdx;
        return (
          <div className="p-5 flex flex-col justify-between h-full space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                  Focus &amp; Flow
                </div>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span
                    className="text-3xl font-bold tabular-nums tracking-tight"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {totalChartFocus}m
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10.5px] font-bold">
                    {live.length} notes
                  </span>
                </div>
              </div>

              <div className="inline-flex p-0.5 rounded-xl bg-black/5 dark:bg-white/[0.06] border border-black/8 dark:border-white/8">
                {(['weekly', 'monthly'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setChartMode(m)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                      chartMode === m
                        ? 'bg-white dark:bg-[#1E2532] text-current shadow-xs'
                        : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Rounded Vertical Bar Chart */}
            <div className={`grid ${chartMode === 'monthly' ? 'grid-cols-8' : 'grid-cols-10'} gap-2 items-end h-[180px] pt-8`}>
              {chartData.map((b, idx) => {
                const metric = Math.max(b.value, b.notes * 8);
                const pct = metric > 0 ? Math.max(12, Math.round((metric / maxBarValue) * 100)) : 8;
                const isActive = idx === activeIdx;
                return (
                  <div
                    key={`${chartMode}-${b.label}-${idx}`}
                    onMouseEnter={() => setHoveredBarIdx(idx)}
                    onMouseLeave={() => setHoveredBarIdx(null)}
                    className="relative flex flex-col items-center justify-end h-full group cursor-pointer"
                  >
                    <AnimatePresence>
                      {isActive && (
                        <motion.div
                          initial={{ opacity: 0, y: 4, scale: 0.92 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.92 }}
                          className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#4F86E8] text-white text-[10px] font-bold shadow-lg z-10 pointer-events-none"
                        >
                          {b.value > 0 ? `${b.value}m` : `${b.notes}n`}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.div
                      initial={false}
                      animate={{ height: `${pct}%` }}
                      transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                      className={`w-full max-w-[34px] rounded-xl transition-colors ${
                        isActive
                          ? 'bg-gradient-to-t from-[#3B6FD4] via-[#60A5FA] to-[#93C5FD] shadow-[0_6px_24px_rgba(79,134,232,0.45)]'
                          : 'bg-black/[0.08] dark:bg-white/[0.09] group-hover:bg-black/15 dark:group-hover:bg-white/16'
                      }`}
                    />
                    <span
                      className={`mt-2 text-[10px] font-semibold truncate max-w-full ${
                        isActive ? 'text-[#4F86E8]' : 'opacity-55'
                      }`}
                    >
                      {b.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case 'mini-calendar':
        return (
          <div className="p-5 flex flex-col justify-between h-full space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCalOffsetMonths((m) => m - 1)}
                className="h-7 w-7 rounded-lg hover:bg-black/6 dark:hover:bg-white/8 flex items-center justify-center cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-semibold">{calendarModel.title}</span>
              <button
                type="button"
                onClick={() => setCalOffsetMonths((m) => m + 1)}
                className="h-7 w-7 rounded-lg hover:bg-black/6 dark:hover:bg-white/8 flex items-center justify-center cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <span key={`${d}-${i}`} className="text-[10px] font-semibold opacity-45 pb-1">
                  {d}
                </span>
              ))}
              {calendarModel.cells.map((cell) => (
                <div
                  key={cell.key}
                  className={`relative h-7 rounded-lg flex flex-col items-center justify-center text-[11px] font-medium tabular-nums ${
                    cell.day === null
                      ? ''
                      : cell.isToday
                      ? 'bg-[#4F86E8] text-white font-bold shadow-[0_4px_14px_rgba(79,134,232,0.45)]'
                      : 'hover:bg-black/5 dark:hover:bg-white/6 opacity-85'
                  }`}
                >
                  {cell.day}
                  {cell.day !== null && (cell.hasActivity || cell.prayerDone > 0) && !cell.isToday && (
                    <span
                      className={`h-1 w-1 rounded-full absolute bottom-0.5 ${
                        cell.prayerDone === 5 ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-black/[0.04] dark:bg-white/[0.04] border border-black/6 dark:border-white/8 px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold opacity-55">
                  Daily Words
                </div>
                <div className="text-lg font-bold tabular-nums leading-tight">{todayWords}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-semibold text-emerald-500">
                  {wordPct}% of goal
                </div>
                <div className="text-[10.5px] opacity-55 tabular-nums">
                  Prayer streak: {prayerStreak}d
                </div>
              </div>
            </div>
          </div>
        );

      case 'prayer-times':
        return (
          <PrayerTimesWidget
            config={prayerConfig}
            log={prayerLog}
            onUpdateConfig={onUpdatePrayerConfig}
            onTogglePrayerDone={onTogglePrayerDone}
            onTestAlert={onTestPrayerAlert}
            onNotify={onNotify}
          />
        );

      case 'prayer-counter':
        return <PrayerCounterWidget store={tasbihStore} onUpdate={onUpdateTasbih} />;

      case 'yearly-heatmap':
        return (
          <YearlyHeatmapWidget
            notes={live}
            focusLog={focusLog}
            habitStore={habitStore}
            prayerLog={prayerLog}
          />
        );

      case 'on-this-day':
        return (
          <OnThisDayWidget
            notes={live}
            onOpenNote={onOpenNote}
            onNewJournalNote={(moodLabel, gratitude) => {
              if (onNewJournalNote) {
                onNewJournalNote(moodLabel, gratitude);
              } else {
                onNewNote();
              }
            }}
          />
        );

      case 'task-timeline':
        return (
          <div className="p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-[#E5A235]" />
                  Task Timeline
                </h3>
                <p className="text-[11px] opacity-60">
                  Drag any task pill onto another day column to reschedule instantly.
                </p>
              </div>
              <span className="text-[11px] opacity-60 tabular-nums">
                {timelineTasks.length} scheduled
              </span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="min-w-[680px]">
                {/* Day Headers */}
                <div className="grid grid-cols-10 gap-1.5 mb-2">
                  {timelineDays.map((day) => {
                    const isOver = dropDayKey === day.key;
                    return (
                      <div
                        key={day.key}
                        onDragOver={(e) => {
                          if (!draggedTaskId) return;
                          e.preventDefault();
                          setDropDayKey(day.key);
                        }}
                        onDragLeave={() => {
                          if (dropDayKey === day.key) setDropDayKey(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleTaskDropOnDay(day.date);
                        }}
                        className={`rounded-xl px-2 py-2 text-center border transition-colors ${
                          isOver
                            ? 'border-[#E5A235] bg-[#E5A235]/20'
                            : day.isToday
                            ? 'border-[#4F86E8]/45 bg-[#4F86E8]/12'
                            : 'border-black/6 dark:border-white/8 bg-black/[0.025] dark:bg-white/[0.025]'
                        }`}
                      >
                        <div className="text-[10px] font-semibold opacity-60">{day.label}</div>
                        <div className={`text-xs font-bold tabular-nums ${day.isToday ? 'text-[#4F86E8]' : ''}`}>
                          {day.dayNum}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Drop Lanes / Scheduled Task Pills */}
                {timelineTasks.length === 0 ? (
                  <div className="py-7 text-center rounded-xl border border-dashed border-black/12 dark:border-white/12 text-xs opacity-60">
                    No tasks scheduled inside this 10-day window. Add a due date to any note or reminder to plot it here.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {timelineTasks.map((task, idx) => {
                      const taskDayKey = formatPrayerDayKey(new Date(task.dueAt ?? Date.now()));
                      const colIdx = Math.max(
                        0,
                        timelineDays.findIndex((d) => d.key === taskDayKey)
                      );
                      const color = TIMELINE_COLORS[idx % TIMELINE_COLORS.length];
                      return (
                        <div key={task.id} className="grid grid-cols-10 gap-1.5 items-center min-h-[34px]">
                          {timelineDays.map((day, dIdx) => {
                            const isTarget = dIdx === colIdx;
                            const isOver = dropDayKey === day.key && draggedTaskId !== null;
                            return (
                              <div
                                key={`${task.id}-${day.key}`}
                                onDragOver={(e) => {
                                  if (!draggedTaskId) return;
                                  e.preventDefault();
                                  setDropDayKey(day.key);
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  handleTaskDropOnDay(day.date);
                                }}
                                className={`h-8 rounded-lg transition-colors ${
                                  isOver
                                    ? 'bg-[#E5A235]/20 ring-1 ring-[#E5A235]/60'
                                    : day.isToday
                                    ? 'bg-[#4F86E8]/[0.05]'
                                    : 'bg-black/[0.015] dark:bg-white/[0.015]'
                                }`}
                              >
                                {isTarget && (
                                  <div
                                    draggable
                                    onDragStart={(e) => {
                                      e.stopPropagation();
                                      setDraggedTaskId(task.id);
                                      e.dataTransfer.effectAllowed = 'move';
                                      e.dataTransfer.setData('text/plain', `task:${task.id}`);
                                    }}
                                    onDragEnd={(e) => {
                                      e.stopPropagation();
                                      setDraggedTaskId(null);
                                      setDropDayKey(null);
                                    }}
                                    onClick={() => onOpenNote(task)}
                                    title={`${task.title || 'Untitled Task'} — drag to reschedule`}
                                    style={{ backgroundColor: color }}
                                    className="h-8 px-2.5 rounded-lg text-[#0B0D10] font-semibold text-[11px] flex items-center gap-1 cursor-grab active:cursor-grabbing shadow-sm hover:brightness-105 truncate w-[180%] max-w-[210px] relative z-10 transition-transform active:scale-95"
                                  >
                                    <span className="truncate">{task.title || 'Untitled Task'}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 'due-tasks':
        return (
          <div className="p-5 flex flex-col h-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold inline-flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#E5A235]" />
                Due Today &amp; Overdue
              </h3>
              <span className="text-xs opacity-60 tabular-nums">{summary.dueTodayTasks.length}</span>
            </div>

            {/* Vertical-tick Daily Momentum Score Meter */}
            <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.03] border border-black/6 dark:border-white/8 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold opacity-70">Daily Momentum Score</span>
                <span className="font-bold tabular-nums text-sm">{momentumScore}</span>
              </div>
              <div className="flex items-center gap-[3px] h-5">
                {Array.from({ length: 34 }, (_, i) => {
                  const filled = i < Math.round((momentumScore / 100) * 34);
                  const color =
                    i < 12 ? '#F59E0B' : i < 24 ? '#4F86E8' : '#10B981';
                  return (
                    <span
                      key={i}
                      className="flex-1 h-full rounded-[1.5px] transition-colors"
                      style={{
                        backgroundColor: filled ? color : 'rgba(148,163,184,0.2)',
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {summary.dueTodayTasks.length === 0 ? (
              <div className="py-8 text-center text-xs opacity-65 flex flex-col items-center gap-2 mt-auto mb-auto">
                <CheckCircle2 className="h-6 w-6 text-emerald-500 opacity-85" />
                <span>All clear for today. Enjoy calm, uninterrupted writing.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {summary.dueTodayTasks.map((task) => {
                  const overdue = typeof task.dueAt === 'number' && task.dueAt < startOfToday;
                  return (
                    <div
                      key={task.id}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-black/8 dark:border-white/8 hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTaskDone(task)}
                        aria-label="Mark task done"
                        className="h-5 w-5 rounded-md border border-black/22 dark:border-white/25 hover:border-emerald-500 flex items-center justify-center cursor-pointer shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => onOpenNote(task)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="text-xs font-semibold truncate">{task.title || 'Untitled Task'}</div>
                        <div className={`text-[10.5px] ${overdue ? 'text-rose-500 font-medium' : 'opacity-60'}`}>
                          {overdue ? 'Overdue · ' : ''}
                          {task.dueAt
                            ? new Date(task.dueAt).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}{' '}
                          · {task.category}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'category-donut': {
        let runningOffset = 0;
        return (
          <div className="p-5 flex flex-col justify-between h-full space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Workspace Mix</h3>
              <span className="text-[11px] opacity-55">By category</span>
            </div>

            <div className="flex items-center justify-center py-1">
              <div className="relative h-[146px] w-[146px] flex items-center justify-center">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r={donutR}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeWidth="16"
                  />
                  {summary.categories.map((cat, idx) => {
                    const segLen = (cat.count / donutTotal) * donutCirc;
                    const dashOffset = -runningOffset;
                    runningOffset += segLen;
                    return (
                      <circle
                        key={cat.name}
                        cx="70"
                        cy="70"
                        r={donutR}
                        fill="none"
                        stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        strokeWidth="16"
                        strokeDasharray={`${Math.max(2, segLen - 3)} ${donutCirc}`}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="butt"
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span
                    className="text-2xl font-bold tabular-nums leading-none"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {live.length}
                  </span>
                  <span className="text-[10px] opacity-55 mt-0.5">Total Notes</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {summary.categories.map((cat, idx) => (
                <div key={cat.name} className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                    <span className="truncate opacity-80">{cat.name}</span>
                  </span>
                  <span className="font-semibold tabular-nums opacity-70">{cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'ai-brief':
        return (
          <div className="p-5 flex flex-col justify-between h-full space-y-3 bg-gradient-to-br from-[#4F86E8]/10 via-transparent to-[#E5A235]/8 rounded-2xl">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F86E8]">
                <Sparkles className="h-3.5 w-3.5" />
                EchoChatbot
              </div>
              <h3 className="text-sm font-semibold">How can I help today?</h3>
              <p className="text-xs opacity-70 leading-relaxed">
                You have {summary.dueTodayTasks.length} due tasks, {summary.dueFlashcards} flashcards to review, and {prayersDone}/5 prayers checked today.
              </p>
            </div>

            <div className="space-y-1.5">
              {[
                'Plan my top 3 priorities for today',
                'Summarize my recent notes into action items',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onOpenChatbot(prompt)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-black/8 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] hover:border-[#4F86E8]/50 text-left text-[11px] font-medium cursor-pointer transition-colors"
                >
                  <span className="truncate">{prompt}</span>
                  <ArrowRight className="h-3 w-3 shrink-0 opacity-60" />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onOpenChatbot()}
              className="w-full h-9 rounded-xl bg-[#4F86E8]/15 hover:bg-[#4F86E8]/25 border border-[#4F86E8]/35 text-[#4F86E8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              Open EchoChatbot (Ctrl+J)
            </button>
          </div>
        );

      case 'habits':
        return (
          <div className="p-5 space-y-3 h-full flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold inline-flex items-center gap-2">
                <Flame className="h-4 w-4 text-rose-400" />
                Today&apos;s Habits
              </h3>
              <button
                type="button"
                onClick={onOpenHabits}
                className="text-[11px] font-semibold text-[#E5A235] hover:underline cursor-pointer"
              >
                All →
              </button>
            </div>
            <div className="space-y-2 flex-1">
              {summary.scheduledHabits.length === 0 ? (
                <p className="text-xs opacity-60 py-4 text-center">No habits scheduled today.</p>
              ) : (
                summary.scheduledHabits.map((h) => {
                  const done = summary.doneIds.has(h.id);
                  const streak = computeHabitStreak(habitStore, h.id, now);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onToggleHabit(todayKey, h.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                        done
                          ? 'border-emerald-500/35 bg-emerald-500/10'
                          : 'border-black/8 dark:border-white/8 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-4.5 w-4.5 rounded-md flex items-center justify-center border shrink-0"
                          style={{
                            borderColor: done ? '#10b981' : h.colorHex,
                            backgroundColor: done ? '#10b981' : 'transparent',
                          }}
                        >
                          {done && <Check className="h-3 w-3 text-white" />}
                        </span>
                        <span className={`text-xs font-medium truncate ${done ? 'line-through opacity-70' : ''}`}>
                          {h.label}
                        </span>
                      </span>
                      <span className="text-[10.5px] opacity-65 tabular-nums shrink-0">{streak}d</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );

      case 'recent-notes':
        return (
          <div className="p-5 space-y-2.5 h-full flex flex-col">
            <h3 className="text-sm font-semibold inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#4F86E8]" />
              Pick Up Where You Left Off
            </h3>
            <div className="space-y-1.5 flex-1">
              {summary.recentNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onOpenNote(n)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer"
                >
                  <span className="text-xs font-medium truncate">{n.title || 'Untitled'}</span>
                  <span className="text-[10.5px] opacity-55 shrink-0">{n.category}</span>
                </button>
              ))}
            </div>
          </div>
        );
    }
  };

  const visibleWidgets = layout.filter((w) => w.visible);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="max-w-7xl mx-auto space-y-5 py-2"
    >
      {/* Header + Customize Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E5A235]">
            <SunMedium className="h-4 w-4" />
            <span>
              {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
            {greeting}{displayName ? `, ${displayName}` : ''}.
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          {onOpenRamadan && (
            <button
              type="button"
              onClick={onOpenRamadan}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/18 cursor-pointer transition-all hover:-translate-y-0.5"
            >
              <MoonStar className="h-3.5 w-3.5" />
              Ramadan 2027
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStudyHub}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#8B5CF6] hover:bg-[#8B5CF6]/18 cursor-pointer transition-all hover:-translate-y-0.5"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Study Hub
          </button>

          <button
            type="button"
            onClick={onOpenSoundStudio}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-black/12 dark:border-white/12 hover:border-[#10B981]/50 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer transition-all hover:-translate-y-0.5"
          >
            <Volume2 className="h-3.5 w-3.5 text-[#10B981]" />
            Sounds
          </button>

          <button
            type="button"
            onClick={() => setShowCustomize((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-all hover:-translate-y-0.5 ${
              showCustomize
                ? 'border-[#E5A235] bg-[#E5A235]/15 text-[#E5A235]'
                : 'border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Customize
          </button>

          <button
            type="button"
            onClick={onOpenFocus}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer transition-all hover:-translate-y-0.5"
          >
            <Headphones className="h-3.5 w-3.5 text-[#E5A235]" />
            Focus
          </button>

          <button
            type="button"
            onClick={onOpenFlashcards}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer transition-all hover:-translate-y-0.5"
          >
            <GraduationCap className="h-3.5 w-3.5 text-emerald-500" />
            {summary.dueFlashcards} Due
          </button>

          <button
            type="button"
            onClick={onNewNote}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 cursor-pointer transition-all hover:-translate-y-0.5 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            New Note
          </button>

          {/* Customize Widgets Popover */}
          <AnimatePresence>
            {showCustomize && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                className="absolute right-0 top-12 z-40 w-72 rounded-2xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#131822] shadow-2xl p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between pb-2 border-b border-black/8 dark:border-white/8">
                  <span className="text-xs font-semibold">Widgets &amp; Layout</span>
                  <button
                    type="button"
                    onClick={handleResetLayout}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#E5A235] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto space-y-1">
                  {layout.map((item) => {
                    const meta = WIDGET_META[item.id];
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-black/4 dark:hover:bg-white/5"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleWidgetVisible(item.id)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          {item.visible ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 opacity-40 shrink-0" />
                          )}
                          <span className="min-w-0">
                            <span className={`block text-xs font-medium truncate ${!item.visible ? 'opacity-50' : ''}`}>
                              {meta.label}
                            </span>
                            <span className="block text-[10px] opacity-50 truncate">{meta.desc}</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCycleWidgetSpan(item.id)}
                          className="px-1.5 py-0.5 rounded bg-black/6 dark:bg-white/10 text-[9.5px] font-bold uppercase cursor-pointer"
                        >
                          {item.span}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10px] opacity-55 pt-1 border-t border-black/8 dark:border-white/8">
                  Tip: Grab the ⋮⋮ handle on any card to drag and reorder your dashboard.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Bold High-Contrast Hero KPI Cards (Loadstar-inspired palette) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-2xl p-4 bg-gradient-to-br from-[#E9B949] to-[#D99026] text-[#17120A] shadow-sm space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-80">
            <span>Open Tasks</span>
            <CalendarClock className="h-4 w-4" />
          </div>
          <div className="text-3xl font-bold tabular-nums leading-none" style={{ fontFamily: 'var(--font-display)' }}>
            {summary.openTasks.length}
          </div>
          <div className="text-[11px] font-semibold opacity-80">
            {summary.overdueCount > 0 ? `${summary.overdueCount} overdue` : `${summary.dueTodayTasks.length} due today`}
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-2xl p-4 bg-gradient-to-br from-[#E07A5F] to-[#C85A44] text-white shadow-sm space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-90">
            <span>Focus Time</span>
            <Timer className="h-4 w-4" />
          </div>
          <div className="text-3xl font-bold tabular-nums leading-none" style={{ fontFamily: 'var(--font-display)' }}>
            {summary.todayFocusMins}m
          </div>
          <div className="space-y-1">
            <div className="h-1.5 rounded-full bg-white/25 overflow-hidden">
              <div className="h-full bg-white rounded-full transition-all" style={{ width: `${focusPct}%` }} />
            </div>
            <div className="text-[10.5px] font-semibold opacity-85">{focusPct}% of {focusGoalMins}m goal</div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-2xl p-4 bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white shadow-sm space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-90">
            <span>Prayers Today</span>
            <MoonStar className="h-4 w-4" />
          </div>
          <div className="text-3xl font-bold tabular-nums leading-none" style={{ fontFamily: 'var(--font-display)' }}>
            {prayersDone}/5
          </div>
          <div className="text-[11px] font-semibold opacity-90 truncate">
            <HeroPrayerCountdown config={prayerConfig} />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="rounded-2xl p-4 bg-gradient-to-br from-[#2C3A57] to-[#1A2336] text-white shadow-sm border border-white/10 space-y-2"
        >
          <div className="flex items-center justify-between text-xs font-semibold opacity-85">
            <span>Today&apos;s Dhikr</span>
            <Sparkles className="h-4 w-4 text-emerald-300" />
          </div>
          <div className="text-3xl font-bold tabular-nums leading-none" style={{ fontFamily: 'var(--font-display)' }}>
            {todayDhikr}
          </div>
          <div className="text-[11px] font-semibold opacity-75">
            {tasbihStore.cycles} cycle{tasbihStore.cycles === 1 ? '' : 's'} completed · {prayerStreak}d streak
          </div>
        </motion.div>
      </div>

      {/* Draggable Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {visibleWidgets.map((item) => {
          const isDragging = draggedWidgetId === item.id;
          const isDragOver = dragOverWidgetId === item.id;
          return (
            <section
              key={item.id}
              draggable
              onDragStart={(e) => handleWidgetDragStart(e, item.id)}
              onDragOver={(e) => handleWidgetDragOver(e, item.id)}
              onDragLeave={() => {
                if (dragOverWidgetId === item.id) setDragOverWidgetId(null);
              }}
              onDrop={(e) => handleWidgetDrop(e, item.id)}
              onDragEnd={() => {
                setDraggedWidgetId(null);
                setDragOverWidgetId(null);
              }}
              className={`group relative rounded-2xl border bg-white/74 dark:bg-[#121824]/68 backdrop-blur-xl transition-all duration-200 ease-out shadow-xs hover:shadow-lg ${spanToClass(
                item.span
              )} ${
                isDragging
                  ? 'opacity-50 ring-2 ring-[#E5A235] scale-[0.99]'
                  : isDragOver
                  ? 'border-[#E5A235] ring-2 ring-[#E5A235]/40 shadow-lg'
                  : 'border-black/10 dark:border-white/12 hover:border-black/20 dark:hover:border-white/22 hover:-translate-y-0.5'
              }`}
            >
              {/* Floating Drag & Resize Controls on top card edge (never overlaps inner buttons) */}
              <div className="absolute -top-3 right-3 z-30 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white dark:bg-[#19202C] border border-black/12 dark:border-white/15 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shadow-md">
                <button
                  type="button"
                  onClick={() => handleCycleWidgetSpan(item.id)}
                  title={`Resize card (current: ${item.span})`}
                  className="h-5.5 w-5.5 rounded-full flex items-center justify-center cursor-pointer hover:text-[#E5A235] transition-colors"
                >
                  {item.span === 'lg' ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
                </button>
                <span className="h-3 w-px bg-black/10 dark:bg-white/12" />
                <div
                  title="Drag to reorder"
                  className="h-5.5 w-5.5 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing opacity-80 hover:opacity-100"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </div>
              </div>

              {renderWidget(item.id)}
            </section>
          );
        })}
      </div>
    </motion.div>
  );
}
