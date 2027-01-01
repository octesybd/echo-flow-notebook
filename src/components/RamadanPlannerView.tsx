import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  HeartHandshake,
  Minus,
  Moon,
  MoonStar,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  PRAYER_META,
  PRAYER_ORDER,
  TASBIH_PRESETS,
  calculateDailyPrayerTimes,
  formatCountdown,
  formatPrayerClock,
  formatPrayerDayKey,
  playTasbihClick,
  playTasbihCycleChime,
  type PrayerConfig,
  type PrayerKey,
  type PrayerLog,
  type TasbihStore,
} from '../lib/prayerTimes';
import {
  RAMADAN_DEEDS,
  RAMADAN_REFLECTIONS,
  RAMADAN_TOTAL_DAYS,
  RAMADAN_TOTAL_JUZ,
  RAMADAN_TOTAL_PAGES,
  RAUDATUL_QURAN_URL,
  RAUDATUL_SADAQAH_URL,
  computeRamadanStats,
  createEmptyDayLog,
  formatShortRamadanDate,
  getAshraInfo,
  getMsUntilRamadan,
  getRamadanDateForDay,
  getRamadanDayIndex,
  getRamadanDayKey,
  getRamadanStartDate,
  isLaylatulQadrOddNight,
  type FastStatus,
  type RamadanDayLog,
  type RamadanStore,
  type TaraweehRakats,
} from '../lib/ramadanPlanner';

interface RamadanPlannerViewProps {
  store: RamadanStore;
  onUpdateStore: (next: RamadanStore) => void;
  prayerConfig: PrayerConfig;
  prayerLog: PrayerLog;
  onTogglePrayerDone: (dayKey: string, prayer: PrayerKey) => void;
  tasbihStore: TasbihStore;
  onUpdateTasbih: (next: TasbihStore) => void;
  onOpenPrayerBrief?: () => void;
  onNotify: (msg: string) => void;
}

const CURRENCY_OPTIONS = ['৳', '$', '£', '€', 'SAR', 'AED', 'RM'];
const STAR_SPECS = [
  { x: 10, y: 18, size: 2, delay: 0.0, dur: 4.2 },
  { x: 22, y: 42, size: 1.5, delay: 0.8, dur: 5.1 },
  { x: 38, y: 12, size: 2.2, delay: 1.4, dur: 4.8 },
  { x: 54, y: 24, size: 1.6, delay: 0.4, dur: 5.5 },
  { x: 68, y: 15, size: 2.4, delay: 1.9, dur: 4.0 },
  { x: 82, y: 34, size: 1.8, delay: 1.1, dur: 4.9 },
  { x: 91, y: 20, size: 2.0, delay: 2.3, dur: 5.3 },
  { x: 76, y: 68, size: 1.5, delay: 0.6, dur: 4.6 },
  { x: 15, y: 74, size: 1.8, delay: 1.7, dur: 5.0 },
  { x: 47, y: 78, size: 1.4, delay: 2.1, dur: 4.4 },
];

type RoutineTab = 'overview' | 'quran' | 'sadaqah' | 'dua';

