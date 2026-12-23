import JSZip from 'jszip';
import { jsPDF } from 'jspdf';

export type CarouselFormat = 'portrait' | 'square';
export type CarouselTheme = 'dark' | 'light';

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

export const LATEST_RELEASE_VERSION = '3.1.0';
export const LATEST_RELEASE_CODENAME = 'Sales Video Studio, Live Auto-Updater & Fast Desktop Builds';

/**
 * Always reflects the latest EchoFlow version.
 * On future releases (e.g. v4.0.0), update LATEST_RELEASE_VERSION,
 * LATEST_RELEASE_CODENAME, LATEST_RELEASE_SLIDES, and LATEST_SOCIAL_CAPTION here.
 */
export const LATEST_RELEASE_SLIDES: CarouselSlideMeta[] = [
  {
    index: 0,
    slug: `01-echoflow-v${LATEST_RELEASE_VERSION}-cover`,
    title: `EchoFlow v${LATEST_RELEASE_VERSION} is Here`,
    subtitle:
      'Infinite EchoCanvas whiteboard, Notion-style Block Studio, Smart Views, flexible habits, binaural focus & LAN peer sync — 100% free & offline-first.',
    tag: 'Release Reel',
    accentHex: '#E5A235',
    durationMs: 6500,
    highlights: ['8 Workspace Views', '100% Offline-First', 'Zero Paywalls'],
  },
  {
    index: 1,
    slug: `02-echoflow-v${LATEST_RELEASE_VERSION}-echocanvas`,
    title: 'EchoCanvas: Infinite Spatial Whiteboard',
    subtitle:
      'Pan & zoom a tactile dot-grid canvas with sticky notes, tasks, live note cards, arrow connectors, freehand ink & PNG export.',
    tag: 'Spatial Thinking',
    accentHex: '#4F86E8',
    durationMs: 6500,
    highlights: ['Pan & Zoom', 'Arrow Connectors', 'PNG Export'],
  },
  {
    index: 2,
    slug: `03-echoflow-v${LATEST_RELEASE_VERSION}-block-studio`,
    title: 'Block Studio & Inline Databases',
    subtitle:
      'Nested subpages, "/" slash commands, draggable blocks, AI draft blocks & live Table · Board · Gallery database views.',
    tag: 'Modular Workspace',
    accentHex: '#9B7BF7',
    durationMs: 6500,
    highlights: ['Subpage Tree', 'Slash Commands', '3 DB Views'],
  },
  {
    index: 3,
    slug: `04-echoflow-v${LATEST_RELEASE_VERSION}-smart-views-review`,
    title: 'Smart Query Views & Weekly Review',
    subtitle:
      'Dynamic AND/OR sidebar folders across tags, status & recency — plus 7-day / 30-day review digests saved straight to Journal.',
    tag: 'Clarity & Insight',
    accentHex: '#5EA37A',
    durationMs: 6500,
    highlights: ['AND/OR Rules', 'Weekly Digest', '1-Tap Journal'],
  },
  {
    index: 4,
    slug: `05-echoflow-v${LATEST_RELEASE_VERSION}-habits-mosaic`,
    title: 'Flexible Habits, Freeze Tokens & 53-Week Mosaic',
    subtitle:
      'Set Daily, X×/week, or weekday schedules, save streaks with rest-day freeze tokens, log cell notes & view a full-year mosaic.',
    tag: 'Habits & Streaks',
    accentHex: '#E06C75',
    durationMs: 6500,
    highlights: ['Freeze Tokens', 'Micro-Log Notes', 'Annual Mosaic'],
  },
  {
    index: 5,
    slug: `06-echoflow-v${LATEST_RELEASE_VERSION}-formulas-recall`,
    title: 'Live Formulas, Dual-Layer Ink & Cloze Recall',
    subtitle:
      'Zero-eval table formulas (=SUM, =AVG, currency), auto-inverting Sketchpad, Backlinks, Cloze & Image Occlusion flashcards + Cram Mode.',
    tag: 'Deep Study',
    accentHex: '#3CA6A6',
    durationMs: 6500,
    highlights: ['=SUM() Formulas', 'Cloze & Occlusion', '30d Forecast'],
  },
  {
    index: 6,
    slug: `07-echoflow-v${LATEST_RELEASE_VERSION}-binaural-lan-themes`,
    title: 'Binaural Focus, LAN Sync & 9 Studio Themes',
    subtitle:
      'Alpha/Theta/Beta tones, Focus Time Ledger, ephemeral 6-char LAN peer sync with 3-way conflict resolution, Duress PIN & 9 themes.',
    tag: 'Soundstage & Vault',
    accentHex: '#E5A235',
    durationMs: 7000,
    highlights: ['Binaural Beats', 'LAN Peer Sync', '9 Themes + PIN'],
  },
];

