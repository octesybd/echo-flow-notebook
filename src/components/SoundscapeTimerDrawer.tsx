import { useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Headphones,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Target,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type {
  BinauralMode,
  CustomMixPreset,
  FocusLogEntry,
  Note,
  SoundscapeId,
} from "../types";
import {
  BINAURAL_MODES,
  SOUNDSCAPES,
  soundscapeEngine,
} from "../lib/soundscapes";

interface SoundscapeTimerDrawerProps {
  volumes: Record<SoundscapeId, number>;
  masterVolume: number;
  onChangeVolume: (id: SoundscapeId, vol: number) => void;
  onChangeMasterVolume: (vol: number) => void;
  onApplyPreset: (preset: Partial<Record<SoundscapeId, number>>) => void;
  onStopAllAudio: () => void;

  // Focus timer props
  timerSeconds: number;
  timerTotal: number;
  timerRunning: boolean;
  timerLabel: string;
  sessionsCompleted: number;
  onSelectTimerPreset: (minutes: number, label: string) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;

  activeTasks?: Note[];
  linkedTaskId?: string | null;
  onSelectLinkedTask?: (noteId: string | null) => void;
  customWorkMinutes?: number;
  customBreakMinutes?: number;

  // v3.0.0 Studio upgrades
  binauralMode?: BinauralMode;
  onChangeBinauralMode?: (mode: BinauralMode) => void;
  customMixPresets?: CustomMixPreset[];
  onSaveCustomPreset?: (name: string) => void;
  onDeleteCustomPreset?: (id: string) => void;
  sessionIntention?: string;
  onChangeIntention?: (text: string) => void;
  distractionsCount?: number;
  onIncrementDistractions?: () => void;
  focusLog?: FocusLogEntry[];

  onClose: () => void;
}

const CHANNEL_META: Record<
  SoundscapeId,
  { short: string; color: string; glow: string }
> = {
  rain: { short: "Rain", color: "#4F86E8", glow: "rgba(79,134,232,0.45)" },
  forest: { short: "Forest", color: "#5EA37A", glow: "rgba(94,163,122,0.45)" },
  fireplace: {
    short: "Hearth",
    color: "#F59E0B",
    glow: "rgba(245,158,11,0.45)",
  },
  cafe: { short: "Café", color: "#E06D7A", glow: "rgba(224,109,122,0.42)" },
  brown: { short: "Brown", color: "#94A3B8", glow: "rgba(148,163,184,0.40)" },
  drone: { short: "432Hz", color: "#818CF8", glow: "rgba(129,140,248,0.48)" },
};

function formatClock(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function resolveStageAura(volumes: Record<SoundscapeId, number>): {
  name: string;
  primary: string;
  secondary: string;
} {
  if ((volumes.fireplace ?? 0) >= 0.25) {
    return { name: "Hearth Glow", primary: "#F59E0B", secondary: "#EA580C" };
  }
  if ((volumes.cafe ?? 0) >= 0.25) {
    return { name: "Quiet Café", primary: "#4F86E8", secondary: "#E06D7A" };
  }
  if ((volumes.forest ?? 0) >= 0.25) {
    return { name: "Alpine Calm", primary: "#5EA37A", secondary: "#34D399" };
  }
  if ((volumes.drone ?? 0) >= 0.2 || (volumes.brown ?? 0) >= 0.25) {
    return {
      name: "Midnight Resonance",
      primary: "#818CF8",
      secondary: "#4F86E8",
    };
  }
  if ((volumes.rain ?? 0) >= 0.2) {
    return { name: "Night Rain", primary: "#38BDF8", secondary: "#818CF8" };
  }
  return { name: "Focus Aura", primary: "#818CF8", secondary: "#E5A235" };
}

interface VerticalConsoleFaderProps {
  id: SoundscapeId;
  label: string;
  description: string;
  valuePct: number;
  onChange: (vol: number) => void;
}

function VerticalConsoleFader({
  id,
  label,
  description,
  valuePct,
  onChange,
}: VerticalConsoleFaderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const meta = CHANNEL_META[id];

  const updateFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / Math.max(1, rect.height);
    const clamped = Math.max(0, Math.min(1, Math.round(ratio * 100) / 100));
    onChange(clamped);
  };

  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F5F1]/80 dark:bg-[#0D1016] py-2.5 px-1 select-none">
      <span
        className="font-mono tabular-nums text-[10px] font-semibold"
        style={{ color: valuePct > 0 ? meta.color : undefined }}
      >
        {valuePct}%
      </span>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`${label} fader`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={valuePct}
        title={`${label}: ${description}`}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientY(e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pointerType === "touch") {
            updateFromClientY(e.clientY);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowRight") {
            e.preventDefault();
            onChange(Math.min(1, Math.round(valuePct + 5) / 100));
          } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
            e.preventDefault();
            onChange(Math.max(0, Math.round(valuePct - 5) / 100));
          }
        }}
        className="relative h-28 w-7 flex items-center justify-center cursor-ns-resize touch-none focus-visible:outline-2 focus-visible:outline-[#E5A235] rounded-lg"
      >
        <div className="relative h-24 w-2 rounded-full bg-black/12 dark:bg-white/10 overflow-hidden">
          <div
            className="absolute inset-x-0 bottom-0 rounded-full transition-all duration-75"
            style={{
              height: `${valuePct}%`,
              background: `linear-gradient(to top, ${meta.color}, ${meta.color}dd)`,
              boxShadow: valuePct > 2 ? `0 0 10px ${meta.glow}` : undefined,
            }}
          />
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-2 left-0.5 flex flex-col justify-between opacity-25"
        >
          {[0, 1, 2, 3, 4].map((t) => (
            <span key={t} className="w-1 h-px bg-current" />
          ))}
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 w-5 h-3 rounded-sm border border-black/25 dark:border-white/30 bg-white dark:bg-[#232936] shadow-md transition-all duration-75 flex items-center justify-center"
          style={{ bottom: `calc(${valuePct * 0.84}% + 4px)` }}
        >
          <span
            className="w-2.5 h-0.5 rounded-full"
            style={{
              backgroundColor:
                valuePct > 0 ? meta.color : "rgba(148,163,184,0.5)",
            }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => onChange(valuePct > 0 ? 0 : 0.45)}
        title={`${label} — ${description}`}
        className={`w-full px-1 py-1 rounded-md text-[10.5px] font-medium truncate text-center transition-colors cursor-pointer ${
          valuePct > 0
            ? "text-[#14161A] dark:text-white font-semibold"
            : "text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
        }`}
      >
        {meta.short}
      </button>
    </div>
  );
}

