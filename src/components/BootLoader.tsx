import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Volume2, VolumeX } from "lucide-react";
import { soundscapeEngine } from "../lib/soundscapes";

interface BootLoaderProps {
  startupSoundEnabled?: boolean;
  onSkip: () => void;
}

const DECK_CARDS = [
  { color: "#D96B78", rotate: -15, x: -24, y: 11, delay: 0.12 },
  { color: "#9B7CE3", rotate: -7, x: -12, y: 5, delay: 0.24 },
  { color: "#5EA37A", rotate: 7, x: 12, y: 4, delay: 0.36 },
  { color: "#4F86E8", rotate: 15, x: 24, y: 11, delay: 0.48 },
  { color: "#E5A235", rotate: 0, x: 0, y: -4, delay: 0.62 },
];

const STATUS_STEPS = [
  "Initializing EchoFlow studio…",
  "Preparing encrypted local vault…",
  "Arranging stacked note folios…",
  "Transforming into your workspace…",
];

export function BootLoader({
  startupSoundEnabled = true,
  onSkip,
}: BootLoaderProps) {
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const [soundMuted, setSoundMuted] = useState(!startupSoundEnabled);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const playedRef = useRef(false);
  const attemptingRef = useRef(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase(1), 1500);
    const t2 = window.setTimeout(() => setPhase(2), 3300);
    const t3 = window.setTimeout(() => setPhase(3), 4900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
    if (!startupSoundEnabled || soundMuted || playedRef.current) return;
    let cancelled = false;

    const tryPlay = async (fromGesture = false) => {
      if (cancelled || playedRef.current || attemptingRef.current) return;
      attemptingRef.current = true;
      if (fromGesture) {
        playedRef.current = true;
      }
      const started = await soundscapeEngine.playStartupSound({
        isCancelled: () => cancelled,
      });
      attemptingRef.current = false;
      if (cancelled) return;
      if (started) {
        playedRef.current = true;
        setAutoplayBlocked(false);
      } else {
        if (fromGesture) {
          playedRef.current = false;
        }
        setAutoplayBlocked(true);
      }
    };

    const timer = window.setTimeout(() => {
      void tryPlay(false);
    }, 120);

    // Fallback for browsers (e.g. localhost) that suspend AudioContext until first gesture
    const onFirstGesture = () => {
      if (!playedRef.current && !soundMuted) {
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
  }, [startupSoundEnabled, soundMuted]);

  const isMorphing = phase === 3;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.06, filter: "blur(8px)" }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      onClick={onSkip}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#0B0D10] text-[#F1F3F5] cursor-pointer select-none"
      role="status"
      aria-label="Loading EchoFlow"
    >
      {/* Top-right sound replay / browser unlock control */}
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setSoundMuted(false);
          setAutoplayBlocked(false);
          playedRef.current = true;
          void soundscapeEngine.playStartupSound();
        }}
        title={
          soundMuted
            ? "Play startup sound"
            : autoplayBlocked
              ? "Click to play startup chime (browser paused autoplay)"
              : "Replay startup chime"
        }
        aria-label="Play startup chime"
        className="absolute top-5 right-5 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.04] text-[11px] text-[#9BA3B0] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
      >
        {soundMuted ? (
          <VolumeX className="h-3.5 w-3.5" />
        ) : (
          <Volume2 className="h-3.5 w-3.5 text-[#E5A235]" />
        )}
        <span>
          {soundMuted
            ? "Sound off"
            : autoplayBlocked
              ? "Tap for chime"
              : "Startup chime"}
        </span>
      </button>
      {/* Subtle breathing ambient glows */}
      <motion.div
        animate={{
          scale: isMorphing ? 1.65 : [1, 1.12, 1],
          opacity: isMorphing ? 0.14 : [0.18, 0.28, 0.2],
        }}
        transition={{
          duration: isMorphing ? 1.1 : 3.8,
          repeat: isMorphing ? 0 : Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute h-96 w-96 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(229,162,53,0.45) 0%, rgba(79,134,232,0.22) 55%, transparent 75%)",
        }}
      />

      {/* Stage 3: Emerging App Workspace Silhouette behind center stack */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: isMorphing ? 1 : 0,
          scale: isMorphing ? 1 : 0.92,
        }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 sm:inset-10 rounded-2xl border border-white/10 bg-[#111419]/60 backdrop-blur-sm overflow-hidden flex shadow-2xl"
      >
        {/* Mock sidebar rail */}
        <div className="hidden sm:flex w-52 border-r border-white/8 bg-[#0E1116]/90 p-4 flex-col gap-3">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/8">
            <span className="h-5 w-5 rounded-md bg-[#E5A235]/80" />
            <span className="h-2.5 w-20 rounded-full bg-white/25" />
          </div>
          {[78, 62, 70, 56, 68].map((w, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -10 }}
              animate={
                isMorphing ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }
              }
              transition={{ delay: 0.1 + idx * 0.07, duration: 0.4 }}
              className="h-6 rounded-lg bg-white/[0.04] flex items-center px-2.5"
            >
              <span
                className="h-2 rounded-full bg-white/15"
                style={{ width: `${w}%` }}
              />
            </motion.div>
          ))}
        </div>

        {/* Mock top bar + card grid */}
        <div className="flex-1 flex flex-col">
          <div className="h-14 border-b border-white/8 px-6 flex items-center justify-between">
            <span className="h-3 w-28 rounded-full bg-white/15" />
            <span className="h-7 w-56 rounded-lg bg-white/[0.05] border border-white/8" />
            <span className="h-7 w-20 rounded-lg bg-[#E5A235]/35" />
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-5 flex-1 items-start">
            {["#4F86E8", "#5EA37A", "#E5A235"].map((c, idx) => (
              <motion.div
                key={c}
                initial={{ opacity: 0, y: 18 }}
                animate={
                  isMorphing ? { opacity: 0.45, y: 0 } : { opacity: 0, y: 18 }
                }
                transition={{ delay: 0.18 + idx * 0.09, duration: 0.55 }}
                className="h-44 rounded-2xl border border-white/10 p-4 flex flex-col gap-2.5"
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
      </motion.div>

      {/* Center Emblem + Wordmark + Progress */}
      <motion.div
        animate={{
          scale: isMorphing ? 0.92 : 1,
          y: isMorphing ? -10 : 0,
        }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center"
      >
        {/* Expanding echo rings */}
        <div className="relative h-32 w-32 flex items-center justify-center mb-7">
          {[0, 1, 2].map((ring) => (
            <motion.span
              key={ring}
              initial={{ scale: 0.65, opacity: 0 }}
              animate={{
                scale: [0.7, 1.85],
                opacity: [0.35, 0],
              }}
              transition={{
                duration: 2.8,
                delay: ring * 0.9,
                repeat: Infinity,
                ease: "easeOut",
              }}
              className="pointer-events-none absolute h-24 w-24 rounded-full border border-[#E5A235]/35"
            />
          ))}

          {/* Fanning stacked note cards */}
          {DECK_CARDS.map((card, index) => (
            <motion.div
              key={card.color}
              initial={{ opacity: 0, y: 34, rotate: 0, scale: 0.75 }}
              animate={
                isMorphing
                  ? {
                      opacity: index === DECK_CARDS.length - 1 ? 1 : 0.9,
                      y: index === 4 ? -2 : 4,
                      x: (index - 2) * 32,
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
                duration: isMorphing ? 0.75 : 0.75,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="absolute h-22 w-17 rounded-xl border border-white/20 shadow-xl"
              style={{
                backgroundColor: card.color,
                zIndex: index + 1,
              }}
            >
              {index === DECK_CARDS.length - 1 && (
                <div className="flex flex-col gap-1.5 p-3 pt-4">
                  {[34, 24, 38, 20].map((width, lineIdx) => (
                    <motion.span
                      key={lineIdx}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        delay: 0.95 + lineIdx * 0.16,
                        duration: 0.4,
                        ease: "easeOut",
                      }}
                      style={{ width: `${width}px`, transformOrigin: "left" }}
                      className="h-1 rounded-full bg-[#1C160B]/55"
                    />
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Brand Wordmark */}
        <motion.h1
          initial={{ opacity: 0, y: 12, letterSpacing: "0.06em" }}
          animate={{ opacity: 1, y: 0, letterSpacing: "-0.02em" }}
          transition={{ delay: 0.55, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="text-3xl sm:text-4xl font-bold text-white"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Echo<span className="text-[#E5A235]">Flow</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0, duration: 0.65 }}
          className="mt-2 text-xs tracking-[0.2em] uppercase text-[#9BA3B0]"
        >
          Powered by Octesy
        </motion.p>

        {/* Smooth 6.2s horizontal progress track */}
        <div className="mt-8 h-1 w-52 overflow-hidden rounded-full bg-white/10">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 6.2, ease: [0.22, 1, 0.36, 1] }}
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
        animate={{ opacity: 0.45 }}
        transition={{ delay: 1.8, duration: 0.6 }}
        className="absolute bottom-6 text-[11px] text-[#9BA3B0]"
      >
        Click anywhere to skip
      </motion.span>
    </motion.div>
  );
}
