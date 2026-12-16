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
}

export const CAROUSEL_SLIDES_V150: CarouselSlideMeta[] = [
  {
    index: 0,
    slug: '01-echoflow-v1.5.0-cover',
    title: 'EchoFlow v1.5.0 is Here',
    subtitle:
      'Calm offline notes, natural-language reminders, multi-note tabs, custom settings & Windows desktop upgrades.',
    tag: 'Release Highlights',
  },
  {
    index: 1,
    slug: '02-echoflow-v1.5.0-smart-reminders-audio',
    title: 'Natural-Language Reminders & Custom Audio',
    subtitle:
      'Type "Submit report tomorrow 3pm #Work" — auto-parses date, time, repeat & folder with floating desktop popups and custom MP3/WAV tones.',
    tag: 'Smart Reminders',
  },
  {
    index: 2,
    slug: '03-echoflow-v1.5.0-tabs-find-pdf',
    title: 'Multi-Note Tabs, Find & Replace & PDFs',
    subtitle:
      'Work across up to 5 open tabs, search & replace with Ctrl+F / Ctrl+H, and embed PDF files directly inside notes.',
    tag: 'Notebook Editor',
  },
  {
    index: 3,
    slug: '04-echoflow-v1.5.0-floating-toolbar',
    title: 'Floating Selection Bar & Color Highlights',
    subtitle:
      'Select text to highlight in 4 marker tones or style prose in 5 ink colors across both Notebook and Reminder editors.',
    tag: 'Rich Formatting',
  },
  {
    index: 4,
    slug: '05-echoflow-v1.5.0-checklists-heatmap',
    title: 'Live Checklists, Task Pomodoro & 16-Week Heatmap',
    subtitle:
      'Check off to-dos inside Note Preview, link Pomodoro sessions to tasks, and visualize 16 weeks of streaks.',
    tag: 'Focus & Habits',
  },
  {
    index: 5,
    slug: '06-echoflow-v1.5.0-studio-settings',
    title: 'Upgraded Studio Settings & Quiet Hours',
    subtitle:
      'Live theme preview, default font & width, custom Pomodoro timings, Do-Not-Disturb Quiet Hours, and Vault summary.',
    tag: 'Personalization',
  },
  {
    index: 6,
    slug: '07-echoflow-v1.5.0-desktop-cta',
    title: 'Windows Desktop Upgrades · 100% Free Forever',
    subtitle:
      'Start minimized to tray, Ctrl+Shift+Space global Quick Capture, local .md folder mirror, and one-click in-app updates.',
    tag: 'Desktop & Launch',
  },
];

export const V150_SOCIAL_CAPTION = `EchoFlow v1.5.0 is out now — 100% free forever, offline-first, and built for calm focus.

What’s new in v1.5.0:
1. Natural-language reminders ("tomorrow at 3pm #Work") + custom MP3/WAV alert tones
2. Multi-note tabs (up to 5 open notes), Find & Replace (Ctrl+F / Ctrl+H), and inline PDF embeds
3. Floating selection toolbar with 4 marker highlights & 5 ink colors
4. Interactive checklists in Note Preview, task-linked Pomodoro logging & 16-week Calendar heatmap
5. Upgraded Studio Settings with live preview, default typography/width, Quiet Hours & Vault summary
6. Windows Desktop: start at login to tray, Ctrl+Shift+Space Global Quick Capture, local .md mirror & in-app updater

EchoFlow — Powered by Octesy`;

interface PaletteTokens {
  bg: string;
  bgGradientBottom: string;
  surface: string;
  surfaceAlt: string;
  surfaceElevated: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentFg: string;
  blue: string;
  green: string;
  rose: string;
  violet: string;
}

function getTokens(theme: CarouselTheme): PaletteTokens {
  if (theme === 'light') {
    return {
      bg: '#F7F6F2',
      bgGradientBottom: '#EEECE6',
      surface: '#FFFFFF',
      surfaceAlt: '#F1EFE9',
      surfaceElevated: '#FAF9F6',
      border: 'rgba(17, 24, 39, 0.11)',
      text: '#14161A',
      muted: '#5D6472',
      accent: '#D88D1E',
      accentFg: '#FFFFFF',
      blue: '#3A70D6',
      green: '#458B63',
      rose: '#DC4C64',
      violet: '#7B5CD6',
    };
  }
  return {
    bg: '#0B0D10',
    bgGradientBottom: '#11151D',
    surface: '#141820',
    surfaceAlt: '#1B202B',
    surfaceElevated: '#1F2633',
    border: 'rgba(255, 255, 255, 0.11)',
    text: '#F3F4F6',
    muted: '#9CA3AF',
    accent: '#E5A235',
    accentFg: '#171208',
    blue: '#4F86E8',
    green: '#5EA37A',
    rose: '#E86A7D',
    violet: '#9A7CF0',
  };
}

const FONT_SANS = '"Plus Jakarta Sans", "Segoe UI", system-ui, -apple-system, sans-serif';
const FONT_MONO = '"JetBrains Mono", Consolas, monospace';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string
) {
  ctx.save();
  ctx.fillStyle = fill;
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: string,
  lineWidth = 1.5
) {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  roundRectPath(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

function drawEchoFlowLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  const s = size / 512;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Dark rounded square container (matching /public/icon.svg)
  fillRoundRect(ctx, 0, 0, 512, 512, 112, '#0B0D10');
  strokeRoundRect(ctx, 0, 0, 512, 512, 112, 'rgba(255,255,255,0.12)', 6);

  // Blue tilted back card
  ctx.save();
  ctx.translate(222, 292);
  ctx.rotate((-10 * Math.PI) / 180);
  ctx.globalAlpha = 0.84;
  fillRoundRect(ctx, 86 - 222, 156 - 292, 272, 272, 48, '#4F86E8');
  ctx.restore();

  // Green tilted middle card
  ctx.save();
  ctx.translate(300, 254);
  ctx.rotate((7 * Math.PI) / 180);
  ctx.globalAlpha = 0.92;
  fillRoundRect(ctx, 164 - 300, 118 - 254, 272, 272, 48, '#5EA37A');
  ctx.restore();

  // Amber front card
  fillRoundRect(ctx, 128, 102, 272, 272, 48, '#E5A235');

  // Three horizontal note lines
  fillRoundRect(ctx, 176, 176, 176, 24, 12, 'rgba(23,18,8,0.82)');
  fillRoundRect(ctx, 176, 228, 132, 20, 10, 'rgba(23,18,8,0.52)');
  fillRoundRect(ctx, 176, 274, 154, 20, 10, 'rgba(23,18,8,0.38)');

  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawTextBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const lines = wrapLines(ctx, text, maxWidth, maxLines);
  lines.forEach((line, i) => {
    ctx.fillText(line, x, y + i * lineHeight);
  });
  return y + lines.length * lineHeight;
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  bg: string,
  fg: string,
  fontSize = 19,
  padX = 16,
  height = 36,
  border?: string
): number {
  ctx.save();
  ctx.font = `600 ${fontSize}px ${FONT_SANS}`;
  const textW = ctx.measureText(label).width;
  const w = textW + padX * 2;
  fillRoundRect(ctx, x, y, w, height, 10, bg);
  if (border) {
    strokeRoundRect(ctx, x, y, w, height, 10, border, 1.2);
  }
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + padX, y + height / 2 + 1);
  ctx.restore();
  return w;
}

