import { useEffect, useRef } from 'react';
import {
  getBackgroundPreset,
  getIntensityScale,
  type AnimatedBackgroundId,
  type BackgroundIntensity,
} from '../lib/backgrounds';

interface AnimatedBackgroundProps {
  backgroundId: AnimatedBackgroundId;
  intensity?: BackgroundIntensity;
  isDark: boolean;
  reduceMotion?: boolean;
  /** Optional className for container positioning (defaults to absolute inset-0) */
  className?: string;
  /** Use compact particle density when rendered inside small preview thumbnails */
  compact?: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  tint: string;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  alpha: number;
  colorIdx: number;
}

interface ShootingStar {
  x: number;
  y: number;
  len: number;
  speed: number;
  life: number;
  maxLife: number;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function AnimatedBackground({
  backgroundId,
  intensity = 'balanced',
  isDark,
  reduceMotion = false,
  className = 'absolute inset-0 pointer-events-none overflow-hidden',
  compact = false,
}: AnimatedBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const preset = getBackgroundPreset(backgroundId);
  const intensityScale = getIntensityScale(intensity);

  useEffect(() => {
    if (backgroundId === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const mediaQuery =
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const prefersStatic = reduceMotion || Boolean(mediaQuery?.matches);

    let rafId = 0;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let lastTime = performance.now();
    let elapsed = 12.5; // Start mid-motion so first frame looks rich immediately
    let paused = typeof document !== 'undefined' ? document.hidden : false;

    const rand = seededRand(
      backgroundId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 31, 42)
    );

    const starCount = compact ? 28 : 95;
    const stars: Star[] = Array.from({ length: starCount }, () => {
      const palette = isDark
        ? ['#FFFFFF', '#DBEAFE', '#FEF3C7', '#C7D2FE']
        : ['#4F46E5', '#2563EB', '#7C3AED', '#0EA5E9'];
      return {
        x: rand(),
        y: rand(),
        r: compact ? 0.8 + rand() * 1.1 : 0.7 + rand() * 1.75,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.5,
        tint: palette[Math.floor(rand() * palette.length)],
      };
    });

    const moteCount = compact ? 14 : 42;
    const motes: Mote[] = Array.from({ length: moteCount }, () => ({
      x: rand(),
      y: rand(),
      vx: (rand() - 0.5) * 0.012,
      vy: -(0.008 + rand() * 0.018),
      r: compact ? 1.3 + rand() * 2.2 : 1.4 + rand() * 3.8,
      phase: rand() * Math.PI * 2,
      alpha: 0.25 + rand() * 0.55,
      colorIdx: Math.floor(rand() * 3),
    }));

    let shootingStar: ShootingStar | null = null;
    let nextShootAt = elapsed + 2.5 + rand() * 4;

    const resize = () => {
      const parent = canvas.parentElement;
      const rect = parent
        ? parent.getBoundingClientRect()
        : { width: window.innerWidth, height: window.innerHeight };
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = compact ? Math.min(1.5, window.devicePixelRatio || 1) : Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawAuroraDawn = (t: number) => {
      // Base luminous wash (warm, uplifting, never flat black)
      const base = ctx.createLinearGradient(0, 0, width, height);
      if (isDark) {
        base.addColorStop(0, '#0F1827');
        base.addColorStop(0.5, '#132032');
        base.addColorStop(1, '#1A1C26');
      } else {
        base.addColorStop(0, '#F5F7FC');
        base.addColorStop(0.5, '#EFF7F6');
        base.addColorStop(1, '#FAF5EB');
      }
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, width, height);

      const blobs = isDark
        ? [
            { x: 0.22, y: 0.22, r: 0.62, c: '79, 134, 232', a: 0.34, sx: 0.14, sy: 0.1 },
            { x: 0.78, y: 0.18, r: 0.54, c: '45, 212, 191', a: 0.26, sx: 0.11, sy: 0.13 },
            { x: 0.52, y: 0.72, r: 0.58, c: '245, 158, 11', a: 0.2, sx: 0.09, sy: 0.08 },
            { x: 0.85, y: 0.8, r: 0.48, c: '139, 92, 246', a: 0.22, sx: 0.12, sy: 0.09 },
          ]
        : [
            { x: 0.2, y: 0.22, r: 0.62, c: '96, 165, 250', a: 0.24, sx: 0.14, sy: 0.1 },
            { x: 0.78, y: 0.2, r: 0.55, c: '45, 212, 191', a: 0.22, sx: 0.11, sy: 0.13 },
            { x: 0.48, y: 0.76, r: 0.56, c: '251, 191, 36', a: 0.2, sx: 0.09, sy: 0.08 },
            { x: 0.86, y: 0.78, r: 0.48, c: '167, 139, 250', a: 0.18, sx: 0.12, sy: 0.09 },
          ];

      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];
        const cx = (b.x + Math.sin(t * b.sx + i * 1.7) * 0.12) * width;
        const cy = (b.y + Math.cos(t * b.sy + i * 2.1) * 0.1) * height;
        const radius = Math.max(width, height) * b.r;
        const alpha = Math.min(0.6, b.a * intensityScale);
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        grad.addColorStop(0, `rgba(${b.c}, ${alpha})`);
        grad.addColorStop(0.5, `rgba(${b.c}, ${alpha * 0.42})`);
        grad.addColorStop(1, `rgba(${b.c}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Delicate flowing aurora silk ribbon
      ctx.save();
      for (let band = 0; band < 2; band++) {
        ctx.beginPath();
        const baseY = height * (0.28 + band * 0.14);
        ctx.moveTo(0, baseY);
        const segs = compact ? 12 : 28;
        for (let i = 0; i <= segs; i++) {
          const px = (i / segs) * width;
          const wave =
            Math.sin(i * 0.35 + t * (0.45 + band * 0.12) + band) * height * 0.065 +
            Math.cos(i * 0.2 - t * 0.32) * height * 0.03;
          ctx.lineTo(px, baseY + wave);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        const ribbonGrad = ctx.createLinearGradient(0, baseY - 30, width, baseY + height * 0.4);
        const ra = Math.min(0.24, (isDark ? 0.075 : 0.065) * intensityScale);
        if (band === 0) {
          ribbonGrad.addColorStop(0, `rgba(96, 165, 250, ${ra})`);
          ribbonGrad.addColorStop(0.5, `rgba(45, 212, 191, ${ra * 1.1})`);
          ribbonGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        } else {
          ribbonGrad.addColorStop(0, 'rgba(245, 158, 11, 0)');
          ribbonGrad.addColorStop(0.5, `rgba(251, 191, 36, ${ra * 0.9})`);
          ribbonGrad.addColorStop(1, `rgba(167, 139, 250, ${ra})`);
        }
        ctx.fillStyle = ribbonGrad;
        ctx.fill();
      }
      ctx.restore();
    };

    const drawSunsetHorizon = (t: number) => {
      const grad = ctx.createLinearGradient(0, 0, width * 0.4, height);
      if (isDark) {
        grad.addColorStop(0, '#1D1528');
        grad.addColorStop(0.45, '#2B1B2B');
        grad.addColorStop(0.78, '#331F20');
        grad.addColorStop(1, '#1A151B');
      } else {
        grad.addColorStop(0, '#F5F0FC');
        grad.addColorStop(0.45, '#FDEFF2');
        grad.addColorStop(0.78, '#FFF4E5');
        grad.addColorStop(1, '#FAF2EC');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Slow drifting golden sun glow near upper-right horizon
      const sunX = width * (0.72 + Math.sin(t * 0.08) * 0.08);
      const sunY = height * (0.28 + Math.cos(t * 0.07) * 0.06);
      const sunR = Math.max(width, height) * 0.56;
      const sa = Math.min(0.65, (isDark ? 0.34 : 0.32) * intensityScale);
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR);
      sunGrad.addColorStop(0, `rgba(251, 191, 36, ${sa})`);
      sunGrad.addColorStop(0.32, `rgba(251, 113, 133, ${sa * 0.58})`);
      sunGrad.addColorStop(0.65, `rgba(167, 139, 250, ${sa * 0.28})`);
      sunGrad.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);

      // Secondary warm left dusk bloom
      const bX = width * (0.18 + Math.cos(t * 0.1) * 0.06);
      const bY = height * (0.76 + Math.sin(t * 0.09) * 0.05);
      const bR = Math.max(width, height) * 0.48;
      const bGrad = ctx.createRadialGradient(bX, bY, 0, bX, bY, bR);
      bGrad.addColorStop(0, `rgba(249, 115, 22, ${sa * 0.55})`);
      bGrad.addColorStop(0.55, `rgba(236, 72, 153, ${sa * 0.2})`);
      bGrad.addColorStop(1, 'rgba(236, 72, 153, 0)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft horizon light curves
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const y0 = height * (0.64 + i * 0.11);
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(
          width * 0.3,
          y0 + Math.sin(t * 0.35 + i * 1.4) * height * 0.05,
          width * 0.7,
          y0 - Math.cos(t * 0.3 + i) * height * 0.05,
          width,
          y0
        );
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        const la = Math.min(0.2, (isDark ? 0.05 : 0.055) * intensityScale);
        ctx.fillStyle =
          i === 0
            ? `rgba(251, 146, 60, ${la})`
            : i === 1
              ? `rgba(244, 63, 94, ${la * 0.85})`
              : `rgba(139, 92, 246, ${la * 0.75})`;
        ctx.fill();
      }
    };

    const drawStarlightMirage = (t: number, dt: number) => {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      if (isDark) {
        grad.addColorStop(0, '#0C1226');
        grad.addColorStop(0.52, '#141D38');
        grad.addColorStop(1, '#1B1F35');
      } else {
        grad.addColorStop(0, '#EBF0FB');
        grad.addColorStop(0.55, '#F2ECFC');
        grad.addColorStop(1, '#EEF5FA');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Soft drifting nebula clouds
      const nebulae = [
        { x: 0.28, y: 0.26, r: 0.55, c: '99, 102, 241' },
        { x: 0.74, y: 0.58, r: 0.52, c: '56, 189, 248' },
        { x: 0.5, y: 0.85, r: 0.45, c: '192, 132, 252' },
      ];
      nebulae.forEach((n, i) => {
        const cx = (n.x + Math.sin(t * 0.08 + i * 2) * 0.09) * width;
        const cy = (n.y + Math.cos(t * 0.07 + i * 1.5) * 0.07) * height;
        const nr = Math.max(width, height) * n.r;
        const na = Math.min(0.42, (isDark ? 0.22 : 0.14) * intensityScale);
        const ng = ctx.createRadialGradient(cx, cy, 0, cx, cy, nr);
        ng.addColorStop(0, `rgba(${n.c}, ${na})`);
        ng.addColorStop(0.55, `rgba(${n.c}, ${na * 0.35})`);
        ng.addColorStop(1, `rgba(${n.c}, 0)`);
        ctx.fillStyle = ng;
        ctx.fillRect(0, 0, width, height);
      });

      // Twinkling stars
      for (const s of stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(t * s.speed + s.phase);
        const alpha = Math.min(
          1,
          twinkle * (isDark ? 0.8 : 0.42) * intensityScale
        );
        const sx = s.x * width;
        const sy = s.y * height;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.8 && !compact) {
          ctx.globalAlpha = alpha * 0.35;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Rare graceful shooting star
      if (!prefersStatic && !compact) {
        if (!shootingStar && t >= nextShootAt) {
          shootingStar = {
            x: width * (0.1 + rand() * 0.55),
            y: height * (0.04 + rand() * 0.28),
            len: 90 + rand() * 90,
            speed: 380 + rand() * 180,
            life: 0,
            maxLife: 0.95 + rand() * 0.45,
          };
        }
        if (shootingStar) {
          shootingStar.life += dt;
          const progress = shootingStar.life / shootingStar.maxLife;
          if (progress >= 1) {
            shootingStar = null;
            nextShootAt = t + 4.5 + rand() * 5.5;
          } else {
            const fade = Math.sin(progress * Math.PI);
            const sx = shootingStar.x + shootingStar.speed * shootingStar.life * 0.88;
            const sy = shootingStar.y + shootingStar.speed * shootingStar.life * 0.42;
            const tx = sx - shootingStar.len * 0.88;
            const ty = sy - shootingStar.len * 0.42;
            const sg = ctx.createLinearGradient(sx, sy, tx, ty);
            const headColor = isDark
              ? `rgba(255,255,255,${0.85 * fade * intensityScale})`
              : `rgba(79,70,229,${0.55 * fade * intensityScale})`;
            sg.addColorStop(0, headColor);
            sg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.strokeStyle = sg;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
          }
        }
      }
    };

    const drawOceanSilk = (t: number) => {
      const grad = ctx.createLinearGradient(0, 0, width * 0.5, height);
      if (isDark) {
        grad.addColorStop(0, '#0B1D28');
        grad.addColorStop(0.5, '#0F2B38');
        grad.addColorStop(1, '#10272E');
      } else {
        grad.addColorStop(0, '#E9F6FA');
        grad.addColorStop(0.5, '#E4F5F3');
        grad.addColorStop(1, '#EFF9F8');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Sunlit caustic shimmer pools
      const caustics = [
        { x: 0.25, y: 0.2, r: 0.54, c: '56, 189, 248' },
        { x: 0.78, y: 0.32, r: 0.52, c: '20, 184, 166' },
        { x: 0.5, y: 0.8, r: 0.5, c: '94, 234, 212' },
      ];
      caustics.forEach((c, i) => {
        const cx = (c.x + Math.sin(t * 0.18 + i * 2.2) * 0.1) * width;
        const cy = (c.y + Math.cos(t * 0.15 + i * 1.4) * 0.08) * height;
        const cr = Math.max(width, height) * c.r;
        const ca = Math.min(0.45, (isDark ? 0.22 : 0.19) * intensityScale);
        const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
        cg.addColorStop(0, `rgba(${c.c}, ${ca})`);
        cg.addColorStop(0.6, `rgba(${c.c}, ${ca * 0.3})`);
        cg.addColorStop(1, `rgba(${c.c}, 0)`);
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, width, height);
      });

      // Flowing translucent wave layers
      const waveCount = compact ? 3 : 4;
      for (let w = 0; w < waveCount; w++) {
        ctx.beginPath();
        const baseY = height * (0.46 + w * 0.14);
        ctx.moveTo(0, height);
        const steps = compact ? 14 : 36;
        for (let i = 0; i <= steps; i++) {
          const px = (i / steps) * width;
          const amp = (14 + w * 6) * (compact ? 0.55 : 1);
          const py =
            baseY +
            Math.sin((i / steps) * Math.PI * (2.2 + w * 0.4) + t * (0.42 + w * 0.11) + w * 1.5) * amp +
            Math.cos((i / steps) * Math.PI * 1.6 - t * 0.28) * (amp * 0.45);
          ctx.lineTo(px, py);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        const wa = Math.min(0.26, (isDark ? 0.065 + w * 0.018 : 0.06 + w * 0.015) * intensityScale);
        ctx.fillStyle =
          w % 2 === 0
            ? `rgba(20, 184, 166, ${wa})`
            : `rgba(56, 189, 248, ${wa})`;
        ctx.fill();
      }
    };

    const drawBotanicalCanopy = (t: number, dt: number) => {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      if (isDark) {
        grad.addColorStop(0, '#0D1C17');
        grad.addColorStop(0.55, '#13261E');
        grad.addColorStop(1, '#192216');
      } else {
        grad.addColorStop(0, '#F1F8F3');
        grad.addColorStop(0.55, '#F4F8EC');
        grad.addColorStop(1, '#FBF6E8');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Dappled sunlight pools filtering through leaves
      const rays = [
        { x: 0.24, y: 0.22, r: 0.56, c: '52, 211, 153' },
        { x: 0.72, y: 0.16, r: 0.5, c: '251, 191, 36' },
        { x: 0.62, y: 0.78, r: 0.54, c: '132, 204, 22' },
      ];
      rays.forEach((ray, i) => {
        const cx = (ray.x + Math.sin(t * 0.12 + i * 1.9) * 0.08) * width;
        const cy = (ray.y + Math.cos(t * 0.1 + i * 2.3) * 0.06) * height;
        const rr = Math.max(width, height) * ray.r;
        const ra = Math.min(0.45, (isDark ? 0.22 : 0.19) * intensityScale);
        const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
        rg.addColorStop(0, `rgba(${ray.c}, ${ra})`);
        rg.addColorStop(0.55, `rgba(${ray.c}, ${ra * 0.28})`);
        rg.addColorStop(1, `rgba(${ray.c}, 0)`);
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, width, height);
      });

      // Soft translucent botanical leaf silhouettes breathing slowly
      if (!compact) {
        const leaves = [
          { x: 0.08, y: 0.18, s: 1.2, rot: -0.45 },
          { x: 0.92, y: 0.22, s: 1.05, rot: 2.5 },
          { x: 0.88, y: 0.82, s: 1.35, rot: -2.2 },
          { x: 0.12, y: 0.86, s: 0.95, rot: 0.6 },
        ];
        leaves.forEach((lf, idx) => {
          const sway = Math.sin(t * 0.35 + idx * 1.4) * 0.06;
          ctx.save();
          ctx.translate(lf.x * width, lf.y * height);
          ctx.rotate(lf.rot + sway);
          ctx.scale(lf.s, lf.s);
          ctx.fillStyle = isDark
            ? `rgba(16, 185, 129, ${Math.min(0.12, 0.055 * intensityScale)})`
            : `rgba(22, 163, 74, ${Math.min(0.1, 0.045 * intensityScale)})`;
          ctx.beginPath();
          ctx.moveTo(0, -110);
          ctx.bezierCurveTo(65, -45, 70, 50, 0, 110);
          ctx.bezierCurveTo(-70, 50, -65, -45, 0, -110);
          ctx.fill();
          ctx.restore();
        });
      }

      // Floating golden fireflies / pollen motes
      const moteColors = isDark
        ? ['rgba(251, 191, 36,', 'rgba(52, 211, 153,', 'rgba(163, 230, 53,']
        : ['rgba(217, 119, 6,', 'rgba(16, 185, 129,', 'rgba(101, 163, 13,'];
      for (const m of motes) {
        if (!prefersStatic) {
          m.x += (m.vx + Math.sin(t * 0.6 + m.phase) * 0.008) * dt;
          m.y += m.vy * 0.55 * dt;
          if (m.y < -0.05) {
            m.y = 1.05;
            m.x = (m.x + 1) % 1;
          }
          if (m.x < -0.05) m.x = 1.05;
          if (m.x > 1.05) m.x = -0.05;
        }
        const pulse = 0.45 + 0.55 * Math.sin(t * 1.4 + m.phase);
        const alpha = Math.min(0.85, m.alpha * pulse * (isDark ? 0.72 : 0.42) * intensityScale);
        const mx = m.x * width;
        const my = m.y * height;
        const glow = ctx.createRadialGradient(mx, my, 0, mx, my, m.r * 3.8);
        glow.addColorStop(0, `${moteColors[m.colorIdx]} ${alpha})`);
        glow.addColorStop(1, `${moteColors[m.colorIdx]} 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mx, my, m.r * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawStudyEmber = (t: number, dt: number) => {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      if (isDark) {
        grad.addColorStop(0, '#191411');
        grad.addColorStop(0.5, '#221A14');
        grad.addColorStop(1, '#1A1617');
      } else {
        grad.addColorStop(0, '#FAF4E8');
        grad.addColorStop(0.5, '#FBF1E1');
        grad.addColorStop(1, '#F3EDE3');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Warm cozy desk lamp pools
      const lx = width * (0.28 + Math.sin(t * 0.1) * 0.05);
      const ly = height * (0.24 + Math.cos(t * 0.09) * 0.04);
      const lr = Math.max(width, height) * 0.65;
      const la = Math.min(0.48, (isDark ? 0.28 : 0.26) * intensityScale);
      const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
      lg.addColorStop(0, `rgba(229, 162, 53, ${la})`);
      lg.addColorStop(0.42, `rgba(249, 115, 22, ${la * 0.42})`);
      lg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, width, height);

      const rx = width * (0.82 + Math.cos(t * 0.08) * 0.04);
      const ry = height * (0.78 + Math.sin(t * 0.08) * 0.04);
      const rg = ctx.createRadialGradient(rx, ry, 0, rx, ry, lr * 0.72);
      rg.addColorStop(0, `rgba(251, 191, 36, ${la * 0.55})`);
      rg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, width, height);

      // Peaceful slow-rising golden study motes
      for (const m of motes) {
        if (!prefersStatic) {
          m.x += Math.sin(t * 0.4 + m.phase) * 0.005 * dt;
          m.y += m.vy * 0.72 * dt;
          if (m.y < -0.05) {
            m.y = 1.05;
            m.x = rand();
          }
        }
        const mx = m.x * width;
        const my = m.y * height;
        const alpha = Math.min(
          0.8,
          m.alpha * (0.55 + 0.45 * Math.sin(t + m.phase)) * (isDark ? 0.62 : 0.36) * intensityScale
        );
        const col = m.colorIdx === 0 ? '245, 158, 11' : m.colorIdx === 1 ? '251, 191, 36' : '249, 115, 22';
        ctx.fillStyle = `rgba(${col}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.r * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawGeometricPulse = (t: number) => {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      if (isDark) {
        grad.addColorStop(0, '#101520');
        grad.addColorStop(0.5, '#151D2C');
        grad.addColorStop(1, '#121824');
      } else {
        grad.addColorStop(0, '#F5F7FB');
        grad.addColorStop(0.5, '#EDF2F9');
        grad.addColorStop(1, '#F5F6FA');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Soft top-center ambient illumination
      const ga = Math.min(0.36, (isDark ? 0.2 : 0.16) * intensityScale);
      const glow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.18,
        0,
        width * 0.5,
        height * 0.18,
        Math.max(width, height) * 0.65
      );
      glow.addColorStop(0, `rgba(96, 165, 250, ${ga})`);
      glow.addColorStop(0.6, `rgba(56, 189, 248, ${ga * 0.25})`);
      glow.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Breathing harmonic dot lattice
      const spacing = compact ? 18 : 42;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const cx = width * 0.5;
      const cy = height * 0.45;
      const baseDot = isDark ? [148, 163, 184] : [71, 85, 105];
      const accDot = isDark ? [96, 165, 250] : [37, 99, 235];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = c * spacing;
          const py = r * spacing;
          const dist = Math.hypot(px - cx, py - cy);
          const wave = Math.sin(dist * (compact ? 0.06 : 0.015) - t * 1.15) * 0.5 + 0.5;
          const alpha = Math.min(0.65, (0.08 + wave * 0.26) * (isDark ? 1 : 0.62) * intensityScale);
          const rad = (compact ? 0.9 : 1.15) + wave * (compact ? 0.7 : 1.35);
          const cr = Math.round(baseDot[0] + (accDot[0] - baseDot[0]) * wave);
          const cg = Math.round(baseDot[1] + (accDot[1] - baseDot[1]) * wave);
          const cb = Math.round(baseDot[2] + (accDot[2] - baseDot[2]) * wave);
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3 calm expanding harmonic rings
      const ringCount = compact ? 2 : 3;
      const maxR = Math.max(width, height) * 0.6;
      for (let i = 0; i < ringCount; i++) {
        const prog = ((t * 0.11 + i / ringCount) % 1);
        const rad = 40 + prog * maxR;
        const alpha = Math.sin(prog * Math.PI) * (isDark ? 0.14 : 0.1) * intensityScale;
        ctx.strokeStyle = isDark
          ? `rgba(96, 165, 250, ${alpha})`
          : `rgba(59, 130, 246, ${alpha})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const drawFrame = (dt: number) => {
      ctx.clearRect(0, 0, width, height);
      switch (backgroundId) {
        case 'aurora-dawn':
          drawAuroraDawn(elapsed);
          break;
        case 'sunset-horizon':
          drawSunsetHorizon(elapsed);
          break;
        case 'starlight-mirage':
          drawStarlightMirage(elapsed, dt);
          break;
        case 'ocean-silk':
          drawOceanSilk(elapsed);
          break;
        case 'botanical-canopy':
          drawBotanicalCanopy(elapsed, dt);
          break;
        case 'study-ember':
          drawStudyEmber(elapsed, dt);
          break;
        case 'geometric-pulse':
          drawGeometricPulse(elapsed);
          break;
        default:
          break;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!paused && !prefersStatic) {
        elapsed += dt;
      }
      drawFrame(dt);
      if (!prefersStatic) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) lastTime = performance.now();
    };

    resize();
    drawFrame(0.016);
    if (!prefersStatic) {
      rafId = window.requestAnimationFrame(tick);
    }

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (observer && canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [backgroundId, intensity, intensityScale, isDark, reduceMotion, compact]);

  if (backgroundId === 'none') {
    return null;
  }

  return (
    <div aria-hidden="true" className={className}>
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{ background: isDark ? preset.previewDark : preset.previewLight }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 block w-full h-full" />
    </div>
  );
}
