import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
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
} from 'lucide-react';
import type { BoardStatus, CustomColorScheme, Note } from '../types';
import { resolvePalette } from '../lib/palettes';

interface KanbanBoardProps {
  notes: Note[];
  isDark: boolean;
  customPalettes: CustomColorScheme[];
  onSelectNote: (note: Note) => void;
  onEditNote: (note: Note) => void;
  onChangeStatus: (note: Note, status: BoardStatus) => void;
  onCreateInStatus: (status: BoardStatus) => void;
}

const COLUMNS: Array<{
  id: BoardStatus;
  label: string;
  icon: typeof Circle;
  accentClass: string;
}> = [
  {
    id: 'todo',
    label: 'To Do',
    icon: Circle,
    accentClass: 'text-[#6B7280] dark:text-[#9CA3AF]',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    icon: Clock,
    accentClass: 'text-amber-500',
  },
  {
    id: 'done',
    label: 'Done',
    icon: CheckCircle2,
    accentClass: 'text-emerald-500',
  },
];

function stripSnippet(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' [code] ')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`~>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function KanbanBoard({
  notes,
  isDark,
  customPalettes,
  onSelectNote,
  onEditNote,
  onChangeStatus,
  onCreateInStatus,
}: KanbanBoardProps) {
  const [dragCol, setDragCol] = useState<BoardStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const byCol: Record<BoardStatus, Note[]> = {
    todo: [],
    in_progress: [],
    done: [],
  };

  for (const n of notes) {
    const status: BoardStatus = n.boardStatus ?? 'todo';
    byCol[status].push(n);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      {COLUMNS.map((col, colIdx) => {
        const colNotes = byCol[col.id];
        const ColIcon = col.icon;
        const isOver = dragCol === col.id;

        return (
          <section
            key={col.id}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('text/echoflow-note-id')) {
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
              const noteId = e.dataTransfer.getData('text/echoflow-note-id');
              setDraggingId(null);
              const found = notes.find((n) => n.id === noteId);
              if (found && (found.boardStatus ?? 'todo') !== col.id) {
                onChangeStatus(found, col.id);
              }
            }}
            className={`rounded-2xl border p-4 min-h-[340px] flex flex-col transition-colors ${
              isOver
                ? 'border-[var(--echo-accent)] bg-black/[0.04] dark:bg-white/[0.05]'
                : 'border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02]'
            }`}
          >
            {/* Column header */}
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-black/8 dark:border-white/8">
              <div className="flex items-center gap-2 min-w-0">
                <ColIcon className={`h-4 w-4 shrink-0 ${col.accentClass}`} />
                <h2
                  className="text-sm font-semibold tracking-tight truncate"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {col.label}
                </h2>
                <span className="text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                  {colNotes.length}
                </span>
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
                  const border = isDark ? palette.darkBorder : palette.lightBorder;
                  const text = isDark ? palette.darkText : palette.lightText;
                  const muted = isDark ? palette.darkMuted : palette.lightMuted;
                  const imgCount = note.attachments.filter((a) => a.type === 'image').length;
                  const vidCount = note.attachments.filter((a) => a.type === 'video').length;
                  const audCount = note.attachments.filter((a) => a.type === 'audio').length;
                  const snippet = note.isEncrypted
                    ? 'Encrypted with AES-GCM-256'
                    : stripSnippet(note.content);

                  return (
                    <motion.div
                      key={note.id}
                      layout
                      draggable
                      onDragStart={(e) => {
                        const dragEvent = e as unknown as DragEvent;
                        dragEvent.dataTransfer?.setData('text/echoflow-note-id', note.id);
                        if (dragEvent.dataTransfer) {
                          dragEvent.dataTransfer.effectAllowed = 'move';
                        }
                        setDraggingId(note.id);
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragCol(null);
                      }}
                      onClick={() => onSelectNote(note)}
                      style={{ backgroundColor: bg, borderColor: border, color: text }}
                      className={`group rounded-xl border p-3.5 cursor-pointer transition-shadow hover:shadow-md ${
                        draggingId === note.id ? 'opacity-50' : ''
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
                                <CalendarClock className="h-3 w-3 inline" />{' '}
                                {new Date(note.dueAt).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                })}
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
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {note.title || 'Untitled Note'}
                      </h3>

                      {snippet && (
                        <p className="text-xs opacity-75 line-clamp-2 leading-relaxed">
                          {snippet}
                        </p>
                      )}

                      {/* Footer & quick move buttons */}
                      <div
                        className="mt-3 pt-2 border-t flex items-center justify-between gap-2 text-[11px]"
                        style={{ borderColor: `${border}99`, color: muted }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="flex items-center gap-2 tabular-nums">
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
                          {note.tags.length > 0 && (
                            <span className="truncate max-w-[110px]">
                              #{note.tags[0]}
                            </span>
                          )}
                        </span>

                        <div className="flex items-center gap-0.5">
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
                              onClick={() => onChangeStatus(note, COLUMNS[colIdx - 1].id)}
                              title={`Move to ${COLUMNS[colIdx - 1].label}`}
                              aria-label={`Move to ${COLUMNS[colIdx - 1].label}`}
                              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/12 cursor-pointer"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                          )}
                          {colIdx < COLUMNS.length - 1 && (
                            <button
                              type="button"
                              onClick={() => onChangeStatus(note, COLUMNS[colIdx + 1].id)}
                              title={`Move to ${COLUMNS[colIdx + 1].label}`}
                              aria-label={`Move to ${COLUMNS[colIdx + 1].label}`}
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
  );
}
