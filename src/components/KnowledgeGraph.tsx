import { useMemo, useState } from "react";
import { Link2, Maximize2, Sparkles, ZoomIn, ZoomOut } from "lucide-react";
import type { CustomColorScheme, Note, NoteFolder } from "../types";
import { resolvePalette } from "../lib/palettes";
import { extractWikiLinks } from "../lib/wikiLinks";

interface KnowledgeGraphProps {
  notes: Note[];
  folders: NoteFolder[];
  customPalettes: CustomColorScheme[];
  onSelectNote: (note: Note) => void;
  onInsertWikiLink?: (sourceNote: Note, targetTitle: string) => void;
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
  kind: "link" | "tag";
  label?: string;
}

export function KnowledgeGraph({
  notes,
  folders,
  customPalettes,
  onSelectNote,
  onInsertWikiLink,
}: KnowledgeGraphProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showTagEdges, setShowTagEdges] = useState(true);
  const [showCleanup, setShowCleanup] = useState(false);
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
          const key = `link:${[n.id, target.id].sort().join(":")}`;
          if (!seenEdge.has(key)) {
            seenEdge.add(key);
            edgeList.push({ from: n.id, to: target.id, kind: "link" });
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
            const linkKey = `link:${[a.id, b.id].sort().join(":")}`;
            if (!seenEdge.has(linkKey)) {
              edgeList.push({
                from: a.id,
                to: b.id,
                kind: "tag",
                label: shared,
              });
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
      const cat = n.category || "General";
      const arr = groups.get(cat) ?? [];
      arr.push(n);
      groups.set(cat, arr);
    }

    const groupEntries = Array.from(groups.entries());
    const nodeList: GraphNode[] = [];
    const outerRadius = Math.min(width, height) * 0.31;

    groupEntries.forEach(([cat, list], gIdx) => {
      const angle =
        (gIdx / Math.max(1, groupEntries.length)) * Math.PI * 2 - Math.PI / 2;
      const gcx =
        groupEntries.length === 1 ? cx : cx + Math.cos(angle) * outerRadius;
      const gcy =
        groupEntries.length === 1 ? cy : cy + Math.sin(angle) * outerRadius;
      const subRadius =
        list.length === 1 ? 0 : Math.min(92, 34 + list.length * 14);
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

  const nodeMap = useMemo(
    () => new Map(nodes.map((n) => [n.note.id, n])),
    [nodes],
  );

  const connectedToHovered = useMemo(() => {
    if (!hoveredId) return null;
    const set = new Set<string>([hoveredId]);
    for (const e of edges) {
      if (e.from === hoveredId) set.add(e.to);
      if (e.to === hoveredId) set.add(e.from);
    }
    return set;
  }, [hoveredId, edges]);

  const cleanup = useMemo(() => {
    const orphans = nodes.filter((n) => n.degree === 0).map((n) => n.note);

    // Suggested backlinks: unencrypted note A mentions note B's title without [[...]]
    const suggestions: Array<{ source: Note; target: Note }> = [];
    for (const src of notes) {
      if (src.isEncrypted) continue;
      const bodyLower = src.content.toLowerCase();
      const existing = new Set(
        extractWikiLinks(src.content).map((l) => l.toLowerCase()),
      );
      for (const tgt of notes) {
        if (tgt.id === src.id) continue;
        const tTitle = tgt.title.trim();
        if (tTitle.length < 4) continue;
        if (existing.has(tTitle.toLowerCase())) continue;
        if (bodyLower.includes(tTitle.toLowerCase())) {
          suggestions.push({ source: src, target: tgt });
        }
        if (suggestions.length >= 12) break;
      }
      if (suggestions.length >= 12) break;
    }

    // Duplicate topic detection via title token Jaccard similarity
    const tokenize = (s: string) =>
      new Set(
        s
          .toLowerCase()
          .split(/[^a-z0-9\u0980-\u09ff]+/)
          .filter((w) => w.length >= 3),
      );
    const duplicates: Array<{ a: Note; b: Note; score: number }> = [];
    for (let i = 0; i < notes.length; i++) {
      const ta = tokenize(notes[i].title);
      if (ta.size < 2) continue;
      for (let j = i + 1; j < notes.length; j++) {
        const tb = tokenize(notes[j].title);
        if (tb.size < 2) continue;
        let overlap = 0;
        ta.forEach((w) => {
          if (tb.has(w)) overlap += 1;
        });
        const union = ta.size + tb.size - overlap;
        const score = union > 0 ? overlap / union : 0;
        if (score >= 0.5) duplicates.push({ a: notes[i], b: notes[j], score });
      }
    }

    // Idea clusters (connected components across edges)
    const adj = new Map<string, Set<string>>();
    for (const n of notes) adj.set(n.id, new Set());
    for (const e of edges) {
      adj.get(e.from)?.add(e.to);
      adj.get(e.to)?.add(e.from);
    }
    const visited = new Set<string>();
    const clusters: Note[][] = [];
    for (const n of notes) {
      if (visited.has(n.id)) continue;
      const queue = [n.id];
      const group: Note[] = [];
      visited.add(n.id);
      while (queue.length > 0) {
        const id = queue.shift()!;
        const found = nodeMap.get(id)?.note;
        if (found) group.push(found);
        adj.get(id)?.forEach((nbr) => {
          if (!visited.has(nbr)) {
            visited.add(nbr);
            queue.push(nbr);
          }
        });
      }
      if (group.length >= 2) clusters.push(group);
    }
    clusters.sort((a, b) => b.length - a.length);

    return {
      orphans,
      suggestions,
      duplicates: duplicates.slice(0, 8),
      clusters: clusters.slice(0, 6),
    };
  }, [nodes, notes, edges, nodeMap]);

  if (notes.length === 0) {
    return (
      <div className="py-24 text-center text-sm text-[#6B7280] dark:text-[#8E96A4]">
        No notes to visualize yet. Link notes with <code>[[Note Title]]</code>{" "}
        to grow your graph.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-[#11141B] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-black/8 dark:border-white/8 text-xs">
        <div className="flex items-center gap-4 text-[#6B7280] dark:text-[#8E96A4]">
          <span className="tabular-nums">
            {nodes.length} nodes ·{" "}
            {edges.filter((e) => e.kind === "link").length} wiki links ·{" "}
            {edges.filter((e) => e.kind === "tag").length} shared tags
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
          <button
            type="button"
            onClick={() => setShowCleanup((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
              showCleanup
                ? "bg-[#E5A235] text-[#171208]"
                : "bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Cleanup &amp; Clusters (
            {cleanup.orphans.length + cleanup.suggestions.length})
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))
            }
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
            onClick={() =>
              setZoom((z) => Math.min(1.8, +(z + 0.15).toFixed(2)))
            }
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
                  stroke={e.kind === "link" ? "#E5A235" : "currentColor"}
                  strokeWidth={e.kind === "link" ? 2 : 1}
                  strokeDasharray={e.kind === "tag" ? "4 4" : undefined}
                  opacity={active ? (e.kind === "link" ? 0.85 : 0.25) : 0.06}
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
                    <circle r={r + 6} fill={node.color} opacity={0.22} />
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
                    {(node.note.title || "Untitled").slice(0, 22)}
                    {(node.note.title || "").length > 22 ? "…" : ""}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {showCleanup && (
        <div className="px-4 py-4 border-t border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="space-y-2">
            <div className="font-semibold text-amber-500">
              Orphan Notes ({cleanup.orphans.length})
            </div>
            {cleanup.orphans.length === 0 ? (
              <p className="opacity-60">Every note is connected!</p>
            ) : (
              cleanup.orphans.slice(0, 6).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSelectNote(n)}
                  className="block w-full text-left px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/6 hover:bg-[#E5A235]/15 truncate cursor-pointer"
                >
                  {n.title || "Untitled"}
                </button>
              ))
            )}
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-emerald-500">
              Suggested Backlinks ({cleanup.suggestions.length})
            </div>
            {cleanup.suggestions.length === 0 ? (
              <p className="opacity-60">No unlinked title mentions found.</p>
            ) : (
              cleanup.suggestions.slice(0, 5).map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/6"
                >
                  <span
                    className="truncate opacity-85"
                    title={`${s.source.title} → ${s.target.title}`}
                  >
                    {s.source.title} → <b>{s.target.title}</b>
                  </span>
                  {onInsertWikiLink && (
                    <button
                      type="button"
                      onClick={() => onInsertWikiLink(s.source, s.target.title)}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#E5A235] text-[#171208] text-[10px] font-semibold cursor-pointer shrink-0"
                    >
                      <Link2 className="h-2.5 w-2.5" />
                      Link
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-rose-400">
              Possible Duplicates ({cleanup.duplicates.length})
            </div>
            {cleanup.duplicates.length === 0 ? (
              <p className="opacity-60">No overlapping note titles detected.</p>
            ) : (
              cleanup.duplicates.map((d, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/6 space-y-0.5"
                >
                  <div className="truncate font-medium">{d.a.title}</div>
                  <div className="truncate opacity-65">
                    ↔ {d.b.title} ({Math.round(d.score * 100)}%)
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-sky-400">
              Idea Clusters ({cleanup.clusters.length})
            </div>
            {cleanup.clusters.length === 0 ? (
              <p className="opacity-60">Link 2+ notes to reveal clusters.</p>
            ) : (
              cleanup.clusters.map((cluster, idx) => (
                <div
                  key={idx}
                  className="px-2.5 py-1.5 rounded-lg bg-black/5 dark:bg-white/6"
                >
                  <div className="font-medium">
                    Cluster {idx + 1} · {cluster.length} notes
                  </div>
                  <div className="text-[10.5px] opacity-65 truncate">
                    {cluster
                      .slice(0, 3)
                      .map((n) => n.title)
                      .join(", ")}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <div className="px-4 py-2.5 border-t border-black/8 dark:border-white/8 text-[11px] text-[#6B7280] dark:text-[#8E96A4] flex flex-wrap items-center justify-between gap-2">
        <span>
          Tip: Type{" "}
          <code className="px-1 rounded bg-black/5 dark:bg-white/10">
            [[Note Title]]
          </code>{" "}
          inside any note to create a direct gold link.
        </span>
        <span>Click any node to open its overview.</span>
      </div>
    </div>
  );
}