function drawSlideChrome(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: PaletteTokens,
  slideIndex: number,
  footerHint: string
) {
  const pad = 72;

  // Subtle top-right glow accent
  const glow = ctx.createRadialGradient(w * 0.85, h * 0.1, 10, w * 0.85, h * 0.1, w * 0.72);
  glow.addColorStop(0, 'rgba(229, 162, 53, 0.11)');
  glow.addColorStop(0.55, 'rgba(79, 134, 232, 0.05)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Header brand lockup (EchoFlow logo + wordmark + v1.5.0)
  drawEchoFlowLogo(ctx, pad, 56, 54);
  ctx.save();
  ctx.fillStyle = t.text;
  ctx.font = `700 26px ${FONT_SANS}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('EchoFlow', pad + 70, 82);
  ctx.fillStyle = t.muted;
  ctx.font = `500 17px ${FONT_SANS}`;
  ctx.fillText('Powered by Octesy', pad + 70, 105);

  // Version & page counter on top-right
  const pageStr = `${String(slideIndex + 1).padStart(2, '0')} / 07`;
  ctx.font = `700 20px ${FONT_MONO}`;
  const pageW = ctx.measureText(pageStr).width;
  ctx.fillStyle = t.muted;
  ctx.fillText(pageStr, w - pad - pageW, 88);

  const verW = drawPill(
    ctx,
    w - pad - pageW - 108,
    63,
    'v1.5.0',
    'rgba(229, 162, 53, 0.16)',
    t.accent,
    18,
    14,
    34,
    'rgba(229, 162, 53, 0.35)'
  );
  void verW;

  // Top hairline
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, 134);
  ctx.lineTo(w - pad, 134);
  ctx.stroke();

  // Footer
  const footerY = h - 72;
  ctx.beginPath();
  ctx.moveTo(pad, footerY - 32);
  ctx.lineTo(w - pad, footerY - 32);
  ctx.stroke();

  // Slide progress dots on left
  for (let i = 0; i < 7; i++) {
    const active = i === slideIndex;
    const dotX = pad + i * 22;
    fillRoundRect(
      ctx,
      dotX,
      footerY - 4,
      active ? 18 : 8,
      8,
      4,
      active ? t.accent : t.border
    );
  }

  ctx.fillStyle = t.muted;
  ctx.font = `600 18px ${FONT_SANS}`;
  const hintW = ctx.measureText(footerHint).width;
  ctx.fillText(footerHint, w - pad - hintW, footerY + 5);
  ctx.restore();
}

function drawSlideTitle(
  ctx: CanvasRenderingContext2D,
  w: number,
  t: PaletteTokens,
  tag: string,
  title: string,
  subtitle: string,
  isCompact: boolean
): number {
  const pad = 72;
  const maxW = w - pad * 2;
  let y = 178;

  ctx.save();
  ctx.fillStyle = t.accent;
  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillText(tag.toUpperCase(), pad, y);
  y += isCompact ? 46 : 52;

  ctx.fillStyle = t.text;
  ctx.font = `800 ${isCompact ? 42 : 48}px ${FONT_SANS}`;
  y = drawTextBlock(ctx, title, pad, y, maxW, isCompact ? 50 : 56, 2);
  y += 10;

  ctx.fillStyle = t.muted;
  ctx.font = `400 ${isCompact ? 22 : 24}px ${FONT_SANS}`;
  y = drawTextBlock(ctx, subtitle, pad, y, maxW, isCompact ? 32 : 34, 3);
  ctx.restore();

  return y + (isCompact ? 20 : 28);
}

// --- SLIDE 1: COVER ---
function renderSlide1(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: PaletteTokens
) {
  const pad = 72;
  const isCompact = h <= 1100;

  // Brand + Release badge
  drawEchoFlowLogo(ctx, pad, 64, isCompact ? 100 : 120);
  drawPill(
    ctx,
    w - pad - 210,
    72,
    'RELEASE v1.5.0',
    'rgba(229, 162, 53, 0.16)',
    t.accent,
    20,
    20,
    44,
    'rgba(229, 162, 53, 0.42)'
  );

  let y = isCompact ? 220 : 254;
  ctx.save();
  ctx.fillStyle = t.text;
  ctx.font = `800 ${isCompact ? 58 : 66}px ${FONT_SANS}`;
  y = drawTextBlock(ctx, 'EchoFlow v1.5.0', pad, y, w - pad * 2, isCompact ? 66 : 74, 2);

  ctx.fillStyle = t.accent;
  ctx.font = `700 ${isCompact ? 30 : 34}px ${FONT_SANS}`;
  ctx.fillText('Powered by Octesy · What’s New', pad, y + 6);
  y += isCompact ? 46 : 56;

  ctx.fillStyle = t.muted;
  ctx.font = `400 ${isCompact ? 23 : 26}px ${FONT_SANS}`;
  y = drawTextBlock(
    ctx,
    'Smarter natural-language reminders, multi-note tabs, PDF embeds, studio settings, and Windows desktop upgrades.',
    pad,
    y,
    w - pad * 2,
    isCompact ? 33 : 37,
    3
  );
  ctx.restore();

  // App UI showcase window frame ("picture from app")
  const boxY = y + (isCompact ? 24 : 34);
  const boxH = h - boxY - 122;
  const boxW = w - pad * 2;
  fillRoundRect(ctx, pad, boxY, boxW, boxH, 26, t.surface);
  strokeRoundRect(ctx, pad, boxY, boxW, boxH, 26, t.border, 2);

  // Window top bar
  fillRoundRect(ctx, pad + 2, boxY + 2, boxW - 4, 52, 24, t.surfaceAlt);
  fillRoundRect(ctx, pad + 26, boxY + 21, 12, 12, 6, '#F43F5E');
  fillRoundRect(ctx, pad + 48, boxY + 21, 12, 12, 6, '#F59E0B');
  fillRoundRect(ctx, pad + 70, boxY + 21, 12, 12, 6, '#10B981');
  ctx.fillStyle = t.muted;
  ctx.font = `600 17px ${FONT_SANS}`;
  ctx.fillText('EchoFlow Studio v1.5.0', pad + 104, boxY + 33);

  // Inner workspace preview columns
  const innerY = boxY + 72;
  const innerH = boxH - 94;
  const sideW = 210;
  fillRoundRect(ctx, pad + 22, innerY, sideW, innerH, 16, t.surfaceAlt);

  const navItems = ['All Notes', 'Reminders', 'Pinned', 'Drafts', 'Work', 'Research'];
  navItems.forEach((item, idx) => {
    const iy = innerY + 20 + idx * 42;
    if (iy + 34 > innerY + innerH - 12) return;
    if (idx === 1) {
      fillRoundRect(ctx, pad + 32, iy, sideW - 20, 34, 9, 'rgba(229,162,53,0.18)');
    }
    ctx.fillStyle = idx === 1 ? t.accent : t.muted;
    ctx.font = `${idx === 1 ? 700 : 500} 17px ${FONT_SANS}`;
    ctx.fillText(item, pad + 46, iy + 23);
  });

  // Main editor + cards inside app frame
  const mainX = pad + sideW + 40;
  const mainW = boxW - sideW - 62;

  // Mini Multi-Note Tabs bar
  const tabLabels = ['Sprint Plan v1.5', 'Product Notes', 'Focus Log'];
  let tx = mainX;
  tabLabels.forEach((tab, idx) => {
    const tw = idx === 0 ? 185 : 158;
    fillRoundRect(
      ctx,
      tx,
      innerY,
      tw,
      38,
      10,
      idx === 0 ? t.surfaceElevated : t.surfaceAlt
    );
    if (idx === 0) strokeRoundRect(ctx, tx, innerY, tw, 38, 10, t.accent, 1.5);
    ctx.fillStyle = idx === 0 ? t.text : t.muted;
    ctx.font = `600 15px ${FONT_SANS}`;
    ctx.fillText(tab, tx + 14, innerY + 24);
    tx += tw + 10;
  });

  // Featured update highlight cards inside app preview
  const cards = [
    { title: 'Smart Reminders', sub: '"Call client tomorrow 3pm"', color: t.accent },
    { title: 'PDF & Tabs', sub: 'Inline preview + Ctrl+H replace', color: t.blue },
    { title: '16-Week Heatmap', sub: 'Daily streak & focus tracking', color: t.green },
    { title: 'Studio Settings', sub: 'Live preview & Quiet Hours', color: t.violet },
  ];

  const cardTop = innerY + 56;
  const gridGap = 16;
  const colW = (mainW - gridGap) / 2;
  const rowH = Math.min(132, Math.floor((innerH - 72) / 2));

  cards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = mainX + col * (colW + gridGap);
    const cy = cardTop + row * (rowH + gridGap);
    if (cy + rowH > innerY + innerH) return;

    fillRoundRect(ctx, cx, cy, colW, rowH, 16, t.surfaceElevated);
    strokeRoundRect(ctx, cx, cy, colW, rowH, 16, t.border, 1.3);
    fillRoundRect(ctx, cx + 18, cy + 18, 34, 8, 4, c.color);
    ctx.fillStyle = t.text;
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText(c.title, cx + 18, cy + 58);
    ctx.fillStyle = t.muted;
    ctx.font = `400 16px ${FONT_SANS}`;
    drawTextBlock(ctx, c.sub, cx + 18, cy + 86, colW - 36, 22, 2);
  });

  // Footer
  const footerY = h - 68;
  for (let i = 0; i < 7; i++) {
    fillRoundRect(
      ctx,
      pad + i * 22,
      footerY - 4,
      i === 0 ? 18 : 8,
      8,
      4,
      i === 0 ? t.accent : t.border
    );
  }
  ctx.fillStyle = t.muted;
  ctx.font = `600 19px ${FONT_SANS}`;
  const swipeText = 'Swipe for v1.5.0 updates →';
  ctx.fillText(swipeText, w - pad - ctx.measureText(swipeText).width, footerY + 5);
}

// --- SLIDE 2: NATURAL-LANGUAGE REMINDERS & CUSTOM AUDIO ---
function renderSlide2(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: PaletteTokens
) {
  const isCompact = h <= 1100;
  drawSlideChrome(ctx, w, h, t, 1, 'Swipe →');
  const meta = CAROUSEL_SLIDES_V150[1];
  const topY = drawSlideTitle(ctx, w, t, meta.tag, meta.title, meta.subtitle, isCompact);

  const pad = 72;
  const boxW = w - pad * 2;
  const boxH = h - topY - 118;

  fillRoundRect(ctx, pad, topY, boxW, boxH, 24, t.surface);
  strokeRoundRect(ctx, pad, topY, boxW, boxH, 24, t.border, 2);

  // Quick-add natural-language input mockup
  const inX = pad + 32;
  const inY = topY + 32;
  const inW = boxW - 64;
  fillRoundRect(ctx, inX, inY, inW, 64, 14, t.surfaceAlt);
  strokeRoundRect(ctx, inX, inY, inW, 64, 14, t.accent, 2);
  ctx.fillStyle = t.text;
  ctx.font = `500 22px ${FONT_SANS}`;
  ctx.fillText('Submit sprint report tomorrow at 3pm #Work', inX + 22, inY + 40);

  // Parsed output pills row
  let px = inX;
  const py = inY + 80;
  px += drawPill(ctx, px, py, 'Parsed: Tomorrow · 3:00 PM', 'rgba(229,162,53,0.16)', t.accent, 18, 16, 36) + 12;
  px += drawPill(ctx, px, py, 'Folder: Work', 'rgba(79,134,232,0.16)', t.blue, 18, 16, 36) + 12;
  drawPill(ctx, px, py, 'Recurrence: Custom', 'rgba(94,163,122,0.16)', t.green, 18, 16, 36);

  // Floating Desktop Reminder Popup card mockup
  const popY = py + (isCompact ? 56 : 70);
  const popH = isCompact ? 196 : 228;
  fillRoundRect(ctx, inX, popY, inW, popH, 20, t.surfaceElevated);
  strokeRoundRect(ctx, inX, popY, inW, popH, 20, 'rgba(229,162,53,0.45)', 2);
  fillRoundRect(ctx, inX, popY + 18, 8, popH - 36, 4, t.accent);

  drawPill(ctx, inX + 28, popY + 24, 'DUE NOW · 3:00 PM', 'rgba(244,63,94,0.18)', '#F43F5E', 17, 14, 34);
  ctx.fillStyle = t.muted;
  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillText('Work · Floating Windows Popup', inX + 235, popY + 47);

  ctx.fillStyle = t.text;
  ctx.font = `700 27px ${FONT_SANS}`;
  ctx.fillText('Submit sprint report', inX + 28, popY + 96);
  ctx.fillStyle = t.muted;
  ctx.font = `400 19px ${FONT_SANS}`;
  ctx.fillText('Stays visible above all windows even when minimized to tray.', inX + 28, popY + 128);

  const btnY = popY + popH - 60;
  let bx = inX + 28;
  bx += drawPill(ctx, bx, btnY, 'Open Reminder', t.accent, t.accentFg, 18, 20, 42) + 12;
  bx += drawPill(ctx, bx, btnY, 'Done', t.surfaceAlt, t.text, 18, 20, 42, t.border) + 12;
  bx += drawPill(ctx, bx, btnY, '+5m', t.surfaceAlt, t.text, 18, 18, 42, t.border) + 12;
  drawPill(ctx, bx, btnY, '+10m', t.surfaceAlt, t.text, 18, 18, 42, t.border);

  // Custom Alert Tone upload bar (only if space fits)
  const audioY = popY + popH + (isCompact ? 18 : 26);
  const audioH = topY + boxH - audioY - 26;
  if (audioH >= 72) {
    fillRoundRect(ctx, inX, audioY, inW, Math.min(92, audioH), 16, t.surfaceAlt);
    strokeRoundRect(ctx, inX, audioY, inW, Math.min(92, audioH), 16, t.border, 1.4);
    ctx.fillStyle = t.text;
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText('Custom Alert Audio (MP3 / WAV / OGG)', inX + 24, audioY + 38);
    ctx.fillStyle = t.muted;
    ctx.font = `400 17px ${FONT_SANS}`;
    ctx.fillText('Upload your own studio chime or ringtone + instant Test Audio', inX + 24, audioY + 66);
    drawPill(ctx, inX + inW - 156, audioY + 24, 'Play Tone', 'rgba(94,163,122,0.18)', t.green, 17, 20, 40);
  }
}

// --- SLIDE 3: MULTI-NOTE TABS, FIND & REPLACE & PDF EMBEDS ---
function renderSlide3(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: PaletteTokens
) {
  const isCompact = h <= 1100;
  drawSlideChrome(ctx, w, h, t, 2, 'Swipe →');
  const meta = CAROUSEL_SLIDES_V150[2];
  const topY = drawSlideTitle(ctx, w, t, meta.tag, meta.title, meta.subtitle, isCompact);

  const pad = 72;
  const boxW = w - pad * 2;
  const boxH = h - topY - 118;

  fillRoundRect(ctx, pad, topY, boxW, boxH, 24, t.surface);
  strokeRoundRect(ctx, pad, topY, boxW, boxH, 24, t.border, 2);

  // Multi-Note Tabs bar (up to 5 open tabs)
  const tabs = ['Sprint Roadmap ×', 'Q4 Research ×', 'Meeting Notes ×', 'PDF Spec ×'];
  let tx = pad + 26;
  const ty = topY + 26;
  tabs.forEach((label, idx) => {
    ctx.font = `600 17px ${FONT_SANS}`;
    const tw = ctx.measureText(label).width + 34;
    fillRoundRect(
      ctx,
      tx,
      ty,
      tw,
      42,
      11,
      idx === 0 ? t.surfaceElevated : t.surfaceAlt
    );
    if (idx === 0) strokeRoundRect(ctx, tx, ty, tw, 42, 11, t.accent, 1.8);
    ctx.fillStyle = idx === 0 ? t.text : t.muted;
    ctx.fillText(label, tx + 17, ty + 27);
    tx += tw + 10;
  });

  // Find & Replace Bar (Ctrl+F / Ctrl+H)
  const frX = pad + 28;
  const frY = ty + 62;
  const frW = boxW - 56;
  fillRoundRect(ctx, frX, frY, frW, 112, 16, t.surfaceAlt);
  strokeRoundRect(ctx, frX, frY, frW, 112, 16, t.border, 1.4);

  fillRoundRect(ctx, frX + 18, frY + 16, 360, 38, 9, t.surface);
  strokeRoundRect(ctx, frX + 18, frY + 16, 360, 38, 9, t.blue, 1.5);
  ctx.fillStyle = t.text;
  ctx.font = `500 18px ${FONT_SANS}`;
  ctx.fillText('Find: milestone', frX + 32, frY + 41);

  ctx.fillStyle = t.muted;
  ctx.font = `600 17px ${FONT_MONO}`;
  ctx.fillText('2 of 4 matches · Aa Case', frX + 394, frY + 41);

  fillRoundRect(ctx, frX + 18, frY + 62, 360, 36, 9, t.surface);
  strokeRoundRect(ctx, frX + 18, frY + 62, 360, 36, 9, t.border, 1.2);
  ctx.fillStyle = t.text;
  ctx.font = `500 18px ${FONT_SANS}`;
  ctx.fillText('Replace: v1.5 release', frX + 32, frY + 86);

  drawPill(ctx, frX + 394, frY + 62, 'Replace', t.surface, t.text, 17, 18, 36, t.border);
  drawPill(ctx, frX + 516, frY + 62, 'Replace All', t.accent, t.accentFg, 17, 18, 36);

  // Prose + Inline PDF Embed card
  const docY = frY + 132;
  const docH = topY + boxH - docY - 26;
  fillRoundRect(ctx, frX, docY, frW, docH, 18, t.surfaceElevated);
  strokeRoundRect(ctx, frX, docY, frW, docH, 18, t.border, 1.4);

  ctx.fillStyle = t.text;
  ctx.font = `700 24px ${FONT_SANS}`;
  ctx.fillText('Architecture Spec & Launch Assets', frX + 26, docY + 42);
  ctx.fillStyle = t.muted;
  ctx.font = `400 19px ${FONT_SANS}`;
  ctx.fillText(
    'Prepare the ',
    frX + 26,
    docY + 78
  );
  fillRoundRect(ctx, frX + 142, docY + 57, 108, 28, 6, 'rgba(229,162,53,0.28)');
  ctx.fillStyle = t.accent;
  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillText('milestone', frX + 148, docY + 78);
  ctx.fillStyle = t.muted;
  ctx.font = `400 19px ${FONT_SANS}`;
  ctx.fillText('deck and review the embedded PDF below:', frX + 258, docY + 78);

  // PDF Embed preview box inside note
  const pdfY = docY + 102;
  const pdfH = Math.max(100, docH - 126);
  fillRoundRect(ctx, frX + 24, pdfY, frW - 48, pdfH, 14, t.surfaceAlt);
  strokeRoundRect(ctx, frX + 24, pdfY, frW - 48, pdfH, 14, 'rgba(232,106,125,0.38)', 1.6);
  drawPill(ctx, frX + 44, pdfY + 22, 'PDF', 'rgba(232,106,125,0.20)', t.rose, 17, 14, 34);
  ctx.fillStyle = t.text;
  ctx.font = `700 20px ${FONT_SANS}`;
  ctx.fillText('EchoFlow_v1.5_Product_Guide.pdf', frX + 120, pdfY + 45);
  ctx.fillStyle = t.muted;
  ctx.font = `400 17px ${FONT_SANS}`;
  ctx.fillText('Inline preview active · 1.8 MB · Encrypted & offline-ready', frX + 120, pdfY + 74);

  if (pdfH >= 160) {
    fillRoundRect(ctx, frX + 44, pdfY + 96, frW - 88, pdfH - 114, 10, t.surface);
    ctx.fillStyle = t.muted;
    ctx.font = `500 16px ${FONT_SANS}`;
    ctx.fillText('Page 1 of 4 · Rendered directly inside your note without external apps', frX + 66, pdfY + 130);
  }
}

// --- SLIDE 4: FLOATING TOOLBAR & COLOR HIGHLIGHTS ---
function renderSlide4(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: PaletteTokens
) {
  const isCompact = h <= 1100;
  drawSlideChrome(ctx, w, h, t, 3, 'Swipe →');
  const meta = CAROUSEL_SLIDES_V150[3];
  const topY = drawSlideTitle(ctx, w, t, meta.tag, meta.title, meta.subtitle, isCompact);

  const pad = 72;
  const boxW = w - pad * 2;
  const boxH = h - topY - 118;

  fillRoundRect(ctx, pad, topY, boxW, boxH, 24, t.surface);
  strokeRoundRect(ctx, pad, topY, boxW, boxH, 24, t.border, 2);

  // Floating selection toolbar hovering above selected text
  const barW = 736;
  const barX = pad + (boxW - barW) / 2;
  const barY = topY + 42;
  fillRoundRect(ctx, barX, barY, barW, 64, 16, '#1E2430');
  strokeRoundRect(ctx, barX, barY, barW, 64, 16, 'rgba(229,162,53,0.48)', 1.8);

  const formatBtns = ['B', 'I', 'U', 'S'];
  formatBtns.forEach((lbl, idx) => {
    const bx = barX + 18 + idx * 46;
    fillRoundRect(ctx, bx, barY + 13, 38, 38, 9, idx === 0 ? '#E5A235' : 'rgba(255,255,255,0.08)');
    ctx.fillStyle = idx === 0 ? '#171208' : '#F3F4F6';
    ctx.font = `${idx === 1 ? 'italic ' : ''}700 18px ${FONT_SANS}`;
    ctx.fillText(lbl, bx + 13, barY + 38);
  });

  // Divider
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(barX + 212, barY + 16, 1.5, 32);

  // 4 Marker highlight swatches
  ctx.fillStyle = '#9CA3AF';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.fillText('Highlight', barX + 228, barY + 37);
  const hlColors = ['#FDE68A', '#A7F3D0', '#FBCFE8', '#BFDBFE'];
  hlColors.forEach((c, idx) => {
    const sx = barX + 306 + idx * 34;
    fillRoundRect(ctx, sx, barY + 20, 24, 24, 12, c);
    if (idx === 0) strokeRoundRect(ctx, sx - 2, barY + 18, 28, 28, 14, '#FFFFFF', 2);
  });

  // Divider
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(barX + 454, barY + 16, 1.5, 32);

  // 5 Ink swatches
  ctx.fillStyle = '#9CA3AF';
  ctx.font = `600 14px ${FONT_SANS}`;
  ctx.fillText('Ink', barX + 470, barY + 37);
  const inkColors = ['#E5A235', '#4F86E8', '#5EA37A', '#E86A7D', '#A78BFA'];
  inkColors.forEach((c, idx) => {
    const sx = barX + 506 + idx * 34;
    fillRoundRect(ctx, sx, barY + 20, 24, 24, 12, c);
  });

  drawPill(ctx, barX + 678, barY + 14, 'Link', 'rgba(255,255,255,0.1)', '#F3F4F6', 15, 12, 36);

  // Note prose card underneath with rich highlighted phrases
  const proseY = barY + 92;
  const proseH = topY + boxH - proseY - 32;
  const proseX = pad + 36;
  const proseW = boxW - 72;
  fillRoundRect(ctx, proseX, proseY, proseW, proseH, 20, t.surfaceElevated);
  strokeRoundRect(ctx, proseX, proseY, proseW, proseH, 20, t.border, 1.4);

  ctx.fillStyle = t.text;
  ctx.font = `800 28px ${FONT_SANS}`;
  ctx.fillText('Product Launch Review — Key Highlights', proseX + 32, proseY + 52);

  // Line 1 with warm amber highlight
  ctx.fillStyle = t.muted;
  ctx.font = `400 22px ${FONT_SANS}`;
  ctx.fillText('1. Ship', proseX + 32, proseY + 110);
  fillRoundRect(ctx, proseX + 108, proseY + 84, 344, 34, 8, 'rgba(253,230,138,0.28)');
  ctx.fillStyle = t.accent;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('smart natural-language alerts', proseX + 118, proseY + 110);
  ctx.fillStyle = t.muted;
  ctx.font = `400 22px ${FONT_SANS}`;
  ctx.fillText('with zero setup.', proseX + 462, proseY + 110);

  // Line 2 with mint highlight
  ctx.fillText('2. Highlight key lines in', proseX + 32, proseY + 166);
  fillRoundRect(ctx, proseX + 278, proseY + 140, 224, 34, 8, 'rgba(94,163,122,0.25)');
  ctx.fillStyle = t.green;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('4 warm marker tones', proseX + 288, proseY + 166);
  ctx.fillStyle = t.muted;
  ctx.font = `400 22px ${FONT_SANS}`;
  ctx.fillText('instantly.', proseX + 512, proseY + 166);

  // Line 3 with rose ink & blue ink
  if (proseH >= 240) {
    ctx.fillText('3. Works seamlessly in both', proseX + 32, proseY + 222);
    ctx.fillStyle = t.blue;
    ctx.font = `700 22px ${FONT_SANS}`;
    ctx.fillText('Notebook Editor', proseX + 326, proseY + 222);
    ctx.fillStyle = t.muted;
    ctx.font = `400 22px ${FONT_SANS}`;
    ctx.fillText('&', proseX + 506, proseY + 222);
    ctx.fillStyle = t.rose;
    ctx.font = `700 22px ${FONT_SANS}`;
    ctx.fillText('Reminder Studio.', proseX + 528, proseY + 222);
  }
}

// --- SLIDE 5: INTERACTIVE CHECKBOXES, TASK POMODORO & 16-WEEK HEATMAP ---
function renderSlide5(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: PaletteTokens
) {
  const isCompact = h <= 1100;
  drawSlideChrome(ctx, w, h, t, 4, 'Swipe →');
  const meta = CAROUSEL_SLIDES_V150[4];
  const topY = drawSlideTitle(ctx, w, t, meta.tag, meta.title, meta.subtitle, isCompact);

  const pad = 72;
  const boxW = w - pad * 2;
  const boxH = h - topY - 118;

  // Top split: Checklist Card (Left) + Task-Linked Pomodoro (Right)
  const splitH = isCompact ? 238 : 292;
  const gap = 22;
  const leftW = Math.round(boxW * 0.54);
  const rightW = boxW - leftW - gap;

  // Left: Interactive Overview Checkboxes
  fillRoundRect(ctx, pad, topY, leftW, splitH, 22, t.surface);
  strokeRoundRect(ctx, pad, topY, leftW, splitH, 22, t.border, 1.8);
  ctx.fillStyle = t.text;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('Live Preview Checkboxes', pad + 26, topY + 42);
  ctx.fillStyle = t.green;
  ctx.font = `700 16px ${FONT_MONO}`;
  ctx.fillText('3 / 4 DONE', pad + leftW - 130, topY + 41);

  const tasks = [
    { label: 'Write v1.5.0 changelog', done: true },
    { label: 'Test floating desktop popups', done: true },
    { label: 'Verify local .md mirror sync', done: true },
    { label: 'Publish GitHub release build', done: false },
  ];
  tasks.forEach((task, idx) => {
    const ty = topY + 68 + idx * (isCompact ? 40 : 52);
    if (ty + 30 > topY + splitH - 12) return;
    fillRoundRect(
      ctx,
      pad + 26,
      ty,
      24,
      24,
      7,
      task.done ? t.green : t.surfaceAlt
    );
    if (!task.done) strokeRoundRect(ctx, pad + 26, ty, 24, 24, 7, t.border, 1.5);
    if (task.done) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 15px ${FONT_SANS}`;
      ctx.fillText('✓', pad + 32, ty + 18);
    }
    ctx.fillStyle = task.done ? t.muted : t.text;
    ctx.font = `${task.done ? 400 : 600} 18px ${FONT_SANS}`;
    ctx.fillText(task.label, pad + 62, ty + 19);
  });

  // Right: Task-Linked Pomodoro
  const rX = pad + leftW + gap;
  fillRoundRect(ctx, rX, topY, rightW, splitH, 22, t.surface);
  strokeRoundRect(ctx, rX, topY, rightW, splitH, 22, 'rgba(229,162,53,0.4)', 1.8);
  ctx.fillStyle = t.accent;
  ctx.font = `700 16px ${FONT_SANS}`;
  ctx.fillText('TASK-LINKED POMODORO', rX + 24, topY + 40);

  ctx.fillStyle = t.text;
  ctx.font = `800 ${isCompact ? 50 : 60}px ${FONT_MONO}`;
  ctx.fillText('25:00', rX + 24, topY + (isCompact ? 112 : 132));

  ctx.fillStyle = t.muted;
  ctx.font = `500 17px ${FONT_SANS}`;
  drawTextBlock(ctx, 'Linked: Publish GitHub release build', rX + 24, topY + (isCompact ? 148 : 174), rightW - 48, 24, 2);

  drawPill(ctx, rX + 24, topY + splitH - 58, '3 Pomodoros · 75m logged', 'rgba(229,162,53,0.16)', t.accent, 16, 14, 36);

  // Bottom: 16-Week Calendar Activity Heatmap
  const hmY = topY + splitH + 22;
  const hmH = boxH - splitH - 22;
  fillRoundRect(ctx, pad, hmY, boxW, hmH, 22, t.surface);
  strokeRoundRect(ctx, pad, hmY, boxW, hmH, 22, t.border, 1.8);

  ctx.fillStyle = t.text;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('16-Week Writing & Task Activity Heatmap', pad + 28, hmY + 44);
  ctx.fillStyle = t.muted;
  ctx.font = `500 17px ${FONT_SANS}`;
  ctx.fillText('112 days tracked · Calendar View', pad + boxW - 280, hmY + 43);

  const cols = 16;
  const rows = 7;
  const cellGap = 9;
  const gridPadX = 32;
  const gridAvailW = boxW - gridPadX * 2;
  const cellSize = Math.min(
    Math.floor((gridAvailW - (cols - 1) * cellGap) / cols),
    Math.floor((hmH - 96 - (rows - 1) * cellGap) / rows)
  );
  const totalGridW = cols * cellSize + (cols - 1) * cellGap;
  const startGX = pad + (boxW - totalGridW) / 2;
  const startGY = hmY + 72;

  const shades = [
    t.surfaceAlt,
    'rgba(94, 163, 122, 0.28)',
    'rgba(94, 163, 122, 0.52)',
    'rgba(94, 163, 122, 0.78)',
    '#E5A235',
  ];

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const seed = (c * 7 + r * 3 + (c % 3) * 2) % 9;
      const level = seed === 0 ? 0 : seed <= 2 ? 1 : seed <= 5 ? 2 : seed <= 7 ? 3 : 4;
      const cx = startGX + c * (cellSize + cellGap);
      const cy = startGY + r * (cellSize + cellGap);
      fillRoundRect(ctx, cx, cy, cellSize, cellSize, 6, shades[level]);
    }
  }
}

