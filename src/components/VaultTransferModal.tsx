import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import QRCode from "qrcode";
import jsQR from "jsqr";
import {
  Camera,
  CameraOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Lock,
  Pause,
  Play,
  QrCode,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import type { CustomColorScheme, Note, NoteFolder } from "../types";
import {
  buildEncryptedVaultEnvelopeString,
  exportEncryptedVault,
  parseQrTransferChunk,
  parseVaultBackup,
  splitQrTransferChunks,
} from "../lib/export";

interface VaultTransferModalProps {
  notes: Note[];
  folders: NoteFolder[];
  customPalettes: CustomColorScheme[];
  onImportVault: (
    notes: Note[],
    palettes: CustomColorScheme[],
    folders?: NoteFolder[],
  ) => Promise<void>;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export function VaultTransferModal({
  notes,
  folders,
  customPalettes,
  onImportVault,
  onNotify,
  onClose,
}: VaultTransferModalProps) {
  const [tab, setTab] = useState<"send" | "receive">("send");

  // Send tab state
  const [passphrase, setPassphrase] = useState("");
  const [stripMediaForQr, setStripMediaForQr] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [rawEnvelope, setRawEnvelope] = useState("");
  const [qrChunks, setQrChunks] = useState<string[]>([]);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [autoCycle, setAutoCycle] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  // Receive tab state
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [capturedParts, setCapturedParts] = useState<Record<number, string>>(
    {},
  );
  const [expectedTotal, setExpectedTotal] = useState<number | null>(null);
  const [assembledEnvelope, setAssembledEnvelope] = useState("");
  const [pasteInput, setPasteInput] = useState("");
  const [decryptPassphrase, setDecryptPassphrase] = useState("");
  const [decryptError, setDecryptError] = useState("");
  const [restoring, setRestoring] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  useEffect(() => {
    if (tab !== "receive") stopCamera();
  }, [tab, stopCamera]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        stopCamera();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, stopCamera]);

  // Render active QR frame
  useEffect(() => {
    if (qrChunks.length === 0) {
      setQrDataUrl(null);
      return;
    }
    const safeIdx = Math.min(chunkIndex, qrChunks.length - 1);
    const chunkText = qrChunks[safeIdx];
    let cancelled = false;
    void QRCode.toDataURL(chunkText, {
      width: 280,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#0B0D10", light: "#FFFFFF" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [qrChunks, chunkIndex]);

  // Auto-cycle multi-part QR frames
  useEffect(() => {
    if (!autoCycle || qrChunks.length <= 1 || tab !== "send") return;
    const id = window.setInterval(() => {
      setChunkIndex((prev) => (prev + 1) % qrChunks.length);
    }, 1450);
    return () => window.clearInterval(id);
  }, [autoCycle, qrChunks.length, tab]);

  const handleGenerateQr = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = passphrase.trim();
    if (clean.length < 3) {
      onNotify("Passphrase must be at least 3 characters.");
      return;
    }
    setGenerating(true);
    try {
      const envelope = await buildEncryptedVaultEnvelopeString(
        { notes, folders, customPalettes },
        clean,
        { compact: true, stripAttachments: stripMediaForQr },
      );
      const chunks = splitQrTransferChunks(envelope, 1050);
      setRawEnvelope(envelope);
      setQrChunks(chunks);
      setChunkIndex(0);
      setAutoCycle(chunks.length > 1);
      onNotify(
        chunks.length === 1
          ? "Encrypted QR snapshot ready!"
          : `Generated ${chunks.length}-part encrypted QR stream.`,
      );
    } catch {
      onNotify("Could not encrypt vault for QR transfer.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadEchovault = async () => {
    const clean = passphrase.trim();
    if (clean.length < 3) {
      onNotify("Enter a passphrase (min 3 chars) before exporting .echovault.");
      return;
    }
    await exportEncryptedVault(
      { notes, folders, customPalettes },
      clean,
      "echovault",
    );
    onNotify("Downloaded full AES-GCM-256 .echovault snapshot.");
  };

  const handleCopyTransferCode = async () => {
    if (!rawEnvelope) return;
    try {
      await navigator.clipboard.writeText(rawEnvelope);
      setCopiedCode(true);
      onNotify("Copied encrypted vault payload to clipboard.");
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      onNotify("Clipboard access blocked.");
    }
  };

  const consumeScannedString = useCallback(
    (rawText: string) => {
      const parsed = parseQrTransferChunk(rawText);
      if (!parsed) return;
      setExpectedTotal(parsed.total);
      setCapturedParts((prev) => {
        if (prev[parsed.index] === parsed.body) return prev;
        const next = { ...prev, [parsed.index]: parsed.body };
        const count = Object.keys(next).length;
        if (count >= parsed.total) {
          const ordered: string[] = [];
          let complete = true;
          for (let i = 1; i <= parsed.total; i += 1) {
            if (!next[i]) {
              complete = false;
              break;
            }
            ordered.push(next[i]);
          }
          if (complete) {
            const full = ordered.join("");
            setAssembledEnvelope(full);
            setPasteInput(full);
            stopCamera();
            onNotify("QR vault payload captured! Enter passphrase to unlock.");
          }
        }
        return next;
      });
    },
    [onNotify, stopCamera],
  );

  const startCamera = async () => {
    setScanError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError(
        "Camera API is unavailable in this browser/context. Use .echovault file or paste below.",
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setScanning(true);

      const tick = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!streamRef.current || !video || !canvas) return;
        if (
          video.readyState === video.HAVE_ENOUGH_DATA &&
          video.videoWidth > 0
        ) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imgData.data, imgData.width, imgData.height, {
              inversionAttempts: "dontInvert",
            });
            if (code?.data) {
              consumeScannedString(code.data);
            }
          }
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };

      window.setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play().catch(() => {});
          rafRef.current = window.requestAnimationFrame(tick);
        }
      }, 60);
    } catch {
      setScanError(
        "Camera permission denied or unavailable. Upload .echovault or paste the encrypted code instead.",
      );
      stopCamera();
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      setAssembledEnvelope(text);
      setPasteInput(text);
      setDecryptError("");
      // Attempt unencrypted import automatically if JSON is plain
      try {
        const data = await parseVaultBackup(text);
        await onImportVault(data.notes, data.customPalettes, data.folders);
        onNotify(`Merged ${data.notes.length} notes from "${file.name}".`);
        onClose();
      } catch (err) {
        if (err instanceof Error && err.message === "PASSPHRASE_REQUIRED") {
          onNotify(
            "Encrypted .echovault loaded — enter passphrase to decrypt & merge.",
          );
        } else {
          setDecryptError(
            err instanceof Error ? err.message : "Invalid backup file.",
          );
        }
      }
    } catch {
      setDecryptError("Could not read file.");
    }
  };

  const handleDecryptAndMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = (assembledEnvelope || pasteInput).trim();
    if (!raw) {
      setDecryptError(
        "Scan a QR code, upload .echovault, or paste an encrypted payload first.",
      );
      return;
    }
    setDecryptError("");
    setRestoring(true);
    try {
      // Handle single pasted EFQR line gracefully
      const maybeChunk = parseQrTransferChunk(raw);
      const payloadToParse =
        maybeChunk && maybeChunk.total === 1 ? maybeChunk.body : raw;
      const data = await parseVaultBackup(
        payloadToParse,
        decryptPassphrase.trim() || undefined,
      );
      await onImportVault(data.notes, data.customPalettes, data.folders);
      onNotify(`Decrypted & synced ${data.notes.length} notes cleanly.`);
      stopCamera();
      onClose();
    } catch (err) {
      if (err instanceof Error && err.message === "PASSPHRASE_REQUIRED") {
        setDecryptError(
          "Enter the transfer passphrase to unlock this snapshot.",
        );
      } else {
        setDecryptError("Wrong passphrase or incomplete QR payload.");
      }
    } finally {
      setRestoring(false);
    }
  };

  const capturedCount = Object.keys(capturedParts).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={() => {
        stopCamera();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Encrypted Vault Sync & Cross-Device QR Transfer"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl h-dvh sm:h-auto sm:max-h-[88vh] flex flex-col rounded-none sm:rounded-2xl border-0 sm:border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden pt-safe sm:pt-0"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/8 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <QrCode className="h-4.5 w-4.5 text-[var(--echo-accent)]" />
            <div>
              <h2 className="text-sm font-semibold">
                Vault Sync &amp; QR Transfer
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                Offline peer-to-peer AES-GCM-256 sync — zero cloud account
                needed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 pt-3 border-b border-black/8 dark:border-white/10 flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab("send")}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === "send"
                ? "border-[var(--echo-accent)] text-[#14161A] dark:text-white"
                : "border-transparent text-[#6B7280] dark:text-[#8E96A4]"
            }`}
          >
            Send / Export QR &amp; .echovault
          </button>
          <button
            type="button"
            onClick={() => setTab("receive")}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === "receive"
                ? "border-[var(--echo-accent)] text-[#14161A] dark:text-white"
                : "border-transparent text-[#6B7280] dark:text-[#8E96A4]"
            }`}
          >
            Scan QR / Import Snapshot
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 pb-safe space-y-5">
          {tab === "send" ? (
            <>
              <form
                onSubmit={(e) => void handleGenerateQr(e)}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Transfer Passphrase (AES-GCM-256)
                  </label>
                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder="Enter a shared passphrase (min 3 chars)"
                    className="w-full rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#98A0AE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stripMediaForQr}
                    onChange={(e) => setStripMediaForQr(e.target.checked)}
                    className="accent-[var(--echo-accent)]"
                  />
                  <span>
                    Compact QR mode (notes, tasks &amp; reminders only — skips
                    large audio/PDF attachments)
                  </span>
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={generating || passphrase.trim().length < 3}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-45 cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    {generating ? "Encrypting…" : "Generate QR Transfer"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadEchovault()}
                    disabled={passphrase.trim().length < 3}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-45 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Full .echovault
                  </button>
                </div>
              </form>

              {qrDataUrl && (
                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] p-5 flex flex-col items-center space-y-4">
                  <div className="p-3 rounded-2xl bg-white shadow-sm">
                    <img
                      src={qrDataUrl}
                      alt={`Encrypted QR frame ${chunkIndex + 1} of ${qrChunks.length}`}
                      className="w-56 h-56 sm:w-64 sm:h-64 block"
                    />
                  </div>

                  {qrChunks.length > 1 && (
                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <button
                        type="button"
                        onClick={() => {
                          setAutoCycle(false);
                          setChunkIndex(
                            (i) => (i - 1 + qrChunks.length) % qrChunks.length,
                          );
                        }}
                        aria-label="Previous QR part"
                        className="p-1.5 rounded-lg border border-black/12 dark:border-white/12 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono font-semibold px-2">
                        Part {chunkIndex + 1} / {qrChunks.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAutoCycle(false);
                          setChunkIndex((i) => (i + 1) % qrChunks.length);
                        }}
                        aria-label="Next QR part"
                        className="p-1.5 rounded-lg border border-black/12 dark:border-white/12 cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setAutoCycle((a) => !a)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/12 dark:border-white/12 cursor-pointer"
                      >
                        {autoCycle ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        <span>{autoCycle ? "Pause" : "Auto-cycle"}</span>
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyTransferCode()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      {copiedCode ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedCode ? "Copied Payload" : "Copy Transfer Code"}
                    </button>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                      {notes.length} notes encrypted
                    </span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Live QR Camera Scanner */}
              <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold">
                      Camera QR Scanner
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                      Point your Android or laptop camera at the sending
                      device&apos;s QR stream.
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        scanning ? stopCamera() : void startCamera()
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                        scanning
                          ? "bg-rose-600 text-white"
                          : "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                      }`}
                    >
                      {scanning ? (
                        <CameraOff className="h-3.5 w-3.5" />
                      ) : (
                        <Camera className="h-3.5 w-3.5" />
                      )}
                      {scanning ? "Stop Camera" : "Start Camera"}
                    </button>

                    <input
                      ref={fileRef}
                      type="file"
                      accept=".echovault,.echoflow,.json,application/json"
                      onChange={(e) => void handleImportFile(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      .echovault File
                    </button>
                  </div>
                </div>

                {scanning && (
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video max-h-56 mx-auto flex items-center justify-center">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <canvas ref={canvasRef} className="hidden" />
                    <div className="pointer-events-none absolute inset-5 border-2 border-dashed border-[var(--echo-accent)]/75 rounded-xl" />
                  </div>
                )}

                {expectedTotal !== null && expectedTotal > 1 && (
                  <div className="text-xs font-medium text-[var(--echo-accent)] tabular-nums">
                    Captured {capturedCount} / {expectedTotal} QR frames…
                  </div>
                )}

                {assembledEnvelope && (
                  <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>
                      Encrypted vault payload ready to unlock and merge.
                    </span>
                  </div>
                )}

                {scanError && (
                  <p className="text-xs text-rose-500">{scanError}</p>
                )}
              </div>

              {/* Paste Code + Passphrase Decrypt */}
              <form
                onSubmit={(e) => void handleDecryptAndMerge(e)}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Or Paste Encrypted Transfer Payload
                  </label>
                  <textarea
                    rows={3}
                    value={pasteInput}
                    onChange={(e) => {
                      setPasteInput(e.target.value);
                      setAssembledEnvelope("");
                    }}
                    placeholder="Paste encrypted payload or JSON backup here…"
                    className="w-full rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="password"
                    value={decryptPassphrase}
                    onChange={(e) => setDecryptPassphrase(e.target.value)}
                    placeholder="Transfer passphrase (if encrypted)"
                    className="flex-1 min-w-[180px] rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={
                      restoring || (!assembledEnvelope && !pasteInput.trim())
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-45 cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {restoring ? "Merging…" : "Decrypt & Merge Vault"}
                  </button>
                </div>

                {decryptError && (
                  <p className="text-xs text-rose-500">{decryptError}</p>
                )}
              </form>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
