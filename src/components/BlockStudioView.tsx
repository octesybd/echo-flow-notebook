import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckSquare,
  Code2,
  Database,
  FilePlus2,
  FileText,
  GripVertical,
  Heading,
  LayoutGrid,
  LayoutList,
  Link2,
  Minus,
  Plus,
  Quote,
  Sparkles,
  Table2,
  Trash2,
  Type,
  Columns3,
  ChevronRight,
  Loader2,
} from "lucide-react";
import type {
  BlockType,
  CanvasBoard,
  DatabaseRow,
  ModularBlock,
  Note,
} from "../types";

interface BlockStudioViewProps {
  notes: Note[];
  canvases?: CanvasBoard[];
  isDark: boolean;
  onUpdateNote: (note: Note) => void;
  onCreatePage: (opts: {
    title: string;
    parentPageId?: string;
    pageType: "wiki" | "project" | "database";
    blocks: ModularBlock[];
  }) => Note;
  onOpenNote?: (note: Note) => void;
  onOpenCanvas?: () => void;
}

const SLASH_OPTIONS: Array<{
  type: BlockType;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { type: "text", label: "Text", desc: "Plain paragraph block", icon: Type },
  { type: "heading", label: "Heading", desc: "Section title", icon: Heading },
  {
    type: "todo",
    label: "Checklist",
    desc: "Action item with toggle",
    icon: CheckSquare,
  },
  {
    type: "callout",
    label: "Callout",
    desc: "Highlighted insight note",
    icon: AlertCircle,
  },
  { type: "quote", label: "Quote", desc: "Editorial pull-quote", icon: Quote },
  { type: "code", label: "Code", desc: "Monospace snippet", icon: Code2 },
  {
    type: "table",
    label: "Simple Table",
    desc: "Pipe-delimited grid",
    icon: Table2,
  },
  {
    type: "database",
    label: "Database",
    desc: "Table / Board / Gallery view",
    icon: Database,
  },
  {
    type: "embed",
    label: "Embed Note",
    desc: "Transclude another note",
    icon: Link2,
  },
  {
    type: "canvasEmbed",
    label: "Embed Canvas",
    desc: "Live preview of an EchoCanvas board",
    icon: LayoutGrid,
  },
  {
    type: "subpage",
    label: "Subpage Link",
    desc: "Create a nested child page",
    icon: FilePlus2,
  },
  {
    type: "ai",
    label: "AI Think Block",
    desc: "Draft or summarize inline",
    icon: Sparkles,
  },
  { type: "divider", label: "Divider", desc: "Horizontal rule", icon: Minus },
];

function createBlock(type: BlockType): ModularBlock {
  const id = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  if (type === "database") {
    return {
      id,
      type,
      content: "Project Tracker",
      dbView: "table",
      dbRows: [
        {
          id: `r-${Date.now()}-1`,
          title: "Draft launch brief",
          status: "In Progress",
          priority: "High",
          tag: "Docs",
        },
        {
          id: `r-${Date.now()}-2`,
          title: "QA offline sync",
          status: "To Do",
          priority: "Medium",
          tag: "Core",
        },
      ],
    };
  }
  if (type === "heading") return { id, type, content: "", level: 2 };
  if (type === "callout")
    return { id, type, content: "", calloutTone: "amber" };
  if (type === "table")
    return {
      id,
      type,
      content:
        "Metric | Target | Status\nFocus Hours | 12h | On Track\nNotes | 8 | Active",
    };
  if (type === "todo") return { id, type, content: "", checked: false };
  if (type === "ai")
    return { id, type, content: "", aiPrompt: "", aiOutput: "" };
  return { id, type, content: "" };
}

