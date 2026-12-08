import { useMemo, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { CustomColorScheme, Note, NoteFolder } from '../types';
import { resolvePalette } from '../lib/palettes';
import { extractWikiLinks } from '../lib/wikiLinks';

interface KnowledgeGraphProps {
  notes: Note[];
  folders: NoteFolder[];
  customPalettes: CustomColorScheme[];
  onSelectNote: (note: Note) => void;
}

interface GraphNode {
  note: Note;
  x: number;
  y: number;
  color: string;
  degree: number;
}

interface GraphEdge {
  from: string;
  to: string;
  kind: 'link' | 'tag';
  label?: string;
}

export function KnowledgeGraph({
  notes,
  folders,
  customPalettes,
  onSelectNote,
}: KnowledgeGraphProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showTagEdges, setShowTagEdges] = useState(true);
  const [zoom, setZoom] = useState(1);

  const width = 960;
  const height = 560;
  const cx = width / 2;
  const cy = height / 2;

  const { nodes, edges } = useMemo(() => {
    const byTitle = new Map<string, Note>();
    for (const n of notes) {
      if (n.title.trim()) byTitle.set(n.title.trim().toLowerCase(), n);
    }

    const edgeList: GraphEdge[] = [];
    const seenEdge = new Set<string>();
    const degreeMap = new Map<string, number>();

    // Explicit [[WikiLink]] edges
    for (const n of notes) {
      if (n.isEncrypted) continue;
      for (const rawTarget of extractWikiLinks(n.content)) {
        const target = byTitle.get(rawTarget.toLowerCase());
        if (target && target.id !== n.id) {
          const key = `link:${[n.id, target.id].sort().join(':')}`;
          if (!seenEdge.has(key)) {
            seenEdge.add(key);
            edgeList.push({ from: n.id, to: target.id, kind: 'link' });
            degreeMap.set(n.id, (degreeMap.get(n.id) ?? 0) + 2);
            degreeMap.set(target.id, (degreeMap.get(target.id) ?? 0) + 2);
          }
        }
      }
    }

    // Shared tag edges
    if (showTagEdges) {
      for (let i = 0; i < notes.length; i++) {
        for (let j = i + 1; j < notes.length; j++) {
          const a = notes[i];
          const b = notes[j];
          const shared = a.tags.find((t) => b.tags.includes(t));
          if (shared) {
            const linkKey = `link:${[a.id, b.id].sort().join(':')}`;
            if (!seenEdge.has(linkKey)) {
              edgeList.push({ from: a.id, to: b.id, kind: 'tag', label: shared });
              degreeMap.set(a.id, (degreeMap.get(a.id) ?? 0) + 1);
              degreeMap.set(b.id, (degreeMap.get(b.id) ?? 0) + 1);
            }
          }
        }
      }
    }

    // Cluster nodes by category around a balanced radial layout
    const groups = new Map<string, Note[]>();
    for (const n of notes) {
      const cat = n.category || 'General';
      const arr = groups.get(cat) ?? [];
      arr.push(n);
      groups.set(cat, arr);
    }

    const groupEntries = Array.from(groups.entries());
    const nodeList: GraphNode[] = [];
    const outerRadius = Math.min(width, height) * 0.31;

    groupEntries.forEach(([cat, list], gIdx) => {
      const angle = (gIdx / Math.max(1, groupEntries.length)) * Math.PI * 2 - Math.PI / 2;
      const gcx = groupEntries.length === 1 ? cx : cx + Math.cos(angle) * outerRadius;
      const gcy = groupEntries.length === 1 ? cy : cy + Math.sin(angle) * outerRadius;
      const subRadius = list.length === 1 ? 0 : Math.min(92, 34 + list.length * 14);
      const folder = folders.find((f) => f.name === cat);

      list.forEach((n, idx) => {
        const subAngle = (idx / Math.max(1, list.length)) * Math.PI * 2 + angle;
        const x = gcx + Math.cos(subAngle) * subRadius;
        const y = gcy + Math.sin(subAngle) * subRadius;
        const color =
          folder?.customHex ?? resolvePalette(n.color, customPalettes).swatch;
        nodeList.push({
          note: n,
          x,
          y,
          color,
          degree: degreeMap.get(n.id) ?? 0,
        });
      });
    });

    return { nodes: nodeList, edges: edgeList };
  }, [notes, folders, customPalettes, showTagEdges, cx, cy]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.note.id, n])), [nodes]);

  const connectedToHovered = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    for (const e of edges) {
      if (e.from === hoveredId) set.add(e.to);
      if (e.to === hoveredId) set.add(e.from);
    }
    return set;
  }, [hoveredId, edges]);

  if (notes.length === 0) {
    return (
      <div className="py-24 text-center text-sm text-[#6B7280] dark:text-[#8E96A4]">
        No notes to visualize yet. Link notes with <code>[[Note Title]]</code> to grow your graph.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#11141B] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-black/8 dark:border-white/8 text-xs">
        <div className="flex items-center gap-4 text-[#6B7280] dark:text-[#8E96A4]">
          <span className="tabular-nums">
            {nodes.length} nodes · {edges.filter((e) => e.kind === 'link').length} wiki links ·{' '}
            {edges.filter((e) => e.kind === 'tag').length} shared tags
          </span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showTagEdges}
              onChange={(e) => setShowTagEdges(e.target.checked)}
              className="rounded accent-[#E5A235]"
            />
            <span>Show tag links</span>
          </label>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center tabular-nums text-[11px] opacity-75">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.15).toFixed(2)))}
            aria-label="Zoom in"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset zoom"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="w-full overflow-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[520px] select-none"
        >
          <g
            transform={`translate(${cx}, ${cy}) scale(${zoom}) translate(${-cx}, ${-cy})`}
          >
            {/* Edges */}
            {edges.map((e, i) => {
              const a = nodeMap.get(e.from);
              const b = nodeMap.get(e.to);
              if (!a || !b) return null;
              const active =
                !hoveredId || e.from === hoveredId || e.to === hoveredId;
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={e.kind === 'link' ? '#E5A235' : 'currentColor'}
                  strokeWidth={e.kind === 'link' ? 2 : 1}
                  strokeDasharray={e.kind === 'tag' ? '4 4' : undefined}
                  opacity={
                    active ? (e.kind === 'link' ? 0.85 : 0.25) : 0.06
                  }
                />
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const r = Math.min(18, 9 + node.degree * 1.4);
              const isHighlighted =
                !connectedToHovered || connectedToHovered.has(node.note.id);
              const isSelf = hoveredId === node.note.id;
              return (
                <g
                  key={node.note.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseEnter={() => setHoveredId(node.note.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectNote(node.note)}
                  className="cursor-pointer"
                  opacity={isHighlighted ? 1 : 0.2}
                >
                  {isSelf && (
                    <circle
                      r={r + 6}
                      fill={node.color}
                      opacity={0.22}
                    />
                  )}
                  <circle
                    r={r}
                    fill={node.color}
                    stroke="currentColor"
                    strokeOpacity={isSelf ? 0.85 : 0.2}
                    strokeWidth={isSelf ? 2 : 1}
                  />
                  <text
                    y={r + 14}
                    textAnchor="middle"
                    className="fill-current text-[11px] font-medium pointer-events-none"
                    opacity={isSelf ? 1 : 0.82}
                  >
                    {(node.note.title || 'Untitled').slice(0, 22)}
                    {(node.note.title || '').length > 22 ? '…' : ''}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="px-4 py-2.5 border-t border-black/8 dark:border-white/8 text-[11px] text-[#6B7280] dark:text-[#8E96A4] flex flex-wrap items-center justify-between gap-2">
        <span>Tip: Type <code className="px-1 rounded bg-black/5 dark:bg-white/10">[[Note Title]]</code> inside any note to create a direct gold link.</span>
        <span>Click any node to open its overview.</span>
      </div>
    </div>
  );
}
