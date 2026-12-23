import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileArchive,
  FileText,
  Film,
  Lock,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sun,
  Wifi,
  X,
} from "lucide-react";
import {
  LATEST_RELEASE_CODENAME,
  LATEST_RELEASE_SLIDES,
  LATEST_RELEASE_VERSION,
  LATEST_SOCIAL_CAPTION,
  downloadAllCarouselSlidesZip,
  downloadCarouselPdf,
  downloadSingleCarouselSlide,
  recordReleaseReelWebm,
  type CarouselFormat,
  type CarouselTheme,
} from "../lib/carouselRenderer";
import { PromoVideoStudio } from "./PromoVideoStudio";
import {
  PROMO_TOTAL_DURATION_SEC,
  formatTimecode,
} from "../lib/promoVideoRenderer";

interface ReleaseCarouselModalProps {
  initialTheme?: CarouselTheme;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

/* ------------------------------------------------------------------ */
/* Live Motion-Graphic Scenes (Video-like interactive animations)     */
/* ------------------------------------------------------------------ */

function CoverScene({ accent }: { accent: string }) {
  const folios = [
    { color: "#E06C75", rotate: -20, x: -58, y: 18, delay: 0.1 },
    { color: "#9B7BF7", rotate: -10, x: -29, y: 8, delay: 0.2 },
    { color: "#5EA37A", rotate: 10, x: 29, y: 8, delay: 0.3 },
    { color: "#4F86E8", rotate: 20, x: 58, y: 18, delay: 0.4 },
    { color: "#E5A235", rotate: 0, x: 0, y: -12, delay: 0.5 },
  ];
  return (
    <div className="relative h-64 sm:h-72 w-full flex items-center justify-center overflow-hidden">
      {/* Rotating conic aurora */}
      <motion.div
        animate={{ rotate: 360, scale: [1, 1.15, 1] }}
        transition={{
          rotate: { duration: 18, repeat: Infinity, ease: "linear" },
          scale: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
        }}
        className="pointer-events-none absolute h-72 w-72 rounded-full blur-3xl opacity-45"
        style={{
          background:
            "conic-gradient(from 0deg, #E5A235, #4F86E8, #5EA37A, #9B7BF7, #E5A235)",
        }}
      />
      {/* Counter-rotating orbital rings */}
      <motion.svg
        viewBox="0 0 220 220"
        animate={{ rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute h-60 w-60 opacity-75"
      >
        <circle
          cx="110"
          cy="110"
          r="98"
          fill="none"
          stroke={accent}
          strokeWidth="2"
          strokeDasharray="110 520"
          strokeLinecap="round"
        />
      </motion.svg>
      <motion.svg
        viewBox="0 0 220 220"
        animate={{ rotate: -360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="pointer-events-none absolute h-48 w-48 opacity-55"
      >
        <circle
          cx="110"
          cy="110"
          r="90"
          fill="none"
          stroke="#4F86E8"
          strokeWidth="1.5"
          strokeDasharray="60 160 35 180"
          strokeLinecap="round"
        />
      </motion.svg>

      {/* Fanning Folio Deck */}
      {folios.map((card, i) => (
        <motion.div
          key={card.color}
          initial={{ opacity: 0, y: 60, scale: 0.6, rotate: 0 }}
          animate={{
            opacity: 1,
            x: card.x,
            y: i === 4 ? [card.y, card.y - 8, card.y] : card.y,
            rotate: card.rotate,
            scale: 1,
          }}
          transition={{
            opacity: { delay: card.delay, duration: 0.45 },
            x: {
              delay: card.delay,
              type: "spring",
              stiffness: 180,
              damping: 16,
            },
            rotate: {
              delay: card.delay,
              type: "spring",
              stiffness: 180,
              damping: 16,
            },
            scale: { delay: card.delay, duration: 0.5 },
            y:
              i === 4
                ? {
                    duration: 2.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.8,
                  }
                : { delay: card.delay, duration: 0.55 },
          }}
          className="absolute h-28 w-20 rounded-2xl border border-white/25 shadow-2xl overflow-hidden"
          style={{ backgroundColor: card.color, zIndex: i + 1 }}
        >
          {i === 4 && (
            <>
              <motion.span
                initial={{ x: "-140%" }}
                animate={{ x: "220%" }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  repeatDelay: 2,
                  ease: "easeInOut",
                }}
                className="absolute inset-y-0 w-7 bg-gradient-to-r from-transparent via-white/45 to-transparent skew-x-[-18deg]"
              />
              <div className="p-3 pt-4 flex flex-col gap-1.5">
                {[42, 28, 46, 24].map((w, li) => (
                  <motion.span
                    key={li}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.85 + li * 0.12, duration: 0.35 }}
                    style={{ width: w, transformOrigin: "left" }}
                    className="h-1.5 rounded-full bg-black/50"
                  />
                ))}
              </div>
            </>
          )}
        </motion.div>
      ))}
    </div>
  );
}

function EchoCanvasScene({ isDark }: { isDark: boolean }) {
  const cardBg = isDark
    ? "bg-[#151B26]/95 border-white/15"
    : "bg-white border-black/10";
  return (
    <div
      className="relative h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-black/10 dark:border-white/10"
      style={{
        backgroundImage: isDark
          ? "radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)"
          : "radial-gradient(rgba(17,24,39,0.16) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    >
      {/* Animated arrow connectors & live ink stroke */}
      <svg
        viewBox="0 0 420 260"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <marker
            id="reel-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#E5A235" />
          </marker>
        </defs>
        <motion.path
          d="M 150 86 Q 210 68 255 96"
          fill="none"
          stroke="#E5A235"
          strokeWidth="2.5"
          markerEnd="url(#reel-arrow)"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.65, duration: 0.9, ease: "easeOut" }}
        />
        <motion.path
          d="M 96 126 Q 108 164 152 178"
          fill="none"
          stroke="#5EA37A"
          strokeWidth="2.5"
          markerEnd="url(#reel-arrow)"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 1.0, duration: 0.85, ease: "easeOut" }}
        />
        {/* Freehand glowing ink curve */}
        <motion.path
          d="M 272 192 C 292 162, 322 222, 348 180 C 362 158, 378 198, 392 176"
          fill="none"
          stroke="#4F86E8"
          strokeWidth="3.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 1.4, duration: 1.3, ease: "easeInOut" }}
        />
      </svg>

      {/* Flying sticky cards */}
      <motion.div
        initial={{ opacity: 0, x: -40, y: -15, rotate: -6 }}
        animate={{ opacity: 1, x: 0, y: [0, -4, 0], rotate: -1 }}
        transition={{
          opacity: { delay: 0.15, duration: 0.4 },
          x: { delay: 0.15, type: "spring", stiffness: 180 },
          y: { delay: 0.6, duration: 3.4, repeat: Infinity, ease: "easeInOut" },
        }}
        className={`absolute left-5 top-7 w-32 rounded-xl border p-2.5 shadow-xl ${cardBg}`}
      >
        <div className="h-1 w-full rounded-full bg-amber-500 mb-2" />
        <div className="text-[11px] font-bold">Core Vision</div>
        <div className="text-[9.5px] opacity-65 mt-0.5 leading-snug">
          Spatial notes linked visually
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 40, y: -10, rotate: 5 }}
        animate={{ opacity: 1, x: 0, y: [0, 5, 0], rotate: 1.5 }}
        transition={{
          opacity: { delay: 0.35, duration: 0.4 },
          x: { delay: 0.35, type: "spring", stiffness: 180 },
          y: { delay: 0.9, duration: 3.8, repeat: Infinity, ease: "easeInOut" },
        }}
        className={`absolute right-5 top-12 w-36 rounded-xl border p-2.5 shadow-xl ${cardBg}`}
      >
        <div className="h-1 w-full rounded-full bg-sky-500 mb-2" />
        <div className="text-[11px] font-bold">Live Note Card</div>
        <div className="text-[9.5px] opacity-65 mt-0.5 leading-snug">
          Opens straight inside Editor ↗
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, type: "spring", stiffness: 190 }}
        className={`absolute left-16 bottom-8 w-36 rounded-xl border p-2.5 shadow-xl flex items-center gap-2 ${cardBg}`}
      >
        <motion.span
          animate={{ scale: [1, 1.25, 1] }}
          transition={{ delay: 1.5, duration: 0.5 }}
          className="h-3.5 w-3.5 rounded bg-emerald-500 text-white text-[9px] flex items-center justify-center shrink-0"
        >
          ✓
        </motion.span>
        <span className="text-[10.5px] font-semibold">Export PNG Board</span>
      </motion.div>
    </div>
  );
}

