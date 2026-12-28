import JSZip from "jszip";
import { jsPDF } from "jspdf";

export type CarouselFormat = "portrait" | "square";
export type CarouselTheme = "dark" | "light";

export interface CarouselSlideMeta {
  index: number;
  slug: string;
  title: string;
  subtitle: string;
  tag: string;
  accentHex: string;
  durationMs: number;
  highlights: string[];
}

export const LATEST_RELEASE_VERSION = "4.0.0";
export const LATEST_RELEASE_CODENAME =
  "Living Backgrounds, Page Covers, Split View, PDF Annotator & Journal Memories";

/**
 * 12-slide release carousel:
 * - Slides 01–02: Concise recap of all previous flagship features (v1.3 → v3.5)
 * - Slides 03–12: 10 dedicated deep-dive slides covering every new v4.0.0 enhancement
 */
export const LATEST_RELEASE_SLIDES: CarouselSlideMeta[] = [
  {
    index: 0,
    slug: `01-echoflow-v${LATEST_RELEASE_VERSION}-recap-core`,
    title: "Everything You Already Love",
    subtitle:
      "EchoFlow v4.0.0 builds on a rock-solid offline-first foundation: EchoCanvas, Block Studio, EchoChatbot (Ctrl+J) + Local Ollama, Smart Views, AES-GCM-256, Duress PIN, LAN Sync & Ed25519 Pro keys.",
    tag: "Recap 1/2",
    accentHex: "#E5A235",
    durationMs: 6500,
    highlights: ["Offline-First Vault", "AI + Ollama", "Android: Upcoming"],
  },
  {
    index: 1,
    slug: `02-echoflow-v${LATEST_RELEASE_VERSION}-recap-studios`,
    title: "Dashboard, Prayer, Study & Audio",
    subtitle:
      "Draggable bento Command Dashboard, 10-day Timeline, celestial Prayer Times & animated Jade Tasbih, Student Study Hub (Exams, Syllabus, GPA, Formulas), and the 16-Sound Chime Studio.",
    tag: "Recap 2/2",
    accentHex: "#10B981",
    durationMs: 6500,
    highlights: ["Bento Dashboard", "Prayer & Tasbih", "Study Hub & 16 Chimes"],
  },
  {
    index: 2,
    slug: `03-echoflow-v${LATEST_RELEASE_VERSION}-animated-backgrounds`,
    title: "7 Living Animated Backgrounds",
    subtitle:
      "Say goodbye to gloomy flat screens. Pick from Aurora Dawn, Ocean Silk, Botanical Canopy, Sunset Horizon, Starlight Mirage, Study Ember, or Paper Glow — dual-theme 60fps canvas chosen on welcome.",
    tag: "New · Visuals",
    accentHex: "#38BDF8",
    durationMs: 6500,
    highlights: [
      "7 Dual-Theme Scenes",
      "60fps Smooth Canvas",
      "Intensity Picker",
    ],
  },
  {
    index: 3,
    slug: `04-echoflow-v${LATEST_RELEASE_VERSION}-solar-sync`,
    title: "Auto Time-of-Day Solar Sync",
    subtitle:
      "Your animated atmosphere automatically breathes with the sun using offline prayer-time math: Aurora Dawn at Fajr, Ocean Silk midday, Sunset Horizon at Maghrib & Starlight/Ember at Isha.",
    tag: "New · Atmosphere",
    accentHex: "#F59E0B",
    durationMs: 6500,
    highlights: ["Fajr → Isha Sync", "100% Offline Math", "Night Scene Choice"],
  },
  {
    index: 4,
    slug: `05-echoflow-v${LATEST_RELEASE_VERSION}-covers-icons`,
    title: "Page Covers & Custom Icons",
    subtitle:
      "Turn every note into a crafted magazine page with 12 curated gradient cover banners, custom cover image URLs, and 24 minimalist icons for both notes and sidebar folders.",
    tag: "New · Craft",
    accentHex: "#EC4899",
    durationMs: 6500,
    highlights: ["12 Curated Covers", "24 Minimal Icons", "Folder Icons Too"],
  },
  {
    index: 5,
    slug: `06-echoflow-v${LATEST_RELEASE_VERSION}-selection-toolbar`,
    title: "Floating Glass Selection Toolbar",
    subtitle:
      "Highlight any phrase to pop up a sleek frosted mini-bar for formatting, highlighter & ink swatches, To-Do checkboxes, [[WikiLinks]], and one-click Q::A Flashcard creation.",
    tag: "New · Editing",
    accentHex: "#8B5CF6",
    durationMs: 6500,
    highlights: ["Frosted Mini-Bar", "Color Swatches", "1-Click Flashcard"],
  },
  {
    index: 6,
    slug: `07-echoflow-v${LATEST_RELEASE_VERSION}-tactile-sounds`,
    title: "Tactile Paper & Keystroke Sounds",
    subtitle:
      "Cozy analog-notebook feedback synthesized completely offline with Web Audio: choose whisper-soft Typewriter (with Enter carriage chime), Fountain Pen glide, Soft Thock, or Silent.",
    tag: "New · Sensory",
    accentHex: "#D97706",
    durationMs: 6500,
    highlights: ["Typewriter Chime", "Fountain Pen", "Soft Thock"],
  },
  {
    index: 7,
    slug: `08-echoflow-v${LATEST_RELEASE_VERSION}-split-view`,
    title: "Resizable Split View & Formulas",
    subtitle:
      "Drag the vertical handle to resize a side-by-side pane next to your active note — switch instantly between Reference Note, Attached PDF, or your Study Hub Formula Sheet with 1-click insert.",
    tag: "New · Study Power",
    accentHex: "#4F86E8",
    durationMs: 6500,
    highlights: ["Drag-to-Resize", "Note / PDF / Formulas", "1-Click Insert"],
  },
  {
    index: 8,
    slug: `09-echoflow-v${LATEST_RELEASE_VERSION}-pdf-annotator`,
    title: "Inline PDF & Lecture Annotator",
    subtitle:
      "Open lecture slides and papers inline, save color-coded highlights and margin comments per page, and clip any quote straight into your active note or SM-2 flashcard deck.",
    tag: "New · Research",
    accentHex: "#06B6D4",
    durationMs: 6500,
    highlights: ["4 Highlight Colors", "Margin Comments", "Clip to Flashcard"],
  },
  {
    index: 9,
    slug: `10-echoflow-v${LATEST_RELEASE_VERSION}-zen-outline`,
    title: "Zen Typewriter & Scroll Outline",
    subtitle:
      "Zen Typewriter mode dims surrounding paragraphs and gently fades toolbars while you type until you move the mouse. Track your place live in a foldable, drag-reorderable heading rail.",
    tag: "New · Deep Focus",
    accentHex: "#6366F1",
    durationMs: 6500,
    highlights: ["Auto-Hide Chrome", "Scroll-Tracked TOC", "Fold & Reorder"],
  },
  {
    index: 10,
    slug: `11-echoflow-v${LATEST_RELEASE_VERSION}-memories-heatmap`,
    title: "On This Day & Yearly Heatmap",
    subtitle:
      "Revisit past notes written on this exact date alongside daily Mood & Gratitude stamps — plus an interactive 26-week mosaic switching across Notes, Study Focus, Habits & Prayers.",
    tag: "New · Insight",
    accentHex: "#22C55E",
    durationMs: 6500,
    highlights: ["Journal Memories", "Mood & Gratitude", "26-Week Mosaic"],
  },
  {
    index: 11,
    slug: `12-echoflow-v${LATEST_RELEASE_VERSION}-templates-sticky`,
    title: "Smart Templates & Sticky Pop-Out",
    subtitle:
      "Auto-fill {{date}}, {{hijriDate}}, {{folder}} & {{author}} inside Cornell, Lab Report, and Book Summary templates — and pop any note out as an always-on-top translucent sticky window.",
    tag: "New · v4.0.0",
    accentHex: "#E5A235",
    durationMs: 7200,
    highlights: ["Hijri Date Vars", "Floating Sticky PiP", "Powered by Octesy"],
  },
];

