import { useEffect } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2,
  FileSpreadsheet,
  PanelLeft,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";

export const LAST_SEEN_VERSION_KEY = "echoflow_last_seen_version_v1";

export interface ReleaseNoteItem {
  title: string;
  description: string;
  tag: "New" | "Improved" | "Fixed";
}

export interface ReleaseManifest {
  version: string;
  codename: string;
  dateLabel: string;
  summary: string;
  highlights: ReleaseNoteItem[];
}

export const CURRENT_RELEASE_MANIFEST: ReleaseManifest = {
  version: "5.0.0",
  codename: "Eid-ul-Fitr Edition",
  dateLabel: "Latest Release · Till Eid-ul-Fitr",
  summary:
    "A major finance, spreadsheet, sidebar, and update-reliability release. Your local notes, wallets, Vault PIN, habits, and Ramadan 2027 records remain untouched.",
  highlights: [
    {
      tag: "New",
      title: "Full Finance Planner & Clay Savings Bank",
      description:
        "Animated Overview dashboard, Wallets & Cards, Bills & Ledger, interactive draggable Budget & Goal sliders, Savings Calendar, and the terracotta Matir Clay Savings Bank with continuous coin-drop animation.",
    },
    {
      tag: "New",
      title: "8-Tool Wealth Hub",
      description:
        "Zakat & Sadaqah Calculator (Gold/Silver Nisab presets synced with Ramadan 2027), Recurring Rules & Auto-Bills, Debt/Loan/IOU Tracker, Subscription Audit, Multi-Currency Net Worth, Receipt Photo Vault, 12-Month Forecast Chart, and Split Bills.",
    },
    {
      tag: "New",
      title: "Pro Excel Studio with XLSX & PDF Import",
      description:
        "Add/remove rows and columns freely, AutoSum, sorting, freeze Row 1, column resize, wrap text, text color swatches, accounting formats, Find & Highlight, live Bar/Line charts, CSV export, and Salary/Zakat templates.",
    },
    {
      tag: "Improved",
      title: "Minimal Command Rail Sidebar",
      description:
        "Redesigned matte obsidian and warm-paper sidebar with solid-accent active tiles, single split-pane toggle button, crisp floating tooltips in collapsed mode, and zero horizontal or bulky scrollbar clutter.",
    },
    {
      tag: "Fixed",
      title: "Zero-Freeze Windows Auto-Update",
      description:
        'Fixed the Windows "Not Responding" hang when installing updates from Settings by saving your vault first, releasing UI threads smoothly, showing a clean restart screen, and adding this automatic What’s New popup.',
    },
    {
      tag: "Fixed",
      title: "Build & Cross-Platform Reliability",
      description:
        "Fixed collapsed active icon contrast, Capacitor config syntax, missing xlsx/pdfjs-dist dependencies, and full Android .gitignore rules.",
    },
  ],
};

function getItemIcon(title: string) {
  if (title.includes("Finance") || title.includes("Wealth")) return Wallet;
  if (title.includes("Excel")) return FileSpreadsheet;
  if (title.includes("Sidebar")) return PanelLeft;
  if (title.includes("Auto-Update")) return RefreshCw;
  return ShieldCheck;
}

interface WhatsNewModalProps {
  version: string;
  isDark: boolean;
  customNotes?: string;
  onOpenReel?: () => void;
  onClose: () => void;
}

export function WhatsNewModal({
  version,
  isDark,
  customNotes,
  onOpenReel,
  onClose,
}: WhatsNewModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const manifest = CURRENT_RELEASE_MANIFEST;
  const displayVersion = version || manifest.version;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[88vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark
            ? "bg-[#0E1117] border-white/12 text-[#F1F3F5]"
            : "bg-white border-black/10 text-[#14161A]"
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-start justify-between gap-4 shrink-0 ${
            isDark ? "border-white/10" : "border-black/8"
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--echo-accent) 16%, transparent)",
                color: "var(--echo-accent)",
              }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="whats-new-title"
                  className="text-base sm:text-lg font-bold tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  What&apos;s New in EchoFlow v{displayVersion}
                </h2>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--echo-accent)]/15 text-[var(--echo-accent)]">
                  {manifest.codename}
                </span>
              </div>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  isDark ? "text-[#9BA3B0]" : "text-[#5B6472]"
                }`}
              >
                {manifest.summary}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close release notes"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
              isDark
                ? "text-[#9BA3B0] hover:text-white hover:bg-white/10"
                : "text-[#6B7280] hover:text-[#14161A] hover:bg-black/6"
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Release Highlights */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {customNotes && customNotes.trim() && (
            <div
              className={`rounded-xl border p-3.5 text-xs whitespace-pre-wrap leading-relaxed ${
                isDark
                  ? "border-white/10 bg-white/[0.03] text-[#C8D0DC]"
                  : "border-black/8 bg-black/[0.025] text-[#374151]"
              }`}
            >
              {customNotes.trim()}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {manifest.highlights.map((item) => {
              const Icon = getItemIcon(item.title);
              const tagTone =
                item.tag === "New"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : item.tag === "Fixed"
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-sky-600 dark:text-sky-400";

              return (
                <div
                  key={item.title}
                  className={`rounded-xl border p-3.5 space-y-1.5 ${
                    isDark
                      ? "border-white/[0.08] bg-white/[0.025]"
                      : "border-black/[0.07] bg-black/[0.018]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--echo-accent)]" />
                      <span>{item.title}</span>
                    </span>
                  </div>
                  <div className={`text-[11px] font-medium ${tagTone}`}>
                    {item.tag}
                  </div>
                  <p
                    className={`text-[11.5px] leading-relaxed ${
                      isDark ? "text-[#9BA3B0]" : "text-[#525866]"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            className={`pt-1 flex items-center gap-2 text-[11px] ${
              isDark ? "text-[#7E8796]" : "text-[#6B7280]"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span>
              {manifest.dateLabel} · All local data preserved across updates.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`px-5 py-3.5 border-t flex flex-wrap items-center justify-between gap-2.5 shrink-0 ${
            isDark
              ? "border-white/10 bg-white/[0.015]"
              : "border-black/8 bg-black/[0.015]"
          }`}
        >
          {onOpenReel ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReel();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                isDark
                  ? "border-white/12 text-[#C8D0DC] hover:bg-white/8"
                  : "border-black/12 text-[#374151] hover:bg-black/5"
              }`}
            >
              Open Release Reel
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
