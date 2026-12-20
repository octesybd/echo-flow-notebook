import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Music2, Volume2, VolumeX, Check } from "lucide-react";
import { STARTUP_SOUNDS, soundscapeEngine } from "../lib/soundscapes";
import type { StartupSoundId } from "../types";

interface BootLoaderProps {
  startupSoundEnabled?: boolean;
  startupSoundId?: StartupSoundId;
  onChangeStartupSound?: (id: StartupSoundId) => void;
  onSkip: () => void;
}

const DECK_CARDS = [
  { color: "#D96B78", rotate: -18, x: -30, y: 12, delay: 0.14 },
  { color: "#9B7CE3", rotate: -9, x: -15, y: 5, delay: 0.26 },
  { color: "#5EA37A", rotate: 9, x: 15, y: 5, delay: 0.38 },
  { color: "#4F86E8", rotate: 18, x: 30, y: 12, delay: 0.5 },
  { color: "#E5A235", rotate: 0, x: 0, y: -5, delay: 0.64 },
];

const STATUS_STEPS = [
  "Opening your private EchoFlow studio…",
  "Unlocking encrypted vault & spatial canvas…",
  "Arranging note folios, blocks & habits…",
  "Stepping into your calm workspace…",
];

const STAR_MOTES = [
  { x: "14%", y: "22%", s: 2, d: 0.2 },
  { x: "28%", y: "72%", s: 2.5, d: 0.8 },
  { x: "78%", y: "18%", s: 2, d: 1.4 },
  { x: "84%", y: "68%", s: 3, d: 0.5 },
  { x: "62%", y: "82%", s: 2, d: 1.9 },
  { x: "42%", y: "14%", s: 2.5, d: 1.1 },
  { x: "18%", y: "50%", s: 2, d: 2.2 },
  { x: "88%", y: "42%", s: 2, d: 0.9 },
  { x: "52%", y: "88%", s: 2, d: 1.6 },
  { x: "72%", y: "34%", s: 1.5, d: 2.5 },
  { x: "34%", y: "32%", s: 1.5, d: 0.3 },
  { x: "64%", y: "60%", s: 2, d: 1.3 },
];

