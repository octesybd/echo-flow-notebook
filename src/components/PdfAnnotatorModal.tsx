import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  FileText,
  GraduationCap,
  Highlighter,
  Plus,
  Quote,
  Trash2,
  X,
} from 'lucide-react';
import type { NoteAttachment } from '../types';

export type PdfHighlightColor = 'yellow' | 'mint' | 'coral' | 'blue';

export interface PdfAnnotation {
  id: string;
  attachmentId: string;
  page: number;
  color: PdfHighlightColor;
  excerpt: string;
  comment: string;
  createdAt: number;
}

const STORAGE_KEY = 'echoflow_pdf_annotations_v1';

const COLOR_STYLES: Record<
  PdfHighlightColor,
  { label: string; dot: string; bg: string; border: string }
> = {
  yellow: {
    label: 'Amber',
    dot: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.4)',
  },
  mint: {
    label: 'Mint',
    dot: '#10B981',
    bg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.4)',
  },
  coral: {
    label: 'Coral',
    dot: '#F43F5E',
    bg: 'rgba(244, 63, 94, 0.14)',
    border: 'rgba(244, 63, 94, 0.4)',
  },
  blue: {
    label: 'Blue',
    dot: '#3B82F6',
    bg: 'rgba(59, 130, 246, 0.14)',
    border: 'rgba(59, 130, 246, 0.4)',
  },
};

function loadAnnotations(): Record<string, PdfAnnotation[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, PdfAnnotation[]>;
  } catch {
    return {};
  }
}

