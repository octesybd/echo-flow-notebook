import { useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Film,
  Image as ImageIcon,
  Lock,
  Mic,
  Pencil,
  Pin,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import {
  DEFAULT_KANBAN_COLUMNS,
  type BoardStatus,
  type CustomColorScheme,
  type KanbanColumnConfig,
  type Note,
} from "../types";
import { resolvePalette } from "../lib/palettes";

interface KanbanBoardProps {
  notes: Note[];
  isDark: boolean;
  customPalettes: CustomColorScheme[];
  columns?: KanbanColumnConfig[];
  onUpdateColumns?: (next: KanbanColumnConfig[]) => void;
  onSelectNote: (note: Note) => void;
  onEditNote: (note: Note) => void;
  onChangeStatus: (note: Note, status: BoardStatus) => void;
  onCreateInStatus: (status: BoardStatus) => void;
}

const ACCENT_CYCLE = [
  "#94A3B8",
  "#F59E0B",
  "#5EA37A",
  "#4F86E8",
  "#E06C75",
  "#9B7BF7",
];

function stripSnippet(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " [code] ")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`~>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function KanbanBoard({
  notes,
  isDark,
  customPalettes,
  columns = DEFAULT_KANBAN_COLUMNS,
  onUpdateColumns,
  onSelectNote,
  onEditNote,
  onChangeStatus,
  onCreateInStatus,
}: KanbanBoardProps) {
  const [dragCol, setDragCol] = useState<BoardStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [showColumnEditor, setShowColumnEditor] = useState(false);
  const [newColLabel, setNewColLabel] = useState("");
  const [editingColId, setEditingColId] = useState<string | null>(null);

  const safeCols = columns.length > 0 ? columns : DEFAULT_KANBAN_COLUMNS;
  const validIds = new Set(safeCols.map((c) => c.id));
  const fallbackColId = safeCols[0].id;

  const byCol: Record<string, Note[]> = {};
  for (const col of safeCols) byCol[col.id] = [];
  for (const n of notes) {
    const status =
      n.boardStatus && validIds.has(n.boardStatus)
        ? n.boardStatus
        : fallbackColId;
    byCol[status].push(n);
  }

  const addColumn = () => {
    if (!onUpdateColumns || !newColLabel.trim()) return;
    const id = newColLabel
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .slice(0, 24);
    const uniqueId = validIds.has(id)
      ? `${id}_${Date.now().toString(36).slice(-3)}`
      : id || `col_${Date.now().toString(36).slice(-4)}`;
    onUpdateColumns([
      ...safeCols,
      {
        id: uniqueId,
        label: newColLabel.trim().slice(0, 28),
        colorHex: ACCENT_CYCLE[safeCols.length % ACCENT_CYCLE.length],
        wipLimit: 0,
      },
    ]);
    setNewColLabel("");
  };

  const renameColumn = (id: string, label: string) => {
    if (!onUpdateColumns) return;
    onUpdateColumns(safeCols.map((c) => (c.id === id ? { ...c, label } : c)));
  };

  const setWipLimit = (id: string, limit: number) => {
    if (!onUpdateColumns) return;
    onUpdateColumns(
      safeCols.map((c) =>
        c.id === id ? { ...c, wipLimit: Math.max(0, Math.min(50, limit)) } : c,
      ),
    );
  };

  const moveColumn = (idx: number, dir: -1 | 1) => {
    if (!onUpdateColumns) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= safeCols.length) return;
    const copy = [...safeCols];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    onUpdateColumns(copy);
  };

  const deleteColumn = (id: string) => {
    if (!onUpdateColumns || safeCols.length <= 1) return;
    const fallback = safeCols.find((c) => c.id !== id)!;
    // Reassign cards inside deleted column
    for (const n of byCol[id] ?? []) {
      onChangeStatus(n, fallback.id);
    }
    onUpdateColumns(safeCols.filter((c) => c.id !== id));
  };

  const getColIcon = (id: string) => {
    if (id === "done" || id === "shipped") return CheckCircle2;
    if (id === "in_progress") return Clock;
    return Circle;
  };

  return (
    <div className="space-y-4">
      {onUpdateColumns && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
            {safeCols.length} columns · Drag notes across columns or customize
            WIP limits
          </p>
          <button
            type="button"
            onClick={() => setShowColumnEditor((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              showColumnEditor
                ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/15 text-[#14161A] dark:text-white"
                : "border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>
              {showColumnEditor ? "Done Editing Columns" : "Customize Columns"}
            </span>
          </button>
        </div>
      )}

      {showColumnEditor && onUpdateColumns && (
        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.025] p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newColLabel}
              onChange={(e) => setNewColLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addColumn();
              }}
              placeholder="New column name (e.g. Backlog, Waiting, Review)…"
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#161A22] focus:outline-none"
            />
            <button
              type="button"
              onClick={addColumn}
              disabled={!newColLabel.trim()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] disabled:opacity-45 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Column
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {safeCols.map((col, i) => (
              <div
                key={col.id}
                className="flex items-center gap-1.5 p-2 rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151922]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: col.colorHex || "#E5A235" }}
                />
                <input
                  type="text"
                  value={col.label}
                  onChange={(e) => renameColumn(col.id, e.target.value)}
                  className="flex-1 min-w-0 bg-transparent text-xs font-medium focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={col.wipLimit ?? 0}
                  onChange={(e) => setWipLimit(col.id, Number(e.target.value))}
                  title="WIP limit (0 = unlimited)"
                  className="w-12 px-1 py-0.5 rounded border border-black/10 dark:border-white/12 text-[11px] font-mono text-center bg-transparent tabular-nums"
                />
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => moveColumn(i, -1)}
                  className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowLeft className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={i === safeCols.length - 1}
                  onClick={() => moveColumn(i, 1)}
                  className="p-1 rounded hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={safeCols.length <= 1}
                  onClick={() => deleteColumn(col.id)}
                  className="p-1 rounded hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <p className="text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
            Set WIP limit (numeric field) to highlight when a column exceeds
            capacity. 0 = unlimited.
          </p>
        </div>
      )}

      <div
        className={`grid gap-4 items-start ${
          safeCols.length <= 3
            ? "grid-cols-1 lg:grid-cols-3"
            : "grid-flow-col auto-cols-[minmax(280px,1fr)] overflow-x-auto pb-2"
        }`}
      >
        {safeCols.map((col, colIdx) => {
          const colNotes = byCol[col.id] ?? [];
          const ColIcon = getColIcon(col.id);
          const isOver = dragCol === col.id;
          const wipLimit = col.wipLimit ?? 0;
          const wipExceeded = wipLimit > 0 && colNotes.length > wipLimit;

          return (
            <section
              key={col.id}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes("text/echoflow-note-id")) {
                  e.preventDefault();
                  setDragCol(col.id);
                }
              }}
              onDragLeave={() => {
                if (dragCol === col.id) setDragCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragCol(null);
                const noteId = e.dataTransfer.getData("text/echoflow-note-id");
                setDraggingId(null);
                const found = notes.find((n) => n.id === noteId);
                if (found && (found.boardStatus ?? fallbackColId) !== col.id) {
                  onChangeStatus(found, col.id);
                }
              }}
              className={`rounded-2xl border p-4 min-h-[340px] flex flex-col transition-colors ${
                wipExceeded
                  ? "border-rose-500/55 bg-rose-500/[0.04]"
                  : isOver
                    ? "border-[var(--echo-accent)] bg-black/[0.04] dark:bg-white/[0.05]"
                    : "border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02]"
              }`}
            >
              {/* Column header */}
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-black/8 dark:border-white/8">
                <div className="flex items-center gap-2 min-w-0">
                  <ColIcon
                    className="h-4 w-4 shrink-0"
                    style={{ color: col.colorHex || "#E5A235" }}
                  />
                  {editingColId === col.id && onUpdateColumns ? (
                    <input
                      type="text"
                      autoFocus
                      value={col.label}
                      onChange={(e) => renameColumn(col.id, e.target.value)}
                      onBlur={() => setEditingColId(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === "Escape")
                          setEditingColId(null);
                      }}
                      className="text-sm font-semibold bg-transparent border-b border-[var(--echo-accent)] focus:outline-none w-28"
                    />
                  ) : (
                    <h2
                      onDoubleClick={() =>
                        onUpdateColumns && setEditingColId(col.id)
                      }
                      title={
                        onUpdateColumns ? "Double-click to rename" : undefined
                      }
                      className="text-sm font-semibold tracking-tight truncate cursor-text"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {col.label}
                    </h2>
                  )}
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      wipExceeded
                        ? "text-rose-500 font-semibold"
                        : "text-[#6B7280] dark:text-[#8E96A4]"
                    }`}
                  >
                    {colNotes.length}
                    {wipLimit > 0 ? `/${wipLimit}` : ""}
                  </span>
                  {wipExceeded && (
                    <span title="WIP limit exceeded" className="text-rose-500">
                      <AlertTriangle className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onCreateInStatus(col.id)}
                  title={`Add note in ${col.label}`}
                  aria-label={`Add note in ${col.label}`}
                  className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/6 dark:hover:bg-white/10 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Column cards */}
              <div className="space-y-3 flex-1">
                {colNotes.length === 0 ? (
                  <div className="h-44 rounded-xl border border-dashed border-black/10 dark:border-white/10 flex flex-col items-center justify-center text-center px-4">
                    <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                      Drop any note here or create a new item
                    </p>
                    <button
                      type="button"
                      onClick={() => onCreateInStatus(col.id)}
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--echo-accent)] hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to {col.label}
                    </button>
                  </div>
                ) : (
                  colNotes.map((note) => {
                    const palette = resolvePalette(note.color, customPalettes);
                    const bg = isDark ? palette.darkBg : palette.lightBg;
                    const border = isDark
                      ? palette.darkBorder
                      : palette.lightBorder;
                    const text = isDark ? palette.darkText : palette.lightText;
                    const muted = isDark
                      ? palette.darkMuted
                      : palette.lightMuted;
                    const imgCount = note.attachments.filter(
                      (a) => a.type === "image",
                    ).length;
                    const vidCount = note.attachments.filter(
                      (a) => a.type === "video",
                    ).length;
                    const audCount = note.attachments.filter(
                      (a) => a.type === "audio",
                    ).length;
                    const snippet = note.isEncrypted
                      ? "Encrypted with AES-GCM-256"
                      : stripSnippet(note.content);

                    const subtasks = note.subtasks ?? [];
                    const subDone = subtasks.filter((s) => s.done).length;
                    const subPct =
                      subtasks.length > 0
                        ? Math.round((subDone / subtasks.length) * 100)
                        : 0;

                    return (
                      <motion.div
                        key={note.id}
                        layout
                        draggable
                        onDragStart={(e) => {
                          const dragEvent = e as unknown as DragEvent;
                          dragEvent.dataTransfer?.setData(
                            "text/echoflow-note-id",
                            note.id,
                          );
                          if (dragEvent.dataTransfer) {
                            dragEvent.dataTransfer.effectAllowed = "move";
                          }
                          setDraggingId(note.id);
                        }}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragCol(null);
                        }}
                        onClick={() => onSelectNote(note)}
                        style={{
                          backgroundColor: bg,
                          borderColor: border,
                          color: text,
                        }}
                        className={`group rounded-xl border p-3.5 cursor-pointer transition-shadow hover:shadow-md ${
                          draggingId === note.id ? "opacity-50" : ""
                        }`}
                      >
                        <div
                          className="flex items-center justify-between gap-2 text-[11px] mb-1.5"
                          style={{ color: muted }}
                        >
                          <span className="truncate">
                            {note.category}
                            {note.dueAt && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="text-[var(--echo-accent)] font-medium inline-flex items-center gap-0.5">
                                  <CalendarClock className="h-3 w-3 inline" />{" "}
                                  {new Date(note.dueAt).toLocaleDateString(
                                    undefined,
                                    {
                                      month: "short",
                                      day: "numeric",
                                    },
                                  )}
                                </span>
                              </>
                            )}
                          </span>
                          <span className="flex items-center gap-1 shrink-0">
                            {note.pinned && <Pin className="h-3 w-3" />}
                            {note.isEncrypted && <Lock className="h-3 w-3" />}
                          </span>
                        </div>

                        <h3
                          className="text-sm font-semibold leading-snug line-clamp-2 mb-1"
                          style={{ fontFamily: "var(--font-display)" }}
                        >
                          {note.title || "Untitled Note"}
                        </h3>

                        {snippet && (
                          <p className="text-xs opacity-75 line-clamp-2 leading-relaxed">
                            {snippet}
                          </p>
                        )}

                        {/* Subtask Rollup Progress Bar */}
                        {subtasks.length > 0 && (
                          <div className="mt-2.5 space-y-1">
                            <div
                              className="flex items-center justify-between text-[10.5px] font-mono tabular-nums"
                              style={{ color: muted }}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Check className="h-3 w-3 text-emerald-500" />
                                {subDone}/{subtasks.length} subtasks
                              </span>
                              <span>{subPct}%</span>
                            </div>
                            <div className="h-1 rounded-full bg-black/10 dark:bg-white/12 overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 transition-all duration-300"
                                style={{ width: `${subPct}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {/* Footer & quick move buttons */}
                        <div
                          className="mt-3 pt-2 border-t flex items-center justify-between gap-2 text-[11px]"
                          style={{ borderColor: `${border}99`, color: muted }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="flex items-center gap-2 tabular-nums min-w-0 truncate">
                            {imgCount > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <ImageIcon className="h-3 w-3" />
                                {imgCount}
                              </span>
                            )}
                            {vidCount > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <Film className="h-3 w-3" />
                                {vidCount}
                              </span>
                            )}
                            {audCount > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <Mic className="h-3 w-3" />
                                {audCount}
                              </span>
                            )}
                            {note.contextTags?.[0] && (
                              <span className="font-mono text-[10.5px] text-[var(--echo-accent)] truncate">
                                {note.contextTags[0]}
                              </span>
                            )}
                            {!note.contextTags?.[0] && note.tags.length > 0 && (
                              <span className="truncate max-w-[110px]">
                                #{note.tags[0]}
                              </span>
                            )}
                          </span>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onEditNote(note)}
                              title="Edit note"
                              aria-label="Edit note"
                              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/12 cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            {colIdx > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeStatus(note, safeCols[colIdx - 1].id)
                                }
                                title={`Move to ${safeCols[colIdx - 1].label}`}
                                aria-label={`Move to ${safeCols[colIdx - 1].label}`}
                                className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/12 cursor-pointer"
                              >
                                <ArrowLeft className="h-3 w-3" />
                              </button>
                            )}
                            {colIdx < safeCols.length - 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onChangeStatus(note, safeCols[colIdx + 1].id)
                                }
                                title={`Move to ${safeCols[colIdx + 1].label}`}
                                aria-label={`Move to ${safeCols[colIdx + 1].label}`}
                                className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/12 cursor-pointer"
                              >
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
