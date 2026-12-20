import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CheckSquare,
  Download,
  Eraser,
  FileText,
  Hand,
  Link2,
  MousePointer2,
  PenTool,
  Plus,
  StickyNote,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import type {
  CanvasBoard,
  CanvasConnector,
  CanvasInkStroke,
  CanvasNodeItem,
  Note,
} from '../types';

interface EchoCanvasProps {
  boards: CanvasBoard[];
  notes: Note[];
  isDark: boolean;
  onSaveBoard: (board: CanvasBoard) => void;
  onDeleteBoard: (id: string) => void;
  onOpenNote?: (note: Note) => void;
}

type CanvasTool = 'select' | 'pan' | 'ink' | 'connect' | 'eraser';

const STICKY_COLORS = [
  '#E5A235',
  '#5EA37A',
  '#4F86E8',
  '#E06C75',
  '#9B7BF7',
  '#2BB0A6',
];

function createEmptyBoard(name = 'Untitled Board'): CanvasBoard {
  return {
    id: `canvas-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    nodes: [
      {
        id: `node-welcome-${Date.now()}`,
        kind: 'sticky',
        x: 120,
        y: 120,
        w: 220,
        h: 138,
        title: 'EchoCanvas',
        body: 'Drag cards, link ideas with arrows, sketch freely, or drop live notes onto this board.',
        color: '#E5A235',
      },
    ],
    connectors: [],
    strokes: [],
    updatedAt: Date.now(),
  };
}

function getNodeCenter(node: CanvasNodeItem) {
  return { x: node.x + node.w / 2, y: node.y + node.h / 2 };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(229,162,53,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const EchoCanvas: React.FC<EchoCanvasProps> = ({
  boards,
  notes,
  isDark,
  onSaveBoard,
  onDeleteBoard,
  onOpenNote,
}) => {
  const [activeBoardId, setActiveBoardId] = useState<string>(() => boards[0]?.id ?? '');
  const [localBoard, setLocalBoard] = useState<CanvasBoard | null>(() => boards[0] ?? null);
  const [tool, setTool] = useState<CanvasTool>('select');
  const [inkColor, setInkColor] = useState<string>('#E5A235');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [showNotePicker, setShowNotePicker] = useState(false);
  const [noteQuery, setNoteQuery] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  // Camera transform
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);

  // Drag / drawing refs
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<
    | { type: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | { type: 'node'; nodeId: string; startX: number; startY: number; origX: number; origY: number }
    | { type: 'ink'; strokeId: string }
    | null
  >(null);
  const saveTimerRef = useRef<number | null>(null);
  const [activeStroke, setActiveStroke] = useState<CanvasInkStroke | null>(null);

  // Keep synced with incoming boards prop
  useEffect(() => {
    if (boards.length === 0) {
      const initial = createEmptyBoard('Main Idea Board');
      setActiveBoardId(initial.id);
      setLocalBoard(initial);
      onSaveBoard(initial);
      return;
    }
    const found = boards.find((b) => b.id === activeBoardId);
    if (!found) {
      setActiveBoardId(boards[0].id);
      setLocalBoard(boards[0]);
    } else if (!dragStateRef.current) {
      setLocalBoard((prev) => (prev && prev.id === found.id && prev.updatedAt >= found.updatedAt ? prev : found));
    }
  }, [boards, activeBoardId, onSaveBoard]);

  const scheduleSave = useCallback(
    (next: CanvasBoard) => {
      setLocalBoard(next);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        onSaveBoard(next);
      }, 240);
    },
    [onSaveBoard]
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const updateBoard = useCallback(
    (updater: (prev: CanvasBoard) => CanvasBoard) => {
      setLocalBoard((prev) => {
        if (!prev) return prev;
        const next = { ...updater(prev), updatedAt: Date.now() };
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          onSaveBoard(next);
        }, 240);
        return next;
      });
    },
    [onSaveBoard]
  );

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan.x, pan.y, zoom]
  );

  const addNode = (kind: CanvasNodeItem['kind'], extra?: Partial<CanvasNodeItem>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const cx = rect ? (rect.width / 2 - pan.x) / zoom : 240;
    const cy = rect ? (rect.height / 2 - pan.y) / zoom : 180;
    const jitter = (Math.random() - 0.5) * 60;
    const color =
      extra?.color ??
      STICKY_COLORS[(localBoard?.nodes.length ?? 0) % STICKY_COLORS.length];

    const newNode: CanvasNodeItem = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      x: Math.round(cx - 110 + jitter),
      y: Math.round(cy - 65 + jitter),
      w: kind === 'note' ? 250 : kind === 'task' ? 230 : 210,
      h: kind === 'note' ? 148 : kind === 'task' ? 76 : 132,
      title:
        extra?.title ??
        (kind === 'task' ? 'New Task' : kind === 'note' ? 'Linked Note' : 'Quick Idea'),
      body: extra?.body ?? (kind === 'sticky' ? '' : ''),
      color,
      noteId: extra?.noteId,
      checked: kind === 'task' ? false : undefined,
    };

    updateBoard((prev) => ({
      ...prev,
      nodes: [...prev.nodes, newNode],
    }));
    setSelectedNodeId(newNode.id);
    setTool('select');
  };

  const handleDeleteNode = (nodeId: string) => {
    updateBoard((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== nodeId),
      connectors: prev.connectors.filter((c) => c.fromId !== nodeId && c.toId !== nodeId),
    }));
    if (selectedNodeId === nodeId) setSelectedNodeId(null);
    if (connectFromId === nodeId) setConnectFromId(null);
  };

  const handleDeleteConnector = (connectorId: string) => {
    updateBoard((prev) => ({
      ...prev,
      connectors: prev.connectors.filter((c) => c.id !== connectorId),
    }));
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-canvas-node]') || target.closest('[data-canvas-ui]')) return;

    if (tool === 'ink') {
      const pt = clientToWorld(e.clientX, e.clientY);
      const stroke: CanvasInkStroke = {
        id: `str-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        color: inkColor,
        width: 3,
        points: [pt],
      };
      setActiveStroke(stroke);
      dragStateRef.current = { type: 'ink', strokeId: stroke.id };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    if (tool === 'pan' || e.button === 1 || tool === 'select') {
      setSelectedNodeId(null);
      if (tool === 'connect') setConnectFromId(null);
      dragStateRef.current = {
        type: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds) return;

    if (ds.type === 'pan') {
      setPan({
        x: ds.origPanX + (e.clientX - ds.startX),
        y: ds.origPanY + (e.clientY - ds.startY),
      });
      return;
    }

    if (ds.type === 'ink') {
      const pt = clientToWorld(e.clientX, e.clientY);
      setActiveStroke((prev) =>
        prev ? { ...prev, points: [...prev.points, pt] } : prev
      );
      return;
    }

    if (ds.type === 'node') {
      const dx = (e.clientX - ds.startX) / zoom;
      const dy = (e.clientY - ds.startY) / zoom;
      setLocalBoard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          nodes: prev.nodes.map((n) =>
            n.id === ds.nodeId
              ? { ...n, x: Math.round(ds.origX + dx), y: Math.round(ds.origY + dy) }
              : n
          ),
          updatedAt: Date.now(),
        };
      });
    }
  };

  const handleStagePointerUp = () => {
    const ds = dragStateRef.current;
    if (!ds) return;
    dragStateRef.current = null;

    if (ds.type === 'ink' && activeStroke) {
      if (activeStroke.points.length > 1) {
        updateBoard((prev) => ({
          ...prev,
          strokes: [...prev.strokes, activeStroke],
        }));
      }
      setActiveStroke(null);
      return;
    }

    if (ds.type === 'node' && localBoard) {
      scheduleSave({ ...localBoard, updatedAt: Date.now() });
    }
  };

  const handleStageDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-canvas-node]') || target.closest('[data-canvas-ui]')) return;
    if (tool !== 'select') return;
    const pt = clientToWorld(e.clientX, e.clientY);
    const newNode: CanvasNodeItem = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'sticky',
      x: Math.round(pt.x - 105),
      y: Math.round(pt.y - 60),
      w: 210,
      h: 132,
      title: 'New Idea',
      body: '',
      color: STICKY_COLORS[(localBoard?.nodes.length ?? 0) % STICKY_COLORS.length],
    };
    updateBoard((prev) => ({ ...prev, nodes: [...prev.nodes, newNode] }));
    setSelectedNodeId(newNode.id);
  };

  const handleNodePointerDown = (e: React.PointerEvent, node: CanvasNodeItem) => {
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, button')) return;
    e.stopPropagation();

    if (tool === 'eraser') {
      handleDeleteNode(node.id);
      return;
    }

    if (tool === 'connect') {
      if (!connectFromId) {
        setConnectFromId(node.id);
      } else if (connectFromId !== node.id) {
        const exists = localBoard?.connectors.some(
          (c) =>
            (c.fromId === connectFromId && c.toId === node.id) ||
            (c.fromId === node.id && c.toId === connectFromId)
        );
        if (!exists) {
          const conn: CanvasConnector = {
            id: `conn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            fromId: connectFromId,
            toId: node.id,
            color: inkColor,
          };
          updateBoard((prev) => ({
            ...prev,
            connectors: [...prev.connectors, conn],
          }));
        }
        setConnectFromId(null);
      } else {
        setConnectFromId(null);
      }
      return;
    }

    setSelectedNodeId(node.id);
    dragStateRef.current = {
      type: 'node',
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
    stageRef.current?.setPointerCapture(e.pointerId);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      const nextZoom = Math.max(0.35, Math.min(2.2, zoom * factor));
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const wx = (mx - pan.x) / zoom;
      const wy = (my - pan.y) / zoom;
      setZoom(nextZoom);
      setPan({ x: mx - wx * nextZoom, y: my - wy * nextZoom });
    }
  };

  const handleExportPng = () => {
    if (!localBoard) return;
    const nodes = localBoard.nodes;
    const strokes = localBoard.strokes;
    let minX = 0;
    let minY = 0;
    let maxX = 1000;
    let maxY = 640;

    if (nodes.length > 0 || strokes.length > 0) {
      minX = Infinity;
      minY = Infinity;
      maxX = -Infinity;
      maxY = -Infinity;
      for (const n of nodes) {
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + n.w);
        maxY = Math.max(maxY, n.y + n.h);
      }
      for (const s of strokes) {
        for (const p of s.points) {
          minX = Math.min(minX, p.x);
          minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x);
          maxY = Math.max(maxY, p.y);
        }
      }
      minX -= 60;
      minY -= 60;
      maxX += 60;
      maxY += 60;
    }

    const width = Math.max(600, Math.min(3200, Math.round(maxX - minX)));
    const height = Math.max(400, Math.min(2400, Math.round(maxY - minY)));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#0B0D10' : '#F8F6F1';
    ctx.fillRect(0, 0, width, height);

    // Connectors
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));
    for (const c of localBoard.connectors) {
      const a = nodeMap.get(c.fromId);
      const b = nodeMap.get(c.toId);
      if (!a || !b) continue;
      const ca = getNodeCenter(a);
      const cb = getNodeCenter(b);
      ctx.strokeStyle = c.color ?? '#E5A235';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ca.x - minX, ca.y - minY);
      ctx.lineTo(cb.x - minX, cb.y - minY);
      ctx.stroke();
    }

    // Strokes
    for (const s of strokes) {
      if (s.points.length < 2) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(s.points[0].x - minX, s.points[0].y - minY);
      for (let i = 1; i < s.points.length; i += 1) {
        ctx.lineTo(s.points[i].x - minX, s.points[i].y - minY);
      }
      ctx.stroke();
    }

    // Nodes
    for (const n of nodes) {
      const nx = n.x - minX;
      const ny = n.y - minY;
      ctx.fillStyle = isDark ? '#161A22' : '#FFFFFF';
      ctx.strokeStyle = n.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(nx, ny, n.w, n.h, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isDark ? '#F3F4F6' : '#181A1F';
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillText(n.title.slice(0, 28), nx + 14, ny + 26);

      ctx.fillStyle = isDark ? '#A5AAB4' : '#555A66';
      ctx.font = '12px system-ui, sans-serif';
      const lines = (n.body || '').split('\n').slice(0, 4);
      lines.forEach((ln, idx) => {
        ctx.fillText(ln.slice(0, 32), nx + 14, ny + 48 + idx * 18);
      });
    }

    const link = document.createElement('a');
    link.download = `${localBoard.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'echocanvas'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCreateBoard = () => {
    const next = createEmptyBoard(`Board ${boards.length + 1}`);
    setActiveBoardId(next.id);
    setLocalBoard(next);
    setPan({ x: 0, y: 0 });
    setZoom(1);
    onSaveBoard(next);
  };

  const handleDeleteCurrentBoard = () => {
    if (!localBoard) return;
    if (boards.length <= 1) {
      const fresh = createEmptyBoard('Main Idea Board');
      onDeleteBoard(localBoard.id);
      setActiveBoardId(fresh.id);
      setLocalBoard(fresh);
      onSaveBoard(fresh);
      return;
    }
    const next = boards.find((b) => b.id !== localBoard.id);
    onDeleteBoard(localBoard.id);
    if (next) {
      setActiveBoardId(next.id);
      setLocalBoard(next);
    }
  };

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    return notes
      .filter((n) => !n.deletedAt && !n.archived)
      .filter((n) =>
        !q
          ? true
          : n.title.toLowerCase().includes(q) ||
            n.category.toLowerCase().includes(q) ||
            n.tags.some((t) => t.toLowerCase().includes(q))
      )
      .slice(0, 12);
  }, [notes, noteQuery]);

  const nodeMap = useMemo(() => {
    return new Map((localBoard?.nodes ?? []).map((n) => [n.id, n]));
  }, [localBoard?.nodes]);

  const renderStrokePath = (stroke: CanvasInkStroke) => {
    if (stroke.points.length < 2) return '';
    let d = `M ${stroke.points[0].x} ${stroke.points[0].y}`;
    for (let i = 1; i < stroke.points.length; i += 1) {
      d += ` L ${stroke.points[i].x} ${stroke.points[i].y}`;
    }
    return d;
  };

  const dotColor = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(24,26,31,0.11)';
  const surfaceBg = isDark ? 'bg-[#0B0D10]' : 'bg-[#F8F6F1]';
  const toolbarBg = isDark
    ? 'bg-[#12151B]/95 border-white/10 text-neutral-100'
    : 'bg-white/95 border-black/10 text-neutral-900';

  return (
    <div className={`relative flex flex-col w-full h-[calc(100vh-190px)] min-h-[520px] rounded-2xl border overflow-hidden ${isDark ? 'border-white/10 bg-[#0B0D10]' : 'border-black/10 bg-[#F8F6F1]'}`}>
      {/* Top Board Bar */}
      <div className={`flex items-center justify-between gap-2 px-3 py-2 border-b overflow-x-auto ${toolbarBg}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          {boards.map((b) => {
            const active = b.id === localBoard?.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setActiveBoardId(b.id);
                  setLocalBoard(b);
                  setSelectedNodeId(null);
                  setConnectFromId(null);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-amber-500/20 text-amber-500'
                    : isDark
                    ? 'text-neutral-400 hover:text-neutral-100 hover:bg-white/5'
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-black/5'
                }`}
              >
                {b.name}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleCreateBoard}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs whitespace-nowrap transition-colors ${
              isDark ? 'text-neutral-400 hover:bg-white/5 hover:text-neutral-100' : 'text-neutral-600 hover:bg-black/5 hover:text-neutral-900'
            }`}
            title="New spatial board"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {renaming && localBoard ? (
            <input
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => {
                if (nameDraft.trim()) updateBoard((prev) => ({ ...prev, name: nameDraft.trim() }));
                setRenaming(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (nameDraft.trim()) updateBoard((prev) => ({ ...prev, name: nameDraft.trim() }));
                  setRenaming(false);
                }
              }}
              className={`px-2 py-1 text-xs rounded-lg border outline-none ${isDark ? 'bg-[#0B0D10] border-white/15 text-neutral-100' : 'bg-white border-black/15 text-neutral-900'}`}
            />
          ) : (
            localBoard && (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(localBoard.name);
                  setRenaming(true);
                }}
                className={`px-2 py-1 rounded-lg text-xs whitespace-nowrap ${isDark ? 'text-neutral-400 hover:text-neutral-100' : 'text-neutral-600 hover:text-neutral-900'}`}
                title="Rename board"
              >
                Rename
              </button>
            )
          )}
          <button
            type="button"
            onClick={handleExportPng}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
              isDark ? 'bg-white/5 hover:bg-white/10 text-neutral-200' : 'bg-black/5 hover:bg-black/10 text-neutral-800'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PNG</span>
          </button>
          <button
            type="button"
            onClick={handleDeleteCurrentBoard}
            className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10' : 'text-neutral-500 hover:text-rose-600 hover:bg-rose-500/10'}`}
            title="Delete board"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Infinite Canvas Viewport */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onDoubleClick={handleStageDoubleClick}
        onWheel={handleWheel}
        className={`relative flex-1 overflow-hidden select-none touch-none ${surfaceBg} ${
          tool === 'pan'
            ? 'cursor-grab active:cursor-grabbing'
            : tool === 'ink'
            ? 'cursor-crosshair'
            : tool === 'connect'
            ? 'cursor-cell'
            : tool === 'eraser'
            ? 'cursor-not-allowed'
            : 'cursor-default'
        }`}
        style={{
          backgroundImage: `radial-gradient(${dotColor} ${Math.max(1, 1.2 * zoom)}px, transparent 0)`,
          backgroundSize: `${26 * zoom}px ${26 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        {/* World Transform Layer */}
        <div
          className="absolute inset-0 origin-top-left"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          {/* Connectors & Ink SVG Layer */}
          <svg
            className="absolute overflow-visible pointer-events-none"
            width="1"
            height="1"
          >
            <defs>
              <marker
                id="echo-canvas-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#E5A235" />
              </marker>
            </defs>

            {localBoard?.connectors.map((c) => {
              const a = nodeMap.get(c.fromId);
              const b = nodeMap.get(c.toId);
              if (!a || !b) return null;
              const ca = getNodeCenter(a);
              const cb = getNodeCenter(b);
              const midX = (ca.x + cb.x) / 2;
              const midY = (ca.y + cb.y) / 2;
              return (
                <g key={c.id} className="pointer-events-auto">
                  <line
                    x1={ca.x}
                    y1={ca.y}
                    x2={cb.x}
                    y2={cb.y}
                    stroke={c.color ?? '#E5A235'}
                    strokeWidth={2.5}
                    strokeOpacity={0.85}
                    markerEnd="url(#echo-canvas-arrow)"
                    className={tool === 'eraser' ? 'cursor-pointer' : ''}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (tool === 'eraser') handleDeleteConnector(c.id);
                    }}
                  />
                  {tool === 'eraser' && (
                    <circle
                      cx={midX}
                      cy={midY}
                      r={7}
                      fill="#E06C75"
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteConnector(c.id);
                      }}
                    />
                  )}
                </g>
              );
            })}

            {localBoard?.strokes.map((s) => (
              <path
                key={s.id}
                d={renderStrokePath(s)}
                stroke={s.color}
                strokeWidth={s.width}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={tool === 'eraser' ? 'pointer-events-auto cursor-pointer' : ''}
                onClick={(e) => {
                  e.stopPropagation();
                  if (tool === 'eraser') {
                    updateBoard((prev) => ({
                      ...prev,
                      strokes: prev.strokes.filter((item) => item.id !== s.id),
                    }));
                  }
                }}
              />
            ))}

            {activeStroke && (
              <path
                d={renderStrokePath(activeStroke)}
                stroke={activeStroke.color}
                strokeWidth={activeStroke.width}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Nodes Layer */}
          {localBoard?.nodes.map((node) => {
            const isSelected = selectedNodeId === node.id;
            const isConnectingSource = connectFromId === node.id;
            const linkedNote = node.noteId ? notes.find((n) => n.id === node.noteId) : undefined;

            return (
              <div
                key={node.id}
                data-canvas-node
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                style={{
                  left: node.x,
                  top: node.y,
                  width: node.w,
                  minHeight: node.h,
                  borderColor: isConnectingSource
                    ? '#5EA37A'
                    : isSelected
                    ? node.color
                    : hexToRgba(node.color, isDark ? 0.55 : 0.45),
                  backgroundColor: isDark
                    ? node.kind === 'sticky'
                      ? '#151820'
                      : '#12151B'
                    : '#FFFFFF',
                }}
                className={`absolute rounded-2xl border transition-shadow ${
                  isSelected
                    ? 'shadow-xl ring-1 ring-amber-500/30'
                    : 'shadow-md'
                }`}
              >
                {/* Top accent bar */}
                <div
                  className="h-1.5 w-full rounded-t-2xl"
                  style={{ backgroundColor: node.color }}
                />

                <div className="p-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      {node.kind === 'task' && (
                        <input
                          type="checkbox"
                          checked={Boolean(node.checked)}
                          onChange={(e) =>
                            updateBoard((prev) => ({
                              ...prev,
                              nodes: prev.nodes.map((n) =>
                                n.id === node.id ? { ...n, checked: e.target.checked } : n
                              ),
                            }))
                          }
                          className="accent-amber-500 shrink-0"
                        />
                      )}
                      {node.kind === 'note' && <FileText className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      <input
                        value={node.title}
                        onChange={(e) =>
                          updateBoard((prev) => ({
                            ...prev,
                            nodes: prev.nodes.map((n) =>
                              n.id === node.id ? { ...n, title: e.target.value } : n
                            ),
                          }))
                        }
                        className={`w-full bg-transparent text-xs font-semibold outline-none truncate ${
                          node.checked ? 'line-through opacity-50' : ''
                        } ${isDark ? 'text-neutral-100' : 'text-neutral-900'}`}
                      />
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {linkedNote && onOpenNote && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenNote(linkedNote);
                          }}
                          className="p-1 rounded-md text-amber-500 hover:bg-amber-500/15"
                          title="Open note"
                        >
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNode(node.id);
                        }}
                        className={`p-1 rounded-md opacity-60 hover:opacity-100 ${
                          isDark ? 'text-neutral-400 hover:text-rose-400' : 'text-neutral-500 hover:text-rose-600'
                        }`}
                        title="Remove card"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {node.kind !== 'task' && (
                    <textarea
                      value={node.body}
                      onChange={(e) =>
                        updateBoard((prev) => ({
                          ...prev,
                          nodes: prev.nodes.map((n) =>
                            n.id === node.id ? { ...n, body: e.target.value } : n
                          ),
                        }))
                      }
                      placeholder={
                        node.kind === 'note'
                          ? 'Linked note excerpt...'
                          : 'Write a quick thought...'
                      }
                      rows={3}
                      className={`w-full bg-transparent text-[11.5px] leading-relaxed outline-none resize-none ${
                        isDark ? 'text-neutral-300 placeholder:text-neutral-600' : 'text-neutral-600 placeholder:text-neutral-400'
                      }`}
                    />
                  )}

                  {node.kind === 'sticky' && isSelected && (
                    <div className="flex items-center gap-1 pt-1 border-t border-white/5">
                      {STICKY_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateBoard((prev) => ({
                              ...prev,
                              nodes: prev.nodes.map((n) =>
                                n.id === node.id ? { ...n, color: hex } : n
                              ),
                            }));
                          }}
                          style={{ backgroundColor: hex }}
                          className={`w-3.5 h-3.5 rounded-full transition-transform ${
                            node.color === hex ? 'scale-125 ring-1 ring-white/80' : 'opacity-75'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Floating Hint for Connect Mode */}
        {tool === 'connect' && (
          <div
            data-canvas-ui
            className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-500/20 text-amber-400 backdrop-blur-md border border-amber-500/30"
          >
            {connectFromId
              ? 'Now click a second card to complete the arrow'
              : 'Click a card to start an arrow connector'}
          </div>
        )}

        {/* Note Picker Popover */}
        {showNotePicker && (
          <div
            data-canvas-ui
            className={`absolute bottom-16 left-1/2 -translate-x-1/2 w-72 rounded-2xl border p-3 shadow-2xl z-30 ${toolbarBg}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold">Drop Note on Canvas</span>
              <button
                type="button"
                onClick={() => setShowNotePicker(false)}
                className="text-xs opacity-60 hover:opacity-100"
              >
                Close
              </button>
            </div>
            <input
              value={noteQuery}
              onChange={(e) => setNoteQuery(e.target.value)}
              placeholder="Search notes..."
              className={`w-full px-2.5 py-1.5 mb-2 rounded-lg border text-xs outline-none ${
                isDark ? 'bg-[#0B0D10] border-white/10 text-neutral-100' : 'bg-[#F8F6F1] border-black/10 text-neutral-900'
              }`}
            />
            <div className="max-h-48 overflow-y-auto space-y-1">
              {filteredNotes.length === 0 ? (
                <p className="text-xs opacity-60 py-3 text-center">No matching notes</p>
              ) : (
                filteredNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      addNode('note', {
                        title: n.title || 'Untitled Note',
                        body: (n.excerpt || n.content || '').replace(/[#*`]/g, '').slice(0, 140),
                        noteId: n.id,
                        color: '#4F86E8',
                      });
                      setShowNotePicker(false);
                      setNoteQuery('');
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                      isDark ? 'hover:bg-white/10 text-neutral-200' : 'hover:bg-black/5 text-neutral-800'
                    }`}
                  >
                    <div className="font-medium truncate">{n.title || 'Untitled Note'}</div>
                    <div className="text-[10.5px] opacity-60 truncate">{n.category}</div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Bottom Floating Dock Toolbar */}
        <div
          data-canvas-ui
          className={`absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1.5 rounded-2xl border shadow-xl backdrop-blur-xl ${toolbarBg}`}
        >
          {(
            [
              { id: 'select', icon: MousePointer2, label: 'Select' },
              { id: 'pan', icon: Hand, label: 'Pan' },
              { id: 'connect', icon: Link2, label: 'Arrow' },
              { id: 'ink', icon: PenTool, label: 'Ink' },
              { id: 'eraser', icon: Eraser, label: 'Erase' },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTool(item.id);
                  setConnectFromId(null);
                }}
                title={item.label}
                className={`p-2 rounded-xl transition-colors ${
                  active
                    ? 'bg-amber-500 text-neutral-950'
                    : isDark
                    ? 'text-neutral-300 hover:bg-white/10'
                    : 'text-neutral-700 hover:bg-black/5'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}

          <div className={`w-px h-5 mx-1 ${isDark ? 'bg-white/10' : 'bg-black/10'}`} />

          <button
            type="button"
            onClick={() => addNode('sticky')}
            title="Add Sticky Note"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap ${
              isDark ? 'hover:bg-white/10 text-neutral-200' : 'hover:bg-black/5 text-neutral-800'
            }`}
          >
            <StickyNote className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Sticky</span>
          </button>

          <button
            type="button"
            onClick={() => addNode('task')}
            title="Add Task Card"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap ${
              isDark ? 'hover:bg-white/10 text-neutral-200' : 'hover:bg-black/5 text-neutral-800'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
            <span className="hidden sm:inline">Task</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotePicker((v) => !v)}
            title="Drop Live Note"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap ${
              isDark ? 'hover:bg-white/10 text-neutral-200' : 'hover:bg-black/5 text-neutral-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-sky-500" />
            <span className="hidden sm:inline">Note</span>
          </button>

          {tool === 'ink' && (
            <>
              <div className={`w-px h-5 mx-1 ${isDark ? 'bg-white/10' : 'bg-black/10'}`} />
              <div className="flex items-center gap-1 px-1">
                {STICKY_COLORS.slice(0, 4).map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setInkColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-4 h-4 rounded-full ${
                      inkColor === hex ? 'ring-2 ring-white scale-110' : 'opacity-70'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Zoom Controls */}
        <div
          data-canvas-ui
          className={`absolute bottom-3 right-3 flex items-center gap-1 px-1.5 py-1 rounded-xl border backdrop-blur-xl ${toolbarBg}`}
        >
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
            className="p-1 rounded-lg hover:bg-white/10"
            title="Zoom out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-medium tabular-nums min-w-[38px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            className="p-1 rounded-lg hover:bg-white/10"
            title="Zoom in"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPan({ x: 0, y: 0 });
              setZoom(1);
            }}
            className="p-1 rounded-lg hover:bg-white/10"
            title="Reset view"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
