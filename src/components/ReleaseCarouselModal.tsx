import { useEffect, useRef, useState } from "react";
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
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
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
  pickBestVideoRecorderFormat,
  recordReleaseReelVideo,
  renderEchoLoaderFrame,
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

function RecapStudiosScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  const cards = [
    { label: "Bento Dashboard", value: "Drag & Drop", color: "#F59E0B" },
    { label: "Prayer & Tasbih", value: "5/5 · 108", color: "#10B981" },
    { label: "Student Study Hub", value: "GPA · Exams", color: "#8B5CF6" },
    { label: "16-Sound Studio", value: "Dawn · Harp", color: "#06B6D4" },
  ];
  return (
    <div className="relative h-56 sm:h-72 w-full grid grid-cols-2 gap-2.5 content-center">
      {cards.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ opacity: 0, y: 12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: i * 0.08, type: "spring", stiffness: 220 }}
          className={`rounded-2xl border p-3.5 shadow-lg flex flex-col justify-between gap-2 ${surface}`}
        >
          <span
            className="h-2 w-8 rounded-full"
            style={{ backgroundColor: c.color }}
          />
          <div>
            <div className="text-sm font-extrabold" style={{ color: c.color }}>
              {c.value}
            </div>
            <div className="text-[11px] opacity-75 mt-0.5">{c.label}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function LivingBackgroundsScene({ isDark }: { isDark: boolean }) {
  const swatches = [
    { name: "Aurora", grad: "from-cyan-400 via-sky-500 to-indigo-600" },
    { name: "Ocean", grad: "from-blue-500 via-teal-400 to-emerald-500" },
    { name: "Botanical", grad: "from-emerald-400 via-green-500 to-teal-700" },
    { name: "Sunset", grad: "from-amber-400 via-orange-500 to-rose-500" },
    { name: "Starlight", grad: "from-indigo-500 via-violet-500 to-slate-900" },
    { name: "Ember", grad: "from-orange-500 via-amber-600 to-stone-900" },
  ];
  return (
    <div className="relative h-56 sm:h-72 w-full grid grid-cols-3 gap-2.5 content-center">
      {swatches.map((s, i) => (
        <motion.div
          key={s.name}
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1, y: [0, i % 2 === 0 ? -3 : 3, 0] }}
          transition={{
            opacity: { delay: i * 0.06 },
            scale: { delay: i * 0.06, type: "spring" },
            y: { duration: 3 + i * 0.3, repeat: Infinity, ease: "easeInOut" },
          }}
          className={`h-24 sm:h-28 rounded-2xl bg-gradient-to-br ${s.grad} p-2.5 flex items-end shadow-lg border border-white/20`}
        >
          <span className="text-[11px] font-bold text-white drop-shadow">
            {s.name}
          </span>
        </motion.div>
      ))}
      <div
        className={`col-span-3 text-center text-[10.5px] font-semibold ${isDark ? "text-sky-300" : "text-sky-700"}`}
      >
        + Paper Glow · 60fps Canvas · Intensity Slider · Welcome Picker
      </div>
    </div>
  );
}

function SolarSyncScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  const phases = [
    { label: "Fajr", scene: "Aurora Dawn", color: "#38BDF8" },
    { label: "Dhuhr", scene: "Ocean Silk", color: "#0EA5E9" },
    { label: "Maghrib", scene: "Sunset Horizon", color: "#F59E0B" },
    { label: "Isha", scene: "Starlight / Ember", color: "#8B5CF6" },
  ];
  return (
    <div
      className={`relative h-56 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between shadow-xl overflow-hidden ${surface}`}
    >
      <div className="relative flex-1 flex items-center justify-center">
        <svg viewBox="0 0 260 120" className="w-full max-w-[300px] h-auto">
          <path
            d="M 20 105 A 110 95 0 0 1 240 105"
            fill="none"
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />
          <motion.circle
            cx="130"
            cy="22"
            r="11"
            fill="#FBBF24"
            animate={{ scale: [1, 1.18, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          />
        </svg>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {phases.map((p) => (
          <div
            key={p.label}
            className="rounded-xl p-2 text-center border border-white/10"
            style={{ backgroundColor: `${p.color}20` }}
          >
            <div
              className="text-[11px] font-extrabold"
              style={{ color: p.color }}
            >
              {p.label}
            </div>
            <div className="text-[9.5px] opacity-80 truncate">{p.scene}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CoversIconsScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  const banners = [
    "from-amber-400 to-rose-500",
    "from-sky-400 to-indigo-500",
    "from-emerald-400 to-teal-600",
  ];
  const glyphs = ["✦", "◈", "☾", "⌘", "❋", "◎", "⚑", "❖"];
  return (
    <div
      className={`relative h-56 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between gap-3 shadow-xl ${surface}`}
    >
      <div className="grid grid-cols-3 gap-2">
        {banners.map((g, i) => (
          <motion.div
            key={g}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`h-20 rounded-xl bg-gradient-to-br ${g} p-2 flex items-end shadow-md`}
          >
            <span className="h-6 w-6 rounded-lg bg-white/90 text-[#14161A] text-xs font-black flex items-center justify-center shadow">
              {glyphs[i]}
            </span>
          </motion.div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        {glyphs.map((g, i) => (
          <motion.span
            key={g}
            animate={{ y: [0, -3, 0] }}
            transition={{ delay: i * 0.1, duration: 2.2, repeat: Infinity }}
            className="h-8 w-8 rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.04] dark:bg-white/[0.05] flex items-center justify-center text-sm font-bold"
          >
            {g}
          </motion.span>
        ))}
      </div>
      <div className="text-[10.5px] opacity-70 text-center">
        12 Curated Covers · Custom Image URL · 24 Icons for Notes &amp; Folders
      </div>
    </div>
  );
}

function SelectionToolbarScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div
      className={`relative h-56 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-center gap-4 shadow-xl ${surface}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.94 }}
        animate={{ opacity: 1, y: [0, -3, 0], scale: 1 }}
        transition={{
          y: { duration: 2.8, repeat: Infinity, ease: "easeInOut" },
        }}
        className="mx-auto rounded-2xl border border-violet-400/40 bg-black/80 text-white px-3 py-2 flex flex-wrap items-center justify-center gap-2 shadow-2xl"
      >
        {["B", "I", "Highlight", "To-Do", "[[Link]]", "Q::A"].map((tool, i) => (
          <span
            key={tool}
            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold ${
              i === 5
                ? "bg-amber-400 text-black"
                : i === 2
                  ? "bg-amber-500/35 text-amber-200"
                  : "bg-white/10"
            }`}
          >
            {tool}
          </span>
        ))}
      </motion.div>
      <div className="text-center text-xs sm:text-sm leading-relaxed px-2">
        Highlight any sentence to format,{" "}
        <span className="bg-amber-400/30 text-amber-300 font-semibold px-1.5 py-0.5 rounded">
          color-mark key concepts
        </span>
        , link notes, or generate SM-2 flashcards instantly.
      </div>
    </div>
  );
}

function TactileSoundsScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  const modes = ["Typewriter", "Fountain Pen", "Soft Thock", "Silent"];
  return (
    <div
      className={`relative h-56 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between shadow-xl ${surface}`}
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {modes.map((m, i) => (
          <div
            key={m}
            className={`rounded-xl p-2 text-center text-[10.5px] font-bold border ${
              i === 0
                ? "border-amber-500 bg-amber-500/18 text-amber-400"
                : "border-black/10 dark:border-white/10 opacity-70"
            }`}
          >
            {m}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-1.5 h-20 my-auto">
        {[28, 60, 44, 88, 52, 95, 36, 74, 58, 86, 40, 68].map((h, i) => (
          <motion.span
            key={i}
            animate={{
              height: [
                `${Math.max(18, h * 0.4)}%`,
                `${h}%`,
                `${Math.max(20, h * 0.45)}%`,
              ],
            }}
            transition={{
              duration: 1.1,
              delay: i * 0.08,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="w-2.5 rounded-full bg-amber-500"
          />
        ))}
      </div>
      <div className="text-[10.5px] opacity-65 text-center">
        Whisper-soft Web Audio synthesis · Zero external MP3s
      </div>
    </div>
  );
}

function SplitViewScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div className="relative h-56 sm:h-72 w-full flex items-stretch gap-2">
      <div
        className={`flex-1 rounded-2xl border p-3.5 shadow-lg flex flex-col gap-2 ${surface}`}
      >
        <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
          Active Note
        </div>
        <div className="text-xs font-bold">Quantum Optics Lecture</div>
        <div className="space-y-1.5 mt-1">
          {[90, 72, 84, 58].map((w, i) => (
            <div
              key={i}
              className="h-2 rounded-full bg-current/12"
              style={{ width: `${w}%` }}
            />
          ))}
        </div>
      </div>
      <motion.div
        animate={{ opacity: [0.45, 1, 0.45] }}
        transition={{ duration: 1.8, repeat: Infinity }}
        className="w-1.5 rounded-full bg-sky-400 self-center h-24 shrink-0"
      />
      <div
        className={`flex-1 rounded-2xl border border-sky-500/35 p-3.5 shadow-lg flex flex-col justify-between ${surface}`}
      >
        <div className="flex gap-1 text-[9.5px] font-bold">
          {["Note", "PDF", "Formulas"].map((t, i) => (
            <span
              key={t}
              className={`px-2 py-0.5 rounded ${i === 2 ? "bg-sky-500 text-black" : "bg-current/10 opacity-65"}`}
            >
              {t}
            </span>
          ))}
        </div>
        <div className="rounded-xl bg-sky-500/12 border border-sky-500/30 p-2.5 font-mono text-[11px] font-bold text-sky-400">
          E = h · f = hc / λ
        </div>
        <div className="text-[10px] font-semibold text-emerald-400 text-right">
          + Insert to Note ↗
        </div>
      </div>
    </div>
  );
}

function PdfAnnotatorScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div
      className={`relative h-56 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between gap-2.5 shadow-xl ${surface}`}
    >
      <div className="flex items-center justify-between text-[10.5px] font-bold">
        <span className="text-cyan-400">Lecture_04_Slides.pdf · Page 12</span>
        <div className="flex gap-1.5">
          {["#FACC15", "#34D399", "#38BDF8", "#FB7185"].map((c) => (
            <span
              key={c}
              className="h-3.5 w-3.5 rounded-full border border-white/30"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-amber-400/40 bg-amber-400/12 p-3 space-y-1">
        <div className="text-xs font-semibold">
          “Action potential propagates along myelinated axons via saltatory
          conduction.”
        </div>
        <div className="text-[10px] opacity-75">
          Margin note: Compare Nodes of Ranvier speed for exam
        </div>
      </div>
      <div className="flex gap-2 text-[10.5px] font-bold">
        <span className="flex-1 text-center py-1.5 rounded-lg bg-cyan-500/20 text-cyan-400">
          Clip to Note
        </span>
        <span className="flex-1 text-center py-1.5 rounded-lg bg-amber-500/20 text-amber-400">
          Make Flashcard
        </span>
      </div>
    </div>
  );
}

function ZenOutlineScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div className="relative h-56 sm:h-72 w-full grid grid-cols-12 gap-2.5 items-center">
      <div
        className={`col-span-8 h-48 sm:h-56 rounded-2xl border p-4 flex flex-col justify-center gap-3 shadow-xl ${surface}`}
      >
        <div className="text-[11px] opacity-25 leading-snug">
          Previous paragraphs softly dim out of view so your thoughts stay
          anchored.
        </div>
        <div className="text-xs sm:text-sm font-bold leading-snug text-indigo-400">
          Your active sentence shines centered while toolbars fade away until
          you move the mouse.
        </div>
        <div className="text-[11px] opacity-25 leading-snug">
          Zero noise, pure calm notebook flow.
        </div>
      </div>
      <div
        className={`col-span-4 h-48 sm:h-56 rounded-2xl border p-3 flex flex-col gap-2 text-[10px] font-semibold shadow-lg ${surface}`}
      >
        <div className="text-indigo-400 uppercase tracking-wider font-bold text-[9.5px]">
          Outline
        </div>
        {["1. Intro", "2. Thesis", "3. Evidence", "4. Summary"].map((h, i) => (
          <div
            key={h}
            className={`px-2 py-1.5 rounded-lg truncate ${i === 1 ? "bg-indigo-500/20 text-indigo-300 font-bold" : "opacity-65"}`}
          >
            {h}
          </div>
        ))}
      </div>
    </div>
  );
}

function MemoriesHeatmapScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div
      className={`relative h-56 sm:h-72 w-full rounded-2xl border p-4 flex flex-col justify-between shadow-xl ${surface}`}
    >
      <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-2.5">
        <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
          On This Day · Mood &amp; Gratitude
        </div>
        <div className="text-xs font-semibold mt-0.5 truncate">
          “Finished Chapter 3 early — grateful for quiet morning focus.”
        </div>
      </div>
      <div className="grid grid-flow-col gap-1 justify-center my-auto overflow-hidden">
        {Array.from({ length: 14 }).map((_, c) => (
          <div key={c} className="grid gap-1">
            {Array.from({ length: 5 }).map((__, r) => {
              const s = ((c * 5 + r * 3) % 4) + 1;
              const bg =
                s === 4
                  ? "#22C55E"
                  : s === 3
                    ? "rgba(34,197,94,0.65)"
                    : s === 2
                      ? "rgba(34,197,94,0.32)"
                      : isDark
                        ? "rgba(255,255,255,0.08)"
                        : "rgba(17,24,39,0.08)";
              return (
                <span
                  key={r}
                  className="h-3.5 w-3.5 rounded-[3px]"
                  style={{ backgroundColor: bg }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="text-[10.5px] opacity-65 text-center">
        26-Week Mosaic · Notes · Study Hours · Habits · Prayers
      </div>
    </div>
  );
}

function TemplatesStickyScene({ isDark }: { isDark: boolean }) {
  const surface = isDark
    ? "bg-[#151B26] border-white/12"
    : "bg-white border-black/10";
  return (
    <div className="relative h-56 sm:h-72 w-full grid grid-cols-12 gap-2.5 items-center">
      <div
        className={`col-span-7 h-48 sm:h-52 rounded-2xl border p-3.5 flex flex-col justify-between shadow-lg ${surface}`}
      >
        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
          Smart Templates
        </div>
        <div className="space-y-1.5 font-mono text-[10.5px]">
          <div className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-400">
            {"{{date}}"} → Today
          </div>
          <div className="px-2 py-1 rounded bg-amber-500/15 text-amber-400">
            {"{{hijriDate}}"} → Auto Hijri
          </div>
          <div className="px-2 py-1 rounded bg-sky-500/15 text-sky-400">
            {"{{folder}}"} → Auto Tag
          </div>
        </div>
        <div className="text-[10px] opacity-65">
          Cornell · Lab Report · Book Summary
        </div>
      </div>
      <motion.div
        animate={{ y: [0, -5, 0], rotate: [-1.5, 1.5, -1.5] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        className="col-span-5 h-44 rounded-2xl border border-amber-400/50 bg-amber-400/15 backdrop-blur-md p-3 flex flex-col justify-between shadow-2xl"
      >
        <div className="text-[10px] font-extrabold text-amber-400 uppercase">
          Pinned Sticky
        </div>
        <div className="text-[11px] font-semibold leading-snug">
          Always-on-top translucent note over lectures &amp; browsers.
        </div>
        <div className="text-[9.5px] opacity-70 font-mono">
          v{LATEST_RELEASE_VERSION} · Octesy
        </div>
      </motion.div>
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
      return <RecapStudiosScene isDark={isDark} />;
    case 2:
      return <LivingBackgroundsScene isDark={isDark} />;
    case 3:
      return <SolarSyncScene isDark={isDark} />;
    case 4:
      return <CoversIconsScene isDark={isDark} />;
    case 5:
      return <SelectionToolbarScene isDark={isDark} />;
    case 6:
      return <TactileSoundsScene isDark={isDark} />;
    case 7:
      return <SplitViewScene isDark={isDark} />;
    case 8:
      return <PdfAnnotatorScene isDark={isDark} />;
    case 9:
      return <ZenOutlineScene isDark={isDark} />;
    case 10:
      return <MemoriesHeatmapScene isDark={isDark} />;
    default:
      return <TemplatesStickyScene isDark={isDark} />;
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
  const [showReelIntro, setShowReelIntro] = useState(false);
  const [introRunId, setIntroRunId] = useState(0);
  const introCanvasRef = useRef<HTMLCanvasElement>(null);

  const slides = LATEST_RELEASE_SLIDES;
  const activeSlide = slides[activeIndex] ?? slides[0];
  const isDarkSlide = slideTheme === "dark";

  // Play signature EchoFlow Loader intro whenever entering the Reel tab or replaying
  useEffect(() => {
    if (studioTab === "reel") {
      setShowReelIntro(true);
      setIntroRunId((n) => n + 1);
      setProgress(0);
      setActiveIndex(0);
    } else {
      setShowReelIntro(false);
    }
  }, [studioTab]);

  useEffect(() => {
    if (studioTab !== "reel" || !showReelIntro) return;
    const durationMs = 3600;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const canvas = introCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          renderEchoLoaderFrame(
            ctx,
            canvas.width,
            canvas.height,
            p,
            slideTheme,
          );
        }
      }
      if (p >= 1) {
        setShowReelIntro(false);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [studioTab, showReelIntro, introRunId, slideTheme]);

  // Auto-playing story reel engine
  useEffect(() => {
    if (studioTab !== "reel" || !isPlaying || showReelIntro) return;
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
    showReelIntro,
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

  const reelFmt = pickBestVideoRecorderFormat(false);

  const handleExportVideo = async () => {
    setExporting("video");
    setVideoPct(0);
    try {
      const savedFmt = await recordReleaseReelVideo(
        format,
        slideTheme,
        setVideoPct,
      );
      onNotify(
        `Saved animated v${LATEST_RELEASE_VERSION} Release Reel (.${savedFmt.ext} · 1080p HQ).`,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-5"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl h-dvh sm:h-auto sm:max-h-[93vh] rounded-none sm:rounded-2xl border-0 sm:border border-white/12 bg-white dark:bg-[#0D1016] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl flex flex-col overflow-hidden"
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
                {/* Dual living aurora ambient orbs behind scene */}
                <motion.div
                  key={`aura-${activeIndex}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: isDarkSlide ? 0.36 : 0.22, scale: 1.05 }}
                  transition={{ duration: 0.7 }}
                  className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-3xl"
                  style={{ backgroundColor: activeSlide.accentHex }}
                />
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: isDarkSlide ? 0.2 : 0.12 }}
                  className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full blur-3xl bg-[#4F86E8]"
                />

                {/* Signature EchoFlow Loader Intro Overlay */}
                <AnimatePresence>
                  {showReelIntro && (
                    <motion.button
                      type="button"
                      key={`loader-${introRunId}`}
                      initial={{ opacity: 1 }}
                      exit={{ opacity: 0, scale: 1.04 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      onClick={() => setShowReelIntro(false)}
                      aria-label="Skip intro loader"
                      className="absolute inset-0 z-30 w-full h-full cursor-pointer p-0 border-0 bg-transparent"
                    >
                      <canvas
                        ref={introCanvasRef}
                        width={960}
                        height={760}
                        className="w-full h-full object-cover block"
                      />
                      <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-black/50 text-white/80 backdrop-blur-md border border-white/15">
                        Tap to skip intro
                      </span>
                    </motion.button>
                  )}
                </AnimatePresence>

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
                        {String(activeIndex + 1).padStart(2, "0")} /{" "}
                        {String(slides.length).padStart(2, "0")} ·{" "}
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
                    setShowReelIntro(true);
                    setIntroRunId((n) => n + 1);
                    setIsPlaying(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs opacity-70 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay Intro</span>
                </button>
              </div>
            </div>

            {/* Right Rail: Chapter List + Exports */}
            <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-60 px-1">
                  Chapters · v{LATEST_RELEASE_VERSION}
                </div>
                <div className="divide-y divide-black/6 dark:divide-white/6 rounded-xl border border-black/8 dark:border-white/10 overflow-hidden max-h-[280px] sm:max-h-[380px] overflow-y-auto">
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
                          {String(s.index + 1).padStart(2, "0")}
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
                  <Film className="h-4 w-4 shrink-0" />
                  {exporting === "video"
                    ? `Recording HQ ${reelFmt.ext.toUpperCase()}… ${videoPct}%`
                    : `Export Animated Reel (.${reelFmt.ext} · 1080p HQ)`}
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
