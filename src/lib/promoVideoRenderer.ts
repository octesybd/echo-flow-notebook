import {
  LATEST_RELEASE_VERSION,
  pickBestVideoRecorderFormat,
  renderEchoLoaderFrame,
  type RecorderFormatInfo,
} from "./carouselRenderer";

export type PromoVideoAspect = "landscape" | "vertical";
export type PromoVideoQuality = "1080p" | "720p";
export type PromoSubtitleMode = "both" | "en" | "bn" | "none";

export interface PromoSubtitleCue {
  /** Offset in seconds from the start of the parent scene */
  startOffsetSec: number;
  /** Offset in seconds from the start of the parent scene */
  endOffsetSec: number;
  en: string;
  bn: string;
}

export interface PromoScene {
  index: number;
  id: string;
  title: string;
  badge: string;
  accentHex: string;
  durationSec: number;
  startSec: number;
  endSec: number;
  headline: string;
  bullets: string[];
  subtitleEn: string;
  voiceoverBn: string;
  cues: PromoSubtitleCue[];
}

interface RawPromoCue {
  weight: number;
  en: string;
  bn: string;
}

interface RawPromoScene {
  id: string;
  title: string;
  badge: string;
  accentHex: string;
  durationSec: number;
  headline: string;
  bullets: string[];
  cues: RawPromoCue[];
}

const RAW_SCENES: RawPromoScene[] = [
  {
    id: "loader-intro",
    title: "Opening Intro",
    badge: `ECHOFLOW v${LATEST_RELEASE_VERSION}`,
    accentHex: "#E5A235",
    durationSec: 4.5,
    headline: `EchoFlow v${LATEST_RELEASE_VERSION}`,
    bullets: ["Opening Studio", "Solar Atmospheres", "Powered by Octesy"],
    cues: [
      {
        weight: 1,
        en: `EchoFlow v${LATEST_RELEASE_VERSION} — Powered by Octesy`,
        bn: `EchoFlow v${LATEST_RELEASE_VERSION} — Powered by Octesy`,
      },
    ],
  },
  {
    id: "hook",
    title: "The Problem",
    badge: "TIRED OF GLOOMY APPS?",
    accentHex: "#E06C75",
    durationSec: 9,
    headline: "Stop Paying Monthly for Scattered, Flat Apps",
    bullets: ["$10/mo Subscriptions", "Slow Without Wi-Fi", "Gloomy Static UI"],
    cues: [
      {
        weight: 1,
        en: "Tired of paying monthly for scattered, gloomy note apps",
        bn: "প্রতি মাসে আলাদা আর নিষ্প্রভ নোট অ্যাপে সাবস্ক্রিপশন ফি দিতে দিতে,",
      },
      {
        weight: 1,
        en: "slow cloud tabs, and tools that break offline?",
        bn: "ইন্টারনেট ছাড়া কাজ আটকে যাওয়া আর ১০টা ট্যাবে আপনি কি বিরক্ত?",
      },
    ],
  },
  {
    id: "reveal",
    title: `Meet EchoFlow v${LATEST_RELEASE_VERSION}`,
    badge: `ECHOFLOW v${LATEST_RELEASE_VERSION}`,
    accentHex: "#E5A235",
    durationSec: 10,
    headline: "Living Offline-First Personal OS — Reimagined",
    bullets: ["Windows & Web PWA", "Android (Upcoming)", "100% Offline-First"],
    cues: [
      {
        weight: 1,
        en: `Meet EchoFlow v${LATEST_RELEASE_VERSION} — a calm, living, encrypted workspace`,
        bn: `পরিচিত হোন EchoFlow v${LATEST_RELEASE_VERSION}-এর সাথে—একটিই প্রাণবন্ত, শান্ত ও এনক্রিপ্টেড ওয়ার্কস্পেস,`,
      },
      {
        weight: 1,
        en: "built offline-first for Windows and Web, with Android upcoming.",
        bn: "Windows ও Web-এর জন্য ১০০% অফলাইন-ফার্স্ট, আর Android অ্যাপ আসছে শীঘ্রই।",
      },
    ],
  },
  {
    id: "command-dashboard",
    title: "Dashboard, Prayer & Study",
    badge: "CORE STUDIOS RECAP",
    accentHex: "#10B981",
    durationSec: 10,
    headline: "Bento Dashboard, Celestial Prayer & Study Hub",
    bullets: [
      "Draggable Widgets",
      "Jade Tasbih & Alerts",
      "Exams, GPA & 16 Chimes",
    ],
    cues: [
      {
        weight: 1,
        en: "Draggable dashboard, celestial prayer times, and jade Tasbih dial",
        bn: "ড্র্যাগেবল ড্যাশবোর্ড, সেলেস্টিয়াল নামাজের সময়, তাসবিহ কাউন্টার,",
      },
      {
        weight: 1,
        en: "plus Student Study Hub, GPA tools, and 16 handcrafted chimes.",
        bn: "সাথে Student Study Hub, GPA ক্যালকুলেটর আর ১৬টি শান্ত নোটিফিকেশন সাউন্ড।",
      },
    ],
  },
  {
    id: "prayer-tasbih",
    title: "7 Living Backgrounds",
    badge: "NEW · SOLAR SYNC",
    accentHex: "#38BDF8",
    durationSec: 11,
    headline: "7 Animated Backgrounds Synced to the Sun",
    bullets: [
      "Aurora · Ocean · Ember",
      "Fajr → Isha Sync",
      "60fps Smooth Canvas",
    ],
    cues: [
      {
        weight: 1,
        en: "Escape gloomy screens with 7 smooth animated backgrounds",
        bn: "একঘেয়ে কালো স্ক্রিনকে বিদায় দিন ৭টি প্রাণবন্ত অ্যানিমেটেড ব্যাকগ্রাউন্ডে,",
      },
      {
        weight: 1,
        en: "that auto-sync from Aurora Dawn at Fajr to Starlight at Isha.",
        bn: "যা অফলাইনেই ফজরে অরোরা থেকে ইশায় স্টারলাইট—সূর্যের সাথে বদলাবে।",
      },
    ],
  },
  {
    id: "study-hub",
    title: "Page Covers & Icons",
    badge: "NEW · MAGAZINE CRAFT",
    accentHex: "#EC4899",
    durationSec: 10,
    headline: "Curated Covers & Custom Icons for Notes & Folders",
    bullets: ["12 Gradient Banners", "24 Minimal Icons", "Custom Cover URLs"],
    cues: [
      {
        weight: 1,
        en: "Turn every note into a crafted magazine page with 12 cover banners",
        bn: "১২টি আকর্ষণীয় কভার ব্যানার আর ২৪টি মিনিমালিস্ট আইকনে সাজান",
      },
      {
        weight: 1,
        en: "and 24 custom minimalist icons across notes and folders.",
        bn: "আপনার প্রতিটি নোট ও ফোল্ডারকে একদম আধুনিক ম্যাগাজিনের মতো।",
      },
    ],
  },
  {
    id: "sound-studio",
    title: "Selection Bar & Tactile Audio",
    badge: "NEW · ANALOG FEEL",
    accentHex: "#D97706",
    durationSec: 10,
    headline: "Floating Glass Toolbar & Typewriter Keystrokes",
    bullets: ["1-Click Flashcard", "Typewriter & Pen", "Highlighter Swatches"],
    cues: [
      {
        weight: 1,
        en: "Highlight text to pop a floating glass toolbar for links and flashcards,",
        bn: "যেকোনো লেখা সিলেক্ট করলেই ভাসমান গ্লাস টুলবারে লিংক ও ফ্ল্যাশকার্ড তৈরি করুন,",
      },
      {
        weight: 1,
        en: "with whisper-soft Typewriter and Fountain Pen sound effects.",
        bn: "সাথে নোটবুকের মতো মৃদু টাইপরাইটার ও ফাউন্টেন পেন সাউন্ড।",
      },
    ],
  },
  {
    id: "echochatbot",
    title: "EchoChatbot & Deep Think",
    badge: "AI STUDIO · CTRL+J",
    accentHex: "#4F86E8",
    durationSec: 10,
    headline: "Streaming Gemini, Offline Ollama & Deep Think",
    bullets: [
      "Gemini + Local Ollama",
      "[[Note]] Citations",
      "16 Think Templates",
    ],
    cues: [
      {
        weight: 1,
        en: "Press Ctrl+J for EchoChatbot with live streaming replies and citations,",
        bn: "Ctrl+J চাপলেই খুলবে EchoChatbot—লাইভ রিপ্লাই আর নোট সাইটেশনসহ,",
      },
      {
        weight: 1,
        en: "plus offline Local Ollama and 16 Deep Think presets in EN or বাংলা.",
        bn: "সাথে অফলাইন Local Ollama আর ১৬টি Deep Think টেমপ্লেট।",
      },
    ],
  },
  {
    id: "echocanvas",
    title: "Split View & PDF Annotator",
    badge: "NEW · RESEARCH POWER",
    accentHex: "#06B6D4",
    durationSec: 11,
    headline: "Resizable Split Pane & Inline PDF Highlights",
    bullets: [
      "Note / PDF / Formulas",
      "4 Highlight Colors",
      "Clip to Flashcard",
    ],
    cues: [
      {
        weight: 1,
        en: "Drag open Split View for notes, PDFs, or your formula sheet side by side,",
        bn: "নোট, PDF বা ফর্মুলা শিট পাশাপাশি খুলে পড়ুন ও লিখুন Split View-তে,",
      },
      {
        weight: 1,
        en: "highlight lectures inline, and clip quotes straight to flashcards.",
        bn: "আর PDF হাইলাইট করে এক ক্লিকেই নোট বা ফ্ল্যাশকার্ডে ক্লিপ করুন।",
      },
    ],
  },
  {
    id: "smart-review",
    title: "Zen Mode & Live Outline",
    badge: "NEW · DEEP FOCUS",
    accentHex: "#6366F1",
    durationSec: 9,
    headline: "Zen Typewriter Mode & Scroll-Tracked Outline",
    bullets: ["Auto-Hide Toolbars", "Foldable Sections", "Drag-Reorder Blocks"],
    cues: [
      {
        weight: 1,
        en: "Zen Typewriter fades toolbars and dims distractions while you write,",
        bn: "Zen Typewriter লেখার সময় সব ডিস্ট্র্যাকশন আর টুলবার মিলিয়ে দেয়,",
      },
      {
        weight: 1,
        en: "with a foldable, drag-reorderable outline tracking your scroll.",
        bn: "সাথে স্ক্রল-ট্র্যাকড আউটলাইনে সেকশন ভাঁজ ও সাজানোর সুবিধা।",
      },
    ],
  },
  {
    id: "recall",
    title: "Memories & Activity Heatmap",
    badge: "NEW · DAILY INSIGHT",
    accentHex: "#22C55E",
    durationSec: 10,
    headline: "On This Day Memories & 26-Week Mosaic",
    bullets: [
      "Past Journal Notes",
      "Mood & Gratitude",
      "Notes · Study · Prayer",
    ],
    cues: [
      {
        weight: 1,
        en: "Rediscover past journal notes with On This Day and daily mood stamps,",
        bn: "On This Day মেমোরি আর প্রতিদিনের মুড-গ্র্যাটিচিউড স্ট্যাম্প দেখুন,",
      },
      {
        weight: 1,
        en: "plus a yearly heatmap across writing, study hours, habits, and prayers.",
        bn: "আর লেখা, পড়া, অভ্যাস ও নামাজের ২৬-সপ্তাহের ভিজ্যুয়াল হিটম্যাপ।",
      },
    ],
  },
  {
    id: "security",
    title: "Templates, Sticky & Security",
    badge: "NEW · PRIVATE & PINNED",
    accentHex: "#5EA37A",
    durationSec: 10,
    headline: "Smart Hijri Templates, Sticky PiP & AES-256 Vault",
    bullets: [
      "{{hijriDate}} Vars",
      "Floating Sticky Note",
      "Duress PIN & LAN Sync",
    ],
    cues: [
      {
        weight: 1,
        en: "Auto-fill dates and Hijri dates in Cornell and Lab templates,",
        bn: "কর্নেল ও ল্যাব টেমপ্লেটে অটো হিজরি তারিখ আর ভাসমান Sticky Note,",
      },
      {
        weight: 1,
        en: "pin translucent sticky notes, protected by AES-256 and LAN sync.",
        bn: "সাথে AES-GCM-256 ভল্ট, Duress PIN ও লোকাল ওয়াই-ফাই সিঙ্ক।",
      },
    ],
  },
  {
    id: "cta",
    title: `Get EchoFlow v${LATEST_RELEASE_VERSION}`,
    badge: "OFFLINE PRO KEYS",
    accentHex: "#E5A235",
    durationSec: 10,
    headline: "Own Your Calm, Living Workspace Today",
    bullets: [
      "Ed25519 Offline Keys",
      "bKash · Nagad · Card",
      "Powered by Octesy",
    ],
    cues: [
      {
        weight: 1,
        en: `Start EchoFlow v${LATEST_RELEASE_VERSION} free — unlock offline Ed25519 Pro keys`,
        bn: `আজই EchoFlow v${LATEST_RELEASE_VERSION} শুরু করুন—কোনো লগইন ছাড়াই Ed25519 Pro কি আনলক করুন`,
      },
      {
        weight: 1,
        en: "via bKash, Nagad, Rocket, or card. Powered by Octesy.",
        bn: "বিকাশ, নগদ, রকেট বা গ্লোবাল কার্ডে। EchoFlow — Powered by Octesy।",
      },
    ],
  },
];