function saveAnnotations(all: Record<string, PdfAnnotation[]>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

interface PdfAnnotatorModalProps {
  attachment: NoteAttachment;
  isDark: boolean;
  onClipToNote: (markdownSnippet: string) => void;
  onCreateFlashcard: (front: string, back: string) => void;
  onClose: () => void;
}

export function PdfAnnotatorModal({
  attachment,
  isDark,
  onClipToNote,
  onCreateFlashcard,
  onClose,
}: PdfAnnotatorModalProps) {
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>(
    () => loadAnnotations()[attachment.id] ?? []
  );
  const [page, setPage] = useState<number>(1);
  const [color, setColor] = useState<PdfHighlightColor>('yellow');
  const [excerpt, setExcerpt] = useState('');
  const [comment, setComment] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const persist = (next: PdfAnnotation[]) => {
    setAnnotations(next);
    const all = loadAnnotations();
    all[attachment.id] = next;
    saveAnnotations(all);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedExcerpt = excerpt.trim();
    const cleanedComment = comment.trim();
    if (!cleanedExcerpt && !cleanedComment) return;
    const item: PdfAnnotation = {
      id: `pdfa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      attachmentId: attachment.id,
      page: Math.max(1, page),
      color,
      excerpt: cleanedExcerpt || cleanedComment,
      comment: cleanedExcerpt ? cleanedComment : '',
      createdAt: Date.now(),
    };
    persist([item, ...annotations]);
    setExcerpt('');
    setComment('');
  };

  const handleDelete = (id: string) => {
    persist(annotations.filter((a) => a.id !== id));
  };

  const pdfSrc = `${attachment.url}#page=${Math.max(1, page)}`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-6xl h-[90dvh] rounded-2xl border overflow-hidden shadow-2xl flex flex-col ${
          isDark
            ? 'border-white/14 bg-[#0F141E] text-[#F1F3F5]'
            : 'border-black/12 bg-white text-[#14161A]'
        }`}
      >
        {/* Top Bar */}
        <div
          className={`px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-3 shrink-0 ${
            isDark ? 'border-white/10 bg-[#131926]' : 'border-black/8 bg-[#F6F7FA]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-8 w-8 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold truncate">{attachment.name}</h3>
              <p className="text-[11px] opacity-60 tabular-nums">
                PDF &amp; Lecture Annotator · {annotations.length} saved{' '}
                {annotations.length === 1 ? 'highlight' : 'highlights'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className="hidden sm:inline-flex items-center gap-1.5 text-xs opacity-80">
              <span>Page</span>
              <input
                type="number"
                min={1}
                max={999}
                value={page}
                onChange={(e) => setPage(Math.max(1, Number(e.target.value) || 1))}
                className={`w-14 h-8 px-2 rounded-lg border text-xs font-mono tabular-nums text-center ${
                  isDark
                    ? 'border-white/15 bg-black/25'
                    : 'border-black/15 bg-white'
                }`}
              />
            </label>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF annotator"
              className="p-2 rounded-xl hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Split PDF Viewer + Margin Highlights Rail */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Embedded PDF Viewer */}
          <div className="lg:col-span-8 min-h-[280px] h-full bg-[#1C212C] relative">
            <iframe
              key={pdfSrc}
              src={pdfSrc}
              title={attachment.name}
              className="w-full h-full border-0"
            />
          </div>

          {/* Margin Annotations Panel */}
          <div
            className={`lg:col-span-4 border-t lg:border-t-0 lg:border-l flex flex-col min-h-0 ${
              isDark
                ? 'border-white/10 bg-[#111723]'
                : 'border-black/8 bg-[#FAFBFD]'
            }`}
          >
            {/* New Highlight Form */}
            <form
              onSubmit={handleAdd}
              className={`p-4 border-b space-y-2.5 shrink-0 ${
                isDark ? 'border-white/10' : 'border-black/8'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Highlighter className="h-3.5 w-3.5 text-amber-500" />
                  Add Highlight &amp; Margin Note
                </span>
                <div className="flex items-center gap-1.5">
                  {(Object.keys(COLOR_STYLES) as PdfHighlightColor[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      title={COLOR_STYLES[c].label}
                      aria-label={`Highlight color ${COLOR_STYLES[c].label}`}
                      className={`h-4.5 w-4.5 rounded-full transition-transform cursor-pointer ${
                        color === c ? 'scale-125 ring-2 ring-offset-1 ring-current' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: COLOR_STYLES[c].dot }}
                    />
                  ))}
                </div>
              </div>

              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Paste or type key sentence from lecture slide…"
                className={`w-full rounded-xl border px-3 py-2 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)] ${
                  isDark
                    ? 'border-white/12 bg-black/25 placeholder:text-white/35'
                    : 'border-black/12 bg-white placeholder:text-black/38'
                }`}
              />

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Margin comment or Q&A hint…"
                  className={`flex-1 h-8 rounded-lg border px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)] ${
                    isDark
                      ? 'border-white/12 bg-black/25 placeholder:text-white/35'
                      : 'border-black/12 bg-white placeholder:text-black/38'
                  }`}
                />
                <button
                  type="submit"
                  className="h-8 px-3 rounded-lg bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
            </form>

            {/* Saved Highlights List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {annotations.length === 0 ? (
                <div className="py-10 text-center space-y-1.5 opacity-60 text-xs">
                  <Highlighter className="h-6 w-6 mx-auto opacity-50" />
                  <p className="font-medium">No highlights saved yet</p>
                  <p className="text-[11px]">
                    Copy any sentence from the PDF and save it here to clip straight into your notes or flashcards.
                  </p>
                </div>
              ) : (
                annotations.map((ann) => {
                  const st = COLOR_STYLES[ann.color];
                  return (
                    <div
                      key={ann.id}
                      className="rounded-xl border p-3 space-y-2 text-xs"
                      style={{ backgroundColor: st.bg, borderColor: st.border }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px] opacity-80">
                        <span className="font-semibold tabular-nums">
                          {st.label} · p. {ann.page}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(ann.id)}
                          aria-label="Delete highlight"
                          className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                      <p className="leading-relaxed italic">“{ann.excerpt}”</p>
                      {ann.comment && (
                        <p className="text-[11px] opacity-85">Note: {ann.comment}</p>
                      )}
                      <div className="flex items-center gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const snippet = `> “${ann.excerpt}” — *${attachment.name}, p. ${ann.page}*${
                              ann.comment ? `\n> **Note:** ${ann.comment}` : ''
                            }`;
                            onClipToNote(snippet);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                            isDark
                              ? 'border-white/15 bg-black/25 hover:bg-black/40'
                              : 'border-black/12 bg-white/80 hover:bg-white'
                          }`}
                        >
                          <Quote className="h-3 w-3" />
                          Clip to Note
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onCreateFlashcard(
                              ann.comment || `Key idea from ${attachment.name} (p. ${ann.page})`,
                              ann.excerpt
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                            isDark
                              ? 'border-white/15 bg-black/25 hover:bg-black/40'
                              : 'border-black/12 bg-white/80 hover:bg-white'
                          }`}
                        >
                          <GraduationCap className="h-3 w-3" />
                          Flashcard
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