function buildTemplateBlocks(
  template: "wiki" | "project" | "database",
): ModularBlock[] {
  if (template === "wiki") {
    return [
      { ...createBlock("heading"), content: "Overview", level: 1 },
      {
        ...createBlock("callout"),
        content: "Key context and living summary for this wiki page.",
        calloutTone: "cobalt",
      },
      { ...createBlock("heading"), content: "Core Principles", level: 2 },
      {
        ...createBlock("todo"),
        content: "Add reference links and specs",
        checked: false,
      },
    ];
  }
  if (template === "database") {
    return [
      { ...createBlock("heading"), content: "Workspace Database", level: 1 },
      createBlock("database"),
    ];
  }
  return [
    { ...createBlock("heading"), content: "Project Brief", level: 1 },
    {
      ...createBlock("text"),
      content: "Outline goals, scope, and deliverables below.",
    },
    createBlock("database"),
  ];
}

function noteToInitialBlocks(note: Note): ModularBlock[] {
  if (Array.isArray(note.blocks) && note.blocks.length > 0) return note.blocks;
  const raw = (note.content || "").trim();
  if (!raw) return [createBlock("text")];
  const lines = raw.split(/\r?\n/).slice(0, 24);
  const blocks: ModularBlock[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("## ")) {
      blocks.push({
        id: `blk-${Math.random().toString(36).slice(2, 8)}`,
        type: "heading",
        level: 2,
        content: trimmed.slice(3),
      });
    } else if (trimmed.startsWith("# ")) {
      blocks.push({
        id: `blk-${Math.random().toString(36).slice(2, 8)}`,
        type: "heading",
        level: 1,
        content: trimmed.slice(2),
      });
    } else if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
      const checked = /^[-*]\s+\[[xX]\]/.test(trimmed);
      blocks.push({
        id: `blk-${Math.random().toString(36).slice(2, 8)}`,
        type: "todo",
        checked,
        content: trimmed.replace(/^[-*]\s+\[[ xX]\]\s+/, ""),
      });
    } else if (trimmed.startsWith("> ")) {
      blocks.push({
        id: `blk-${Math.random().toString(36).slice(2, 8)}`,
        type: "quote",
        content: trimmed.slice(2),
      });
    } else {
      blocks.push({
        id: `blk-${Math.random().toString(36).slice(2, 8)}`,
        type: "text",
        content: trimmed,
      });
    }
  }
  return blocks.length > 0 ? blocks : [createBlock("text")];
}

