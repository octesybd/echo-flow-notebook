import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertCircle,
  BookOpen,
  Brain,
  Briefcase,
  CheckSquare,
  ClipboardCopy,
  Copy,
  Cpu,
  FilePlus2,
  GraduationCap,
  History,
  Layers,
  Loader2,
  MessageSquare,
  PenLine,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  TextCursorInput,
  Trash2,
  X,
} from "lucide-react";
import type { Note } from "../types";

interface DeepThinkPanelProps {
  activeNote: Note | null;
  activeContent: string;
  allNotes: Note[];
  isOnline: boolean;
  onInsertIntoNote?: (markdown: string) => void;
  onCreateNoteFromResult: (title: string, markdown: string) => void;
  onCreateTaskFromText?: (title: string, details: string) => void;
  onCreateFlashcardNote?: (title: string, markdown: string) => void;
  onOpenNoteById?: (noteId: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

type PanelMode = "chat" | "think" | "history";
type AiEngine = "gemini" | "ollama";
type PresetCategory = "writing" | "study" | "strategy" | "workspace";
type OutputDepth = "concise" | "balanced" | "deep";
type OutputLang = "en" | "bn" | "bilingual";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Array<{ id: string; title: string }>;
  createdAt: number;
  engine?: AiEngine;
}

interface DeepThinkPreset {
  id: string;
  category: PresetCategory;
  label: string;
  summary: string;
  prompt: string;
}

interface DeepThinkHistoryItem {
  id: string;
  title: string;
  prompt: string;
  result: string;
  createdAt: number;
  noteTitle?: string;
}

const HISTORY_KEY = "echoflow_deep_think_history_v1";
const CHAT_KEY = "echoflow_echochatbot_history_v1";
const ENGINE_KEY = "echoflow_ai_engine_prefs_v1";
const MAX_HISTORY = 10;

const CATEGORIES: {
  id: PresetCategory;
  label: string;
  icon: typeof PenLine;
}[] = [
  { id: "writing", label: "Writing", icon: PenLine },
  { id: "study", label: "Study", icon: BookOpen },
  { id: "strategy", label: "Strategy", icon: Briefcase },
  { id: "workspace", label: "Workspace", icon: Layers },
];

const PRESETS: DeepThinkPreset[] = [
  {
    id: "critique",
    category: "writing",
    label: "Synthesize & Critique",
    summary: "Spot weak spots, gaps & tighten logic",
    prompt:
      "Analyze the structure, clarity, and strongest arguments in this note. Identify gaps, vague claims, unstated assumptions, and give concrete line-level improvements.",
  },
  {
    id: "outline",
    category: "writing",
    label: "Deep Outline",
    summary: "Expand into a structured Markdown roadmap",
    prompt:
      "Expand the concepts in this note into a comprehensive, logically sequenced Markdown outline with H2/H3 sections, key sub-questions, examples, and references to explore.",
  },
  {
    id: "sharper",
    category: "writing",
    label: "Rewrite Sharper",
    summary: "Cut fluff while preserving your voice",
    prompt:
      "Rewrite this content so it is clearer, tighter, and more compelling while preserving my exact meaning and key details. Include a short summary of what changed.",
  },
  {
    id: "counter",
    category: "writing",
    label: "Steelman & Counterpoints",
    summary: "Challenge your thesis honestly",
    prompt:
      "Present the strongest possible counterarguments (steelman) against the ideas in this note, explain where my reasoning is vulnerable, and suggest how to reinforce it.",
  },
  {
    id: "eli5",
    category: "study",
    label: "ELI5 Breakdown",
    summary: "Intuition, analogies & simple steps",
    prompt:
      "Explain every complex concept in this note simply from first principles, using everyday analogies, short bullet points, and one concrete real-world example per concept.",
  },
  {
    id: "flashcards",
    category: "study",
    label: "Generate Flashcards",
    summary: "Ready for EchoFlow SM-2 & Cloze recall",
    prompt:
      "Turn this note into high-yield EchoFlow flashcards (#flashcard). Mix Q:/A: pairs and {{c1::cloze deletion}} statements covering definitions, mechanisms, and edge cases.",
  },
  {
    id: "quiz",
    category: "study",
    label: "Exam Mock Quiz",
    summary: "MCQs, short answers & grading rubric",
    prompt:
      "Create a realistic mock exam based on this note: 5 conceptual multiple-choice questions, 3 short-answer questions, and 1 applied scenario question — with an answer key at the bottom.",
  },
  {
    id: "concept-map",
    category: "study",
    label: "Concept Map (Mermaid)",
    summary: "Visual diagram ready to render in notes",
    prompt:
      "Build a clean Mermaid flowchart (`flowchart TD`) illustrating how the key concepts, causes, and outcomes in this note relate, followed by brief explanations for each link.",
  },
  {
    id: "first-principles",
    category: "strategy",
    label: "First Principles",
    summary: "Strip assumptions & rebuild solutions",
    prompt:
      "Break this problem or idea down to fundamental truths, challenge conventional assumptions, and propose 3 unconventional, high-leverage approaches.",
  },
  {
    id: "pros-cons",
    category: "strategy",
    label: "Pros / Cons / Risks Table",
    summary: "Balanced trade-off decision matrix",
    prompt:
      "Build a Markdown decision matrix comparing options, benefits, downsides, hidden risks, reversibility, and a clear recommendation with conditions that would change your mind.",
  },
  {
    id: "action-plan",
    category: "strategy",
    label: "Action Plan & Milestones",
    summary: "Prioritized checklist with quick wins",
    prompt:
      "Extract every implied decision, dependency, and next step into a prioritized Markdown checklist grouped by Now (24h), Next (This Week), and Later, flagging the #1 bottleneck.",
  },
  {
    id: "premortem",
    category: "strategy",
    label: "Pre-Mortem Analysis",
    summary: "Imagine failure & prevent it early",
    prompt:
      "Assume this plan failed 6 months from now. List the 5 most likely root causes, early warning signs to watch for, and concrete preventative safeguards to add today.",
  },
  {
    id: "cross-links",
    category: "workspace",
    label: "Cross-Note Connections",
    summary: "Spot hidden links & [[Wiki-Links]]",
    prompt:
      "Find non-obvious thematic links, recurring patterns, and synthesis opportunities across my workspace notes. Suggest specific `[[Wiki-Links]]` I should connect.",
  },
  {
    id: "contradictions",
    category: "workspace",
    label: "Find Contradictions",
    summary: "Detect conflicting goals or claims",
    prompt:
      "Compare my notes carefully for conflicting goals, outdated assumptions, duplicated commitments, or unresolved tensions — and suggest how to reconcile each one.",
  },
  {
    id: "exec-brief",
    category: "workspace",
    label: "Executive Brief",
    summary: "1-page summary of status & priorities",
    prompt:
      "Write a crisp 1-page executive brief summarizing the current state, key insights, open risks, and top 3 priorities emerging from these notes.",
  },
  {
    id: "meeting-notes",
    category: "workspace",
    label: "Meeting → Tasks & Decisions",
    summary: "Extract owners, deadlines & follow-ups",
    prompt:
      "Convert this note into structured meeting minutes with: Summary, Key Decisions Made, Action Items (Owner / Task / Suggested Deadline), and Open Questions.",
  },
];

const CHAT_STARTERS = [
  "Summarize my recent unencrypted notes & open priorities",
  "Turn my active note into 5 study flashcards (#flashcard)",
  "What themes connect my last week of notes?",
  "Give me a calm action plan for today",
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

/** Local keyword/token relevance scoring (RAG) — explicitly skips AES-encrypted notes. */
function retrieveRelevantNotes(
  query: string,
  allNotes: Note[],
  activeNote: Note | null,
  activeContent: string,
  limit = 6,
): Array<{ id: string; title: string; category: string; snippet: string }> {
  const stop = new Set([
    "the",
    "and",
    "for",
    "with",
    "that",
    "this",
    "from",
    "have",
    "what",
    "how",
    "can",
    "are",
    "you",
    "your",
    "about",
    "into",
    "will",
    "notes",
    "note",
  ]);
  const tokens = Array.from(
    new Set(
      query
        .toLowerCase()
        .split(/[^a-z0-9\u0980-\u09ff]+/)
        .filter((t) => t.length >= 2 && !stop.has(t)),
    ),
  );

  const candidates = allNotes.filter((n) => !n.deletedAt && !n.isEncrypted);
  const scored = candidates.map((n) => {
    const body = n.id === activeNote?.id ? activeContent : n.content;
    const titleLower = n.title.toLowerCase();
    const bodyLower = body.toLowerCase();
    let score = n.id === activeNote?.id ? 6 : 0;
    for (const tok of tokens) {
      if (titleLower.includes(tok)) score += 5;
      if (n.tags.some((t) => t.toLowerCase().includes(tok))) score += 3;
      if (bodyLower.includes(tok)) score += 1.5;
    }
    return {
      note: n,
      body,
      score,
      recency: n.updatedAt,
    };
  });

  scored.sort((a, b) => b.score - a.score || b.recency - a.recency);
  return scored.slice(0, limit).map(({ note, body }) => ({
    id: note.id,
    title: note.title || "Untitled",
    category: note.category || "General",
    snippet: body.slice(0, 1200),
  }));
}

function isSafeLoopbackOllamaUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")
    );
  } catch {
    return false;
  }
}