// --- SLIDE 6: UPGRADED STUDIO SETTINGS & QUIET HOURS ---
function renderSlide6(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: PaletteTokens
) {
  const isCompact = h <= 1100;
  drawSlideChrome(ctx, w, h, t, 5, 'Swipe →');
  const meta = CAROUSEL_SLIDES_V150[5];
  const topY = drawSlideTitle(ctx, w, t, meta.tag, meta.title, meta.subtitle, isCompact);

  const pad = 72;
  const boxW = w - pad * 2;
  const boxH = h - topY - 118;

  fillRoundRect(ctx, pad, topY, boxW, boxH, 24, t.surface);
  strokeRoundRect(ctx, pad, topY, boxW, boxH, 24, t.border, 2);

  // Live Workspace Preview Card at top of Settings
  const prevX = pad + 30;
  const prevY = topY + 28;
  const prevW = boxW - 60;
  const prevH = isCompact ? 148 : 176;
  fillRoundRect(ctx, prevX, prevY, prevW, prevH, 18, t.surfaceAlt);
  strokeRoundRect(ctx, prevX, prevY, prevW, prevH, 18, 'rgba(229,162,53,0.42)', 1.6);

  ctx.fillStyle = t.accent;
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillText('LIVE STUDIO PREVIEW', prevX + 24, prevY + 34);
  ctx.fillStyle = t.text;
  ctx.font = `700 22px ${FONT_SANS}`;
  ctx.fillText('Preview theme, accent & typography before closing', prevX + 24, prevY + 70);

  // Swatch chips inside live preview
  const accents = ['#E5A235', '#4F86E8', '#5EA37A', '#E86A7D', '#9A7CF0'];
  accents.forEach((c, idx) => {
    fillRoundRect(ctx, prevX + 24 + idx * 42, prevY + 94, 28, 28, 14, c);
    if (idx === 0) strokeRoundRect(ctx, prevX + 21, prevY + 91, 34, 34, 17, t.text, 2);
  });
  drawPill(ctx, prevX + prevW - 220, prevY + 90, 'Balanced · 16px · Sans', t.surface, t.text, 16, 14, 34, t.border);

  // 2x2 Settings modules below Live Preview
  const gridY = prevY + prevH + 22;
  const gridH = topY + boxH - gridY - 28;
  const gGap = 18;
  const colW = (prevW - gGap) / 2;
  const rowH = (gridH - gGap) / 2;

  const settingsCards = [
    {
      badge: 'TYPOGRAPHY & WIDTH',
      title: 'Default Font & Canvas',
      detail: 'Font family, 13–22px size, Focused / Balanced / Wide, Spellcheck & Reduced Motion',
      color: t.blue,
    },
    {
      badge: 'DO NOT DISTURB',
      title: 'Quiet Hours (22:00 → 07:00)',
      detail: 'Mute reminder audio chimes overnight while keeping visual reminders safe',
      color: t.violet,
    },
    {
      badge: 'FOCUS CADENCE',
      title: 'Custom Pomodoro Timers',
      detail: 'Choose 15–60m focus blocks & 3–15m breaks synced to the Timer Drawer',
      color: t.accent,
    },
    {
      badge: 'VAULT HEALTH',
      title: 'Vault Summary & Resets',
      detail: 'Word count, encrypted count, size estimate & one-click preference reset',
      color: t.green,
    },
  ];

  settingsCards.forEach((card, idx) => {
    const c = idx % 2;
    const r = Math.floor(idx / 2);
    const cx = prevX + c * (colW + gGap);
    const cy = gridY + r * (rowH + gGap);
    fillRoundRect(ctx, cx, cy, colW, rowH, 18, t.surfaceElevated);
    strokeRoundRect(ctx, cx, cy, colW, rowH, 18, t.border, 1.4);

    ctx.fillStyle = card.color;
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillText(card.badge, cx + 22, cy + 32);

    ctx.fillStyle = t.text;
    ctx.font = `700 20px ${FONT_SANS}`;
    ctx.fillText(card.title, cx + 22, cy + 62);

    ctx.fillStyle = t.muted;
    ctx.font = `400 16px ${FONT_SANS}`;
    drawTextBlock(ctx, card.detail, cx + 22, cy + 92, colW - 44, 22, 3);
  });
}

