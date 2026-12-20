import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Lock } from "lucide-react";
import { getInitials, verifyVaultPin } from "../lib/profile";

interface VaultLockScreenProps {
  displayName: string;
  pinSalt?: string;
  pinHash?: string;
  decoyPinSalt?: string;
  decoyPinHash?: string;
  onUnlock: () => void;
  onUnlockDecoy?: () => void;
}

export function VaultLockScreen({
  displayName,
  pinSalt,
  pinHash,
  decoyPinSalt,
  decoyPinHash,
  onUnlock,
  onUnlockDecoy,
}: VaultLockScreenProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!cleaned) return;
    setChecking(true);
    setError("");
    const ok = await verifyVaultPin(cleaned, pinSalt, pinHash);
    if (ok) {
      setChecking(false);
      setPin("");
      onUnlock();
      return;
    }
    if (decoyPinHash && decoyPinSalt && onUnlockDecoy) {
      const isDecoy = await verifyVaultPin(cleaned, decoyPinSalt, decoyPinHash);
      if (isDecoy) {
        setChecking(false);
        setPin("");
        onUnlockDecoy();
        return;
      }
    }
    setChecking(false);
    setError("Incorrect vault PIN. Please try again.");
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-4"
      role="dialog"
      aria-modal="true"
      aria-label="EchoFlow Vault Locked"
    >
      <motion.form
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-sm rounded-3xl border border-white/12 bg-[var(--echo-sidebar-dark)] text-[#F1F3F5] p-7 shadow-2xl space-y-5 text-center"
      >
        <div className="mx-auto h-14 w-14 rounded-2xl bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] flex items-center justify-center text-lg font-bold shadow-lg">
          {displayName ? (
            getInitials(displayName)
          ) : (
            <Lock className="h-6 w-6" />
          )}
        </div>

        <div>
          <h1
            className="text-xl font-bold tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            EchoFlow Vault Locked
          </h1>
          <p className="mt-1 text-xs text-[#98A0AE]">
            {displayName
              ? `Welcome back, ${displayName}. Enter your PIN to unlock.`
              : "Enter your vault PIN to continue."}
          </p>
        </div>

        <div className="space-y-2">
          <input
            type="password"
            autoFocus
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              if (error) setError("");
            }}
            placeholder="Enter Vault PIN"
            className="w-full text-center tracking-[0.35em] px-4 py-3 rounded-xl text-base border border-white/14 bg-white/[0.05] text-white placeholder:tracking-normal placeholder:text-sm placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
        </div>

        <button
          type="submit"
          disabled={checking || !pin.trim()}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-92 disabled:opacity-45 transition-opacity cursor-pointer"
        >
          <span>{checking ? "Verifying…" : "Unlock Workspace"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </motion.form>
    </motion.div>
  );
}
