import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { formatMoney } from '../lib/financeStore';

/**
 * Interactive 3D perspective tilt + cursor spotlight card.
 * Smooth spring physics responding directly to mouse position.
 */
export function InteractiveTiltCard({
  children,
  className = '',
  maxTilt = 4.5,
  spotlightColor = 'rgba(10, 209, 103, 0.14)',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  spotlightColor?: string;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const px = useMotionValue(50);
  const py = useMotionValue(50);
  const hovered = useMotionValue(0);

  const springCfg = { stiffness: 260, damping: 24, mass: 0.6 };
  const rotateY = useSpring(useTransform(mx, [0, 1], [-maxTilt, maxTilt]), springCfg);
  const rotateX = useSpring(useTransform(my, [0, 1], [maxTilt, -maxTilt]), springCfg);
  const spotlightOpacity = useSpring(hovered, { stiffness: 220, damping: 28 });
  const bg = useMotionTemplate`radial-gradient(320px circle at ${px}% ${py}%, ${spotlightColor}, transparent 72%)`;

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const xRatio = (e.clientX - rect.left) / rect.width;
    const yRatio = (e.clientY - rect.top) / rect.height;
    mx.set(xRatio);
    my.set(yRatio);
    px.set(xRatio * 100);
    py.set(yRatio * 100);
  };

  return (
    <div style={{ perspective: 950 }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseEnter={() => hovered.set(1)}
        onMouseLeave={() => {
          mx.set(0.5);
          my.set(0.5);
          hovered.set(0);
        }}
        onClick={onClick}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`relative overflow-hidden transition-shadow duration-300 ${className}`}
      >
        <motion.div
          aria-hidden="true"
          style={{ background: bg, opacity: spotlightOpacity }}
          className="pointer-events-none absolute inset-0 z-0"
        />
        <div className="relative z-10 h-full">{children}</div>
      </motion.div>
    </div>
  );
}

/**
 * Smooth rolling number counter with tabular numerals.
 */
