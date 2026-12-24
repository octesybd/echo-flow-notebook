import { useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  CheckSquare,
  FilePlus2,
  GraduationCap,
  Loader2,
  Mic,
  Sparkles,
  Square,
  Upload,
  X,
} from "lucide-react";

interface VoiceCaptureModalProps {
  onSaveTranscriptNote: (
    title: string,
    markdown: string,
    tags?: string[],
  ) => void;
  onCreateTask: (title: string, details: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function VoiceCaptureModal({
  onSaveTranscriptNote,
  onCreateTask,
  onClose,
  onNotify,
}: VoiceCaptureModalProps) {
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [extractedMd, setExtractedMd] = useState("");
  const [error, setError] = useState("");

  const sendAudioBlobToServer = async (blob: Blob) => {
    setTranscribing(true);
    setError("");
    try {
      const arrayBuf = await blob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i += 1) {
        binary += String.fromCharCode(bytes[i]);
      }
      const audioBase64 = btoa(binary);
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64,
          mimeType: blob.type || "audio/webm",
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok)
        throw new Error(data.error || `Transcription failed (${res.status})`);
      setTranscript((prev) => `${prev}${prev ? "\n\n" : ""}${data.text ?? ""}`);
      onNotify("Audio transcribed via Gemini!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to transcribe audio.",
      );
    } finally {
      setTranscribing(false);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRef.current?.stop();
      setRecording(false);
      return;
    }
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        void sendAudioBlobToServer(blob);
      };
      mediaRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError(
        "Microphone access was denied or unavailable. You can also upload an audio file below.",
      );
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void sendAudioBlobToServer(file);
    e.target.value = "";
  };

  const handleAiExtract = async (kind: "flashcards" | "tasks") => {
    if (!transcript.trim()) return;
    setExtracting(true);
    setError("");
    setExtractedMd("");

    const instruction =
      kind === "flashcards"
        ? "Convert this voice note transcript into high-yield EchoFlow flashcards (#flashcard) using Q:/A: pairs and {{c1::cloze}} lines."
        : "Extract a concise summary, key decisions, and a prioritized Markdown checklist (- [ ]) of concrete action items from this voice note transcript.";

    try {
      const res = await fetch("/api/ai/think", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: instruction,
          noteTitle: "Voice Note Transcript",
          noteContent: transcript,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok)
        throw new Error(data.error || `AI extraction failed (${res.status})`);
      setExtractedMd(data.text ?? "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to process transcript with AI.",
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleOfflineQuickSplit = () => {
    const sentences = transcript
      .split(/(?<=[.!?।])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 6);
    if (sentences.length === 0) return;
    const tasks = sentences.map((s) => `- [ ] ${s}`).join("\n");
    setExtractedMd(`## Offline Quick Split Checklist\n\n${tasks}`);
    onNotify("Created offline checklist from transcript sentences.");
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
        className="w-full max-w-2xl rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-[#E5A235]" />
            <h3
              className="text-base font-semibold"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Voice Note → Transcript → Flashcards &amp; Tasks
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice capture"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void toggleRecording()}
              disabled={transcribing}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                recording
                  ? "bg-rose-600 text-white animate-pulse"
                  : "bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90"
              }`}
            >
              {recording ? (
                <Square className="h-3.5 w-3.5" />
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
              {recording ? "Stop & Transcribe" : "Record Voice Note"}
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={transcribing || recording}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Audio (.mp3 / .wav / .webm)
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="audio/*"
              onChange={handleFilePick}
              className="hidden"
            />
            {transcribing && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#E5A235]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Transcribing via gemini-3.5-transcribe…
              </span>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold opacity-75">
              Transcript (editable or paste manually)
            </label>
            <textarea
              rows={5}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Record audio, upload a lecture clip, or paste a voice memo transcript here…"
              className="w-full rounded-xl border border-black/12 dark:border-white/14 bg-[#F7F6F2] dark:bg-[#0E1117] px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#E5A235]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!transcript.trim() || extracting}
              onClick={() => void handleAiExtract("flashcards")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-45 cursor-pointer"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              AI → Flashcards
            </button>
            <button
              type="button"
              disabled={!transcript.trim() || extracting}
              onClick={() => void handleAiExtract("tasks")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-45 cursor-pointer"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              AI → Tasks &amp; Summary
            </button>
            <button
              type="button"
              disabled={!transcript.trim()}
              onClick={handleOfflineQuickSplit}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-45 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 opacity-75" />
              Offline Quick Split
            </button>
            {extracting && (
              <Loader2 className="h-4 w-4 animate-spin text-[#E5A235]" />
            )}
          </div>

          {extractedMd && (
            <div className="space-y-2">
              <textarea
                rows={6}
                value={extractedMd}
                onChange={(e) => setExtractedMd(e.target.value)}
                className="w-full rounded-xl border border-black/12 dark:border-white/14 bg-[#F7F6F2] dark:bg-[#0E1117] px-3.5 py-2.5 text-xs font-mono outline-none"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSaveTranscriptNote(
                      `Voice Note — ${new Date().toLocaleDateString()}`,
                      `${extractedMd}\n\n---\n\n### Raw Transcript\n${transcript}`,
                      extractedMd.includes("#flashcard")
                        ? ["voice", "flashcard"]
                        : ["voice"],
                    );
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Save as Note
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCreateTask(
                      `Voice Follow-ups — ${new Date().toLocaleDateString()}`,
                      extractedMd,
                    );
                    onNotify("Added voice follow-up task.");
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <CheckSquare className="h-3.5 w-3.5" />
                  Create Task
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
