import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { FileUp, FolderInput, X } from 'lucide-react';
import type { NoteFolder } from '../types';
import { parseMarkdownImport } from '../lib/wikiLinks';

interface ImportedItem {
  title: string;
  content: string;
  tags: string[];
  filename: string;
}

interface ImportMarkdownModalProps {
  folders: NoteFolder[];
  onImport: (items: ImportedItem[], folderName: string, asDrafts: boolean) => void;
  onClose: () => void;
}

export function ImportMarkdownModal({
  folders,
  onImport,
  onClose,
}: ImportMarkdownModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [targetFolder, setTargetFolder] = useState(folders[0]?.name ?? 'Ideas');
  const [asDrafts, setAsDrafts] = useState(false);
  const [queued, setQueued] = useState<ImportedItem[]>([]);
  const [dragging, setDragging] = useState(false);

  const readFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    const valid = Array.from(fileList).filter((f) =>
      /\.(md|markdown|txt)$/i.test(f.name)
    );
    const parsed: ImportedItem[] = [];
    for (const file of valid) {
      const text = await file.text();
      const info = parseMarkdownImport(text, file.name);
      parsed.push({ ...info, filename: file.name });
    }
    setQueued((prev) => [...prev, ...parsed]);
  };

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
        className="w-full max-w-lg rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2">
            <FolderInput className="h-4 w-4 text-[#E5A235]" />
            <h3
              className="text-base font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Import Markdown / Obsidian / Notion
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void readFiles(e.dataTransfer.files);
            }}
            onClick={() => fileRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
              dragging
                ? 'border-[#E5A235] bg-[#E5A235]/10'
                : 'border-black/15 dark:border-white/15 hover:border-[#E5A235]/60'
            }`}
          >
            <FileUp className="h-6 w-6 mx-auto mb-2 text-[#E5A235]" />
            <p className="text-sm font-medium">
              Drop <code>.md</code> or <code>.txt</code> files here, or click to browse
            </p>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-[#8E96A4]">
              Automatically reads YAML frontmatter titles, <code>#tags</code>, and H1 headings.
            </p>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              className="hidden"
              onChange={(e) => void readFiles(e.target.files)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="block font-medium mb-1 opacity-80">Destination folder</span>
              <select
                value={targetFolder}
                onChange={(e) => setTargetFolder(e.target.value)}
                className="w-full rounded-lg border border-black/12 dark:border-white/14 bg-[#F7F6F2] dark:bg-[#0D1015] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.name}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs self-end pb-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={asDrafts}
                onChange={(e) => setAsDrafts(e.target.checked)}
                className="rounded accent-[#E5A235]"
              />
              <span>Import into Drafts menu</span>
            </label>
          </div>

          {queued.length > 0 && (
            <div className="max-h-40 overflow-y-auto rounded-xl border border-black/10 dark:border-white/10 divide-y divide-black/6 dark:divide-white/6 text-xs">
              {queued.map((item, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 gap-2">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{item.title}</div>
                    <div className="text-[11px] opacity-65 truncate">
                      {item.filename}
                      {item.tags.length > 0 ? ` · ${item.tags.join(', ')}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQueued((prev) => prev.filter((_, idx) => idx !== i))}
                    className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                    aria-label={`Remove ${item.title}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/8 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={queued.length === 0}
              onClick={() => {
                onImport(queued, targetFolder, asDrafts);
                onClose();
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-40 cursor-pointer"
            >
              Import {queued.length > 0 ? `${queued.length} ` : ''}
              {queued.length === 1 ? 'Note' : 'Notes'}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