export const LATEST_SOCIAL_CAPTION = `EchoFlow v${LATEST_RELEASE_VERSION} is here — ${LATEST_RELEASE_CODENAME}. Offline-first on Windows & Web (Android: Upcoming).

Recapping our core engine (still included, zero login):
• Draggable Command Dashboard, 10-day Timeline, Celestial Prayer Times & Jade Tasbih, Student Study Hub, 16-Sound Studio
• EchoChatbot (Ctrl+J) + Local Ollama, EchoCanvas, Block Studio, Smart Views, AES-GCM-256, Duress PIN, LAN Sync & Ed25519 Pro keys

10 Brand-New Upgrades inside v${LATEST_RELEASE_VERSION}:
1. 7 Living Animated Backgrounds (dual-theme, 60fps canvas & welcome picker)
2. Auto Time-of-Day Solar Sync (Fajr → Aurora, Dhuhr → Ocean, Maghrib → Sunset, Isha → Starlight/Ember)
3. Page Covers & 24 Custom Minimalist Icons for notes and folders
4. Floating Glass Selection Toolbar with 1-click Q::A Flashcards
5. Tactile Paper & Keystroke Sounds (Typewriter, Fountain Pen, Soft Thock)
6. Resizable Split View with Note, PDF & Study Formula Sheet tabs
7. Inline PDF & Lecture Annotator with color highlights & clip-to-note
8. Zen Typewriter Auto-Hide Chrome & Scroll-Tracked Foldable Outline
9. On This Day Journal Memories, Mood/Gratitude Stamp & 26-Week Activity Heatmap
10. Smart Variable Templates ({{date}}, {{hijriDate}}, {{folder}}) & Always-On-Top Floating Sticky Note

EchoFlow — Powered by Octesy`;

export interface RecorderFormatInfo {
  mimeType: string;
  ext: "mp4" | "webm";
  isMp4: boolean;
  label: string;
}

/**
 * Picks the highest-quality native container supported by the current browser.
 * Prefers real H.264/AAC .MP4 (supported in modern Chrome, Edge, Electron & Safari).
 */
export function pickBestVideoRecorderFormat(
  includeAudio = true,
): RecorderFormatInfo {
  if (typeof MediaRecorder === "undefined") {
    return { mimeType: "video/mp4", ext: "mp4", isMp4: true, label: "MP4" };
  }
  const mp4Candidates = includeAudio
    ? [
        "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
        "video/mp4;codecs=avc1.4D4028,mp4a.40.2",
        "video/mp4;codecs=avc1.640028,mp4a.40.2",
        "video/mp4;codecs=avc1,mp4a.40.2",
        "video/mp4;codecs=avc1",
        "video/mp4",
      ]
    : [
        "video/mp4;codecs=avc1.640028",
        "video/mp4;codecs=avc1.4D4028",
        "video/mp4;codecs=avc1.42E01E",
        "video/mp4;codecs=avc1",
        "video/mp4",
      ];
  for (const m of mp4Candidates) {
    if (MediaRecorder.isTypeSupported(m)) {
      return { mimeType: m, ext: "mp4", isMp4: true, label: "MP4 (H.264 HD)" };
    }
  }
  const webmCandidates = includeAudio
    ? [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm;codecs=vp9",
        "video/webm",
      ]
    : ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  for (const m of webmCandidates) {
    if (MediaRecorder.isTypeSupported(m)) {
      return { mimeType: m, ext: "webm", isMp4: false, label: "WebM (VP9 HD)" };
    }
  }
  return { mimeType: "video/webm", ext: "webm", isMp4: false, label: "WebM" };
}

interface PaletteTokens {
  bg: string;
  bgBottom: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentFg: string;
}

