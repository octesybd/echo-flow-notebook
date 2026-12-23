import { LATEST_RELEASE_VERSION } from './carouselRenderer';

export type PromoVideoAspect = 'landscape' | 'vertical';
export type PromoSubtitleMode = 'en' | 'both' | 'none';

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
}

interface RawPromoScene {
  id: string;
  title: string;
  badge: string;
  accentHex: string;
  durationSec: number;
  headline: string;
  bullets: string[];
  subtitleEn: string;
  voiceoverBn: string;
}

const RAW_SCENES: RawPromoScene[] = [
  {
    id: 'hook',
    title: 'The Problem',
    badge: 'TIRED OF CLUTTER?',
    accentHex: '#E06C75',
    durationSec: 9,
    headline: 'Stop Paying Monthly for Scattered Apps',
    bullets: ['$10/mo Subscriptions', 'Slow Without Wi-Fi', 'Too Many Tabs'],
    subtitleEn:
      'Tired of juggling paid note apps, slow cloud tabs, and apps that break offline?',
    voiceoverBn:
      'প্রতি মাসে সাবস্ক্রিপশন ফি, ইন্টারনেট ছাড়া অ্যাপ কাজ না করা, আর ১০টা আলাদা ট্যাব—কাজ করতে গিয়ে কি আপনিও বিরক্ত?',
  },
  {
    id: 'reveal',
    title: 'Meet EchoFlow',
    badge: `ECHOFLOW v${LATEST_RELEASE_VERSION}`,
    accentHex: '#E5A235',
    durationSec: 11,
    headline: 'Your Complete Offline-First Personal OS',
    bullets: ['Windows · Android · Web', '100% Offline-First', 'Zero Monthly Fees'],
    subtitleEn:
      'Meet EchoFlow v3.0 — one calm, encrypted workspace for Windows, Android, and Web.',
    voiceoverBn:
      'পরিচিত হোন EchoFlow v3.0-এর সাথে—Windows, Android আর Web-এর জন্য একটিই শান্ত, অফলাইন ও এনক্রিপ্টেড পার্সোনাল ওয়ার্কস্পেস।',
  },
  {
    id: 'echocanvas',
    title: 'EchoCanvas',
    badge: 'SPATIAL THINKING',
    accentHex: '#4F86E8',
    durationSec: 12,
    headline: 'Infinite Dot-Grid Spatial Whiteboard',
    bullets: ['Pan & Zoom', 'Arrow Connectors', 'PNG Export'],
    subtitleEn:
      'Map ideas freely on EchoCanvas with sticky notes, live note cards, arrows, and ink.',
    voiceoverBn:
      'EchoCanvas-এর ইনফিনিট হোয়াইটবোর্ডে স্টিকি নোট, লাইভ নোট কার্ড, অ্যারো কানেক্টর আর ফ্রিহ্যান্ড ইংক দিয়ে আপনার সব আইডিয়া সাজান।',
  },
  {
    id: 'block-studio',
    title: 'Block Studio & Formulas',
    badge: 'MODULAR WORKSPACE',
    accentHex: '#9B7BF7',
    durationSec: 12,
    headline: 'Slash Commands, Databases & Live Formulas',
    bullets: ['Table · Board · Gallery', '=SUM() / =AVG()', 'Nested Subpages'],
    subtitleEn:
      'Build Notion-style pages, inline databases, and live =SUM() budget tables offline.',
    voiceoverBn:
      'স্ল্যাশ কমান্ড দিয়ে পেজ বানান, টেবিল-বোর্ড-গ্যালারি ভিউতে কাজ করুন, আর লাইভ ফর্মুলা দিয়ে বাজেট বা হিসাব করুন অফলাইনেই।',
  },
  {
    id: 'smart-review',
    title: 'Smart Views & Review',
    badge: 'CLARITY & INSIGHT',
    accentHex: '#5EA37A',
    durationSec: 11,
    headline: 'Smart Query Views & Weekly Review Studio',
    bullets: ['AND/OR Smart Rules', 'Weekly Digest', '1-Tap Journal'],
    subtitleEn:
      'Filter everything automatically and reflect calmly with your Weekly & Monthly Review.',
    voiceoverBn:
      'Smart Views আপনার জরুরি কাজ আলাদা করে রাখে, আর Weekly Review এক ক্লিকেই পুরো সপ্তাহের কাজের হিসাব জার্নাল নোটে সেভ করে।',
  },
  {
    id: 'habits',
    title: 'Habits & Mosaic',
    badge: 'CONSISTENCY',
    accentHex: '#E06C75',
    durationSec: 12,
    headline: 'Flexible Habits & 53-Week Annual Mosaic',
    bullets: ['X×/Week Goals', 'Streak Freeze Tokens', 'Annual Mosaic'],
    subtitleEn:
      'Track daily or weekly habits, protect streaks with rest tokens, and see your full year.',
    voiceoverBn:
      'ডেইলি বা সপ্তাহে কয়েকদিনের হ্যাবিট সেট করুন, রেস্ট-ডে ফ্রিজ টোকেন দিয়ে স্ট্রিক বাঁচান, আর দেখুন পুরো বছরের ৫৩-সপ্তাহের মোজাইক।',
  },
  {
    id: 'recall',
    title: 'Cloze & Occlusion',
    badge: 'ACTIVE RECALL',
    accentHex: '#3CA6A6',
    durationSec: 12,
    headline: 'SM-2 Flashcards, Cloze & Image Occlusion',
    bullets: ['{{c1::Cloze}} Cards', 'Diagram Occlusion', '30d Forecast'],
    subtitleEn:
      'Master exams faster with SM-2 spaced repetition, cloze cards, and image occlusion.',
    voiceoverBn:
      'পরীক্ষার প্রস্তুতি হবে আরও স্মার্ট—SM-2 স্পেসড রিপিটিশন, ক্লোজ ডিলিশন আর ডায়াগ্রাম ইমেজ অক্লুশন দিয়ে পড়া মনে রাখুন দীর্ঘদিন।',
  },
  {
    id: 'focus',
    title: 'Binaural Focus',
    badge: 'DEEP WORK AUDIO',
    accentHex: '#6366F1',
    durationSec: 11,
    headline: 'Binaural Beats & 6-Channel Soundstage',
    bullets: ['Alpha · Theta · Beta', '6 Ambient Channels', 'Focus Time Ledger'],
    subtitleEn:
      'Drop into deep focus with binaural beats, ambient sound mixing, and a focus ledger.',
    voiceoverBn:
      'বাইনোরাল বিটস ও ৬-চ্যানেল অ্যাম্বিয়েন্ট সাউন্ড মিক্সার দিয়ে গভীর মনোযোগে কাজ করুন, আর ফোকাস লেজারে দেখুন কোথায় কত সময় গেল।',
  },
  {
    id: 'security',
    title: 'Security & LAN Sync',
    badge: 'PRIVATE & FAST',
    accentHex: '#5EA37A',
    durationSec: 11,
    headline: 'AES-GCM-256, Duress PIN & LAN Peer Sync',
    bullets: ['No Cloud Required', 'Wi-Fi / Hotspot Sync', 'In-Place Auto-Update'],
    subtitleEn:
      'Your data stays encrypted on your device — sync over local Wi-Fi and update in place.',
    voiceoverBn:
      'আপনার ডেটা থাকবে সম্পূর্ণ আপনার ডিভাইসে এনক্রিপ্টেড। ক্লাউড ছাড়াই লোকাল ওয়াই-ফাই দিয়ে সিঙ্ক করুন, আর আপডেট করুন ডেটা না হারিয়েই।',
  },
  {
    id: 'cta',
    title: 'Get EchoFlow',
    badge: 'LAUNCH OFFER',
    accentHex: '#E5A235',
    durationSec: 11,
    headline: 'Own Your Calm Workspace Today',
    bullets: ['One-Time Payment', 'bKash · Nagad · Card', 'Powered by Octesy'],
    subtitleEn:
      'Try EchoFlow free or grab your desktop edition today — bKash, Nagad & global cards.',
    voiceoverBn:
      'আজই EchoFlow ব্যবহার শুরু করুন—বিকাশ, নগদ অথবা গ্লোবাল কার্ডে সহজেই নিয়ে নিন। মাসিক ঝামেলা ছাড়াই শান্ত ও নিরাপদ প্রোডাক্টিভিটি—Powered by Octesy।',
  },
];