let cursorSec = 0;
export const PROMO_SCENES: PromoScene[] = RAW_SCENES.map((s, index) => {
  const startSec = cursorSec;
  cursorSec += s.durationSec;

  const totalWeight = s.cues.reduce((sum, c) => sum + c.weight, 0);
  let localCursor = 0;
  const cues: PromoSubtitleCue[] = s.cues.map((c, ci) => {
    const segDur = (c.weight / totalWeight) * s.durationSec;
    const startOffsetSec = localCursor;
    const endOffsetSec =
      ci === s.cues.length - 1 ? s.durationSec : localCursor + segDur;
    localCursor = endOffsetSec;
    return {
      startOffsetSec,
      endOffsetSec,
      en: c.en,
      bn: c.bn,
    };
  });

  return {
    id: s.id,
    title: s.title,
    badge: s.badge,
    accentHex: s.accentHex,
    durationSec: s.durationSec,
    headline: s.headline,
    bullets: s.bullets,
    index,
    startSec,
    endSec: cursorSec,
    cues,
    subtitleEn: cues.map((c) => c.en).join(" "),
    voiceoverBn: cues.map((c) => c.bn).join(" "),
  };
});

export const PROMO_TOTAL_DURATION_SEC = cursorSec; // 120s (02:00)

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatSrtTimestamp(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(totalMs / 3600000);
  const m = Math.floor((totalMs % 3600000) / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/**
 * Generates crisp, cue-synced .SRT subtitles matching every single spoken word on screen.
 */
export function buildPromoSrt(lang: "en" | "bn" | "both"): string {
  const blocks: string[] = [];
  let index = 1;
  for (const scene of PROMO_SCENES) {
    for (const cue of scene.cues) {
      const start = formatSrtTimestamp(scene.startSec + cue.startOffsetSec);
      const end = formatSrtTimestamp(
        scene.startSec +
          Math.max(cue.startOffsetSec + 0.5, cue.endOffsetSec - 0.08),
      );
      const text =
        lang === "both"
          ? `${cue.bn}\n${cue.en}`
          : lang === "bn"
            ? cue.bn
            : cue.en;
      blocks.push(`${index}\n${start} --> ${end}\n${text}\n`);
      index += 1;
    }
  }
  return blocks.join("\n");
}

export const FULL_SALES_SCRIPT_TEXT = [
  `ECHOFLOW v${LATEST_RELEASE_VERSION} — ${formatTimecode(PROMO_TOTAL_DURATION_SEC)} SALES VIDEO SCRIPT (WORD-SYNCED BANGLA VO + ENGLISH SUBTITLES)`,
  "=".repeat(90),
  'Note: Android native app is labeled "Upcoming" everywhere until development begins.',
  "",
  ...PROMO_SCENES.flatMap((s) => [
    `[${formatTimecode(s.startSec)} – ${formatTimecode(s.endSec)}] SCENE ${String(s.index + 1).padStart(2, "0")}: ${s.title.toUpperCase()} (${s.badge})`,
    ...s.cues.flatMap((c) => [
      `  (${formatTimecode(s.startSec + c.startOffsetSec)}–${formatTimecode(s.startSec + c.endOffsetSec)})`,
      `    BN VO : ${c.bn}`,
      `    EN SUB: ${c.en}`,
    ]),
    "",
  ]),
  "CTA / DESCRIPTION NOTE:",
  `Comment "ECHO" or visit our link in bio to grab EchoFlow v${LATEST_RELEASE_VERSION} (Free forever + Offline Ed25519 Pro keys via bKash / Nagad / Rocket / Card).`,
].join("\n");

export function getSceneAtTime(elapsedSec: number): {
  scene: PromoScene;
  localSec: number;
  localT: number;
  cue: PromoSubtitleCue;
  cueIndex: number;
  cueT: number;
} {
  const clamped = Math.max(
    0,
    Math.min(PROMO_TOTAL_DURATION_SEC - 0.001, elapsedSec),
  );
  const scene =
    PROMO_SCENES.find((s) => clamped >= s.startSec && clamped < s.endSec) ??
    PROMO_SCENES[PROMO_SCENES.length - 1];
  const localSec = clamped - scene.startSec;
  const cueIdx = Math.max(
    0,
    scene.cues.findIndex(
      (c) => localSec >= c.startOffsetSec && localSec < c.endOffsetSec,
    ),
  );
  const cue = scene.cues[cueIdx] ?? scene.cues[scene.cues.length - 1];
  const cueDur = Math.max(0.1, cue.endOffsetSec - cue.startOffsetSec);
  const cueT = Math.max(
    0,
    Math.min(1, (localSec - cue.startOffsetSec) / cueDur),
  );
  return {
    scene,
    localSec,
    localT: localSec / scene.durationSec,
    cue,
    cueIndex: cueIdx,
    cueT,
  };
}

/* ------------------------------------------------------------------ */
/* Easing & Canvas Drawing Helpers                                    */
/* ------------------------------------------------------------------ */

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapAllLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws full subtitle text with ZERO dropped words and real-time word-by-word highlight.
 */
function drawWordSyncedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  maxHeight: number,
  fontFamily: string,
  preferredSize: number,
  progressT: number,
  spokenColor: string,
  activeColor: string,
  upcomingColor: string,
) {
  let fontSize = preferredSize;
  let lines: string[] = [];
  let lineHeight = fontSize * 1.28;

  // Step down slightly only if needed so EVERY word fits cleanly with zero clipping
  while (fontSize >= 13) {
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    lines = wrapAllLines(ctx, text, maxWidth);
    lineHeight = fontSize * 1.3;
    if (lines.length * lineHeight <= maxHeight) break;
    fontSize -= 1;
  }

  ctx.font = `700 ${fontSize}px ${fontFamily}`;
  const allWords = lines.flatMap((l) => l.split(" "));
  const totalWords = Math.max(1, allWords.length);
  const activeWordIdx = Math.min(
    totalWords - 1,
    Math.floor(clamp01(progressT) * totalWords),
  );

  const totalH = lines.length * lineHeight;
  let y = centerY - totalH / 2 + lineHeight / 2;
  let globalWordIdx = 0;

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  for (const line of lines) {
    const words = line.split(" ");
    const lineW = ctx.measureText(line).width;
    let x = centerX - lineW / 2;
    const spaceW = ctx.measureText(" ").width;

    for (let wi = 0; wi < words.length; wi += 1) {
      const word = words[wi];
      const wWidth = ctx.measureText(word).width;
      const isSpoken = globalWordIdx < activeWordIdx;
      const isActive = globalWordIdx === activeWordIdx;

      if (isActive) {
        ctx.fillStyle = "rgba(229, 162, 53, 0.24)";
        roundRect(
          ctx,
          x - 4,
          y - fontSize * 0.62,
          wWidth + 8,
          fontSize * 1.24,
          6,
        );
        ctx.fill();
        ctx.fillStyle = activeColor;
      } else {
        ctx.fillStyle = isSpoken ? spokenColor : upcomingColor;
      }
      ctx.fillText(word, x, y);
      x += wWidth + spaceW;
      globalWordIdx += 1;
    }
    y += lineHeight;
  }
}

function drawEchoLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  alpha = 1,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.translate(-12, -12);

  ctx.save();
  ctx.translate(9, 14);
  ctx.rotate((-10 * Math.PI) / 180);
  ctx.fillStyle = "rgba(79, 134, 232, 0.78)";
  roundRect(ctx, -7, -7, 14, 14, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(13, 12);
  ctx.rotate((6 * Math.PI) / 180);
  ctx.fillStyle = "rgba(94, 163, 122, 0.9)";
  roundRect(ctx, -7, -7, 14, 14, 3);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#E5A235";
  roundRect(ctx, 5, 4, 14, 14, 3);
  ctx.fill();

  ctx.fillStyle = "rgba(15, 17, 21, 0.45)";
  roundRect(ctx, 8, 8.2, 8, 1.5, 0.75);
  ctx.fill();
  roundRect(ctx, 8, 11.4, 5.5, 1.5, 0.75);
  ctx.fill();

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* 12 Bespoke Animated Vector Stage Scenes                            */
/* ------------------------------------------------------------------ */

function drawStageBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
  globalSec: number,
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#090D16");
  grad.addColorStop(0.5, "#0F1829");
  grad.addColorStop(1, "#0C111B");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 3 living aurora ambient orbs (mirrors EchoFlow v4.0.0 animated backgrounds)
  const ox1 = w * (0.26 + Math.sin(globalSec * 0.42) * 0.12);
  const oy1 = h * (0.24 + Math.cos(globalSec * 0.34) * 0.09);
  const r1 = Math.max(w, h) * 0.48;
  const g1 = ctx.createRadialGradient(ox1, oy1, 0, ox1, oy1, r1);
  g1.addColorStop(0, `${accent}44`);
  g1.addColorStop(0.55, `${accent}14`);
  g1.addColorStop(1, "transparent");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const ox2 = w * (0.78 + Math.cos(globalSec * 0.36) * 0.11);
  const oy2 = h * (0.68 + Math.sin(globalSec * 0.4) * 0.09);
  const r2 = Math.max(w, h) * 0.42;
  const g2 = ctx.createRadialGradient(ox2, oy2, 0, ox2, oy2, r2);
  g2.addColorStop(0, "#4F86E82E");
  g2.addColorStop(1, "transparent");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  const ox3 = w * (0.52 + Math.sin(globalSec * 0.28 + 1.8) * 0.14);
  const oy3 = h * (0.86 + Math.cos(globalSec * 0.32 + 1.1) * 0.07);
  const r3 = Math.max(w, h) * 0.34;
  const g3 = ctx.createRadialGradient(ox3, oy3, 0, ox3, oy3, r3);
  g3.addColorStop(0, "#2DD4BF1E");
  g3.addColorStop(1, "transparent");
  ctx.fillStyle = g3;
  ctx.fillRect(0, 0, w, h);

  // Subtle drifting dot texture
  ctx.fillStyle = "rgba(255,255,255,0.042)";
  const step = Math.round(Math.max(30, Math.min(46, w / 28)));
  const driftX = (globalSec * 7) % step;
  const driftY = (globalSec * 3.5) % step;
  for (let x = -step + driftX; x < w + step; x += step) {
    for (let y = -step + driftY; y < h + step; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft floating starlight motes
  for (let i = 0; i < 10; i++) {
    const mx =
      ((i * 0.137 + 0.07 + Math.sin(globalSec * 0.2 + i) * 0.015) % 1) * w;
    const my =
      ((i * 0.211 + 0.12 - ((globalSec * 0.012 + i * 0.13) % 1) + 1) % 1) * h;
    const pulse = 0.2 + ((Math.sin(globalSec * 1.9 + i * 1.4) + 1) / 2) * 0.5;
    ctx.fillStyle = `rgba(253, 230, 138, ${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, 1.3 + (i % 2) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSceneVisual(
  ctx: CanvasRenderingContext2D,
  scene: PromoScene,
  localSec: number,
  localT: number,
  cx: number,
  cy: number,
  boxW: number,
  boxH: number,
) {
  ctx.save();
  // Ambient accent drop glow behind stage card
  ctx.shadowColor = `${scene.accentHex}38`;
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 26);
  const panelGrad = ctx.createLinearGradient(
    cx - boxW / 2,
    cy - boxH / 2,
    cx + boxW / 2,
    cy + boxH / 2,
  );
  panelGrad.addColorStop(0, "rgba(20, 26, 40, 0.84)");
  panelGrad.addColorStop(1, "rgba(11, 15, 24, 0.78)");
  ctx.fillStyle = panelGrad;
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Top specular rim highlight
  const spec = ctx.createLinearGradient(
    cx - boxW * 0.35,
    cy - boxH / 2,
    cx + boxW * 0.35,
    cy - boxH / 2,
  );
  spec.addColorStop(0, "transparent");
  spec.addColorStop(0.5, `${scene.accentHex}88`);
  spec.addColorStop(1, "transparent");
  ctx.strokeStyle = spec;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - boxW * 0.35, cy - boxH / 2 + 1);
  ctx.lineTo(cx + boxW * 0.35, cy - boxH / 2 + 1);
  ctx.stroke();

  ctx.save();
  roundRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 26);
  ctx.clip();

  const unit = Math.min(boxW, boxH) / 100;

  if (scene.id === "hook") {
    const chaos = [
      { label: "$10 / month", x: -34, y: -22, rot: -12, col: "#E06C75" },
      { label: "No Wi-Fi!", x: 30, y: -18, rot: 9, col: "#F59E0B" },
      { label: "14 Open Tabs", x: -28, y: 20, rot: 7, col: "#9B7BF7" },
      { label: "Cloud Lag…", x: 26, y: 18, rot: -10, col: "#4F86E8" },
    ];
    const collapse = easeOutCubic((localT - 0.52) / 0.32);

    chaos.forEach((c, i) => {
      const pop = easeOutBack((localSec - i * 0.26) / 0.52);
      const px = cx + c.x * unit * (1 - collapse * 0.92);
      const py =
        cy +
        c.y * unit * (1 - collapse * 0.92) +
        Math.sin(localSec * 3 + i) * 5 * (1 - collapse);
      const scale = pop * (1 - collapse * 0.85);
      if (scale <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = clamp01(pop) * (1 - collapse);
      ctx.translate(px, py);
      ctx.rotate((c.rot * (1 - collapse) * Math.PI) / 180);
      ctx.scale(scale, scale);
      roundRect(ctx, -16 * unit, -6.5 * unit, 32 * unit, 13 * unit, 3 * unit);
      ctx.fillStyle = `${c.col}26`;
      ctx.fill();
      ctx.strokeStyle = c.col;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `700 ${Math.max(12, 3.8 * unit)}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.label, 0, 0);
      ctx.restore();
    });

    const calm = easeOutBack((localT - 0.56) / 0.3);
    if (calm > 0.01) {
      drawEchoLogo(ctx, cx, cy, 34 * unit * calm, clamp01(calm));
    }
  } else if (scene.id === "reveal") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(localSec * 0.65);
    ctx.strokeStyle = "#E5A235";
    ctx.lineWidth = 2.6;
    ctx.setLineDash([45 * unit, 140 * unit]);
    ctx.beginPath();
    ctx.arc(0, 0, 38 * unit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const colors = ["#E06C75", "#9B7BF7", "#5EA37A", "#4F86E8", "#E5A235"];
    colors.forEach((col, i) => {
      const fan = easeOutBack((localSec - i * 0.12) / 0.6);
      const offset = (i - 2) * 14 * unit * fan;
      const rot = (i - 2) * 8 * fan;
      const yLift =
        i === 4
          ? -6 * unit + Math.sin(localSec * 2.5) * 3
          : Math.abs(i - 2) * 4 * unit;
      ctx.save();
      ctx.translate(cx + offset, cy + yLift);
      ctx.rotate((rot * Math.PI) / 180);
      roundRect(ctx, -11 * unit, -16 * unit, 22 * unit, 32 * unit, 3 * unit);
      ctx.fillStyle = "#161B26";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = col;
      roundRect(ctx, -11 * unit, -16 * unit, 22 * unit, 4.5 * unit, 2 * unit);
      ctx.fill();
      if (i === 4) {
        ctx.fillStyle = "#FDE68A";
        ctx.font = `800 ${4.4 * unit}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          `v${LATEST_RELEASE_VERSION.replace(/\.0$/, "")}`,
          0,
          2 * unit,
        );
      }
      ctx.restore();
    });

    // Platform badge strip clearly marking Android Upcoming
    roundRect(
      ctx,
      cx - 34 * unit,
      cy + 28 * unit,
      68 * unit,
      8.5 * unit,
      4 * unit,
    );
    ctx.fillStyle = "rgba(229, 162, 53, 0.16)";
    ctx.fill();
    ctx.strokeStyle = "#E5A235";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#FDE68A";
    ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "Windows · Web PWA · Android (Upcoming)",
      cx,
      cy + 32.3 * unit,
    );
  } else if (scene.id === "echochatbot") {
    const engineIdx = localT > 0.45 ? 1 : 0;
    // Top Engine Switch
    roundRect(
      ctx,
      cx - 35 * unit,
      cy - 34 * unit,
      70 * unit,
      9 * unit,
      4.5 * unit,
    );
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ["Gemini Cloud", "Local Ollama"].forEach((label, i) => {
      const active = i === engineIdx;
      roundRect(
        ctx,
        cx - 34 * unit + i * 35 * unit,
        cy - 33 * unit,
        33 * unit,
        7 * unit,
        3.5 * unit,
      );
      ctx.fillStyle = active ? "#4F86E8" : "transparent";
      ctx.fill();
      ctx.fillStyle = active ? "#0B0E14" : "rgba(255,255,255,0.65)";
      ctx.font = `700 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx - 17.5 * unit + i * 35 * unit, cy - 29.5 * unit);
    });

    // User bubble
    roundRect(
      ctx,
      cx - 8 * unit,
      cy - 20 * unit,
      43 * unit,
      12 * unit,
      3 * unit,
    );
    ctx.fillStyle = "rgba(229,162,53,0.18)";
    ctx.fill();
    ctx.strokeStyle = "rgba(229,162,53,0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#FDE68A";
    ctx.font = `600 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(
      "Summarize my exam notes (বাংলা)",
      cx - 5 * unit,
      cy - 14 * unit,
    );

    // Streaming AI bubble
    roundRect(
      ctx,
      cx - 35 * unit,
      cy - 3 * unit,
      66 * unit,
      24 * unit,
      3.2 * unit,
    );
    ctx.fillStyle = "#141B29";
    ctx.fill();
    ctx.strokeStyle = "#4F86E8";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `600 ${2.9 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    const reply = "3 key takeaways from your vault:";
    const shown = reply.slice(
      0,
      Math.min(reply.length, Math.floor(localSec * 14)),
    );
    ctx.fillText(
      shown + (Math.floor(localSec * 3) % 2 === 0 ? "|" : ""),
      cx - 31 * unit,
      cy + 4 * unit,
    );
    ctx.fillStyle = "#60A5FA";
    ctx.font = `700 ${2.7 * unit}px ui-monospace, monospace`;
    ctx.fillText(
      "[[BCS Notes]]  [[Macro Economics]]",
      cx - 31 * unit,
      cy + 12 * unit,
    );

    // One-click action chips
    ["Insert", "Task", "Flashcards", "Save Note"].forEach((act, i) => {
      const ax = cx - 35 * unit + i * 17.8 * unit;
      roundRect(ctx, ax, cy + 25 * unit, 16.2 * unit, 8 * unit, 2.2 * unit);
      ctx.fillStyle = "rgba(79,134,232,0.18)";
      ctx.fill();
      ctx.fillStyle = "#BFDBFE";
      ctx.font = `700 ${2.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(act, ax + 8.1 * unit, cy + 29 * unit);
    });
  } else if (scene.id === "daily-brief" || scene.id === "command-dashboard") {
    const cards = [
      ["Dashboard", "Bento", "#F59E0B"],
      ["Prayer", "5/5", "#10B981"],
      ["Study Hub", "GPA", "#8B5CF6"],
    ];
    cards.forEach(([lbl, val, col], i) => {
      const p = easeOutBack((localSec - i * 0.16) / 0.5);
      const bx = cx - 25 * unit + i * 25 * unit;
      ctx.save();
      ctx.translate(bx, cy - 16 * unit);
      ctx.scale(p, p);
      roundRect(ctx, -11 * unit, -13 * unit, 22 * unit, 26 * unit, 3 * unit);
      ctx.fillStyle = "#151B26";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = `800 ${5.2 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(val, 0, -2.5 * unit);
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.font = `600 ${2.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.fillText(lbl, 0, 7 * unit);
      ctx.restore();
    });

    // 16-Sound Chime Studio visualizer
    roundRect(
      ctx,
      cx - 36 * unit,
      cy + 5 * unit,
      72 * unit,
      25 * unit,
      3.5 * unit,
    );
    ctx.fillStyle = "#121722";
    ctx.fill();
    ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    const barCount = 18;
    for (let i = 0; i < barCount; i += 1) {
      const bh = (3 + Math.abs(Math.sin(localSec * 4 + i * 0.6)) * 10) * unit;
      roundRect(
        ctx,
        cx - 31 * unit + i * 3.55 * unit,
        cy + 14.5 * unit - bh / 2,
        2 * unit,
        bh,
        1 * unit,
      );
      ctx.fillStyle = i % 3 === 0 ? "#10B981" : "#38BDF8";
      ctx.fill();
    }
    ctx.fillStyle = "#A7F3D0";
    ctx.font = `700 ${2.6 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      "Tasbih Dial · Exams · 16 Handcrafted Chimes",
      cx,
      cy + 25.5 * unit,
    );
  } else if (scene.id === "starter-packs" || scene.id === "study-hub") {
    const covers = [
      ["Amber Sunrise", "#F59E0B", "#EC4899"],
      ["Ocean Glass", "#0EA5E9", "#6366F1"],
      ["Botanical Calm", "#10B981", "#06B6D4"],
      ["Midnight Aurora", "#8B5CF6", "#3B82F6"],
    ];
    covers.forEach(([name, c1, c2], i) => {
      const p = easeOutCubic((localSec - i * 0.14) / 0.45);
      const py = cy - 26 * unit + i * 14 * unit;
      ctx.save();
      ctx.globalAlpha = p;
      const g = ctx.createLinearGradient(
        cx - 36 * unit,
        py,
        cx - 4 * unit,
        py + 10.5 * unit,
      );
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      roundRect(ctx, cx - 36 * unit, py, 34 * unit, 10.5 * unit, 2.5 * unit);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      roundRect(ctx, cx - 36 * unit, py, 34 * unit, 10.5 * unit, 2.5 * unit);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(name, cx - 33 * unit, py + 5.25 * unit);
      ctx.restore();
    });

    // 24 Minimalist Icons Grid
    const icons = ["✦", "◈", "☾", "⌘", "❋", "◩", "◎", "⚑", "❖"];
    icons.forEach((glyph, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const gx = cx + 6 * unit + col * 10.5 * unit;
      const gy = cy - 22 * unit + row * 12 * unit;
      roundRect(ctx, gx, gy, 8.8 * unit, 9.5 * unit, 2.2 * unit);
      ctx.fillStyle =
        idx === 0 ? "rgba(236,72,153,0.28)" : "rgba(255,255,255,0.08)";
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? "#EC4899" : "rgba(255,255,255,0.16)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `700 ${4.2 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(glyph, gx + 4.4 * unit, gy + 4.75 * unit);
    });
    ctx.fillStyle = "#F9A8D4";
    ctx.font = `700 ${2.6 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("12 Covers · 24 Custom Icons", cx + 21 * unit, cy + 25 * unit);
  } else if (scene.id === "echocanvas") {
    const panX = Math.sin(localSec * 0.6) * 5;
    const drawNode = (
      x: number,
      y: number,
      title: string,
      sub: string,
      col: string,
      scale: number,
    ) => {
      if (scale <= 0.02) return;
      ctx.save();
      ctx.translate(x + panX, y);
      ctx.scale(scale, scale);
      roundRect(ctx, -18 * unit, -12 * unit, 36 * unit, 24 * unit, 3 * unit);
      ctx.fillStyle = "#141925";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = col;
      roundRect(ctx, -18 * unit, -12 * unit, 36 * unit, 2.8 * unit, 1.3 * unit);
      ctx.fill();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `700 ${3.4 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(title, -14 * unit, -2.5 * unit);
      ctx.fillStyle = "rgba(245,247,250,0.68)";
      ctx.font = `500 ${2.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.fillText(sub, -14 * unit, 4.5 * unit);
      ctx.restore();
    };

    drawNode(
      cx - 21 * unit,
      cy - 12 * unit,
      "Active Note",
      "Resizable Split Pane",
      "#4F86E8",
      easeOutBack(localSec / 0.55),
    );
    drawNode(
      cx + 21 * unit,
      cy - 12 * unit,
      "PDF Annotator",
      "Highlights & Formulas",
      "#06B6D4",
      easeOutBack((localSec - 0.35) / 0.55),
    );

    // Drag divider pill
    roundRect(
      ctx,
      cx + panX - 1.2 * unit,
      cy - 22 * unit,
      2.4 * unit,
      20 * unit,
      1.2 * unit,
    );
    ctx.fillStyle = "#38BDF8";
    ctx.fill();

    // Clipped flashcard bar
    roundRect(
      ctx,
      cx - 34 * unit,
      cy + 12 * unit,
      68 * unit,
      12 * unit,
      2.8 * unit,
    );
    ctx.fillStyle = "rgba(6, 182, 212, 0.16)";
    ctx.fill();
    ctx.strokeStyle = "#06B6D4";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#67E8F9";
    ctx.font = `700 ${3 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "Highlight Quote → Clip to Note or Flashcard ✓",
      cx,
      cy + 18 * unit,
    );
  } else if (scene.id === "smart-review") {
    const pct = Math.round(98 * easeOutCubic(localSec / 1.8));
    const rx = cx - 20 * unit;
    ctx.lineWidth = 3.2 * unit;
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.arc(rx, cy, 17 * unit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#6366F1";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(
      rx,
      cy,
      17 * unit,
      -Math.PI / 2,
      -Math.PI / 2 + (Math.PI * 2 * pct) / 100,
    );
    ctx.stroke();
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `800 ${6.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ZEN", rx, cy - 1.5 * unit);
    ctx.fillStyle = "rgba(199,210,254,0.85)";
    ctx.font = `600 ${2.4 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("FOCUS MODE", rx, cy + 6.5 * unit);

    [
      ["Auto-Hide Toolbars", "#6366F1"],
      ["Scroll-Tracked TOC", "#38BDF8"],
      ["Foldable Sections", "#A78BFA"],
      ["Drag-Reorder Blocks", "#22C55E"],
    ].forEach(([label, col], i) => {
      const p = easeOutBack((localSec - 0.3 - i * 0.16) / 0.5);
      const ly = cy - 22 * unit + i * 12.5 * unit;
      ctx.save();
      ctx.globalAlpha = clamp01(p);
      roundRect(ctx, cx + 4 * unit, ly, 36 * unit, 9.5 * unit, 2 * unit);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx + 9 * unit, ly + 4.75 * unit, 1.4 * unit, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `600 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(label, cx + 13 * unit, ly + 4.75 * unit);
      ctx.restore();
    });
  } else if (scene.id === "habits" || scene.id === "prayer-tasbih") {
    // 7 Living Animated Backgrounds + Solar Sync arc
    const scenes = [
      { t: "Fajr · Aurora", c: "#38BDF8" },
      { t: "Dhuhr · Ocean", c: "#0EA5E9" },
      { t: "Maghrib · Sunset", c: "#F59E0B" },
      { t: "Isha · Starlight", c: "#8B5CF6" },
    ];
    const activeIdx = Math.floor(localSec * 0.45) % scenes.length;
    const waveGrad = ctx.createLinearGradient(
      cx - 38 * unit,
      cy - 26 * unit,
      cx + 38 * unit,
      cy + 28 * unit,
    );
    waveGrad.addColorStop(0, scenes[activeIdx].c);
    waveGrad.addColorStop(0.5, scenes[(activeIdx + 1) % scenes.length].c);
    waveGrad.addColorStop(1, "#0F172A");
    roundRect(
      ctx,
      cx - 38 * unit,
      cy - 24 * unit,
      76 * unit,
      48 * unit,
      5 * unit,
    );
    ctx.fillStyle = waveGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Animated sun/moon arc
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.setLineDash([3 * unit, 3 * unit]);
    ctx.beginPath();
    ctx.arc(cx, cy + 16 * unit, 28 * unit, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const sunAngle = Math.PI + ((localSec * 0.35) % 1) * Math.PI;
    const sx = cx + Math.cos(sunAngle) * 28 * unit;
    const sy = cy + 16 * unit + Math.sin(sunAngle) * 28 * unit;
    ctx.fillStyle = "#FEF08A";
    ctx.beginPath();
    ctx.arc(sx, sy, 4.4 * unit, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${3.6 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(scenes[activeIdx].t, cx, cy + 10 * unit);
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = `600 ${2.4 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText(
      "7 Living Backgrounds · Auto Offline Solar Sync",
      cx,
      cy + 18 * unit,
    );
  } else if (scene.id === "recall") {
    // On This Day + 26-Week Activity Heatmap
    roundRect(
      ctx,
      cx - 37 * unit,
      cy - 29 * unit,
      74 * unit,
      21 * unit,
      3.5 * unit,
    );
    ctx.fillStyle = "#141B26";
    ctx.fill();
    ctx.strokeStyle = "#22C55E";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#86EFAC";
    ctx.font = `700 ${2.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "ON THIS DAY · MOOD & GRATITUDE STAMP",
      cx - 32 * unit,
      cy - 22.5 * unit,
    );
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `700 ${3.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText(
      "“Small calm steps build lasting clarity.”",
      cx - 32 * unit,
      cy - 14.5 * unit,
    );

    // Mini yearly mosaic
    const cols = 16;
    const rows = 5;
    const cell = 3.8 * unit;
    const gap = 1.0 * unit;
    const gridW = cols * cell + (cols - 1) * gap;
    const gx = cx - gridW / 2;
    const gy = cy - 1 * unit;
    const palette = [
      "rgba(255,255,255,0.08)",
      "#22C55E44",
      "#22C55E88",
      "#22C55E",
      "#E5A235",
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wave = clamp01((localSec * 1.4 - (c * 0.1 + r * 0.08)) * 2);
        const seed = (r * 13 + c * 29) % 10;
        const level =
          wave > 0.1
            ? seed < 2
              ? 0
              : seed < 4
                ? 1
                : seed < 6
                  ? 2
                  : seed < 9
                    ? 3
                    : 4
            : 0;
        ctx.fillStyle = palette[level];
        roundRect(
          ctx,
          gx + c * (cell + gap),
          gy + r * (cell + gap),
          cell,
          cell,
          0.9 * unit,
        );
        ctx.fill();
      }
    }
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `600 ${2.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Notes · Study Focus · Habits · Prayers", cx, cy + 28 * unit);
  } else if (scene.id === "focus" || scene.id === "sound-studio") {
    // Floating Glass Selection Toolbar + Tactile Sound Wave
    roundRect(
      ctx,
      cx - 36 * unit,
      cy - 22 * unit,
      72 * unit,
      13 * unit,
      4 * unit,
    );
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ["B", "I", "Highlight", "To-Do", "[[Link]]", "Q::A"].forEach((item, i) => {
      const ix = cx - 32 * unit + i * 11 * unit;
      roundRect(ctx, ix, cy - 19 * unit, 9.8 * unit, 7 * unit, 1.8 * unit);
      ctx.fillStyle =
        i === 5
          ? "#E5A235"
          : i === 2
            ? "rgba(217,119,6,0.45)"
            : "rgba(255,255,255,0.1)";
      ctx.fill();
      ctx.fillStyle = i === 5 ? "#0B0D10" : "#F5F7FA";
      ctx.font = `700 ${2.2 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item, ix + 4.9 * unit, cy - 15.5 * unit);
    });

    // Tactile keystroke audio bars
    ["Type", "Pen", "Thock", "Carriage", "Paper"].forEach((ch, i) => {
      const fx = cx - 22 * unit + i * 11 * unit;
      const trackH = 22 * unit;
      const topBarY = cy - 1 * unit;
      const level =
        0.28 + (Math.sin(localSec * 2.4 + i * 1.1) * 0.5 + 0.5) * 0.65;
      roundRect(ctx, fx - 2.2 * unit, topBarY, 4.4 * unit, trackH, 2 * unit);
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fill();
      roundRect(
        ctx,
        fx - 2.2 * unit,
        topBarY + trackH * (1 - level),
        4.4 * unit,
        trackH * level,
        2 * unit,
      );
      ctx.fillStyle = i === 0 ? "#E5A235" : "#D97706";
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.font = `600 ${2.3 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(ch, fx, topBarY + trackH + 5 * unit);
    });
  } else if (scene.id === "security") {
    roundRect(
      ctx,
      cx - 38 * unit,
      cy - 22 * unit,
      34 * unit,
      22 * unit,
      3 * unit,
    );
    ctx.fillStyle = "#151B27";
    ctx.fill();
    ctx.strokeStyle = "#5EA37A";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#86EFAC";
    ctx.font = `700 ${2.6 * unit}px ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("{{hijriDate}}", cx - 21 * unit, cy - 14 * unit);
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `600 ${2.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("Smart Templates", cx - 21 * unit, cy - 6.5 * unit);

    roundRect(
      ctx,
      cx + 4 * unit,
      cy - 22 * unit,
      34 * unit,
      22 * unit,
      3 * unit,
    );
    ctx.fillStyle = "rgba(229,162,53,0.18)";
    ctx.fill();
    ctx.strokeStyle = "#E5A235";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#FDE68A";
    ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("Sticky Pop-Out", cx + 21 * unit, cy - 14 * unit);
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `500 ${2.3 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("Always-On-Top PiP", cx + 21 * unit, cy - 6.5 * unit);

    [
      ["AES-GCM-256", "#5EA37A"],
      ["Duress PIN", "#E5A235"],
      ["LAN Sync", "#4F86E8"],
    ].forEach(([txt, col], i) => {
      const bx = cx - 28 * unit + i * 28 * unit;
      roundRect(
        ctx,
        bx - 12.5 * unit,
        cy + 12 * unit,
        25 * unit,
        9 * unit,
        4.5 * unit,
      );
      ctx.fillStyle = `${col}22`;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `700 ${2.6 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.fillText(txt, bx, cy + 16.5 * unit);
    });
  } else if (scene.id === "cta") {
    const pulse = 1 + Math.sin(localSec * 3.5) * 0.035;
    drawEchoLogo(ctx, cx, cy - 19 * unit, 25 * unit, 1);

    ctx.fillStyle = "#F5F7FA";
    ctx.font = `800 ${7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`EchoFlow v${LATEST_RELEASE_VERSION}`, cx, cy + 0.5 * unit);

    ctx.fillStyle = "#E5A235";
    ctx.font = `700 ${3.1 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText(
      "Ed25519 Keys · bKash · Nagad · Rocket · Card",
      cx,
      cy + 10 * unit,
    );

    ctx.save();
    ctx.translate(cx, cy + 24 * unit);
    ctx.scale(pulse, pulse);
    roundRect(ctx, -27 * unit, -6.5 * unit, 54 * unit, 13 * unit, 6.5 * unit);
    ctx.fillStyle = "#E5A235";
    ctx.fill();
    ctx.fillStyle = "#0D1015";
    ctx.font = `800 ${3.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("Get EchoFlow Today →", 0, 0);
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

export function renderPromoFrame(
  ctx: CanvasRenderingContext2D,
  actualWidth: number,
  actualHeight: number,
  elapsedSec: number,
  subtitleMode: PromoSubtitleMode = "both",
): PromoScene {
  const { scene, localSec, localT, cue, cueT } = getSceneAtTime(elapsedSec);
  const isVertical = actualHeight > actualWidth;
  // Normalized logical coordinate space so 1080p renders as crisp 1.5x vector HD
  const width = isVertical ? 720 : 1280;
  const height = isVertical ? 1280 : 720;

  ctx.save();
  ctx.scale(actualWidth / width, actualHeight / height);

  // Opening EchoFlow BootLoader Intro — full-bleed across both 16:9 and 9:16 mobile!
  if (scene.id === "loader-intro") {
    renderEchoLoaderFrame(ctx, width, height, localT, "dark");
    ctx.restore();
    return scene;
  }

  drawStageBackground(ctx, width, height, scene.accentHex, elapsedSec);

  const fadeIn = easeOutCubic(localSec / 0.45);
  const fadeOut = localT > 0.94 ? clamp01((1 - localT) / 0.06) : 1;
  const alpha = fadeIn * fadeOut;
  const enterY = (1 - easeOutCubic(localSec / 0.55)) * 22;

  // Mobile-safe padding (clears Reels/TikTok status bar, right-side icons & caption tray)
  const padX = isVertical ? 52 : 54;
  const topY = isVertical ? 68 : 26;
  const barGap = 5;
  const totalBarW = width - padX * 2;
  const segW =
    (totalBarW - barGap * (PROMO_SCENES.length - 1)) / PROMO_SCENES.length;
  PROMO_SCENES.forEach((_, i) => {
    const sx = padX + i * (segW + barGap);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    roundRect(ctx, sx, topY, segW, 5, 2.5);
    ctx.fill();
    const fill = i < scene.index ? 1 : i === scene.index ? clamp01(localT) : 0;
    if (fill > 0) {
      ctx.fillStyle = scene.accentHex;
      roundRect(ctx, sx, topY, segW * fill, 5, 2.5);
      ctx.fill();
      if (i === scene.index) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(sx + segW * fill, topY + 2.5, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Brand header
  drawEchoLogo(ctx, padX + 18, topY + 38, 30, 1);
  ctx.fillStyle = "#F5F7FA";
  ctx.font = `800 ${isVertical ? 22 : 20}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`EchoFlow v${LATEST_RELEASE_VERSION}`, padX + 42, topY + 38);

  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.font = `600 ${isVertical ? 17 : 16}px ui-monospace, monospace`;
  ctx.textAlign = "right";
  ctx.fillText(
    `${formatTimecode(elapsedSec)} / ${formatTimecode(PROMO_TOTAL_DURATION_SEC)}`,
    width - padX,
    topY + 38,
  );

  // Content stage with smooth spring-settle slide
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(0, enterY);

  const sceneLabel = `${String(scene.index + 1).padStart(2, "0")} / ${PROMO_SCENES.length} · ${scene.badge}`;

  if (isVertical) {
    // Sleek kicker pill
    ctx.font = '800 15px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const pillW = ctx.measureText(sceneLabel).width + 32;
    roundRect(ctx, width / 2 - pillW / 2, topY + 86, pillW, 30, 15);
    ctx.fillStyle = `${scene.accentHex}24`;
    ctx.fill();
    ctx.strokeStyle = `${scene.accentHex}66`;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = scene.accentHex;
    ctx.textAlign = "center";
    ctx.fillText(sceneLabel, width / 2, topY + 101);

    ctx.fillStyle = "#F5F7FA";
    ctx.font = '800 38px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const lines = wrapAllLines(ctx, scene.headline, width - padX * 2).slice(
      0,
      2,
    );
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, topY + 158 + i * 48);
    });

    const stageY = height * 0.46;
    const stageH = Math.min(410, height * 0.32);
    drawSceneVisual(
      ctx,
      scene,
      localSec,
      localT,
      width / 2,
      stageY,
      width - padX * 1.85,
      stageH,
    );

    const chipY = stageY + stageH / 2 + 38;
    ctx.fillStyle = "rgba(245,247,250,0.92)";
    ctx.font = '700 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(scene.bullets.join("   •   "), width / 2, chipY);
  } else {
    const leftX = padX;
    const leftW = width * 0.4;
    ctx.fillStyle = scene.accentHex;
    ctx.font = '800 15px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(sceneLabel, leftX, height * 0.27);

    ctx.fillStyle = "#F5F7FA";
    ctx.font = '800 38px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const lines = wrapAllLines(ctx, scene.headline, leftW).slice(0, 3);
    lines.forEach((line, i) => {
      ctx.fillText(line, leftX, height * 0.36 + i * 46);
    });

    const bStartY = height * 0.36 + lines.length * 46 + 16;
    scene.bullets.forEach((b, i) => {
      const p = easeOutCubic((localSec - 0.14 - i * 0.12) / 0.4);
      const by = bStartY + i * 36;
      ctx.save();
      ctx.globalAlpha = alpha * p;
      ctx.fillStyle = scene.accentHex;
      ctx.beginPath();
      ctx.arc(leftX + 7, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(245,247,250,0.9)";
      ctx.font = '600 19px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(b, leftX + 22, by);
      ctx.restore();
    });

    const stageW = width * 0.49;
    const stageH = height * 0.54;
    drawSceneVisual(
      ctx,
      scene,
      localSec,
      localT,
      width - padX - stageW / 2,
      height * 0.45,
      stageW,
      stageH,
    );
  }
  ctx.restore();

  // Word-by-word synced subtitle bar (safe above mobile Reels/TikTok controls)
  if (subtitleMode !== "none") {
    const subPadX = isVertical ? 44 : 68;
    const subBoxW = width - subPadX * 2;
    const subBoxH =
      subtitleMode === "both"
        ? isVertical
          ? 188
          : 122
        : isVertical
          ? 124
          : 82;
    const subY = height - subBoxH - (isVertical ? 116 : 22);

    roundRect(ctx, subPadX, subY, subBoxW, subBoxH, 18);
    ctx.fillStyle = "rgba(6, 8, 12, 0.90)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Subtle cue progress bar along top edge of caption card
    roundRect(
      ctx,
      subPadX + 14,
      subY + 5,
      (subBoxW - 28) * clamp01(cueT),
      2.5,
      1.5,
    );
    ctx.fillStyle = scene.accentHex;
    ctx.fill();

    const innerW = subBoxW - 44;
    const bnFont =
      '"Hind Siliguri", "Noto Sans Bengali", "Segoe UI", sans-serif';
    const enFont = '"Plus Jakarta Sans", "Segoe UI", sans-serif';

    if (subtitleMode === "both") {
      const splitY = subY + subBoxH * 0.5;
      drawWordSyncedLines(
        ctx,
        cue.bn,
        width / 2,
        subY + subBoxH * 0.29,
        innerW,
        subBoxH * 0.42,
        bnFont,
        isVertical ? 23 : 21,
        cueT,
        "#FDE68A",
        "#FFFFFF",
        "rgba(253, 230, 138, 0.55)",
      );
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(subPadX + 24, splitY, subBoxW - 48, 1);
      drawWordSyncedLines(
        ctx,
        cue.en,
        width / 2,
        subY + subBoxH * 0.74,
        innerW,
        subBoxH * 0.42,
        enFont,
        isVertical ? 20 : 19,
        cueT,
        "#F5F7FA",
        "#FDE68A",
        "rgba(245, 247, 250, 0.52)",
      );
    } else if (subtitleMode === "bn") {
      drawWordSyncedLines(
        ctx,
        cue.bn,
        width / 2,
        subY + subBoxH * 0.52,
        innerW,
        subBoxH * 0.78,
        bnFont,
        isVertical ? 27 : 24,
        cueT,
        "#FDE68A",
        "#FFFFFF",
        "rgba(253, 230, 138, 0.55)",
      );
    } else {
      drawWordSyncedLines(
        ctx,
        cue.en,
        width / 2,
        subY + subBoxH * 0.52,
        innerW,
        subBoxH * 0.78,
        enFont,
        isVertical ? 24 : 22,
        cueT,
        "#F5F7FA",
        "#FDE68A",
        "rgba(245, 247, 250, 0.52)",
      );
    }
  }

  ctx.restore();
  return scene;
}

/* ------------------------------------------------------------------ */
/* Soft Offline Web Audio Ambient Soundtrack (No external MP3 needed) */
/* ------------------------------------------------------------------ */

export function startPromoAmbientScore(
  ctx: AudioContext,
  destination: AudioNode,
): () => void {
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 1.8);
  master.connect(destination);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(900, ctx.currentTime);
  filter.connect(master);

  const freqs = [130.81, 196.0, 246.94, 329.63];
  const oscs = freqs.map((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = i % 2 === 0 ? "sine" : "triangle";
    osc.frequency.setValueAtTime(f, ctx.currentTime);
    const g = ctx.createGain();
    g.gain.setValueAtTime(i === 0 ? 0.45 : 0.2, ctx.currentTime);
    osc.connect(g);
    g.connect(filter);
    osc.start();
    return osc;
  });

  const chimeTimer = window.setInterval(() => {
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const notes = [523.25, 587.33, 659.25, 783.99];
      o.type = "sine";
      o.frequency.setValueAtTime(
        notes[Math.floor(Math.random() * notes.length)],
        now,
      );
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
      o.connect(g);
      g.connect(master);
      o.start(now);
      o.stop(now + 1.35);
    } catch {
      // Ignore audio stop errors
    }
  }, 5600);

  return () => {
    window.clearInterval(chimeTimer);
    try {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      window.setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // ignore
          }
        });
      }, 450);
    } catch {
      // ignore
    }
  };
}

export interface RecordPromoOptions {
  aspect: PromoVideoAspect;
  quality?: PromoVideoQuality;
  subtitleMode: PromoSubtitleMode;
  includeMusic: boolean;
  onProgress?: (pct: number, elapsedSec: number) => void;
  signal?: AbortSignal;
}

export async function recordPromoVideo({
  aspect,
  quality = "1080p",
  subtitleMode,
  includeMusic,
  onProgress,
  signal,
}: RecordPromoOptions): Promise<RecorderFormatInfo> {
  const isFullHd = quality === "1080p";
  const width =
    aspect === "vertical" ? (isFullHd ? 1080 : 720) : isFullHd ? 1920 : 1280;
  const height =
    aspect === "vertical" ? (isFullHd ? 1920 : 1280) : isFullHd ? 1080 : 720;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const stream = canvas.captureStream(30);
  let audioCtx: AudioContext | null = null;
  let stopAudio: (() => void) | null = null;

  if (includeMusic) {
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtx = new AudioCtor();
      const dest = audioCtx.createMediaStreamDestination();
      stopAudio = startPromoAmbientScore(audioCtx, dest);
      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    } catch {
      // Fallback to silent video if Web Audio unavailable
    }
  }

  const fmt = pickBestVideoRecorderFormat(includeMusic && audioCtx !== null);
  const recorderOptions: MediaRecorderOptions = {
    mimeType: fmt.mimeType,
    videoBitsPerSecond: isFullHd ? 8_000_000 : 4_500_000,
    ...(includeMusic && audioCtx ? { audioBitsPerSecond: 192_000 } : {}),
  };

  const recorder = new MediaRecorder(stream, recorderOptions);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  let aborted = false;
  const onAbort = () => {
    aborted = true;
    try {
      if (recorder.state !== "inactive") recorder.stop();
    } catch {
      // ignore
    }
  };
  signal?.addEventListener("abort", onAbort);

  const done = new Promise<void>((resolve, reject) => {
    recorder.onerror = () => reject(new Error("Video recording failed."));
    recorder.onstop = () => {
      signal?.removeEventListener("abort", onAbort);
      stopAudio?.();
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      stream.getTracks().forEach((t) => t.stop());

      if (aborted) {
        reject(new DOMException("Cancelled", "AbortError"));
        return;
      }

      const blob = new Blob(chunks, {
        type: fmt.isMp4 ? "video/mp4" : "video/webm",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `echoflow-v${LATEST_RELEASE_VERSION}-sales-promo-${aspect === "vertical" ? "9x16" : "16x9"}-${quality}.${fmt.ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      resolve();
    };
  });

  renderPromoFrame(ctx, width, height, 0, subtitleMode);
  recorder.start(250);

  const startMs = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      if (aborted) {
        resolve();
        return;
      }
      const elapsedSec = (performance.now() - startMs) / 1000;
      const pct = Math.min(
        100,
        Math.round((elapsedSec / PROMO_TOTAL_DURATION_SEC) * 100),
      );
      renderPromoFrame(
        ctx,
        width,
        height,
        Math.min(elapsedSec, PROMO_TOTAL_DURATION_SEC),
        subtitleMode,
      );
      onProgress?.(pct, Math.min(elapsedSec, PROMO_TOTAL_DURATION_SEC));

      if (elapsedSec >= PROMO_TOTAL_DURATION_SEC) {
        if (recorder.state !== "inactive") recorder.stop();
        resolve();
        return;
      }
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  });

  await done;
  return fmt;
}

export const recordPromoVideoWebm = recordPromoVideo;