function getTokens(theme: CarouselTheme, accentHex: string): PaletteTokens {
  if (theme === "light") {
    return {
      bg: "#F8F6F1",
      bgBottom: "#EAE4D8",
      surface: "#FFFFFF",
      surfaceAlt: "#F2EFE8",
      border: "rgba(17, 24, 39, 0.11)",
      text: "#14161A",
      muted: "#525A68",
      accent: accentHex,
      accentFg: "#FFFFFF",
    };
  }
  return {
    bg: "#090C12",
    bgBottom: "#121826",
    surface: "#151B28",
    surfaceAlt: "#0E131D",
    border: "rgba(255, 255, 255, 0.12)",
    text: "#F5F7FA",
    muted: "#9CA6B8",
    accent: accentHex,
    accentFg: "#111318",
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(229,162,53,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4,
): number {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const visible = lines.slice(0, maxLines);
  let curY = y;
  for (const row of visible) {
    ctx.fillText(row, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function drawEchoLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  accent: string,
) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.save();
  ctx.translate(9, 14);
  ctx.rotate((-10 * Math.PI) / 180);
  ctx.fillStyle = "rgba(79,134,232,0.78)";
  roundRectPath(ctx, -7, -7, 14, 14, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(13, 12);
  ctx.rotate((6 * Math.PI) / 180);
  ctx.fillStyle = "rgba(94,163,122,0.9)";
  roundRectPath(ctx, -7, -7, 14, 14, 3);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = accent;
  roundRectPath(ctx, 5, 4, 14, 14, 3);
  ctx.fill();
  ctx.restore();
}

function drawSceneGraphic(
  ctx: CanvasRenderingContext2D,
  slideIndex: number,
  x: number,
  y: number,
  w: number,
  h: number,
  t: PaletteTokens,
  phase: number,
) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 34);
  ctx.fillStyle = t.surfaceAlt;
  ctx.fill();
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();

  // Subtle dot grid
  ctx.fillStyle = hexToRgba(t.text, 0.065);
  for (let gx = x + 32; gx < x + w; gx += 38) {
    for (let gy = y + 32; gy < y + h; gy += 38) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const cx = x + w / 2;
  const cy = y + h / 2;

  if (slideIndex === 0) {
    // Recap 1/2: Orbital ring + fanning folios + v4.0 stamp
    ctx.strokeStyle = hexToRgba(t.accent, 0.42);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.36, phase, phase + Math.PI * 1.35);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba("#4F86E8", 0.34);
    ctx.beginPath();
    ctx.arc(
      cx,
      cy,
      Math.min(w, h) * 0.27,
      -phase * 1.3,
      -phase * 1.3 + Math.PI * 1.15,
    );
    ctx.stroke();
    const pills = [
      ["EchoCanvas", "#E5A235", -220, -110],
      ["Block Studio", "#38BDF8", 210, -100],
      ["EchoChatbot", "#8B5CF6", -215, 110],
      ["AES-GCM-256", "#10B981", 210, 115],
    ] as const;
    pills.forEach(([txt, col, dx, dy], i) => {
      const py = cy + dy + Math.sin(phase * 2 + i) * 6;
      roundRectPath(ctx, cx + dx - 110, py - 26, 220, 52, 16);
      ctx.fillStyle = t.surface;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = t.text;
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(txt, cx + dx, py + 8);
    });
    const dyCenter = Math.sin(phase * 2) * 8;
    roundRectPath(ctx, cx - 84, cy - 102 + dyCenter, 168, 204, 24);
    ctx.fillStyle = "#E5A235";
    ctx.fill();
    ctx.fillStyle = "#0D1015";
    ctx.font = "800 36px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("v4.0", cx, cy + 10 + dyCenter);
    ctx.textAlign = "left";
  } else if (slideIndex === 1) {
    // Recap 2/2: 4 vibrant KPI studio cards
    const cards = [
      ["Bento Dashboard", "Drag & 10-Day Timeline", "#E5A235"],
      ["Prayer & Tasbih", "Celestial Dome + Dial", "#10B981"],
      ["Study Hub", "Exams · GPA · Formulas", "#8B5CF6"],
      ["16-Sound Studio", "Dawn Breeze · Kalimba", "#06B6D4"],
    ] as const;
    const gap = 22;
    const cw = (w - 112 - gap) / 2;
    const ch = (h - 112 - gap) / 2;
    cards.forEach(([title, sub, col], i) => {
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      const bx = x + 56 + colIdx * (cw + gap);
      const by = y + 56 + rowIdx * (ch + gap) + Math.sin(phase * 2 + i) * 4;
      roundRectPath(ctx, bx, by, cw, ch, 24);
      ctx.fillStyle = t.surface;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = col;
      roundRectPath(ctx, bx + 26, by + 28, 44, 10, 5);
      ctx.fill();
      ctx.fillStyle = t.text;
      ctx.font = "800 28px system-ui, sans-serif";
      ctx.fillText(title, bx + 26, by + ch * 0.56);
      ctx.fillStyle = t.muted;
      ctx.font = "600 20px system-ui, sans-serif";
      ctx.fillText(sub, bx + 26, by + ch * 0.78);
    });
  } else if (slideIndex === 2) {
    // 7 Living Animated Backgrounds swatches
    const swatches = [
      ["Aurora Dawn", "#1E3A5F", "#2DD4BF"],
      ["Ocean Silk", "#0C4A6E", "#38BDF8"],
      ["Botanical", "#064E3B", "#34D399"],
      ["Sunset", "#7C2D12", "#FB923C"],
      ["Starlight", "#1E1B4B", "#A78BFA"],
      ["Study Ember", "#451A03", "#F59E0B"],
      ["Paper Glow", "#475569", "#E2E8F0"],
    ] as const;
    const sw = (w - 112 - 24 * 2) / 3;
    const sh = (h - 140) / 3;
    swatches.forEach(([name, c1, c2], i) => {
      const colIdx = i < 6 ? i % 3 : 1;
      const rowIdx = Math.floor(i / 3);
      const bx = x + 56 + colIdx * (sw + 24);
      const by = y + 48 + rowIdx * (sh + 22);
      const g = ctx.createLinearGradient(bx, by, bx + sw, by + sh);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      roundRectPath(ctx, bx, by, sw, sh, 20);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();
      // drifting orb
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.arc(
        bx + sw * (0.5 + Math.sin(phase * 2 + i) * 0.25),
        by + sh * 0.35,
        18,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 20px system-ui, sans-serif";
      ctx.fillText(name, bx + 18, by + sh - 18);
    });
  } else if (slideIndex === 3) {
    // Solar Background Sync arc
    const r = Math.min(w * 0.36, h * 0.56);
    const arcY = cy + r * 0.38;
    ctx.strokeStyle = hexToRgba(t.text, 0.16);
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(cx, arcY, r, Math.PI, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    const prog = (Math.sin(phase) * 0.5 + 0.5) * 0.85 + 0.08;
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, arcY, r, Math.PI, Math.PI + Math.PI * prog);
    ctx.stroke();
    const ang = Math.PI + Math.PI * prog;
    const sx = cx + Math.cos(ang) * r;
    const sy = arcY + Math.sin(ang) * r;
    const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 44);
    sg.addColorStop(0, "#FDE68A");
    sg.addColorStop(1, "transparent");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(sx, sy, 16, 0, Math.PI * 2);
    ctx.fill();
    const labels = [
      ["Fajr", "Aurora Dawn", -r * 0.92, 56],
      ["Dhuhr", "Ocean Silk", 0, -r - 28],
      ["Maghrib", "Sunset", r * 0.92, 56],
    ] as const;
    ctx.textAlign = "center";
    labels.forEach(([p, bg, dx, dy]) => {
      ctx.fillStyle = t.text;
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.fillText(p, cx + dx, arcY + dy);
      ctx.fillStyle = t.muted;
      ctx.font = "600 18px system-ui, sans-serif";
      ctx.fillText(bg, cx + dx, arcY + dy + 24);
    });
    ctx.textAlign = "left";
  } else if (slideIndex === 4) {
    // Magazine Page Cover + Icon card mockup
    const mx = x + 72;
    const mw = w - 144;
    const my = y + 48;
    const mh = h - 96;
    roundRectPath(ctx, mx, my, mw, mh, 26);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    roundRectPath(ctx, mx, my, mw, mh * 0.44, 26);
    ctx.clip();
    const bgGrad = ctx.createLinearGradient(mx, my, mx + mw, my + mh * 0.44);
    bgGrad.addColorStop(0, "#831843");
    bgGrad.addColorStop(0.55, "#EC4899");
    bgGrad.addColorStop(1, "#F59E0B");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(mx, my, mw, mh * 0.44);
    ctx.restore();
    // Floating icon badge
    roundRectPath(ctx, mx + 36, my + mh * 0.44 - 40, 80, 80, 22);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = "#EC4899";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#EC4899";
    ctx.font = "800 34px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✦", mx + 76, my + mh * 0.44 + 12);
    ctx.textAlign = "left";
    ctx.fillStyle = t.text;
    ctx.font = "800 32px system-ui, sans-serif";
    ctx.fillText("Architecture Notes", mx + 36, my + mh * 0.68);
    ctx.fillStyle = t.muted;
    ctx.font = "500 21px system-ui, sans-serif";
    ctx.fillText(
      "12 curated covers · Custom URL · 24 minimal icons",
      mx + 36,
      my + mh * 0.8,
    );
  } else if (slideIndex === 5) {
    // Floating Glass Selection Toolbar
    ctx.fillStyle = hexToRgba(t.text, 0.25);
    ctx.font = "500 26px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Select any sentence inside your note to", cx, cy - 30);
    roundRectPath(ctx, cx - 230, cy - 4, 460, 48, 12);
    ctx.fillStyle = hexToRgba("#8B5CF6", 0.28);
    ctx.fill();
    ctx.fillStyle = t.text;
    ctx.font = "700 26px system-ui, sans-serif";
    ctx.fillText("turn key ideas into flashcards.", cx, cy + 28);
    // Floating bar above
    const barY = cy - 118 + Math.sin(phase * 2) * 5;
    roundRectPath(ctx, cx - 320, barY, 640, 74, 22);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = "#8B5CF6";
    ctx.lineWidth = 3;
    ctx.stroke();
    const btns = [
      "B",
      "I",
      "U",
      "●",
      "●",
      "To-Do",
      "[[Link]]",
      "Card",
    ] as const;
    btns.forEach((b, i) => {
      const bx = cx - 285 + i * 78;
      if (b === "●") {
        ctx.fillStyle = i === 3 ? "#FCD34D" : "#6EE7B7";
        ctx.beginPath();
        ctx.arc(bx + 20, barY + 37, 13, 0, Math.PI * 2);
        ctx.fill();
      } else if (b === "Card") {
        roundRectPath(ctx, bx - 6, barY + 17, 74, 40, 12);
        ctx.fillStyle = hexToRgba("#10B981", 0.22);
        ctx.fill();
        ctx.fillStyle = "#10B981";
        ctx.font = "800 20px system-ui, sans-serif";
        ctx.fillText(b, bx + 31, barY + 44);
      } else {
        ctx.fillStyle = t.text;
        ctx.font = "700 21px system-ui, sans-serif";
        ctx.fillText(b, bx + 20, barY + 44);
      }
    });
    ctx.textAlign = "left";
  } else if (slideIndex === 6) {
    // Tactile Paper & Keystroke waveform
    const modes = ["Typewriter", "Fountain Pen", "Soft Thock"];
    modes.forEach((m, i) => {
      const px = x + 64 + i * ((w - 128 - 24) / 3 + 12);
      const pw = (w - 128 - 24) / 3;
      roundRectPath(ctx, px, y + 58, pw, 62, 16);
      ctx.fillStyle = i === 0 ? hexToRgba("#D97706", 0.22) : t.surface;
      ctx.fill();
      ctx.strokeStyle = i === 0 ? "#D97706" : t.border;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = i === 0 ? "#D97706" : t.text;
      ctx.font = "700 21px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(m, px + pw / 2, y + 96);
    });
    const barCount = 24;
    const gap = 8;
    const barW = (w - 160 - (barCount - 1) * gap) / barCount;
    for (let i = 0; i < barCount; i += 1) {
      const bh = 22 + Math.abs(Math.sin(i * 0.65 + phase * 3.2)) * 96;
      ctx.fillStyle = i % 4 === 0 ? "#F59E0B" : "#D97706";
      roundRectPath(
        ctx,
        x + 80 + i * (barW + gap),
        cy + 56 - bh / 2,
        barW,
        bh,
        5,
      );
      ctx.fill();
    }
    ctx.fillStyle = t.muted;
    ctx.font = "600 21px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "100% Offline Web Audio Synthesis · Zero Audio Files",
      cx,
      y + h - 48,
    );
    ctx.textAlign = "left";
  } else if (slideIndex === 7) {
    // Resizable Split View
    const lx = x + 56;
    const lw = (w - 128) * (0.46 + Math.sin(phase) * 0.04);
    const rx = lx + lw + 18;
    const rw = w - 112 - lw - 18;
    roundRectPath(ctx, lx, y + 54, lw, h - 108, 22);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = "#4F86E8";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#4F86E8";
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.fillText("Note  |  PDF  |  Formulas", lx + 24, y + 98);
    ctx.fillStyle = t.text;
    ctx.font = "700 24px ui-monospace, monospace";
    ctx.fillText("E = mc²", lx + 24, y + 170);
    ctx.fillText("F = ma", lx + 24, y + 220);
    ctx.fillText("PV = nRT", lx + 24, y + 270);
    // Resize handle
    roundRectPath(ctx, lx + lw + 5, cy - 54, 8, 108, 4);
    ctx.fillStyle = "#4F86E8";
    ctx.fill();
    // Active editor pane
    roundRectPath(ctx, rx, y + 54, rw, h - 108, 22);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = t.text;
    ctx.font = "800 26px system-ui, sans-serif";
    ctx.fillText("Physics Lecture", rx + 26, y + 104);
    ctx.fillStyle = hexToRgba(t.text, 0.3);
    for (let i = 0; i < 4; i += 1) {
      roundRectPath(
        ctx,
        rx + 26,
        y + 148 + i * 36,
        rw - 52 - (i % 2) * 58,
        12,
        6,
      );
      ctx.fill();
    }
  } else if (slideIndex === 8) {
    // PDF Annotator
    const px = x + 64;
    const pw = w * 0.44;
    roundRectPath(ctx, px, y + 48, pw, h - 96, 20);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.fillStyle = "#0F172A";
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillText("Lecture_04.pdf · p.7", px + 24, y + 96);
    const hlColors = ["#FCD34D", "#6EE7B7", "#FDA4AF", "#7DD3FC"];
    hlColors.forEach((c, i) => {
      ctx.fillStyle = c;
      roundRectPath(ctx, px + 24, y + 132 + i * 52, pw - 48, 26, 6);
      ctx.fill();
    });
    const ax = px + pw + 26;
    const aw = w - 128 - pw - 26;
    [
      '"Key theorem proof..."',
      "Margin note saved",
      "→ Clip to Flashcard",
    ].forEach((line, i) => {
      const ly = y + 66 + i * 96;
      roundRectPath(ctx, ax, ly, aw, 74, 18);
      ctx.fillStyle = t.surface;
      ctx.fill();
      ctx.strokeStyle = i === 2 ? "#06B6D4" : hlColors[i];
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = i === 2 ? "#06B6D4" : t.text;
      ctx.font = "700 20px system-ui, sans-serif";
      ctx.fillText(line, ax + 22, ly + 44);
    });
  } else if (slideIndex === 9) {
    // Zen Typewriter + Scroll Outline
    const lines = [
      { txt: "Previous context dims softly out of focus…", active: false },
      { txt: "Only your current thought stays razor bright.", active: true },
      { txt: "Toolbars fade until you move the mouse.", active: false },
    ];
    lines.forEach((l, i) => {
      ctx.globalAlpha = l.active ? 1 : 0.28;
      ctx.fillStyle = t.text;
      ctx.font = l.active
        ? "800 28px system-ui, sans-serif"
        : "500 24px system-ui, sans-serif";
      ctx.fillText(l.txt, x + 56, cy - 66 + i * 68);
    });
    ctx.globalAlpha = 1;
    // Right outline rail
    const ox = x + w - 210;
    roundRectPath(ctx, ox, y + 64, 154, h - 128, 18);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.stroke();
    ["▾ Intro", "▾ Thesis", "▸ Proof", "▾ Summary"].forEach((hText, i) => {
      ctx.fillStyle = i === 1 ? "#6366F1" : t.muted;
      ctx.font =
        i === 1
          ? "800 20px system-ui, sans-serif"
          : "600 19px system-ui, sans-serif";
      ctx.fillText(hText, ox + 22, y + 122 + i * 54);
    });
  } else if (slideIndex === 10) {
    // 26-week Activity Heatmap + Mood Stamp
    const cols = 20;
    const rows = 7;
    const cell = Math.min(26, Math.floor((w - 140) / cols) - 6);
    const gap = 7;
    const totalW = cols * (cell + gap) - gap;
    const sx = cx - totalW / 2;
    const sy = y + 66;
    const pal = [
      hexToRgba(t.text, 0.08),
      "#FDE68A88",
      "#F59E0BCC",
      "#10B981AA",
      "#22C55E",
    ];
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        const wave = Math.sin(c * 0.6 + r * 0.45 + phase * 2.5);
        const idx =
          wave > 0.55
            ? 4
            : wave > 0.2
              ? 3
              : wave > -0.1
                ? 2
                : wave > -0.45
                  ? 1
                  : 0;
        ctx.fillStyle = pal[idx];
        roundRectPath(
          ctx,
          sx + c * (cell + gap),
          sy + r * (cell + gap),
          cell,
          cell,
          6,
        );
        ctx.fill();
      }
    }
    roundRectPath(ctx, x + 64, y + h - 122, w - 128, 76, 20);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = "#22C55E";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = t.text;
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "On This Day · Peaceful Mood · Grateful for calm focus",
      cx,
      y + h - 77,
    );
    ctx.textAlign = "left";
  } else {
    // Slide 11: Smart Variables + Floating Sticky Note + CTA
    const bx = x + 64;
    const bw = w - 128;
    roundRectPath(ctx, bx, y + 58, bw, 114, 22);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = "#E5A235";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#E5A235";
    ctx.font = "800 24px ui-monospace, monospace";
    ctx.fillText("{{date}} · {{hijriDate}} · {{folder}}", bx + 28, y + 108);
    ctx.fillStyle = t.muted;
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText(
      "Cornell Notes · Lab Reports · Book Summaries · Auto-Filled",
      bx + 28,
      y + 148,
    );

    // Floating sticky preview
    const sy = y + 206 + Math.sin(phase * 2) * 5;
    roundRectPath(ctx, cx - 190, sy, 380, 128, 22);
    ctx.fillStyle = hexToRgba("#FEF08A", 0.16);
    ctx.fill();
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = t.text;
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Always-On-Top Sticky Note", cx, sy + 52);
    ctx.fillStyle = t.muted;
    ctx.font = "600 19px system-ui, sans-serif";
    ctx.fillText(
      `EchoFlow v${LATEST_RELEASE_VERSION} · Powered by Octesy`,
      cx,
      sy + 92,
    );
    ctx.textAlign = "left";
  }

  ctx.restore();
}

