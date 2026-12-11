import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Check, Coffee, Copy, Heart, Sparkles, X } from "lucide-react";

// Update these two numbers with your real bKash & Nagad personal numbers before building v1.4.0
export const CREATOR_PAYMENT_CHANNELS = [
  {
    id: "bkash",
    name: "bKash",
    type: "Personal · Send Money",
    number: "01627562313",
    accentHex: "#E2136E",
    shortCode: "bK",
  },
  {
    id: "nagad",
    name: "Nagad",
    type: "Personal · Send Money",
    number: "01627562313",
    accentHex: "#F26522",
    shortCode: "Ng",
  },
] as const;

interface SupportCreatorModalProps {
  onDismissForever?: () => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function SupportCreatorModal({
  onDismissForever,
  onClose,
  onNotify,
}: SupportCreatorModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleCopy = async (id: string, name: string, number: string) => {
    const clean = number.replace(/[^0-9+]/g, "") || number;
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedId(id);
      onNotify(
        `Copied ${name} number (${number}). Thank you for your kindness!`,
      );
      window.setTimeout(
        () => setCopiedId((prev) => (prev === id ? null : prev)),
        2200,
      );
    } catch {
      onNotify(`${name} number: ${number}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Support Mustaquim Ahmad"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 bg-[var(--echo-bg-light)] dark:bg-[var(--echo-bg-dark)] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl"
      >
        {/* Top Header */}
        <div className="px-6 pt-5 pb-4 border-b border-black/8 dark:border-white/8 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[var(--echo-accent)]/15 text-[var(--echo-accent)] flex items-center justify-center shrink-0">
              <Heart className="h-5 w-5 fill-current" />
            </div>
            <div>
              <h2
                className="text-lg font-bold tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Show Care &amp; Support
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                Every menu &amp; feature in EchoFlow is 100% free forever
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support dialog"
            className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/8 dark:hover:bg-white/10 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Personal Letter from Mustaquim Ahmad */}
          <div className="space-y-2.5 text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
            <p>
              Thank you for writing, planning, and organizing your thoughts in{" "}
              <span className="font-semibold text-[#14161A] dark:text-white">
                EchoFlow
              </span>
              . Every single menu, view, encryption vault, reminder alert, and
              update is built to remain{" "}
              <span className="font-semibold text-[var(--echo-accent)]">
                completely free
              </span>{" "}
              for everyone—with zero paywalls or subscriptions.
            </p>
            <p>
              If EchoFlow brings calm and clarity to your daily work and you
              would like to show a little care in return, any contribution you
              choose—large or small—directly supports future updates and keeps
              this studio independent.
            </p>
            <div className="pt-1 flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              <Coffee className="h-3.5 w-3.5 text-[var(--echo-accent)] shrink-0" />
              <span>
                With gratitude,{" "}
                <strong className="font-semibold text-[#14161A] dark:text-white">
                  Mustaquim Ahmad
                </strong>{" "}
                · Owner &amp; Creator of EchoFlow
              </span>
            </div>
          </div>

          {/* bKash & Nagad Payment Rows */}
          <div className="rounded-xl border border-black/10 dark:border-white/10 divide-y divide-black/8 dark:divide-white/8 overflow-hidden bg-white/55 dark:bg-white/[0.025]">
            {CREATOR_PAYMENT_CHANNELS.map((ch) => {
              const copied = copiedId === ch.id;
              return (
                <div
                  key={ch.id}
                  className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="h-9 w-9 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{ backgroundColor: ch.accentHex }}
                    >
                      {ch.shortCode}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#14161A] dark:text-white">
                        {ch.name}
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                        {ch.type}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 ml-auto">
                    <span className="font-mono text-sm font-semibold tabular-nums tracking-wide text-[#14161A] dark:text-white">
                      {ch.number}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(ch.id, ch.name, ch.number)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-black/12 dark:border-white/14 hover:bg-black/6 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[var(--echo-accent)] shrink-0" />
            <span>
              Send any amount you wish via bKash or Nagad — even a kind thought
              is appreciated!
            </span>
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-black/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-3 bg-black/[0.02] dark:bg-white/[0.02]">
          {onDismissForever ? (
            <button
              type="button"
              onClick={() => {
                onDismissForever();
                onClose();
              }}
              className="text-xs text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
            >
              Don&apos;t remind me automatically
            </button>
          ) : (
            <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
              EchoFlow · Powered by Octesy
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer"
          >
            Back to Workspace
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
