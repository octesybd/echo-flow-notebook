import { useState } from 'react';
import { motion } from 'motion/react';
import { FolderPlus, Trash2, X } from 'lucide-react';
import type { CustomColorScheme, NoteColorKey, NoteFolder } from '../types';
import { BUILT_IN_COLOR_KEYS, BUILT_IN_PALETTES, resolvePalette } from '../lib/palettes';
import { getMinimalIcon, NOTE_ICON_OPTIONS } from '../lib/noteCovers';

interface FolderModalProps {
  editingFolder: NoteFolder | null;
  allFolders?: NoteFolder[];
  existingNames: string[];
  customPalettes: CustomColorScheme[];
  noteCount?: number;
  onSave: (data: {
    id?: string;
    name: string;
    color: NoteColorKey;
    customHex?: string;
    iconKey?: string;
    parentId?: string;
    previousName?: string;
  }) => void;
  onDelete?: (folder: NoteFolder) => void;
  onClose: () => void;
}

export function FolderModal({
  editingFolder,
  allFolders = [],
  existingNames,
  customPalettes,
  noteCount = 0,
  onSave,
  onDelete,
  onClose,
}: FolderModalProps) {
  const [name, setName] = useState(editingFolder?.name ?? '');
  const [color, setColor] = useState<NoteColorKey>(editingFolder?.color ?? 'amber');
  const [iconKey, setIconKey] = useState<string>(editingFolder?.iconKey ?? 'folder');
  const [parentId, setParentId] = useState<string>(editingFolder?.parentId ?? '');
  const [useCustomHex, setUseCustomHex] = useState(Boolean(editingFolder?.customHex));
  const [customHex, setCustomHex] = useState(
    editingFolder?.customHex ?? resolvePalette(editingFolder?.color ?? 'amber', customPalettes).swatch
  );
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Exclude self and descendants from parent options to avoid circular trees
  const validParents = allFolders.filter((candidate) => {
    if (!editingFolder) return true;
    if (candidate.id === editingFolder.id) return false;
    let cur: NoteFolder | undefined = candidate;
    const seen = new Set<string>();
    while (cur?.parentId && !seen.has(cur.id)) {
      if (cur.parentId === editingFolder.id) return false;
      seen.add(cur.id);
      cur = allFolders.find((f) => f.id === cur?.parentId);
    }
    return true;
  });

  const previewSwatch = useCustomHex
    ? customHex
    : resolvePalette(color, customPalettes).swatch;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a folder name.');
      return;
    }
    if (trimmed.length > 40) {
      setError('Keep folder names under 40 characters.');
      return;
    }
    const lower = trimmed.toLowerCase();
    const duplicate = existingNames.some(
      (n) =>
        n.toLowerCase() === lower &&
        (!editingFolder || n.toLowerCase() !== editingFolder.name.toLowerCase())
    );
    if (duplicate) {
      setError('A folder with this name already exists.');
      return;
    }

    onSave({
      id: editingFolder?.id,
      name: trimmed,
      color,
      customHex: useCustomHex ? customHex : undefined,
      iconKey: iconKey || undefined,
      parentId: parentId || undefined,
      previousName: editingFolder?.name,
    });
    onClose();
  };

  const ActiveFolderIcon = getMinimalIcon(iconKey);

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
        className="w-full max-w-md rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2">
            <FolderPlus className="h-4 w-4 text-[#E5A235]" />
            <h3
              className="text-base font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {editingFolder ? 'Edit Folder' : 'New Folder'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close folder dialog"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="folder-name-input"
              className="block text-xs font-medium text-[#374151] dark:text-[#C4CBD6] mb-1.5"
            >
              Folder name
            </label>
            <div className="flex items-center gap-2.5">
              <span
                className="h-9 w-9 rounded-xl shrink-0 border border-black/10 dark:border-white/15 flex items-center justify-center text-neutral-950"
                style={{ backgroundColor: previewSwatch }}
              >
                {ActiveFolderIcon && <ActiveFolderIcon className="h-4 w-4" />}
              </span>
              <input
                id="folder-name-input"
                type="text"
                autoFocus
                maxLength={40}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="e.g. University, Projects, Recipes"
                className="flex-1 rounded-xl border border-black/12 dark:border-white/14 bg-[#F7F6F2] dark:bg-[#0D1015] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
              />
            </div>
            {error && <p className="mt-1.5 text-xs text-rose-500">{error}</p>}
          </div>

          {validParents.length > 0 && (
            <div>
              <label
                htmlFor="folder-parent-select"
                className="block text-xs font-medium text-[#374151] dark:text-[#C4CBD6] mb-1.5"
              >
                Parent folder (optional sub-folder)
              </label>
              <select
                id="folder-parent-select"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-xl border border-black/12 dark:border-white/14 bg-[#F7F6F2] dark:bg-[#0D1015] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
              >
                <option value="">None (Top-level folder)</option>
                {validParents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="text-xs font-medium text-[#374151] dark:text-[#C4CBD6] mb-2">
              Note theme & folder color
            </div>
            <div className="flex flex-wrap gap-2">
              {BUILT_IN_COLOR_KEYS.map((k) => {
                const p = BUILT_IN_PALETTES[k];
                const selected = !useCustomHex && color === k;
                return (
                  <button
                    key={k}
                    type="button"
                    title={p.label}
                    onClick={() => {
                      setColor(k);
                      setUseCustomHex(false);
                    }}
                    className={`h-8 w-8 rounded-lg cursor-pointer transition-transform ${
                      selected
                        ? 'ring-2 ring-[#E5A235] ring-offset-2 ring-offset-white dark:ring-offset-[#14171D] scale-105'
                        : 'hover:scale-105 opacity-90 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: p.swatch }}
                  />
                );
              })}
              {customPalettes.map((cp) => {
                const key: NoteColorKey = `custom:${cp.id}`;
                const selected = !useCustomHex && color === key;
                return (
                  <button
                    key={cp.id}
                    type="button"
                    title={cp.name}
                    onClick={() => {
                      setColor(key);
                      setUseCustomHex(false);
                    }}
                    className={`h-8 w-8 rounded-lg cursor-pointer border border-white/25 transition-transform ${
                      selected
                        ? 'ring-2 ring-[#E5A235] ring-offset-2 scale-105'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: cp.accent }}
                  />
                );
              })}
            </div>
          </div>

          {/* Minimalist Folder Icon Picker */}
          <div>
            <div className="text-xs font-medium text-[#374151] dark:text-[#C4CBD6] mb-2">
              Folder icon
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {NOTE_ICON_OPTIONS.slice(0, 16).map((opt) => {
                const selected = iconKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    title={opt.label}
                    aria-label={`Folder icon: ${opt.label}`}
                    onClick={() => setIconKey(opt.key)}
                    className={`h-8 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--echo-accent)] bg-[var(--echo-accent)]/18 text-[var(--echo-accent)]'
                        : 'border-black/8 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <opt.Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional custom hex badge color */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F6F2] dark:bg-[#0D1015]">
            <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useCustomHex}
                onChange={(e) => setUseCustomHex(e.target.checked)}
                className="rounded accent-[#E5A235]"
              />
              <span>Custom folder color hex</span>
            </label>
            <input
              type="color"
              value={customHex}
              onChange={(e) => {
                setCustomHex(e.target.value);
                setUseCustomHex(true);
              }}
              aria-label="Pick custom folder color"
              className="h-6 w-9 rounded border-0 bg-transparent cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/8 dark:border-white/10">
            {editingFolder && onDelete ? (
              !confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(editingFolder);
                    onClose();
                  }}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                >
                  {noteCount > 0 ? `Remove (keeps ${noteCount} notes)` : 'Confirm delete'}
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
              >
                {editingFolder ? 'Save Folder' : 'Create Folder'}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
