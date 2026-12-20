import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  GitMerge,
  Lock,
  Pause,
  Play,
  QrCode,
  ShieldCheck,
  Upload,
  Wifi,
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

type ConflictChoice = "local" | "incoming" | "both";

interface ConflictItem {
  local: Note;
  incoming: Note;
}

export function VaultTransferModal({
  notes,
  folders,
  customPalettes,
  onImportVault,
  onNotify,
  onClose,
}: VaultTransferModalProps) {
  const [tab, setTab] = useState<"send" | "receive" | "lan">("send");

  // Send tab state
  const [passphrase, setPassphrase] = useState("");
  const [stripMediaForQr, setStripMediaForQr] = useState(true);
  const [deltaOnly, setDeltaOnly] = useState(false);
  const [deltaSinceDate, setDeltaSinceDate] = useState(() => {
    const d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [generating, setGenerating] = useState(false);
  const [rawEnvelope, setRawEnvelope] = useState("");
  const [qrChunks, setQrChunks] = useState<string[]>([]);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [autoCycle, setAutoCycle] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  // Receive tab + 3-way conflict resolver state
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
  const [pendingMerge, setPendingMerge] = useState<{
    incomingNotes: Note[];
    palettes: CustomColorScheme[];
    folders?: NoteFolder[];
    conflicts: ConflictItem[];
  } | null>(null);
  const [conflictChoices, setConflictChoices] = useState<
    Record<string, ConflictChoice>
  >({});

  // Local LAN / Hotspot Sync state
  const [lanInfo, setLanInfo] = useState<{
    addresses: string[];
    port: number;
  } | null>(null);
  const [lanCode, setLanCode] = useState("");
  const [lanQrUrl, setLanQrUrl] = useState<string | null>(null);
  const [lanStatus, setLanStatus] = useState("");
  const [lanBusy, setLanBusy] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const exportNotes = useMemo(() => {
    if (!deltaOnly || !deltaSinceDate) return notes;
    const cutoff = new Date(`${deltaSinceDate}T00:00:00`).getTime();
    return notes.filter((n) => n.updatedAt >= cutoff);
  }, [notes, deltaOnly, deltaSinceDate]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);
  useEffect(() => {
    if (tab !== "receive") stopCamera();
    if (tab === "lan" && !lanInfo) {
      fetch("/api/lan/info")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.addresses)) setLanInfo(data);
        })
        .catch(() => {});
    }
  }, [tab, stopCamera, lanInfo]);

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

  useEffect(() => {
    if (qrChunks.length === 0) {
      setQrDataUrl(null);
      return;
    }
    const safeIdx = Math.min(chunkIndex, qrChunks.length - 1);
    let cancelled = false;
    void QRCode.toDataURL(qrChunks[safeIdx], {
      width: 280,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#0B0D10", light: "#FFFFFF" },
    })
      .then((url: string) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [qrChunks, chunkIndex]);

  useEffect(() => {
    if (!autoCycle || qrChunks.length <= 1 || tab !== "send") return;
    const id = window.setInterval(() => {
      setChunkIndex((prev) => (prev + 1) % qrChunks.length);
    }, 1450);
    return () => window.clearInterval(id);
  }, [autoCycle, qrChunks.length, tab]);

  const stageIncomingVault = (
    incomingNotes: Note[],
    palettes: CustomColorScheme[],
    incomingFolders?: NoteFolder[],
  ) => {
    const localMap = new Map(notes.map((n) => [n.id, n]));
    const conflicts: ConflictItem[] = [];
    for (const inc of incomingNotes) {
      const loc = localMap.get(inc.id);
      if (
        loc &&
        loc.content !== inc.content &&
        Math.abs(loc.updatedAt - inc.updatedAt) > 1000
      ) {
        conflicts.push({ local: loc, incoming: inc });
      }
    }
    if (conflicts.length === 0) {
      void onImportVault(incomingNotes, palettes, incomingFolders).then(() => {
        onNotify(`Merged ${incomingNotes.length} notes with zero conflicts.`);
        stopCamera();
        onClose();
      });
    } else {
      const defaults: Record<string, ConflictChoice> = {};
      for (const c of conflicts) {
        defaults[c.local.id] =
          c.incoming.updatedAt >= c.local.updatedAt ? "incoming" : "local";
      }
      setConflictChoices(defaults);
      setPendingMerge({
        incomingNotes,
        palettes,
        folders: incomingFolders,
        conflicts,
      });
      onNotify(
        `${conflicts.length} conflicts found — choose which version to keep.`,
      );
    }
  };

  const applyResolvedMerge = async () => {
    if (!pendingMerge) return;
    const localMap = new Map(notes.map((n) => [n.id, n]));
    const merged: Note[] = [];
    for (const inc of pendingMerge.incomingNotes) {
      const loc = localMap.get(inc.id);
      const choice = conflictChoices[inc.id];
      if (!loc || !choice || choice === "incoming") {
        merged.push(inc);
      } else if (choice === "local") {
        merged.push(loc);
      } else {
        // Keep both copies
        merged.push(loc);
        merged.push({
          ...inc,
          id: `${inc.id}-copy-${Date.now().toString(36)}`,
          title: `${inc.title || "Untitled"} (Imported Copy)`,
          updatedAt: Date.now(),
        });
      }
    }
    await onImportVault(merged, pendingMerge.palettes, pendingMerge.folders);
    onNotify(
      `Resolved ${pendingMerge.conflicts.length} conflicts and merged ${merged.length} notes.`,
    );
    setPendingMerge(null);
    stopCamera();
    onClose();
  };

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
        { notes: exportNotes, folders, customPalettes },
        clean,
        { compact: true, stripAttachments: stripMediaForQr },
      );
      const chunks = splitQrTransferChunks(envelope, 1050);
      setRawEnvelope(envelope);
      setQrChunks(chunks);
      setChunkIndex(0);
      setAutoCycle(chunks.length > 1);
      onNotify(
        deltaOnly
          ? `Delta QR ready (${exportNotes.length} changed notes since ${deltaSinceDate}).`
          : chunks.length === 1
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
      { notes: exportNotes, folders, customPalettes },
      clean,
      "echovault",
    );
    onNotify(
      deltaOnly
        ? `Downloaded delta .echovault (${exportNotes.length} notes).`
        : "Downloaded full AES-GCM-256 .echovault snapshot.",
    );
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
        if (Object.keys(next).length >= parsed.total) {
          const ordered: string[] = [];
          for (let i = 1; i <= parsed.total; i += 1) {
            if (!next[i]) return next;
            ordered.push(next[i]);
          }
          const full = ordered.join("");
          setAssembledEnvelope(full);
          setPasteInput(full);
          stopCamera();
          onNotify("QR vault payload captured! Enter passphrase to unlock.");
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
        "Camera API unavailable. Upload .echovault or paste the payload below.",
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
            if (code?.data) consumeScannedString(code.data);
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
        "Camera permission denied. Upload .echovault or paste code instead.",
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
      try {
        const data = await parseVaultBackup(text);
        stageIncomingVault(data.notes, data.customPalettes, data.folders);
      } catch (err) {
        if (err instanceof Error && err.message === "PASSPHRASE_REQUIRED") {
          onNotify(
            "Encrypted .echovault loaded — enter passphrase to decrypt.",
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
      const maybeChunk = parseQrTransferChunk(raw);
      const payloadToParse =
        maybeChunk && maybeChunk.total === 1 ? maybeChunk.body : raw;
      const data = await parseVaultBackup(
        payloadToParse,
        decryptPassphrase.trim() || undefined,
      );
      stageIncomingVault(data.notes, data.customPalettes, data.folders);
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

  // --- Local LAN / Hotspot Peer Sync handlers ---
  const createLanRoom = async () => {
    setLanBusy(true);
    setLanStatus("");
    try {
      const res = await fetch("/api/lan/session", { method: "POST" });
      const data = (await res.json()) as { code: string; expiresAt: number };
      setLanCode(data.code);
      const url = await QRCode.toDataURL(`EFLAN:${data.code}`, {
        width: 220,
        margin: 2,
        color: { dark: "#0B0D10", light: "#FFFFFF" },
      });
      setLanQrUrl(url);
      setLanStatus(
        `Room ${data.code} active (15m TTL). Push from this device or pull from another.`,
      );
    } catch {
      setLanStatus("Could not create local LAN pairing session.");
    } finally {
      setLanBusy(false);
    }
  };

  const pushLanDelta = async () => {
    if (!lanCode.trim()) return;
    setLanBusy(true);
    setLanStatus("");
    try {
      const payload = {
        notes: exportNotes,
        folders,
        customPalettes,
        pushedAt: Date.now(),
      };
      const res = await fetch("/api/lan/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: lanCode.trim().toUpperCase(), payload }),
      });
      if (!res.ok) throw new Error("Push failed");
      setLanStatus(
        `Pushed ${exportNotes.length} notes to room ${lanCode.trim().toUpperCase()}.`,
      );
      onNotify(`Uploaded ${exportNotes.length} notes to LAN room.`);
    } catch {
      setLanStatus(
        "LAN push failed. Verify room code is valid and not expired.",
      );
    } finally {
      setLanBusy(false);
    }
  };

  const pullLanDelta = async () => {
    if (!lanCode.trim()) return;
    setLanBusy(true);
    setLanStatus("");
    try {
      const res = await fetch(
        `/api/lan/pull?code=${encodeURIComponent(lanCode.trim().toUpperCase())}`,
      );
      if (!res.ok) throw new Error("Not found");
      const data = (await res.json()) as {
        payload?: {
          notes?: Note[];
          folders?: NoteFolder[];
          customPalettes?: CustomColorScheme[];
        };
      };
      if (!data.payload || !Array.isArray(data.payload.notes)) {
        setLanStatus(
          "Room exists, but no device has pushed a delta snapshot yet.",
        );
        return;
      }
      stageIncomingVault(
        data.payload.notes,
        data.payload.customPalettes ?? [],
        data.payload.folders,
      );
    } catch {
      setLanStatus("No active payload found for that LAN room code.");
    } finally {
      setLanBusy(false);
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
      aria-label="Encrypted Vault Sync & Cross-Device Transfer"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-dvh sm:h-auto sm:max-h-[88vh] flex flex-col rounded-none sm:rounded-2xl border-0 sm:border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden pt-safe sm:pt-0"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/8 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <QrCode className="h-4.5 w-4.5 text-[var(--echo-accent)]" />
            <div>
              <h2 className="text-sm font-semibold">
                Vault Sync, Delta &amp; LAN Transfer
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                Differential .echovault · 3-way conflict resolver · Local Wi-Fi
                sync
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

        {!pendingMerge && (
          <div className="px-5 pt-3 border-b border-black/8 dark:border-white/10 flex gap-2 shrink-0 overflow-x-auto">
            <button
              type="button"
              onClick={() => setTab("send")}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                tab === "send"
                  ? "border-[var(--echo-accent)] text-[#14161A] dark:text-white"
                  : "border-transparent text-[#6B7280] dark:text-[#8E96A4]"
              }`}
            >
              Export / Delta QR
            </button>
            <button
              type="button"
              onClick={() => setTab("receive")}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                tab === "receive"
                  ? "border-[var(--echo-accent)] text-[#14161A] dark:text-white"
                  : "border-transparent text-[#6B7280] dark:text-[#8E96A4]"
              }`}
            >
              Scan QR / Import
            </button>
            <button
              type="button"
              onClick={() => setTab("lan")}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                tab === "lan"
                  ? "border-[var(--echo-accent)] text-[#14161A] dark:text-white"
                  : "border-transparent text-[#6B7280] dark:text-[#8E96A4]"
              }`}
            >
              <Wifi className="h-3.5 w-3.5" />
              <span>Local LAN / Hotspot</span>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 pb-safe space-y-5">
          {pendingMerge ? (
            /* Visual 3-Way Conflict Resolver */
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <GitMerge className="h-4 w-4 text-[var(--echo-accent)]" />
                <span>
                  Resolve {pendingMerge.conflicts.length} Note Conflicts
                </span>
              </div>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                Both devices modified these notes. Choose whether to keep your
                local version, accept the incoming version, or keep both copies.
              </p>

              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {pendingMerge.conflicts.map(({ local, incoming }) => {
                  const choice = conflictChoices[local.id] ?? "incoming";
                  return (
                    <div
                      key={local.id}
                      className="rounded-2xl border border-black/10 dark:border-white/10 p-3.5 space-y-2.5 bg-black/[0.02] dark:bg-white/[0.02]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">
                          {local.title || "Untitled"}
                        </span>
                        <div className="flex items-center gap-1 text-[10.5px]">
                          {(
                            ["local", "incoming", "both"] as ConflictChoice[]
                          ).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setConflictChoices((prev) => ({
                                  ...prev,
                                  [local.id]: opt,
                                }))
                              }
                              className={`px-2 py-1 rounded-md border font-medium cursor-pointer capitalize ${
                                choice === opt
                                  ? "border-[var(--echo-accent)] bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                                  : "border-black/12 dark:border-white/12"
                              }`}
                            >
                              {opt === "both"
                                ? "Keep Both"
                                : opt === "local"
                                  ? "Local"
                                  : "Incoming"}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div
                          className={`p-2 rounded-lg border ${
                            choice === "local" || choice === "both"
                              ? "border-emerald-500/45 bg-emerald-500/8"
                              : "border-black/8 dark:border-white/8 opacity-65"
                          }`}
                        >
                          <div className="font-mono text-[10px] opacity-70 mb-1">
                            LOCAL · {new Date(local.updatedAt).toLocaleString()}
                          </div>
                          <p className="line-clamp-3 whitespace-pre-wrap">
                            {local.content || "(empty)"}
                          </p>
                        </div>
                        <div
                          className={`p-2 rounded-lg border ${
                            choice === "incoming" || choice === "both"
                              ? "border-[var(--echo-accent)]/55 bg-[var(--echo-accent)]/10"
                              : "border-black/8 dark:border-white/8 opacity-65"
                          }`}
                        >
                          <div className="font-mono text-[10px] opacity-70 mb-1">
                            INCOMING ·{" "}
                            {new Date(incoming.updatedAt).toLocaleString()}
                          </div>
                          <p className="line-clamp-3 whitespace-pre-wrap">
                            {incoming.content || "(empty)"}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingMerge(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium border border-black/12 dark:border-white/12 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void applyResolvedMerge()}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
                >
                  Apply Resolution &amp; Merge
                </button>
              </div>
            </div>
          ) : tab === "send" ? (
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

                {/* Differential Delta Sync Selector */}
                <div className="rounded-xl border border-black/10 dark:border-white/10 p-3 space-y-2">
                  <label className="flex items-center justify-between gap-2 text-xs cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={deltaOnly}
                        onChange={(e) => setDeltaOnly(e.target.checked)}
                        className="accent-[var(--echo-accent)]"
                      />
                      <span className="font-medium">
                        Differential Delta Sync only
                      </span>
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--echo-accent)]">
                      {exportNotes.length}/{notes.length} notes
                    </span>
                  </label>
                  {deltaOnly && (
                    <div className="flex items-center gap-2 pl-5 text-xs">
                      <span className="text-[#6B7280] dark:text-[#8E96A4]">
                        Changed since:
                      </span>
                      <input
                        type="date"
                        value={deltaSinceDate}
                        onChange={(e) => setDeltaSinceDate(e.target.value)}
                        className="px-2 py-1 rounded-lg border border-black/12 dark:border-white/12 bg-white dark:bg-[#171A21] text-xs"
                      />
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#98A0AE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={stripMediaForQr}
                    onChange={(e) => setStripMediaForQr(e.target.checked)}
                    className="accent-[var(--echo-accent)]"
                  />
                  <span>
                    Compact QR mode (skip large embedded audio/PDF blobs)
                  </span>
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={generating || passphrase.trim().length < 3}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-45 cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    {generating
                      ? "Encrypting…"
                      : deltaOnly
                        ? "Generate Delta QR"
                        : "Generate Full QR"}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadEchovault()}
                    disabled={passphrase.trim().length < 3}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-45 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {deltaOnly
                      ? "Download Delta .echovault"
                      : "Download Full .echovault"}
                  </button>
                </div>
              </form>

              {qrDataUrl && (
                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] p-5 flex flex-col items-center space-y-4">
                  <div className="p-3 rounded-2xl bg-white shadow-sm">
                    <img
                      src={qrDataUrl}
                      alt={`Encrypted QR frame ${chunkIndex + 1} of ${qrChunks.length}`}
                      className="w-56 h-56 block"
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
                        <span>{autoCycle ? "Pause" : "Auto"}</span>
                      </button>
                    </div>
                  )}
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
                </div>
              )}
            </>
          ) : tab === "lan" ? (
            /* Local Wi-Fi / Hotspot Peer Sync */
            <div className="space-y-4">
              <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.025] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Wifi className="h-4 w-4 text-[var(--echo-accent)]" />
                  <span>Direct Local Network Pairing</span>
                </div>
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] leading-relaxed">
                  Sync delta snapshots across devices on the same Wi-Fi or
                  hotspot using a short-lived 6-character pairing code (expires
                  in 15 minutes).
                </p>
                {lanInfo && lanInfo.addresses.length > 0 && (
                  <p className="text-[11px] font-mono text-[var(--echo-accent)]">
                    Local host:{" "}
                    {lanInfo.addresses
                      .map((ip) => `http://${ip}:${lanInfo.port}`)
                      .join(" · ")}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={lanBusy}
                  onClick={() => void createLanRoom()}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] disabled:opacity-45 cursor-pointer"
                >
                  Create Pairing Room
                </button>
                <input
                  type="text"
                  maxLength={8}
                  value={lanCode}
                  onChange={(e) => setLanCode(e.target.value.toUpperCase())}
                  placeholder="Room code (e.g. A7K2M9)"
                  className="px-3 py-2 rounded-xl text-xs font-mono tracking-widest uppercase border border-black/14 dark:border-white/14 bg-white dark:bg-[#161A22] w-44"
                />
                <button
                  type="button"
                  disabled={lanBusy || lanCode.trim().length < 4}
                  onClick={() => void pushLanDelta()}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium border border-black/14 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-45 cursor-pointer"
                >
                  Push ({exportNotes.length})
                </button>
                <button
                  type="button"
                  disabled={lanBusy || lanCode.trim().length < 4}
                  onClick={() => void pullLanDelta()}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium border border-black/14 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-45 cursor-pointer"
                >
                  Pull &amp; Resolve
                </button>
              </div>

              {lanQrUrl && (
                <div className="flex items-center gap-4 p-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-white/[0.02]">
                  <img
                    src={lanQrUrl}
                    alt="LAN Room Pairing QR"
                    className="w-28 h-28 rounded-xl bg-white p-1.5"
                  />
                  <div className="space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-[#6B7280] dark:text-[#8E96A4]">
                      Pairing Code
                    </div>
                    <div className="text-2xl font-mono font-bold tracking-[0.2em] text-[var(--echo-accent)]">
                      {lanCode}
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                      Enter this code on your phone or tablet to pull pushed
                      changes.
                    </p>
                  </div>
                </div>
              )}

              {lanStatus && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {lanStatus}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold">
                      Camera QR Scanner
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                      Point at the sending device&apos;s QR stream or upload a
                      .echovault snapshot.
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
                      Payload ready to unlock and check for conflicts.
                    </span>
                  </div>
                )}
                {scanError && (
                  <p className="text-xs text-rose-500">{scanError}</p>
                )}
              </div>

              <form
                onSubmit={(e) => void handleDecryptAndMerge(e)}
                className="space-y-3"
              >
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
                    {restoring ? "Decrypting…" : "Decrypt & Compare"}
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
