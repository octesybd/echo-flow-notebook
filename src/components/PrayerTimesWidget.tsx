import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  BellOff,
  Check,
  Compass,
  Flame,
  MapPin,
  Moon,
  Settings2,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CALC_METHOD_LABELS,
  PRAYER_CITY_PRESETS,
  PRAYER_META,
  PRAYER_ORDER,
  calculateDailyPrayerTimes,
  computePrayerStreak,
  countPrayersDone,
  formatCountdown,
  formatPrayerClock,
  formatPrayerDayKey,
  getNextPrayerInfo,
  type AsrSchool,
  type PrayerCalcMethod,
  type PrayerConfig,
  type PrayerKey,
  type PrayerLog,
} from '../lib/prayerTimes';
import { NOTIFICATION_TONES, soundscapeEngine } from '../lib/soundscapes';
import type { NotificationToneId } from '../types';

interface PrayerTimesWidgetProps {
  config: PrayerConfig;
  log: PrayerLog;
  onUpdateConfig: (next: PrayerConfig) => void;
  onTogglePrayerDone: (dayKey: string, prayer: PrayerKey) => void;
  onTestAlert: (prayer: PrayerKey) => void;
  onNotify: (msg: string) => void;
}

const LEAD_OPTIONS = [0, 5, 10, 15];

// Deterministic twinkling star coordinates for night sky chamber
const SKY_STARS = [
  { x: 24, y: 26, r: 1.1, d: 0.0 },
  { x: 62, y: 16, r: 0.9, d: 0.7 },
  { x: 108, y: 12, r: 1.2, d: 1.4 },
  { x: 178, y: 14, r: 1.0, d: 0.4 },
  { x: 218, y: 24, r: 1.3, d: 1.9 },
  { x: 248, y: 46, r: 0.9, d: 1.1 },
  { x: 40, y: 54, r: 0.85, d: 2.1 },
  { x: 140, y: 26, r: 0.8, d: 0.9 },
];

