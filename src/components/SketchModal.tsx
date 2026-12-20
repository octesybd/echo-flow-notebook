import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Circle,
  Eraser,
  Highlighter,
  Minus,
  Moon,
  Pen,
  Redo2,
  Square,
  Sun,
  Trash2,
  Type,
  Undo2,
  X,
} from "lucide-react";

type Tool =
  | "pen"
  | "highlighter"
  | "eraser"
  | "line"
  | "arrow"
  | "rect"
  | "circle"
  | "text";

const COLORS = [
  "#F1F3F5",
  "#14161A",
  "#E5A235",
  "#4F86E8",
  "#5EA37A",
  "#E06C75",
  "#9C7AE8",
];

interface SketchModalProps {
  isDark: boolean;
  onSave: (dataUrl: string, filename: string) => void;
  onClose: () => void;
}

const WIDTH = 1120;
const HEIGHT = 580;

export function SketchModal({ isDark, onSave, onClose }: SketchModalProps) {
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement>(null);
  const [paperDark, setPaperDark] = useState(isDark);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(isDark ? "#F1F3F5" : "#14161A");
  const [size, setSize] = useState(3);
  const [history, setHistory] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [pendingText, setPendingText] = useState<{
    x: number;
    y: number;
    value: string;
  } | null>(null);

  const drawingRef = useRef(false);
  const startRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastMidRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastPtRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const snapshotRef = useRef<ImageData | null>(null);

  const drawPaperBackground = (dark: boolean) => {
    const canvas = bgCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.save();
    ctx.fillStyle = dark ? "#11141B" : "#FCFBF8";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = dark ? "rgba(255,255,255,0.065)" : "rgba(20,22,26,0.075)";
    for (let x = 24; x < WIDTH; x += 24) {
      for (let y = 24; y < HEIGHT; y += 24) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
    ctx.restore();
  };

  useEffect(() => {
    drawPaperBackground(paperDark);
    const ink = inkCanvasRef.current;
    if (ink) {
      setHistory([ink.toDataURL("image/png")]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    drawPaperBackground(paperDark);
  }, [paperDark]);

  // Auto-invert monochrome strokes (#F1F3F5 <-> #14161A) when switching paper polarity so artwork stays crisp
  const invertMonochromeInk = (toDark: boolean) => {
    const ink = inkCanvasRef.current;
    const ctx = ink?.getContext("2d");
    if (!ink || !ctx) return;
    const img = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 20) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      // Only invert low-saturation neutral ink (keeps amber/blue/emerald colors intact)
      if (spread < 28) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (toDark && lum < 80) {
          data[i] = 241;
          data[i + 1] = 243;
          data[i + 2] = 245;
        } else if (!toDark && lum > 195) {
          data[i] = 20;
          data[i + 1] = 22;
          data[i + 2] = 26;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    setHistory((prev) => [...prev.slice(-24), ink.toDataURL("image/png")]);
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = inkCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * HEIGHT,
      pressure:
        e.pressure && e.pressure > 0
          ? Math.max(0.45, Math.min(1.9, e.pressure * 1.45))
          : 1,
    };
  };

  const pushSnapshot = () => {
    const ink = inkCanvasRef.current;
    if (!ink) return;
    const next = ink.toDataURL("image/png");
    setHistory((prev) => [...prev.slice(-24), next]);
    setRedoStack([]);
  };

  const drawArrowHead = (
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    headLen: number,
  ) => {
    const angle = Math.atan2(toY - fromY, toX - fromX);
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(
      toX - headLen * Math.cos(angle - Math.PI / 6),
      toY - headLen * Math.sin(angle - Math.PI / 6),
    );
    ctx.moveTo(toX, toY);
    ctx.lineTo(
      toX - headLen * Math.cos(angle + Math.PI / 6),
      toY - headLen * Math.sin(angle + Math.PI / 6),
    );
    ctx.stroke();
  };

  const commitText = () => {
    if (!pendingText || !pendingText.value.trim()) {
      setPendingText(null);
      return;
    }
    const ctx = inkCanvasRef.current?.getContext("2d");
    if (ctx) {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = color;
      ctx.font = `600 ${Math.max(16, size * 6)}px system-ui, -apple-system, sans-serif`;
      ctx.textBaseline = "top";
      ctx.fillText(pendingText.value.trim(), pendingText.x, pendingText.y);
      ctx.restore();
      pushSnapshot();
    }
    setPendingText(null);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = inkCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const pt = getPoint(e);
    if (tool === "text") {
      if (pendingText) commitText();
      setPendingText({ x: pt.x, y: pt.y, value: "" });
      return;
    }
    if (pendingText) commitText();

    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    startRef.current = { x: pt.x, y: pt.y };
    lastPtRef.current = { x: pt.x, y: pt.y };
    lastMidRef.current = { x: pt.x, y: pt.y };

    if (
      tool === "line" ||
      tool === "arrow" ||
      tool === "rect" ||
      tool === "circle"
    ) {
      snapshotRef.current = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    } else {
      ctx.save();
      ctx.globalCompositeOperation =
        tool === "eraser" ? "destination-out" : "source-over";
      ctx.beginPath();
      ctx.arc(
        pt.x,
        pt.y,
        (tool === "eraser" ? size * 2.5 : size * pt.pressure) / 2,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = tool === "eraser" ? "#000" : color;
      ctx.globalAlpha = tool === "highlighter" ? 0.28 : 1;
      ctx.fill();
      ctx.restore();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = inkCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const pt = getPoint(e);

    if (
      tool === "line" ||
      tool === "arrow" ||
      tool === "rect" ||
      tool === "circle"
    ) {
      if (snapshotRef.current) ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      if (tool === "line" || tool === "arrow") {
        ctx.moveTo(startRef.current.x, startRef.current.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        if (tool === "arrow") {
          drawArrowHead(
            ctx,
            startRef.current.x,
            startRef.current.y,
            pt.x,
            pt.y,
            Math.max(14, size * 4),
          );
        }
      } else if (tool === "rect") {
        ctx.strokeRect(
          startRef.current.x,
          startRef.current.y,
          pt.x - startRef.current.x,
          pt.y - startRef.current.y,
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
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Quadratic Bezier midpoint smoothing + pressure modulation
      const midX = (lastPtRef.current.x + pt.x) / 2;
      const midY = (lastPtRef.current.y + pt.y) / 2;
      ctx.save();
      ctx.globalCompositeOperation =
        tool === "eraser" ? "destination-out" : "source-over";
      ctx.globalAlpha = tool === "highlighter" ? 0.14 : 1;
      ctx.strokeStyle = tool === "eraser" ? "#000" : color;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth =
        tool === "highlighter"
          ? size * 4.6
          : tool === "eraser"
            ? size * 5.2
            : Math.max(1, size * pt.pressure);
      ctx.beginPath();
      ctx.moveTo(lastMidRef.current.x, lastMidRef.current.y);
      ctx.quadraticCurveTo(
        lastPtRef.current.x,
        lastPtRef.current.y,
        midX,
        midY,
      );
      ctx.stroke();
      ctx.restore();
      lastPtRef.current = { x: pt.x, y: pt.y };
      lastMidRef.current = { x: midX, y: midY };
    }
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    snapshotRef.current = null;
    pushSnapshot();
  };

  const restoreDataUrl = (url: string) => {
    const ink = inkCanvasRef.current;
    const ctx = ink?.getContext("2d");
    if (!ink || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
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

  const handleClear = () => {
    const ink = inkCanvasRef.current;
    const ctx = ink?.getContext("2d");
    if (!ink || !ctx) return;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    setPendingText(null);
    pushSnapshot();
  };

  const handleSave = () => {
    if (pendingText) commitText();
    const bg = bgCanvasRef.current;
    const ink = inkCanvasRef.current;
    if (!bg || !ink) return;
    const out = document.createElement("canvas");
    out.width = WIDTH;
    out.height = HEIGHT;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(bg, 0, 0);
    ctx.drawImage(ink, 0, 0);
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    onSave(out.toDataURL("image/png"), `sketch-${stamp}.png`);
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
              style={{ fontFamily: "var(--font-display)" }}
            >
              Ink Studio &amp; Shapes
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: "pen" as Tool, icon: Pen, label: "Pressure Pen" },
                {
                  id: "highlighter" as Tool,
                  icon: Highlighter,
                  label: "Highlighter",
                },
                { id: "eraser" as Tool, icon: Eraser, label: "Eraser" },
                { id: "line" as Tool, icon: Minus, label: "Straight Line" },
                { id: "arrow" as Tool, icon: ArrowUpRight, label: "Arrow" },
                { id: "rect" as Tool, icon: Square, label: "Rectangle" },
                { id: "circle" as Tool, icon: Circle, label: "Ellipse" },
                { id: "text" as Tool, icon: Type, label: "Text Label" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.label}
                onClick={() => setTool(t.id)}
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  tool === t.id
                    ? "bg-[#E5A235] text-[#171208]"
                    : "hover:bg-black/6 dark:hover:bg-white/10"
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
                  if (tool === "eraser") setTool("pen");
                }}
                className={`h-5 w-5 rounded-full border border-black/20 dark:border-white/25 cursor-pointer ${
                  color === c && tool !== "eraser"
                    ? "ring-2 ring-[#E5A235] scale-110"
                    : ""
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
              onClick={handleClear}
              title="Clear ink layer"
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
          <div className="relative w-full h-[380px] sm:h-[440px] rounded-xl border border-black/12 dark:border-white/12 overflow-hidden shadow-inner">
            <canvas
              ref={bgCanvasRef}
              width={WIDTH}
              height={HEIGHT}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            <canvas
              ref={inkCanvasRef}
              width={WIDTH}
              height={HEIGHT}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              className={`absolute inset-0 w-full h-full touch-none ${
                tool === "text" ? "cursor-text" : "cursor-crosshair"
              }`}
            />
            {pendingText && (
              <input
                type="text"
                autoFocus
                value={pendingText.value}
                onChange={(e) =>
                  setPendingText({ ...pendingText, value: e.target.value })
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitText();
                  if (e.key === "Escape") setPendingText(null);
                }}
                onBlur={commitText}
                placeholder="Type label + Enter"
                className="absolute px-2 py-0.5 rounded bg-black/40 text-white text-sm border border-[#E5A235] focus:outline-none min-w-[140px]"
                style={{
                  left: `${(pendingText.x / WIDTH) * 100}%`,
                  top: `${(pendingText.y / HEIGHT) * 100}%`,
                }}
              />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-black/8 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              const next = !paperDark;
              setPaperDark(next);
              setColor(next ? "#F1F3F5" : "#14161A");
              invertMonochromeInk(next);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white cursor-pointer"
          >
            {paperDark ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            <span>
              Switch to {paperDark ? "light" : "dark"} paper (auto-inverts ink)
            </span>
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
