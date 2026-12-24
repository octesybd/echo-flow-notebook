import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  KeyRound,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  clearActivatedLicense,
  loadActivatedLicense,
  OFFLINE_KEYGEN_SNIPPET,
  verifyAndActivateLicense,
  type ActivatedLicense,
} from "../lib/license";

interface LicenseKeyCardProps {
  onNotify: (msg: string) => void;
}

export function LicenseKeyCard({ onNotify }: LicenseKeyCardProps) {
  const [license, setLicense] = useState<ActivatedLicense | null>(() =>
    loadActivatedLicense(),
  );
  const [keyInput, setKeyInput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showKeygenHelp, setShowKeygenHelp] = useState(false);

  const handleActivate = async () => {
    if (!keyInput.trim()) return;
    setBusy(true);
    setError("");
    const result = await verifyAndActivateLicense(keyInput);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setLicense(result.license);
    setKeyInput("");
    onNotify(
      `EchoFlow ${result.license.payload.tier.toUpperCase()} activated offline!`,
    );
  };

  const handleDeactivate = () => {
    clearActivatedLicense();
    setLicense(null);
    onNotify("License removed from this device.");
  };

  return (
    <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#E5A235]" />
          <span className="text-xs font-semibold">
            EchoFlow Pro — Offline License Key (Ed25519)
          </span>
        </div>
        {license ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {license.payload.tier.toUpperCase()} Active
          </span>
        ) : (
          <span className="text-[10.5px] opacity-60">
            Works 100% offline · Zero login
          </span>
        )}
      </div>

      {license ? (
        <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/25 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Licensed to {license.payload.licensee}
            </div>
            <div className="text-[11px] opacity-70">
              Tier: {license.payload.tier.toUpperCase()}
              {license.payload.edition ? ` · ${license.payload.edition}` : ""} ·
              Issued {license.payload.issuedAt}
            </div>
          </div>
          <button
            type="button"
            onClick={handleDeactivate}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
            Remove
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] leading-relaxed">
            Have a key from bKash, Nagad, Rocket, Lemon Squeezy, or Gumroad?
            Paste it below to verify offline via Ed25519 signature — no internet
            or account required.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value);
                setError("");
              }}
              placeholder="EFP1.<payload>.<signature>"
              className="flex-1 px-3 py-2 rounded-xl border border-black/12 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.03] font-mono text-[11px] outline-none focus:ring-2 focus:ring-[#E5A235]"
            />
            <button
              type="button"
              disabled={busy || !keyInput.trim()}
              onClick={() => void handleActivate()}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              {busy ? "Verifying…" : "Activate Key"}
            </button>
          </div>
          {error && <p className="text-[11px] text-rose-500">{error}</p>}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => setShowKeygenHelp((v) => !v)}
          className="text-[10.5px] opacity-65 hover:opacity-100 underline cursor-pointer"
        >
          {showKeygenHelp
            ? "Hide seller keygen guide"
            : "Seller guide: Generate Ed25519 keys offline"}
        </button>
        {showKeygenHelp && (
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(OFFLINE_KEYGEN_SNIPPET);
              onNotify("Copied Node.js offline Ed25519 keygen script!");
            }}
            className="inline-flex items-center gap-1 text-[10.5px] text-[#E5A235] hover:underline cursor-pointer"
          >
            <Copy className="h-3 w-3" />
            Copy script
          </button>
        )}
      </div>

      {showKeygenHelp && (
        <pre className="rounded-xl bg-black/85 text-neutral-200 p-3 text-[10px] font-mono overflow-x-auto leading-relaxed">
          {OFFLINE_KEYGEN_SNIPPET}
        </pre>
      )}
    </section>
  );
}