export function SoundscapeTimerDrawer({
  volumes,
  masterVolume,
  onChangeVolume,
  onChangeMasterVolume,
  onApplyPreset,
  onStopAllAudio,
  timerSeconds,
  timerTotal,
  timerRunning,
  timerLabel,
  sessionsCompleted,
  onSelectTimerPreset,
  onToggleTimer,
  onResetTimer,
  activeTasks = [],
  linkedTaskId = null,
  onSelectLinkedTask,
  customWorkMinutes = 25,
  customBreakMinutes = 5,
  binauralMode = "off",
  onChangeBinauralMode,
  customMixPresets = [],
  onSaveCustomPreset,
  onDeleteCustomPreset,
  sessionIntention = "",
  onChangeIntention,
  distractionsCount = 0,
  onIncrementDistractions,
  focusLog = [],
  onClose,
}: SoundscapeTimerDrawerProps) {
  const [presetName, setPresetName] = useState("");
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);
  const [localBinaural, setLocalBinaural] =
    useState<BinauralMode>(binauralMode);

  const effectiveBinaural = onChangeBinauralMode ? binauralMode : localBinaural;

  const linkedTask = activeTasks.find((t) => t.id === linkedTaskId) ?? null;
  const progress =
    timerTotal > 0 ? ((timerTotal - timerSeconds) / timerTotal) * 100 : 0;
  const anyPlaying =
    Object.values(volumes).some((v) => v > 0.01) || effectiveBinaural !== "off";
  const stageActive = timerRunning || anyPlaying;
  const aura = resolveStageAura(volumes);

  const dialRadius = 64;
  const dialCircumference = 2 * Math.PI * dialRadius;
  const dialOffset =
    dialCircumference * (1 - Math.min(1, Math.max(0, progress / 100)));

  const ledgerByFolder = useMemo(() => {
    const totals = new Map<string, number>();
    let grand = 0;
    for (const entry of focusLog) {
      const cat = entry.folder || "General";
      totals.set(cat, (totals.get(cat) ?? 0) + entry.minutes);
      grand += entry.minutes;
    }
    const items = Array.from(totals.entries())
      .map(([category, minutes]) => ({ category, minutes }))
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 5);
    return { items, grand };
  }, [focusLog]);

  const handleBinauralSelect = (mode: BinauralMode) => {
    soundscapeEngine.setBinauralMode(mode);
    if (onChangeBinauralMode) onChangeBinauralMode(mode);
    else setLocalBinaural(mode);
  };

  const handleSleepTimer = (mins: number) => {
    setSleepMinutes(mins);
    if (mins <= 0) {
      soundscapeEngine.cancelSleepTimer();
      setSleepRemaining(null);
      return;
    }
    setSleepRemaining(mins * 60);
    soundscapeEngine.startSleepTimer(
      mins,
      (rem) => setSleepRemaining(rem),
      () => {
        setSleepMinutes(0);
        setSleepRemaining(null);
        onStopAllAudio();
        if (onChangeBinauralMode) onChangeBinauralMode("off");
        else setLocalBinaural("off");
      },
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full flex flex-col bg-white dark:bg-[#11141B] text-[#14161A] dark:text-[#F1F3F5] border-l border-black/10 dark:border-white/10 shadow-2xl"
      >
        <div className="pt-safe flex items-center justify-between px-5 sm:px-6 py-4 border-b border-black/8 dark:border-white/10 shrink-0">
          <div>
            <h3
              className="text-base font-semibold tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Focus Soundstage
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
              {aura.name} · Offline synthesized ambience
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus studio"
            className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 pb-safe space-y-6">
          {/* Live Breathing Timer Stage */}
          <section>
            <div className="flex items-baseline justify-between mb-3">
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                Atmospheric Chronograph
              </h4>
              <span className="text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                {sessionsCompleted} completed
              </span>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F5F1] dark:bg-[#0B0E14] px-5 py-6 text-center">
              <motion.div
                aria-hidden="true"
                animate={
                  stageActive
                    ? { scale: [0.95, 1.08, 0.95], opacity: [0.22, 0.44, 0.22] }
                    : { scale: 1, opacity: 0.14 }
                }
                transition={{
                  duration: 4.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-56 w-56 rounded-full blur-2xl"
                style={{
                  background: `radial-gradient(circle, ${aura.primary}, ${aura.secondary} 55%, transparent 75%)`,
                }}
              />

              <div className="relative mx-auto h-40 w-40 flex items-center justify-center">
                {stageActive && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ scale: [1, 1.18], opacity: [0.45, 0] }}
                    transition={{
                      duration: 2.8,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                    className="pointer-events-none absolute inset-2 rounded-full border"
                    style={{ borderColor: aura.primary }}
                  />
                )}

                <svg
                  width="156"
                  height="156"
                  viewBox="0 0 156 156"
                  className="-rotate-90"
                >
                  <circle
                    cx="78"
                    cy="78"
                    r={dialRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity={0.1}
                    strokeWidth="5"
                  />
                  <circle
                    cx="78"
                    cy="78"
                    r={dialRadius}
                    fill="none"
                    stroke={aura.primary}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={dialCircumference}
                    strokeDashoffset={dialOffset}
                    className="transition-all duration-300"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#98A0AE]">
                    {timerLabel}
                  </span>
                  <span className="font-mono tabular-nums text-3xl font-semibold tracking-tight mt-0.5">
                    {formatClock(timerSeconds)}
                  </span>
                  <div
                    className="mt-2 flex items-end justify-center gap-0.5 h-3"
                    aria-hidden="true"
                  >
                    {[0.4, 0.85, 0.6, 1, 0.55, 0.9, 0.45].map((h, i) => (
                      <motion.span
                        key={i}
                        animate={
                          stageActive
                            ? {
                                height: [
                                  `${h * 4}px`,
                                  `${h * 11}px`,
                                  `${h * 4}px`,
                                ],
                              }
                            : { height: "3px" }
                        }
                        transition={{
                          duration: 0.9 + i * 0.14,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="w-0.5 rounded-full"
                        style={{
                          backgroundColor: aura.primary,
                          opacity: stageActive ? 0.85 : 0.35,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] active:scale-95 transition-all cursor-pointer whitespace-nowrap shadow-xs"
                >
                  {timerRunning ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  {timerRunning ? "Pause" : "Start Focus"}
                </button>
                <button
                  type="button"
                  onClick={onResetTimer}
                  aria-label="Reset timer"
                  className="p-2 rounded-xl border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 active:scale-95 transition-all cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                {onIncrementDistractions && (
                  <button
                    type="button"
                    onClick={onIncrementDistractions}
                    title="Log a distraction interruption"
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs border border-black/12 dark:border-white/12 hover:border-rose-400/50 hover:text-rose-500 transition-colors cursor-pointer tabular-nums"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>{distractionsCount}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {[
                { m: customWorkMinutes, label: "Pomodoro" },
                { m: Math.max(45, customWorkMinutes * 2), label: "Deep Work" },
                { m: customBreakMinutes, label: "Short Break" },
                {
                  m: Math.max(15, customBreakMinutes * 3),
                  label: "Long Break",
                },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onSelectTimerPreset(p.m, p.label)}
                  className={`py-2 px-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    timerLabel === p.label
                      ? "border-[#E5A235] bg-[#E5A235]/15 text-[#14161A] dark:text-[#F8ECD4]"
                      : "border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#98A0AE] hover:text-[#14161A] dark:hover:text-white"
                  }`}
                >
                  {p.m}m
                </button>
              ))}
            </div>

            {/* Session Intention + Linked Task */}
            <div className="mt-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.025] p-3 space-y-2.5">
              {onChangeIntention && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B7280] dark:text-[#98A0AE] mb-1">
                    Session Intention
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={sessionIntention}
                    onChange={(e) => onChangeIntention(e.target.value)}
                    placeholder="e.g. Finish API docs & review PRs"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#161A22] text-xs focus:outline-none"
                  />
                </div>
              )}

              {onSelectLinkedTask && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                    <span className="inline-flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                      Link to Task / Note
                    </span>
                    {linkedTask && (linkedTask.pomodoroCount ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 text-[var(--echo-accent)] tabular-nums">
                        <CheckCircle2 className="h-3 w-3" />
                        {linkedTask.pomodoroCount} (
                        {linkedTask.focusMinutes ??
                          (linkedTask.pomodoroCount ?? 0) * 25}
                        m)
                      </span>
                    )}
                  </div>
                  <select
                    value={linkedTaskId ?? ""}
                    onChange={(e) => onSelectLinkedTask(e.target.value || null)}
                    aria-label="Link Pomodoro to task"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#161A22] text-xs focus:outline-none cursor-pointer"
                  >
                    <option value="">General writing session (unlinked)</option>
                    {activeTasks.map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title || "Untitled"} ({task.category})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </section>

          {/* Binaural Beats Layer */}
          <section className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
              <Headphones className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
              <span>Binaural Focus Tones (best with headphones)</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {BINAURAL_MODES.map((bm) => (
                <button
                  key={bm.id}
                  type="button"
                  title={bm.description}
                  onClick={() => handleBinauralSelect(bm.id)}
                  className={`py-2 px-1 rounded-lg text-[10.5px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    effectiveBinaural === bm.id
                      ? "border-[#818CF8] bg-[#818CF8]/18 text-[#14161A] dark:text-white font-semibold"
                      : "border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#98A0AE] hover:text-[#14161A] dark:hover:text-white"
                  }`}
                >
                  {bm.label}
                </button>
              ))}
            </div>
          </section>

          {/* 6-Channel Vertical Studio Console */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                Studio Console Faders
              </h4>
              {anyPlaying && (
                <button
                  type="button"
                  onClick={() => {
                    onStopAllAudio();
                    handleBinauralSelect("off");
                  }}
                  className="inline-flex items-center gap-1 text-xs text-rose-500 hover:underline cursor-pointer"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  Silence all
                </button>
              )}
            </div>

            {/* Built-in scene presets */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2.5">
              <button
                type="button"
                onClick={() => onApplyPreset({ rain: 0.55, fireplace: 0.4 })}
                className="px-2 py-2 rounded-lg text-[11px] font-medium border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer truncate"
              >
                Rainy Cabin
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset({ cafe: 0.45, rain: 0.25 })}
                className="px-2 py-2 rounded-lg text-[11px] font-medium border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer truncate"
              >
                Quiet Café
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset({ forest: 0.5, drone: 0.25 })}
                className="px-2 py-2 rounded-lg text-[11px] font-medium border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer truncate"
              >
                Alpine Calm
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset({ drone: 0.45, brown: 0.25 })}
                className="px-2 py-2 rounded-lg text-[11px] font-medium border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer truncate"
              >
                432Hz Zen
              </button>
            </div>

            {/* Custom saved presets */}
            {customMixPresets.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {customMixPresets.map((p) => (
                  <div
                    key={p.id}
                    className="inline-flex items-center rounded-lg border border-[var(--echo-accent)]/35 bg-[var(--echo-accent)]/10 text-[11px] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onApplyPreset(p.volumes);
                        if (p.binaural) handleBinauralSelect(p.binaural);
                      }}
                      className="px-2.5 py-1 font-medium hover:bg-[var(--echo-accent)]/20 cursor-pointer"
                    >
                      {p.name}
                    </button>
                    {onDeleteCustomPreset && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPreset(p.id)}
                        aria-label={`Delete preset ${p.name}`}
                        className="px-1.5 py-1 hover:bg-rose-500/20 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* 6-Channel Vertical Console Rack */}
            <div className="grid grid-cols-6 gap-1.5">
              {SOUNDSCAPES.map((s) => (
                <VerticalConsoleFader
                  key={s.id}
                  id={s.id}
                  label={s.label}
                  description={s.description}
                  valuePct={Math.round((volumes[s.id] ?? 0) * 100)}
                  onChange={(vol) => onChangeVolume(s.id, vol)}
                />
              ))}
            </div>

            {/* Save custom mix */}
            {onSaveCustomPreset && (
              <div className="mt-3 flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={28}
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Save current mix as…"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#161A22] text-xs focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!presetName.trim()}
                  onClick={() => {
                    onSaveCustomPreset(presetName.trim());
                    setPresetName("");
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  <BookmarkPlus className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                  Save
                </button>
              </div>
            )}

            {/* Master volume + Gentle Fade-Out Sleep Timer */}
            <div className="mt-4 pt-4 border-t border-black/8 dark:border-white/10 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Volume2 className="h-3.5 w-3.5" />
                    Master Output
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                    {Math.round(masterVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(masterVolume * 100)}
                  onChange={(e) =>
                    onChangeMasterVolume(Number(e.target.value) / 100)
                  }
                  aria-label="Master volume"
                  className="w-full h-1.5 rounded-lg appearance-none bg-black/12 dark:bg-white/12 accent-[#E5A235] cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#6B7280] dark:text-[#98A0AE]">
                  <Moon className="h-3.5 w-3.5" />
                  Fade-Out Sleep Timer
                </span>
                <div className="flex items-center gap-1">
                  {[0, 15, 30, 45, 60].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleSleepTimer(m)}
                      className={`px-2 py-0.5 rounded-md border text-[10.5px] font-mono cursor-pointer ${
                        sleepMinutes === m
                          ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/15 text-[#14161A] dark:text-white font-semibold"
                          : "border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#98A0AE]"
                      }`}
                    >
                      {m === 0 ? "Off" : `${m}m`}
                    </button>
                  ))}
                </div>
              </div>
              {sleepRemaining !== null && (
                <p className="text-[11px] font-mono text-sky-500 text-right tabular-nums">
                  Fading out in {formatClock(sleepRemaining)}
                </p>
              )}
            </div>
          </section>

          {/* Focus Time Ledger by Folder */}
          {ledgerByFolder.items.length > 0 && (
            <section className="pt-4 border-t border-black/8 dark:border-white/10 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                  Focus Time Ledger
                </span>
                <span className="font-mono tabular-nums text-[var(--echo-accent)] font-semibold">
                  {Math.round((ledgerByFolder.grand / 60) * 10) / 10}h total
                </span>
              </div>
              <div className="space-y-2">
                {ledgerByFolder.items.map((row) => {
                  const pct = Math.max(
                    6,
                    Math.round(
                      (row.minutes / Math.max(1, ledgerByFolder.grand)) * 100,
                    ),
                  );
                  return (
                    <div key={row.category} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="truncate font-medium">
                          {row.category}
                        </span>
                        <span className="font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4]">
                          {row.minutes}m
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[var(--echo-accent)] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </motion.aside>
    </motion.div>
  );
}