// --- SLIDE 7: WINDOWS DESKTOP UPGRADES & CTA ---
function renderSlide7(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: PaletteTokens
) {
  const isCompact = h <= 1100;
  drawSlideChrome(ctx, w, h, t, 6, 'EchoFlow v1.5.0 · Free Forever');
  const meta = CAROUSEL_SLIDES_V150[6];
  const topY = drawSlideTitle(ctx, w, t, meta.tag, meta.title, meta.subtitle, isCompact);

  const pad = 72;
  const boxW = w - pad * 2;
  const footerReserve = 114;
  const ctaH = isCompact ? 156 : 186;
  const gridH = h - topY - footerReserve - ctaH - 24;
  const gap = 18;
  const colW = (boxW - gap) / 2;
  const rowH = (gridH - gap) / 2;

  const desktopFeatures = [
    {
      pill: 'WINDOWS STARTUP',
      title: 'Auto-Launch to Tray',
      desc: 'Starts silently in the System Tray at login so reminders never miss a beat.',
      color: t.accent,
    },
    {
      pill: 'GLOBAL HOTKEY',
      title: 'Ctrl + Shift + Space',
      desc: 'Summon Quick Capture from anywhere in Windows to jot an instant note.',
      color: t.blue,
    },
    {
      pill: 'LOCAL BACKUP SYNC',
      title: 'Markdown .md Mirror',
      desc: 'Continuously mirror unencrypted notes as plain .md files to any folder.',
      color: t.green,
    },
    {
      pill: 'SEAMLESS UPDATES',
      title: 'In-App GitHub Updater',
      desc: 'Check for new releases and install EchoFlow updates straight from Settings.',
      color: t.rose,
    },
  ];

  desktopFeatures.forEach((feat, idx) => {
    const c = idx % 2;
    const r = Math.floor(idx / 2);
    const cx = pad + c * (colW + gap);
    const cy = topY + r * (rowH + gap);

    fillRoundRect(ctx, cx, cy, colW, rowH, 20, t.surface);
    strokeRoundRect(ctx, cx, cy, colW, rowH, 20, t.border, 1.6);
    drawPill(ctx, cx + 22, cy + 20, feat.pill, 'rgba(255,255,255,0.06)', feat.color, 14, 12, 28, t.border);

    ctx.fillStyle = t.text;
    ctx.font = `700 22px ${FONT_SANS}`;
    ctx.fillText(feat.title, cx + 22, cy + (isCompact ? 76 : 84));

    ctx.fillStyle = t.muted;
    ctx.font = `400 17px ${FONT_SANS}`;
    drawTextBlock(ctx, feat.desc, cx + 22, cy + (isCompact ? 104 : 114), colW - 44, 24, 3);
  });

  // Closing CTA Banner with Logo
  const ctaY = topY + gridH + 24;
  fillRoundRect(ctx, pad, ctaY, boxW, ctaH, 24, t.surfaceElevated);
  strokeRoundRect(ctx, pad, ctaY, boxW, ctaH, 24, 'rgba(229,162,53,0.45)', 2);

  const logoSize = isCompact ? 84 : 96;
  drawEchoFlowLogo(ctx, pad + 30, ctaY + (ctaH - logoSize) / 2, logoSize);

  const textX = pad + 30 + logoSize + 26;
  ctx.fillStyle = t.text;
  ctx.font = `800 ${isCompact ? 28 : 32}px ${FONT_SANS}`;
  ctx.fillText('Download EchoFlow v1.5.0', textX, ctaY + (isCompact ? 58 : 68));

  ctx.fillStyle = t.muted;
  ctx.font = `500 ${isCompact ? 18 : 20}px ${FONT_SANS}`;
  ctx.fillText('Windows Installer (.exe) · Portable · Installable PWA', textX, ctaY + (isCompact ? 92 : 104));

  ctx.fillStyle = t.accent;
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText('Powered by Octesy · 100% Free Forever', textX, ctaY + (isCompact ? 124 : 138));
}

