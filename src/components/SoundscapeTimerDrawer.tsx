import { motion } from "motion/react";
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Target,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Note, SoundscapeId } from "../types";
import { SOUNDSCAPES } from "../lib/soundscapes";

interface SoundscapeTimerDrawerProps {
  volumes: Record<SoundscapeId, number>;
  masterVolume: number;
  onChangeVolume: (id: SoundscapeId, vol: number) => void;
  onChangeMasterVolume: (vol: number) => void;
  onApplyPreset: (preset: Partial<Record<SoundscapeId, number>>) => void;
  onStopAllAudio: () => void;

  // Focus timer props (owned in App so timer keeps ticking while closed)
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

  onClose: () => void;
}

function formatClock(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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
  onClose,
}: SoundscapeTimerDrawerProps) {
  const linkedTask = activeTasks.find((t) => t.id === linkedTaskId) ?? null;
  const progress =
    timerTotal > 0 ? ((timerTotal - timerSeconds) / timerTotal) * 100 : 0;
  const anyPlaying = Object.values(volumes).some((v) => v > 0.01);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full flex flex-col bg-white dark:bg-[#12151B] text-[#14161A] dark:text-[#F1F3F5] border-l border-black/10 dark:border-white/10 shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div>
            <h3
              className="text-base font-semibold"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Focus & Soundscapes
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
              Offline synthesized ambience & session timer
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close focus studio"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Focus Timer */}
          <section>
            <div className="flex items-baseline justify-between mb-3">
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                Distraction-Free Timer
              </h4>
              <span className="text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                {sessionsCompleted} completed
              </span>
            </div>

            <div className="rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F5F1] dark:bg-[#0D1015] p-5 text-center">
              <div className="text-xs text-[#6B7280] dark:text-[#98A0AE] mb-1">
                {timerLabel}
              </div>
              <div className="font-mono tabular-nums text-4xl font-semibold tracking-tight">
                {formatClock(timerSeconds)}
              </div>

              <div className="mt-4 h-1 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#E5A235] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                />
              </div>

              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer whitespace-nowrap"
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
                  className="p-2 rounded-lg border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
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

            {/* Task-Linked Pomodoro Target */}
            {onSelectLinkedTask && (
              <div className="mt-3 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.025] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                  <span className="inline-flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                    Link Focus Session to Task / Note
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
          </section>

          {/* Ambient Soundscapes */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                Ambient Soundscapes
              </h4>
              {anyPlaying && (
                <button
                  type="button"
                  onClick={onStopAllAudio}
                  className="inline-flex items-center gap-1 text-xs text-rose-500 hover:underline cursor-pointer"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  Silence all
                </button>
              )}
            </div>

            {/* Quick scene presets */}
            <div className="grid grid-cols-3 gap-1.5 mb-5">
              <button
                type="button"
                onClick={() => onApplyPreset({ rain: 0.55, fireplace: 0.4 })}
                className="px-2 py-2 rounded-lg text-xs border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer truncate"
              >
                Rainy Cabin
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset({ cafe: 0.45, rain: 0.25 })}
                className="px-2 py-2 rounded-lg text-xs border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer truncate"
              >
                Quiet Cafe
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset({ forest: 0.5, drone: 0.25 })}
                className="px-2 py-2 rounded-lg text-xs border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer truncate"
              >
                Alpine Calm
              </button>
            </div>

            {/* Individual mix sliders */}
            <div className="space-y-4">
              {SOUNDSCAPES.map((s) => {
                const val = Math.round((volumes[s.id] ?? 0) * 100);
                return (
                  <div key={s.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => onChangeVolume(s.id, val > 0 ? 0 : 0.45)}
                        className="text-left cursor-pointer"
                      >
                        <span className="font-medium">{s.label}</span>
                        <span className="text-[#6B7280] dark:text-[#8E96A4]">
                          {" "}
                          · {s.description}
                        </span>
                      </button>
                      <span className="font-mono tabular-nums text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                        {val}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={val}
                      onChange={(e) =>
                        onChangeVolume(s.id, Number(e.target.value) / 100)
                      }
                      aria-label={`${s.label} volume`}
                      className="w-full h-1.5 rounded-lg appearance-none bg-black/12 dark:bg-white/12 accent-[#E5A235] cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            {/* Master volume */}
            <div className="mt-6 pt-4 border-t border-black/8 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Volume2 className="h-3.5 w-3.5" />
                  Master Volume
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
          </section>
        </div>
      </motion.aside>
    </motion.div>
  );
}
