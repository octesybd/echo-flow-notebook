import { motion } from 'motion/react';
import { FilePenLine, FileText, Sparkles, X } from 'lucide-react';
import { NOTE_TEMPLATES, type NoteTemplate } from '../lib/templates';
import { BUILT_IN_PALETTES } from '../lib/palettes';

interface TemplatesModalProps {
  onSelect: (template: NoteTemplate, asDraft: boolean) => void;
  onClose: () => void;
}

export function TemplatesModal({ onSelect, onClose }: TemplatesModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E5A235]" />
            <h3
              className="text-base font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Reusable Templates
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close templates"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[72vh] overflow-y-auto">
          {NOTE_TEMPLATES.map((tpl) => {
            const swatch =
              tpl.color.startsWith('custom:')
                ? '#E5A235'
                : BUILT_IN_PALETTES[tpl.color as keyof typeof BUILT_IN_PALETTES].swatch;
            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F6F2] dark:bg-[#10131A] p-4 hover:border-[#E5A235]/60 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#8E96A4] mb-2">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: swatch }}
                    />
                    <span>{tpl.category}</span>
                    {tpl.wordGoal && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{tpl.wordGoal}w goal</span>
                      </>
                    )}
                  </div>
                  <h4
                    className="text-sm font-semibold mb-1.5"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {tpl.name}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#525866] dark:text-[#9BA3B0]">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-black/8 dark:border-white/8 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(tpl, false);
                      onClose();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Use Note
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(tpl, true);
                      onClose();
                    }}
                    title="Create as Draft"
                    className="p-1.5 rounded-lg border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <FilePenLine className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}