export function AnimatedCounter({
  value,
  symbol,
  compact = false,
  className = '',
}: {
  value: number;
  symbol: string;
  compact?: boolean;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const controls = animate(prevRef.current, value, {
      duration: 0.65,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(latest),
    });
    prevRef.current = value;
    return () => controls.stop();
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{formatMoney(display, symbol, compact)}</span>;
}

/**
 * Glowing circular progress ring matching the reference Income & Expense widgets.
 */
export function AnimatedRingGauge({
  percent,
  color,
  trackColor = 'rgba(255,255,255,0.09)',
  size = 86,
  strokeWidth = 9,
  label,
}: {
  percent: number;
  color: string;
  trackColor?: string;
  size?: number;
  strokeWidth?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${color}66)` }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-bold tabular-nums">{label ?? `${clamped}%`}</span>
      </div>
    </div>
  );
}

/**
 * Smooth SVG Area Spline Chart with interactive hover dot & tooltip.
 */
export function InteractiveSplineChart({
  data,
  symbol,
}: {
  data: Array<{ key: string; label: string; income: number; expense: number; net: number }>;
  symbol: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number>(() => Math.max(0, data.length - 2));
  const safeIdx = Math.min(hoverIdx, Math.max(0, data.length - 1));

  const W = 380;
  const H = 132;
  const padX = 18;
  const padTop = 28;
  const padBottom = 10;
  const maxVal = Math.max(100, ...data.flatMap((d) => [d.income, d.expense]));

  const xFor = (i: number) =>
    data.length <= 1 ? W / 2 : padX + (i / (data.length - 1)) * (W - padX * 2);
  const yFor = (v: number) =>
    H - padBottom - Math.max(0, Math.min(1, v / maxVal)) * (H - padTop - padBottom);

  const buildSmoothPath = (values: number[]) => {
    if (values.length === 0) return '';
    const pts = values.map((v, i) => ({ x: xFor(i), y: yFor(v) }));
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const incomePath = buildSmoothPath(data.map((d) => d.income));
  const expensePath = buildSmoothPath(data.map((d) => d.expense));
  const areaPath =
    data.length > 0
      ? `${incomePath} L ${xFor(data.length - 1)} ${H - padBottom} L ${xFor(0)} ${H - padBottom} Z`
      : '';

  const activePoint = data[safeIdx];
  const activeX = xFor(safeIdx);
  const activeY = yFor(activePoint?.income ?? 0);

  return (
    <div className="relative w-full select-none">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36 overflow-visible">
        <defs>
          <linearGradient id="finIncomeFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0AD167" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#0AD167" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Secondary white/slate comparison line (expense) */}
        <motion.path
          d={expensePath}
          fill="none"
          stroke="rgba(226,232,240,0.45)"
          strokeWidth="1.6"
          strokeDasharray="3 3"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* Area Fill */}
        <motion.path
          d={areaPath}
          fill="url(#finIncomeFill)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        />

        {/* Primary glowing green spline */}
        <motion.path
          d={incomePath}
          fill="none"
          stroke="#12DF70"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          style={{ filter: 'drop-shadow(0 0 6px rgba(18,223,112,0.5))' }}
        />

        {/* Active vertical guide & tooltip */}
        {activePoint && (
          <g>
            <line
              x1={activeX}
              y1={activeY}
              x2={activeX}
              y2={H - padBottom}
              stroke="rgba(18,223,112,0.35)"
              strokeDasharray="2 3"
            />
            <circle
              cx={activeX}
              cy={activeY}
              r={8}
              fill="rgba(18,223,112,0.22)"
            />
            <circle
              cx={activeX}
              cy={activeY}
              r={4.5}
              fill="#FFFFFF"
              stroke="#0AD167"
              strokeWidth="2.5"
            />
            <g transform={`translate(${Math.min(W - 46, Math.max(46, activeX))}, ${Math.max(14, activeY - 18)})`}>
              <rect
                x={-42}
                y={-13}
                width={84}
                height={21}
                rx={10.5}
                fill="#0D1511"
                stroke="rgba(18,223,112,0.45)"
                strokeWidth="1"
              />
              <text
                x={0}
                y={1}
                textAnchor="middle"
                fill="#E8FFF2"
                fontSize="10"
                fontWeight="700"
              >
                + {formatMoney(activePoint.income, symbol, true)}
              </text>
            </g>
          </g>
        )}

        {/* Invisible interactive columns */}
        {data.map((d, i) => {
          const segW = W / Math.max(1, data.length);
          return (
            <rect
              key={d.key}
              x={i * segW}
              y={0}
              width={segW}
              height={H}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
              onClick={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      <div className="flex items-center justify-between px-2 text-[11px] font-medium text-slate-400">
        {data.map((d, i) => (
          <button
            key={d.key}
            type="button"
            onMouseEnter={() => setHoverIdx(i)}
            onClick={() => setHoverIdx(i)}
            className={`cursor-pointer transition-colors ${
              i === safeIdx ? 'text-[#0AD167] font-bold' : 'hover:text-slate-200'
            }`}
          >
            {d.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Vertical rounded candlestick bars matching the "Savings" card in the reference image.
 */
export function SavingsCandlestickChart({
  data,
  symbol,
}: {
  data: Array<{ key: string; label: string; net: number; income: number; expense: number }>;
  symbol: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const maxAbs = Math.max(100, ...data.map((d) => Math.abs(d.net)));

  return (
    <div className="relative h-24 flex items-end justify-between gap-2 pt-3 px-1">
      {data.map((d, i) => {
        const pct = Math.max(22, Math.min(92, (Math.abs(d.net) / maxAbs) * 85));
        const bottomOffset = d.net >= 0 ? Math.min(34, (i % 3) * 11) : 4;
        const isHot = active === i;
        return (
          <div
            key={d.key}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            className="relative flex-1 h-full flex flex-col items-center justify-center group cursor-pointer"
          >
            {/* Thin vertical guide stem */}
            <span className="absolute inset-y-0 w-px bg-black/10 dark:bg-white/15" />
            <motion.div
              initial={{ scaleY: 0, opacity: 0.4 }}
              animate={{ scaleY: 1, opacity: 1 }}
              transition={{ duration: 0.55, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              style={{
                height: `${pct * 0.65}%`,
                marginTop: `${bottomOffset}%`,
              }}
              className={`relative z-10 w-2.5 sm:w-3 rounded-full transition-all duration-200 ${
                d.net < 0
                  ? 'bg-gradient-to-t from-[#E05344] to-[#FF9B8E]'
                  : isHot
                    ? 'bg-white shadow-[0_0_14px_rgba(18,223,112,0.85)] scale-110'
                    : 'bg-gradient-to-t from-[#099D51] via-[#12DC70] to-[#7CF7B2]'
              }`}
            />
            {isHot && (
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-30 rounded-full bg-white text-[#08150E] px-2 py-0.5 text-[9.5px] font-bold shadow-lg whitespace-nowrap tabular-nums">
                {formatMoney(d.net, symbol, true)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Vertical rounded capsule bars with white highlighted active bar & floating value pill,
 * matching the "Expenses" widget in the reference image.
 */
export function ExpensesCapsuleChart({
  data,
  symbol,
}: {
  data: Array<{ key: string; label: string; expense: number }>;
  symbol: string;
}) {
  const defaultIdx = useMemoBestIdx(data);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const activeIdx = hoverIdx ?? defaultIdx;
  const maxVal = Math.max(100, ...data.map((d) => d.expense));

  return (
    <div className="h-44 flex items-end justify-between gap-2.5 sm:gap-3 pt-10 pb-2 px-1">
      {data.map((d, i) => {
        const pct = Math.max(d.expense > 0 ? 18 : 10, Math.round((d.expense / maxVal) * 100));
        const isActive = i === activeIdx;
        return (
          <button
            key={d.key}
            type="button"
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            onClick={() => setHoverIdx(i)}
            className="relative flex-1 h-full flex flex-col items-center justify-end gap-2 cursor-pointer group"
          >
            <div className="relative w-full h-full flex items-end justify-center">
              {isActive && (
                <motion.div
                  layoutId="fin-exp-tooltip"
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className="absolute -top-9 left-1/2 -translate-x-1/2 flex flex-col items-center z-20 pointer-events-none"
                >
                  <span className="rounded-full bg-[#1C211E] dark:bg-white/15 backdrop-blur-md border border-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white tabular-nums whitespace-nowrap shadow-md">
                    {formatMoney(d.expense, symbol, true)}
                  </span>
                  <span className="mt-1 h-3 w-3 rounded-full bg-white border-[2.5px] border-[#0AD167] shadow-[0_0_10px_#0AD167]" />
                </motion.div>
              )}
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${pct}%` }}
                transition={{ duration: 0.55, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
                className={`w-3.5 sm:w-4.5 rounded-full transition-colors duration-200 ${
                  isActive
                    ? 'bg-slate-900 dark:bg-white shadow-[0_0_18px_rgba(255,255,255,0.45)]'
                    : 'bg-gradient-to-t from-[#099E52] to-[#12E673] group-hover:brightness-110'
                }`}
              />
            </div>
            <span
              className={`text-[10px] font-medium transition-colors ${
                isActive ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-400'
              }`}
            >
              {d.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function useMemoBestIdx(data: Array<{ expense: number }>): number {
  if (data.length === 0) return 0;
  let best = 0;
  for (let i = 1; i < data.length; i += 1) {
    if (data[i].expense >= data[best].expense) best = i;
  }
  return best;
}

/**
 * Tactile pointer-draggable slider replacing ugly up/down number input spinners.
 * Supports smooth mouse/touch dragging, click-to-seek, keyboard arrows,
 * optional "spent" marker notch on the track, floating drag readout bubble,
 * and click-to-type inline numeric override.
 */
export function DraggableAmountSlider({
  value,
  min = 0,
  max,
  step = 100,
  color = '#0AD167',
  label,
  sublabel,
  valuePrefix = '',
  valueSuffix = '',
  formatValue,
  markerValue,
  markerLabel,
  showTicks = true,
  onChange,
  compact = false,
  presets,
}: {
  value: number;
  min?: number;
  max: number;
  step?: number;
  color?: string;
  label?: string;
  sublabel?: React.ReactNode;
  valuePrefix?: string;
  valueSuffix?: string;
  formatValue?: (v: number) => string;
  markerValue?: number;
  markerLabel?: string;
  showTicks?: boolean;
  onChange: (next: number) => void;
  compact?: boolean;
  presets?: Array<{ label: string; value: number }>;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const safeMax = Math.max(min + step, max);
  const clamped = Math.max(min, Math.min(safeMax, value));
  const pct = ((clamped - min) / (safeMax - min)) * 100;
  const markerPct =
    typeof markerValue === 'number' && markerValue > min
      ? Math.max(0, Math.min(100, ((markerValue - min) / (safeMax - min)) * 100))
      : null;

  const snapValue = (raw: number) => {
    const stepped = Math.round((raw - min) / step) * step + min;
    const rounded = step < 1 ? Math.round(stepped * 100) / 100 : Math.round(stepped);
    return Math.max(min, Math.min(safeMax, rounded));
  };

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onChange(snapValue(min + ratio * (safeMax - min)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setDragging(false);
    try {
      (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const mult = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(snapValue(clamped + step * mult));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(snapValue(clamped - step * mult));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(safeMax);
    }
  };

  const commitDraft = () => {
    const cleaned = draft.replace(/[,$\s€£৳₹]/g, '');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onChange(Math.max(min, parsed));
    }
    setEditing(false);
  };

  const formatted = formatValue
    ? formatValue(value)
    : `${valuePrefix}${step < 1 ? value.toFixed(1) : Math.round(value).toLocaleString()}${valueSuffix}`;

  const isOverMarker = typeof markerValue === 'number' && markerValue > 0 && value < markerValue;
  const activeColor = isOverMarker ? '#FF6B5B' : color;

  return (
    <div className="space-y-1.5 select-none">
      {(label || sublabel || !compact) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            {label && <span className="font-semibold truncate">{label}</span>}
            {sublabel}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {editing ? (
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitDraft}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitDraft();
                  if (e.key === 'Escape') setEditing(false);
                }}
                aria-label={`Edit ${label ?? 'amount'}`}
                className="w-24 rounded-lg border border-black/15 dark:border-white/25 bg-white dark:bg-[#0D1118] px-2 py-0.5 text-right text-xs font-bold tabular-nums focus:outline-none"
                style={{ borderColor: activeColor }}
              />
            ) : (
              <button
                type="button"
                title="Click to type an exact amount"
                onClick={() => {
                  setDraft(String(value));
                  setEditing(true);
                }}
                className="rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums transition-colors hover:bg-black/[0.06] dark:hover:bg-white/[0.09] cursor-text border border-transparent hover:border-black/10 dark:hover:border-white/15"
                style={{ color: activeColor }}
              >
                {formatted}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Draggable Track */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label ?? 'Amount slider'}
        aria-valuemin={min}
        aria-valuemax={safeMax}
        aria-valuenow={value}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`relative w-full flex items-center cursor-ew-resize touch-none group focus-visible:outline-none ${
          compact ? 'h-6' : 'h-7'
        }`}
      >
        {/* Background Rail */}
        <div
          className={`relative w-full rounded-full bg-black/[0.08] dark:bg-white/[0.1] overflow-visible ${
            compact ? 'h-2' : 'h-2.5'
          }`}
        >
          {/* Filled Track */}
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-[background-color] duration-150"
            style={{
              width: `${pct}%`,
              background: `linear-gradient(90deg, ${activeColor}99, ${activeColor})`,
              boxShadow: dragging ? `0 0 14px ${activeColor}80` : `0 0 6px ${activeColor}40`,
            }}
          />

          {/* Subtle Quarter Tick Marks */}
          {showTicks &&
            [25, 50, 75].map((t) => (
              <span
                key={t}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-1 w-1 rounded-full bg-white/40 dark:bg-white/25"
                style={{ left: `${t}%` }}
              />
            ))}

          {/* Optional Marker Notch (e.g. actual spent so far) */}
          {markerPct !== null && (
            <div
              aria-hidden="true"
              title={markerLabel}
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-10 flex flex-col items-center"
              style={{ left: `${markerPct}%` }}
            >
              <span className="h-4 w-[2.5px] rounded-full bg-slate-900 dark:bg-white shadow-sm" />
            </div>
          )}

          {/* Draggable Thumb */}
          <motion.div
            animate={{
              scale: dragging ? 1.28 : 1,
            }}
            transition={{ type: 'spring', stiffness: 480, damping: 26 }}
            style={{
              left: `${pct}%`,
              borderColor: activeColor,
              boxShadow: dragging
                ? `0 0 0 6px ${activeColor}2E, 0 4px 12px rgba(0,0,0,0.35)`
                : `0 2px 8px rgba(0,0,0,0.28)`,
            }}
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-white border-[2.5px] z-20 transition-shadow group-hover:scale-110 ${
              compact ? 'h-4 w-4' : 'h-4.5 w-4.5'
            }`}
          >
            {/* Floating Live Tooltip Bubble while Dragging */}
            {dragging && (
              <motion.div
                initial={{ opacity: 0, y: 4, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 rounded-lg bg-[#0F131A] text-white border border-white/15 px-2 py-0.5 text-[10.5px] font-bold tabular-nums whitespace-nowrap shadow-xl"
              >
                {formatted}
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Optional Quick Preset Chips */}
      {presets && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          {presets.map((p) => {
            const active = Math.abs(value - p.value) < step * 0.5;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange(Math.max(min, p.value))}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold tabular-nums transition-colors cursor-pointer ${
                  active
                    ? 'text-[#041D10]'
                    : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#525866] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white hover:bg-black/[0.08] dark:hover:bg-white/[0.11]'
                }`}
                style={active ? { backgroundColor: activeColor } : undefined}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