export function BootLoader({
  startupSoundEnabled = true,
  startupSoundId = "aurora-bloom",
  onChangeStartupSound,
  onSkip,
}: BootLoaderProps) {
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const [activeSound, setActiveSound] = useState<StartupSoundId>(
    startupSoundEnabled ? startupSoundId : "off",
  );
  const [showPicker, setShowPicker] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const playedRef = useRef(false);
  const attemptingRef = useRef(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase(1), 1350);
    const t2 = window.setTimeout(() => setPhase(2), 2950);
    const t3 = window.setTimeout(() => setPhase(3), 4550);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
    if (activeSound === "off" || playedRef.current) return;
    let cancelled = false;

    const tryPlay = async (fromGesture = false) => {
      if (cancelled || playedRef.current || attemptingRef.current) return;
      attemptingRef.current = true;
      if (fromGesture) playedRef.current = true;
      const started = await soundscapeEngine.playStartupSound({
        soundId: activeSound,
        isCancelled: () => cancelled,
      });
      attemptingRef.current = false;
      if (cancelled) return;
      if (started) {
        playedRef.current = true;
        setAutoplayBlocked(false);
      } else {
        if (fromGesture) playedRef.current = false;
        setAutoplayBlocked(true);
      }
    };

    const timer = window.setTimeout(() => {
      void tryPlay(false);
    }, 120);

    const onFirstGesture = () => {
      if (!playedRef.current) {
        void tryPlay(true);
      }
    };
    window.addEventListener("pointerdown", onFirstGesture, { once: true });
    window.addEventListener("keydown", onFirstGesture, { once: true });
    window.addEventListener("touchstart", onFirstGesture, { once: true });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
      window.removeEventListener("touchstart", onFirstGesture);
    };
  }, [activeSound]);

  const handleSelectSound = (id: StartupSoundId) => {
    setActiveSound(id);
    onChangeStartupSound?.(id);
    playedRef.current = true;
    setAutoplayBlocked(false);
    if (id !== "off") {
      void soundscapeEngine.playStartupSound({ soundId: id });
    }
  };

  const currentSoundMeta =
    STARTUP_SOUNDS.find((s) => s.id === activeSound) ?? STARTUP_SOUNDS[0];
  const isMorphing = phase === 3;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.045 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      onClick={() => {
        if (showPicker) {
          setShowPicker(false);
          return;
        }
        onSkip();
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#07090D] text-[#F1F3F5] cursor-pointer select-none px-safe"
      role="status"
      aria-label="Loading EchoFlow"
    >
      {/* Multi-layered living celestial aurora wash */}
      <motion.div
        aria-hidden="true"
        animate={{
          rotate: [0, 360],
          scale: isMorphing ? 1.5 : [1, 1.12, 1],
          opacity: isMorphing ? 0.14 : [0.32, 0.45, 0.32],
        }}
        transition={{
          rotate: { duration: 36, repeat: Infinity, ease: "linear" },
          scale: { duration: 6.5, repeat: Infinity, ease: "easeInOut" },
          opacity: { duration: 5.5, repeat: Infinity, ease: "easeInOut" },
        }}
        className="pointer-events-none absolute h-[38rem] w-[38rem] rounded-full blur-[90px]"
        style={{
          background:
            "conic-gradient(from 40deg, rgba(229,162,53,0.38), rgba(94,163,122,0.22), rgba(79,134,232,0.34), rgba(155,124,227,0.28), rgba(229,162,53,0.38))",
        }}
      />

      {/* Subtle perspective dot grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
          maskImage:
            "radial-gradient(circle at center, black 20%, transparent 72%)",
        }}
      />

      {/* Floating ambient starlight motes */}
      {STAR_MOTES.map((m, idx) => (
        <motion.span
          key={idx}
          aria-hidden="true"
          animate={{
            y: [0, -18, 0],
            opacity: [0.18, 0.72, 0.18],
            scale: [1, 1.35, 1],
          }}
          transition={{
            duration: 3.6 + (idx % 4) * 0.85,
            delay: m.d,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ left: m.x, top: m.y, width: m.s, height: m.s }}
          className="pointer-events-none absolute rounded-full bg-[#F8D89A] shadow-[0_0_8px_#E5A235]"
        />
      ))}

      {/* Top-right Sound Replay + Soothing Sound Selector */}
      <div
        className="absolute top-[max(1.25rem,env(safe-area-inset-top))] right-[max(1.25rem,env(safe-area-inset-right))] z-30 flex items-center gap-2"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowPicker((p) => !p)}
            aria-label="Choose loader sound"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border border-white/12 bg-white/[0.06] backdrop-blur-md text-[11px] text-[#C2C8D2] hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
          >
            <Music2 className="h-3.5 w-3.5 text-[#E5A235]" />
            <span className="hidden sm:inline whitespace-nowrap">
              {currentSoundMeta.label}
            </span>
          </button>

          <AnimatePresence>
            {showPicker && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 mt-2 w-60 rounded-2xl border border-white/14 bg-[#12161E]/95 backdrop-blur-xl shadow-2xl p-2 space-y-0.5 text-left"
              >
                <div className="px-2.5 py-1.5 text-[10.5px] font-medium text-[#8E96A4]">
                  Choose Startup Sound
                </div>
                {STARTUP_SOUNDS.map((s) => {
                  const selected = activeSound === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectSound(s.id)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                        selected
                          ? "bg-[#E5A235]/18 text-white"
                          : "text-[#C2C8D2] hover:bg-white/[0.07]"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block font-medium truncate">
                          {s.label}
                        </span>
                        <span className="block text-[10px] text-[#8E96A4] truncate">
                          {s.description}
                        </span>
                      </span>
                      {selected && (
                        <Check className="h-3.5 w-3.5 text-[#E5A235] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextId = activeSound === "off" ? "aurora-bloom" : activeSound;
            handleSelectSound(nextId);
          }}
          title={
            activeSound === "off"
              ? "Enable startup sound"
              : autoplayBlocked
                ? "Tap to play startup sound"
                : "Replay startup sound"
          }
          aria-label="Replay startup sound"
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border border-white/12 bg-white/[0.06] backdrop-blur-md text-[11px] text-[#C2C8D2] hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer"
        >
          {activeSound === "off" ? (
            <VolumeX className="h-3.5 w-3.5" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-[#E5A235]" />
          )}
          <span className="whitespace-nowrap">
            {activeSound === "off"
              ? "Muted"
              : autoplayBlocked
                ? "Tap for sound"
                : "Replay"}
          </span>
        </button>
      </div>

      {/* Stage 3: Emerging App Workspace Silhouette */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: isMorphing ? 1 : 0,
          scale: isMorphing ? 1 : 0.92,
        }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 sm:inset-10 rounded-2xl border border-white/10 bg-[#111419]/65 backdrop-blur-sm overflow-hidden flex shadow-2xl"
      >
        <div className="hidden sm:flex w-52 border-r border-white/8 bg-[#0E1116]/90 p-4 flex-col gap-3">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/8">
            <span className="h-5 w-5 rounded-md bg-[#E5A235]/80" />
            <span className="h-2.5 w-20 rounded-full bg-white/25" />
          </div>
          {[78, 62, 70, 56, 68, 50].map((w, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -10 }}
              animate={
                isMorphing ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }
              }
              transition={{ delay: 0.08 + idx * 0.06, duration: 0.38 }}
              className="h-6 rounded-lg bg-white/[0.04] flex items-center px-2.5"
            >
              <span
                className="h-2 rounded-full bg-white/15"
                style={{ width: `${w}%` }}
              />
            </motion.div>
          ))}
        </div>
        <div className="flex-1 flex flex-col justify-between">
          <div>
            <div className="h-14 border-b border-white/8 px-6 flex items-center justify-between gap-2">
              <span className="h-3 w-28 rounded-full bg-white/15" />
              <span className="h-7 flex-1 max-w-[14rem] rounded-lg bg-white/[0.05] border border-white/8" />
              <span className="h-7 w-20 rounded-lg bg-[#E5A235]/35" />
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {["#4F86E8", "#5EA37A", "#E5A235"].map((c, idx) => (
                <motion.div
                  key={c}
                  initial={{ opacity: 0, y: 18 }}
                  animate={
                    isMorphing ? { opacity: 0.45, y: 0 } : { opacity: 0, y: 18 }
                  }
                  transition={{ delay: 0.16 + idx * 0.08, duration: 0.55 }}
                  className="h-24 sm:h-44 rounded-2xl border border-white/10 p-4 flex flex-col gap-2"
                  style={{ backgroundColor: `${c}1E` }}
                >
                  <span
                    className="h-2.5 w-24 rounded-full"
                    style={{ backgroundColor: `${c}80` }}
                  />
                  <span className="h-2 w-full rounded-full bg-white/15" />
                  <span className="h-2 w-4/5 rounded-full bg-white/10" />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Center Prism Emblem + Orbital Rings + Stacked Folio Fan */}
      <motion.div
        animate={{
          scale: isMorphing ? 0.92 : 1,
          y: isMorphing ? -10 : 0,
        }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center px-6"
      >
        <div className="relative h-40 w-40 sm:h-44 sm:w-44 flex items-center justify-center mb-6">
          {/* Rotating Precision Orbital Arcs */}
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
          >
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="url(#echoOrbitGold)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="110 460"
            />
            <defs>
              <linearGradient
                id="echoOrbitGold"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#E5A235" />
                <stop offset="60%" stopColor="#5EA37A" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#4F86E8" stopOpacity="0" />
              </linearGradient>
            </defs>
          </motion.svg>

          <motion.svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            animate={{ rotate: -360 }}
            transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] opacity-60"
          >
            <circle
              cx="100"
              cy="100"
              r="84"
              fill="none"
              stroke="rgba(79,134,232,0.4)"
              strokeWidth="1.25"
              strokeDasharray="48 180 28 240"
              strokeLinecap="round"
            />
          </motion.svg>

          {/* Expanding acoustic echo ripple */}
          {[0, 1, 2].map((ring) => (
            <motion.span
              key={ring}
              initial={{ scale: 0.65, opacity: 0 }}
              animate={{ scale: [0.65, 1.55], opacity: [0.35, 0] }}
              transition={{
                duration: 3.1,
                delay: ring * 1.0,
                repeat: Infinity,
                ease: "easeOut",
              }}
              className="pointer-events-none absolute h-28 w-28 rounded-full border border-[#E5A235]/35"
            />
          ))}

          {/* Tactile fanning stacked note folios */}
          {DECK_CARDS.map((card, index) => (
            <motion.div
              key={card.color}
              initial={{ opacity: 0, y: 38, rotate: 0, scale: 0.7 }}
              animate={
                isMorphing
                  ? {
                      opacity: index === DECK_CARDS.length - 1 ? 1 : 0.9,
                      y: index === 4 ? -3 : 4,
                      x: (index - 2) * 34,
                      rotate: 0,
                      scale: 0.85,
                    }
                  : {
                      opacity: 1,
                      y: card.y,
                      x: card.x,
                      rotate: card.rotate,
                      scale: 1,
                    }
              }
              transition={{
                delay: isMorphing ? index * 0.04 : card.delay,
                duration: 0.78,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute h-24 w-18 rounded-xl border border-white/25 shadow-[0_18px_40px_rgba(0,0,0,0.45)] overflow-hidden"
              style={{
                background:
                  index === DECK_CARDS.length - 1
                    ? "linear-gradient(155deg, #F3BC58 0%, #E5A235 55%, #C9861F 100%)"
                    : card.color,
                zIndex: index + 1,
              }}
            >
              {/* Gloss sweep across front card */}
              {index === DECK_CARDS.length - 1 && (
                <>
                  <motion.span
                    aria-hidden="true"
                    initial={{ x: "-140%" }}
                    animate={{ x: "220%" }}
                    transition={{
                      delay: 1.15,
                      duration: 1.1,
                      repeat: Infinity,
                      repeatDelay: 2.4,
                      ease: "easeInOut",
                    }}
                    className="pointer-events-none absolute inset-y-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-[-18deg]"
                  />
                  <div className="flex flex-col gap-1.5 p-3 pt-4">
                    {[38, 26, 42, 22].map((width, lineIdx) => (
                      <motion.span
                        key={lineIdx}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          delay: 0.95 + lineIdx * 0.16,
                          duration: 0.42,
                          ease: "easeOut",
                        }}
                        style={{ width: `${width}px`, transformOrigin: "left" }}
                        className="h-1 rounded-full bg-[#1C160B]/60"
                      />
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          ))}
        </div>

        {/* Brand Wordmark */}
        <motion.h1
          initial={{ opacity: 0, y: 12, letterSpacing: "0.06em" }}
          animate={{ opacity: 1, y: 0, letterSpacing: "-0.02em" }}
          transition={{ delay: 0.52, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="text-3xl sm:text-4xl font-bold text-white"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Echo<span className="text-[#E5A235]">Flow</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.95, duration: 0.65 }}
          className="mt-2 text-xs tracking-[0.22em] text-[#9BA3B0]"
        >
          Powered by Octesy
        </motion.p>

        {/* Smooth 5.8s harmonic progress track */}
        <div className="mt-7 h-1 w-56 overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 5.8, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "left" }}
            className="h-full w-full bg-gradient-to-r from-[#4F86E8] via-[#5EA37A] to-[#E5A235]"
          />
        </div>

        {/* Rotating status cue */}
        <motion.p
          key={phase}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-3 text-xs text-[#8E96A4] tracking-wide"
        >
          {STATUS_STEPS[phase]}
        </motion.p>
      </motion.div>

      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.55 }}
        transition={{ delay: 1.3, duration: 0.5 }}
        className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] text-xs text-[#9BA3B0]"
      >
        Tap anywhere to enter workspace
      </motion.span>
    </motion.div>
  );
}
