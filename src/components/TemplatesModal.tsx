import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Download, FilePenLine, FileText, FolderPlus, Package, Sparkles, X } from 'lucide-react';
import {
  buildTemplateVariables,
  getHijriDateLabel,
  NOTE_TEMPLATES,
  type NoteTemplate,
} from '../lib/templates';
import { getCoverPreset, getMinimalIcon } from '../lib/noteCovers';
import {
  buildEchoVaultPackJson,
  STARTER_VAULT_PACKS,
  type StarterVaultPack,
} from '../lib/starterPacks';

interface TemplatesModalProps {
  authorName?: string;
  onSelect: (template: NoteTemplate, asDraft: boolean) => void;
  onInstallPack?: (pack: StarterVaultPack) => void;
  onClose: () => void;
}

export function TemplatesModal({
  authorName,
  onSelect,
  onInstallPack,
  onClose,
}: TemplatesModalProps) {
  const [tab, setTab] = useState<'templates' | 'packs'>('templates');
  const [category, setCategory] = useState<string>('All');

  const categories = useMemo(() => {
    const uniq = Array.from(new Set(NOTE_TEMPLATES.map((t) => t.category)));
    return ['All', ...uniq];
  }, []);

  const filteredTemplates = useMemo(
    () =>
      category === 'All'
        ? NOTE_TEMPLATES
        : NOTE_TEMPLATES.filter((t) => t.category === category),
    [category]
  );

  const livePreviewVars = useMemo(
    () => buildTemplateVariables({ author: authorName || 'Me' }),
    [authorName]
  );

  const hijriToday = useMemo(() => getHijriDateLabel(), []);

  const handleDownloadPack = (pack: StarterVaultPack) => {
    const json = buildEchoVaultPackJson(pack);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.id}.echovault`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl border border-black/10 dark:border-white/14 bg-white/92 dark:bg-[#121824]/92 backdrop-blur-2xl text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#E5A235]" />
              <h3 className="text-base font-semibold" style={{ fontFamily: 'var(--font-display)' }}>
                Smart Template Gallery
              </h3>
            </div>
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
              <button
                type="button"
                onClick={() => setTab('templates')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'templates' ? 'bg-(--echo-accent) text-(--echo-accent-fg)' : 'opacity-70 hover:opacity-100'
                }`}
              >
                Smart Templates
              </button>
              <button
                type="button"
                onClick={() => setTab('packs')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'packs' ? 'bg-(--echo-accent) text-(--echo-accent-fg)' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                Starter Vault Packs
              </button>
            </div>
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

        {tab === 'packs' ? (
          <div className="p-6 space-y-4 max-h-[74vh] overflow-y-auto">
            <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
              One-click installable <code>.echovault</code> bundles designed for students, doctors, freelancers, and indie founders. Download or import straight into a dedicated folder.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {STARTER_VAULT_PACKS.map((pack) => (
                <div
                  key={pack.id}
                  className="flex flex-col justify-between rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F6F2]/85 dark:bg-[#10131A]/85 p-4 hover:border-[#E5A235]/60 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: pack.swatch }}>
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: pack.swatch }} />
                        {pack.badge}
                      </span>
                      <span className="opacity-60 tabular-nums">{pack.notes.length} notes</span>
                    </div>
                    <h4 className="text-sm font-semibold" style={{ fontFamily: 'var(--font-display)' }}>
                      {pack.name}
                    </h4>
                    <p className="text-[11px] opacity-60">{pack.audience}</p>
                    <p className="text-xs leading-relaxed text-[#525866] dark:text-[#9BA3B0]">
                      {pack.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-black/8 dark:border-white/8 space-y-2">
                    <div className="text-[10.5px] opacity-60">{pack.priceHint}</div>
                    <div className="flex items-center gap-2">
                      {onInstallPack && (
                        <button
                          type="button"
                          onClick={() => {
                            onInstallPack(pack);
                            onClose();
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
                        >
                          <FolderPlus className="h-3.5 w-3.5" />
                          Install Pack
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownloadPack(pack)}
                        title="Download .echovault pack"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        .echovault
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-h-[76vh] overflow-y-auto">
            {/* Auto-Fill Variable Strip + Category Tabs */}
            <div className="px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1">
                {categories.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-semibold'
                          : 'bg-black/[0.04] dark:bg-white/[0.05] opacity-75 hover:opacity-100'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] opacity-65 tabular-nums">
                Auto-fills: {livePreviewVars.date} · {hijriToday}
              </div>
            </div>

            <div className="p-6 pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTemplates.map((tpl) => {
                const cover = getCoverPreset(tpl.coverId);
                const Icon = getMinimalIcon(tpl.iconKey);
                return (
                  <div
                    key={tpl.id}
                    className="flex flex-col justify-between rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F6F2]/85 dark:bg-[#10151F]/85 overflow-hidden hover:border-[var(--echo-accent)]/65 transition-all hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    <div>
                      {/* Mini Cover Banner Preview */}
                      <div
                        className="h-14 relative flex items-end px-3.5 pb-2"
                        style={{
                          background: cover?.css ?? 'linear-gradient(120deg, #1E293B, #334155)',
                        }}
                      >
                        <span className="h-7 w-7 rounded-lg bg-white/90 dark:bg-[#111723]/90 text-[#14161A] dark:text-[#F1F3F5] flex items-center justify-center shadow-sm">
                          {Icon ? <Icon className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                        </span>
                      </div>

                      <div className="p-4 pt-3">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-[#8E96A4] mb-1">
                          <span>{tpl.category}</span>
                          {tpl.folderHint && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{tpl.folderHint}</span>
                            </>
                          )}
                          {tpl.wordGoal && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{tpl.wordGoal}w</span>
                            </>
                          )}
                        </div>
                        <h4 className="text-sm font-semibold mb-1" style={{ fontFamily: 'var(--font-display)' }}>
                          {tpl.name}
                        </h4>
                        <p className="text-xs leading-relaxed text-[#525866] dark:text-[#9BA3B0]">
                          {tpl.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-black/8 dark:border-white/8 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(tpl, false);
                          onClose();
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Use Template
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
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