export function renderCarouselSlideToCanvas(
  canvas: HTMLCanvasElement,
  slideIndex: number,
  format: CarouselFormat = 'portrait',
  theme: CarouselTheme = 'dark'
): void {
  const width = 1080;
  const height = format === 'portrait' ? 1350 : 1080;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const t = getTokens(theme);
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, t.bg);
  bgGrad.addColorStop(1, t.bgGradientBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  switch (slideIndex) {
    case 0:
      renderSlide1(ctx, width, height, t);
      break;
    case 1:
      renderSlide2(ctx, width, height, t);
      break;
    case 2:
      renderSlide3(ctx, width, height, t);
      break;
    case 3:
      renderSlide4(ctx, width, height, t);
      break;
    case 4:
      renderSlide5(ctx, width, height, t);
      break;
    case 5:
      renderSlide6(ctx, width, height, t);
      break;
    case 6:
    default:
      renderSlide7(ctx, width, height, t);
      break;
  }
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
  renderCarouselSlideToCanvas(canvas, slideIndex, format, theme);
  const blob = await canvasToBlob(canvas);
  const meta = CAROUSEL_SLIDES_V150[slideIndex] ?? CAROUSEL_SLIDES_V150[0];
  triggerBlobDownload(blob, `${meta.slug}.png`);
}

export async function downloadAllCarouselSlidesZip(
  format: CarouselFormat,
  theme: CarouselTheme
): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder('echoflow-v1.5.0-carousel');
  const canvas = document.createElement('canvas');

  for (const slide of CAROUSEL_SLIDES_V150) {
    renderCarouselSlideToCanvas(canvas, slide.index, format, theme);
    const blob = await canvasToBlob(canvas);
    folder?.file(`${slide.slug}.png`, blob);
  }

  folder?.file('caption.txt', V150_SOCIAL_CAPTION);
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `EchoFlow-v1.5.0-Carousel-7-Slides-${format}.zip`);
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

  CAROUSEL_SLIDES_V150.forEach((slide, idx) => {
    if (idx > 0) doc.addPage([width, height], 'portrait');
    renderCarouselSlideToCanvas(canvas, slide.index, format, theme);
    const dataUrl = canvas.toDataURL('image/png');
    doc.addImage(dataUrl, 'PNG', 0, 0, width, height);
  });

  doc.save(`EchoFlow-v1.5.0-Carousel-7-Pages-${format}.pdf`);
}
