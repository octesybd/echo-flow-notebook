import { motion } from 'motion/react';
import { ArrowUpRight, FilePenLine, StickyNote, Trash2, X } from 'lucide-react';

interface ScratchpadDrawerProps {
  value: string;
  onChange: (next: string) => void;
  onPromote: (asDraft: boolean) => void;
  onClose: () => void;
}

export function ScratchpadDrawer({
  value,
  onChange,
  onPromote,
  onClose,
}: ScratchpadDrawerProps) {
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 18, scale: 0.97 }}
      transition={{ duration: 0.16 }}
      className="fixed bottom-5 right-5 z-40 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-[#E5A235]/40 bg-[#FFF9EB] dark:bg-[#1B1810] text-[#2B2210] dark:text-[#F8ECCE] shadow-2xl overflow-hidden no-print"
    >
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5A235]/25">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <StickyNote className="h-3.5 w-3.5 text-[#E5A235]" />
          <span>Quick Scratchpad</span>
          <span className="opacity-55 font-normal tabular-nums">· {words}w</span>
        </div>
        <div className="flex items-center gap-1">
          {value.trim() && (
            <button
              type="button"
              onClick={() => onChange('')}
              title="Clear scratchpad"
              className="p-1 rounded-md opacity-60 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scratchpad"
            className="p-1 rounded-md opacity-70 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus
        placeholder="Jot down a fleeting thought, link, or reminder… (Ctrl+Shift+N)"
        className="w-full h-48 resize-none bg-transparent px-4 py-3 text-sm leading-relaxed placeholder:opacity-45 focus:outline-none"
      />

      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-t border-[#E5A235]/20 bg-black/[0.025] dark:bg-black/20">
        <button
          type="button"
          disabled={!value.trim()}
          onClick={() => onPromote(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-[#E5A235]/35 hover:bg-[#E5A235]/15 disabled:opacity-40 cursor-pointer"
        >
          <FilePenLine className="h-3 w-3" />
          Save as Draft
        </button>
        <button
          type="button"
          disabled={!value.trim()}
          onClick={() => onPromote(false)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-40 cursor-pointer"
        >
          Promote to Note
          <ArrowUpRight className="h-3 w-3" />
        </button>
      </div>
    </motion.div>
  );
}