export const LATEST_SOCIAL_CAPTION = `EchoFlow v${LATEST_RELEASE_VERSION} is live — ${LATEST_RELEASE_CODENAME}. Still 100% free forever and offline-first.

What’s new in v${LATEST_RELEASE_VERSION}:
1. EchoCanvas — infinite pan/zoom whiteboard with sticky notes, live note cards, arrows, ink & PNG export
2. Block Studio — nested subpages, "/" slash commands, draggable blocks & Table / Board / Gallery databases
3. Smart Query Views & Weekly/Monthly Review Studio with 1-click Save as Journal Note
4. Flexible Habits — X×/week & weekday goals, Streak Freeze tokens, micro-logs & 53-week Annual Mosaic
5. Live Table Formulas (=SUM, =AVG, currency), Backlinks, Dual-Layer Ink & Cloze / Image Occlusion flashcards
6. Binaural Focus (Alpha/Theta/Beta), Sleep Timer, Focus Time Ledger, custom Kanban WIP limits & subtasks
7. Local LAN Peer Sync (6-char room + 3-way conflict resolver), Duress PIN, 9 Studio Themes & Startup Sounds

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
  if (theme === 'light') {
    return {
      bg: '#F8F6F1',
      bgBottom: '#ECE7DC',
      surface: '#FFFFFF',
      surfaceAlt: '#F2EFE8',
      border: 'rgba(17, 24, 39, 0.11)',
      text: '#14161A',
      muted: '#5D6472',
      accent: accentHex,
      accentFg: '#FFFFFF',
    };
  }
  return {
    bg: '#090B0F',
    bgBottom: '#11151E',
    surface: '#141923',
    surfaceAlt: '#0E1219',
    border: 'rgba(255, 255, 255, 0.12)',
    text: '#F5F7FA',
    muted: '#9CA5B4',
    accent: accentHex,
    accentFg: '#111318',
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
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
  r: number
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
  maxLines = 4
): number {
  const words = text.split(/\s+/);
  let line = '';
  let lineCount = 0;
  let curY = y;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function drawEchoLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, accent: string) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.save();
  ctx.translate(9, 14);
  ctx.rotate((-10 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(79,134,232,0.75)';
  roundRectPath(ctx, -7, -7, 14, 14, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(13, 12);
  ctx.rotate((6 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(94,163,122,0.88)';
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
  phase: number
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
    // Cover: orbital arcs + fanning folio cards
    ctx.strokeStyle = hexToRgba(t.accent, 0.35);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.36, phase * 1.2, phase * 1.2 + Math.PI * 1.3);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba('#4F86E8', 0.35);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.28, -phase * 1.5, -phase * 1.5 + Math.PI * 1.1);
    ctx.stroke();

    const cards = [
      { c: '#E06C75', r: -0.34, dx: -115, dy: 28 },
      { c: '#9B7BF7', r: -0.17, dx: -58, dy: 10 },
      { c: '#5EA37A', r: 0.17, dx: 58, dy: 10 },
      { c: '#4F86E8', r: 0.34, dx: 115, dy: 28 },
      { c: '#E5A235', r: 0, dx: 0, dy: -16 + Math.sin(phase * 2) * 8 },
    ];
    for (const card of cards) {
      ctx.save();
      ctx.translate(cx + card.dx, cy + card.dy);
      ctx.rotate(card.r);
      ctx.fillStyle = card.c;
      roundRectPath(ctx, -64, -84, 128, 168, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  } else if (slideIndex === 1) {
    // EchoCanvas: sticky nodes + arrow connector + ink line
    const n1 = { x: x + w * 0.11, y: y + h * 0.16, w: 230, h: 140, c: '#E5A235', label: 'Idea Cluster' };
    const n2 = { x: x + w * 0.56, y: y + h * 0.24, w: 240, h: 148, c: '#4F86E8', label: 'Linked Note' };
    const n3 = { x: x + w * 0.28, y: y + h * 0.58, w: 260, h: 110, c: '#5EA37A', label: '☑ Ship v3.0.0' };

    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(n1.x + n1.w, n1.y + n1.h / 2);
    ctx.lineTo(n2.x, n2.y + n2.h / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(n1.x + n1.w / 2, n1.y + n1.h);
    ctx.lineTo(n3.x + n3.w / 2, n3.y);
    ctx.stroke();

    for (const n of [n1, n2, n3]) {
      ctx.fillStyle = t.surface;
      roundRectPath(ctx, n.x, n.y + Math.sin(phase * 2 + n.x) * 4, n.w, n.h, 20);
      ctx.fill();
      ctx.strokeStyle = n.c;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = t.text;
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText(n.label, n.x + 24, n.y + 58 + Math.sin(phase * 2 + n.x) * 4);
      ctx.fillStyle = t.muted;
      ctx.fillRect(n.x + 24, n.y + 82, n.w - 64, 8);
      ctx.fillRect(n.x + 24, n.y + 102, n.w - 110, 8);
    }
  } else if (slideIndex === 2) {
    // Block Studio: slash command & 3-column mini DB board
    const bx = x + 64;
    const by = y + 54;
    const bw = w - 128;
    const cols = ['To Do', 'In Progress', 'Done'];
    const colColors = ['#8E96A4', '#E5A235', '#5EA37A'];
    const cw = (bw - 36) / 3;
    cols.forEach((lbl, idx) => {
      const colX = bx + idx * (cw + 18);
      ctx.fillStyle = t.surface;
      roundRectPath(ctx, colX, by, cw, h - 108, 18);
      ctx.fill();
      ctx.strokeStyle = t.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = colColors[idx];
      ctx.beginPath();
      ctx.arc(colX + 26, by + 32, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = t.text;
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText(lbl, colX + 44, by + 40);

      for (let r = 0; r < 2; r += 1) {
        ctx.fillStyle = hexToRgba(colColors[idx], 0.14);
        roundRectPath(ctx, colX + 18, by + 68 + r * 92, cw - 36, 72, 12);
        ctx.fill();
        ctx.fillStyle = hexToRgba(t.text, 0.55);
        ctx.fillRect(colX + 34, by + 94 + r * 92, cw - 82, 9);
        ctx.fillStyle = hexToRgba(t.text, 0.25);
        ctx.fillRect(colX + 34, by + 114 + r * 92, cw - 118, 7);
      }
    });
  } else if (slideIndex === 3) {
    // Smart Views + Weekly Review ring
    const ringX = x + w * 0.28;
    const ringY = cy;
    ctx.strokeStyle = hexToRgba(t.text, 0.12);
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(ringX, ringY, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#5EA37A';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ringX, ringY, 108, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.72);
    ctx.stroke();
    ctx.fillStyle = t.text;
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('94%', ringX, ringY + 18);
    ctx.textAlign = 'left';

    const rx = x + w * 0.52;
    ['tag = work', 'updated ≤ 7d', 'status = active', '✓ Journal Saved'].forEach((pill, idx) => {
      const py = y + 86 + idx * 78;
      ctx.fillStyle = idx === 3 ? hexToRgba('#5EA37A', 0.22) : t.surface;
      roundRectPath(ctx, rx, py, w * 0.39, 58, 16);
      ctx.fill();
      ctx.strokeStyle = idx === 3 ? '#5EA37A' : t.border;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = idx === 3 ? '#5EA37A' : t.text;
      ctx.font = '600 24px system-ui, sans-serif';
      ctx.fillText(pill, rx + 26, py + 38);
    });
  } else if (slideIndex === 4) {
    // 53-week Annual Habit Mosaic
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
          ? '#60A5FA'
          : wave > 0.35
            ? '#E06C75'
            : wave > -0.15
              ? hexToRgba('#E06C75', 0.55)
              : wave > -0.55
                ? hexToRgba('#E06C75', 0.24)
                : hexToRgba(t.text, 0.08);
        roundRectPath(ctx, sx + c * (cell + gap), sy + r * (cell + gap), cell, cell, 6);
        ctx.fill();
      }
    }
    ctx.fillStyle = t.text;
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Daily · 4×/week · M/W/F  ·  ❄ Freeze Tokens Active', cx, sy + totalH + 64);
    ctx.textAlign = 'left';
  } else if (slideIndex === 5) {
    // Formula Table + Forecast Bars
    const tx = x + 64;
    const ty = y + 66;
    const tw = w - 128;
    const rows = [
      ['Item', 'Cost'],
      ['Cloud Host', '$240.00'],
      ['Design Kit', '$480.00'],
      ['=SUM(B2:B3)', '$720.00'],
    ];
    rows.forEach((row, r) => {
      const ry = ty + r * 58;
      ctx.fillStyle = r === 3 ? hexToRgba(t.accent, 0.2) : t.surface;
      roundRectPath(ctx, tx, ry, tw, 48, 12);
      ctx.fill();
      ctx.fillStyle = r === 3 ? t.accent : t.text;
      ctx.font = `${r === 0 || r === 3 ? '700' : '500'} 23px system-ui, sans-serif`;
      ctx.fillText(row[0], tx + 24, ry + 32);
      ctx.textAlign = 'right';
      ctx.fillText(row[1], tx + tw - 24, ry + 32);
      ctx.textAlign = 'left';
    });

    // 30-day review load bars
    const by = ty + 266;
    const barCount = 18;
    const bw = (tw - (barCount - 1) * 10) / barCount;
    for (let i = 0; i < barCount; i += 1) {
      const bh = 28 + Math.abs(Math.sin(i * 0.65 + phase)) * 78;
      ctx.fillStyle = i < 4 ? '#3CA6A6' : hexToRgba('#3CA6A6', 0.45);
      roundRectPath(ctx, tx + i * (bw + 10), by + 106 - bh, bw, bh, 6);
      ctx.fill();
    }
  } else {
    // Slide 6: Binaural dial + LAN pairing + 9 themes strip
    ctx.strokeStyle = hexToRgba(t.accent, 0.28);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy - 30, 118 + Math.sin(phase * 3) * 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy - 30, 88, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = t.text;
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('25:00', cx, cy - 16);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = t.accent;
    ctx.fillText('ALPHA 10Hz · LAN ROOM READY', cx, cy + 16);
    ctx.textAlign = 'left';

    const swatches = ['#0B0D10', '#16161E', '#1B2028', '#181410', '#101511', '#000000', '#E5A235', '#5EA37A', '#4F86E8'];
    const sw = 44;
    const gap = 14;
    const startX = cx - (swatches.length * (sw + gap) - gap) / 2;
    swatches.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(startX + idx * (sw + gap) + sw / 2, y + h - 72, sw / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  ctx.restore();
}

export function renderCarouselSlideToCanvas(
  canvas: HTMLCanvasElement,
  slideIndex: number,
  format: CarouselFormat,
  theme: CarouselTheme,
  phase = 0
): void {
  const width = 1080;
  const height = format === 'portrait' ? 1350 : 1080;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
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
  const glow = ctx.createRadialGradient(width * 0.78, height * 0.16, 40, width * 0.78, height * 0.16, 620);
  glow.addColorStop(0, hexToRgba(t.accent, theme === 'dark' ? 0.28 : 0.18));
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Top Header
  drawEchoLogo(ctx, 72, 66, 48, t.accent);
  ctx.fillStyle = t.text;
  ctx.font = '800 32px system-ui, sans-serif';
  ctx.fillText('EchoFlow', 136, 98);
  ctx.fillStyle = t.muted;
  ctx.font = '600 22px ui-monospace, monospace';
  ctx.fillText(`v${LATEST_RELEASE_VERSION}`, 296, 97);

  ctx.fillStyle = hexToRgba(t.accent, 0.16);
  roundRectPath(ctx, width - 290, 68, 218, 48, 24);
  ctx.fill();
  ctx.fillStyle = t.accent;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${String(slideIndex + 1).padStart(2, '0')} / ${String(LATEST_RELEASE_SLIDES.length).padStart(2, '0')} · ${meta.tag.split(' ')[0]}`, width - 181, 99);
  ctx.textAlign = 'left';

  // Main Headline + Subtitle
  ctx.fillStyle = t.text;
  ctx.font = format === 'portrait' ? '800 62px system-ui, sans-serif' : '800 50px system-ui, sans-serif';
  const afterTitle = wrapText(ctx, meta.title, 72, format === 'portrait' ? 215 : 196, width - 144, format === 'portrait' ? 72 : 58, 2);

  ctx.fillStyle = t.muted;
  ctx.font = format === 'portrait' ? '500 30px system-ui, sans-serif' : '500 25px system-ui, sans-serif';
  const afterSub = wrapText(ctx, meta.subtitle, 72, afterTitle + 18, width - 144, format === 'portrait' ? 42 : 35, 3);

  // Center Motion-Graphic Stage
  const stageTop = afterSub + 34;
  const stageBottom = height - 156;
  drawSceneGraphic(ctx, slideIndex, 72, stageTop, width - 144, Math.max(300, stageBottom - stageTop), t, phase);

  // Bottom Highlights Footer
  let px = 72;
  ctx.font = '700 22px system-ui, sans-serif';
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
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Powered by Octesy', width - 72, height - 78);
  ctx.textAlign = 'left';
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not export slide PNG'));
    }, 'image/png');
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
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
  theme: CarouselTheme
): Promise<void> {
  const canvas = document.createElement('canvas');
  renderCarouselSlideToCanvas(canvas, slideIndex, format, theme, 0.8);
  const blob = await canvasToBlob(canvas);
  const meta = LATEST_RELEASE_SLIDES[slideIndex] ?? LATEST_RELEASE_SLIDES[0];
  triggerBlobDownload(blob, `${meta.slug}.png`);
}

