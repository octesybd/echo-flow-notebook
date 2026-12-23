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

export const LATEST_RELEASE_VERSION = "3.5.0";
export const LATEST_RELEASE_CODENAME =
  "EchoChatbot, Daily Brief, Ed25519 Pro Keys & Graph Cleanup";

/**
 * Single source of truth for the latest EchoFlow Release Reel & social caption.
 */
export const LATEST_RELEASE_SLIDES: CarouselSlideMeta[] = [
  {
    index: 0,
    slug: `01-echoflow-v${LATEST_RELEASE_VERSION}-cover`,
    title: `EchoFlow v${LATEST_RELEASE_VERSION} is Here`,
    subtitle:
      "EchoChatbot & Deep Think, Daily Brief, Voice Note Studio, Starter Vault Packs, Ed25519 Pro Keys & Graph Cleanup — offline-first on Windows & Web. (Android: Upcoming)",
    tag: "Release Reel",
    accentHex: "#E5A235",
    durationMs: 6500,
    highlights: ["Offline-First", "Local Ollama + Gemini", "Android: Upcoming"],
  },
  {
    index: 1,
    slug: `02-echoflow-v${LATEST_RELEASE_VERSION}-echochatbot`,
    title: "EchoChatbot & Deep Think (Ctrl+J)",
    subtitle:
      "Dual-mode streaming drawer with Gemini Interactions API + 100% offline Local Ollama, note-aware [[Wiki-Link]] citations & 16 reasoning templates in EN / বাংলা.",
    tag: "AI Studio",
    accentHex: "#4F86E8",
    durationMs: 6500,
    highlights: ["Streaming Chat", "16 Think Templates", "Encrypted Excluded"],
  },
  {
    index: 2,
    slug: `03-echoflow-v${LATEST_RELEASE_VERSION}-daily-brief-voice`,
    title: "Daily Brief & Voice Note Studio",
    subtitle:
      "One calm morning dashboard uniting tasks, due flashcards, habit check-ins & focus goals — plus Voice Note → Transcript → Flashcards & Tasks.",
    tag: "Calm Mornings",
    accentHex: "#F59E0B",
    durationMs: 6500,
    highlights: ["Morning Dashboard", "Audio Transcribe", "1-Tap Flashcards"],
  },
  {
    index: 3,
    slug: `04-echoflow-v${LATEST_RELEASE_VERSION}-packs-graph`,
    title: "Starter Vault Packs & Graph Cleanup",
    subtitle:
      "Install .echovault packs for BCS, MBBS, Freelancers & Indie Founders — then spotlight orphan notes, duplicate topics, clusters & suggested backlinks.",
    tag: "Vault & Graph",
    accentHex: "#9B7BF7",
    durationMs: 6500,
    highlights: ["4 Starter Packs", "Orphan Finder", "1-Click Backlinks"],
  },
  {
    index: 4,
    slug: `05-echoflow-v${LATEST_RELEASE_VERSION}-canvas-blocks`,
    title: "EchoCanvas ↔ Block Studio Embeds",
    subtitle:
      "Embed live EchoCanvas whiteboard previews inside Block Studio pages with slash commands, inline Table/Board/Gallery databases & live =SUM() formulas.",
    tag: "Spatial Blocks",
    accentHex: "#3CA6A6",
    durationMs: 6500,
    highlights: ["Live Board Embed", "3 DB Views", "=SUM() Formulas"],
  },
  {
    index: 5,
    slug: `06-echoflow-v${LATEST_RELEASE_VERSION}-smart-review`,
    title: "Smart Views & Deduped Weekly Review",
    subtitle:
      "Date-range filters, ReDoS-safe regex matching & pinned quick chips — plus Unified Weekly Review linking focus sessions to note & task threads cleanly.",
    tag: "Clarity & Insight",
    accentHex: "#5EA37A",
    durationMs: 6500,
    highlights: ["Regex & Dates", "Pinned Chips", "Zero Double-Count"],
  },
  {
    index: 6,
    slug: `07-echoflow-v${LATEST_RELEASE_VERSION}-habits-recall`,
    title: "Quiet Hours Habits & Cloze Recall",
    subtitle:
      "Daily reminders that respect Quiet Hours & active Focus DND, Streak Freeze tokens, 53-week mosaic, Cloze deletions & Image Occlusion SM-2 decks.",
    tag: "Habits & Study",
    accentHex: "#E06C75",
    durationMs: 6500,
    highlights: ["Quiet Hours DND", "53-Week Mosaic", "Cloze & Occlusion"],
  },
  {
    index: 7,
    slug: `08-echoflow-v${LATEST_RELEASE_VERSION}-pro-keys-security`,
    title: "Ed25519 Pro Keys, Sync & Auto-Update",
    subtitle:
      "Zero-login offline license keys (bKash, Nagad, Rocket, Cards), AES-GCM-256 + Duress PIN, LAN Peer Sync, in-app update changelog & FFmpeg MP4 helper.",
    tag: "Trust & Shipping",
    accentHex: "#E5A235",
    durationMs: 7000,
    highlights: ["Ed25519 Keys", "Update Changelog", "Powered by Octesy"],
  },
];

