import { useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Cloud,
  CloudOff,
  Download,
  Lock,
  Palette,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { CustomColorScheme, Note, NoteFolder } from "../types";
import {
  exportEncryptedVault,
  exportVaultJson,
  parseVaultBackup,
} from "../lib/export";

interface SyncCloudModalProps {
  isAuthenticated: boolean;
  localAutoSave?: boolean;
  userEmail?: string;
  isOnline: boolean;
  simulatedOffline: boolean;
  pendingCount: number;
  lastSyncedAt: number | null;
  syncing: boolean;
  notes: Note[];
  folders?: NoteFolder[];
  customPalettes: CustomColorScheme[];
  onOpenAuth: (mode: "login" | "signup") => void;
  onToggleSimulatedOffline: () => void;
  onSyncNow: () => Promise<void>;
  onImportVault: (
    notes: Note[],
    palettes: CustomColorScheme[],
    folders?: NoteFolder[],
  ) => Promise<void>;
  onAddCustomPalette: (palette: CustomColorScheme) => Promise<void>;
  onDeleteCustomPalette: (id: string) => Promise<void>;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function SyncCloudModal({
  isAuthenticated,
  localAutoSave = false,
  userEmail,
  isOnline,
  simulatedOffline,
  pendingCount,
  lastSyncedAt,
  syncing,
  notes,
  folders = [],
  customPalettes,
  onOpenAuth,
  onToggleSimulatedOffline,
  onSyncNow,
  onImportVault,
  onAddCustomPalette,
  onDeleteCustomPalette,
  onClose,
  onNotify,
}: SyncCloudModalProps) {
  const [tab, setTab] = useState<"sync" | "palettes">("sync");
  const fileRef = useRef<HTMLInputElement>(null);
  const [encPassphrase, setEncPassphrase] = useState("");
  const [showEncExport, setShowEncExport] = useState(false);
  const [pendingImportText, setPendingImportText] = useState<string | null>(
    null,
  );
  const [importPassphrase, setImportPassphrase] = useState("");

  // New custom palette form state
  const [pName, setPName] = useState("Ocean Ink");
  const [pAccent, setPAccent] = useState("#38BDF8");
  const [pDarkBg, setPDarkBg] = useState("#0F1E29");
  const [pDarkText, setPDarkText] = useState("#E0F2FE");
  const [pLightBg, setPLightBg] = useState("#E0F2FE");
  const [pLightText, setPLightText] = useState("#0C2233");

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      try {
        const data = await parseVaultBackup(text);
        await onImportVault(data.notes, data.customPalettes, data.folders);
        onNotify(`Imported ${data.notes.length} notes into your vault.`);
      } catch (err) {
        if (err instanceof Error && err.message === "PASSPHRASE_REQUIRED") {
          setPendingImportText(text);
          setImportPassphrase("");
          return;
        }
        onNotify(err instanceof Error ? err.message : "Invalid vault file.");
      }
    } catch {
      onNotify("Could not read that backup file.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleEncryptedImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingImportText || !importPassphrase) return;
    try {
      const data = await parseVaultBackup(pendingImportText, importPassphrase);
      await onImportVault(data.notes, data.customPalettes, data.folders);
      setPendingImportText(null);
      setImportPassphrase("");
      onNotify(`Decrypted & imported ${data.notes.length} notes.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Incorrect passphrase.");
    }
  };

  const handleCreatePalette = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    await onAddCustomPalette({
      id: `pal-${Date.now()}`,
      name: pName.trim(),
      accent: pAccent,
      darkBg: pDarkBg,
      darkText: pDarkText,
      lightBg: pLightBg,
      lightText: pLightText,
    });
    setPName("");
    onNotify(`Added custom color scheme "${pName.trim()}".`);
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
        className="w-full max-w-xl max-h-[86vh] flex flex-col rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-black/5 dark:bg-white/6">
            <button
              type="button"
              onClick={() => setTab("sync")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === "sync"
                  ? "bg-white dark:bg-[#1F242E] text-[#14161A] dark:text-white shadow-sm"
                  : "text-[#6B7280] dark:text-[#98A0AE]"
              }`}
            >
              <Cloud className="h-3.5 w-3.5" />
              Vault Backup & Sync
            </button>
            <button
              type="button"
              onClick={() => setTab("palettes")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === "palettes"
                  ? "bg-white dark:bg-[#1F242E] text-[#14161A] dark:text-white shadow-sm"
                  : "text-[#6B7280] dark:text-[#98A0AE]"
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Color Schemes
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === "sync" ? (
            <>
              {!isAuthenticated ? (
                <div className="p-5 rounded-xl border border-[#E5A235]/40 bg-[#E5A235]/10 space-y-3">
                  <div>
                    <div className="text-sm font-semibold">
                      {localAutoSave
                        ? "Local Device Vault Active"
                        : "Guest Mode · Data Not Saved"}
                    </div>
                    <p className="text-xs text-[#525866] dark:text-[#C4CBD6] mt-1 leading-relaxed">
                      {localAutoSave
                        ? "Your notes are auto-saved locally on this device in IndexedDB. Sign in anytime only if you want multi-device cloud sync."
                        : "You can explore and edit freely without an account, but changes stay in memory only. Enable Local Auto-Save in Settings or sign in to keep notes."}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth("signup");
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer whitespace-nowrap"
                    >
                      Create Account
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuth("login");
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-medium border border-black/14 dark:border-white/16 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap"
                    >
                      Sign In
                    </button>
                  </div>
                </div>
              ) : (
                /* Live Offline-First Sync Card */
                <div className="p-5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F5F1] dark:bg-[#0D1015] space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {isOnline ? (
                        <Cloud className="h-5 w-5 text-emerald-500 mt-0.5 shrink-0" />
                      ) : (
                        <CloudOff className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                      )}
                      <div>
                        <div className="text-sm font-semibold">
                          {isOnline
                            ? "Connected · Auto-Sync Active"
                            : "Offline Mode · Local IndexedDB"}
                        </div>
                        <div className="text-xs text-[#6B7280] dark:text-[#98A0AE] mt-0.5 tabular-nums">
                          {userEmail && (
                            <>
                              <span>{userEmail}</span>
                              <span aria-hidden="true"> · </span>
                            </>
                          )}
                          {notes.length} saved notes
                          <span aria-hidden="true"> · </span>
                          {pendingCount} pending{" "}
                          {pendingCount === 1 ? "change" : "changes"}
                          <span aria-hidden="true"> · </span>
                          {lastSyncedAt
                            ? `Last synced ${new Date(
                                lastSyncedAt,
                              ).toLocaleTimeString([], {
                                hour: "numeric",
                                minute: "2-digit",
                              })}`
                            : "Not yet synced"}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!isOnline || syncing}
                      onClick={() => void onSyncNow()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                      />
                      {syncing ? "Syncing…" : "Sync Now"}
                    </button>
                  </div>

                  <div className="pt-3 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium">
                        Test Offline Synchronization
                      </div>
                      <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                        Pause network sync, edit notes offline, then reconnect
                        to flush the queue automatically.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleSimulatedOffline}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        simulatedOffline
                          ? "border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300"
                          : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
                      }`}
                    >
                      {simulatedOffline ? "Reconnect Now" : "Go Offline"}
                    </button>
                  </div>
                </div>
              )}

              {/* Portable Cross-Platform Cloud Folder Backup */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                  Cross-Platform Cloud Storage Portable Vault
                </h4>
                <p className="text-xs leading-relaxed text-[#6B7280] dark:text-[#98A0AE]">
                  Export your entire vault (including encrypted AES-GCM
                  ciphertexts, attachments, and custom color schemes) as a
                  single portable <code>.echoflow.json</code> file to sync via{" "}
                  <strong>OneDrive</strong>, <strong>Google Drive</strong>,{" "}
                  <strong>Dropbox</strong>, or <strong>iCloud Drive</strong>{" "}
                  across Windows, macOS, and Linux.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowEncExport((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Export Encrypted (.echoflow)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportVaultJson(notes, customPalettes, folders);
                      onNotify("Exported portable EchoFlow JSON backup.");
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export JSON
                  </button>

                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json,.echoflow,.echovault"
                    className="hidden"
                    onChange={(e) => void handleFileImport(e)}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import (.echovault / .echoflow / .json)
                  </button>
                </div>

                {showEncExport && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (encPassphrase.length < 3) {
                        onNotify("Passphrase must be at least 3 characters.");
                        return;
                      }
                      void exportEncryptedVault(
                        { notes, folders, customPalettes },
                        encPassphrase,
                      ).then(() => {
                        setEncPassphrase("");
                        setShowEncExport(false);
                        onNotify("Exported AES-GCM encrypted .echoflow vault.");
                      });
                    }}
                    className="flex items-center gap-2 pt-2"
                  >
                    <input
                      type="password"
                      value={encPassphrase}
                      onChange={(e) => setEncPassphrase(e.target.value)}
                      placeholder="Set backup passphrase (min 3 chars)"
                      className="flex-1 rounded-lg border border-black/14 dark:border-white/14 bg-transparent px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] cursor-pointer"
                    >
                      Save .echoflow
                    </button>
                  </form>
                )}

                {pendingImportText && (
                  <form
                    onSubmit={(e) => void handleEncryptedImportSubmit(e)}
                    className="p-3.5 rounded-xl border border-[#E5A235]/40 bg-[#E5A235]/10 space-y-2"
                  >
                    <div className="text-xs font-semibold">
                      This backup is encrypted — enter passphrase to restore
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        autoFocus
                        value={importPassphrase}
                        onChange={(e) => setImportPassphrase(e.target.value)}
                        placeholder="Backup passphrase"
                        className="flex-1 rounded-lg border border-black/14 dark:border-white/14 bg-white dark:bg-[#0D1015] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] cursor-pointer"
                      >
                        Decrypt &amp; Import
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <form
                onSubmit={(e) => void handleCreatePalette(e)}
                className="space-y-4"
              >
                <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                  Create Custom Note Color Scheme
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs mb-1">Scheme name</label>
                    <input
                      type="text"
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="e.g. Midnight Pine"
                      className="w-full rounded-lg border border-black/12 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                    />
                  </div>
                  {[
                    { label: "Accent Swatch", val: pAccent, set: setPAccent },
                    {
                      label: "Dark Mode Surface",
                      val: pDarkBg,
                      set: setPDarkBg,
                    },
                    {
                      label: "Dark Mode Ink",
                      val: pDarkText,
                      set: setPDarkText,
                    },
                    {
                      label: "Light Mode Surface",
                      val: pLightBg,
                      set: setPLightBg,
                    },
                    {
                      label: "Light Mode Ink",
                      val: pLightText,
                      set: setPLightText,
                    },
                  ].map((f) => (
                    <label
                      key={f.label}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-black/10 dark:border-white/10 text-xs cursor-pointer"
                    >
                      <span>{f.label}</span>
                      <input
                        type="color"
                        value={f.val}
                        onChange={(e) => f.set(e.target.value)}
                        className="h-6 w-8 rounded border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  ))}
                </div>

                {/* Live dual preview */}
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className="rounded-xl p-3.5 border text-xs"
                    style={{
                      backgroundColor: pDarkBg,
                      color: pDarkText,
                      borderColor: `${pAccent}66`,
                    }}
                  >
                    <div className="font-semibold">Dark preview</div>
                    <div className="opacity-75 mt-0.5">
                      {pName || "Untitled scheme"}
                    </div>
                  </div>
                  <div
                    className="rounded-xl p-3.5 border text-xs"
                    style={{
                      backgroundColor: pLightBg,
                      color: pLightText,
                      borderColor: `${pAccent}66`,
                    }}
                  >
                    <div className="font-semibold">Light preview</div>
                    <div className="opacity-75 mt-0.5">
                      {pName || "Untitled scheme"}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!pName.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-45 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save Color Scheme
                </button>
              </form>

              {customPalettes.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-black/8 dark:border-white/10">
                  <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#98A0AE]">
                    Saved Custom Schemes
                  </h4>
                  {customPalettes.map((cp) => (
                    <div
                      key={cp.id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-black/10 dark:border-white/10"
                    >
                      <div className="flex items-center gap-2.5 text-xs font-medium">
                        <span
                          className="h-3.5 w-3.5 rounded-sm"
                          style={{ backgroundColor: cp.accent }}
                        />
                        {cp.name}
                      </div>
                      <button
                        type="button"
                        onClick={() => void onDeleteCustomPalette(cp.id)}
                        aria-label={`Delete ${cp.name}`}
                        className="p-1.5 rounded-lg hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