export function DeepThinkPanel({
  activeNote,
  activeContent,
  allNotes,
  isOnline,
  onInsertIntoNote,
  onCreateNoteFromResult,
  onCreateTaskFromText,
  onCreateFlashcardNote,
  onOpenNoteById,
  onClose,
  onNotify,
}: DeepThinkPanelProps) {
  const savedEnginePrefs = useMemo(
    () =>
      loadJson<{ engine: AiEngine; ollamaModel: string }>(ENGINE_KEY, {
        engine: "gemini",
        ollamaModel: "llama3.2",
      }),
    [],
  );

  const [panelTab, setPanelTab] = useState<PanelMode>("chat");
  const [engine, setEngine] = useState<AiEngine>(savedEnginePrefs.engine);
  const [ollamaModel, setOllamaModel] = useState(
    savedEnginePrefs.ollamaModel || "llama3.2",
  );
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [ollamaChecking, setOllamaChecking] = useState(false);
  const [serverAiConfigured, setServerAiConfigured] = useState<boolean | null>(
    null,
  );

  const [activeCategory, setActiveCategory] =
    useState<PresetCategory>("writing");
  const [depth, setDepth] = useState<OutputDepth>("balanced");
  const [lang, setLang] = useState<OutputLang>("en");
  const [prompt, setPrompt] = useState("");
  const [includeWorkspace, setIncludeWorkspace] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    loadJson<ChatMessage[]>(CHAT_KEY, []).slice(-24),
  );
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [resultTitle, setResultTitle] = useState("");
  const [error, setError] = useState("");
  const [history, setHistory] = useState<DeepThinkHistoryItem[]>(() =>
    loadJson<DeepThinkHistoryItem[]>(HISTORY_KEY, []).slice(0, MAX_HISTORY),
  );

  const chatEndRef = useRef<HTMLDivElement>(null);
  const ollamaUrl = "http://127.0.0.1:11434";

  useEffect(() => {
    saveJson(ENGINE_KEY, { engine, ollamaModel });
  }, [engine, ollamaModel]);

  useEffect(() => {
    saveJson(CHAT_KEY, messages.slice(-24));
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const checkServerAiStatus = useCallback(async () => {
    setServerAiConfigured(null);
    try {
      const r = await fetch("/api/ai/status", { cache: "no-store" });
      const d = r.ok ? ((await r.json()) as { configured?: boolean }) : null;
      if (d && typeof d.configured === "boolean") {
        setServerAiConfigured(d.configured);
      } else {
        setServerAiConfigured(false);
      }
    } catch {
      setServerAiConfigured(false);
    }
  }, []);

  useEffect(() => {
    void checkServerAiStatus();
  }, [checkServerAiStatus]);

  const detectOllamaModels = async () => {
    if (!isSafeLoopbackOllamaUrl(ollamaUrl)) return;
    setOllamaChecking(true);
    try {
      const res = await fetch(`${ollamaUrl}/api/tags`);
      if (!res.ok) throw new Error("Ollama not responding");
      const data = (await res.json()) as { models?: Array<{ name: string }> };
      const names = (data.models ?? []).map((m) => m.name).filter(Boolean);
      setOllamaModels(names);
      if (names.length > 0 && !names.includes(ollamaModel)) {
        setOllamaModel(names[0]);
      }
      onNotify(
        names.length > 0
          ? `Found ${names.length} local Ollama model${names.length === 1 ? "" : "s"}.`
          : "Ollama is running, but no models are pulled yet.",
      );
    } catch {
      setOllamaModels([]);
      onNotify(
        "Ollama not detected on 127.0.0.1:11434. Start Ollama locally to use offline AI.",
      );
    } finally {
      setOllamaChecking(false);
    }
  };

  const workspaceNotes = useMemo(
    () =>
      allNotes
        .filter(
          (n) => !n.deletedAt && !n.isEncrypted && n.id !== activeNote?.id,
        )
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 15),
    [allNotes, activeNote?.id],
  );

  const encryptedSkipped = useMemo(
    () => allNotes.filter((n) => !n.deletedAt && n.isEncrypted).length,
    [allNotes],
  );

  const contextStats = useMemo(() => {
    const activeWords =
      activeNote && !activeNote.isEncrypted
        ? activeContent.trim().split(/\s+/).filter(Boolean).length
        : 0;
    const wsWords = includeWorkspace
      ? workspaceNotes.reduce(
          (sum, n) =>
            sum +
            n.content.slice(0, 700).trim().split(/\s+/).filter(Boolean).length,
          0,
        )
      : 0;
    return {
      noteCount:
        (activeNote && !activeNote.isEncrypted ? 1 : 0) +
        (includeWorkspace ? workspaceNotes.length : 0),
      wordCount: activeWords + wsWords,
    };
  }, [activeNote, activeContent, includeWorkspace, workspaceNotes]);

  const filteredPresets = useMemo(
    () => PRESETS.filter((p) => p.category === activeCategory),
    [activeCategory],
  );

  const buildFinalPrompt = (rawPrompt: string) => {
    const depthInstruction =
      depth === "concise"
        ? "Keep the response tight, scannable, and executive-ready (bullet points preferred)."
        : depth === "deep"
          ? "Provide thorough multi-step reasoning, edge cases, concrete examples, and clear Markdown structure."
          : "Balance clarity with depth using crisp headings and actionable takeaways.";
    const langInstruction =
      lang === "bn"
        ? "Write the response in clear, natural Bangla (keeping technical terms in English where helpful)."
        : lang === "bilingual"
          ? "Write each key point clearly in English first, followed by a concise Bangla explanation."
          : "Write the response in English.";
    return `${rawPrompt.trim()}\n\nOutput style: ${depthInstruction}\nLanguage: ${langInstruction}`;
  };

  const runDeepThink = async (queryText: string, labelOverride?: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setPanelTab("think");
    setLoading(true);
    setError("");
    setResult("");

    const workspaceContext = includeWorkspace
      ? workspaceNotes
          .map(
            (n) => `## ${n.title} (${n.category})\n${n.content.slice(0, 700)}`,
          )
          .join("\n\n")
      : "";

    try {
      let text = "";
      if (engine === "ollama") {
        const res = await fetch(`${ollamaUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: ollamaModel,
            stream: false,
            messages: [
              {
                role: "system",
                content:
                  "You are a rigorous analytical writing partner inside EchoFlow. Respond in clean Markdown with headings and actionable takeaways.",
              },
              {
                role: "user",
                content: `${activeNote && !activeNote.isEncrypted ? `ACTIVE NOTE: ${activeNote.title}\n${activeContent.slice(0, 8000)}\n\n` : ""}${workspaceContext ? `WORKSPACE:\n${workspaceContext.slice(0, 8000)}\n\n` : ""}REQUEST:\n${buildFinalPrompt(trimmed)}`,
              },
            ],
          }),
        });
        if (!res.ok)
          throw new Error(
            `Ollama error (${res.status}). Ensure "${ollamaModel}" is installed.`,
          );
        const data = (await res.json()) as { message?: { content?: string } };
        text = data.message?.content ?? "";
      } else {
        if (!isOnline) {
          throw new Error(
            'You are currently offline. Switch to Local Ollama or click "Copy Prompt" below.',
          );
        }
        const res = await fetch("/api/ai/think", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: buildFinalPrompt(trimmed),
            noteTitle: activeNote?.title ?? "",
            noteContent:
              activeNote && !activeNote.isEncrypted ? activeContent : "",
            workspaceContext,
          }),
        });
        const data = (await res.json()) as { text?: string; error?: string };
        if (!res.ok)
          throw new Error(data.error || `Request failed (${res.status})`);
        text = data.text ?? "";
      }

      const heading =
        labelOverride ||
        (activeNote ? `Analysis — ${activeNote.title}` : trimmed.slice(0, 48));
      setResult(text);
      setResultTitle(heading);

      if (text) {
        const entry: DeepThinkHistoryItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: heading,
          prompt: trimmed,
          result: text,
          createdAt: Date.now(),
          noteTitle: activeNote?.title,
        };
        setHistory((prev) => {
          const next = [entry, ...prev].slice(0, MAX_HISTORY);
          saveJson(HISTORY_KEY, next);
          return next;
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach AI service. Try Local Ollama or Copy Prompt.",
      );
    } finally {
      setLoading(false);
    }
  };

  const sendChatMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? prompt).trim();
    if (!trimmed || streaming) return;

    setPanelTab("chat");
    setError("");
    setPrompt("");

    const retrieved = includeWorkspace
      ? retrieveRelevantNotes(trimmed, allNotes, activeNote, activeContent, 6)
      : activeNote && !activeNote.isEncrypted
        ? [
            {
              id: activeNote.id,
              title: activeNote.title,
              category: activeNote.category,
              snippet: activeContent.slice(0, 2400),
            },
          ]
        : [];

    const citations = retrieved.map((r) => ({ id: r.id, title: r.title }));
    const contextText = retrieved
      .map((r) => `### [[${r.title}]] (${r.category})\n${r.snippet}`)
      .join("\n\n");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
    };
    const assistantId = `a-${Date.now() + 1}`;
    const placeholder: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      citations,
      createdAt: Date.now(),
      engine,
    };

    const nextHistory = [...messages.slice(-12), userMsg];
    setMessages((prev) => [...prev, userMsg, placeholder]);
    setStreaming(true);

    try {
      if (engine === "ollama") {
        const res = await fetch(`${ollamaUrl}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: ollamaModel,
            stream: true,
            messages: [
              {
                role: "system",
                content: `You are EchoChatbot inside EchoFlow. Cite relevant notes as [[Note Title]].\n${contextText ? `\nNOTES:\n${contextText}` : ""}`,
              },
              ...nextHistory.map((m) => ({ role: m.role, content: m.content })),
            ],
          }),
        });
        if (!res.ok || !res.body) {
          throw new Error(
            `Could not connect to local Ollama (${ollamaUrl}). Start Ollama and run "ollama pull ${ollamaModel}".`,
          );
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let acc = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const parsed = JSON.parse(line) as {
                message?: { content?: string };
              };
              if (parsed.message?.content) {
                acc += parsed.message.content;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, content: acc } : m,
                  ),
                );
              }
            } catch {
              // ignore partial line
            }
          }
        }
      } else {
        if (!isOnline) {
          throw new Error(
            "Offline — switch to Local Ollama for offline note-aware chat.",
          );
        }
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: nextHistory.map((m) => ({
              role: m.role,
              content: m.content,
            })),
            context: contextText,
            lang,
          }),
        });

        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(errJson.error || `Chat error (${res.status})`);
        }
        if (!res.body) throw new Error("Streaming body unavailable.");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let acc = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split("\n\n");
          buffer = chunks.pop() ?? "";
          for (const chunk of chunks) {
            const line = chunk.split("\n").find((l) => l.startsWith("data: "));
            if (!line) continue;
            try {
              const payload = JSON.parse(line.slice(6)) as {
                delta?: string;
                error?: string;
              };
              if (payload.error) throw new Error(payload.error);
              if (payload.delta) {
                acc += payload.delta;
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, content: acc } : m,
                  ),
                );
              }
            } catch (parseErr) {
              if (
                parseErr instanceof Error &&
                parseErr.message &&
                !parseErr.message.includes("JSON")
              ) {
                throw parseErr;
              }
            }
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "EchoChatbot failed to respond.";
      setError(msg);
      setMessages((prev) =>
        prev.filter((m) => m.id !== assistantId || m.content.trim().length > 0),
      );
    } finally {
      setStreaming(false);
    }
  };

  const handleCopyPromptBundle = async () => {
    const base =
      prompt.trim() ||
      filteredPresets[0]?.prompt ||
      "Analyze this note deeply.";
    const pieces = [buildFinalPrompt(base)];
    if (activeNote && !activeNote.isEncrypted && activeContent.trim()) {
      pieces.push(
        `\n---\n### Active Note: ${activeNote.title}\n${activeContent.slice(0, 6000)}`,
      );
    }
    if (includeWorkspace && workspaceNotes.length > 0) {
      pieces.push(
        `\n---\n### Related Workspace Notes\n${workspaceNotes
          .slice(0, 8)
          .map((n) => `#### ${n.title}\n${n.content.slice(0, 500)}`)
          .join("\n\n")}`,
      );
    }
    try {
      await navigator.clipboard.writeText(pieces.join("\n"));
      onNotify("Copied complete prompt + note context!");
    } catch {
      onNotify("Could not copy prompt.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (panelTab === "chat") void sendChatMessage();
    else void runDeepThink(prompt);
  };

  const renderReplyActions = (content: string, titleHint: string) => (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      {onInsertIntoNote && (
        <button
          type="button"
          onClick={() => {
            onInsertIntoNote(content);
            onNotify("Inserted into active note.");
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
        >
          <TextCursorInput className="h-3 w-3" />
          Insert
        </button>
      )}
      {onCreateTaskFromText && (
        <button
          type="button"
          onClick={() => {
            onCreateTaskFromText(titleHint.slice(0, 60), content);
            onNotify("Created task from AI reply.");
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
        >
          <CheckSquare className="h-3 w-3" />
          Task
        </button>
      )}
      {onCreateFlashcardNote && (
        <button
          type="button"
          onClick={() => {
            onCreateFlashcardNote(
              `Flashcards — ${titleHint.slice(0, 40)}`,
              content.includes("#flashcard")
                ? content
                : `#flashcard\n\n${content}`,
            );
            onNotify("Saved as Flashcard deck note.");
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
        >
          <GraduationCap className="h-3 w-3" />
          Flashcards
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          onCreateNoteFromResult(titleHint, content);
          onNotify("Saved as a new note.");
        }}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
      >
        <FilePlus2 className="h-3 w-3" />
        Save Note
      </button>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard.writeText(content);
          onNotify("Copied to clipboard.");
        }}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
      >
        <Copy className="h-3 w-3" />
        Copy
      </button>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl h-full flex flex-col bg-white dark:bg-[#12151B] text-[#14161A] dark:text-[#F1F3F5] border-l border-black/10 dark:border-white/10 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-black/8 dark:border-white/10 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {panelTab === "chat" ? (
              <MessageSquare className="h-4 w-4 text-[#E5A235] shrink-0" />
            ) : (
              <Brain className="h-4 w-4 text-[#E5A235] shrink-0" />
            )}
            <div className="min-w-0">
              <h3
                className="text-sm font-semibold leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                EchoChatbot &amp; Deep Think
              </h3>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                {engine === "ollama"
                  ? `Local Ollama (${ollamaModel})`
                  : "Server Gemini (gemini-helium)"}{" "}
                · {activeNote ? activeNote.title : "Workspace scope"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
              {(
                [
                  ["chat", "Chat"],
                  ["think", "Deep Think"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPanelTab(id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    panelTab === id
                      ? "bg-(--echo-accent) text-(--echo-accent-fg)"
                      : "opacity-70 hover:opacity-100"
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPanelTab("history")}
                title="Saved Deep Think history"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  panelTab === "history"
                    ? "bg-(--echo-accent) text-(--echo-accent-fg)"
                    : "opacity-70 hover:opacity-100"
                }`}
              >
                <History className="h-3 w-3" />
                {history.length}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Studio"
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Engine Bar (Cloud Gemini vs Local Ollama 100% Offline) */}
        <div className="px-5 py-2 border-b border-black/6 dark:border-white/8 bg-black/[0.015] dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
            <button
              type="button"
              onClick={() => {
                setEngine("gemini");
                setError("");
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                engine === "gemini"
                  ? "bg-white dark:bg-[#232936] shadow-xs"
                  : "opacity-65 hover:opacity-100"
              }`}
            >
              <Sparkles className="h-3 w-3 text-[#E5A235]" />
              Gemini Cloud
            </button>
            <button
              type="button"
              onClick={() => {
                setEngine("ollama");
                setError("");
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                engine === "ollama"
                  ? "bg-white dark:bg-[#232936] shadow-xs"
                  : "opacity-65 hover:opacity-100"
              }`}
            >
              <Cpu className="h-3 w-3 text-emerald-500" />
              Local Ollama
            </button>
          </div>

          {engine === "ollama" ? (
            <div className="flex items-center gap-1.5">
              {ollamaModels.length > 0 ? (
                <select
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  className="px-2 py-0.5 rounded-md border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[11px]"
                >
                  {ollamaModels.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  placeholder="llama3.2"
                  className="w-24 px-2 py-0.5 rounded-md border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[11px]"
                />
              )}
              <button
                type="button"
                onClick={() => void detectOllamaModels()}
                disabled={ollamaChecking}
                title="Detect local Ollama models on 127.0.0.1:11434"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3 w-3 ${ollamaChecking ? "animate-spin" : ""}`}
                />
                Detect
              </button>
            </div>
          ) : (
            <span className="text-[10.5px] opacity-70 inline-flex items-center gap-1.5">
              {serverAiConfigured === false ? (
                <>
                  <span>Host GEMINI_API_KEY not set</span>
                  <button
                    type="button"
                    onClick={() => void checkServerAiStatus()}
                    className="underline hover:text-[#E5A235] cursor-pointer"
                  >
                    Re-check
                  </button>
                </>
              ) : serverAiConfigured === true ? (
                "Gemini ready · Switch to Ollama anytime"
              ) : (
                "Checking server status…"
              )}
            </span>
          )}
        </div>

        {/* Body */}
        {panelTab === "chat" ? (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeWorkspace}
                  onChange={(e) => setIncludeWorkspace(e.target.checked)}
                  className="rounded accent-[#E5A235]"
                />
                <span>
                  Note-aware citations (
                  {encryptedSkipped > 0
                    ? `${encryptedSkipped} encrypted excluded`
                    : "unencrypted only"}
                  )
                </span>
              </label>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    saveJson(CHAT_KEY, []);
                  }}
                  className="text-rose-500 hover:underline cursor-pointer"
                >
                  Clear chat
                </button>
              )}
            </div>

            {engine === "gemini" && serverAiConfigured === false && (
              <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200 leading-relaxed space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">
                    Gemini server key not detected yet.
                  </span>
                  <button
                    type="button"
                    onClick={() => void checkServerAiStatus()}
                    className="text-[11px] font-semibold underline hover:opacity-80 cursor-pointer shrink-0"
                  >
                    Re-check
                  </button>
                </div>
                <p className="opacity-90">
                  For security, API keys are never entered inside
                  EchoFlow&apos;s own Settings menu. Set{" "}
                  <code>GEMINI_API_KEY</code> in the{" "}
                  <b>host platform&apos;s Secrets panel</b> (outside this app)
                  or your server <code>.env</code> file — or switch to{" "}
                  <b>Local Ollama</b> above for 100% offline chat on your own
                  PC.
                </p>
              </div>
            )}

            {messages.length === 0 ? (
              <div className="py-8 space-y-4">
                <div className="text-center space-y-1">
                  <div className="text-sm font-semibold">
                    Ask EchoChatbot anything about your notes
                  </div>
                  <p className="text-xs opacity-60 max-w-sm mx-auto">
                    EchoChatbot searches relevant unencrypted notes locally,
                    cites them as <code>[[Wiki-Links]]</code>, and lets you turn
                    answers into tasks or flashcards.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CHAT_STARTERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void sendChatMessage(s)}
                      className="p-3 rounded-xl border border-black/10 dark:border-white/10 text-left text-xs hover:border-[#E5A235]/50 hover:bg-[#E5A235]/5 transition-colors cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-3.5 text-sm space-y-2 ${
                      m.role === "user"
                        ? "ml-8 bg-[#E5A235]/14 border border-[#E5A235]/30"
                        : "mr-2 bg-[#F6F5F1] dark:bg-[#0D1015] border border-black/10 dark:border-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider opacity-60">
                      <span>
                        {m.role === "user"
                          ? "You"
                          : `EchoChatbot (${m.engine === "ollama" ? "Ollama" : "Gemini"})`}
                      </span>
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    {m.role === "assistant" ? (
                      <>
                        {m.content ? (
                          <div className="echo-markdown text-sm">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {m.content}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2 text-xs opacity-65">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5A235]" />
                            Thinking…
                          </div>
                        )}
                        {m.citations && m.citations.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 pt-1">
                            <span className="text-[10px] opacity-55 mr-1">
                              Cited:
                            </span>
                            {m.citations.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => onOpenNoteById?.(c.id)}
                                className="px-2 py-0.5 rounded-md text-[10.5px] bg-black/5 dark:bg-white/8 hover:bg-[#E5A235]/20 cursor-pointer truncate max-w-[160px]"
                              >
                                [[{c.title}]]
                              </button>
                            ))}
                          </div>
                        )}
                        {m.content &&
                          renderReplyActions(
                            m.content,
                            `EchoChat — ${new Date(m.createdAt).toLocaleDateString()}`,
                          )}
                      </>
                    ) : (
                      <div className="text-sm whitespace-pre-wrap">
                        {m.content}
                      </div>
                    )}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2 leading-relaxed">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>
        ) : panelTab === "history" ? (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.1em] opacity-60">
                Saved Analyses ({history.length}/{MAX_HISTORY})
              </span>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    saveJson(HISTORY_KEY, []);
                    onNotify("Cleared Deep Think history.");
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-rose-500 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear all
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <div className="py-16 text-center text-xs opacity-60">
                Your recent Deep Think analyses are saved locally here so you
                never lose insights when closing the panel.
              </div>
            ) : (
              history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {item.title}
                      </div>
                      <div className="text-[10.5px] opacity-55">
                        {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setResult(item.result);
                        setResultTitle(item.title);
                        setPrompt(item.prompt);
                        setPanelTab("think");
                      }}
                      className="px-2.5 py-1 rounded-lg text-[10.5px] font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 cursor-pointer shrink-0"
                    >
                      Open
                    </button>
                  </div>
                  <p className="text-[11px] opacity-70 line-clamp-2">
                    {item.result}
                  </p>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.05]">
              {CATEGORIES.map((c) => {
                const Icon = c.icon;
                const active = activeCategory === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCategory(c.id)}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? "bg-white dark:bg-[#1E232E] shadow-xs text-[#14161A] dark:text-[#F1F3F5]"
                        : "opacity-65 hover:opacity-100"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#E5A235]" />
                    {c.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredPresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setPrompt(p.prompt);
                    void runDeepThink(p.prompt, p.label);
                  }}
                  className="px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 text-left hover:border-[#E5A235]/50 hover:bg-[#E5A235]/6 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold leading-snug">
                    {p.label}
                  </div>
                  <div className="text-[10.5px] opacity-60 mt-0.5 leading-snug">
                    {p.summary}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
                {(["concise", "balanced", "deep"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDepth(d)}
                    className={`px-2 py-1 rounded-md text-[10.5px] font-semibold capitalize cursor-pointer ${
                      depth === d
                        ? "bg-white dark:bg-[#232936] shadow-xs"
                        : "opacity-65 hover:opacity-100"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/5 dark:bg-white/6">
                {(
                  [
                    ["en", "EN"],
                    ["bn", "বাংলা"],
                    ["bilingual", "BN+EN"],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                      lang === code
                        ? "bg-white dark:bg-[#232936] shadow-xs"
                        : "opacity-65 hover:opacity-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02] px-3 py-2.5 space-y-1.5">
              <label className="flex items-center gap-2 text-xs text-[#525866] dark:text-[#A4ACB8] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeWorkspace}
                  onChange={(e) => setIncludeWorkspace(e.target.checked)}
                  className="rounded accent-[#E5A235]"
                />
                Include up to 15 recent unencrypted notes for cross-note
                synthesis
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-emerald-500" />
                  Context: {contextStats.noteCount} note
                  {contextStats.noteCount === 1 ? "" : "s"} · ~
                  {contextStats.wordCount.toLocaleString()} words
                  {encryptedSkipped > 0
                    ? ` (${encryptedSkipped} encrypted excluded)`
                    : ""}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyPromptBundle()}
                  className="inline-flex items-center gap-1 font-medium text-[#E5A235] hover:underline cursor-pointer"
                >
                  <ClipboardCopy className="h-3 w-3" />
                  Copy Prompt
                </button>
              </div>
            </div>

            {loading && (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#E5A235]" />
                <div className="text-sm font-medium">Reasoning deeply…</div>
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] max-w-xs">
                  Exploring structure, counterarguments, and connections across
                  your selected context.
                </p>
              </div>
            )}

            {error && (
              <div className="p-3.5 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5 leading-relaxed">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {result && (
              <div className="space-y-3">
                <div className="rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F5F1] dark:bg-[#0D1015] p-4 echo-markdown text-sm">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {result}
                  </ReactMarkdown>
                </div>
                {renderReplyActions(
                  result,
                  resultTitle ||
                    (activeNote
                      ? `Analysis — ${activeNote.title}`
                      : "Deep Think Synthesis"),
                )}
              </div>
            )}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-black/8 dark:border-white/10 bg-[#F6F5F1]/60 dark:bg-[#0D1015]/80 shrink-0"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  if (panelTab === "chat") void sendChatMessage();
                  else void runDeepThink(prompt);
                }
              }}
              placeholder={
                panelTab === "chat"
                  ? "Ask EchoChatbot about your notes… (Ctrl+Enter)"
                  : "Ask anything for deep analysis… (Ctrl+Enter)"
              }
              className="flex-1 resize-none rounded-xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#14171D] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
            />
            <button
              type="submit"
              disabled={loading || streaming || !prompt.trim()}
              aria-label="Send message"
              className="p-3 rounded-xl bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-45 transition-colors cursor-pointer shrink-0"
            >
              {streaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      </motion.aside>
    </motion.div>
  );
}
