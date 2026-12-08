import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Circle,
  Eraser,
  Highlighter,
  Minus,
  Pen,
  Redo2,
  Square,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';

type Tool = 'pen' | 'highlighter' | 'eraser' | 'line' | 'rect' | 'circle';

const COLORS = ['#F1F3F5', '#14161A', '#E5A235', '#4F86E8', '#5EA37A', '#E06C75', '#9C7AE8'];

interface SketchModalProps {
  isDark: boolean;
  onSave: (dataUrl: string, filename: string) => void;
  onClose: () => void;
}

export function SketchModal({ isDark, onSave, onClose }: SketchModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paperDark, setPaperDark] = useState(isDark);
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState(isDark ? '#F1F3F5' : '#14161A');
  const [size, setSize] = useState(3);
  const [history, setHistory] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  const drawingRef = useRef(false);
  const startRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const snapshotRef = useRef<ImageData | null>(null);

  const fillBackground = (ctx: CanvasRenderingContext2D, dark: boolean) => {
    ctx.save();
    ctx.fillStyle = dark ? '#11141B' : '#FCFBF8';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    // Subtle dot grid
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(20,22,26,0.07)';
    for (let x = 24; x < ctx.canvas.width; x += 24) {
      for (let y = 24; y < ctx.canvas.height; y += 24) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    fillBackground(ctx, paperDark);
    setHistory([canvas.toDataURL('image/png')]);
    setRedoStack([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    drawingRef.current = true;
    startRef.current = pt;

    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    } else {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = tool === 'highlighter' ? 0.28 : 1;
      ctx.strokeStyle =
        tool === 'eraser' ? (paperDark ? '#11141B' : '#FCFBF8') : color;
      ctx.lineWidth =
        tool === 'highlighter' ? size * 4.5 : tool === 'eraser' ? size * 5 : size;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getPoint(e);

    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      if (snapshotRef.current) ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (tool === 'line') {
        ctx.moveTo(startRef.current.x, startRef.current.y);
        ctx.lineTo(pt.x, pt.y);
      } else if (tool === 'rect') {
        ctx.strokeRect(
          startRef.current.x,
          startRef.current.y,
          pt.x - startRef.current.x,
          pt.y - startRef.current.y
        );
      } else {
        const rx = (pt.x - startRef.current.x) / 2;
        const ry = (pt.y - startRef.current.y) / 2;
        ctx.ellipse(
          startRef.current.x + rx,
          startRef.current.y + ry,
          Math.abs(rx),
          Math.abs(ry),
          0,
          0,
          Math.PI * 2
        );
      }
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    snapshotRef.current = null;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.globalAlpha = 1;
    const next = canvas.toDataURL('image/png');
    setHistory((prev) => [...prev.slice(-24), next]);
    setRedoStack([]);
  };

  const restoreDataUrl = (url: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  };

  const handleUndo = () => {
    if (history.length <= 1) return;
    const current = history[history.length - 1];
    const previous = history[history.length - 2];
    setHistory((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, current]);
    restoreDataUrl(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setHistory((prev) => [...prev, next]);
    restoreDataUrl(next);
  };

  const handleClear = (darkOverride?: boolean) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const targetDark = darkOverride ?? paperDark;
    fillBackground(ctx, targetDark);
    setHistory((prev) => [...prev.slice(-24), canvas.toDataURL('image/png')]);
    setRedoStack([]);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    onSave(canvas.toDataURL('image/png'), `sketch-${stamp}.png`);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Pen className="h-4 w-4 text-[#E5A235]" />
            <h3
              className="text-sm font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Freehand Sketch Pad
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'pen' as Tool, icon: Pen, label: 'Pen' },
                { id: 'highlighter' as Tool, icon: Highlighter, label: 'Highlighter' },
                { id: 'eraser' as Tool, icon: Eraser, label: 'Eraser' },
                { id: 'line' as Tool, icon: Minus, label: 'Line' },
                { id: 'rect' as Tool, icon: Square, label: 'Rectangle' },
                { id: 'circle' as Tool, icon: Circle, label: 'Ellipse' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.label}
                onClick={() => setTool(t.id)}
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  tool === t.id
                    ? 'bg-[#E5A235] text-[#171208]'
                    : 'hover:bg-black/6 dark:hover:bg-white/10'
                }`}
              >
                <t.icon className="h-3.5 w-3.5" />
              </button>
            ))}

            <span className="mx-1 h-4 w-px bg-black/15 dark:bg-white/15" />

            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                onClick={() => {
                  setColor(c);
                  if (tool === 'eraser') setTool('pen');
                }}
                className={`h-5 w-5 rounded-full border border-black/20 dark:border-white/25 cursor-pointer ${
                  color === c && tool !== 'eraser' ? 'ring-2 ring-[#E5A235] scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}

            <span className="mx-1 h-4 w-px bg-black/15 dark:bg-white/15" />

            <input
              type="range"
              min={1}
              max={14}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              title={`Stroke size: ${size}px`}
              className="w-16 accent-[#E5A235] cursor-pointer"
            />

            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length <= 1}
              title="Undo"
              className="p-1.5 rounded-lg hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Redo"
              className="p-1.5 rounded-lg hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleClear()}
              title="Clear canvas"
              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-500 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sketch pad"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 bg-black/[0.04] dark:bg-black/30">
          <canvas
            ref={canvasRef}
            width={1120}
            height={580}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="w-full h-[380px] sm:h-[440px] rounded-xl border border-black/12 dark:border-white/12 touch-none cursor-crosshair shadow-inner"
          />
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-black/8 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              const next = !paperDark;
              setPaperDark(next);
              setColor(next ? '#F1F3F5' : '#14161A');
              handleClear(next);
            }}
            className="text-xs text-[#6B7280] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white cursor-pointer"
          >
            Switch to {paperDark ? 'light' : 'dark'} paper (clears)
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
            >
              Embed Sketch into Note
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