export const LATEST_SOCIAL_CAPTION = `EchoFlow v${LATEST_RELEASE_VERSION} is live — ${LATEST_RELEASE_CODENAME}. Offline-first on Windows & Web (Android: Upcoming).

What’s new in v${LATEST_RELEASE_VERSION}:
1. EchoChatbot & Deep Think (Ctrl+J) — streaming Gemini + 100% offline Local Ollama, note-aware [[Wiki-Link]] citations, 16 templates, EN / বাংলা / BN+EN
2. Daily Brief / Morning Dashboard — today’s tasks, due flashcards, habit check-ins & focus goals in one calm screen
3. Voice Note Studio — record or upload audio → transcript → flashcards & tasks
4. Starter Vault Packs — .echovault bundles for BCS/University, MBBS, Freelancers & Indie Founders
5. Graph Cleanup & Idea Clustering — orphan notes, duplicate finder, clusters & one-click suggested backlinks
6. Unified Weekly Review deduping — focus sessions linked to note/task IDs with zero double-counting
7. EchoCanvas ↔ Block Studio live embeds, Smart Views date-range / safe regex / pinned chips, Quiet Hours habit reminders
8. Offline Ed25519 Pro License Keys (bKash, Nagad, Rocket, Lemon Squeezy, Gumroad), collapsible Tools sidebar, in-app update changelog & MP4 FFmpeg helper

EchoFlow — Powered by Octesy`;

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
      bgBottom: "#ECE7DC",
      surface: "#FFFFFF",
      surfaceAlt: "#F2EFE8",
      border: "rgba(17, 24, 39, 0.11)",
      text: "#14161A",
      muted: "#5D6472",
      accent: accentHex,
      accentFg: "#FFFFFF",
    };
  }
  return {
    bg: "#090B0F",
    bgBottom: "#11151E",
    surface: "#141923",
    surfaceAlt: "#0E1219",
    border: "rgba(255, 255, 255, 0.12)",
    text: "#F5F7FA",
    muted: "#9CA5B4",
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
  ctx.roundRect(x, y, w, h, r);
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
  ctx.fillStyle = "rgba(79,134,232,0.75)";
  roundRectPath(ctx, -7, -7, 14, 14, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(13, 12);
  ctx.rotate((6 * Math.PI) / 180);
  ctx.fillStyle = "rgba(94,163,122,0.88)";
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

  // Subtle dot grid inside visual stage
  ctx.fillStyle = hexToRgba(t.text, 0.08);
  for (let gx = x + 32; gx < x + w; gx += 38) {
    for (let gy = y + 32; gy < y + h; gy += 38) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const cx = x + w / 2;
  const cy = y + h / 2;

  if (slideIndex === 0) {
    // Cover: orbital arcs + fanning folio cards + v3.5.0 stamp
    ctx.strokeStyle = hexToRgba(t.accent, 0.38);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(
      cx,
      cy,
      Math.min(w, h) * 0.36,
      phase * 1.2,
      phase * 1.2 + Math.PI * 1.3,
    );
    ctx.stroke();

    ctx.strokeStyle = hexToRgba("#4F86E8", 0.35);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(
      cx,
      cy,
      Math.min(w, h) * 0.28,
      -phase * 1.5,
      -phase * 1.5 + Math.PI * 1.1,
    );
    ctx.stroke();

    const cards = [
      { c: "#E06C75", r: -0.34, dx: -115, dy: 28 },
      { c: "#9B7BF7", r: -0.17, dx: -58, dy: 10 },
      { c: "#5EA37A", r: 0.17, dx: 58, dy: 10 },
      { c: "#4F86E8", r: 0.34, dx: 115, dy: 28 },
      { c: "#E5A235", r: 0, dx: 0, dy: -16 + Math.sin(phase * 2) * 8 },
    ];
    for (const card of cards) {
      ctx.save();
      ctx.translate(cx + card.dx, cy + card.dy);
      ctx.rotate(card.r);
      ctx.fillStyle = card.c;
      roundRectPath(ctx, -64, -84, 128, 168, 22);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#0D1015";
    ctx.font = "800 28px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("v3.5", cx, cy - 6 + Math.sin(phase * 2) * 8);
    ctx.textAlign = "left";
  } else if (slideIndex === 1) {
    // EchoChatbot & Deep Think streaming bubbles + citation pills
    const bx = x + 64;
    const bw = w - 128;
    // Engine bar
    roundRectPath(ctx, bx, y + 48, bw, 54, 16);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = hexToRgba("#4F86E8", 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#4F86E8";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText("Gemini Cloud  ·  Local Ollama (127.0.0.1)", bx + 26, y + 83);

    // User message
    roundRectPath(ctx, bx + bw * 0.28, y + 128, bw * 0.72, 68, 18);
    ctx.fillStyle = hexToRgba(t.accent, 0.2);
    ctx.fill();
    ctx.fillStyle = t.text;
    ctx.font = "600 23px system-ui, sans-serif";
    ctx.fillText(
      "Summarize my exam notes in বাংলা",
      bx + bw * 0.28 + 24,
      y + 170,
    );

    // Streaming AI reply with [[Citation]]
    roundRectPath(ctx, bx, y + 220, bw * 0.88, 150, 20);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = t.text;
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillText("Here are the 3 key takeaways from", bx + 26, y + 264);
    ctx.fillStyle = "#4F86E8";
    ctx.fillText("[[BCS Economics]] & [[Macro Notes]]", bx + 26, y + 300);

    // Action chips
    ["Insert", "Task", "Flashcards", "Save"].forEach((act, idx) => {
      const px = bx + 26 + idx * 138;
      roundRectPath(ctx, px, y + 322, 122, 34, 10);
      ctx.fillStyle = hexToRgba("#4F86E8", 0.16);
      ctx.fill();
      ctx.fillStyle = "#4F86E8";
      ctx.font = "700 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(act, px + 61, y + 345);
    });
    ctx.textAlign = "left";
  } else if (slideIndex === 2) {
    // Daily Brief cards + animated Voice waveform
    const bx = x + 64;
    const bw = w - 128;
    const metrics = [
      ["Tasks Due", "4", "#F59E0B"],
      ["Flashcards", "12", "#3CA6A6"],
      ["Habits", "3/4", "#5EA37A"],
    ];
    const mw = (bw - 32) / 3;
    metrics.forEach(([label, val, col], idx) => {
      const mx = bx + idx * (mw + 16);
      roundRectPath(ctx, mx, y + 54, mw, 134, 20);
      ctx.fillStyle = t.surface;
      ctx.fill();
      ctx.strokeStyle = hexToRgba(col, 0.55);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = "800 44px system-ui, sans-serif";
      ctx.fillText(val, mx + 24, y + 118);
      ctx.fillStyle = t.muted;
      ctx.font = "600 21px system-ui, sans-serif";
      ctx.fillText(label, mx + 24, y + 160);
    });

    // Voice waveform box
    roundRectPath(ctx, bx, y + 218, bw, 152, 22);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    const barCount = 26;
    const gap = 8;
    const barW = (bw - 96 - (barCount - 1) * gap) / barCount;
    for (let i = 0; i < barCount; i += 1) {
      const bh = 22 + Math.abs(Math.sin(i * 0.55 + phase * 3)) * 68;
      ctx.fillStyle = i % 3 === 0 ? "#E5A235" : "#F59E0B";
      roundRectPath(
        ctx,
        bx + 48 + i * (barW + gap),
        y + 294 - bh / 2,
        barW,
        bh,
        5,
      );
      ctx.fill();
    }
    ctx.fillStyle = t.muted;
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Voice Note → Transcript → Flashcards & Tasks", cx, y + 356);
    ctx.textAlign = "left";
  } else if (slideIndex === 3) {
    // Starter Packs (left) + Graph Cleanup clusters (right)
    const lx = x + 64;
    const packs = ["BCS & Univ", "MBBS Vault", "Freelancer OS", "Founder Kit"];
    const pColors = ["#E5A235", "#E06C75", "#4F86E8", "#5EA37A"];
    packs.forEach((p, idx) => {
      const py = y + 58 + idx * 78;
      roundRectPath(ctx, lx, py, w * 0.41, 60, 16);
      ctx.fillStyle = t.surface;
      ctx.fill();
      ctx.strokeStyle = pColors[idx];
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = t.text;
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.fillText(`✦ ${p}`, lx + 24, py + 38);
    });

    // Connected graph nodes with dashed suggested backlink
    const nodes = [
      { nx: x + w * 0.66, ny: y + h * 0.3, r: 28, c: "#9B7BF7", lbl: "Core" },
      { nx: x + w * 0.83, ny: y + h * 0.24, r: 20, c: "#4F86E8", lbl: "" },
      { nx: x + w * 0.78, ny: y + h * 0.56, r: 22, c: "#5EA37A", lbl: "" },
      { nx: x + w * 0.6, ny: y + h * 0.72, r: 24, c: "#E06C75", lbl: "Orphan" },
    ];
    ctx.strokeStyle = hexToRgba("#9B7BF7", 0.65);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(nodes[0].nx, nodes[0].ny);
    ctx.lineTo(nodes[1].nx, nodes[1].ny);
    ctx.moveTo(nodes[0].nx, nodes[0].ny);
    ctx.lineTo(nodes[2].nx, nodes[2].ny);
    ctx.stroke();

    ctx.strokeStyle = "#E5A235";
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(nodes[0].nx, nodes[0].ny);
    ctx.lineTo(nodes[3].nx, nodes[3].ny);
    ctx.stroke();
    ctx.setLineDash([]);

    nodes.forEach((n) => {
      ctx.fillStyle = n.c;
      ctx.beginPath();
      ctx.arc(n.nx, n.ny + Math.sin(phase * 2 + n.nx) * 4, n.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "#E5A235";
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Suggested [[Link]] →", x + w * 0.73, y + h - 42);
    ctx.textAlign = "left";
  } else if (slideIndex === 4) {
    // EchoCanvas embedded inside Block Studio + Ship v3.5.0 node
    const n1 = {
      x: x + w * 0.11,
      y: y + h * 0.16,
      w: 240,
      h: 136,
      c: "#E5A235",
      label: "Idea Cluster",
    };
    const n2 = {
      x: x + w * 0.55,
      y: y + h * 0.24,
      w: 250,
      h: 140,
      c: "#3CA6A6",
      label: "Block Embed",
    };
    const n3 = {
      x: x + w * 0.28,
      y: y + h * 0.58,
      w: 270,
      h: 108,
      c: "#5EA37A",
      label: "☑ Ship v3.5.0",
    };

    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(n1.x + n1.w, n1.y + n1.h / 2);
    ctx.lineTo(n2.x, n2.y + n2.h / 2);
    ctx.moveTo(n1.x + n1.w / 2, n1.y + n1.h);
    ctx.lineTo(n3.x + n3.w / 2, n3.y);
    ctx.stroke();

    for (const n of [n1, n2, n3]) {
      const dy = Math.sin(phase * 2 + n.x) * 4;
      ctx.fillStyle = t.surface;
      roundRectPath(ctx, n.x, n.y + dy, n.w, n.h, 20);
      ctx.fill();
      ctx.strokeStyle = n.c;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = t.text;
      ctx.font = "700 25px system-ui, sans-serif";
      ctx.fillText(n.label, n.x + 24, n.y + 58 + dy);
      ctx.fillStyle = t.muted;
      ctx.fillRect(n.x + 24, n.y + 82 + dy, n.w - 64, 8);
      ctx.fillRect(n.x + 24, n.y + 100 + dy, n.w - 110, 8);
    }
  } else if (slideIndex === 5) {
    // Smart Views + Deduped Weekly Review ring
    const ringX = x + w * 0.27;
    const ringY = cy;
    ctx.strokeStyle = hexToRgba(t.text, 0.12);
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(ringX, ringY, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#5EA37A";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(ringX, ringY, 108, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.82);
    ctx.stroke();
    ctx.fillStyle = t.text;
    ctx.font = "800 52px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("96%", ringX, ringY + 18);
    ctx.textAlign = "left";

    const rx = x + w * 0.51;
    [
      "dateRange: Last 7d",
      "regex: ^BCS|MBBS",
      "📌 Pinned Chip",
      "✓ Deduped Threads",
    ].forEach((pill, idx) => {
      const py = y + 82 + idx * 78;
      ctx.fillStyle = idx === 3 ? hexToRgba("#5EA37A", 0.22) : t.surface;
      roundRectPath(ctx, rx, py, w * 0.41, 58, 16);
      ctx.fill();
      ctx.strokeStyle = idx === 3 ? "#5EA37A" : t.border;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = idx === 3 ? "#5EA37A" : t.text;
      ctx.font = "600 23px system-ui, sans-serif";
      ctx.fillText(pill, rx + 24, py + 38);
    });
  } else if (slideIndex === 6) {
    // 53-week Annual Habit Mosaic + Quiet Hours badge
    const cols = 22;
    const rows = 7;
    const cell = Math.min(28, Math.floor((w - 140) / cols) - 6);
    const gap = 8;
    const totalW = cols * (cell + gap) - gap;
    const totalH = rows * (cell + gap) - gap;
    const sx = cx - totalW / 2;
    const sy = cy - totalH / 2 - 20;

    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        const wave = Math.sin(c * 0.55 + r * 0.4 + phase * 3);
        const isFreeze = c === 13 && r === 2;
        ctx.fillStyle = isFreeze
          ? "#60A5FA"
          : wave > 0.35
            ? "#E06C75"
            : wave > -0.15
              ? hexToRgba("#E06C75", 0.55)
              : wave > -0.55
                ? hexToRgba("#E06C75", 0.24)
                : hexToRgba(t.text, 0.08);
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
    ctx.fillStyle = t.text;
    ctx.font = "700 25px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "Quiet Hours DND  ·  ❄ Freeze Tokens  ·  Cloze SM-2",
      cx,
      sy + totalH + 64,
    );
    ctx.textAlign = "left";
  } else {
    // Slide 7: Ed25519 Offline License Key + Auto-Update Changelog + Android Upcoming
    const bx = x + 64;
    const bw = w - 128;
    roundRectPath(ctx, bx, y + 66, bw, 118, 22);
    ctx.fillStyle = t.surface;
    ctx.fill();
    ctx.strokeStyle = "#E5A235";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#E5A235";
    ctx.font = "800 24px ui-monospace, monospace";
    ctx.fillText("EFP1.ED25519.VERIFIED ✓", bx + 28, y + 116);
    ctx.fillStyle = t.muted;
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText(
      "Zero-login offline license · bKash / Nagad / Rocket / Card",
      bx + 28,
      y + 156,
    );

    const badges = [
      ["AES-GCM-256", "#5EA37A"],
      ["In-App Changelog", "#4F86E8"],
      ["Android: Upcoming", "#9B7BF7"],
    ];
    const gap = 18;
    const chipW = (bw - gap * 2) / 3;
    badges.forEach(([txt, col], idx) => {
      const px = bx + idx * (chipW + gap);
      roundRectPath(ctx, px, y + 220, chipW, 74, 18);
      ctx.fillStyle = hexToRgba(col, 0.16);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = t.text;
      ctx.font = "700 21px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(txt, px + chipW / 2, y + 265);
    });
    ctx.textAlign = "center";
    ctx.fillStyle = t.muted;
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText(
      "EchoFlow v3.5.0 · FFmpeg MP4 Helper · Powered by Octesy",
      cx,
      y + h - 42,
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

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, t.bg);
  grad.addColorStop(1, t.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Radial aurora glow
  const glow = ctx.createRadialGradient(
    width * 0.78,
    height * 0.16,
    40,
    width * 0.78,
    height * 0.16,
    620,
  );
  glow.addColorStop(0, hexToRgba(t.accent, theme === "dark" ? 0.28 : 0.18));
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Top Header
  drawEchoLogo(ctx, 72, 66, 48, t.accent);
  ctx.fillStyle = t.text;
  ctx.font = "800 32px system-ui, sans-serif";
  ctx.fillText("EchoFlow", 136, 98);
  ctx.fillStyle = t.muted;
  ctx.font = "600 22px ui-monospace, monospace";
  ctx.fillText(`v${LATEST_RELEASE_VERSION}`, 296, 97);

  ctx.fillStyle = hexToRgba(t.accent, 0.16);
  roundRectPath(ctx, width - 290, 68, 218, 48, 24);
  ctx.fill();
  ctx.fillStyle = t.accent;
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `${String(slideIndex + 1).padStart(2, "0")} / ${String(LATEST_RELEASE_SLIDES.length).padStart(2, "0")} · ${meta.tag.split(" ")[0]}`,
    width - 181,
    99,
  );
  ctx.textAlign = "left";

  // Main Headline + Subtitle (generous maxLines so no words clip)
  ctx.fillStyle = t.text;
  ctx.font =
    format === "portrait"
      ? "800 60px system-ui, sans-serif"
      : "800 48px system-ui, sans-serif";
  const afterTitle = wrapText(
    ctx,
    meta.title,
    72,
    format === "portrait" ? 215 : 192,
    width - 144,
    format === "portrait" ? 70 : 56,
    2,
  );

  ctx.fillStyle = t.muted;
  ctx.font =
    format === "portrait"
      ? "500 29px system-ui, sans-serif"
      : "500 24px system-ui, sans-serif";
  const afterSub = wrapText(
    ctx,
    meta.subtitle,
    72,
    afterTitle + 18,
    width - 144,
    format === "portrait" ? 40 : 34,
    4,
  );

  // Center Motion-Graphic Stage
  const stageTop = afterSub + 30;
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

  // Bottom Highlights Footer
  let px = 72;
  ctx.font = "700 22px system-ui, sans-serif";
  for (const h of meta.highlights) {
    const pw = ctx.measureText(h).width + 44;
    ctx.fillStyle = hexToRgba(t.accent, 0.14);
    roundRectPath(ctx, px, height - 110, pw, 48, 24);
    ctx.fill();
    ctx.fillStyle = t.text;
    ctx.fillText(h, px + 22, height - 78);
    px += pw + 16;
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
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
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
 * Exports a short animated WebM reel directly from the browser using MediaRecorder.
 */
export async function recordReleaseReelWebm(
  format: CarouselFormat,
  theme: CarouselTheme,
  onProgress?: (pct: number) => void,
): Promise<void> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording is not supported in this browser.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = format === "portrait" ? 1350 : 1080;

  const stream = canvas.captureStream(24);
  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 4_000_000,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  recorder.start();
  const perSlideMs = 2400;
  const fps = 24;
  const framesPerSlide = Math.round((perSlideMs / 1000) * fps);
  const totalFrames = framesPerSlide * LATEST_RELEASE_SLIDES.length;
  let frame = 0;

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
    `EchoFlow-v${LATEST_RELEASE_VERSION}-Release-Reel-${format}.webm`,
  );
}