function formatCountdownParts(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

export function RamadanPlannerView({
  store,
  onUpdateStore,
  prayerConfig,
  prayerLog,
  onTogglePrayerDone,
  tasbihStore,
  onUpdateTasbih,
  onOpenPrayerBrief,
  onNotify,
}: RamadanPlannerViewProps) {
  const [now, setNow] = useState(() => new Date());
  const [activeTab, setActiveTab] = useState<RoutineTab>('overview');
  const [newDuaText, setNewDuaText] = useState('');
  const [beadRipple, setBeadRipple] = useState(0);

  // Selected day (1..30). Defaults to today's Ramadan day if inside Ramadan 2027, else Day 1.
  const todayRamadanIndex = useMemo(
    () => getRamadanDayIndex(now, store.startDateOffsetDays),
    [now.toDateString(), store.startDateOffsetDays]
  );
  const [selectedDay, setSelectedDay] = useState<number>(() => todayRamadanIndex ?? 1);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const stats = useMemo(
    () => computeRamadanStats(store, prayerLog, tasbihStore),
    [store, prayerLog, tasbihStore]
  );

  const selectedDate = useMemo(
    () => getRamadanDateForDay(selectedDay, store.startDateOffsetDays),
    [selectedDay, store.startDateOffsetDays]
  );
  const selectedDayKey = useMemo(
    () => formatPrayerDayKey(selectedDate),
    [selectedDate]
  );
  const selectedLog: RamadanDayLog = useMemo(
    () => ({ ...createEmptyDayLog(), ...(store.days[selectedDayKey] ?? {}) }),
    [store.days, selectedDayKey]
  );
  const selectedPrayerEntry = prayerLog[selectedDayKey] ?? {};
  const selectedPrayerTimes = useMemo(
    () => calculateDailyPrayerTimes(selectedDate, prayerConfig),
    [selectedDate, prayerConfig]
  );
  const todayPrayerTimes = useMemo(
    () => calculateDailyPrayerTimes(now, prayerConfig),
    [now.toDateString(), prayerConfig]
  );
  const selectedPrayersDone = useMemo(
    () => PRAYER_ORDER.reduce((acc, pk) => acc + (selectedPrayerEntry[pk] ? 1 : 0), 0),
    [selectedPrayerEntry]
  );

  const startDate = useMemo(
    () => getRamadanStartDate(store.startDateOffsetDays),
    [store.startDateOffsetDays]
  );
  const msUntilRamadan = getMsUntilRamadan(now, store.startDateOffsetDays);
  const countdownParts = formatCountdownParts(msUntilRamadan);
  const isBeforeRamadan = todayRamadanIndex === null && now.getTime() < startDate.getTime();
  const isDuringRamadan = todayRamadanIndex !== null;

  // Live Suhoor / Iftar countdown when inside Ramadan
  const suhoorIftarInfo = useMemo(() => {
    const msNow = now.getTime();
    if (msNow < todayPrayerTimes.fajr.getTime()) {
      return {
        label: 'Suhoor ends in',
        targetName: 'Fajr',
        remainingMs: todayPrayerTimes.fajr.getTime() - msNow,
        progress: 0.25,
      };
    }
    if (msNow < todayPrayerTimes.maghrib.getTime()) {
      const span = Math.max(1, todayPrayerTimes.maghrib.getTime() - todayPrayerTimes.fajr.getTime());
      return {
        label: 'Iftar in',
        targetName: 'Maghrib',
        remainingMs: todayPrayerTimes.maghrib.getTime() - msNow,
        progress: Math.max(0.05, Math.min(0.98, (msNow - todayPrayerTimes.fajr.getTime()) / span)),
      };
    }
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowFajr = calculateDailyPrayerTimes(tomorrow, prayerConfig).fajr;
    const span = Math.max(1, tomorrowFajr.getTime() - todayPrayerTimes.maghrib.getTime());
    return {
      label: 'Next Suhoor in',
      targetName: 'Fajr',
      remainingMs: tomorrowFajr.getTime() - msNow,
      progress: Math.max(0.05, Math.min(0.98, (msNow - todayPrayerTimes.maghrib.getTime()) / span)),
    };
  }, [now, todayPrayerTimes, prayerConfig]);

  const ashra = getAshraInfo(selectedDay);
  const isOddNight = isLaylatulQadrOddNight(selectedDay);
  const reflectionQuote = RAMADAN_REFLECTIONS[(selectedDay - 1) % RAMADAN_REFLECTIONS.length];

  const updateDayLog = (dayKey: string, updater: (prev: RamadanDayLog) => RamadanDayLog) => {
    const current = { ...createEmptyDayLog(), ...(store.days[dayKey] ?? {}) };
    const nextDay = updater(current);
    onUpdateStore({
      ...store,
      days: {
        ...store.days,
        [dayKey]: nextDay,
      },
    });
  };

  const handleSetFastStatus = (status: FastStatus) => {
    updateDayLog(selectedDayKey, (d) => ({
      ...d,
      fastStatus: d.fastStatus === status ? 'none' : status,
    }));
    if (status === 'fasted' && selectedLog.fastStatus !== 'fasted') {
      onNotify(`Alhamdulillah · Day ${selectedDay} fast logged.`);
    }
  };

  const handleToggleJuz = (juzNum: number) => {
    const exists = store.completedJuz.includes(juzNum);
    const nextJuz = exists
      ? store.completedJuz.filter((n) => n !== juzNum)
      : [...store.completedJuz, juzNum].sort((a, b) => a - b);
    const completedAll = !exists && nextJuz.length === RAMADAN_TOTAL_JUZ;
    onUpdateStore({
      ...store,
      completedJuz: nextJuz,
      khatamCount: completedAll ? store.khatamCount + 1 : store.khatamCount,
    });
    if (completedAll) {
      onNotify('MashaAllah! All 30 Juz completed — Khatam count incremented.');
    }
  };

  const handleResetJuzForNewKhatam = () => {
    onUpdateStore({
      ...store,
      completedJuz: [],
      khatamCount: store.completedJuz.length === RAMADAN_TOTAL_JUZ ? store.khatamCount : store.khatamCount + 1,
    });
    onNotify('New Khatam cycle begun. May Allah accept every verse.');
  };

  const handleAddDua = () => {
    const trimmed = newDuaText.trim();
    if (!trimmed) return;
    onUpdateStore({
      ...store,
      duas: [
        { id: `dua-${Date.now()}`, text: trimmed, answered: false, createdAt: Date.now() },
        ...store.duas,
      ],
    });
    setNewDuaText('');
    onNotify('Dua saved to your private journal.');
  };

  const handleTasbihTap = () => {
    const preset =
      TASBIH_PRESETS.find((p) => p.id === tasbihStore.activePresetId) ?? TASBIH_PRESETS[0];
    const target = tasbihStore.activePresetId === 'custom' ? Math.max(1, tasbihStore.customTarget) : preset.target;
    const todayKey = formatPrayerDayKey(new Date());
    const nextCountRaw = tasbihStore.count + 1;
    const reachedTarget = nextCountRaw >= target;
    setBeadRipple((n) => n + 1);

    if (tasbihStore.soundEnabled) {
      if (reachedTarget) playTasbihCycleChime();
      else playTasbihClick();
    }

    onUpdateTasbih({
      ...tasbihStore,
      count: reachedTarget ? 0 : nextCountRaw,
      cycles: reachedTarget ? tasbihStore.cycles + 1 : tasbihStore.cycles,
      dailyCounts: {
        ...tasbihStore.dailyCounts,
        [todayKey]: (tasbihStore.dailyCounts[todayKey] ?? 0) + 1,
      },
    });
  };

  const activeTasbihPreset =
    TASBIH_PRESETS.find((p) => p.id === tasbihStore.activePresetId) ?? TASBIH_PRESETS[0];
  const activeTasbihTarget =
    tasbihStore.activePresetId === 'custom'
      ? Math.max(1, tasbihStore.customTarget)
      : activeTasbihPreset.target;

  // Countdown ring SVG math
  const ringRadius = 64;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = isDuringRamadan
    ? suhoorIftarInfo.progress
    : Math.max(0.06, Math.min(0.95, 1 - countdownParts.days / 90));
  const ringDashOffset = ringCircumference * (1 - ringProgress);

  const dailyGoalPct = Math.min(
    100,
    Math.round((selectedLog.quranPages / Math.max(1, store.dailyQuranPageGoal)) * 100)
  );
  const deedsDoneCount = RAMADAN_DEEDS.filter((d) => selectedLog.deeds[d.id]).length;

  // Dotted matrix surface styling (calm emerald & gold dots)
  const dotMatrixBg = {
    backgroundImage:
      'radial-gradient(circle, rgba(16, 185, 129, 0.22) 1.15px, transparent 1.15px)',
    backgroundSize: '18px 18px',
  };

  const matrixRows: Array<{
    id: string;
    label: string;
    prayerKey?: PrayerKey;
    color: string;
  }> = [
    { id: 'fast', label: 'Fast', color: '#10B981' },
    { id: 'fajr', label: 'Fajr', prayerKey: 'fajr', color: '#818CF8' },
    { id: 'dhuhr', label: 'Dhuhr', prayerKey: 'dhuhr', color: '#F59E0B' },
    { id: 'asr', label: 'Asr', prayerKey: 'asr', color: '#FB923C' },
    { id: 'maghrib', label: 'Maghrib', prayerKey: 'maghrib', color: '#F43F5E' },
    { id: 'isha', label: 'Isha', prayerKey: 'isha', color: '#34D399' },
    { id: 'taraweeh', label: 'Taraweeh', color: '#38BDF8' },
    { id: 'quran', label: 'Quran', color: '#E5A235' },
    { id: 'sadaqah', label: 'Sadaqah', color: '#EC4899' },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* ─── Hero Spiritual Sanctuary with Animated Celestial Arc & Dot Matrix ─── */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-3xl border border-emerald-600/20 dark:border-emerald-400/20 bg-gradient-to-br from-[#F3FBF7] via-[#F7F9F4] to-[#FEF9EC] dark:from-[#061A18] dark:via-[#071620] dark:to-[#131122] shadow-[0_24px_60px_-30px_rgba(16,185,129,0.28)]"
      >
        {/* Subtle Dot Matrix Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-55 dark:opacity-45"
          style={dotMatrixBg}
        />

        {/* Calm Breathing Lantern Glows */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.12, 1], opacity: [0.22, 0.38, 0.22] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/30 dark:bg-emerald-500/25 blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1.06, 0.96, 1.06], opacity: [0.18, 0.32, 0.18] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-amber-300/35 dark:bg-amber-400/20 blur-3xl"
        />

        {/* Twinkling Celestial Dots (Dark-leaning calm stars) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {STAR_SPECS.map((s, idx) => (
            <motion.span
              key={idx}
              animate={{ opacity: [0.18, 0.8, 0.18], scale: [0.85, 1.2, 0.85] }}
              transition={{
                duration: s.dur,
                delay: s.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute rounded-full bg-emerald-500/50 dark:bg-amber-200/70"
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: s.size * 2,
                height: s.size * 2,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[1.35fr_auto] gap-8 items-center">
          {/* Left: Spiritual Identity, Daily Intention & Raudatul Links */}
          <div className="space-y-5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-emerald-800/80 dark:text-emerald-300/90">
              <span className="font-semibold tracking-wide">Ramadan 1448 AH</span>
              <span aria-hidden="true">·</span>
              <span>Starts {formatShortRamadanDate(startDate)}, 2027</span>
              <span aria-hidden="true">·</span>
              <span>Synced with {prayerConfig.cityLabel} Prayer Times</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: [-3, 3, -3] }}
                  transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/25"
                >
                  <MoonStar className="h-5 w-5" />
                </motion.div>
                <h1
                  className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-emerald-50"
                  style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
                >
                  Ramadan 2027 Sanctuary
                </h1>
              </div>
              <p className="text-sm sm:text-[15px] leading-relaxed text-slate-700 dark:text-emerald-100/75 max-w-[62ch]">
                A quiet rhythm for your fasts, prayers, Quran Khatam, charity, and nightly reflections.
                Every prayer marked done here or in Prayer Times updates both automatically.
              </p>
            </div>

            {/* External Raudatul Quran & Sadaqah Links (Opens in Browser Tab) */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={RAUDATUL_QURAN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-500 dark:hover:bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-white dark:text-[#04201A] shadow-[0_10px_24px_-10px_rgba(16,185,129,0.55)] transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-4 w-4" />
                <span>Read Quran · Raudatul Quran</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-80 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>

              <a
                href={RAUDATUL_SADAQAH_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-xl border border-amber-600/35 dark:border-amber-400/35 bg-amber-500/12 hover:bg-amber-500/20 px-5 py-2.5 text-sm font-semibold text-amber-900 dark:text-amber-200 transition-all hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <HeartHandshake className="h-4 w-4" />
                <span>Give Sadaqah</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>

              {onOpenPrayerBrief && (
                <button
                  type="button"
                  onClick={onOpenPrayerBrief}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/10 dark:border-white/15 bg-white/55 dark:bg-white/5 hover:bg-white/80 dark:hover:bg-white/10 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Prayer Times</span>
                </button>
              )}
            </div>

            {/* Moon-Sighting Offset Control */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600 dark:text-emerald-100/65">
              <span>Moon-sighting adjustment:</span>
              <div className="inline-flex items-center gap-1 rounded-lg border border-black/10 dark:border-white/10 bg-white/60 dark:bg-black/25 p-0.5">
                {[-2, -1, 0, 1, 2].map((off) => {
                  const active = store.startDateOffsetDays === off;
                  return (
                    <button
                      key={off}
                      type="button"
                      onClick={() =>
                        onUpdateStore({ ...store, startDateOffsetDays: off })
                      }
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#04201A]'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      {off > 0 ? `+${off}` : off}d
                    </button>
                  );
                })}
              </div>
              <span className="tabular-nums opacity-80">
                Today&apos;s Suhoor: {formatPrayerClock(todayPrayerTimes.fajr)} · Iftar:{' '}
                {formatPrayerClock(todayPrayerTimes.maghrib)}
              </span>
            </div>
          </div>

          {/* Right: Live Breathing Countdown Ring */}
          <div className="flex flex-col items-center justify-center lg:min-w-[240px]">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <svg className="h-44 w-44 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                <circle
                  cx="80"
                  cy="80"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="7"
                  className="text-emerald-900/10 dark:text-emerald-200/12"
                />
                <motion.circle
                  cx="80"
                  cy="80"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#ramadanRingGrad)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  animate={{ strokeDashoffset: ringDashOffset }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
                {/* Dotted Inner Orbit */}
                <circle
                  cx="80"
                  cy="80"
                  r={51}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="2 7"
                  className="text-amber-600/35 dark:text-amber-300/35"
                />
                <defs>
                  <linearGradient id="ramadanRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#E5A235" />
                  </linearGradient>
                </defs>
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                {isBeforeRamadan ? (
                  <>
                    <span className="text-[11px] font-medium text-emerald-800/75 dark:text-emerald-300/85">
                      Ramadan begins in
                    </span>
                    <span className="text-4xl font-bold tabular-nums text-slate-900 dark:text-emerald-50 leading-none mt-1">
                      {countdownParts.days}
                    </span>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-emerald-100/70 mt-1 tabular-nums">
                      days · {String(countdownParts.hours).padStart(2, '0')}:
                      {String(countdownParts.minutes).padStart(2, '0')}:
                      {String(countdownParts.seconds).padStart(2, '0')}
                    </span>
                  </>
                ) : isDuringRamadan ? (
                  <>
                    <span className="text-[11px] font-medium text-emerald-800/80 dark:text-emerald-300">
                      Day {todayRamadanIndex} · {suhoorIftarInfo.label}
                    </span>
                    <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-emerald-50 leading-tight mt-1">
                      {formatCountdown(suhoorIftarInfo.remainingMs)}
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-emerald-100/70 mt-0.5">
                      {suhoorIftarInfo.targetName}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      Ramadan 1448 AH
                    </span>
                    <span className="text-2xl font-bold text-slate-900 dark:text-emerald-50 mt-1 tabular-nums">
                      {stats.fastedCount}/30
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-emerald-100/70">
                      Fasts recorded
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-emerald-100/65 text-center tabular-nums">
              {stats.fastedCount} fasted · {stats.totalPrayersDone}/150 prayers
            </div>
          </div>
        </div>
      </motion.section>

      {/* ─── 5 Luminous KPI Bento Matrix Cards ─── */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {[
          {
            label: 'Fasts Completed',
            value: `${stats.fastedCount}`,
            denom: '/ 30',
            sub: `Best streak ${stats.currentFastStreak}d`,
            ratio: stats.fastedCount / 30,
            color: '#10B981',
            icon: Moon,
          },
          {
            label: 'Prayers Synced',
            value: `${stats.totalPrayersDone}`,
            denom: '/ 150',
            sub: `${stats.perfectPrayerDays} full days`,
            ratio: stats.totalPrayersDone / 150,
            color: '#818CF8',
            icon: Sun,
          },
          {
            label: 'Quran & Khatam',
            value: `${stats.totalQuranPages}`,
            denom: 'pages',
            sub: `${stats.completedJuzCount}/30 Juz · ${store.khatamCount} Khatam`,
            ratio: Math.min(1, stats.totalQuranPages / RAMADAN_TOTAL_PAGES),
            color: '#E5A235',
            icon: BookOpen,
          },
          {
            label: 'Taraweeh & Qiyam',
            value: `${stats.taraweehNights}`,
            denom: '/ 30',
            sub: `${stats.tahajjudNights} Tahajjud nights`,
            ratio: stats.taraweehNights / 30,
            color: '#38BDF8',
            icon: MoonStar,
          },
          {
            label: 'Sadaqah & Charity',
            value: `${stats.sadaqahDays}`,
            denom: 'days',
            sub:
              stats.sadaqahTotalAmount > 0
                ? `${store.currencySymbol}${stats.sadaqahTotalAmount.toLocaleString()} given`
                : 'Quiet daily giving',
            ratio: stats.sadaqahDays / 30,
            color: '#EC4899',
            icon: HeartHandshake,
          },
        ].map((card, i) => {
          const Icon = card.icon;
          const activeDots = Math.round(Math.max(0, Math.min(1, card.ratio)) * 10);
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl border border-black/8 dark:border-white/10 bg-white/75 dark:bg-[#0D1619]/75 backdrop-blur-md p-4 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 shrink-0" style={{ color: card.color }} />
              </div>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {card.value}
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    {card.denom}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {card.sub}
                </div>
              </div>
              {/* Mini 10-Dot Progress Matrix Strip */}
              <div className="flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: 10 }).map((_, dotIdx) => (
                  <span
                    key={dotIdx}
                    className="h-1.5 flex-1 rounded-full transition-all duration-300"
                    style={{
                      backgroundColor:
                        dotIdx < activeDots ? card.color : 'rgba(148, 163, 184, 0.22)',
                      boxShadow: dotIdx < activeDots ? `0 0 8px ${card.color}66` : 'none',
                    }}
                  />
                ))}
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* ─── Interactive 30-Day Ramadan Dotted Matrix Dashboard ─── */}
      <section className="relative overflow-hidden rounded-3xl border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#0A1316]/82 backdrop-blur-md p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2
              className="text-lg font-bold text-slate-900 dark:text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              30-Day Worship Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tap any day to open its routine · Tap any prayer dot to toggle and auto-sync with Prayer Times
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
            <span>Days 1–10 Rahmah</span>
            <span aria-hidden="true">·</span>
            <span>Days 11–20 Maghfirah</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-700 dark:text-amber-300 font-medium">
              Days 21–30 Najah (Odd nights starred)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2 -mx-2 px-2">
          <div className="min-w-[820px]">
            {/* Day Column Header Row */}
            <div className="grid grid-cols-[84px_repeat(30,minmax(22px,1fr))] gap-1 items-center mb-2">
              <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500 pr-2">
                Routine
              </div>
              {Array.from({ length: RAMADAN_TOTAL_DAYS }).map((_, i) => {
                const dayNum = i + 1;
                const isSelected = selectedDay === dayNum;
                const isToday = todayRamadanIndex === dayNum;
                const odd = isLaylatulQadrOddNight(dayNum);
                return (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => setSelectedDay(dayNum)}
                    title={`Day ${dayNum} · ${formatShortRamadanDate(getRamadanDateForDay(dayNum, store.startDateOffsetDays))}${odd ? ' · Odd night (Laylatul Qadr)' : ''}`}
                    className={`h-7 rounded-lg text-[11px] font-semibold tabular-nums transition-all cursor-pointer flex flex-col items-center justify-center relative ${
                      isSelected
                        ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#04201A] shadow-sm scale-105'
                        : isToday
                          ? 'bg-amber-500/20 text-amber-800 dark:text-amber-200 ring-1 ring-amber-500/40'
                          : odd
                            ? 'text-amber-700 dark:text-amber-300 hover:bg-amber-500/15'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <span>{dayNum}</span>
                    {odd && !isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-0.5 right-0.5 text-[7px] text-amber-500"
                      >
                        ✦
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Matrix Dotted Rows */}
            <div className="space-y-1.5">
              {matrixRows.map((row) => (
                <div
                  key={row.id}
                  className="grid grid-cols-[84px_repeat(30,minmax(22px,1fr))] gap-1 items-center"
                >
                  <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 pr-2 truncate">
                    {row.label}
                  </div>
                  {Array.from({ length: RAMADAN_TOTAL_DAYS }).map((_, i) => {
                    const dayNum = i + 1;
                    const dayKey = getRamadanDayKey(dayNum, store.startDateOffsetDays);
                    const dLog = store.days[dayKey];
                    const pEntry = prayerLog[dayKey];
                    const isSelectedCol = selectedDay === dayNum;

                    let active = false;
                    let dotColor = row.color;
                    let opacity = 1;
                    let titleText = `Day ${dayNum} · ${row.label}`;

                    if (row.id === 'fast') {
                      if (dLog?.fastStatus === 'fasted') {
                        active = true;
                        titleText += ' · Fasted';
                      } else if (dLog?.fastStatus === 'exempted') {
                        active = true;
                        dotColor = '#F59E0B';
                        opacity = 0.72;
                        titleText += ' · Exempted';
                      } else if (dLog?.fastStatus === 'missed') {
                        active = true;
                        dotColor = '#F43F5E';
                        opacity = 0.65;
                        titleText += ' · Missed';
                      }
                    } else if (row.prayerKey) {
                      active = Boolean(pEntry?.[row.prayerKey]);
                      titleText += active ? ' · Completed (synced)' : ' · Click to mark done';
                    } else if (row.id === 'taraweeh') {
                      active = (dLog?.taraweeh ?? 0) > 0;
                      opacity = dLog?.taraweeh === 20 ? 1 : 0.72;
                      titleText += active ? ` · ${dLog?.taraweeh} Rak'at` : ' · Not logged';
                    } else if (row.id === 'quran') {
                      const pages = dLog?.quranPages ?? 0;
                      active = pages > 0;
                      opacity = Math.max(0.45, Math.min(1, pages / Math.max(1, store.dailyQuranPageGoal)));
                      titleText += active ? ` · ${pages} pages` : ' · Not logged';
                    } else if (row.id === 'sadaqah') {
                      active = Boolean(dLog?.sadaqahDone || (dLog?.sadaqahAmount ?? 0) > 0);
                      titleText += active ? ' · Given' : ' · Not logged';
                    }

                    const handleDotClick = () => {
                      setSelectedDay(dayNum);
                      if (row.prayerKey) {
                        onTogglePrayerDone(dayKey, row.prayerKey);
                      } else if (row.id === 'fast') {
                        updateDayLog(dayKey, (d) => ({
                          ...d,
                          fastStatus: d.fastStatus === 'fasted' ? 'none' : 'fasted',
                        }));
                      } else if (row.id === 'taraweeh') {
                        updateDayLog(dayKey, (d) => ({
                          ...d,
                          taraweeh: d.taraweeh === 0 ? 8 : d.taraweeh === 8 ? 20 : 0,
                        }));
                      } else if (row.id === 'sadaqah') {
                        updateDayLog(dayKey, (d) => ({
                          ...d,
                          sadaqahDone: !d.sadaqahDone,
                        }));
                      }
                    };

                    return (
                      <button
                        key={dayNum}
                        type="button"
                        onClick={handleDotClick}
                        title={titleText}
                        aria-label={titleText}
                        className={`h-5 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                          isSelectedCol ? 'bg-emerald-500/10 dark:bg-emerald-400/12' : 'hover:bg-black/5 dark:hover:bg-white/5'
                        }`}
                      >
                        <motion.span
                          whileHover={{ scale: 1.35 }}
                          whileTap={{ scale: 0.85 }}
                          className="rounded-full transition-all duration-200"
                          style={{
                            width: active ? 10 : 6,
                            height: active ? 10 : 6,
                            backgroundColor: active
                              ? dotColor
                              : isSelectedCol
                                ? 'rgba(16, 185, 129, 0.35)'
                                : 'rgba(148, 163, 184, 0.25)',
                            opacity: active ? opacity : 1,
                            boxShadow: active ? `0 0 10px ${dotColor}80` : 'none',
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Selected Day Header & Ashra Wisdom Banner ─── */}
      <section className="rounded-3xl border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#0B1417]/82 backdrop-blur-md p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04] p-1">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                disabled={selectedDay <= 1}
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2.5 text-sm font-bold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                Day {selectedDay} of 30
              </span>
              <button
                type="button"
                aria-label="Next day"
                onClick={() => setSelectedDay((d) => Math.min(30, d + 1))}
                disabled={selectedDay >= 30}
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {selectedDate.toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Ashra {ashra.index}: {ashra.name} ({ashra.theme}) · {selectedPrayersDone}/5 prayers done
              </div>
            </div>
          </div>

          {/* Segmented Routine Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04] p-1">
            {(
              [
                { id: 'overview', label: 'Daily Routine' },
                { id: 'quran', label: 'Quran & Khatam' },
                { id: 'sadaqah', label: 'Sadaqah & Tasbih' },
                { id: 'dua', label: 'Adhkar & Duas' },
              ] as const
            ).map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-emerald-900 dark:text-[#04201A]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ramadan-routine-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-emerald-200/80 dark:bg-emerald-400"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Calm Reflection & Odd-Night Laylatul Qadr Highlight */}
        <div
          className={`rounded-2xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
            isOddNight
              ? 'border-amber-500/40 bg-gradient-to-r from-amber-500/12 via-emerald-500/6 to-indigo-500/12'
              : 'border-emerald-500/20 bg-emerald-500/[0.05] dark:bg-emerald-500/[0.06]'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              {isOddNight && <Sparkles className="h-3.5 w-3.5 text-amber-500" />}
              <span>
                {isOddNight
                  ? `Odd Night (${selectedDay}th) · Seek Laylatul Qadr`
                  : `${ashra.arabic} · ${ashra.theme}`}
              </span>
            </div>
            <p className="text-sm italic text-slate-700 dark:text-slate-200 max-w-[70ch]">
              &ldquo;{reflectionQuote}&rdquo;
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-base font-medium text-emerald-900 dark:text-amber-200" dir="rtl">
              {ashra.duaArabic}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs ml-auto mt-0.5">
              {ashra.duaTranslation}
            </div>
          </div>
        </div>

        {/* ─── Tab Content ─── */}
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="tab-overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6"
            >
              {/* Left: Fasting Status + 5 Obligatory Prayers (Auto-Synced) */}
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Fasting Log · Day {selectedDay}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Suhoor {formatPrayerClock(selectedPrayerTimes.fajr)} · Iftar{' '}
                      {formatPrayerClock(selectedPrayerTimes.maghrib)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'fasted', label: 'Fasted', activeCls: 'border-emerald-500 bg-emerald-500/18 text-emerald-800 dark:text-emerald-200' },
                        { id: 'exempted', label: 'Exempted', activeCls: 'border-amber-500 bg-amber-500/18 text-amber-800 dark:text-amber-200' },
                        { id: 'missed', label: 'Missed (Qada)', activeCls: 'border-rose-500 bg-rose-500/18 text-rose-800 dark:text-rose-200' },
                      ] as const
                    ).map((opt) => {
                      const active = selectedLog.fastStatus === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSetFastStatus(opt.id)}
                          className={`rounded-xl border px-3 py-3 text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            active
                              ? opt.activeCls
                              : 'border-black/10 dark:border-white/10 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5 Prayers Synced Live */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Five Daily Prayers
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      <RefreshCw className="h-3 w-3" />
                      Auto-synced with Prayer Times
                    </span>
                  </div>

                  <div className="space-y-2">
                    {PRAYER_ORDER.map((pk) => {
                      const meta = PRAYER_META[pk];
                      const done = Boolean(selectedPrayerEntry[pk]);
                      const clock = formatPrayerClock(selectedPrayerTimes[pk]);
                      return (
                        <motion.button
                          key={pk}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() => {
                            onTogglePrayerDone(selectedDayKey, pk);
                            if (!done) {
                              onNotify(`${meta.name} logged & synced with Prayer Times.`);
                            }
                          }}
                          className={`w-full rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                            done
                              ? 'border-emerald-500/45 bg-emerald-500/12 dark:bg-emerald-500/14'
                              : 'border-black/8 dark:border-white/10 hover:bg-black/[0.025] dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="flex items-center gap-3 text-left">
                            <span
                              className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all ${
                                done
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {done && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <div>
                              <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                                <span>{meta.name}</span>
                                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                                  {meta.bn}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {clock} · {meta.arabic}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              done
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {done ? 'Prayed' : 'Mark done'}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Sunnah / Night Prayers & Quick Quran + Sadaqah Progress */}
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Taraweeh & Night Prayers
                  </h3>
                  <div className="rounded-2xl border border-black/8 dark:border-white/10 p-4 space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          Taraweeh Rak&apos;at
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          {selectedLog.taraweeh > 0 ? `${selectedLog.taraweeh} prayed` : 'Not logged'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {([0, 8, 20] as TaraweehRakats[]).map((rakats) => {
                          const active = selectedLog.taraweeh === rakats;
                          return (
                            <button
                              key={rakats}
                              type="button"
                              onClick={() => updateDayLog(selectedDayKey, (d) => ({ ...d, taraweeh: rakats }))}
                              className={`py-2 rounded-xl border text-xs font-semibold tabular-nums cursor-pointer transition-colors ${
                                active
                                  ? 'border-sky-500 bg-sky-500/18 text-sky-800 dark:text-sky-200'
                                  : 'border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5'
                              }`}
                            >
                              {rakats === 0 ? 'None' : `${rakats} Rak'at`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { key: 'duha', label: 'Duha', icon: Sunrise },
                          { key: 'witr', label: 'Witr', icon: Moon },
                          { key: 'tahajjud', label: 'Tahajjud', icon: MoonStar },
                        ] as const
                      ).map((item) => {
                        const Icon = item.icon;
                        const active = selectedLog[item.key];
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() =>
                              updateDayLog(selectedDayKey, (d) => ({ ...d, [item.key]: !d[item.key] }))
                            }
                            className={`py-3 px-2 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                              active
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                                : 'border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Quick Quran Progress Card */}
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        Today&apos;s Quran Reading
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {selectedLog.quranPages} / {store.dailyQuranPageGoal} pages ({dailyGoalPct}%) ·{' '}
                        {selectedLog.quranMinutes} min
                      </div>
                    </div>
                    <a
                      href={RAUDATUL_QURAN_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Open Quran</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <motion.div
                      animate={{ width: `${dailyGoalPct}%` }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-500"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[2, 4, 10, 20].map((pages) => (
                      <button
                        key={pages}
                        type="button"
                        onClick={() =>
                          updateDayLog(selectedDayKey, (d) => ({
                            ...d,
                            quranPages: d.quranPages + pages,
                          }))
                        }
                        className="px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/12 bg-white/70 dark:bg-white/5 hover:bg-white dark:hover:bg-white/12 text-xs font-semibold tabular-nums cursor-pointer transition-colors"
                      >
                        +{pages} pages
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Sadaqah Card */}
                <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Daily Sadaqah Check-in
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      {selectedLog.sadaqahDone
                        ? 'Logged for today · May Allah multiply your reward.'
                        : 'Even a smile or quiet gift counts as charity.'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateDayLog(selectedDayKey, (d) => ({ ...d, sadaqahDone: !d.sadaqahDone }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                        selectedLog.sadaqahDone
                          ? 'border-emerald-500 bg-emerald-600 text-white'
                          : 'border-black/12 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      {selectedLog.sadaqahDone ? 'Given ✓' : 'Mark given'}
                    </button>
                    <a
                      href={RAUDATUL_SADAQAH_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-500/40 text-amber-800 dark:text-amber-200 text-xs font-semibold hover:bg-amber-500/15 transition-colors whitespace-nowrap"
                    >
                      <span>Donate</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'quran' && (
            <motion.div
              key="tab-quran"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6"
            >
              {/* Left: Daily Pages, Minutes, Bookmark & Raudatul Quran */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-black/8 dark:border-white/10 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        Quran Journal · Day {selectedDay}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {stats.totalQuranPages} total pages read across Ramadan
                      </p>
                    </div>
                    <a
                      href={RAUDATUL_QURAN_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-500 dark:hover:bg-emerald-400 px-3.5 py-2 text-xs font-semibold text-white dark:text-[#04201A] transition-colors whitespace-nowrap"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Read on Raudatul Quran</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Pages today
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={604}
                        value={selectedLog.quranPages}
                        onChange={(e) =>
                          updateDayLog(selectedDayKey, (d) => ({
                            ...d,
                            quranPages: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Minutes spent
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={600}
                        value={selectedLog.quranMinutes}
                        onChange={(e) =>
                          updateDayLog(selectedDayKey, (d) => ({
                            ...d,
                            quranMinutes: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[2, 4, 10, 20].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() =>
                          updateDayLog(selectedDayKey, (d) => ({ ...d, quranPages: d.quranPages + p }))
                        }
                        className="px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/12 text-xs font-semibold tabular-nums hover:bg-emerald-500/12 cursor-pointer transition-colors"
                      >
                        +{p} pages
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateDayLog(selectedDayKey, (d) => ({ ...d, quranMinutes: d.quranMinutes + 15 }))
                      }
                      className="px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/12 text-xs font-semibold tabular-nums hover:bg-amber-500/12 cursor-pointer transition-colors"
                    >
                      +15 min
                    </button>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Surah / Ayah bookmark
                    </span>
                    <input
                      type="text"
                      value={selectedLog.quranSurahNote}
                      onChange={(e) =>
                        updateDayLog(selectedDayKey, (d) => ({ ...d, quranSurahNote: e.target.value }))
                      }
                      placeholder="e.g., Surah Al-Baqarah · Ayah 186"
                      className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </label>

                  {/* Daily Goal & Khatam Counter */}
                  <div className="pt-2 border-t border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Daily page goal: <strong className="tabular-nums">{store.dailyQuranPageGoal}</strong>
                      </span>
                      <input
                        type="range"
                        min={4}
                        max={40}
                        step={2}
                        value={store.dailyQuranPageGoal}
                        onChange={(e) =>
                          onUpdateStore({ ...store, dailyQuranPageGoal: Number(e.target.value) })
                        }
                        className="w-40 accent-emerald-500"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Khatam completed
                      </span>
                      <div className="inline-flex items-center gap-2 rounded-xl border border-black/10 dark:border-white/12 p-1">
                        <button
                          type="button"
                          aria-label="Decrease Khatam count"
                          onClick={() =>
                            onUpdateStore({ ...store, khatamCount: Math.max(0, store.khatamCount - 1) })
                          }
                          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[24px] text-center text-sm font-bold tabular-nums">
                          {store.khatamCount}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase Khatam count"
                          onClick={() =>
                            onUpdateStore({ ...store, khatamCount: store.khatamCount + 1 })
                          }
                          className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: 30-Juz Interactive Matrix Grid */}
              <div className="rounded-2xl border border-black/8 dark:border-white/10 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      30-Juz Khatam Tracker
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {store.completedJuz.length} of 30 Juz completed · Click each dot as you finish
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetJuzForNewKhatam}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/10 dark:border-white/12 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>New Khatam</span>
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-2.5">
                  {Array.from({ length: RAMADAN_TOTAL_JUZ }).map((_, idx) => {
                    const juzNum = idx + 1;
                    const done = store.completedJuz.includes(juzNum);
                    return (
                      <motion.button
                        key={juzNum}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleToggleJuz(juzNum)}
                        className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                          done
                            ? 'border-emerald-500 bg-gradient-to-br from-emerald-500/25 to-amber-500/20 text-emerald-900 dark:text-emerald-100 shadow-[0_0_16px_-6px_rgba(16,185,129,0.6)]'
                            : 'border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 hover:border-emerald-500/40'
                        }`}
                      >
                        <span className="text-sm font-bold tabular-nums">{juzNum}</span>
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: done ? '#10B981' : 'rgba(148,163,184,0.3)',
                          }}
                        />
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'sadaqah' && (
            <motion.div
              key="tab-sadaqah"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6"
            >
              {/* Left: Sadaqah Log + Raudatul Sadaqah Link */}
              <div className="rounded-2xl border border-black/8 dark:border-white/10 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Sadaqah & Charity · Day {selectedDay}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {stats.sadaqahDays} days given · {store.currencySymbol}
                      {stats.sadaqahTotalAmount.toLocaleString()} total recorded
                    </p>
                  </div>
                  <a
                    href={RAUDATUL_SADAQAH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <HeartHandshake className="h-3.5 w-3.5" />
                    <span>Give via Raudatul Quran</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="grid grid-cols-[100px_1fr] gap-3">
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Currency
                    </span>
                    <select
                      value={store.currencySymbol}
                      onChange={(e) => onUpdateStore({ ...store, currencySymbol: e.target.value })}
                      className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#111A1E] px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      Amount given today
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={selectedLog.sadaqahAmount || ''}
                      placeholder="0"
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        updateDayLog(selectedDayKey, (d) => ({
                          ...d,
                          sadaqahAmount: val,
                          sadaqahDone: val > 0 ? true : d.sadaqahDone,
                        }));
                      }}
                      className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Charity note or intention
                  </span>
                  <input
                    type="text"
                    value={selectedLog.sadaqahNote}
                    onChange={(e) =>
                      updateDayLog(selectedDayKey, (d) => ({ ...d, sadaqahNote: e.target.value }))
                    }
                    placeholder="e.g., Iftar meal for neighbor, Quran distribution..."
                    className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </label>

                <button
                  type="button"
                  onClick={() =>
                    updateDayLog(selectedDayKey, (d) => ({ ...d, sadaqahDone: !d.sadaqahDone }))
                  }
                  className={`w-full rounded-xl border py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    selectedLog.sadaqahDone
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/20'
                  }`}
                >
                  {selectedLog.sadaqahDone ? 'Charity logged for Day ' + selectedDay : 'Mark today as Sadaqah given'}
                </button>
              </div>

              {/* Right: Live Synced Digital Tasbih */}
              <div className="rounded-2xl border border-black/8 dark:border-white/10 p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Synced Digital Tasbih
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      Today: {stats.todayTasbihCount} · Ramadan total: {stats.totalTasbihInRamadan}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={tasbihStore.soundEnabled ? 'Mute tasbih click' : 'Enable tasbih click'}
                      onClick={() =>
                        onUpdateTasbih({ ...tasbihStore, soundEnabled: !tasbihStore.soundEnabled })
                      }
                      className="p-2 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      {tasbihStore.soundEnabled ? (
                        <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <VolumeX className="h-3.5 w-3.5 opacity-60" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label="Reset current cycle"
                      onClick={() => onUpdateTasbih({ ...tasbihStore, count: 0 })}
                      className="p-2 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Dhikr Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {TASBIH_PRESETS.slice(0, 5).map((preset) => {
                    const active = tasbihStore.activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onUpdateTasbih({ ...tasbihStore, activePresetId: preset.id, count: 0 })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#04201A]'
                            : 'bg-black/[0.04] dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:bg-black/8 dark:hover:bg-white/12'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Bead Dial */}
                <div className="flex flex-col items-center py-2">
                  <motion.button
                    key={beadRipple}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={handleTasbihTap}
                    className="relative h-36 w-36 rounded-full border border-emerald-500/35 bg-gradient-to-br from-emerald-500/18 via-teal-500/12 to-amber-500/14 flex flex-col items-center justify-center cursor-pointer shadow-[0_12px_40px_-14px_rgba(16,185,129,0.55)]"
                  >
                    <span className="text-lg font-medium text-emerald-900 dark:text-amber-200">
                      {activeTasbihPreset.arabic}
                    </span>
                    <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {tasbihStore.count}
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-emerald-100/70 tabular-nums">
                      / {activeTasbihTarget} · {tasbihStore.cycles} cycles
                    </span>
                  </motion.button>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                    Tap circle to count · Synced with Daily Brief Tasbih
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'dua' && (
            <motion.div
              key="tab-dua"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6"
            >
              {/* Left: Daily Good Deeds & Adhkar Checklist */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Adhkar & Good Deeds
                  </h3>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {deedsDoneCount} / {RAMADAN_DEEDS.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {RAMADAN_DEEDS.map((deed) => {
                    const checked = Boolean(selectedLog.deeds[deed.id]);
                    return (
                      <button
                        key={deed.id}
                        type="button"
                        onClick={() =>
                          updateDayLog(selectedDayKey, (d) => ({
                            ...d,
                            deeds: { ...d.deeds, [deed.id]: !d.deeds[deed.id] },
                          }))
                        }
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                          checked
                            ? 'border-emerald-500/45 bg-emerald-500/12'
                            : 'border-black/8 dark:border-white/10 hover:bg-black/[0.025] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            checked
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            {deed.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {deed.detail}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Private Dua List & Nightly Reflection */}
              <div className="space-y-4">
                <div className="space-y-2.5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Personal Dua List
                  </h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAddDua();
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={newDuaText}
                      onChange={(e) => setNewDuaText(e.target.value)}
                      placeholder="Write a sincere Dua for this Ramadan..."
                      className="flex-1 rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                    >
                      Add Dua
                    </button>
                  </form>

                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {store.duas.map((dua) => (
                      <div
                        key={dua.id}
                        className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${
                          dua.answered
                            ? 'border-amber-500/35 bg-amber-500/10'
                            : 'border-black/8 dark:border-white/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStore({
                              ...store,
                              duas: store.duas.map((item) =>
                                item.id === dua.id ? { ...item, answered: !item.answered } : item
                              ),
                            })
                          }
                          className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                        >
                          <Heart
                            className={`h-4 w-4 shrink-0 ${
                              dua.answered
                                ? 'fill-amber-500 text-amber-500'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          />
                          <span
                            className={`text-xs leading-relaxed ${
                              dua.answered
                                ? 'text-amber-900 dark:text-amber-100'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {dua.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label="Remove Dua"
                          onClick={() =>
                            onUpdateStore({
                              ...store,
                              duas: store.duas.filter((item) => item.id !== dua.id),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Nightly Reflection · Day {selectedDay}
                  </span>
                  <textarea
                    rows={3}
                    value={selectedLog.reflection}
                    onChange={(e) =>
                      updateDayLog(selectedDayKey, (d) => ({ ...d, reflection: e.target.value }))
                    }
                    placeholder="What brought your heart peace today? One gratitude before sleep..."
                    className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none"
                  />
                </label>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