export function renderCarouselSlideToCanvas(
  canvas: HTMLCanvasElement,
  slideIndex: number,
  format: CarouselFormat,
  theme: CarouselTheme,
  phase = 0,
): void {
  const width = 1080;
  const height = format === "portrait" ? 1350 : 1080;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const meta = LATEST_RELEASE_SLIDES[slideIndex] ?? LATEST_RELEASE_SLIDES[0];
  const t = getTokens(theme, meta.accentHex);

  const grad = ctx.createLinearGradient(0, 0, width * 0.4, height);
  grad.addColorStop(0, t.bg);
  grad.addColorStop(0.55, theme === "dark" ? "#0D1422" : "#F4F1EA");
  grad.addColorStop(1, t.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Dual living aurora ambient orbs (smooth drift with phase)
  const orb1X = width * (0.76 + Math.sin(phase) * 0.08);
  const orb1Y = height * (0.16 + Math.cos(phase) * 0.05);
  const glow = ctx.createRadialGradient(orb1X, orb1Y, 40, orb1X, orb1Y, 640);
  glow.addColorStop(0, hexToRgba(t.accent, theme === "dark" ? 0.34 : 0.2));
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const orb2X = width * (0.18 + Math.cos(phase * 0.85) * 0.07);
  const orb2Y = height * (0.82 + Math.sin(phase * 0.75) * 0.05);
  const glow2 = ctx.createRadialGradient(orb2X, orb2Y, 30, orb2X, orb2Y, 520);
  glow2.addColorStop(0, hexToRgba("#4F86E8", theme === "dark" ? 0.22 : 0.12));
  glow2.addColorStop(1, "transparent");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural dot grid texture
  ctx.fillStyle =
    theme === "dark" ? "rgba(255,255,255,0.045)" : "rgba(15,23,42,0.05)";
  const gridStep = 44;
  for (let gx = 22; gx < width; gx += gridStep) {
    for (let gy = 22; gy < height; gy += gridStep) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Header
  drawEchoLogo(ctx, 72, 66, 48, t.accent);
  ctx.fillStyle = t.text;
  ctx.font = "800 32px system-ui, sans-serif";
  ctx.fillText("EchoFlow", 136, 98);
  const verPillX = 296;
  const verLabel = `v${LATEST_RELEASE_VERSION}`;
  ctx.font = "700 18px ui-monospace, monospace";
  const verW = ctx.measureText(verLabel).width + 24;
  ctx.fillStyle = hexToRgba(t.accent, 0.18);
  roundRectPath(ctx, verPillX, 74, verW, 32, 16);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(t.accent, 0.45);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = t.accent;
  ctx.textAlign = "center";
  ctx.fillText(verLabel, verPillX + verW / 2, 96);
  ctx.textAlign = "left";

  ctx.fillStyle = hexToRgba(t.accent, 0.16);
  roundRectPath(ctx, width - 310, 68, 238, 48, 24);
  ctx.fill();
  ctx.fillStyle = t.accent;
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `${String(slideIndex + 1).padStart(2, "0")} / ${String(LATEST_RELEASE_SLIDES.length).padStart(2, "0")} · ${meta.tag.split(" ")[0]}`,
    width - 191,
    99,
  );
  ctx.textAlign = "left";

  // Headline + Subtitle
  ctx.fillStyle = t.text;
  ctx.font =
    format === "portrait"
      ? "800 58px system-ui, sans-serif"
      : "800 46px system-ui, sans-serif";
  const afterTitle = wrapText(
    ctx,
    meta.title,
    72,
    format === "portrait" ? 215 : 192,
    width - 144,
    format === "portrait" ? 68 : 54,
    2,
  );

  ctx.fillStyle = t.muted;
  ctx.font =
    format === "portrait"
      ? "500 28px system-ui, sans-serif"
      : "500 23px system-ui, sans-serif";
  const afterSub = wrapText(
    ctx,
    meta.subtitle,
    72,
    afterTitle + 18,
    width - 144,
    format === "portrait" ? 39 : 32,
    4,
  );

  const stageTop = afterSub + 28;
  const stageBottom = height - 156;
  drawSceneGraphic(
    ctx,
    slideIndex,
    72,
    stageTop,
    width - 144,
    Math.max(300, stageBottom - stageTop),
    t,
    phase,
  );

  // Footer chips
  let px = 72;
  ctx.font = "700 21px system-ui, sans-serif";
  for (const h of meta.highlights) {
    const pw = ctx.measureText(h).width + 42;
    ctx.fillStyle = hexToRgba(t.accent, 0.14);
    roundRectPath(ctx, px, height - 110, pw, 48, 24);
    ctx.fill();
    ctx.fillStyle = t.text;
    ctx.fillText(h, px + 21, height - 78);
    px += pw + 14;
  }

  ctx.fillStyle = t.muted;
  ctx.font = "600 20px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("Powered by Octesy", width - 72, height - 78);
  ctx.textAlign = "left";
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not export slide PNG"));
    }, "image/png");
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1800);
}

