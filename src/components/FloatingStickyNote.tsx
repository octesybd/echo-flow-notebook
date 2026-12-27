import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ExternalLink,
  GripHorizontal,
  Minus,
  Pin,
  X,
} from 'lucide-react';
import type { Note } from '../types';

interface FloatingStickyNoteProps {
  note: Note;
  content: string;
  isDark: boolean;
  onChangeContent: (noteId: string, nextContent: string) => void;
  onOpenFullEditor: (note: Note) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

interface DocPiPWindow extends Window {
  document: Document;
}

interface DocPiPApi {
  requestWindow: (opts: { width: number; height: number }) => Promise<DocPiPWindow>;
}

export function FloatingStickyNote({
  note,
  content,
  isDark,
  onChangeContent,
  onOpenFullEditor,
  onNotify,
  onClose,
}: FloatingStickyNoteProps) {
  const [draft, setDraft] = useState(content);
  const [opacity, setOpacity] = useState(0.92);
  const [minimized, setMinimized] = useState(false);
  const [pos, setPos] = useState({ x: Math.max(24, window.innerWidth - 340), y: 92 });
  const draggingRef = useRef<{ dx: number; dy: number } | null>(null);
  const pipSupported =
    typeof window !== 'undefined' && 'documentPictureInPicture' in window;

  useEffect(() => {
    setDraft(content);
  }, [note.id, content]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 120, e.clientX - draggingRef.current.dx));
      const ny = Math.max(8, Math.min(window.innerHeight - 52, e.clientY - draggingRef.current.dy));
      setPos({ x: nx, y: ny });
    };
    const onUp = () => {
      draggingRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handlePopOutOSWindow = async () => {
    if (!pipSupported) {
      onNotify('Pinned inside app — OS pop-out needs Chromium/Desktop app.');
      return;
    }
    try {
      const api = (
        window as unknown as { documentPictureInPicture: DocPiPApi }
      ).documentPictureInPicture;
      const pipWin = await api.requestWindow({ width: 320, height: 360 });
      pipWin.document.title = note.title || 'EchoFlow Sticky';
      const style = pipWin.document.createElement('style');
      style.textContent = `
        * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
        body { margin: 0; height: 100vh; display: flex; flex-direction: column;
          background: ${isDark ? '#141A26' : '#FFFBF0'};
          color: ${isDark ? '#F1F3F5' : '#18181B'}; }
        header { padding: 10px 12px; font-weight: 700; font-size: 13px;
          border-bottom: 1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'};
          display: flex; align-items: center; justify-content: space-between; }
        textarea { flex: 1; width: 100%; border: 0; outline: none; resize: none;
          padding: 12px; background: transparent; color: inherit;
          font-size: 13px; line-height: 1.6; }
        footer { padding: 6px 12px; font-size: 10.5px; opacity: 0.6;
          border-top: 1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}; }
      `;
      pipWin.document.head.appendChild(style);
      const header = pipWin.document.createElement('header');
      header.textContent = note.title || 'Untitled Note';
      const ta = pipWin.document.createElement('textarea');
      ta.value = draft;
      ta.placeholder = 'Write quick notes over any video or app…';
      ta.addEventListener('input', () => {
        setDraft(ta.value);
        onChangeContent(note.id, ta.value);
      });
      const footer = pipWin.document.createElement('footer');
      footer.textContent = 'EchoFlow Sticky · Always on top';
      pipWin.document.body.append(header, ta, footer);
      onNotify('Popped out always-on-top sticky window!');
    } catch {
      onNotify('Could not open pop-out window. Keeping sticky pinned in app.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: 10 }}
      transition={{ duration: 0.18 }}
      style={{
        left: pos.x,
        top: pos.y,
        opacity,
      }}
      className={`fixed z-50 w-78 sm:w-82 rounded-2xl border shadow-2xl backdrop-blur-2xl overflow-hidden flex flex-col ${
        isDark
          ? 'border-amber-400/30 bg-[#151B28] text-[#F1F3F5]'
          : 'border-amber-500/35 bg-[#FFFBEF] text-[#1C1917]'
      }`}
    >
      {/* Drag Header */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          draggingRef.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
        }}
        className={`flex items-center justify-between gap-2 px-3 py-2 border-b cursor-grab active:cursor-grabbing select-none ${
          isDark
            ? 'border-white/10 bg-amber-400/12'
            : 'border-amber-500/20 bg-amber-400/18'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="h-3.5 w-3.5 opacity-65 shrink-0" />
          <Pin className="h-3 w-3 text-amber-500 shrink-0" />
          <span className="text-xs font-semibold truncate">
            {note.title || 'Sticky Note'}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {pipSupported && (
            <button
              type="button"
              onClick={() => void handlePopOutOSWindow()}
              title="Pop out always-on-top OS window"
              aria-label="Pop out always-on-top window"
              className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            title={minimized ? 'Expand sticky' : 'Minimize sticky'}
            aria-label="Minimize sticky"
            className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close sticky"
            aria-label="Close sticky"
            className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <>
          <textarea
            value={draft}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              onChangeContent(note.id, next);
            }}
            rows={7}
            placeholder="Quick note, formula, or checklist…"
            className="w-full px-3.5 py-2.5 text-xs leading-relaxed bg-transparent outline-none resize-y min-h-[140px] max-h-[340px]"
          />

          <div
            className={`px-3 py-2 border-t flex items-center justify-between gap-2 text-[10.5px] ${
              isDark ? 'border-white/8 opacity-80' : 'border-black/8 opacity-80'
            }`}
          >
            <label className="inline-flex items-center gap-1.5">
              <span>Glass</span>
              <input
                type="range"
                min={0.55}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                aria-label="Sticky note opacity"
                className="w-16 accent-amber-500 cursor-pointer"
              />
            </label>
            <button
              type="button"
              onClick={() => onOpenFullEditor(note)}
              className="font-semibold text-amber-600 dark:text-amber-400 hover:underline underline-offset-2 cursor-pointer"
            >
              Open full note
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
}