export function PrayerTimesWidget({
  config,
  log,
  onUpdateConfig,
  onTogglePrayerDone,
  onTestAlert,
  onNotify,
}: PrayerTimesWidgetProps) {
  const [now, setNow] = useState(() => new Date());
  const [showSettings, setShowSettings] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dayKey = formatPrayerDayKey(now);
  const times = useMemo(() => calculateDailyPrayerTimes(now, config), [now.toDateString(), config]);
  const info = useMemo(() => getNextPrayerInfo(now, config), [now, config]);
  const doneCount = useMemo(() => countPrayersDone(log, dayKey), [log, dayKey]);
  const streak = useMemo(() => computePrayerStreak(log, now), [log, dayKey]);
  const todayEntry = log[dayKey] ?? {};

  const currentMeta = PRAYER_META[info.currentKey];
  const nextMeta = PRAYER_META[info.nextKey];
  const isDaytime = info.currentKey === 'dhuhr' || info.currentKey === 'asr';
  const isNight = !isDaytime;

  // Unclipped celestial horizon arc inside a padded 272 x 108 viewBox
  const cx = 136;
  const cy = 92;
  const radius = 74;
  const clampedProgress = Math.max(0.03, Math.min(0.97, info.progress));
  const theta = Math.PI * (1 - clampedProgress);
  const orbX = cx + radius * Math.cos(theta);
  const orbY = cy - radius * Math.sin(theta);

  const arcLen = Math.PI * radius;
  const activeDash = arcLen * clampedProgress;

  const handleSelectCity = (cityId: string) => {
    const preset = PRAYER_CITY_PRESETS.find((c) => c.id === cityId);
    if (!preset) return;
    onUpdateConfig({
      ...config,
      cityId: preset.id,
      cityLabel: preset.label,
      lat: preset.lat,
      lng: preset.lng,
      method: preset.defaultMethod,
      school: preset.defaultSchool,
    });
    onNotify(`Prayer times updated for ${preset.label}.`);
  };

  const handleUseLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify('Location lookup is unavailable in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        onUpdateConfig({
          ...config,
          cityId: 'gps',
          cityLabel: `GPS (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`,
          lat,
          lng,
        });
        onNotify('Prayer times calibrated to your local coordinates (offline).');
      },
      () => {
        setLocating(false);
        onNotify('Could not read GPS location. Select a city preset instead.');
      },
      { timeout: 7000 }
    );
  };

  const handleToggleNotifications = () => {
    const nextVal = !config.notificationsEnabled;
    if (nextVal && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      void Notification.requestPermission().then((perm) => {
        if (perm === 'granted') onNotify('Prayer notifications enabled.');
      });
    }
    onUpdateConfig({ ...config, notificationsEnabled: nextVal });
  };

  const handleOffsetChange = (key: PrayerKey, delta: number) => {
    const nextOffset = Math.max(-30, Math.min(30, (config.offsets[key] ?? 0) + delta));
    onUpdateConfig({
      ...config,
      offsets: { ...config.offsets, [key]: nextOffset },
    });
  };

  return (
    <div className="relative h-full rounded-2xl overflow-hidden flex flex-col">
      {/* Unified luxury celestial ambient glow */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${currentMeta.gradient} opacity-65 dark:opacity-85 transition-all duration-1000`}
      />

      <div className="relative z-10 flex flex-col h-full p-5 gap-4">
        {/* Main 2-Column Aligned Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch flex-1">
          {/* LEFT: Luminous Celestial Observatory Stage */}
          <div className="md:col-span-5 relative rounded-2xl border border-black/8 dark:border-white/[0.08] bg-white/60 dark:bg-[#0B0F17]/80 backdrop-blur-md p-4 flex flex-col justify-between overflow-hidden min-h-[256px]">
            {/* Ambient floating radial wash behind orb */}
            <motion.div
              animate={{
                scale: [1, 1.12, 1],
                opacity: [0.35, 0.55, 0.35],
              }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 h-40 w-40 rounded-full blur-3xl"
              style={{ backgroundColor: nextMeta.accent }}
            />

            {/* Top eyebrow pill */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold opacity-75">
                <MapPin className="h-3 w-3 shrink-0" style={{ color: nextMeta.accent }} />
                <span className="truncate">{config.cityLabel}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/[0.07] text-[9.5px] font-semibold uppercase tracking-wider opacity-70">
                {config.school === 'shafi' ? "Shafi'i" : 'Hanafi'}
              </span>
            </div>

            {/* Unclipped Animated Celestial Horizon Arc */}
            <div className="relative z-10 flex items-center justify-center my-1">
              <svg
                viewBox="0 0 272 108"
                className="w-full max-w-[260px] h-auto select-none"
                aria-label="Prayer celestial arc"
              >
                <defs>
                  <radialGradient id="efObsOrbHalo" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={nextMeta.accent} stopOpacity="0.85" />
                    <stop offset="45%" stopColor={nextMeta.accent} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={nextMeta.accent} stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="efObsArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={currentMeta.accent} stopOpacity="0.35" />
                    <stop offset="100%" stopColor={nextMeta.accent} stopOpacity="1" />
                  </linearGradient>
                  <linearGradient id="efObsDomeFill" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={nextMeta.accent} stopOpacity="0.14" />
                    <stop offset="100%" stopColor={nextMeta.accent} stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Subtle twinkling stars during night waqts */}
                {isNight &&
                  SKY_STARS.map((st, idx) => (
                    <motion.circle
                      key={idx}
                      cx={st.x}
                      cy={st.y}
                      r={st.r}
                      fill="currentColor"
                      className="text-slate-400 dark:text-white"
                      animate={{ opacity: [0.15, 0.72, 0.15], scale: [0.85, 1.15, 0.85] }}
                      transition={{
                        duration: 2.8 + (idx % 3) * 0.8,
                        delay: st.d,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                  ))}

                {/* Soft filled sky dome */}
                <path
                  d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy} Z`}
                  fill="url(#efObsDomeFill)"
                />

                {/* Dashed horizon baseline */}
                <line
                  x1={cx - radius - 22}
                  y1={cy}
                  x2={cx + radius + 22}
                  y2={cy}
                  stroke="currentColor"
                  strokeOpacity="0.16"
                  strokeDasharray="3 4"
                />

                {/* Faint sky track */}
                <path
                  d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.13"
                  strokeWidth="2.5"
                  strokeDasharray="4 5"
                  strokeLinecap="round"
                />

                {/* Active luminous arc */}
                <motion.path
                  d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
                  fill="none"
                  stroke="url(#efObsArcGrad)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={`${arcLen} ${arcLen}`}
                  initial={false}
                  animate={{ strokeDashoffset: arcLen - activeDash }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />

                {/* Anchor dots */}
                <circle cx={cx - radius} cy={cy} r="3" fill={currentMeta.accent} opacity="0.55" />
                <circle cx={cx + radius} cy={cy} r="3" fill={nextMeta.accent} opacity="0.95" />

                {/* Previous / Next tiny labels directly under horizon */}
                <text
                  x={cx - radius}
                  y={cy + 13}
                  textAnchor="middle"
                  className="fill-current opacity-50 text-[8.5px] font-semibold"
                >
                  {currentMeta.name}
                </text>
                <text
                  x={cx + radius}
                  y={cy + 13}
                  textAnchor="middle"
                  className="fill-current opacity-85 text-[8.5px] font-bold"
                >
                  {nextMeta.name}
                </text>

                {/* Animated celestial orb with breathing corona */}
                <motion.g
                  initial={false}
                  animate={{ x: orbX, y: orbY }}
                  transition={{ type: 'spring', stiffness: 65, damping: 16 }}
                >
                  <motion.circle
                    cx="0"
                    cy="0"
                    r="21"
                    fill="url(#efObsOrbHalo)"
                    animate={{ scale: [0.9, 1.2, 0.9], opacity: [0.65, 1, 0.65] }}
                    transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  <circle cx="0" cy="0" r="8.5" fill={nextMeta.accent} />
                  <circle cx="0" cy="0" r="8.5" fill="none" stroke="white" strokeOpacity="0.8" strokeWidth="1.4" />
                  <circle cx="-2.2" cy="-2.2" r="2.2" fill="white" fillOpacity="0.5" />
                </motion.g>
              </svg>
            </div>

            {/* Clean Separated Countdown Hero Block */}
            <div className="relative z-10 text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] opacity-65">
                {isDaytime ? (
                  <Sun className="h-3 w-3" style={{ color: nextMeta.accent }} />
                ) : (
                  <Moon className="h-3 w-3" style={{ color: nextMeta.accent }} />
                )}
                <span>Next · {nextMeta.name}</span>
                <span className="opacity-70">{nextMeta.bn}</span>
              </div>

              <div
                className="text-3xl font-bold tracking-tight tabular-nums leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {formatCountdown(info.remainingMs)}
              </div>

              <div className="text-[11px] opacity-60 tabular-nums">
                {formatPrayerClock(info.nextTime)} · {Math.round(clampedProgress * 100)}% of interval
              </div>

              {/* Sleek linear interval progress hairline */}
              <div className="pt-1.5 px-2">
                <div className="h-1 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${Math.round(clampedProgress * 100)}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${currentMeta.accent}, ${nextMeta.accent})`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Crisp Aligned 5-Waqt Schedule */}
          <div className="md:col-span-7 flex flex-col justify-between gap-3">
            {/* Header + Segmented 5/5 Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3
                    className="text-base font-bold tracking-tight leading-none"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Prayer Times
                  </h3>
                  <span className="text-xs opacity-50 font-medium leading-none">{currentMeta.arabic}</span>
                </div>

                {/* 5-Segment Daily Prayer Completion Bar */}
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center gap-1 w-28">
                    {PRAYER_ORDER.map((k) => {
                      const d = Boolean(todayEntry[k]);
                      return (
                        <motion.span
                          key={k}
                          initial={false}
                          animate={{
                            backgroundColor: d ? '#10B981' : 'rgba(148,163,184,0.22)',
                            scaleY: d ? 1 : 0.85,
                          }}
                          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                          className="h-1.5 flex-1 rounded-full"
                        />
                      );
                    })}
                  </div>
                  <span className="text-[10.5px] font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {doneCount}/5
                  </span>
                  {streak > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-amber-500 tabular-nums">
                      <Flame className="h-3 w-3" />
                      {streak}d
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleNotifications}
                  title={config.notificationsEnabled ? 'Prayer alerts on' : 'Prayer alerts muted'}
                  className={`h-8 w-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                    config.notificationsEnabled
                      ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                      : 'border-black/10 dark:border-white/12 opacity-60 hover:opacity-100'
                  }`}
                >
                  {config.notificationsEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings((v) => !v)}
                  title="Prayer settings"
                  className={`h-8 w-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                    showSettings
                      ? 'border-(--echo-accent) bg-(--echo-accent)/15 text-(--echo-accent)'
                      : 'border-black/10 dark:border-white/12 opacity-75 hover:opacity-100'
                  }`}
                >
                  {showSettings ? <X className="h-3.5 w-3.5" /> : <Settings2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* 5 Impeccably Aligned Prayer Rows */}
            <div className="space-y-1.5">
              {PRAYER_ORDER.map((key) => {
                const meta = PRAYER_META[key];
                const isDone = Boolean(todayEntry[key]);
                const isNext = info.nextKey === key;
                const alertOn = Boolean(config.enabledPrayers[key]);
                return (
                  <div key={key} className="space-y-1.5">
                    <motion.div
                      whileHover={{ x: 2 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                      className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl border overflow-hidden transition-colors ${
                        isNext
                          ? 'border-white/20 dark:border-white/18 bg-white/80 dark:bg-white/[0.08] shadow-sm'
                          : isDone
                          ? 'border-emerald-500/20 bg-emerald-500/[0.06]'
                          : 'border-black/[0.06] dark:border-white/[0.07] bg-white/40 dark:bg-white/[0.02]'
                      }`}
                    >
                      {/* Glowing left accent rail for active next prayer */}
                      {isNext && (
                        <motion.span
                          layoutId="ef-next-prayer-rail"
                          className="absolute left-0 inset-y-1.5 w-[3px] rounded-full"
                          style={{ backgroundColor: meta.accent }}
                        />
                      )}

                      {/* Check circle (NO ugly strikethrough) */}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.82 }}
                        onClick={() => onTogglePrayerDone(dayKey, key)}
                        aria-label={`Mark ${meta.name} done`}
                        className={`h-5 w-5 rounded-full flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
                          isDone
                            ? 'border-emerald-500 bg-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.35)]'
                            : 'border-black/20 dark:border-white/25 hover:border-emerald-400'
                        }`}
                      >
                        <AnimatePresence>
                          {isDone && (
                            <motion.span
                              initial={{ scale: 0, rotate: -25 }}
                              animate={{ scale: 1, rotate: 0 }}
                              exit={{ scale: 0 }}
                              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                            >
                              <Check className="h-3 w-3 stroke-[3]" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>

                      {/* Name + Bangla aligned left */}
                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        <span className={`text-[13px] font-semibold leading-none ${isDone ? 'opacity-80' : ''}`}>
                          {meta.name}
                        </span>
                        <span className="text-[11px] opacity-50 leading-none">{meta.bn}</span>
                        {isNext && (
                          <motion.span
                            animate={{ scale: [1, 1.35, 1], opacity: [0.65, 1, 0.65] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.accent }}
                          />
                        )}
                      </div>

                      {/* Arabic aligned fixed column */}
                      <span className="hidden sm:inline-block w-14 text-right text-[11.5px] opacity-45 font-medium shrink-0">
                        {meta.arabic}
                      </span>

                      {/* Time aligned fixed tabular column */}
                      <span
                        className="w-[70px] text-right text-[12.5px] font-bold tabular-nums shrink-0"
                        style={isNext ? { color: meta.accent } : undefined}
                      >
                        {formatPrayerClock(times[key])}
                      </span>

                      {/* Per-prayer alert bell */}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateConfig({
                            ...config,
                            enabledPrayers: { ...config.enabledPrayers, [key]: !alertOn },
                          })
                        }
                        title={alertOn ? `Mute ${meta.name} alert` : `Enable ${meta.name} alert`}
                        className={`h-6 w-6 rounded-md flex items-center justify-center cursor-pointer transition-opacity shrink-0 ${
                          alertOn ? 'opacity-80 hover:opacity-100' : 'opacity-25 hover:opacity-65'
                        }`}
                      >
                        {alertOn ? (
                          <Bell className="h-3.5 w-3.5" style={isNext ? { color: meta.accent } : undefined} />
                        ) : (
                          <BellOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </motion.div>

                    {/* Whisper-quiet Sunrise divider strip */}
                    {key === 'fajr' && (
                      <div className="flex items-center gap-2 px-3 py-0.5 text-[10.5px] opacity-55">
                        <Sunrise className="h-3 w-3 text-amber-400 shrink-0" />
                        <span>Sunrise</span>
                        <span className="flex-1 h-px bg-black/8 dark:bg-white/[0.08]" />
                        <span className="tabular-nums font-medium">{formatPrayerClock(times.sunrise)}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Expandable Settings Panel */}
        <AnimatePresence initial={false}>
          {showSettings && (
            <motion.div
              key="prayer-settings"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="rounded-xl border border-black/10 dark:border-white/12 bg-white/85 dark:bg-[#0D1118]/92 p-3.5 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[10.5px] font-semibold opacity-70">City Preset</span>
                    <select
                      value={PRAYER_CITY_PRESETS.some((c) => c.id === config.cityId) ? config.cityId : ''}
                      onChange={(e) => handleSelectCity(e.target.value)}
                      className="w-full h-8 px-2 rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#141923] text-xs outline-none"
                    >
                      {!PRAYER_CITY_PRESETS.some((c) => c.id === config.cityId) && (
                        <option value="">{config.cityLabel}</option>
                      )}
                      {PRAYER_CITY_PRESETS.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.label} ({city.country})
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="space-y-1">
                    <span className="text-[10.5px] font-semibold opacity-70">Local Coordinates</span>
                    <button
                      type="button"
                      onClick={handleUseLocation}
                      disabled={locating}
                      className="w-full h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 font-medium cursor-pointer disabled:opacity-50"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#E5A235]" />
                      {locating ? 'Locating…' : 'Use My Location'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[10.5px] font-semibold opacity-70">Calculation Method</span>
                    <select
                      value={config.method}
                      onChange={(e) =>
                        onUpdateConfig({ ...config, method: e.target.value as PrayerCalcMethod })
                      }
                      className="w-full h-8 px-2 rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#141923] text-xs outline-none"
                    >
                      {(Object.keys(CALC_METHOD_LABELS) as PrayerCalcMethod[]).map((m) => (
                        <option key={m} value={m}>
                          {CALC_METHOD_LABELS[m]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="space-y-1">
                    <span className="text-[10.5px] font-semibold opacity-70">Asr Juristic School</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['hanafi', 'shafi'] as AsrSchool[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => onUpdateConfig({ ...config, school: s })}
                          className={`h-8 rounded-lg border text-[11px] font-semibold capitalize cursor-pointer transition-colors ${
                            config.school === s
                              ? 'border-(--echo-accent) bg-(--echo-accent)/15 text-(--echo-accent)'
                              : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
                          }`}
                        >
                          {s === 'shafi' ? "Shafi'i" : 'Hanafi'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/8 dark:border-white/8">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10.5px] font-semibold opacity-70 mr-1">Pre-alert:</span>
                    {LEAD_OPTIONS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => onUpdateConfig({ ...config, leadMinutes: mins })}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                          config.leadMinutes === mins
                            ? 'bg-(--echo-accent) text-(--echo-accent-fg)'
                            : 'bg-black/5 dark:bg-white/8 opacity-75 hover:opacity-100'
                        }`}
                      >
                        {mins === 0 ? 'Exact' : `${mins}m`}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, soundEnabled: !config.soundEnabled })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-black/12 dark:border-white/12 text-[10.5px] font-semibold cursor-pointer hover:bg-black/5 dark:hover:bg-white/8"
                    >
                      {config.soundEnabled ? (
                        <Volume2 className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <VolumeX className="h-3 w-3 opacity-60" />
                      )}
                      {config.soundEnabled ? 'Chime On' : 'Muted'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onTestAlert(info.nextKey)}
                      className="px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 text-[10.5px] font-semibold cursor-pointer hover:bg-emerald-500/25"
                    >
                      Test Alert
                    </button>
                  </div>
                </div>

                {/* Prayer Chime Tone Picker */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/8 dark:border-white/8">
                  <span className="text-[10.5px] font-semibold opacity-70">Alert chime:</span>
                  <select
                    value={config.alertTone ?? 'fajr-breeze'}
                    onChange={(e) => {
                      const nextTone = e.target.value as NotificationToneId;
                      onUpdateConfig({ ...config, alertTone: nextTone });
                      soundscapeEngine.playNotificationTone(nextTone);
                    }}
                    className="flex-1 min-w-[150px] h-7.5 px-2 rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#141923] text-[11px] outline-none"
                  >
                    {NOTIFICATION_TONES.filter((t) => t.id !== 'custom').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Fine-tune minute offsets */}
                <div className="space-y-1.5 pt-2 border-t border-black/8 dark:border-white/8">
                  <div className="text-[10.5px] font-semibold opacity-70">Fine-tune offsets (minutes)</div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {PRAYER_ORDER.map((k) => (
                      <div key={k} className="flex flex-col items-center gap-1 rounded-lg bg-black/[0.03] dark:bg-white/[0.04] p-1.5">
                        <span className="text-[9.5px] font-semibold opacity-75">{PRAYER_META[k].name}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOffsetChange(k, -1)}
                            className="h-4.5 w-4.5 rounded bg-black/8 dark:bg-white/10 text-[10px] cursor-pointer"
                          >
                            −
                          </button>
                          <span className="text-[10px] font-bold tabular-nums w-5 text-center">
                            {config.offsets[k] > 0 ? `+${config.offsets[k]}` : config.offsets[k]}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOffsetChange(k, 1)}
                            className="h-4.5 w-4.5 rounded bg-black/8 dark:bg-white/10 text-[10px] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