let cursorSec = 0;
export const PROMO_SCENES: PromoScene[] = RAW_SCENES.map((s, index) => {
  const startSec = cursorSec;
  cursorSec += s.durationSec;
  return {
    ...s,
    index,
    startSec,
    endSec: cursorSec,
  };
});

export const PROMO_TOTAL_DURATION_SEC = cursorSec; // 112s (01:52)

export function formatTimecode(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatSrtTimestamp(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(totalMs / 3600000);
  const m = Math.floor((totalMs % 3600000) / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function buildPromoSrt(lang: 'en' | 'bn'): string {
  return PROMO_SCENES.map((scene, idx) => {
    const start = formatSrtTimestamp(scene.startSec);
    const end = formatSrtTimestamp(scene.endSec - 0.15);
    const text = lang === 'en' ? scene.subtitleEn : scene.voiceoverBn;
    return `${idx + 1}\n${start} --> ${end}\n${text}\n`;
  }).join('\n');
}

export const FULL_SALES_SCRIPT_TEXT = [
  `ECHOFLOW v${LATEST_RELEASE_VERSION} — 1:52 SALES VIDEO SCRIPT (BANGLA VOICEOVER + ENGLISH SUBTITLES)`,
  '='.repeat(78),
  '',
  ...PROMO_SCENES.flatMap((s) => [
    `[${formatTimecode(s.startSec)} – ${formatTimecode(s.endSec)}] ${s.title.toUpperCase()} (${s.badge})`,
    `BN VO: ${s.voiceoverBn}`,
    `EN SUB: ${s.subtitleEn}`,
    '',
  ]),
  'CTA / DESCRIPTION NOTE:',
  'Comment "ECHO" or visit our link in bio to grab EchoFlow (bKash / Nagad / Global Card).',
].join('\n');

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
  r: number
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

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawEchoLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.translate(-12, -12);

  // Back blue card
  ctx.save();
  ctx.translate(9, 14);
  ctx.rotate((-10 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(79, 134, 232, 0.78)';
  roundRect(ctx, -7, -7, 14, 14, 3);
  ctx.fill();
  ctx.restore();

  // Middle green card
  ctx.save();
  ctx.translate(13, 12);
  ctx.rotate((6 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(94, 163, 122, 0.9)';
  roundRect(ctx, -7, -7, 14, 14, 3);
  ctx.fill();
  ctx.restore();

  // Front amber card
  ctx.fillStyle = '#E5A235';
  roundRect(ctx, 5, 4, 14, 14, 3);
  ctx.fill();

  // Subtle lines inside front card
  ctx.fillStyle = 'rgba(15, 17, 21, 0.45)';
  roundRect(ctx, 8, 8.2, 8, 1.5, 0.75);
  ctx.fill();
  roundRect(ctx, 8, 11.4, 5.5, 1.5, 0.75);
  ctx.fill();

  ctx.restore();
}

export function getSceneAtTime(elapsedSec: number): { scene: PromoScene; localSec: number; localT: number } {
  const clamped = Math.max(0, Math.min(PROMO_TOTAL_DURATION_SEC - 0.001, elapsedSec));
  const scene =
    PROMO_SCENES.find((s) => clamped >= s.startSec && clamped < s.endSec) ??
    PROMO_SCENES[PROMO_SCENES.length - 1];
  const localSec = clamped - scene.startSec;
  return { scene, localSec, localT: localSec / scene.durationSec };
}

/* ------------------------------------------------------------------ */
/* 10 Bespoke Animated Vector Stage Scenes                            */
/* ------------------------------------------------------------------ */

function drawStageBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
  globalSec: number
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#07090D');
  grad.addColorStop(0.55, '#0C1018');
  grad.addColorStop(1, '#090C12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Moving ambient aurora orbs
  const ox1 = w * (0.28 + Math.sin(globalSec * 0.45) * 0.12);
  const oy1 = h * (0.22 + Math.cos(globalSec * 0.35) * 0.08);
  const r1 = Math.max(w, h) * 0.42;
  const g1 = ctx.createRadialGradient(ox1, oy1, 0, ox1, oy1, r1);
  g1.addColorStop(0, `${accent}36`);
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const ox2 = w * (0.78 + Math.cos(globalSec * 0.38) * 0.1);
  const oy2 = h * (0.68 + Math.sin(globalSec * 0.42) * 0.08);
  const r2 = Math.max(w, h) * 0.35;
  const g2 = ctx.createRadialGradient(ox2, oy2, 0, ox2, oy2, r2);
  g2.addColorStop(0, '#4F86E824');
  g2.addColorStop(1, 'transparent');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Subtle moving dot grid
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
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
  boxH: number
) {
  ctx.save();

  // Glass visual frame
  roundRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 24);
  ctx.fillStyle = 'rgba(15, 19, 28, 0.74)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 24);
  ctx.clip();

  const unit = Math.min(boxW, boxH) / 100;

  if (scene.id === 'hook') {
    const chaos = [
      { label: '$10 / month', x: -34, y: -22, rot: -12, col: '#E06C75' },
      { label: 'No Wi-Fi!', x: 30, y: -18, rot: 9, col: '#F59E0B' },
      { label: '14 Open Tabs', x: -28, y: 20, rot: 7, col: '#9B7BF7' },
      { label: 'Cloud Lag…', x: 26, y: 18, rot: -10, col: '#4F86E8' },
    ];
    const collapse = easeOutCubic((localT - 0.52) / 0.32);

    chaos.forEach((c, i) => {
      const pop = easeOutBack((localSec - i * 0.28) / 0.55);
      const px = cx + c.x * unit * (1 - collapse * 0.92);
      const py = cy + c.y * unit * (1 - collapse * 0.92) + Math.sin(localSec * 3 + i) * 5 * (1 - collapse);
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
      ctx.fillStyle = '#F5F7FA';
      ctx.font = `700 ${Math.max(12, 3.8 * unit)}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.label, 0, 0);
      ctx.restore();
    });

    // Calm EchoFlow logo emerges in second half
    const calm = easeOutBack((localT - 0.56) / 0.3);
    if (calm > 0.01) {
      drawEchoLogo(ctx, cx, cy, 34 * unit * calm, clamp01(calm));
    }
  } else if (scene.id === 'reveal') {
    // Rotating orbital rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(localSec * 0.65);
    ctx.strokeStyle = '#E5A235';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([45 * unit, 140 * unit]);
    ctx.beginPath();
    ctx.arc(0, 0, 38 * unit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-localSec * 0.45);
    ctx.strokeStyle = '#4F86E8';
    ctx.lineWidth = 2;
    ctx.setLineDash([28 * unit, 90 * unit]);
    ctx.beginPath();
    ctx.arc(0, 0, 31 * unit, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Fanning folio cards
    const colors = ['#E06C75', '#9B7BF7', '#5EA37A', '#4F86E8', '#E5A235'];
    colors.forEach((col, i) => {
      const fan = easeOutBack((localSec - i * 0.14) / 0.65);
      const offset = (i - 2) * 14 * unit * fan;
      const rot = (i - 2) * 8 * fan;
      const yLift = i === 4 ? -6 * unit + Math.sin(localSec * 2.5) * 3 : Math.abs(i - 2) * 4 * unit;
      ctx.save();
      ctx.translate(cx + offset, cy + yLift);
      ctx.rotate((rot * Math.PI) / 180);
      roundRect(ctx, -11 * unit, -16 * unit, 22 * unit, 32 * unit, 3 * unit);
      ctx.fillStyle = '#161B26';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = col;
      roundRect(ctx, -11 * unit, -16 * unit, 22 * unit, 4.5 * unit, 2 * unit);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      roundRect(ctx, -7 * unit, -6 * unit, 14 * unit, 2 * unit, 1 * unit);
      ctx.fill();
      roundRect(ctx, -7 * unit, -1 * unit, 10 * unit, 2 * unit, 1 * unit);
      ctx.fill();
      roundRect(ctx, -7 * unit, 4 * unit, 12 * unit, 2 * unit, 1 * unit);
      ctx.fill();
      ctx.restore();
    });
  } else if (scene.id === 'echocanvas') {
    const panX = Math.sin(localSec * 0.6) * 12;
    const p1 = easeOutBack(localSec / 0.65);
    const p2 = easeOutBack((localSec - 0.5) / 0.65);
    const p3 = easeOutBack((localSec - 1.0) / 0.65);
    const drawArrow = easeOutCubic((localSec - 1.2) / 0.9);
    const drawInk = easeOutCubic((localSec - 2.0) / 1.4);

    const drawNode = (
      x: number,
      y: number,
      title: string,
      sub: string,
      col: string,
      scale: number
    ) => {
      if (scale <= 0.02) return;
      ctx.save();
      ctx.translate(x + panX, y);
      ctx.scale(scale, scale);
      roundRect(ctx, -19 * unit, -11 * unit, 38 * unit, 22 * unit, 3 * unit);
      ctx.fillStyle = '#141925';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = col;
      roundRect(ctx, -19 * unit, -11 * unit, 38 * unit, 2.8 * unit, 1.4 * unit);
      ctx.fill();
      ctx.fillStyle = '#F5F7FA';
      ctx.font = `700 ${3.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(title, -15 * unit, -2 * unit);
      ctx.fillStyle = 'rgba(245,247,250,0.6)';
      ctx.font = `500 ${2.9 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.fillText(sub, -15 * unit, 4.5 * unit);
      ctx.restore();
    };

    drawNode(cx - 25 * unit, cy - 18 * unit, 'Core Vision', 'Ideas linked visually', '#E5A235', p1);
    drawNode(cx + 25 * unit, cy - 14 * unit, 'Live Note Card', 'Opens inside Editor', '#4F86E8', p2);
    drawNode(cx - 12 * unit, cy + 22 * unit, 'Export PNG Board', 'Ready to share', '#5EA37A', p3);

    // Curved arrow connector
    if (drawArrow > 0.02) {
      ctx.save();
      ctx.strokeStyle = '#E5A235';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const steps = 40;
      for (let i = 0; i <= Math.floor(steps * drawArrow); i++) {
        const t = i / steps;
        const ax = cx - 5 * unit + panX + t * 14 * unit;
        const ay = cy - 16 * unit - Math.sin(t * Math.PI) * 8 * unit;
        if (i === 0) ctx.moveTo(ax, ay);
        else ctx.lineTo(ax, ay);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Freehand blue ink wave
    if (drawInk > 0.02) {
      ctx.save();
      ctx.strokeStyle = '#4F86E8';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const steps = 50;
      for (let i = 0; i <= Math.floor(steps * drawInk); i++) {
        const t = i / steps;
        const ix = cx + 10 * unit + panX + t * 28 * unit;
        const iy = cy + 22 * unit + Math.sin(t * Math.PI * 3 + localSec * 1.4) * 5 * unit;
        if (i === 0) ctx.moveTo(ix, iy);
        else ctx.lineTo(ix, iy);
      }
      ctx.stroke();
      ctx.restore();
    }
  } else if (scene.id === 'block-studio') {
    const viewIdx = Math.floor(localSec / 3.2) % 3;
    const views = ['Table', 'Board', 'Gallery'];

    // Slash command bar at top
    const barW = 66 * unit;
    roundRect(ctx, cx - barW / 2, cy - 32 * unit, barW, 11 * unit, 2.5 * unit);
    ctx.fillStyle = '#151924';
    ctx.fill();
    ctx.strokeStyle = 'rgba(155, 123, 247, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const typed = '/database'.slice(0, Math.min(9, Math.floor(localSec * 5)));
    ctx.fillStyle = '#C4B5FD';
    ctx.font = `600 ${4 * unit}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(typed + (Math.floor(localSec * 2) % 2 === 0 ? '|' : ''), cx - barW / 2 + 4 * unit, cy - 26.5 * unit);

    // View tabs
    views.forEach((v, i) => {
      const tx = cx - 26 * unit + i * 26 * unit;
      const active = i === viewIdx;
      roundRect(ctx, tx - 11 * unit, cy - 16 * unit, 22 * unit, 7.5 * unit, 2 * unit);
      ctx.fillStyle = active ? '#9B7BF7' : 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.fillStyle = active ? '#0B0E14' : 'rgba(255,255,255,0.68)';
      ctx.font = `700 ${3.2 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(v, tx, cy - 12.2 * unit);
    });

    // Morphing database rows/cards + live SUM formula
    const rows = [
      ['Q1 Design', '$420'],
      ['Hosting', '$180'],
      ['Marketing', '$880'],
    ];
    if (viewIdx === 0) {
      rows.forEach(([label, val], i) => {
        const ry = cy - 4 * unit + i * 9.5 * unit;
        roundRect(ctx, cx - 33 * unit, ry, 66 * unit, 7.8 * unit, 1.8 * unit);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fill();
        ctx.fillStyle = '#F5F7FA';
        ctx.font = `600 ${3.4 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillText(label, cx - 29 * unit, ry + 3.9 * unit);
        ctx.fillStyle = '#9B7BF7';
        ctx.textAlign = 'right';
        ctx.fillText(val, cx + 29 * unit, ry + 3.9 * unit);
      });
    } else if (viewIdx === 1) {
      ['To Do', 'Doing', 'Done'].forEach((col, i) => {
        const bx = cx - 33 * unit + i * 23 * unit;
        roundRect(ctx, bx, cy - 4 * unit, 20 * unit, 27 * unit, 2 * unit);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.font = `700 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(col, bx + 10 * unit, cy + 1 * unit);
        roundRect(ctx, bx + 2 * unit, cy + 5 * unit, 16 * unit, 6 * unit, 1.5 * unit);
        ctx.fillStyle = i === 2 ? '#5EA37A80' : '#9B7BF755';
        ctx.fill();
        roundRect(ctx, bx + 2 * unit, cy + 13 * unit, 16 * unit, 6 * unit, 1.5 * unit);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
      });
    } else {
      rows.forEach(([label, val], i) => {
        const gx = cx - 33 * unit + i * 23 * unit;
        roundRect(ctx, gx, cy - 4 * unit, 20 * unit, 27 * unit, 2.5 * unit);
        ctx.fillStyle = 'rgba(155, 123, 247, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(155, 123, 247, 0.4)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#F5F7FA';
        ctx.font = `700 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(label, gx + 10 * unit, cy + 8 * unit);
        ctx.fillStyle = '#E5A235';
        ctx.fillText(val, gx + 10 * unit, cy + 15 * unit);
      });
    }

    // Live formula bar at bottom
    const sumVal = Math.round(1480 * easeOutCubic(localSec / 2.2));
    roundRect(ctx, cx - 33 * unit, cy + 27 * unit, 66 * unit, 8.5 * unit, 2 * unit);
    ctx.fillStyle = 'rgba(229, 162, 53, 0.14)';
    ctx.fill();
    ctx.strokeStyle = '#E5A235';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#E5A235';
    ctx.font = `700 ${3.4 * unit}px ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('fx =SUM(B2:B4)', cx - 29 * unit, cy + 31.2 * unit);
    ctx.fillStyle = '#F5F7FA';
    ctx.textAlign = 'right';
    ctx.fillText(`$${sumVal.toLocaleString()}.00`, cx + 29 * unit, cy + 31.2 * unit);
  } else if (scene.id === 'smart-review') {
    const pct = Math.round(94 * easeOutCubic(localSec / 1.8));
    // Progress ring on left
    const rx = cx - 20 * unit;
    ctx.lineWidth = 7 * unit * 0.45;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.arc(rx, cy, 18 * unit, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#5EA37A';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(rx, cy, 18 * unit, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
    ctx.stroke();

    ctx.fillStyle = '#F5F7FA';
    ctx.font = `800 ${8.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pct}%`, rx, cy - 1 * unit);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `600 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText('WEEKLY SCORE', rx, cy + 7.5 * unit);

    // Side-by-side reflection lenses on right
    const lenses = [
      ['Notes', '18 touched', '#E5A235'],
      ['Tasks', '12 closed', '#5EA37A'],
      ['Habits', '91% steady', '#E06C75'],
      ['Focus', '9.4 hrs', '#4F86E8'],
    ];
    lenses.forEach(([label, val, col], i) => {
      const p = easeOutBack((localSec - 0.35 - i * 0.18) / 0.55);
      const ly = cy - 22 * unit + i * 12.5 * unit;
      ctx.save();
      ctx.globalAlpha = clamp01(p);
      roundRect(ctx, cx + 6 * unit + (1 - p) * 14 * unit, ly, 36 * unit, 9.5 * unit, 2 * unit);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx + 11 * unit, ly + 4.75 * unit, 1.5 * unit, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5F7FA';
      ctx.font = `600 ${3.2 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(label, cx + 15 * unit, ly + 4.75 * unit);
      ctx.fillStyle = col;
      ctx.textAlign = 'right';
      ctx.fillText(val, cx + 39 * unit, ly + 4.75 * unit);
      ctx.restore();
    });
  } else if (scene.id === 'habits') {
    const cols = 14;
    const rows = 7;
    const cell = 4.6 * unit;
    const gap = 1.4 * unit;
    const gridW = cols * cell + (cols - 1) * gap;
    const gridH = rows * cell + (rows - 1) * gap;
    const gx = cx - gridW / 2;
    const gy = cy - gridH / 2 + 5 * unit;

    // Top freeze & schedule chips
    const chips = [
      { t: 'Daily · 4x/wk · Mon/Wed', col: '#E06C75', x: -16 * unit },
      { t: '❄ 3 Freeze Tokens', col: '#4F86E8', x: 22 * unit },
    ];
    chips.forEach((c) => {
      roundRect(ctx, cx + c.x - 19 * unit, cy - 31 * unit, 38 * unit, 8 * unit, 4 * unit);
      ctx.fillStyle = `${c.col}24`;
      ctx.fill();
      ctx.strokeStyle = `${c.col}88`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#F5F7FA';
      ctx.font = `700 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.t, cx + c.x, cy - 27 * unit);
    });

    const palette = ['rgba(255,255,255,0.06)', '#5EA37A55', '#5EA37AA0', '#5EA37A', '#E5A235'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wave = clamp01((localSec * 1.4 - (c * 0.14 + r * 0.08)) * 1.8);
        const seed = (r * 17 + c * 31) % 10;
        const level = wave > 0.15 ? (seed < 2 ? 0 : seed < 4 ? 1 : seed < 6 ? 2 : seed < 9 ? 3 : 4) : 0;
        ctx.fillStyle = palette[level];
        roundRect(ctx, gx + c * (cell + gap), gy + r * (cell + gap), cell, cell, 1.1 * unit);
        ctx.fill();
      }
    }
  } else if (scene.id === 'recall') {
    const revealed = Math.sin(localSec * 1.05) > 0;
    // Cloze Flashcard
    roundRect(ctx, cx - 37 * unit, cy - 29 * unit, 74 * unit, 30 * unit, 3.5 * unit);
    ctx.fillStyle = '#141B26';
    ctx.fill();
    ctx.strokeStyle = revealed ? '#3CA6A6' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#3CA6A6';
    ctx.font = `700 ${2.8 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('CLOZE & IMAGE OCCLUSION · SM-2', cx - 32 * unit, cy - 22 * unit);

    ctx.fillStyle = '#F5F7FA';
    ctx.font = `700 ${4.1 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText('Powerhouse of the cell:', cx - 32 * unit, cy - 12 * unit);

    roundRect(ctx, cx - 32 * unit, cy - 6.5 * unit, 34 * unit, 7.5 * unit, 1.8 * unit);
    ctx.fillStyle = revealed ? '#3CA6A635' : '#E5A235';
    ctx.fill();
    ctx.fillStyle = revealed ? '#5EEAD4' : '#0B0E14';
    ctx.textAlign = 'center';
    ctx.font = `800 ${3.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText(revealed ? 'Mitochondria ✓' : 'Tap to Reveal', cx - 15 * unit, cy - 2.8 * unit);

    // 30-day review forecast bars
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `600 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('30-Day Review Load Forecast', cx - 37 * unit, cy + 8.5 * unit);

    const barHeights = [0.65, 0.4, 0.85, 0.55, 0.92, 0.48, 0.72, 0.35, 0.62, 0.5];
    barHeights.forEach((bh, i) => {
      const grow = easeOutCubic((localSec - i * 0.08) / 0.9);
      const bw = 5.4 * unit;
      const bx = cx - 36 * unit + i * 7.4 * unit;
      const maxH = 19 * unit;
      const hVal = Math.max(2 * unit, maxH * bh * grow);
      roundRect(ctx, bx, cy + 31 * unit - hVal, bw, hVal, 1.2 * unit);
      ctx.fillStyle = i % 3 === 0 ? '#E5A235' : '#3CA6A6';
      ctx.fill();
    });
  } else if (scene.id === 'focus') {
    const pulse = 1 + Math.sin(localSec * 2.2) * 0.08;
    const tx = cx - 21 * unit;
    // Breathing rings
    [25, 20, 15.5].forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(tx, cy, r * unit * (idx === 0 ? pulse : 1), 0, Math.PI * 2);
      ctx.strokeStyle = idx === 2 ? '#6366F1' : `rgba(99, 102, 241, ${0.22 + idx * 0.16})`;
      ctx.lineWidth = idx === 2 ? 3 : 1.5;
      ctx.stroke();
    });
    ctx.fillStyle = '#F5F7FA';
    ctx.font = `800 ${7.8 * unit}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const remSec = Math.max(0, 25 * 60 - Math.floor(localSec * 7));
    ctx.fillText(formatTimecode(remSec), tx, cy - 1 * unit);
    ctx.fillStyle = '#A5B4FC';
    ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText('10Hz ALPHA', tx, cy + 6.5 * unit);

    // 6-channel animated faders
    const channels = ['Rain', 'Forest', 'Café', 'Brown', 'Drone', 'Alpha'];
    channels.forEach((ch, i) => {
      const fx = cx + 6 * unit + i * 6.5 * unit;
      const trackH = 38 * unit;
      const topY = cy - 19 * unit;
      const level = 0.25 + (Math.sin(localSec * 1.9 + i * 1.1) * 0.5 + 0.5) * 0.68;
      roundRect(ctx, fx - 1.5 * unit, topY, 3 * unit, trackH, 1.5 * unit);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      roundRect(ctx, fx - 1.5 * unit, topY + trackH * (1 - level), 3 * unit, trackH * level, 1.5 * unit);
      ctx.fillStyle = i === 5 ? '#E5A235' : '#6366F1';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = `600 ${2.2 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(ch, fx, topY + trackH + 4.5 * unit);
    });
  } else if (scene.id === 'security') {
    // Left device -> beam -> right phone
    roundRect(ctx, cx - 39 * unit, cy - 18 * unit, 24 * unit, 16 * unit, 2.5 * unit);
    ctx.fillStyle = '#151B27';
    ctx.fill();
    ctx.strokeStyle = '#5EA37A';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#F5F7FA';
    ctx.font = `700 ${3 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Windows', cx - 27 * unit, cy - 10 * unit);

    roundRect(ctx, cx + 19 * unit, cy - 20 * unit, 16 * unit, 26 * unit, 3 * unit);
    ctx.fillStyle = '#151B27';
    ctx.fill();
    ctx.strokeStyle = '#4F86E8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#F5F7FA';
    ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText('Android', cx + 27 * unit, cy - 7 * unit);

    // Sync beam with flying encrypted packets
    ctx.strokeStyle = 'rgba(94, 163, 122, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4 * unit, 3 * unit]);
    ctx.beginPath();
    ctx.moveTo(cx - 14 * unit, cy - 10 * unit);
    ctx.lineTo(cx + 18 * unit, cy - 10 * unit);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 3; i++) {
      const t = (localSec * 0.8 + i * 0.33) % 1;
      ctx.fillStyle = i % 2 === 0 ? '#5EA37A' : '#E5A235';
      ctx.beginPath();
      ctx.arc(cx - 14 * unit + t * 32 * unit, cy - 10 * unit, 2.2 * unit, 0, Math.PI * 2);
      ctx.fill();
    }

    // Security badges row
    const badges = [
      ['AES-GCM-256', '#5EA37A'],
      ['Duress PIN', '#E5A235'],
      ['Auto-Update', '#4F86E8'],
    ];
    badges.forEach(([txt, col], i) => {
      const bx = cx - 28 * unit + i * 28 * unit;
      roundRect(ctx, bx - 12.5 * unit, cy + 16 * unit, 25 * unit, 9 * unit, 4.5 * unit);
      ctx.fillStyle = `${col}22`;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#F5F7FA';
      ctx.font = `700 ${2.7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      ctx.fillText(txt, bx, cy + 20.5 * unit);
    });
  } else if (scene.id === 'cta') {
    const pulse = 1 + Math.sin(localSec * 3.5) * 0.035;
    drawEchoLogo(ctx, cx, cy - 18 * unit, 26 * unit, 1);

    ctx.fillStyle = '#F5F7FA';
    ctx.font = `800 ${7 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`EchoFlow v${LATEST_RELEASE_VERSION}`, cx, cy + 1 * unit);

    ctx.fillStyle = '#E5A235';
    ctx.font = `700 ${3.5 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText('bKash · Nagad · Global Cards · Lifetime Local App', cx, cy + 10 * unit);

    // Pulsing CTA Button
    ctx.save();
    ctx.translate(cx, cy + 24 * unit);
    ctx.scale(pulse, pulse);
    roundRect(ctx, -26 * unit, -6.5 * unit, 52 * unit, 13 * unit, 6.5 * unit);
    ctx.fillStyle = '#E5A235';
    ctx.fill();
    ctx.fillStyle = '#0D1015';
    ctx.font = `800 ${3.9 * unit}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.fillText('Get EchoFlow Today →', 0, 0);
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
  subtitleMode: PromoSubtitleMode = 'en'
): PromoScene {
  const { scene, localSec, localT } = getSceneAtTime(elapsedSec);
  const isVertical = height > width;

  drawStageBackground(ctx, width, height, scene.accentHex, elapsedSec);

  const fadeIn = easeOutCubic(localSec / 0.45);
  const fadeOut = localT > 0.94 ? clamp01((1 - localT) / 0.06) : 1;
  const alpha = fadeIn * fadeOut;

  // Top progress timeline bar
  const padX = isVertical ? 40 : 54;
  const topY = isVertical ? 38 : 28;
  const barGap = 6;
  const totalBarW = width - padX * 2;
  const segW = (totalBarW - barGap * (PROMO_SCENES.length - 1)) / PROMO_SCENES.length;
  PROMO_SCENES.forEach((s, i) => {
    const sx = padX + i * (segW + barGap);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, sx, topY, segW, 5, 2.5);
    ctx.fill();
    const fill =
      i < scene.index ? 1 : i === scene.index ? clamp01(localT) : 0;
    if (fill > 0) {
      ctx.fillStyle = scene.accentHex;
      roundRect(ctx, sx, topY, segW * fill, 5, 2.5);
      ctx.fill();
    }
  });

  // Brand pill header
  drawEchoLogo(ctx, padX + 18, topY + 38, 30, 1);
  ctx.fillStyle = '#F5F7FA';
  ctx.font = `800 ${isVertical ? 22 : 20}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EchoFlow', padX + 42, topY + 38);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = `600 ${isVertical ? 18 : 16}px ui-monospace, monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(
    `${formatTimecode(elapsedSec)} / ${formatTimecode(PROMO_TOTAL_DURATION_SEC)}`,
    width - padX,
    topY + 38
  );

  // Layout split for 16:9 vs 9:16
  ctx.save();
  ctx.globalAlpha = alpha;

  if (isVertical) {
    // Badge
    ctx.fillStyle = scene.accentHex;
    ctx.font = '800 18px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`0${scene.index + 1} · ${scene.badge}`, width / 2, topY + 125);

    // Headline
    ctx.fillStyle = '#F5F7FA';
    ctx.font = '800 44px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const lines = wrapLines(ctx, scene.headline, width - padX * 2, 2);
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, topY + 182 + i * 54);
    });

    // Visual stage
    const stageY = height * 0.50;
    drawSceneVisual(
      ctx,
      scene,
      localSec,
      localT,
      width / 2,
      stageY,
      width - padX * 1.6,
      Math.min(480, height * 0.40)
    );

    // Bullet chips
    const chipY = stageY + Math.min(480, height * 0.40) / 2 + 46;
    const chipText = scene.bullets.join('   •   ');
    ctx.fillStyle = 'rgba(245,247,250,0.85)';
    ctx.font = '700 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(chipText, width / 2, chipY);
  } else {
    // Left copy column
    const leftX = padX;
    const leftW = width * 0.40;
    ctx.fillStyle = scene.accentHex;
    ctx.font = '800 16px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`0${scene.index + 1} / ${PROMO_SCENES.length} · ${scene.badge}`, leftX, height * 0.30);

    ctx.fillStyle = '#F5F7FA';
    ctx.font = '800 40px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const lines = wrapLines(ctx, scene.headline, leftW, 3);
    lines.forEach((line, i) => {
      ctx.fillText(line, leftX, height * 0.39 + i * 48);
    });

    // Bullet pills
    const bStartY = height * 0.39 + lines.length * 48 + 18;
    scene.bullets.forEach((b, i) => {
      const p = easeOutCubic((localSec - 0.15 - i * 0.12) / 0.4);
      const by = bStartY + i * 38;
      ctx.save();
      ctx.globalAlpha = alpha * p;
      ctx.fillStyle = scene.accentHex;
      ctx.beginPath();
      ctx.arc(leftX + 7, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(245,247,250,0.88)';
      ctx.font = '600 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
      ctx.fillText(b, leftX + 22, by);
      ctx.restore();
    });

    // Right animated stage
    const stageW = width * 0.49;
    const stageH = height * 0.56;
    drawSceneVisual(
      ctx,
      scene,
      localSec,
      localT,
      width - padX - stageW / 2,
      height * 0.48,
      stageW,
      stageH
    );
  }
  ctx.restore();

  // Subtitle bar (English, Bangla + English, or clean)
  if (subtitleMode !== 'none') {
    const subPadX = isVertical ? 36 : 84;
    const subBoxW = width - subPadX * 2;
    const subBoxH = subtitleMode === 'both' ? (isVertical ? 148 : 98) : isVertical ? 102 : 66;
    const subY = height - subBoxH - (isVertical ? 44 : 24);

    roundRect(ctx, subPadX, subY, subBoxW, subBoxH, 16);
    ctx.fillStyle = 'rgba(6, 8, 12, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (subtitleMode === 'both') {
      ctx.fillStyle = '#FDE68A';
      ctx.font = `600 ${isVertical ? 21 : 20}px "Hind Siliguri", "Noto Sans Bengali", "Segoe UI", sans-serif`;
      const bnLines = wrapLines(ctx, scene.voiceoverBn, subBoxW - 44, 2);
      const bnBaseY = subY + (bnLines.length > 1 ? 24 : 28);
      bnLines.forEach((l, i) => ctx.fillText(l, width / 2, bnBaseY + i * 24));

      ctx.fillStyle = '#F5F7FA';
      ctx.font = `600 ${isVertical ? 19 : 18}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      const enLines = wrapLines(ctx, scene.subtitleEn, subBoxW - 44, 1);
      ctx.fillText(enLines[0] ?? '', width / 2, subY + subBoxH - 22);
    } else {
      ctx.fillStyle = '#F5F7FA';
      ctx.font = `600 ${isVertical ? 23 : 21}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
      const enLines = wrapLines(ctx, scene.subtitleEn, subBoxW - 48, 2);
      const baseY = subY + subBoxH / 2 - ((enLines.length - 1) * 14);
      enLines.forEach((l, i) => ctx.fillText(l, width / 2, baseY + i * 28));
    }
  }

  return scene;
}

/* ------------------------------------------------------------------ */
/* Soft Offline Web Audio Ambient Soundtrack (No external MP3 needed) */
/* ------------------------------------------------------------------ */

export function startPromoAmbientScore(
  ctx: AudioContext,
  destination: AudioNode
): () => void {
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 1.8);
  master.connect(destination);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(900, ctx.currentTime);
  filter.connect(master);

  const freqs = [130.81, 196.0, 246.94, 329.63]; // Warm Cmaj7 pad
  const oscs = freqs.map((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = i % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(f, ctx.currentTime);
    const g = ctx.createGain();
    g.gain.setValueAtTime(i === 0 ? 0.45 : 0.2, ctx.currentTime);
    osc.connect(g);
    g.connect(filter);
    osc.start();
    return osc;
  });

  // Gentle scene-transition harmonic chimes
  const chimeTimer = window.setInterval(() => {
    try {
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const notes = [523.25, 587.33, 659.25, 783.99];
      o.type = 'sine';
      o.frequency.setValueAtTime(notes[Math.floor(Math.random() * notes.length)], now);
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
  const width = aspect === 'vertical' ? 720 : 1280;
  const height = aspect === 'vertical' ? 1280 : 720;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const stream = canvas.captureStream(30);
  let audioCtx: AudioContext | null = null;
  let stopAudio: (() => void) | null = null;

  if (includeMusic) {
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AudioCtor();
      const dest = audioCtx.createMediaStreamDestination();
      stopAudio = startPromoAmbientScore(audioCtx, dest);
      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    } catch {
      // Fallback to silent video if Web Audio unavailable
    }
  }

  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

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
      if (recorder.state !== 'inactive') recorder.stop();
    } catch {
      // ignore
    }
  };
  signal?.addEventListener('abort', onAbort);

  const done = new Promise<void>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Video recording failed.'));
    recorder.onstop = () => {
      signal?.removeEventListener('abort', onAbort);
      stopAudio?.();
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      stream.getTracks().forEach((t) => t.stop());

      if (aborted) {
        reject(new DOMException('Cancelled', 'AbortError'));
        return;
      }

      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `echoflow-v${LATEST_RELEASE_VERSION}-sales-promo-${aspect === 'vertical' ? '9x16' : '16x9'}.webm`;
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
      const pct = Math.min(100, Math.round((elapsedSec / PROMO_TOTAL_DURATION_SEC) * 100));
      renderPromoFrame(ctx, width, height, Math.min(elapsedSec, PROMO_TOTAL_DURATION_SEC), subtitleMode);
      onProgress?.(pct, Math.min(elapsedSec, PROMO_TOTAL_DURATION_SEC));

      if (elapsedSec >= PROMO_TOTAL_DURATION_SEC) {
        if (recorder.state !== 'inactive') recorder.stop();
        resolve();
        return;
      }
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  });

  await done;
}