export async function downloadSingleCarouselSlide(
  slideIndex: number,
  format: CarouselFormat,
  theme: CarouselTheme,
): Promise<void> {
  const canvas = document.createElement("canvas");
  renderCarouselSlideToCanvas(canvas, slideIndex, format, theme, 0.8);
  const blob = await canvasToBlob(canvas);
  const meta = LATEST_RELEASE_SLIDES[slideIndex] ?? LATEST_RELEASE_SLIDES[0];
  triggerBlobDownload(blob, `${meta.slug}.png`);
}

export async function downloadAllCarouselSlidesZip(
  format: CarouselFormat,
  theme: CarouselTheme,
): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder(`echoflow-v${LATEST_RELEASE_VERSION}-carousel`);
  const canvas = document.createElement("canvas");

  for (const slide of LATEST_RELEASE_SLIDES) {
    renderCarouselSlideToCanvas(canvas, slide.index, format, theme, 0.8);
    const blob = await canvasToBlob(canvas);
    folder?.file(`${slide.slug}.png`, blob);
  }

  folder?.file("caption.txt", LATEST_SOCIAL_CAPTION);
  const zipBlob = await zip.generateAsync({ type: "blob" });
  triggerBlobDownload(
    zipBlob,
    `EchoFlow-v${LATEST_RELEASE_VERSION}-Carousel-${LATEST_RELEASE_SLIDES.length}-Slides-${format}.zip`,
  );
}