export const BlockStudioView: React.FC<BlockStudioViewProps> = ({
  notes,
  canvases = [],
  isDark,
  onUpdateNote,
  onCreatePage,
  onOpenNote,
  onOpenCanvas,
}) => {
  const studioPages = useMemo(
    () => notes.filter((n) => !n.deletedAt && !n.archived),
    [notes],
  );
  const [activePageId, setActivePageId] = useState<string>(() => {
    const preferred = studioPages.find(
      (n) =>
        (n.blocks && n.blocks.length > 0) ||
        n.pageType === "wiki" ||
        n.pageType === "database",
    );
    return preferred?.id ?? studioPages[0]?.id ?? "";
  });
  const [slashBlockId, setSlashBlockId] = useState<string | null>(null);
  const [dragBlockIdx, setDragBlockIdx] = useState<number | null>(null);
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);

  const activePage = useMemo(
    () =>
      studioPages.find((n) => n.id === activePageId) ?? studioPages[0] ?? null,
    [studioPages, activePageId],
  );

  const blocks = useMemo(
    () => (activePage ? noteToInitialBlocks(activePage) : []),
    [activePage],
  );

  const rootPages = useMemo(
    () =>
      studioPages.filter(
        (n) =>
          !n.parentPageId || !studioPages.some((p) => p.id === n.parentPageId),
      ),
    [studioPages],
  );

  const getChildren = (parentId: string) =>
    studioPages.filter((n) => n.parentPageId === parentId);

  const persistBlocks = (nextBlocks: ModularBlock[]) => {
    if (!activePage) return;
    const summaryText = nextBlocks
      .filter((b) => b.content && b.type !== "divider")
      .slice(0, 6)
      .map((b) =>
        b.type === "heading"
          ? `## ${b.content}`
          : b.type === "todo"
            ? `- [${b.checked ? "x" : " "}] ${b.content}`
            : b.content,
      )
      .join("\n");
    onUpdateNote({
      ...activePage,
      blocks: nextBlocks,
      content: activePage.content || summaryText,
      excerpt: summaryText.slice(0, 140),
      updatedAt: Date.now(),
      dirty: true,
    });
  };

  const updateBlock = (blockId: string, patch: Partial<ModularBlock>) => {
    persistBlocks(
      blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    );
  };

  const insertBlockAfter = (index: number, type: BlockType) => {
    const newBlock = createBlock(type);
    if (type === "subpage" && activePage) {
      const child = onCreatePage({
        title: "Untitled Subpage",
        parentPageId: activePage.id,
        pageType: "wiki",
        blocks: buildTemplateBlocks("wiki"),
      });
      newBlock.subpageId = child.id;
      newBlock.content = child.title;
    }
    const next = [...blocks];
    next.splice(index + 1, 0, newBlock);
    persistBlocks(next);
    setSlashBlockId(null);
  };

  const deleteBlock = (blockId: string) => {
    const next = blocks.filter((b) => b.id !== blockId);
    persistBlocks(next.length > 0 ? next : [createBlock("text")]);
  };

  const runAiBlock = async (block: ModularBlock) => {
    const prompt = (block.aiPrompt || "").trim();
    if (!prompt) return;
    setAiLoadingId(block.id);
    try {
      const resp = await fetch("/api/ai/think", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, context: activePage?.title ?? "" }),
      });
      if (!resp.ok) throw new Error("offline");
      const data = (await resp.json()) as { text?: string; output?: string };
      const out = (data.text || data.output || "").trim();
      updateBlock(block.id, {
        aiOutput:
          out ||
          `Draft outline for "${prompt}":\n• Clarify goal & success criteria\n• Break into 3 milestones\n• Review progress weekly`,
      });
    } catch {
      updateBlock(block.id, {
        aiOutput: `Offline draft scaffold for "${prompt}":\n• Core objective & constraints\n• Key steps / next actions\n• Open questions to revisit`,
      });
    } finally {
      setAiLoadingId(null);
    }
  };

  const renderPageNode = (page: Note, depth = 0) => {
    const children = getChildren(page.id);
    const active = page.id === activePage?.id;
    return (
      <div key={page.id}>
        <button
          type="button"
          onClick={() => setActivePageId(page.id)}
          style={{ paddingLeft: 10 + depth * 14 }}
          className={`w-full flex items-center gap-1.5 pr-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
            active
              ? "bg-amber-500/15 text-amber-500 font-medium"
              : isDark
                ? "text-neutral-300 hover:bg-white/5"
                : "text-neutral-700 hover:bg-black/5"
          }`}
        >
          {children.length > 0 ? (
            <ChevronRight className="w-3 h-3 opacity-60 shrink-0" />
          ) : page.pageType === "database" ? (
            <Database className="w-3 h-3 opacity-70 shrink-0" />
          ) : (
            <FileText className="w-3 h-3 opacity-60 shrink-0" />
          )}
          <span className="truncate">{page.title || "Untitled Page"}</span>
        </button>
        {children.length > 0 && depth < 3 && (
          <div className="space-y-0.5 mt-0.5">
            {children.map((ch) => renderPageNode(ch, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const cardSurface = isDark
    ? "bg-[#12151B] border-white/10 text-neutral-100"
    : "bg-white border-black/10 text-neutral-900";

  const subtleBorder = isDark ? "border-white/10" : "border-black/10";

  return (
    <div
      className={`flex flex-col md:flex-row w-full min-h-[540px] rounded-2xl border overflow-hidden ${cardSurface}`}
    >
      {/* Nested Pages Sidebar */}
      <aside
        className={`w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r p-3 flex flex-col gap-3 ${subtleBorder} ${isDark ? "bg-[#0E1116]" : "bg-[#F8F6F1]"}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <BookOpen className="w-3.5 h-3.5 text-amber-500" />
            <span>Block Studio</span>
          </div>
          <span className="text-[11px] opacity-55 tabular-nums">
            {studioPages.length}
          </span>
        </div>

        {/* Templates */}
        <div className="grid grid-cols-3 gap-1">
          {(["wiki", "project", "database"] as const).map((tpl) => (
            <button
              key={tpl}
              type="button"
              onClick={() => {
                const created = onCreatePage({
                  title:
                    tpl === "wiki"
                      ? "New Wiki Page"
                      : tpl === "database"
                        ? "New Database"
                        : "New Project",
                  pageType: tpl,
                  blocks: buildTemplateBlocks(tpl),
                });
                setActivePageId(created.id);
              }}
              className={`px-1.5 py-1.5 rounded-lg text-[10.5px] font-medium capitalize transition-colors ${
                isDark
                  ? "bg-white/5 hover:bg-amber-500/20 hover:text-amber-400 text-neutral-300"
                  : "bg-black/5 hover:bg-amber-500/15 hover:text-amber-700 text-neutral-700"
              }`}
            >
              + {tpl}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto max-h-48 md:max-h-[420px] space-y-0.5 pr-1">
          {rootPages.map((p) => renderPageNode(p))}
        </div>
      </aside>

      {/* Main Block Canvas */}
      <div className="flex-1 p-5 md:p-7 overflow-y-auto max-h-[calc(100vh-220px)]">
        {!activePage ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-3">
            <p className="text-sm opacity-70">
              Create your first modular page from a template on the left.
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-3">
            {/* Page Header */}
            <div
              className={`flex items-start justify-between gap-3 pb-3 border-b ${subtleBorder}`}
            >
              <input
                value={activePage.title}
                onChange={(e) =>
                  onUpdateNote({
                    ...activePage,
                    title: e.target.value,
                    updatedAt: Date.now(),
                    dirty: true,
                  })
                }
                placeholder="Page title..."
                className="w-full bg-transparent text-2xl font-semibold tracking-tight outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const child = onCreatePage({
                    title: "Untitled Subpage",
                    parentPageId: activePage.id,
                    pageType: "wiki",
                    blocks: buildTemplateBlocks("wiki"),
                  });
                  setActivePageId(child.id);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                  isDark
                    ? "bg-white/5 hover:bg-white/10 text-neutral-200"
                    : "bg-black/5 hover:bg-black/10 text-neutral-800"
                }`}
              >
                <FilePlus2 className="w-3.5 h-3.5 text-amber-500" />
                <span>Subpage</span>
              </button>
            </div>

            <p className="text-[11px] opacity-55">
              Type <span className="font-mono font-semibold">/</span> in any
              text block to insert databases, callouts, checklists, embeds, or
              AI draft blocks. Drag the grip handle to reorder.
            </p>

            {/* Draggable Block List */}
            <div className="space-y-2 pt-1">
              {blocks.map((block, idx) => (
                <div
                  key={block.id}
                  draggable
                  onDragStart={() => setDragBlockIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragBlockIdx === null || dragBlockIdx === idx) return;
                    const reordered = [...blocks];
                    const [moved] = reordered.splice(dragBlockIdx, 1);
                    reordered.splice(idx, 0, moved);
                    persistBlocks(reordered);
                    setDragBlockIdx(null);
                  }}
                  className={`group relative flex items-start gap-2 rounded-xl px-2 py-1.5 transition-colors ${
                    dragBlockIdx === idx
                      ? "opacity-40"
                      : isDark
                        ? "hover:bg-white/[0.025]"
                        : "hover:bg-black/[0.02]"
                  }`}
                >
                  <button
                    type="button"
                    className="mt-1 p-0.5 opacity-25 group-hover:opacity-75 cursor-grab shrink-0"
                    title="Drag to reorder"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex-1 min-w-0">
                    {block.type === "divider" && (
                      <hr className={`my-2 ${subtleBorder}`} />
                    )}

                    {block.type === "heading" && (
                      <input
                        value={block.content}
                        onChange={(e) =>
                          updateBlock(block.id, { content: e.target.value })
                        }
                        placeholder="Heading..."
                        className="w-full bg-transparent text-lg font-semibold tracking-tight outline-none"
                      />
                    )}

                    {block.type === "text" && (
                      <textarea
                        value={block.content}
                        onChange={(e) => {
                          const v = e.target.value;
                          updateBlock(block.id, { content: v });
                          if (v.endsWith("/")) setSlashBlockId(block.id);
                          else if (
                            slashBlockId === block.id &&
                            !v.includes("/")
                          )
                            setSlashBlockId(null);
                        }}
                        rows={Math.max(1, block.content.split("\n").length)}
                        placeholder="Type text or '/' for blocks..."
                        className="w-full bg-transparent text-sm leading-relaxed outline-none resize-none"
                      />
                    )}

                    {block.type === "todo" && (
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(block.checked)}
                          onChange={(e) =>
                            updateBlock(block.id, { checked: e.target.checked })
                          }
                          className="mt-1 accent-amber-500"
                        />
                        <input
                          value={block.content}
                          onChange={(e) =>
                            updateBlock(block.id, { content: e.target.value })
                          }
                          placeholder="To-do item..."
                          className={`w-full bg-transparent text-sm outline-none ${block.checked ? "line-through opacity-50" : ""}`}
                        />
                      </div>
                    )}

                    {block.type === "callout" && (
                      <div
                        className={`rounded-xl px-3.5 py-2.5 border ${isDark ? "bg-amber-500/10 border-amber-500/25" : "bg-amber-50 border-amber-200"}`}
                      >
                        <textarea
                          value={block.content}
                          onChange={(e) =>
                            updateBlock(block.id, { content: e.target.value })
                          }
                          rows={Math.max(1, block.content.split("\n").length)}
                          placeholder="Callout highlight..."
                          className="w-full bg-transparent text-sm leading-relaxed outline-none resize-none"
                        />
                      </div>
                    )}

                    {block.type === "quote" && (
                      <div
                        className={`pl-3 py-1 italic opacity-85 ${isDark ? "bg-white/[0.02] rounded-r-lg" : "bg-black/[0.02] rounded-r-lg"}`}
                      >
                        <textarea
                          value={block.content}
                          onChange={(e) =>
                            updateBlock(block.id, { content: e.target.value })
                          }
                          rows={Math.max(1, block.content.split("\n").length)}
                          placeholder="Quote..."
                          className="w-full bg-transparent text-sm outline-none resize-none"
                        />
                      </div>
                    )}

                    {block.type === "code" && (
                      <textarea
                        value={block.content}
                        onChange={(e) =>
                          updateBlock(block.id, { content: e.target.value })
                        }
                        rows={Math.max(3, block.content.split("\n").length)}
                        placeholder="// Code snippet..."
                        className={`w-full rounded-xl p-3 font-mono text-xs outline-none border ${isDark ? "bg-[#0B0D10] border-white/10 text-emerald-300" : "bg-neutral-100 border-black/10 text-neutral-900"}`}
                      />
                    )}

                    {block.type === "table" && (
                      <textarea
                        value={block.content}
                        onChange={(e) =>
                          updateBlock(block.id, { content: e.target.value })
                        }
                        rows={Math.max(3, block.content.split("\n").length)}
                        className={`w-full rounded-xl p-3 font-mono text-xs outline-none border ${isDark ? "bg-[#0B0D10] border-white/10 text-neutral-200" : "bg-neutral-50 border-black/10 text-neutral-900"}`}
                      />
                    )}

                    {block.type === "embed" && (
                      <div
                        className={`rounded-xl border p-3 ${subtleBorder} ${isDark ? "bg-[#0E1116]" : "bg-[#F8F6F1]"}`}
                      >
                        <select
                          value={block.embedNoteId ?? ""}
                          onChange={(e) =>
                            updateBlock(block.id, {
                              embedNoteId: e.target.value,
                            })
                          }
                          className={`w-full mb-2 px-2 py-1 rounded-lg border text-xs outline-none ${isDark ? "bg-[#12151B] border-white/10" : "bg-white border-black/10"}`}
                        >
                          <option value="">Select note to embed...</option>
                          {studioPages.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title || "Untitled Note"}
                            </option>
                          ))}
                        </select>
                        {block.embedNoteId &&
                          (() => {
                            const target = studioPages.find(
                              (p) => p.id === block.embedNoteId,
                            );
                            if (!target) return null;
                            return (
                              <div className="space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-semibold">
                                    {target.title}
                                  </span>
                                  {onOpenNote && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenNote(target)}
                                      className="text-[11px] text-amber-500 hover:underline"
                                    >
                                      Open
                                    </button>
                                  )}
                                </div>
                                <p className="text-xs opacity-70 line-clamp-3">
                                  {target.excerpt || target.content}
                                </p>
                              </div>
                            );
                          })()}
                      </div>
                    )}

                    {block.type === "canvasEmbed" && (
                      <div
                        className={`rounded-xl border p-3 ${subtleBorder} ${isDark ? "bg-[#0E1116]" : "bg-[#F8F6F1]"}`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <LayoutGrid className="w-3.5 h-3.5 text-[#E5A235] shrink-0" />
                          <select
                            value={block.embedCanvasId ?? ""}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                embedCanvasId: e.target.value,
                              })
                            }
                            className={`flex-1 px-2 py-1 rounded-lg border text-xs outline-none ${isDark ? "bg-[#12151B] border-white/10" : "bg-white border-black/10"}`}
                          >
                            <option value="">
                              Select EchoCanvas board to embed...
                            </option>
                            {canvases.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                          {onOpenCanvas && (
                            <button
                              type="button"
                              onClick={onOpenCanvas}
                              className="px-2 py-1 rounded-lg text-[11px] font-semibold text-[#E5A235] hover:bg-[#E5A235]/12 cursor-pointer whitespace-nowrap"
                            >
                              Open Canvas
                            </button>
                          )}
                        </div>
                        {block.embedCanvasId &&
                          (() => {
                            const board = canvases.find(
                              (b) => b.id === block.embedCanvasId,
                            );
                            if (!board) return null;
                            return (
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                                {board.nodes.slice(0, 6).map((node) => (
                                  <div
                                    key={node.id}
                                    className="rounded-lg border p-2 text-[11px] space-y-0.5"
                                    style={{
                                      borderColor: `${node.color}66`,
                                      backgroundColor: `${node.color}18`,
                                    }}
                                  >
                                    <div className="font-semibold truncate">
                                      {node.title || node.kind}
                                    </div>
                                    <div className="opacity-70 line-clamp-2">
                                      {node.body}
                                    </div>
                                  </div>
                                ))}
                                {board.nodes.length === 0 && (
                                  <div className="text-xs opacity-55 col-span-full py-2">
                                    Empty board — add cards in EchoCanvas.
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                      </div>
                    )}

                    {block.type === "subpage" && (
                      <button
                        type="button"
                        onClick={() => {
                          if (block.subpageId) setActivePageId(block.subpageId);
                        }}
                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${subtleBorder} ${isDark ? "bg-white/[0.03] hover:bg-amber-500/15" : "bg-black/[0.02] hover:bg-amber-500/10"}`}
                      >
                        <FilePlus2 className="w-3.5 h-3.5 text-amber-500" />
                        <span>{block.content || "Untitled Subpage"}</span>
                      </button>
                    )}

                    {block.type === "ai" && (
                      <div
                        className={`rounded-xl border p-3 space-y-2 ${isDark ? "bg-violet-500/10 border-violet-500/25" : "bg-violet-50 border-violet-200"}`}
                      >
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                          <input
                            value={block.aiPrompt ?? ""}
                            onChange={(e) =>
                              updateBlock(block.id, {
                                aiPrompt: e.target.value,
                              })
                            }
                            placeholder="Ask to outline, summarize, or brainstorm..."
                            className="flex-1 bg-transparent text-xs outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => runAiBlock(block)}
                            disabled={aiLoadingId === block.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500 text-white text-[11px] font-medium whitespace-nowrap disabled:opacity-60"
                          >
                            {aiLoadingId === block.id && (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            )}
                            <span>Generate</span>
                          </button>
                        </div>
                        {block.aiOutput && (
                          <div
                            className={`text-xs whitespace-pre-wrap leading-relaxed pt-2 border-t ${isDark ? "border-white/10 text-neutral-200" : "border-black/10 text-neutral-800"}`}
                          >
                            {block.aiOutput}
                          </div>
                        )}
                      </div>
                    )}

                    {block.type === "database" && (
                      <InlineDatabaseBlock
                        block={block}
                        isDark={isDark}
                        onChange={(patch) => updateBlock(block.id, patch)}
                      />
                    )}

                    {/* Slash Command Menu */}
                    {slashBlockId === block.id && (
                      <div
                        className={`mt-1.5 rounded-xl border p-1.5 shadow-xl grid grid-cols-2 sm:grid-cols-3 gap-1 ${isDark ? "bg-[#171B22] border-white/15" : "bg-white border-black/15"}`}
                      >
                        {SLASH_OPTIONS.map((opt) => {
                          const Icon = opt.icon;
                          return (
                            <button
                              key={opt.type}
                              type="button"
                              onClick={() => {
                                updateBlock(block.id, {
                                  content: block.content.replace(/\/$/, ""),
                                });
                                insertBlockAfter(idx, opt.type);
                              }}
                              className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${isDark ? "hover:bg-white/10" : "hover:bg-black/5"}`}
                            >
                              <Icon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <div className="min-w-0">
                                <div className="font-medium truncate">
                                  {opt.label}
                                </div>
                                <div className="text-[10px] opacity-55 truncate">
                                  {opt.desc}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Row Actions */}
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setSlashBlockId((cur) =>
                          cur === block.id ? null : block.id,
                        )
                      }
                      className="p-1 rounded-md opacity-70 hover:opacity-100 hover:bg-amber-500/15"
                      title="Insert block below"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBlock(block.id)}
                      className="p-1 rounded-md opacity-70 hover:opacity-100 hover:text-rose-400"
                      title="Delete block"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Add Bar */}
            <div className="flex flex-wrap items-center gap-1.5 pt-3">
              {SLASH_OPTIONS.slice(0, 6).map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() =>
                      insertBlockAfter(blocks.length - 1, opt.type)
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${isDark ? "bg-white/5 hover:bg-white/10 text-neutral-300" : "bg-black/5 hover:bg-black/10 text-neutral-700"}`}
                  >
                    <Icon className="w-3 h-3 text-amber-500" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => insertBlockAfter(blocks.length - 1, "database")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${isDark ? "bg-white/5 hover:bg-white/10 text-neutral-300" : "bg-black/5 hover:bg-black/10 text-neutral-700"}`}
              >
                <Database className="w-3 h-3 text-amber-500" />
                <span>Database</span>
              </button>
              <button
                type="button"
                onClick={() => insertBlockAfter(blocks.length - 1, "ai")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap ${isDark ? "bg-violet-500/15 hover:bg-violet-500/25 text-violet-300" : "bg-violet-100 hover:bg-violet-200 text-violet-800"}`}
              >
                <Sparkles className="w-3 h-3" />
                <span>AI Block</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const DB_STATUSES = ["To Do", "In Progress", "Done"];
const DB_PRIORITIES: Array<DatabaseRow["priority"]> = ["Low", "Medium", "High"];

const InlineDatabaseBlock: React.FC<{
  block: ModularBlock;
  isDark: boolean;
  onChange: (patch: Partial<ModularBlock>) => void;
}> = ({ block, isDark, onChange }) => {
  const rows = block.dbRows ?? [];
  const view = block.dbView ?? "table";
  const subtle = isDark ? "border-white/10" : "border-black/10";

  const addRow = () => {
    const next: DatabaseRow = {
      id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: "New item",
      status: "To Do",
      priority: "Medium",
      tag: "General",
    };
    onChange({ dbRows: [...rows, next] });
  };

  const updateRow = (id: string, patch: Partial<DatabaseRow>) => {
    onChange({
      dbRows: rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const deleteRow = (id: string) => {
    onChange({ dbRows: rows.filter((r) => r.id !== id) });
  };

  return (
    <div
      className={`rounded-xl border overflow-hidden ${subtle} ${isDark ? "bg-[#0E1116]" : "bg-[#F8F6F1]"}`}
    >
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 border-b ${subtle}`}
      >
        <input
          value={block.content}
          onChange={(e) => onChange({ content: e.target.value })}
          className="bg-transparent text-xs font-semibold outline-none flex-1 min-w-0"
        />
        <div className="flex items-center gap-1 shrink-0">
          {(
            [
              { id: "table", icon: LayoutList, label: "Table" },
              { id: "board", icon: Columns3, label: "Board" },
              { id: "gallery", icon: LayoutGrid, label: "Gallery" },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChange({ dbView: tab.id })}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap ${
                  view === tab.id
                    ? "bg-amber-500/20 text-amber-500"
                    : "opacity-60 hover:opacity-100"
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-amber-500 text-neutral-950 whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            <span>Row</span>
          </button>
        </div>
      </div>

      {view === "table" && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className={`border-b text-left opacity-60 ${subtle}`}>
                <th className="px-3 py-2 font-medium">Title</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Priority</th>
                <th className="px-2 py-2 font-medium">Tag</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className={`border-b last:border-b-0 ${subtle}`}>
                  <td className="px-3 py-1.5">
                    <input
                      value={r.title}
                      onChange={(e) =>
                        updateRow(r.id, { title: e.target.value })
                      }
                      className="w-full bg-transparent outline-none"
                    />
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={r.status}
                      onChange={(e) =>
                        updateRow(r.id, { status: e.target.value })
                      }
                      className={`rounded-md px-1.5 py-0.5 text-[11px] outline-none ${isDark ? "bg-[#171B22]" : "bg-white"}`}
                    >
                      {DB_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <select
                      value={r.priority}
                      onChange={(e) =>
                        updateRow(r.id, {
                          priority: e.target.value as DatabaseRow["priority"],
                        })
                      }
                      className={`rounded-md px-1.5 py-0.5 text-[11px] outline-none ${isDark ? "bg-[#171B22]" : "bg-white"}`}
                    >
                      {DB_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <input
                      value={r.tag ?? ""}
                      onChange={(e) => updateRow(r.id, { tag: e.target.value })}
                      className="w-20 bg-transparent outline-none opacity-80"
                    />
                  </td>
                  <td className="pr-2">
                    <button
                      type="button"
                      onClick={() => deleteRow(r.id)}
                      className="opacity-40 hover:opacity-100 hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === "board" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3">
          {DB_STATUSES.map((status) => (
            <div
              key={status}
              className={`rounded-lg border p-2 space-y-1.5 ${subtle} ${isDark ? "bg-[#12151B]" : "bg-white"}`}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold opacity-75">
                <span>{status}</span>
                <span className="tabular-nums">
                  {rows.filter((r) => r.status === status).length}
                </span>
              </div>
              {rows
                .filter((r) => r.status === status)
                .map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-lg border p-2 text-xs ${subtle}`}
                  >
                    <div className="font-medium truncate">{r.title}</div>
                    <div className="flex items-center justify-between mt-1 text-[10.5px] opacity-60">
                      <span>{r.priority}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus =
                            DB_STATUSES[
                              (DB_STATUSES.indexOf(status) + 1) %
                                DB_STATUSES.length
                            ];
                          updateRow(r.id, { status: nextStatus });
                        }}
                        className="text-amber-500 hover:underline"
                      >
                        Advance
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          ))}
        </div>
      )}

      {view === "gallery" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3">
          {rows.map((r) => (
            <div
              key={r.id}
              className={`rounded-xl border p-3 space-y-1 ${subtle} ${isDark ? "bg-[#12151B]" : "bg-white"}`}
            >
              <div className="text-xs font-semibold truncate">{r.title}</div>
              <div className="text-[10.5px] opacity-65">
                {r.status} · {r.priority}
              </div>
              {r.tag && (
                <div className="text-[10px] text-amber-500 font-medium">
                  #{r.tag}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
