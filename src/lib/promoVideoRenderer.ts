import { LATEST_RELEASE_VERSION } from "./carouselRenderer";

export type PromoVideoAspect = "landscape" | "vertical";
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
    id: "hook",
    title: "The Problem",
    badge: "TIRED OF CLUTTER?",
    accentHex: "#E06C75",
    durationSec: 9,
    headline: "Stop Paying Monthly for Scattered Apps",
    bullets: ["$10/mo Subscriptions", "Slow Without Wi-Fi", "Too Many Tabs"],
    cues: [
      {
        weight: 1,
        en: "Tired of paying monthly for scattered note apps",
        bn: "প্রতি মাসে আলাদা নোট অ্যাপে সাবস্ক্রিপশন ফি দিতে দিতে,",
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
    title: "Meet EchoFlow v3.5",
    badge: `ECHOFLOW v${LATEST_RELEASE_VERSION}`,
    accentHex: "#E5A235",
    durationSec: 10,
    headline: "Your Complete Offline-First Personal OS",
    bullets: ["Windows & Web PWA", "Android (Upcoming)", "100% Offline-First"],
    cues: [
      {
        weight: 1,
        en: `Meet EchoFlow v${LATEST_RELEASE_VERSION} — one calm, encrypted workspace`,
        bn: `পরিচিত হোন EchoFlow v${LATEST_RELEASE_VERSION}-এর সাথে—একটিই শান্ত, এনক্রিপ্টেড ওয়ার্কস্পেস,`,
      },
      {
        weight: 1,
        en: "built offline-first for Windows and Web, with Android upcoming.",
        bn: "Windows ও Web-এর জন্য ১০০% অফলাইন-ফার্স্ট, আর Android অ্যাপ আসছে শীঘ্রই।",
      },
    ],
  },
  {
    id: "echochatbot",
    title: "EchoChatbot & Think",
    badge: "AI STUDIO · CTRL+J",
    accentHex: "#4F86E8",
    durationSec: 11,
    headline: "Streaming Chat, Ollama & Deep Think",
    bullets: [
      "Gemini + Local Ollama",
      "[[Note]] Citations",
      "16 Think Templates",
    ],
    cues: [
      {
        weight: 1,
        en: "Press Ctrl+J for EchoChatbot with live streaming replies",
        bn: "Ctrl+J চাপলেই খুলবে EchoChatbot—লাইভ স্ট্রিমিং রিপ্লাই আর নোট সাইটেশনসহ,",
      },
      {
        weight: 1.05,
        en: "plus 100% offline Local Ollama and 16 Deep Think presets",
        bn: "সাথে ১০০% অফলাইন Local Ollama আর ১৬টি Deep Think টেমপ্লেট।",
      },
      {
        weight: 0.75,
        en: "in English, Bangla, or bilingual — encrypted notes stay private.",
        bn: "EN, বাংলা বা দুটোতেই—এনক্রিপ্টেড নোট কখনোই বাইরে যায় না।",
      },
    ],
  },
  {
    id: "daily-brief",
    title: "Daily Brief & Voice",
    badge: "MORNING DASHBOARD",
    accentHex: "#F59E0B",
    durationSec: 10,
    headline: "Daily Brief & Voice Note Studio",
    bullets: [
      "Tasks · Cards · Habits",
      "Audio Transcription",
      "Flashcards & Tasks",
    ],
    cues: [
      {
        weight: 1,
        en: "Start every morning with Daily Brief: due tasks, flashcards,",
        bn: "সকাল শুরু করুন Daily Brief দিয়ে—আজকের টাস্ক, ফ্ল্যাশকার্ড,",
      },
      {
        weight: 1,
        en: "habits, and focus goals together on one calm screen.",
        bn: "হ্যাবিট চেক-ইন আর ফোকাস গোল এক স্ক্রিনেই।",
      },
      {
        weight: 1,
        en: "Record voice notes and turn transcripts into tasks or flashcards.",
        bn: "ভয়েস নোট রেকর্ড করুন—ট্রান্সক্রিপ্ট থেকে মুহূর্তেই ফ্ল্যাশকার্ড ও টাস্ক বানান।",
      },
    ],
  },
  {
    id: "starter-packs",
    title: "Vault Packs & Graph",
    badge: "STARTER BUNDLES",
    accentHex: "#9B7BF7",
    durationSec: 10,
    headline: "Starter Vault Packs & Graph Cleanup",
    bullets: [
      "BCS · MBBS · Founders",
      "Orphan & Dup Finder",
      "1-Click Backlinks",
    ],
    cues: [
      {
        weight: 1,
        en: "Install ready-made .echovault starter packs for BCS, MBBS,",
        bn: "BCS, MBBS, ফ্রিল্যান্সার আর ফাউন্ডারদের জন্য রেডিমেড .echovault প্যাক,",
      },
      {
        weight: 1,
        en: "Freelancers, and Indie Founders in a single click.",
        bn: "এক ক্লিকেই আপনার ভল্টে ইনস্টল করুন।",
      },
      {
        weight: 1,
        en: "Graph Cleanup spots orphans, duplicates, clusters, and suggested links.",
        bn: "Graph Cleanup খুঁজে দেয় অরফান নোট, ডুপ্লিকেট, ক্লাস্টার আর নতুন ব্যাকলিংক।",
      },
    ],
  },
  {
    id: "echocanvas",
    title: "Canvas ↔ Block Studio",
    badge: "SPATIAL BLOCKS",
    accentHex: "#3CA6A6",
    durationSec: 10,
    headline: "Live Canvas Embeds & Formula Tables",
    bullets: [
      "Embedded Whiteboards",
      "Table · Board · Gallery",
      "=SUM() / =AVG()",
    ],
    cues: [
      {
        weight: 1,
        en: "Map ideas freely on EchoCanvas with sticky notes, arrows, and ink,",
        bn: "EchoCanvas-এ স্টিকি নোট, অ্যারো আর ইংক দিয়ে আইডিয়া সাজান,",
      },
      {
        weight: 1,
        en: "then embed live boards inside Block Studio pages with =SUM() tables.",
        bn: "আর সরাসরি Block Studio পেজে এমবেড করে =SUM() টেবিলসহ কাজ করুন।",
      },
    ],
  },
  {
    id: "smart-review",
    title: "Smart Views & Review",
    badge: "CLARITY & INSIGHT",
    accentHex: "#5EA37A",
    durationSec: 10,
    headline: "Smart Views & Deduped Weekly Review",
    bullets: ["Date Range & Regex", "Pinned Quick Chips", "Zero Double-Count"],
    cues: [
      {
        weight: 1,
        en: "Filter fast with date-range rules, safe regex, and pinned chips.",
        bn: "ডেট-রেঞ্জ, সেফ রেজেক্স আর পিন করা চিপ দিয়ে মুহূর্তেই ফিল্টার করুন।",
      },
      {
        weight: 1,
        en: "Unified Weekly Review links focus time to tasks without double-counting.",
        bn: "Weekly Review ফোকাস টাইম ও টাস্ক একসাথে মেলায়—কোনো ডাবল-কাউন্ট ছাড়াই।",
      },
    ],
  },
  {
    id: "habits",
    title: "Habits & Quiet Hours",
    badge: "CONSISTENCY",
    accentHex: "#E06C75",
    durationSec: 10,
    headline: "Quiet Hours Habits & 53-Week Mosaic",
    bullets: ["Respects Focus DND", "Streak Freeze Tokens", "Annual Mosaic"],
    cues: [
      {
        weight: 1,
        en: "Track daily or weekly habits and save streaks with freeze tokens.",
        bn: "ডেইলি বা সাপ্তাহিক হ্যাবিট ট্র্যাক করুন, ফ্রিজ টোকেন দিয়ে স্ট্রিক বাঁচান।",
      },
      {
        weight: 1,
        en: "Smart habit reminders respect Quiet Hours and active focus sessions.",
        bn: "রিমাইন্ডারগুলো Quiet Hours ও Focus DND মেনে নীরবে আপনাকে সহযোগিতা করে।",
      },
    ],
  },
  {
    id: "recall",
    title: "Cloze & Occlusion",
    badge: "ACTIVE RECALL",
    accentHex: "#3CA6A6",
    durationSec: 10,
    headline: "SM-2 Flashcards, Cloze & Image Occlusion",
    bullets: ["{{c1::Cloze}} Cards", "Diagram Occlusion", "30d Forecast"],
    cues: [
      {
        weight: 1,
        en: "Ace tough exams using SM-2 spaced repetition and Cloze cards,",
        bn: "SM-2 স্পেসড রিপিটিশন আর ক্লোজ কার্ড দিয়ে কঠিন পড়াও মনে রাখুন সহজে,",
      },
      {
        weight: 1,
        en: "plus diagram Image Occlusion, Cram Mode, and a 30-day forecast.",
        bn: "সাথে ইমেজ অক্লুশন, ক্র্যাম মোড আর ৩০ দিনের রিভিউ ফোরকাস্ট।",
      },
    ],
  },
  {
    id: "focus",
    title: "Binaural Focus",
    badge: "DEEP WORK AUDIO",
    accentHex: "#6366F1",
    durationSec: 10,
    headline: "Binaural Beats & 6-Channel Soundstage",
    bullets: [
      "Alpha · Theta · Beta",
      "6 Ambient Channels",
      "Focus Time Ledger",
    ],
    cues: [
      {
        weight: 1,
        en: "Drop into deep work with Alpha, Theta, or Beta binaural beats",
        bn: "আলফা, থিটা ও বিটা বাইনোরাল বিটসের সাথে ডুবে যান গভীর মনোযোগে,",
      },
      {
        weight: 1,
        en: "and a 6-channel ambient mixer linked to your Focus Time Ledger.",
        bn: "সাথে ৬-চ্যানেল অ্যাম্বিয়েন্ট মিক্সার আর ফোকাস টাইম লেজার।",
      },
    ],
  },
  {
    id: "security",
    title: "Security & Updates",
    badge: "PRIVATE & FAST",
    accentHex: "#5EA37A",
    durationSec: 10,
    headline: "AES-GCM-256, LAN Sync & In-App Changelog",
    bullets: ["Duress PIN Vault", "Wi-Fi / Hotspot Sync", "In-App Changelog"],
    cues: [
      {
        weight: 1,
        en: "Your vault stays encrypted on your device with AES-GCM-256 and Duress PIN.",
        bn: "AES-GCM-256 আর Duress PIN-এ আপনার ডেটা থাকবে পুরোপুরি নিরাপদ।",
      },
      {
        weight: 1,
        en: "Sync over local Wi-Fi and preview every update changelog before upgrading.",
        bn: "লোকাল ওয়াই-ফাই দিয়ে সিঙ্ক করুন, আর আপডেটের আগেই দেখে নিন কী নতুন এসেছে।",
      },
    ],
  },
  {
    id: "cta",
    title: `Get EchoFlow v${LATEST_RELEASE_VERSION}`,
    badge: "OFFLINE PRO KEYS",
    accentHex: "#E5A235",
    durationSec: 10,
    headline: "Own Your Calm Workspace Today",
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
  grad.addColorStop(0, "#07090D");
  grad.addColorStop(0.55, "#0C1018");
  grad.addColorStop(1, "#090C12");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const ox1 = w * (0.28 + Math.sin(globalSec * 0.45) * 0.12);
  const oy1 = h * (0.22 + Math.cos(globalSec * 0.35) * 0.08);
  const r1 = Math.max(w, h) * 0.42;
  const g1 = ctx.createRadialGradient(ox1, oy1, 0, ox1, oy1, r1);
  g1.addColorStop(0, `${accent}36`);
  g1.addColorStop(1, "transparent");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const ox2 = w * (0.78 + Math.cos(globalSec * 0.38) * 0.1);
  const oy2 = h * (0.68 + Math.sin(globalSec * 0.42) * 0.08);
  const r2 = Math.max(w, h) * 0.35;
  const g2 = ctx.createRadialGradient(ox2, oy2, 0, ox2, oy2, r2);
  g2.addColorStop(0, "#4F86E824");
  g2.addColorStop(1, "transparent");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(255,255,255,0.045)";
  const step = Math.round(Math.max(28, Math.min(44, w / 28)));
  const driftX = (globalSec * 8) % step;
  const driftY = (globalSec * 4) % step;
  for (let x = -step + driftX; x < w + step; x += step) {
    for (let y = -step + driftY; y < h + step; y += step) {
      ctx.beginPath();
      ctx.arc(x, y, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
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
  roundRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 24);
  ctx.fillStyle = "rgba(15, 19, 28, 0.74)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 24);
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
        ctx.fillStyle = "#F5F7FA";
        ctx.font = `800 ${4.2 * unit}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("v3.5", 0, 2 * unit);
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
  } else if (scene.id === "daily-brief") {
    const cards = [
      ["Tasks Due", "4", "#F59E0B"],
      ["Due Cards", "12", "#3CA6A6"],
      ["Habits", "3/4", "#5EA37A"],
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
      ctx.font = `800 ${7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(val, 0, -2.5 * unit);
      ctx.fillStyle = "rgba(255,255,255,0.68)";
      ctx.font = `600 ${2.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.fillText(lbl, 0, 7 * unit);
      ctx.restore();
    });

    // Voice waveform bar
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
    ctx.strokeStyle = "rgba(245, 158, 11, 0.4)";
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
      ctx.fillStyle = i % 3 === 0 ? "#E5A235" : "#F59E0B";
      ctx.fill();
    }
    ctx.fillStyle = "#FDE68A";
    ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      "Voice Note → Transcript → Flashcards & Tasks",
      cx,
      cy + 25.5 * unit,
    );
  } else if (scene.id === "starter-packs") {
    const packs = [
      ["BCS & Univ", "#E5A235"],
      ["MBBS Vault", "#E06C75"],
      ["Freelancer OS", "#4F86E8"],
      ["Founder Kit", "#5EA37A"],
    ];
    packs.forEach(([name, col], i) => {
      const p = easeOutCubic((localSec - i * 0.14) / 0.45);
      const py = cy - 26 * unit + i * 14 * unit;
      ctx.save();
      ctx.globalAlpha = p;
      roundRect(ctx, cx - 36 * unit, py, 32 * unit, 10.5 * unit, 2.5 * unit);
      ctx.fillStyle = "#151A25";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `700 ${2.9 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`✦ ${name}`, cx - 33 * unit, py + 5.25 * unit);
      ctx.restore();
    });

    // Graph cluster + suggested backlink
    const pts = [
      { x: cx + 10 * unit, y: cy - 12 * unit, r: 5.5 * unit, c: "#9B7BF7" },
      { x: cx + 28 * unit, y: cy - 20 * unit, r: 4 * unit, c: "#4F86E8" },
      { x: cx + 26 * unit, y: cy + 6 * unit, r: 4.5 * unit, c: "#5EA37A" },
      { x: cx + 8 * unit, y: cy + 16 * unit, r: 5 * unit, c: "#E06C75" },
    ];
    ctx.strokeStyle = "rgba(155,123,247,0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.stroke();
    ctx.strokeStyle = "#E5A235";
    ctx.setLineDash([4 * unit, 3 * unit]);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.stroke();
    ctx.setLineDash([]);
    pts.forEach((p) => {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y + Math.sin(localSec * 2 + p.x) * 2, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "#E5A235";
    ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("1-Click [[Backlink]]", cx + 19 * unit, cy + 28 * unit);
  } else if (scene.id === "echocanvas") {
    const panX = Math.sin(localSec * 0.6) * 8;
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
      roundRect(ctx, -18 * unit, -10.5 * unit, 36 * unit, 21 * unit, 3 * unit);
      ctx.fillStyle = "#141925";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = col;
      roundRect(
        ctx,
        -18 * unit,
        -10.5 * unit,
        36 * unit,
        2.6 * unit,
        1.3 * unit,
      );
      ctx.fill();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `700 ${3.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(title, -14 * unit, -2 * unit);
      ctx.fillStyle = "rgba(245,247,250,0.62)";
      ctx.font = `500 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.fillText(sub, -14 * unit, 4.5 * unit);
      ctx.restore();
    };

    drawNode(
      cx - 22 * unit,
      cy - 18 * unit,
      "EchoCanvas",
      "Arrows & sticky notes",
      "#E5A235",
      easeOutBack(localSec / 0.55),
    );
    drawNode(
      cx + 22 * unit,
      cy - 14 * unit,
      "Block Embed",
      "Live inside Block Studio",
      "#3CA6A6",
      easeOutBack((localSec - 0.4) / 0.55),
    );
    const sumVal = Math.round(1480 * easeOutCubic(localSec / 2.2));
    roundRect(
      ctx,
      cx - 32 * unit,
      cy + 16 * unit,
      64 * unit,
      10 * unit,
      2.5 * unit,
    );
    ctx.fillStyle = "rgba(229, 162, 53, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "#E5A235";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#E5A235";
    ctx.font = `700 ${3.2 * unit}px ui-monospace, monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("fx =SUM(B2:B4)", cx - 28 * unit, cy + 21 * unit);
    ctx.fillStyle = "#F5F7FA";
    ctx.textAlign = "right";
    ctx.fillText(
      `$${sumVal.toLocaleString()}.00`,
      cx + 28 * unit,
      cy + 21 * unit,
    );
  } else if (scene.id === "smart-review") {
    const pct = Math.round(96 * easeOutCubic(localSec / 1.8));
    const rx = cx - 20 * unit;
    ctx.lineWidth = 3.2 * unit;
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.arc(rx, cy, 17 * unit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#5EA37A";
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
    ctx.font = `800 ${8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${pct}%`, rx, cy - 1 * unit);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `600 ${2.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("DEDUPED", rx, cy + 7 * unit);

    [
      ["dateRange: 7d", "#E5A235"],
      ["regex: ^BCS|MBBS", "#4F86E8"],
      ["📌 Pinned Chips", "#9B7BF7"],
      ["✓ Focus Linked", "#5EA37A"],
    ].forEach(([label, col], i) => {
      const p = easeOutBack((localSec - 0.3 - i * 0.16) / 0.5);
      const ly = cy - 22 * unit + i * 12.5 * unit;
      ctx.save();
      ctx.globalAlpha = clamp01(p);
      roundRect(ctx, cx + 5 * unit, ly, 35 * unit, 9.5 * unit, 2 * unit);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx + 10 * unit, ly + 4.75 * unit, 1.4 * unit, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `600 ${2.9 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(label, cx + 14 * unit, ly + 4.75 * unit);
      ctx.restore();
    });
  } else if (scene.id === "habits") {
    const cols = 14;
    const rows = 7;
    const cell = 4.6 * unit;
    const gap = 1.4 * unit;
    const gridW = cols * cell + (cols - 1) * gap;
    const gridH = rows * cell + (rows - 1) * gap;
    const gx = cx - gridW / 2;
    const gy = cy - gridH / 2 + 5 * unit;

    [
      { t: "Quiet Hours DND", col: "#E06C75", x: -17 * unit },
      { t: "❄ Freeze Tokens", col: "#4F86E8", x: 19 * unit },
    ].forEach((c) => {
      roundRect(
        ctx,
        cx + c.x - 16.5 * unit,
        cy - 31 * unit,
        33 * unit,
        8 * unit,
        4 * unit,
      );
      ctx.fillStyle = `${c.col}24`;
      ctx.fill();
      ctx.strokeStyle = `${c.col}88`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.t, cx + c.x, cy - 27 * unit);
    });

    const palette = [
      "rgba(255,255,255,0.06)",
      "#5EA37A55",
      "#5EA37AA0",
      "#5EA37A",
      "#E5A235",
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wave = clamp01((localSec * 1.4 - (c * 0.14 + r * 0.08)) * 1.8);
        const seed = (r * 17 + c * 31) % 10;
        const level =
          wave > 0.15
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
          1.1 * unit,
        );
        ctx.fill();
      }
    }
  } else if (scene.id === "recall") {
    const revealed = Math.sin(localSec * 1.05) > 0;
    roundRect(
      ctx,
      cx - 37 * unit,
      cy - 29 * unit,
      74 * unit,
      30 * unit,
      3.5 * unit,
    );
    ctx.fillStyle = "#141B26";
    ctx.fill();
    ctx.strokeStyle = revealed ? "#3CA6A6" : "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = "#3CA6A6";
    ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "CLOZE & IMAGE OCCLUSION · SM-2",
      cx - 32 * unit,
      cy - 22 * unit,
    );
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `700 ${3.9 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("Powerhouse of the cell:", cx - 32 * unit, cy - 12 * unit);
    roundRect(
      ctx,
      cx - 32 * unit,
      cy - 6.5 * unit,
      34 * unit,
      7.5 * unit,
      1.8 * unit,
    );
    ctx.fillStyle = revealed ? "#3CA6A635" : "#E5A235";
    ctx.fill();
    ctx.fillStyle = revealed ? "#5EEAD4" : "#0B0E14";
    ctx.textAlign = "center";
    ctx.font = `800 ${3.4 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText(
      revealed ? "Mitochondria ✓" : "Tap to Reveal",
      cx - 15 * unit,
      cy - 2.8 * unit,
    );

    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `600 ${2.6 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(
      "30-Day Review Load Forecast",
      cx - 37 * unit,
      cy + 8.5 * unit,
    );
    [0.65, 0.4, 0.85, 0.55, 0.92, 0.48, 0.72, 0.35, 0.62, 0.5].forEach(
      (bh, i) => {
        const grow = easeOutCubic((localSec - i * 0.08) / 0.9);
        const bx = cx - 36 * unit + i * 7.4 * unit;
        const hVal = Math.max(2 * unit, 19 * unit * bh * grow);
        roundRect(ctx, bx, cy + 31 * unit - hVal, 5.4 * unit, hVal, 1.2 * unit);
        ctx.fillStyle = i % 3 === 0 ? "#E5A235" : "#3CA6A6";
        ctx.fill();
      },
    );
  } else if (scene.id === "focus") {
    const pulse = 1 + Math.sin(localSec * 2.2) * 0.08;
    const tx = cx - 21 * unit;
    [25, 20, 15.5].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(tx, cy, r * unit * (idx === 0 ? pulse : 1), 0, Math.PI * 2);
      ctx.strokeStyle =
        idx === 2 ? "#6366F1" : `rgba(99, 102, 241, ${0.22 + idx * 0.16})`;
      ctx.lineWidth = idx === 2 ? 3 : 1.5;
      ctx.stroke();
    });
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `800 ${7.8 * unit}px ui-monospace, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const remSec = Math.max(0, 25 * 60 - Math.floor(localSec * 7));
    ctx.fillText(formatTimecode(remSec), tx, cy - 1 * unit);
    ctx.fillStyle = "#A5B4FC";
    ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("10Hz ALPHA", tx, cy + 6.5 * unit);

    ["Rain", "Forest", "Café", "Brown", "Drone", "Alpha"].forEach((ch, i) => {
      const fx = cx + 6 * unit + i * 6.5 * unit;
      const trackH = 38 * unit;
      const topY = cy - 19 * unit;
      const level =
        0.25 + (Math.sin(localSec * 1.9 + i * 1.1) * 0.5 + 0.5) * 0.68;
      roundRect(ctx, fx - 1.5 * unit, topY, 3 * unit, trackH, 1.5 * unit);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fill();
      roundRect(
        ctx,
        fx - 1.5 * unit,
        topY + trackH * (1 - level),
        3 * unit,
        trackH * level,
        1.5 * unit,
      );
      ctx.fillStyle = i === 5 ? "#E5A235" : "#6366F1";
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.font = `600 ${2.2 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(ch, fx, topY + trackH + 4.5 * unit);
    });
  } else if (scene.id === "security") {
    roundRect(
      ctx,
      cx - 39 * unit,
      cy - 18 * unit,
      24 * unit,
      16 * unit,
      2.5 * unit,
    );
    ctx.fillStyle = "#151B27";
    ctx.fill();
    ctx.strokeStyle = "#5EA37A";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `700 ${3 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Windows", cx - 27 * unit, cy - 10 * unit);

    roundRect(
      ctx,
      cx + 17 * unit,
      cy - 20 * unit,
      22 * unit,
      22 * unit,
      3 * unit,
    );
    ctx.fillStyle = "#151B27";
    ctx.fill();
    ctx.strokeStyle = "#4F86E8";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#F5F7FA";
    ctx.font = `700 ${2.6 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("Web PWA", cx + 28 * unit, cy - 12 * unit);
    ctx.fillStyle = "#93C5FD";
    ctx.font = `600 ${2.1 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText("Android: Soon", cx + 28 * unit, cy - 5 * unit);

    ctx.strokeStyle = "rgba(94, 163, 122, 0.45)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4 * unit, 3 * unit]);
    ctx.beginPath();
    ctx.moveTo(cx - 14 * unit, cy - 10 * unit);
    ctx.lineTo(cx + 16 * unit, cy - 10 * unit);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const t = (localSec * 0.8 + i * 0.33) % 1;
      ctx.fillStyle = i % 2 === 0 ? "#5EA37A" : "#E5A235";
      ctx.beginPath();
      ctx.arc(
        cx - 14 * unit + t * 30 * unit,
        cy - 10 * unit,
        2.2 * unit,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    [
      ["AES-GCM-256", "#5EA37A"],
      ["Duress PIN", "#E5A235"],
      ["Changelog", "#4F86E8"],
    ].forEach(([txt, col], i) => {
      const bx = cx - 28 * unit + i * 28 * unit;
      roundRect(
        ctx,
        bx - 12.5 * unit,
        cy + 16 * unit,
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
      ctx.fillText(txt, bx, cy + 20.5 * unit);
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
  width: number,
  height: number,
  elapsedSec: number,
  subtitleMode: PromoSubtitleMode = "both",
): PromoScene {
  const { scene, localSec, localT, cue, cueT } = getSceneAtTime(elapsedSec);
  const isVertical = height > width;

  drawStageBackground(ctx, width, height, scene.accentHex, elapsedSec);

  const fadeIn = easeOutCubic(localSec / 0.4);
  const fadeOut = localT > 0.95 ? clamp01((1 - localT) / 0.05) : 1;
  const alpha = fadeIn * fadeOut;

  // Top progress timeline bar across all 12 scenes
  const padX = isVertical ? 40 : 54;
  const topY = isVertical ? 36 : 26;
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
    }
  });

  // Brand header
  drawEchoLogo(ctx, padX + 18, topY + 36, 30, 1);
  ctx.fillStyle = "#F5F7FA";
  ctx.font = `800 ${isVertical ? 22 : 20}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`EchoFlow v${LATEST_RELEASE_VERSION}`, padX + 42, topY + 36);

  ctx.fillStyle = "rgba(255,255,255,0.58)";
  ctx.font = `600 ${isVertical ? 18 : 16}px ui-monospace, monospace`;
  ctx.textAlign = "right";
  ctx.fillText(
    `${formatTimecode(elapsedSec)} / ${formatTimecode(PROMO_TOTAL_DURATION_SEC)}`,
    width - padX,
    topY + 36,
  );

  // Content stage
  ctx.save();
  ctx.globalAlpha = alpha;

  const sceneLabel = `${String(scene.index + 1).padStart(2, "0")} / ${PROMO_SCENES.length} · ${scene.badge}`;

  if (isVertical) {
    ctx.fillStyle = scene.accentHex;
    ctx.font = '800 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(sceneLabel, width / 2, topY + 118);

    ctx.fillStyle = "#F5F7FA";
    ctx.font = '800 42px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const lines = wrapAllLines(ctx, scene.headline, width - padX * 2).slice(
      0,
      2,
    );
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, topY + 174 + i * 50);
    });

    const stageY = height * 0.48;
    drawSceneVisual(
      ctx,
      scene,
      localSec,
      localT,
      width / 2,
      stageY,
      width - padX * 1.5,
      Math.min(460, height * 0.37),
    );

    const chipY = stageY + Math.min(460, height * 0.37) / 2 + 40;
    ctx.fillStyle = "rgba(245,247,250,0.88)";
    ctx.font = '700 19px "Plus Jakarta Sans", "Segoe UI", sans-serif';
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

  // Word-by-word synced subtitle bar (ZERO truncated words!)
  if (subtitleMode !== "none") {
    const subPadX = isVertical ? 32 : 68;
    const subBoxW = width - subPadX * 2;
    const subBoxH =
      subtitleMode === "both"
        ? isVertical
          ? 186
          : 122
        : isVertical
          ? 124
          : 82;
    const subY = height - subBoxH - (isVertical ? 34 : 20);

    roundRect(ctx, subPadX, subY, subBoxW, subBoxH, 16);
    ctx.fillStyle = "rgba(6, 8, 12, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle cue progress bar along top edge of caption card
    roundRect(
      ctx,
      subPadX + 14,
      subY + 4,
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
      // Bangla cue (top half)
      drawWordSyncedLines(
        ctx,
        cue.bn,
        width / 2,
        subY + subBoxH * 0.29,
        innerW,
        subBoxH * 0.42,
        bnFont,
        isVertical ? 22 : 21,
        cueT,
        "#FDE68A",
        "#FFFFFF",
        "rgba(253, 230, 138, 0.52)",
      );
      // Hairline divider
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(subPadX + 24, splitY, subBoxW - 48, 1);
      // English cue (bottom half)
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
        "rgba(245, 247, 250, 0.48)",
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
        isVertical ? 26 : 24,
        cueT,
        "#FDE68A",
        "#FFFFFF",
        "rgba(253, 230, 138, 0.5)",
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
        "rgba(245, 247, 250, 0.48)",
      );
    }
  }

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
  subtitleMode: PromoSubtitleMode;
  includeMusic: boolean;
  onProgress?: (pct: number, elapsedSec: number) => void;
  signal?: AbortSignal;
}

export async function recordPromoVideoWebm({
  aspect,
  subtitleMode,
  includeMusic,
  onProgress,
  signal,
}: RecordPromoOptions): Promise<void> {
  const width = aspect === "vertical" ? 720 : 1280;
  const height = aspect === "vertical" ? 1280 : 720;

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

  const mimeCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm",
  ];
  const mimeType =
    mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ||
    "video/webm";

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 3_500_000,
  });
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

      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `echoflow-v${LATEST_RELEASE_VERSION}-sales-promo-${aspect === "vertical" ? "9x16" : "16x9"}.webm`;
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
}