export async function downloadAllCarouselSlidesZip(
  format: CarouselFormat,
  theme: CarouselTheme
): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder(`echoflow-v${LATEST_RELEASE_VERSION}-carousel`);
  const canvas = document.createElement('canvas');

  for (const slide of LATEST_RELEASE_SLIDES) {
    renderCarouselSlideToCanvas(canvas, slide.index, format, theme, 0.8);
    const blob = await canvasToBlob(canvas);
    folder?.file(`${slide.slug}.png`, blob);
  }

  folder?.file('caption.txt', LATEST_SOCIAL_CAPTION);
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(
    zipBlob,
    `EchoFlow-v${LATEST_RELEASE_VERSION}-Carousel-${LATEST_RELEASE_SLIDES.length}-Slides-${format}.zip`
  );
}

export async function downloadCarouselPdf(
  format: CarouselFormat,
  theme: CarouselTheme
): Promise<void> {
  const width = 1080;
  const height = format === 'portrait' ? 1350 : 1080;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'px',
    format: [width, height],
    hotfixes: ['px_scaling'],
  });
  const canvas = document.createElement('canvas');

  LATEST_RELEASE_SLIDES.forEach((slide, idx) => {
    if (idx > 0) doc.addPage([width, height], 'portrait');
    renderCarouselSlideToCanvas(canvas, slide.index, format, theme, 0.8);
    doc.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, width, height);
  });

  doc.save(`EchoFlow-v${LATEST_RELEASE_VERSION}-Carousel-${LATEST_RELEASE_SLIDES.length}-Pages-${format}.pdf`);
}

/**
 * Exports a short animated WebM reel directly from the browser using MediaRecorder.
 */
export async function recordReleaseReelWebm(
  format: CarouselFormat,
  theme: CarouselTheme,
  onProgress?: (pct: number) => void
): Promise<void> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = format === 'portrait' ? 1350 : 1080;

  const stream = canvas.captureStream(24);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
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
  triggerBlobDownload(blob, `EchoFlow-v${LATEST_RELEASE_VERSION}-Release-Reel-${format}.webm`);
}