export async function downloadCarouselPdf(
  format: CarouselFormat,
  theme: CarouselTheme,
): Promise<void> {
  const width = 1080;
  const height = format === "portrait" ? 1350 : 1080;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "px",
    format: [width, height],
    hotfixes: ["px_scaling"],
  });
  const canvas = document.createElement("canvas");

  LATEST_RELEASE_SLIDES.forEach((slide, idx) => {
    if (idx > 0) doc.addPage([width, height], "portrait");
    renderCarouselSlideToCanvas(canvas, slide.index, format, theme, 0.8);
    doc.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, width, height);
  });

  doc.save(
    `EchoFlow-v${LATEST_RELEASE_VERSION}-Carousel-${LATEST_RELEASE_SLIDES.length}-Pages-${format}.pdf`,
  );
}

/**
 * Faithfully renders EchoFlow's signature BootLoader intro sequence onto any canvas
 * (16:9 landscape, 9:16 mobile vertical, 4:5 Release Reel, or 1:1 square).
 * `progress` ranges from 0..1 across the opener duration.
 */
export function renderEchoLoaderFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number,
  theme: CarouselTheme = "dark",
): void {
  const p = Math.max(0, Math.min(1, progress));
  const easeOutCubic = (x: number) =>
    1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
  const easeOutBack = (x: number) => {
    const t = Math.max(0, Math.min(1, x));
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const isDark = theme === "dark";
  const minDim = Math.min(width, height);
  const unit = minDim / 100;
  const cx = width / 2;
  const cy = height * (height > width ? 0.44 : 0.43);

  ctx.save();

  // Deep obsidian celestial base (matches BootLoader.tsx)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isDark) {
    bg.addColorStop(0, "#07090D");
    bg.addColorStop(0.5, "#0B111E");
    bg.addColorStop(1, "#090C14");
  } else {
    bg.addColorStop(0, "#FAF8F4");
    bg.addColorStop(0.5, "#F1EFE9");
    bg.addColorStop(1, "#E8ECF4");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Rotating multi-hue conic aurora wash
  const auroraColors = [
    {
      col: "#E5A235",
      ang: p * Math.PI * 2 * 0.35 + 0.4,
      alpha: isDark ? 0.3 : 0.16,
    },
    {
      col: "#5EA37A",
      ang: p * Math.PI * 2 * 0.35 + 2.1,
      alpha: isDark ? 0.22 : 0.12,
    },
    {
      col: "#4F86E8",
      ang: p * Math.PI * 2 * 0.35 + 3.7,
      alpha: isDark ? 0.28 : 0.14,
    },
    {
      col: "#9B7CE3",
      ang: p * Math.PI * 2 * 0.35 + 5.1,
      alpha: isDark ? 0.24 : 0.12,
    },
  ];
  const morph = easeOutCubic((p - 0.78) / 0.22);
  auroraColors.forEach((a) => {
    const ox = cx + Math.cos(a.ang) * (16 * unit) * (1 + morph * 0.6);
    const oy = cy + Math.sin(a.ang) * (11 * unit) * (1 + morph * 0.6);
    const rad = Math.max(width, height) * (0.38 + morph * 0.12);
    const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, rad);
    g.addColorStop(0, hexToRgba(a.col, a.alpha * (1 - morph * 0.35)));
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  });

  // Subtle dot grid masked toward center
  const step = Math.max(24, Math.round(minDim / 20));
  for (let gx = step / 2; gx < width; gx += step) {
    for (let gy = step / 2; gy < height; gy += step) {
      const dist = Math.hypot(gx - cx, gy - cy) / (minDim * 0.58);
      if (dist > 1) continue;
      ctx.fillStyle = isDark
        ? `rgba(255,255,255,${((1 - dist) * 0.12).toFixed(3)})`
        : `rgba(15,23,42,${((1 - dist) * 0.1).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(1, 0.22 * unit), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 12 twinkling drifting golden starlight motes
  const motes = [
    [0.14, 0.22, 0.32],
    [0.28, 0.72, 0.42],
    [0.78, 0.18, 0.34],
    [0.84, 0.68, 0.45],
    [0.62, 0.82, 0.32],
    [0.42, 0.14, 0.38],
    [0.18, 0.5, 0.3],
    [0.88, 0.42, 0.34],
    [0.52, 0.88, 0.3],
    [0.72, 0.34, 0.26],
    [0.34, 0.32, 0.26],
    [0.64, 0.6, 0.34],
  ];
  motes.forEach(([mx, my, mr], idx) => {
    const wave = Math.sin(p * Math.PI * 4 + idx * 1.15);
    const py = my * height - wave * 2.2 * unit;
    const alpha = 0.2 + ((wave + 1) / 2) * 0.62;
    ctx.fillStyle = hexToRgba(isDark ? "#F8D89A" : "#E5A235", alpha);
    ctx.beginPath();
    ctx.arc(
      mx * width,
      py,
      mr * unit * (0.9 + ((wave + 1) / 2) * 0.35),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  });

  // Expanding acoustic echo ripples
  [0, 0.33, 0.66].forEach((offset) => {
    const rp = (p * 1.85 + offset) % 1;
    const radius = (11 + rp * 17) * unit;
    ctx.strokeStyle = hexToRgba("#E5A235", (1 - rp) * 0.34);
    ctx.lineWidth = Math.max(1.2, 0.32 * unit);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Dual counter-rotating precision orbital arcs
  const orbitR = 16.8 * unit;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.1)";
  ctx.lineWidth = Math.max(1, 0.2 * unit);
  ctx.beginPath();
  ctx.arc(0, 0, orbitR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.rotate(p * Math.PI * 2 * 0.65);
  const arcGrad = ctx.createLinearGradient(-orbitR, -orbitR, orbitR, orbitR);
  arcGrad.addColorStop(0, "#E5A235");
  arcGrad.addColorStop(0.55, "#5EA37A");
  arcGrad.addColorStop(1, "#4F86E8");
  ctx.strokeStyle = arcGrad;
  ctx.lineWidth = Math.max(2, 0.45 * unit);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, orbitR, -0.4, 1.45);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.rotate(-p * Math.PI * 2 * 0.45);
  ctx.strokeStyle = "rgba(79, 134, 232, 0.48)";
  ctx.lineWidth = Math.max(1.4, 0.3 * unit);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, orbitR * 0.86, 0.6, 1.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, orbitR * 0.86, 3.4, 4.15);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Signature 5-card fanning folio deck from BootLoader.tsx
  const cards = [
    { color: "#D96B78", rotate: -18, x: -5.4, y: 2.0, delay: 0.04 },
    { color: "#9B7CE3", rotate: -9, x: -2.7, y: 0.9, delay: 0.1 },
    { color: "#5EA37A", rotate: 9, x: 2.7, y: 0.9, delay: 0.16 },
    { color: "#4F86E8", rotate: 18, x: 5.4, y: 2.0, delay: 0.22 },
    { color: "#E5A235", rotate: 0, x: 0, y: -0.9, delay: 0.28 },
  ];
  const cardW = 12.2 * unit;
  const cardH = 16.4 * unit;
  cards.forEach((c, idx) => {
    const enter = easeOutBack((p - c.delay) / 0.28);
    if (enter <= 0.01) return;
    const isFront = idx === cards.length - 1;
    const flatX = (idx - 2) * 6.2 * unit;
    const xPos = cx + c.x * unit * enter * (1 - morph) + flatX * morph;
    const yPos =
      cy +
      (c.y * unit * enter + (1 - enter) * 6 * unit) * (1 - morph) +
      (isFront ? -0.5 * unit : 0.8 * unit) * morph;
    const rot = (c.rotate * enter * (1 - morph) * Math.PI) / 180;
    const scale = (0.72 + 0.28 * enter) * (1 - morph * 0.14);

    ctx.save();
    ctx.globalAlpha =
      Math.min(1, enter * 1.4) * (morph > 0 && !isFront ? 0.86 : 1);
    ctx.translate(xPos, yPos);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 4.2 * unit;
    ctx.shadowOffsetY = 2 * unit;

    roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 2.2 * unit);
    if (isFront) {
      const fg = ctx.createLinearGradient(
        -cardW / 2,
        -cardH / 2,
        cardW / 2,
        cardH / 2,
      );
      fg.addColorStop(0, "#F3BC58");
      fg.addColorStop(0.55, "#E5A235");
      fg.addColorStop(1, "#C9861F");
      ctx.fillStyle = fg;
    } else {
      ctx.fillStyle = c.color;
    }
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = Math.max(1, 0.24 * unit);
    ctx.stroke();

    if (isFront) {
      ctx.save();
      roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 2.2 * unit);
      ctx.clip();

      // Animated ink lines drawing on card
      [0.64, 0.44, 0.72, 0.36].forEach((lw, li) => {
        const lp = easeOutCubic((p - 0.36 - li * 0.05) / 0.18);
        if (lp <= 0) return;
        ctx.fillStyle = "rgba(28, 22, 11, 0.62)";
        roundRectPath(
          ctx,
          -cardW * 0.34,
          -cardH * 0.28 + li * 2.25 * unit,
          cardW * 0.68 * lw * lp,
          0.9 * unit,
          0.45 * unit,
        );
        ctx.fill();
      });

      // Crisp v4.0 stamp on front card
      const vp = easeOutCubic((p - 0.5) / 0.18);
      if (vp > 0) {
        ctx.globalAlpha = vp;
        ctx.fillStyle = "rgba(20, 14, 5, 0.88)";
        ctx.font = `800 ${Math.max(11, 2.65 * unit)}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          `v${LATEST_RELEASE_VERSION.replace(/\.0$/, "")}`,
          0,
          cardH * 0.3,
        );
      }

      // Diagonal gloss light sweep
      const sweepT = ((p - 0.32) * 2.4) % 1.4;
      if (p > 0.32 && sweepT >= 0 && sweepT <= 1) {
        const sx = -cardW * 1.1 + sweepT * cardW * 2.4;
        ctx.translate(sx, 0);
        ctx.rotate(-0.32);
        const sg = ctx.createLinearGradient(-cardW * 0.3, 0, cardW * 0.3, 0);
        sg.addColorStop(0, "rgba(255,255,255,0)");
        sg.addColorStop(0.5, "rgba(255,255,255,0.48)");
        sg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sg;
        ctx.fillRect(-cardW * 0.3, -cardH, cardW * 0.6, cardH * 2);
      }

      ctx.restore();
    }
    ctx.restore();
  });

  // Brand wordmark: EchoFlow v4.0.0
  const titleP = easeOutCubic((p - 0.22) / 0.28);
  const wordY = cy + 24.5 * unit;
  ctx.save();
  ctx.globalAlpha = titleP;
  ctx.translate(0, (1 - titleP) * 2.4 * unit);
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  const wordFontSize = Math.max(24, 6.2 * unit);
  ctx.font = `800 ${wordFontSize}px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif`;
  const echoW = ctx.measureText("Echo").width;
  const flowW = ctx.measureText("Flow").width;
  const startX = cx - (echoW + flowW) / 2;
  ctx.textAlign = "left";
  ctx.fillStyle = isDark ? "#F9FAFB" : "#14161A";
  ctx.fillText("Echo", startX, wordY);
  ctx.fillStyle = "#E5A235";
  ctx.fillText("Flow", startX + echoW, wordY);

  // Version & Octesy eyebrow
  const subP = easeOutCubic((p - 0.36) / 0.24);
  ctx.globalAlpha = subP;
  ctx.textAlign = "center";
  ctx.fillStyle = isDark ? "#9BA3B0" : "#5B6472";
  ctx.font = `600 ${Math.max(11, 2.0 * unit)}px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(
    `v${LATEST_RELEASE_VERSION}   ·   POWERED BY OCTESY`,
    cx,
    wordY + 5.2 * unit,
  );
  ctx.restore();

  // Harmonic gradient progress bar
  const barW = Math.min(width * 0.56, 40 * unit);
  const barH = Math.max(4, 0.75 * unit);
  const barY = wordY + 10.6 * unit;
  ctx.fillStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.1)";
  roundRectPath(ctx, cx - barW / 2, barY, barW, barH, barH / 2);
  ctx.fill();

  const barGrad = ctx.createLinearGradient(cx - barW / 2, 0, cx + barW / 2, 0);
  barGrad.addColorStop(0, "#4F86E8");
  barGrad.addColorStop(0.5, "#5EA37A");
  barGrad.addColorStop(1, "#E5A235");
  const fillW = barW * easeOutCubic(p);
  if (fillW > 2) {
    ctx.fillStyle = barGrad;
    roundRectPath(ctx, cx - barW / 2, barY, fillW, barH, barH / 2);
    ctx.fill();
  }

  // Rotating calm status cue
  const steps = [
    "Opening your private EchoFlow studio…",
    "Awakening 7 living solar atmospheres…",
    `Entering EchoFlow v${LATEST_RELEASE_VERSION}…`,
  ];
  const stepIdx = p < 0.36 ? 0 : p < 0.74 ? 1 : 2;
  ctx.fillStyle = isDark
    ? "rgba(155, 163, 176, 0.85)"
    : "rgba(75, 85, 99, 0.85)";
  ctx.font = `500 ${Math.max(11, 1.85 * unit)}px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(steps[stepIdx], cx, barY + 4.4 * unit);

  // Subtle cross-fade exit at the very end so it transitions seamlessly into slide 1
  if (p > 0.9) {
    const out = (p - 0.9) / 0.1;
    ctx.fillStyle = isDark
      ? `rgba(7,9,13,${(out * 0.55).toFixed(3)})`
      : `rgba(250,248,244,${(out * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

/**
 * Exports a high-quality animated Release Reel video directly from the browser.
 * Prepends EchoFlow's signature BootLoader intro before all 12 slides.
 * Prefers native H.264 .MP4 at 10 Mbps / 30fps; falls back to VP9 .WebM only if unsupported.
 */
export async function recordReleaseReelVideo(
  format: CarouselFormat,
  theme: CarouselTheme,
  onProgress?: (pct: number) => void,
): Promise<RecorderFormatInfo> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording is not supported in this browser.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = format === "portrait" ? 1350 : 1080;
  const ctx = canvas.getContext("2d");

  const fps = 30;
  const stream = canvas.captureStream(fps);
  const fmt = pickBestVideoRecorderFormat(false);
  const recorder = new MediaRecorder(stream, {
    mimeType: fmt.mimeType,
    videoBitsPerSecond: 10_000_000,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () =>
      resolve(
        new Blob(chunks, { type: fmt.isMp4 ? "video/mp4" : "video/webm" }),
      );
  });

  recorder.start(250);
  const loaderFrames = Math.round(3.6 * fps);
  const perSlideMs = 2600;
  const framesPerSlide = Math.round((perSlideMs / 1000) * fps);
  const totalFrames =
    loaderFrames + framesPerSlide * LATEST_RELEASE_SLIDES.length;
  let frame = 0;

  // Signature EchoFlow Loader Intro
  if (ctx) {
    for (let f = 0; f < loaderFrames; f += 1) {
      renderEchoLoaderFrame(
        ctx,
        canvas.width,
        canvas.height,
        f / Math.max(1, loaderFrames - 1),
        theme,
      );
      frame += 1;
      onProgress?.(Math.round((frame / totalFrames) * 100));
      await new Promise((r) => window.setTimeout(r, Math.round(1000 / fps)));
    }
  }

  for (let s = 0; s < LATEST_RELEASE_SLIDES.length; s += 1) {
    for (let f = 0; f < framesPerSlide; f += 1) {
      const phase = (f / framesPerSlide) * Math.PI * 2;
      renderCarouselSlideToCanvas(canvas, s, format, theme, phase);
      frame += 1;
      onProgress?.(Math.round((frame / totalFrames) * 100));
      await new Promise((r) => window.setTimeout(r, Math.round(1000 / fps)));
    }
  }

  recorder.stop();
  const blob = await done;
  stream.getTracks().forEach((tr) => tr.stop());
  triggerBlobDownload(
    blob,
    `EchoFlow-v${LATEST_RELEASE_VERSION}-Release-Reel-${format}.${fmt.ext}`,
  );
  return fmt;
}

export const recordReleaseReelWebm = recordReleaseReelVideo;
