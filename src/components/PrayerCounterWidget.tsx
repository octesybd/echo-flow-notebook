import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Repeat, RotateCcw, Sparkles, Undo2, Volume2, VolumeX } from 'lucide-react';
import {
  TASBIH_PRESETS,
  formatPrayerDayKey,
  playTasbihClick,
  playTasbihCycleChime,
  type TasbihStore,
} from '../lib/prayerTimes';

interface PrayerCounterWidgetProps {
  store: TasbihStore;
  onUpdate: (next: TasbihStore) => void;
}

interface RippleItem {
  id: number;
}

const TASBIH_SEQUENCE = ['subhanallah', 'alhamdulillah', 'allahuakbar'];

// 12 radial burst sparks for cycle completion celebration
const BURST_ANGLES = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

export function PrayerCounterWidget({ store, onUpdate }: PrayerCounterWidgetProps) {
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const [celebrating, setCelebrating] = useState(false);

  const todayKey = formatPrayerDayKey(new Date());
  const todayTotal = store.dailyCounts[todayKey] ?? 0;

  const activePreset =
    TASBIH_PRESETS.find((p) => p.id === store.activePresetId) ?? TASBIH_PRESETS[0];
  const target = activePreset.id === 'custom' ? Math.max(1, store.customTarget || 33) : activePreset.target;

  const visualBeadCount = Math.min(target, 36);
  const progress = Math.min(1, store.count / target);
  const litBeads = Math.round(progress * visualBeadCount);

  const last7Days = useMemo(() => {
    const out: Array<{ key: string; label: string; count: number; isToday: boolean }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = formatPrayerDayKey(d);
      out.push({
        key: k,
        label: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        count: store.dailyCounts[k] ?? 0,
        isToday: i === 0,
      });
    }
    return out;
  }, [store.dailyCounts, todayKey]);

  const maxDayCount = Math.max(33, ...last7Days.map((d) => d.count));

  const spawnRipple = () => {
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-3), { id }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 720);
  };

  const handleTap = () => {
    spawnRipple();
    const nextCount = store.count + 1;
    const nextDailyTotal = todayTotal + 1;
    const updatedDailyCounts = { ...store.dailyCounts, [todayKey]: nextDailyTotal };

    if (nextCount >= target) {
      if (store.soundEnabled) playTasbihCycleChime();
      setCelebrating(true);
      window.setTimeout(() => setCelebrating(false), 1150);

      let nextPresetId = store.activePresetId;
      if (store.autoAdvance) {
        const seqIdx = TASBIH_SEQUENCE.indexOf(store.activePresetId);
        if (seqIdx >= 0) {
          nextPresetId = TASBIH_SEQUENCE[(seqIdx + 1) % TASBIH_SEQUENCE.length];
        }
      }

      onUpdate({
        ...store,
        activePresetId: nextPresetId,
        count: 0,
        cycles: store.cycles + 1,
        dailyCounts: updatedDailyCounts,
      });
    } else {
      if (store.soundEnabled) playTasbihClick();
      onUpdate({
        ...store,
        count: nextCount,
        dailyCounts: updatedDailyCounts,
      });
    }
  };

  const handleUndo = () => {
    if (store.count <= 0 && todayTotal <= 0) return;
    const nextCount = Math.max(0, store.count - 1);
    const nextDaily = Math.max(0, todayTotal - (store.count > 0 ? 1 : 0));
    onUpdate({
      ...store,
      count: nextCount,
      dailyCounts: { ...store.dailyCounts, [todayKey]: nextDaily },
    });
  };

  const handleReset = () => {
    onUpdate({ ...store, count: 0 });
  };

  const handleSelectPreset = (id: string) => {
    onUpdate({ ...store, activePresetId: id, count: 0 });
  };

  // Sculptural dial geometry
  const size = 224;
  const cx = size / 2;
  const cy = size / 2;
  const outerTickR = 104;
  const beadR = 88;
  const circumference = 2 * Math.PI * beadR;
  const dashOffset = circumference * (1 - progress);

  const beadPositions = useMemo(
    () =>
      Array.from({ length: visualBeadCount }, (_, i) => {
        const angle = (i / visualBeadCount) * Math.PI * 2 - Math.PI / 2;
        return {
          x: cx + beadR * Math.cos(angle),
          y: cy + beadR * Math.sin(angle),
          x1: cx + (outerTickR - 4) * Math.cos(angle),
          y1: cy + (outerTickR - 4) * Math.sin(angle),
          x2: cx + outerTickR * Math.cos(angle),
          y2: cy + outerTickR * Math.sin(angle),
          index: i,
        };
      }),
    [visualBeadCount]
  );

  return (
    <div className="relative h-full flex flex-col justify-between overflow-hidden rounded-2xl p-5 gap-4">
      {/* Meditative ambient sanctuary aura */}
      <motion.div
        animate={{ scale: [0.95, 1.08, 0.95], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl"
      />
      <div className="pointer-events-none absolute -bottom-16 -right-12 h-36 w-36 rounded-full bg-amber-500/10 blur-3xl" />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h3
            className="text-base font-bold tracking-tight leading-none"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Tasbih
          </h3>
          <span className="text-xs opacity-45 font-medium leading-none">تَسْبِيح</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/14 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-[10.5px] font-bold tabular-nums">
            {todayTotal} today
          </span>
          <button
            type="button"
            onClick={() => onUpdate({ ...store, autoAdvance: !store.autoAdvance })}
            title={store.autoAdvance ? 'Auto-advance 33→33→34 on' : 'Auto-advance off'}
            className={`h-7.5 w-7.5 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              store.autoAdvance
                ? 'border-amber-500/35 bg-amber-500/12 text-amber-500'
                : 'border-black/10 dark:border-white/12 opacity-50 hover:opacity-100'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ ...store, soundEnabled: !store.soundEnabled })}
            title={store.soundEnabled ? 'Bead click sound on' : 'Sound off'}
            className={`h-7.5 w-7.5 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              store.soundEnabled
                ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-500'
                : 'border-black/10 dark:border-white/12 opacity-50 hover:opacity-100'
            }`}
          >
            {store.soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Neat Aligned 3x2 Preset Grid (zero messy wrapping) */}
      <div className="relative z-10 space-y-2">
        <div className="grid grid-cols-3 gap-1.5">
          {TASBIH_PRESETS.map((p) => {
            const active = p.id === store.activePresetId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`px-2 py-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                  active
                    ? 'border-emerald-500/55 bg-emerald-500/16 text-emerald-700 dark:text-emerald-200 shadow-xs'
                    : 'border-black/[0.07] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] opacity-70 hover:opacity-100'
                }`}
              >
                <span className="block text-[10px] font-semibold leading-tight truncate">
                  {p.id === 'tahlil' ? 'Tahlil' : p.id === 'custom' ? 'Custom' : p.label}
                </span>
                <span className="block text-[9.5px] opacity-55 tabular-nums mt-0.5">
                  {p.id === 'custom' ? `${store.customTarget}` : p.target}
                </span>
              </button>
            );
          })}
        </div>

        {activePreset.id === 'custom' && (
          <div className="flex items-center justify-center gap-2 text-[11px]">
            <span className="opacity-65">Target count:</span>
            <input
              type="number"
              min={1}
              max={9999}
              value={store.customTarget}
              onChange={(e) =>
                onUpdate({
                  ...store,
                  customTarget: Math.max(1, Math.min(9999, Number(e.target.value) || 33)),
                })
              }
              aria-label="Custom target"
              className="w-16 h-6.5 px-2 rounded-lg border border-emerald-500/45 bg-transparent text-center font-bold tabular-nums outline-none"
            />
          </div>
        )}
      </div>

      {/* Sculptural Dual-Ring Orbital Bead Dial */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto">
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
          {/* Celebration Starburst Particles */}
          <AnimatePresence>
            {celebrating &&
              BURST_ANGLES.map((angle, i) => (
                <motion.span
                  key={`burst-${i}`}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                  animate={{
                    x: Math.cos(angle) * 108,
                    y: Math.sin(angle) * 108,
                    scale: 1.2,
                    opacity: 0,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                  className="pointer-events-none absolute h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]"
                />
              ))}
          </AnimatePresence>

          {/* Expanding Dual Ripple Waves on Tap */}
          <AnimatePresence>
            {ripples.map((r) => (
              <motion.span
                key={r.id}
                initial={{ scale: 0.56, opacity: 0.6 }}
                animate={{ scale: 1.16, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full border border-emerald-400/70"
              />
            ))}
          </AnimatePresence>

          {/* Outer Precision Compass Ticks + Orbital Jade Bead Ring */}
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="absolute inset-0 pointer-events-none overflow-visible"
          >
            <defs>
              <linearGradient id="efTasbihGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>

            {/* Hairline compass ticks */}
            {beadPositions.map((b) => {
              const isLit = b.index < litBeads;
              return (
                <line
                  key={`tick-${b.index}`}
                  x1={b.x1}
                  y1={b.y1}
                  x2={b.x2}
                  y2={b.y2}
                  stroke={celebrating ? '#FBBF24' : isLit ? '#34D399' : 'currentColor'}
                  strokeOpacity={celebrating || isLit ? 0.8 : 0.14}
                  strokeWidth={isLit ? 1.8 : 1}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Progress track halo */}
            <circle
              cx={cx}
              cy={cy}
              r={beadR}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.07"
              strokeWidth="2"
            />
            <motion.circle
              cx={cx}
              cy={cy}
              r={beadR}
              fill="none"
              stroke={celebrating ? '#F59E0B' : 'url(#efTasbihGrad)'}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              transform={`rotate(-90 ${cx} ${cy})`}
              initial={false}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
              opacity={0.45}
            />

            {/* Sculpted glowing beads */}
            {beadPositions.map((b) => {
              const isLit = b.index < litBeads;
              const isHead = b.index === litBeads - 1 && litBeads > 0;
              return (
                <motion.circle
                  key={`bead-${b.index}`}
                  cx={b.x}
                  cy={b.y}
                  initial={false}
                  animate={{
                    r: isHead ? 5.8 : isLit ? 4.1 : 2.7,
                    fill: celebrating
                      ? '#FBBF24'
                      : isHead
                      ? '#6EE7B7'
                      : isLit
                      ? '#10B981'
                      : 'rgba(148,163,184,0.32)',
                    opacity: isLit || celebrating ? 1 : 0.7,
                  }}
                  transition={{ type: 'spring', stiffness: 360, damping: 19 }}
                />
              );
            })}
          </svg>

          {/* Tactile Beveled Center Disc */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.92 }}
            onClick={handleTap}
            className="relative h-[138px] w-[138px] rounded-full flex flex-col items-center justify-center cursor-pointer select-none border border-emerald-500/35 bg-[radial-gradient(circle_at_30%_25%,rgba(52,211,153,0.22),rgba(16,185,129,0.06)_55%,rgba(0,0,0,0.04)_100%)] dark:bg-[radial-gradient(circle_at_30%_22%,rgba(52,211,153,0.22),rgba(15,23,35,0.95)_68%)] shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_16px_38px_rgba(16,185,129,0.18)] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <span className="text-[13px] font-medium text-emerald-700 dark:text-emerald-300/95 leading-none mb-1.5">
              {activePreset.arabic}
            </span>

            <div className="relative h-12 flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={store.count}
                  initial={{ y: 22, opacity: 0, scale: 0.8 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: -22, opacity: 0, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 440, damping: 28 }}
                  className="text-[42px] font-bold tabular-nums leading-none tracking-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {store.count}
                </motion.span>
              </AnimatePresence>
            </div>

            <span className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-55 mt-1.5 tabular-nums">
              of {target}
            </span>
          </motion.button>
        </div>

        <AnimatePresence>
          {celebrating && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-amber-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              MashaAllah — Cycle Complete
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Balanced Bottom Deck */}
      <div className="relative z-10 space-y-2.5">
        <div className="grid grid-cols-3 items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={handleUndo}
            className="h-7.5 rounded-xl border border-black/[0.08] dark:border-white/[0.09] hover:bg-black/5 dark:hover:bg-white/8 inline-flex items-center justify-center gap-1 font-semibold cursor-pointer"
          >
            <Undo2 className="h-3 w-3" />
            Undo
          </button>

          <div className="text-center font-semibold opacity-75 tabular-nums">
            <span className="text-emerald-500 font-bold">{store.cycles}</span>{' '}
            {store.cycles === 1 ? 'cycle' : 'cycles'}
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="h-7.5 rounded-xl border border-black/[0.08] dark:border-white/[0.09] hover:bg-black/5 dark:hover:bg-white/8 inline-flex items-center justify-center gap-1 font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>

        {/* Minimalist 7-Day Capsule Bar Strip */}
        <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.03] border border-black/[0.05] dark:border-white/[0.06] px-3 py-2.5">
          <div className="flex items-center justify-between mb-1.5 text-[10px] font-semibold opacity-55">
            <span>Last 7 Days</span>
            <span className="tabular-nums">
              {last7Days.reduce((s, d) => s + d.count, 0)} dhikr
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 items-end h-9">
            {last7Days.map((d) => {
              const hPct = d.count > 0 ? Math.max(18, Math.round((d.count / maxDayCount) * 100)) : 8;
              return (
                <div
                  key={d.key}
                  className="flex flex-col items-center gap-1 h-full justify-end"
                  title={`${d.key}: ${d.count}`}
                >
                  <motion.div
                    initial={false}
                    animate={{ height: `${hPct}%` }}
                    transition={{ type: 'spring', stiffness: 190, damping: 20 }}
                    className={`w-full rounded-full ${
                      d.isToday
                        ? 'bg-gradient-to-t from-emerald-500 to-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
                        : d.count > 0
                        ? 'bg-emerald-500/40'
                        : 'bg-black/10 dark:bg-white/10'
                    }`}
                  />
                  <span className={`text-[9px] leading-none font-bold ${d.isToday ? 'text-emerald-400' : 'opacity-45'}`}>
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
