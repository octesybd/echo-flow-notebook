import { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, ShieldCheck, Unlock, X } from 'lucide-react';
import type { Note } from '../types';

interface EncryptModalProps {
  note: Note;
  isCurrentlyUnlocked: boolean;
  onClose: () => void;
  onEncryptNote: (note: Note, passphrase: string) => Promise<void>;
  onLockNote: (note: Note) => void;
  onRemoveEncryption: (note: Note, passphrase: string) => Promise<void>;
}

export function EncryptModal({
  note,
  isCurrentlyUnlocked,
  onClose,
  onEncryptNote,
  onLockNote,
  onRemoveEncryption,
}: EncryptModalProps) {
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleEncrypt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passphrase.length < 4) {
      setError('Use at least 4 characters for your passphrase.');
      return;
    }
    if (passphrase !== confirm) {
      setError('Passphrases do not match.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await onEncryptNote(note, passphrase);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Encryption failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase) return;
    setBusy(true);
    setError('');
    try {
      await onRemoveEncryption(note, passphrase);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect passphrase.');
    } finally {
      setBusy(false);
    }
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
        className="w-full max-w-md rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#E5A235]" />
            <h3
              className="text-base font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {note.isEncrypted ? 'Manage Note Encryption' : 'Encrypt Note'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close encryption modal"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {!note.isEncrypted ? (
            <form onSubmit={handleEncrypt} className="space-y-4">
              <p className="text-xs leading-relaxed text-[#6B7280] dark:text-[#98A0AE]">
                Encrypted locally using <strong>PBKDF2 (100,000 iterations, SHA-256)</strong> and{' '}
                <strong>AES-GCM-256</strong> via Web Crypto. Only ciphertext is stored in IndexedDB
                and sent during sync.
              </p>
              <div>
                <label className="block text-xs font-medium mb-1.5">Passphrase</label>
                <input
                  type="password"
                  autoFocus
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Enter a strong passphrase"
                  className="w-full rounded-lg border border-black/12 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">Confirm passphrase</label>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter passphrase"
                  className="w-full rounded-lg border border-black/12 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                />
              </div>
              {error && <p className="text-xs text-rose-500">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || !passphrase}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-50 cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  {busy ? 'Encrypting…' : 'Encrypt & Lock'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {isCurrentlyUnlocked && (
                <div className="p-4 rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F7F5] dark:bg-[#0D1015] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold">Currently unlocked in memory</div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                      Clear the decrypted copy immediately.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onLockNote(note);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Lock Now
                  </button>
                </div>
              )}

              <form onSubmit={handleRemove} className="space-y-3">
                <h4 className="text-xs font-semibold">Remove encryption permanently</h4>
                <p className="text-xs text-[#6B7280] dark:text-[#98A0AE]">
                  Verify your current passphrase to convert this note back to standard Markdown.
                </p>
                <input
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Current passphrase"
                  className="w-full rounded-lg border border-black/12 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                />
                {error && <p className="text-xs text-rose-500">{error}</p>}
                <button
                  type="submit"
                  disabled={busy || !passphrase}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 disabled:opacity-45 cursor-pointer"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  {busy ? 'Decrypting…' : 'Decrypt Permanently'}
                </button>
              </form>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