function BlockStudioScene({ isDark }: { isDark: boolean }) {
  const [dbMode, setDbMode] = useState<"table" | "board" | "gallery">("table");
  useEffect(() => {
    const order: Array<"table" | "board" | "gallery"> = [
      "table",
      "board",
      "gallery",
    ];
    let idx = 0;
    const t = window.setInterval(() => {
      idx = (idx + 1) % order.length;
      setDbMode(order[idx]);
    }, 1850);
    return () => window.clearInterval(t);
  }, []);

  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";

  return (
    <div className="relative h-64 sm:h-72 w-full flex flex-col justify-center gap-2.5 px-1">
      {/* Animated Slash Command Bar */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className={`rounded-xl border px-3 py-2 flex items-center justify-between shadow-lg ${surface}`}
      >
        <span className="font-mono text-xs flex items-center gap-1.5">
          <span className="text-violet-400 font-bold">/database</span>
          <motion.span
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.9, repeat: Infinity }}
            className="inline-block h-3.5 w-0.5 bg-violet-400"
          />
        </span>
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/5 dark:bg-white/5">
          {(["table", "board", "gallery"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setDbMode(m)}
              className={`relative px-2 py-0.5 rounded text-[10px] font-semibold capitalize cursor-pointer ${
                dbMode === m ? "text-white" : "opacity-55"
              }`}
            >
              {dbMode === m && (
                <motion.span
                  layoutId="reel-db-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  className="absolute inset-0 rounded bg-violet-500"
                />
              )}
              <span className="relative z-10">{m}</span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Morphing Inline Database Preview */}
      <div
        className={`rounded-2xl border p-3.5 h-44 shadow-xl overflow-hidden ${surface}`}
      >
        <AnimatePresence mode="wait">
          {dbMode === "table" && (
            <motion.div
              key="table"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
              className="space-y-2"
            >
              {[
                ["Launch Brief", "In Progress", "#E5A235"],
                ["QA Offline Sync", "Done", "#5EA37A"],
                ["Canvas Gestures", "To Do", "#4F86E8"],
              ].map(([title, st, c], idx) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.08 }}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/[0.03] dark:bg-white/[0.04] text-xs"
                >
                  <span className="font-medium">{title}</span>
                  <span
                    className="text-[10px] font-semibold"
                    style={{ color: c }}
                  >
                    ● {st}
                  </span>
                </motion.div>
              ))}
            </motion.div>
          )}
          {dbMode === "board" && (
            <motion.div
              key="board"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
              className="grid grid-cols-3 gap-2 h-full"
            >
              {[
                ["To Do", "#4F86E8", "Canvas Gestures"],
                ["Doing", "#E5A235", "Launch Brief"],
                ["Done", "#5EA37A", "QA Sync"],
              ].map(([col, c, item]) => (
                <div
                  key={col}
                  className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] p-2 space-y-2"
                >
                  <div className="text-[10px] font-bold" style={{ color: c }}>
                    {col}
                  </div>
                  <div className="rounded-lg border border-black/10 dark:border-white/10 bg-white/80 dark:bg-black/25 p-2 text-[10px] font-medium">
                    {item}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
          {dbMode === "gallery" && (
            <motion.div
              key="gallery"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
              className="grid grid-cols-3 gap-2.5 h-full"
            >
              {["#4F86E8", "#9B7BF7", "#5EA37A"].map((c, idx) => (
                <motion.div
                  key={c}
                  initial={{ scale: 0.88 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: idx * 0.06 }}
                  className="rounded-xl border border-black/10 dark:border-white/10 p-2.5 flex flex-col justify-between"
                  style={{ backgroundColor: `${c}1F` }}
                >
                  <div
                    className="h-2 w-10 rounded-full"
                    style={{ backgroundColor: c }}
                  />
                  <div className="text-[10.5px] font-bold">Page {idx + 1}</div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function SmartViewsReviewScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div className="relative h-64 sm:h-72 w-full grid grid-cols-12 items-center gap-3">
      {/* Sweeping Review Ring */}
      <div
        className={`col-span-5 h-52 rounded-2xl border p-4 flex flex-col items-center justify-center shadow-lg ${surface}`}
      >
        <div className="relative h-28 w-28 flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="rgba(128,128,128,0.18)"
              strokeWidth="10"
            />
            <motion.circle
              cx="60"
              cy="60"
              r="48"
              fill="none"
              stroke="#5EA37A"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 48}
              initial={{ strokeDashoffset: 2 * Math.PI * 48 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 48 * 0.06 }}
              transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <motion.span
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            className="absolute text-2xl font-extrabold tabular-nums"
          >
            94%
          </motion.span>
        </div>
        <span className="mt-2 text-[10.5px] font-semibold opacity-70">
          Weekly Review
        </span>
      </div>

      {/* Snapping AND/OR Query Rules */}
      <div className="col-span-7 space-y-2">
        {[
          { text: "folder = Studio", color: "#E5A235", delay: 0.15 },
          { text: "AND updated ≤ 7 days", color: "#4F86E8", delay: 0.4 },
          { text: "AND tag = @desk", color: "#9B7BF7", delay: 0.65 },
          { text: "✓ Saved to Journal Note", color: "#5EA37A", delay: 1.1 },
        ].map((item) => (
          <motion.div
            key={item.text}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              delay: item.delay,
              type: "spring",
              stiffness: 220,
              damping: 20,
            }}
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between shadow-sm ${surface}`}
          >
            <span className="truncate">{item.text}</span>
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: item.color }}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function HabitsMosaicScene({ isDark }: { isDark: boolean }) {
  const cols = 16;
  const rows = 7;
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div
      className={`relative h-64 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between shadow-xl ${surface}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          <span className="text-rose-400">Daily</span>
          <span className="opacity-35">·</span>
          <span>4× / week</span>
          <span className="opacity-35">·</span>
          <span>M·W·F</span>
        </div>
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 2.2, repeat: Infinity }}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-400"
        >
          <Snowflake className="h-3.5 w-3.5" />
          <span>3 Rest Tokens</span>
        </motion.div>
      </div>

      {/* Animated Annual Habit Mosaic Wave */}
      <div className="grid grid-flow-col gap-1.5 justify-center my-auto">
        {Array.from({ length: cols }).map((_, c) => (
          <div key={c} className="grid gap-1.5">
            {Array.from({ length: rows }).map((__, r) => {
              const isFreeze = c === 10 && r === 2;
              const strength = ((c * 3 + r * 5) % 4) + 1;
              const bg = isFreeze
                ? "#38BDF8"
                : strength === 4
                  ? "#E06C75"
                  : strength === 3
                    ? "rgba(224,108,117,0.68)"
                    : strength === 2
                      ? "rgba(224,108,117,0.34)"
                      : isDark
                        ? "rgba(255,255,255,0.08)"
                        : "rgba(17,24,39,0.08)";
              return (
                <motion.span
                  key={r}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: [0, 1.18, 1], opacity: 1 }}
                  transition={{ delay: (c + r) * 0.045, duration: 0.45 }}
                  style={{ backgroundColor: bg }}
                  className="h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-[4px]"
                />
              );
            })}
          </div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="text-[11px] opacity-65 text-center"
      >
        53-Week Annual Habit Mosaic · Tap any cell for a micro-log note
      </motion.div>
    </div>
  );
}

function FormulasRecallScene({ isDark }: { isDark: boolean }) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const t = window.setInterval(() => setRevealed((v) => !v), 2100);
    return () => window.clearInterval(t);
  }, []);
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div className="relative h-64 sm:h-72 w-full flex flex-col justify-between gap-2.5">
      {/* Live Formula Bar */}
      <div
        className={`rounded-2xl border p-3.5 shadow-lg space-y-2 ${surface}`}
      >
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-teal-400 font-bold">fx =SUM(B2:B4)</span>
          <motion.span
            key={revealed ? "sum" : "raw"}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm font-extrabold text-amber-400 tabular-nums"
          >
            $1,480.00
          </motion.span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[10px] opacity-75">
          <div className="rounded-lg bg-black/[0.04] dark:bg-white/[0.05] px-2 py-1.5">
            Hosting · $240
          </div>
          <div className="rounded-lg bg-black/[0.04] dark:bg-white/[0.05] px-2 py-1.5">
            Design · $480
          </div>
          <div className="rounded-lg bg-black/[0.04] dark:bg-white/[0.05] px-2 py-1.5">
            Studio · $760
          </div>
        </div>
      </div>

      {/* Flipping Cloze Card */}
      <motion.div
        animate={{ rotateX: revealed ? 6 : 0, scale: revealed ? 1.02 : 1 }}
        transition={{ duration: 0.45, type: "spring" }}
        onClick={() => setRevealed((v) => !v)}
        className={`rounded-2xl border p-3.5 text-center shadow-lg cursor-pointer ${surface}`}
      >
        <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-400 mb-1">
          Cloze Deletion · Tap to Peek
        </div>
        <div className="text-xs sm:text-sm font-medium">
          Spaced repetition uses{" "}
          <span
            className={`px-2 py-0.5 rounded font-bold transition-colors ${
              revealed
                ? "bg-teal-500/20 text-teal-400"
                : "bg-black/15 dark:bg-white/15 text-transparent"
            }`}
          >
            SM-2 intervals
          </span>{" "}
          to lock memory.
        </div>
      </motion.div>

      {/* Rising 30-Day Review Load Bars */}
      <div
        className={`rounded-xl border px-3 py-2 flex items-end justify-between gap-1 h-16 ${surface}`}
      >
        {[28, 52, 85, 62, 44, 72, 35, 90, 48, 66, 30, 58, 76, 42, 60].map(
          (pct, i) => (
            <motion.span
              key={i}
              initial={{ height: 4 }}
              animate={{ height: `${pct}%` }}
              transition={{ delay: i * 0.05, duration: 0.5, type: "spring" }}
              className="flex-1 rounded-t bg-teal-400/80"
            />
          ),
        )}
      </div>
    </div>
  );
}

function BinauralLanThemesScene({ isDark }: { isDark: boolean }) {
  const themes = [
    "#E5A235",
    "#7AA2F7",
    "#5E81AC",
    "#C07A3D",
    "#73B37E",
    "#9B7BF7",
    "#E06C75",
    "#3CA6A6",
    "#4F86E8",
  ];
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div
      className={`relative h-64 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between overflow-hidden shadow-xl ${surface}`}
    >
      <div className="flex items-center justify-between gap-3 my-auto">
        {/* Breathing Binaural Chronograph */}
        <div className="relative h-28 w-28 flex items-center justify-center shrink-0">
          {[0, 1].map((ring) => (
            <motion.span
              key={ring}
              animate={{ scale: [0.85, 1.38], opacity: [0.45, 0] }}
              transition={{
                duration: 2.2,
                delay: ring * 1.1,
                repeat: Infinity,
                ease: "easeOut",
              }}
              className="absolute h-20 w-20 rounded-full border-2 border-amber-400/60"
            />
          ))}
          <div className="relative z-10 h-20 w-20 rounded-full border-2 border-amber-400 flex flex-col items-center justify-center bg-black/20">
            <span className="text-sm font-extrabold tabular-nums">25:00</span>
            <span className="text-[9px] text-amber-400 font-semibold">
              10Hz Alpha
            </span>
          </div>
        </div>

        {/* LAN Peer Sync + Duress PIN cards */}
        <div className="flex-1 space-y-2.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Wifi className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="truncate">
              LAN Room ·{" "}
              <span className="font-mono text-amber-400">E7K4M9</span>
            </span>
          </div>
          <div className="relative h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <motion.div
              animate={{ x: ["-100%", "200%"] }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
            />
          </div>
          <div className="flex items-center gap-2 text-[11px] opacity-80">
            <Lock className="h-3.5 w-3.5 text-rose-400 shrink-0" />
            <span>Duress PIN · 3-Way Conflict Resolver</span>
          </div>
        </div>
      </div>

      {/* 9 Studio Themes Animated Strip */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-center justify-center gap-2">
          {themes.map((hex, i) => (
            <motion.span
              key={hex}
              initial={{ scale: 0, y: 10 }}
              animate={{ scale: 1, y: [0, -4, 0] }}
              transition={{
                scale: { delay: i * 0.06, duration: 0.35 },
                y: {
                  delay: 0.6 + i * 0.1,
                  duration: 2.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                },
              }}
              style={{ backgroundColor: hex }}
              className="h-5 w-5 rounded-full ring-2 ring-white/25 shadow-md"
            />
          ))}
        </div>
        <span className="text-[10.5px] opacity-65">
          9 Studio Themes · Newsreader &amp; Literata · Custom Startup Sounds
        </span>
      </div>
    </div>
  );
}

function EchoChatbotReelScene({ isDark }: { isDark: boolean }) {
  const [engine, setEngine] = useState<"gemini" | "ollama">("gemini");
  useEffect(() => {
    const t = window.setInterval(
      () => setEngine((e) => (e === "gemini" ? "ollama" : "gemini")),
      2400,
    );
    return () => window.clearInterval(t);
  }, []);
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div
      className={`relative h-64 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between shadow-xl ${surface}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono font-bold text-sky-400">
          Ctrl+J · EchoChatbot
        </span>
        <div className="flex gap-1 p-0.5 rounded-lg bg-black/5 dark:bg-white/6 text-[10px] font-bold">
          <span
            className={`px-2 py-0.5 rounded ${engine === "gemini" ? "bg-sky-500 text-black" : "opacity-55"}`}
          >
            Gemini
          </span>
          <span
            className={`px-2 py-0.5 rounded ${engine === "ollama" ? "bg-emerald-500 text-black" : "opacity-55"}`}
          >
            Ollama
          </span>
        </div>
      </div>
      <div className="space-y-2.5 my-auto">
        <div className="ml-auto max-w-[82%] rounded-xl bg-amber-500/18 border border-amber-500/35 px-3 py-2 text-[11px] font-medium">
          Summarize my exam notes in বাংলা
        </div>
        <motion.div
          key={engine}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-[92%] rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/10 p-3 space-y-1.5"
        >
          <div className="text-[11px] leading-snug">
            3 key takeaways from{" "}
            <span className="text-sky-400 font-mono">[[BCS Economics]]</span>{" "}
            &amp; <span className="text-sky-400 font-mono">[[Macro]]</span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[9.5px] font-bold">
            {["Insert", "Task", "Flashcards", "Save"].map((a) => (
              <span
                key={a}
                className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400"
              >
                {a}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
      <div className="text-[10.5px] opacity-60 text-center">
        16 Deep Think presets · AES-encrypted notes excluded automatically
      </div>
    </div>
  );
}

function DailyBriefVoiceReelScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div className="relative h-64 sm:h-72 w-full flex flex-col justify-between gap-2.5">
      <div className="grid grid-cols-3 gap-2">
        {[
          ["4", "Tasks Due", "#F59E0B"],
          ["12", "Due Cards", "#3CA6A6"],
          ["3/4", "Habits", "#5EA37A"],
        ].map(([val, lbl, c], i) => (
          <motion.div
            key={lbl}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`rounded-2xl border p-3 text-center shadow-lg ${surface}`}
          >
            <div className="text-2xl font-extrabold" style={{ color: c }}>
              {val}
            </div>
            <div className="text-[10.5px] opacity-70 mt-0.5">{lbl}</div>
          </motion.div>
        ))}
      </div>
      <div
        className={`rounded-2xl border p-4 flex-1 flex flex-col items-center justify-center gap-3 shadow-xl ${surface}`}
      >
        <div className="flex items-center justify-center gap-1.5 h-16">
          {[32, 64, 42, 85, 50, 96, 38, 72, 60, 90, 44, 68, 36].map((h, i) => (
            <motion.span
              key={i}
              animate={{
                height: [
                  `${Math.max(18, h * 0.45)}%`,
                  `${h}%`,
                  `${Math.max(20, h * 0.5)}%`,
                ],
              }}
              transition={{
                duration: 1.2,
                delay: i * 0.08,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="w-2 rounded-full bg-amber-400"
            />
          ))}
        </div>
        <div className="text-[11px] font-semibold opacity-80">
          Voice Note → Transcript → Flashcards &amp; Tasks
        </div>
      </div>
    </div>
  );
}

function StarterPacksGraphReelScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div className="relative h-64 sm:h-72 w-full grid grid-cols-12 gap-3 items-center">
      <div className="col-span-6 space-y-2">
        {[
          ["BCS & University", "#E5A235"],
          ["MBBS Clinical Vault", "#E06C75"],
          ["Freelancer Client OS", "#4F86E8"],
          ["Indie Founder Kit", "#5EA37A"],
        ].map(([lbl, c], i) => (
          <motion.div
            key={lbl}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`rounded-xl border px-3 py-2 text-[11px] font-bold flex items-center gap-2 ${surface}`}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: c }}
            />
            <span className="truncate">{lbl}</span>
          </motion.div>
        ))}
      </div>
      <div
        className={`col-span-6 h-52 rounded-2xl border relative overflow-hidden p-3 flex flex-col justify-end ${surface}`}
      >
        <svg viewBox="0 0 180 140" className="absolute inset-0 w-full h-full">
          <line
            x1="60"
            y1="50"
            x2="132"
            y2="38"
            stroke="#9B7BF7"
            strokeWidth="2.5"
          />
          <line
            x1="60"
            y1="50"
            x2="124"
            y2="96"
            stroke="#5EA37A"
            strokeWidth="2.5"
          />
          <line
            x1="60"
            y1="50"
            x2="46"
            y2="104"
            stroke="#E5A235"
            strokeWidth="2.5"
            strokeDasharray="5 5"
          />
          <circle cx="60" cy="50" r="14" fill="#9B7BF7" />
          <circle cx="132" cy="38" r="10" fill="#4F86E8" />
          <circle cx="124" cy="96" r="11" fill="#5EA37A" />
          <circle cx="46" cy="104" r="11" fill="#E06C75" />
        </svg>
        <div className="relative z-10 text-[10px] font-bold text-amber-400 text-center">
          Orphan Found · 1-Click [[Link]]
        </div>
      </div>
    </div>
  );
}

function ProKeysSecurityReelScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div
      className={`relative h-64 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between shadow-xl ${surface}`}
    >
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-1">
        <div className="font-mono text-xs font-extrabold text-amber-400">
          EFP1.ED25519.VERIFIED ✓
        </div>
        <div className="text-[11px] opacity-80">
          Zero-login offline license · bKash · Nagad · Rocket · Card
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center text-[10.5px] font-bold">
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-2.5 flex flex-col items-center gap-1">
          <Lock className="h-4 w-4 text-emerald-400" />
          <span>AES-256 &amp; PIN</span>
        </div>
        <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-2.5 flex flex-col items-center gap-1">
          <Wifi className="h-4 w-4 text-sky-400" />
          <span>LAN Peer Sync</span>
        </div>
        <div className="rounded-xl border border-violet-500/35 bg-violet-500/10 p-2.5 flex flex-col items-center gap-1">
          <Snowflake className="h-4 w-4 text-violet-400" />
          <span>In-App Updates</span>
        </div>
      </div>
      <div className="text-[10.5px] text-center opacity-70">
        Windows Desktop &amp; Web PWA Live ·{" "}
        <span className="text-amber-400 font-semibold">
          Android App: Upcoming
        </span>
      </div>
    </div>
  );
}

function SlideAnimatedStage({
  index,
  isDark,
  accent,
}: {
  index: number;
  isDark: boolean;
  accent: string;
}) {
  switch (index) {
    case 0:
      return <CoverScene accent={accent} />;
    case 1:
      return <EchoChatbotReelScene isDark={isDark} />;
    case 2:
      return <DailyBriefVoiceReelScene isDark={isDark} />;
    case 3:
      return <StarterPacksGraphReelScene isDark={isDark} />;
    case 4:
      return <EchoCanvasScene isDark={isDark} />;
    case 5:
      return <SmartViewsReviewScene isDark={isDark} />;
    case 6:
      return <HabitsMosaicScene isDark={isDark} />;
    default:
      return <ProKeysSecurityReelScene isDark={isDark} />;
  }
}

/* ------------------------------------------------------------------ */
/* Main Release Reel Modal                                            */
/* ------------------------------------------------------------------ */

export function ReleaseCarouselModal({
  initialTheme = "dark",
  onClose,
  onNotify,
}: ReleaseCarouselModalProps) {
  const [studioTab, setStudioTab] = useState<"video" | "reel">("video");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0); // 0..1 inside active slide
  const [format, setFormat] = useState<CarouselFormat>("portrait");
  const [slideTheme, setSlideTheme] = useState<CarouselTheme>(initialTheme);
  const [exporting, setExporting] = useState<
    "png" | "zip" | "pdf" | "video" | null
  >(null);
  const [videoPct, setVideoPct] = useState(0);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const slides = LATEST_RELEASE_SLIDES;
  const activeSlide = slides[activeIndex] ?? slides[0];
  const isDarkSlide = slideTheme === "dark";

  // Auto-playing story reel engine
  useEffect(() => {
    if (studioTab !== "reel" || !isPlaying) return;
    const duration = activeSlide.durationMs || 6500;
    const startTime = performance.now() - progress * duration;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const pct = Math.min(1, elapsed / duration);
      setProgress(pct);
      if (pct >= 1) {
        setProgress(0);
        setActiveIndex((prev) => (prev + 1) % slides.length);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    studioTab,
    activeIndex,
    isPlaying,
    activeSlide.durationMs,
    slides.length,
  ]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (studioTab !== "reel") return;
      if (e.key === "ArrowRight") {
        setProgress(0);
        setActiveIndex((i) => (i + 1) % slides.length);
      } else if (e.key === "ArrowLeft") {
        setProgress(0);
        setActiveIndex((i) => (i - 1 + slides.length) % slides.length);
      } else if (e.key === " ") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, studioTab, slides.length]);

  const jumpTo = (idx: number) => {
    setProgress(0);
    setActiveIndex(idx);
  };

  const handleDownloadPng = async () => {
    setExporting("png");
    try {
      await downloadSingleCarouselSlide(activeIndex, format, slideTheme);
      onNotify(
        `Saved Slide 0${activeIndex + 1} (v${LATEST_RELEASE_VERSION}) PNG.`,
      );
    } catch {
      onNotify("Could not export slide PNG.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadZip = async () => {
    setExporting("zip");
    try {
      await downloadAllCarouselSlidesZip(format, slideTheme);
      onNotify(
        `Downloaded all ${slides.length} v${LATEST_RELEASE_VERSION} slides + caption (ZIP).`,
      );
    } catch {
      onNotify("Could not export ZIP bundle.");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    setExporting("pdf");
    try {
      await downloadCarouselPdf(format, slideTheme);
      onNotify(
        `Downloaded ${slides.length}-page v${LATEST_RELEASE_VERSION} PDF carousel.`,
      );
    } catch {
      onNotify("Could not export PDF carousel.");
    } finally {
      setExporting(null);
    }
  };

  const handleExportVideo = async () => {
    setExporting("video");
    setVideoPct(0);
    try {
      await recordReleaseReelWebm(format, slideTheme, setVideoPct);
      onNotify(
        `Saved animated v${LATEST_RELEASE_VERSION} Release Reel (.webm).`,
      );
    } catch {
      onNotify("Video recording unavailable in this browser.");
    } finally {
      setExporting(null);
      setVideoPct(0);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(LATEST_SOCIAL_CAPTION);
      setCopiedCaption(true);
      onNotify(`v${LATEST_RELEASE_VERSION} launch caption copied.`);
      window.setTimeout(() => setCopiedCaption(false), 1800);
    } catch {
      onNotify("Clipboard unavailable in this browser context.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-5"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[93vh] rounded-2xl border border-white/12 bg-white dark:bg-[#0D1016] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt="EchoFlow"
              className="h-8 w-8 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <h2
                className="text-sm sm:text-base font-bold tracking-tight truncate"
                style={{ fontFamily: "var(--font-display)" }}
              >
                EchoFlow v{LATEST_RELEASE_VERSION} — Interactive Release Reel
              </h2>
              <p className="text-[11px] opacity-65 truncate">
                {LATEST_RELEASE_CODENAME}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
              <button
                type="button"
                onClick={() => setStudioTab("video")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  studioTab === "video"
                    ? "bg-(--echo-accent) text-(--echo-accent-fg)"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                Sales Video ({formatTimecode(PROMO_TOTAL_DURATION_SEC)})
              </button>
              <button
                type="button"
                onClick={() => setStudioTab("reel")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  studioTab === "reel"
                    ? "bg-(--echo-accent) text-(--echo-accent-fg)"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                {slides.length}-Slide Reel
              </button>
            </div>
            {studioTab === "reel" && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setFormat((f) => (f === "portrait" ? "square" : "portrait"))
                  }
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap"
                >
                  {format === "portrait" ? "4:5 Export" : "1:1 Export"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideTheme((t) => (t === "dark" ? "light" : "dark"))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap"
                >
                  {isDarkSlide ? (
                    <Moon className="h-3.5 w-3.5" />
                  ) : (
                    <Sun className="h-3.5 w-3.5" />
                  )}
                  {isDarkSlide ? "Dark" : "Light"}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close release reel"
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {studioTab === "video" ? (
          <PromoVideoStudio onNotify={onNotify} />
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto">
            {/* Cinematic Animated Reel Stage */}
            <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col gap-3 border-b lg:border-b-0 lg:border-r border-black/8 dark:border-white/10">
              <div
                className={`relative rounded-2xl border overflow-hidden p-5 sm:p-6 flex flex-col justify-between min-h-[430px] shadow-2xl transition-colors duration-500 ${
                  isDarkSlide
                    ? "bg-[#090B0F] text-[#F5F7FA] border-white/12"
                    : "bg-[#F8F6F1] text-[#14161A] border-black/12"
                }`}
              >
                {/* Soft reactive radial aurora behind scene */}
                <motion.div
                  key={`aura-${activeIndex}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isDarkSlide ? 0.32 : 0.2 }}
                  transition={{ duration: 0.6 }}
                  className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-3xl"
                  style={{ backgroundColor: activeSlide.accentHex }}
                />

                {/* Top Story Progress Bars */}
                <div className="relative z-10 flex items-center gap-1.5 mb-4">
                  {slides.map((s) => {
                    const fill =
                      s.index < activeIndex
                        ? 100
                        : s.index === activeIndex
                          ? Math.round(progress * 100)
                          : 0;
                    return (
                      <button
                        key={s.slug}
                        type="button"
                        onClick={() => jumpTo(s.index)}
                        aria-label={`Jump to slide ${s.index + 1}`}
                        className="flex-1 h-1.5 rounded-full bg-current/15 overflow-hidden cursor-pointer"
                      >
                        <div
                          className="h-full rounded-full transition-[width] duration-75"
                          style={{
                            width: `${fill}%`,
                            backgroundColor: activeSlide.accentHex,
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Animated Title + Live Scene */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide.slug}
                    initial={{ opacity: 0, y: 14, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.985 }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className="relative z-10 flex-1 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div
                        className="text-[10.5px] font-bold uppercase tracking-[0.14em]"
                        style={{ color: activeSlide.accentHex }}
                      >
                        0{activeIndex + 1} / 0{slides.length} ·{" "}
                        {activeSlide.tag}
                      </div>
                      <h3
                        className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 leading-tight"
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {activeSlide.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] opacity-75 mt-1.5 leading-relaxed">
                        {activeSlide.subtitle}
                      </p>
                    </div>

                    {/* Unique Video-like Motion Graphic Visual */}
                    <SlideAnimatedStage
                      index={activeIndex}
                      isDark={isDarkSlide}
                      accent={activeSlide.accentHex}
                    />

                    {/* Highlight Tags */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {activeSlide.highlights.map((h) => (
                          <span
                            key={h}
                            className="text-[10.5px] font-semibold px-2.5 py-1 rounded-lg"
                            style={{
                              backgroundColor: `${activeSlide.accentHex}22`,
                              color: isDarkSlide ? "#F5F7FA" : "#14161A",
                            }}
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                      <span className="text-[10px] font-mono opacity-55">
                        EchoFlow v{LATEST_RELEASE_VERSION}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Playback Transport Bar */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      jumpTo((activeIndex - 1 + slides.length) % slides.length)
                    }
                    aria-label="Previous slide"
                    className="p-2 rounded-xl border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: activeSlide.accentHex,
                      color: "#111318",
                    }}
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    {isPlaying ? "Pause Reel" : "Play Reel"}
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpTo((activeIndex + 1) % slides.length)}
                    aria-label="Next slide"
                    className="p-2 rounded-xl border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    jumpTo(0);
                    setIsPlaying(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay</span>
                </button>
              </div>
            </div>

            {/* Right Rail: Chapter List + Exports */}
            <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-60 px-1">
                  Chapters · v{LATEST_RELEASE_VERSION}
                </div>
                <div className="divide-y divide-black/6 dark:divide-white/6 rounded-xl border border-black/8 dark:border-white/10 overflow-hidden">
                  {slides.map((s) => {
                    const selected = s.index === activeIndex;
                    return (
                      <button
                        key={s.slug}
                        type="button"
                        onClick={() => jumpTo(s.index)}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? "bg-amber-500/12"
                            : "hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: s.accentHex,
                            opacity: selected ? 1 : 0.4,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-xs truncate ${selected ? "font-bold" : "font-medium"}`}
                          >
                            {s.title}
                          </div>
                          <div className="text-[10.5px] opacity-55 truncate">
                            {s.tag}
                          </div>
                        </div>
                        <span className="font-mono text-[10.5px] opacity-50 tabular-nums">
                          0{s.index + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Export Controls */}
              <div className="space-y-2 pt-3 border-t border-black/8 dark:border-white/10">
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => void handleExportVideo()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Film className="h-4 w-4" />
                  {exporting === "video"
                    ? `Recording Animated Reel… ${videoPct}%`
                    : `Export Animated Video (.webm)`}
                </button>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={exporting !== null}
                    onClick={() => void handleDownloadZip()}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-[11px] font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileArchive className="h-3.5 w-3.5" />
                    {exporting === "zip" ? "Saving…" : "ZIP"}
                  </button>
                  <button
                    type="button"
                    disabled={exporting !== null}
                    onClick={() => void handleDownloadPng()}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-[11px] font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {exporting === "png" ? "Saving…" : "PNG"}
                  </button>
                  <button
                    type="button"
                    disabled={exporting !== null}
                    onClick={() => void handleDownloadPdf()}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-[11px] font-semibold border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    {exporting === "pdf" ? "Saving…" : "PDF"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyCaption()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium opacity-75 hover:opacity-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] cursor-pointer whitespace-nowrap"
                >
                  {copiedCaption ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedCaption
                    ? `Copied v${LATEST_RELEASE_VERSION} Caption`
                    : `Copy v${LATEST_RELEASE_VERSION} Post Caption`}
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
