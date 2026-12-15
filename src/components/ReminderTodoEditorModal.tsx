import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  AlarmClock,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CalendarClock,
  Check,
  CheckSquare,
  ExternalLink,
  Folder,
  Heading1,
  Heading2,
  Highlighter,
  Indent,
  Italic,
  List,
  ListOrdered,
  Outdent,
  Plus,
  Quote,
  Redo2,
  RemoveFormatting,
  Repeat,
  Save,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
  Volume2,
  X,
} from "lucide-react";
import type {
  BoardStatus,
  CustomColorScheme,
  Note,
  NoteColorKey,
  NoteFolder,
  NotificationToneId,
  RecurrenceRule,
} from "../types";
import {
  BUILT_IN_COLOR_KEYS,
  BUILT_IN_PALETTES,
  resolvePalette,
} from "../lib/palettes";
import { NOTIFICATION_TONES, soundscapeEngine } from "../lib/soundscapes";
import { REMINDER_LEAD_OPTIONS } from "./ReminderPopup";

interface TodoSubtask {
  id: string;
  text: string;
  done: boolean;
}

interface ReminderTodoEditorModalProps {
  note: Note;
  initialContent: string;
  folders: NoteFolder[];
  customPalettes: CustomColorScheme[];
  isDark: boolean;
  defaultTone: NotificationToneId;
  defaultLeadMinutes: number;
  onSave: (updated: Note, plainContent: string) => Promise<void> | void;
  onDelete: (note: Note) => Promise<void> | void;
  onOpenFullNotebook: (updated: Note, plainContent: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function toLocalInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const EDITOR_MARK_CLASSES: Record<string, string> = {
  amber: "px-1 rounded bg-amber-300/55 dark:bg-amber-400/35 text-inherit",
  emerald: "px-1 rounded bg-emerald-300/55 dark:bg-emerald-400/30 text-inherit",
  rose: "px-1 rounded bg-rose-300/55 dark:bg-rose-400/35 text-inherit",
  sky: "px-1 rounded bg-sky-300/55 dark:bg-sky-400/35 text-inherit",
};

const EDITOR_INK_CLASSES: Record<string, string> = {
  amber: "font-medium text-amber-700 dark:text-amber-300",
  emerald: "font-medium text-emerald-700 dark:text-emerald-300",
  rose: "font-medium text-rose-700 dark:text-rose-300",
  sky: "font-medium text-sky-700 dark:text-sky-300",
  violet: "font-medium text-violet-700 dark:text-violet-300",
};

function inlineMarkdownToHtml(raw: string): string {
  let out = escapeHtml(raw);
  // Restore supported inline tags cleanly after escaping arbitrary HTML
  out = out.replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/gi, "<u>$1</u>");
  out = out.replace(
    /&lt;mark(?:\s+data-color=(?:&quot;|')([a-z]+)(?:&quot;|'))?&gt;([\s\S]*?)&lt;\/mark&gt;/gi,
    (_, color: string | undefined, inner: string) => {
      const c =
        color && EDITOR_MARK_CLASSES[color.toLowerCase()]
          ? color.toLowerCase()
          : "amber";
      return `<mark data-color="${c}" class="${EDITOR_MARK_CLASSES[c]}">${inner}</mark>`;
    },
  );
  out = out.replace(
    /&lt;span\s+data-color=(?:&quot;|')([a-z]+)(?:&quot;|')&gt;([\s\S]*?)&lt;\/span&gt;/gi,
    (_, color: string, inner: string) => {
      const c = EDITOR_INK_CLASSES[color.toLowerCase()]
        ? color.toLowerCase()
        : "amber";
      return `<span data-color="${c}" class="${EDITOR_INK_CLASSES[c]}">${inner}</span>`;
    },
  );
  out = out.replace(/`([^`\n]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^\n*]+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/~~([^\n~]+?)~~/g, "<s>$1</s>");
  out = out.replace(/\*([^\n*]+?)\*/g, "<em>$1</em>");
  out = out.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    '<a href="$2">$1</a>',
  );
  return out;
}

function markdownToEditorHtml(md: string): string {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      htmlParts.push("</ul>");
      inUl = false;
    }
    if (inOl) {
      htmlParts.push("</ol>");
      inOl = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      closeLists();
      htmlParts.push("<p><br></p>");
      continue;
    }
    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      closeLists();
      htmlParts.push(`<h3>${inlineMarkdownToHtml(h3[1])}</h3>`);
      continue;
    }
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      closeLists();
      htmlParts.push(`<h2>${inlineMarkdownToHtml(h2[1])}</h2>`);
      continue;
    }
    const h1 = line.match(/^#\s+(.+)$/);
    if (h1) {
      closeLists();
      htmlParts.push(`<h1>${inlineMarkdownToHtml(h1[1])}</h1>`);
      continue;
    }
    const bq = line.match(/^>\s?(.*)$/);
    if (bq) {
      closeLists();
      htmlParts.push(`<blockquote>${inlineMarkdownToHtml(bq[1])}</blockquote>`);
      continue;
    }
    const ul = line.match(/^[-*]\s+(.+)$/);
    if (ul) {
      if (inOl) {
        htmlParts.push("</ol>");
        inOl = false;
      }
      if (!inUl) {
        htmlParts.push("<ul>");
        inUl = true;
      }
      htmlParts.push(`<li>${inlineMarkdownToHtml(ul[1])}</li>`);
      continue;
    }
    const ol = line.match(/^\d+\.\s+(.+)$/);
    if (ol) {
      if (inUl) {
        htmlParts.push("</ul>");
        inUl = false;
      }
      if (!inOl) {
        htmlParts.push("<ol>");
        inOl = true;
      }
      htmlParts.push(`<li>${inlineMarkdownToHtml(ol[1])}</li>`);
      continue;
    }
    closeLists();
    htmlParts.push(`<p>${inlineMarkdownToHtml(line)}</p>`);
  }

  closeLists();
  return htmlParts.join("") || "<p><br></p>";
}

function serializeInlineNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").replace(/\u00a0/g, " ");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";

  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (tag === "BR") return "\n";

  let inner = Array.from(el.childNodes).map(serializeInlineNode).join("");

  if (tag === "STRONG" || tag === "B") {
    return inner.trim() ? `**${inner}**` : inner;
  }
  if (tag === "EM" || tag === "I") {
    return inner.trim() ? `*${inner}*` : inner;
  }
  if (tag === "U") {
    return inner.trim() ? `<u>${inner}</u>` : inner;
  }
  if (tag === "S" || tag === "STRIKE" || tag === "DEL") {
    return inner.trim() ? `~~${inner}~~` : inner;
  }
  if (tag === "MARK") {
    const color = el.getAttribute("data-color");
    const attr = color && color !== "amber" ? ` data-color="${color}"` : "";
    return inner.trim() ? `<mark${attr}>${inner}</mark>` : inner;
  }
  if (tag === "CODE") {
    return inner ? `\`${inner}\`` : "";
  }
  if (tag === "A") {
    const href = el.getAttribute("href") || "";
    return href ? `[${inner || href}](${href})` : inner;
  }
  if (tag === "SPAN") {
    const dataColor = el.getAttribute("data-color");
    if (dataColor && EDITOR_INK_CLASSES[dataColor]) {
      return inner.trim()
        ? `<span data-color="${dataColor}">${inner}</span>`
        : inner;
    }
    const st = el.style;
    if (st.backgroundColor && st.backgroundColor !== "transparent") {
      inner = inner.trim() ? `<mark>${inner}</mark>` : inner;
    }
    if (
      st.textDecorationLine?.includes("underline") ||
      st.textDecoration?.includes("underline")
    ) {
      inner = inner.trim() ? `<u>${inner}</u>` : inner;
    }
    if (
      st.textDecorationLine?.includes("line-through") ||
      st.textDecoration?.includes("line-through")
    ) {
      inner = inner.trim() ? `~~${inner}~~` : inner;
    }
    if (st.fontStyle === "italic") {
      inner = inner.trim() ? `*${inner}*` : inner;
    }
    if (st.fontWeight === "bold" || Number(st.fontWeight) >= 600) {
      inner = inner.trim() ? `**${inner}**` : inner;
    }
  }
  return inner;
}

function editorHtmlToMarkdown(root: HTMLElement): string {
  const lines: string[] = [];

  const pushBlock = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent ?? "").replace(/\u00a0/g, " ").trimEnd();
      if (txt) lines.push(txt);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === "H1") {
      lines.push(
        `# ${Array.from(el.childNodes).map(serializeInlineNode).join("").trim()}`,
      );
      return;
    }
    if (tag === "H2") {
      lines.push(
        `## ${Array.from(el.childNodes).map(serializeInlineNode).join("").trim()}`,
      );
      return;
    }
    if (tag === "H3") {
      lines.push(
        `### ${Array.from(el.childNodes).map(serializeInlineNode).join("").trim()}`,
      );
      return;
    }
    if (tag === "BLOCKQUOTE") {
      const body = Array.from(el.childNodes)
        .map(serializeInlineNode)
        .join("")
        .trim();
      for (const l of body.split("\n")) {
        lines.push(`> ${l}`);
      }
      return;
    }
    if (tag === "UL") {
      Array.from(el.children).forEach((li) => {
        const text = Array.from(li.childNodes)
          .map(serializeInlineNode)
          .join("")
          .trim();
        if (text) lines.push(`- ${text}`);
      });
      return;
    }
    if (tag === "OL") {
      let idx = 1;
      Array.from(el.children).forEach((li) => {
        const text = Array.from(li.childNodes)
          .map(serializeInlineNode)
          .join("")
          .trim();
        if (text) {
          lines.push(`${idx}. ${text}`);
          idx += 1;
        }
      });
      return;
    }
    if (tag === "P" || tag === "DIV") {
      const hasNestedBlock = Array.from(el.children).some((c) =>
        ["P", "DIV", "H1", "H2", "H3", "UL", "OL", "BLOCKQUOTE"].includes(
          c.tagName.toUpperCase(),
        ),
      );
      if (hasNestedBlock) {
        Array.from(el.childNodes).forEach(pushBlock);
        return;
      }
      const txt = Array.from(el.childNodes)
        .map(serializeInlineNode)
        .join("")
        .replace(/\n+$/g, "");
      lines.push(txt);
      return;
    }

    const inline = serializeInlineNode(el);
    if (inline) lines.push(inline);
  };

  Array.from(root.childNodes).forEach(pushBlock);

  return lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitChecklistAndBody(raw: string): {
  tasks: TodoSubtask[];
  bodyMarkdown: string;
} {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const tasks: TodoSubtask[] = [];
  const bodyLines: string[] = [];

  lines.forEach((line, index) => {
    const match = line.match(/^\s*-\s*\[( |x|X)\]\s*(.*)$/);
    if (match) {
      tasks.push({
        id: `task-${Date.now()}-${index}`,
        done: match[1].toLowerCase() === "x",
        text: match[2] ?? "",
      });
    } else {
      bodyLines.push(line);
    }
  });

  const bodyMarkdown = bodyLines.join("\n").replace(/^\n+|\n+$/g, "");
  return { tasks, bodyMarkdown };
}

function combineChecklistAndBody(
  tasks: TodoSubtask[],
  bodyMarkdown: string,
): string {
  const taskBlock = tasks
    .filter((t) => t.text.trim().length > 0)
    .map((t) => `- [${t.done ? "x" : " "}] ${t.text.trim()}`)
    .join("\n");
  const cleanedBody = bodyMarkdown.trim();
  if (taskBlock && cleanedBody) return `${taskBlock}\n\n${cleanedBody}`;
  return taskBlock || cleanedBody;
}

export function ReminderTodoEditorModal({
  note,
  initialContent,
  folders,
  customPalettes,
  isDark,
  defaultTone,
  defaultLeadMinutes,
  onSave,
  onDelete,
  onOpenFullNotebook,
  onClose,
  onNotify,
}: ReminderTodoEditorModalProps) {
  const parsedInitial = useMemo(
    () => splitChecklistAndBody(initialContent),
    [initialContent],
  );

  const [title, setTitle] = useState(note.title || "");
  const [category, setCategory] = useState(
    note.category || folders[0]?.name || "Work",
  );
  const [color, setColor] = useState<NoteColorKey>(note.color);
  const [boardStatus, setBoardStatus] = useState<BoardStatus>(
    note.boardStatus ?? (note.reminderDone ? "done" : "todo"),
  );
  const [reminderDone, setReminderDone] = useState<boolean>(
    Boolean(note.reminderDone || note.boardStatus === "done"),
  );
  const [dueInput, setDueInput] = useState<string>(() =>
    note.dueAt ? toLocalInputValue(note.dueAt) : "",
  );
  const [recurrence, setRecurrence] = useState<RecurrenceRule>(
    note.recurrence ?? "none",
  );
  const [tone, setTone] = useState<NotificationToneId>(
    note.notificationTone ?? defaultTone,
  );

  const initialLead = note.notifyBeforeMinutes ?? defaultLeadMinutes;
  const presetMatch = REMINDER_LEAD_OPTIONS.some(
    (o) => o.minutes === initialLead,
  );
  const [leadSelect, setLeadSelect] = useState<string>(
    presetMatch ? String(initialLead) : "custom",
  );
  const [customLeadMins, setCustomLeadMins] = useState<number>(
    initialLead > 0 ? initialLead : 10,
  );

  const [tasks, setTasks] = useState<TodoSubtask[]>(parsedInitial.tasks);
  const [newTaskText, setNewTaskText] = useState("");
  const [saving, setSaving] = useState(false);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const [activeMarks, setActiveMarks] = useState({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    highlight: false,
    ul: false,
    ol: false,
  });

  // Populate WYSIWYG rich text box once per note change
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = markdownToEditorHtml(parsedInitial.bodyMarkdown);
  }, [note.id, parsedInitial.bodyMarkdown]);

  const refreshActiveMarks = useCallback(() => {
    try {
      const sel = window.getSelection();
      let inHighlight = false;
      if (sel && sel.anchorNode) {
        let cur: Node | null = sel.anchorNode;
        while (cur && cur !== editorRef.current) {
          if (cur.nodeType === Node.ELEMENT_NODE) {
            const tag = (cur as HTMLElement).tagName.toUpperCase();
            if (tag === "MARK") {
              inHighlight = true;
              break;
            }
          }
          cur = cur.parentNode;
        }
      }
      setActiveMarks({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strike: document.queryCommandState("strikeThrough"),
        highlight: inHighlight,
        ul: document.queryCommandState("insertUnorderedList"),
        ol: document.queryCommandState("insertOrderedList"),
      });
    } catch {
      // Ignore queryCommandState errors outside focus
    }
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshActiveMarks);
    return () =>
      document.removeEventListener("selectionchange", refreshActiveMarks);
  }, [refreshActiveMarks]);

  const focusEditor = () => {
    editorRef.current?.focus();
  };

  const runExec = useCallback(
    (cmd: string, value?: string) => {
      focusEditor();
      try {
        document.execCommand(cmd, false, value);
      } catch {
        // Fallback if unsupported
      }
      refreshActiveMarks();
    },
    [refreshActiveMarks],
  );

  const toggleHighlight = useCallback(
    (color: "amber" | "emerald" | "rose" | "sky" = "amber") => {
      focusEditor();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;

      // Check if selection is already inside a <mark> tag -> unwrap or recolor it
      let node: Node | null = sel.anchorNode;
      let markParent: HTMLElement | null = null;
      while (node && node !== editorRef.current) {
        if (
          node.nodeType === Node.ELEMENT_NODE &&
          (node as HTMLElement).tagName.toUpperCase() === "MARK"
        ) {
          markParent = node as HTMLElement;
          break;
        }
        node = node.parentNode;
      }

      if (markParent) {
        if (markParent.getAttribute("data-color") !== color) {
          markParent.setAttribute("data-color", color);
          markParent.className =
            EDITOR_MARK_CLASSES[color] ?? EDITOR_MARK_CLASSES.amber;
          refreshActiveMarks();
          return;
        }
        const parent = markParent.parentNode;
        if (parent) {
          while (markParent.firstChild) {
            parent.insertBefore(markParent.firstChild, markParent);
          }
          parent.removeChild(markParent);
        }
        refreshActiveMarks();
        return;
      }

      const range = sel.getRangeAt(0);
      if (range.collapsed) return;

      const mark = document.createElement("mark");
      mark.setAttribute("data-color", color);
      mark.className = EDITOR_MARK_CLASSES[color] ?? EDITOR_MARK_CLASSES.amber;
      try {
        range.surroundContents(mark);
      } catch {
        const fragment = range.extractContents();
        mark.appendChild(fragment);
        range.insertNode(mark);
      }
      sel.removeAllRanges();
      const nextRange = document.createRange();
      nextRange.selectNodeContents(mark);
      sel.addRange(nextRange);
      refreshActiveMarks();
    },
    [refreshActiveMarks],
  );

  const toggleTextColor = useCallback(
    (color: "amber" | "emerald" | "rose" | "sky" | "violet") => {
      focusEditor();
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;

      let node: Node | null = sel.anchorNode;
      let spanParent: HTMLElement | null = null;
      while (node && node !== editorRef.current) {
        if (
          node.nodeType === Node.ELEMENT_NODE &&
          (node as HTMLElement).hasAttribute("data-color") &&
          (node as HTMLElement).tagName.toUpperCase() === "SPAN"
        ) {
          spanParent = node as HTMLElement;
          break;
        }
        node = node.parentNode;
      }

      if (spanParent) {
        if (spanParent.getAttribute("data-color") !== color) {
          spanParent.setAttribute("data-color", color);
          spanParent.className =
            EDITOR_INK_CLASSES[color] ?? EDITOR_INK_CLASSES.amber;
          return;
        }
        const parent = spanParent.parentNode;
        if (parent) {
          while (spanParent.firstChild) {
            parent.insertBefore(spanParent.firstChild, spanParent);
          }
          parent.removeChild(spanParent);
        }
        return;
      }

      const range = sel.getRangeAt(0);
      if (range.collapsed) return;

      const span = document.createElement("span");
      span.setAttribute("data-color", color);
      span.className = EDITOR_INK_CLASSES[color] ?? EDITOR_INK_CLASSES.amber;
      try {
        range.surroundContents(span);
      } catch {
        const fragment = range.extractContents();
        span.appendChild(fragment);
        range.insertNode(span);
      }
      sel.removeAllRanges();
      const nextRange = document.createRange();
      nextRange.selectNodeContents(span);
      sel.addRange(nextRange);
    },
    [],
  );

  const applyHeadingBlock = (tag: "H1" | "H2" | "P") => {
    runExec("formatBlock", tag);
  };

  const buildUpdatedNoteAndContent = useCallback((): {
    updated: Note;
    plainContent: string;
  } => {
    const bodyMd = editorRef.current
      ? editorHtmlToMarkdown(editorRef.current)
      : "";
    const plainContent = combineChecklistAndBody(tasks, bodyMd);

    const parsedDue = dueInput ? new Date(dueInput).getTime() : undefined;
    const dueAt =
      parsedDue && Number.isFinite(parsedDue) ? parsedDue : undefined;
    const resolvedLead =
      leadSelect === "custom"
        ? Math.max(0, Math.min(1440, Math.round(customLeadMins || 0)))
        : Number(leadSelect);

    const updated: Note = {
      ...note,
      title: title.trim() || "Untitled Reminder",
      content: note.isEncrypted ? note.content : plainContent,
      category,
      color,
      boardStatus,
      dueAt,
      recurrence: dueAt ? recurrence : "none",
      reminderDone,
      completedAt: reminderDone ? (note.completedAt ?? Date.now()) : undefined,
      notificationTone: tone,
      notifyBeforeMinutes: dueAt ? resolvedLead : undefined,
      updatedAt: Date.now(),
      dirty: true,
    };
    return { updated, plainContent };
  }, [
    tasks,
    dueInput,
    leadSelect,
    customLeadMins,
    note,
    title,
    category,
    color,
    boardStatus,
    recurrence,
    reminderDone,
    tone,
  ]);

  const handleSaveAndStay = useCallback(
    async (closeAfter: boolean) => {
      setSaving(true);
      try {
        const { updated, plainContent } = buildUpdatedNoteAndContent();
        await onSave(updated, plainContent);
        if (closeAfter) {
          onClose();
        } else {
          onNotify("Saved changes.");
        }
      } finally {
        setSaving(false);
      }
    },
    [buildUpdatedNoteAndContent, onSave, onClose, onNotify],
  );

  // Global Ctrl+S and Escape inside modal
  useEffect(() => {
    const onWinKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSaveAndStay(false);
      } else if (e.key === "Escape") {
        e.preventDefault();
        void handleSaveAndStay(true);
      }
    };
    window.addEventListener("keydown", onWinKey);
    return () => window.removeEventListener("keydown", onWinKey);
  }, [handleSaveAndStay]);

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();

    if (mod && !e.shiftKey && !e.altKey) {
      if (key === "b") {
        e.preventDefault();
        runExec("bold");
      } else if (key === "i") {
        e.preventDefault();
        runExec("italic");
      } else if (key === "u") {
        e.preventDefault();
        runExec("underline");
      } else if (key === "l") {
        e.preventDefault();
        runExec("justifyLeft");
      } else if (key === "e") {
        e.preventDefault();
        runExec("justifyCenter");
      } else if (key === "r") {
        e.preventDefault();
        runExec("justifyRight");
      } else if (key === "\\") {
        e.preventDefault();
        runExec("removeFormat");
      }
    } else if (mod && e.shiftKey) {
      if (key === "x") {
        e.preventDefault();
        runExec("strikeThrough");
      } else if (key === "h") {
        e.preventDefault();
        toggleHighlight();
      } else if (e.key === "7" || e.key === "&") {
        e.preventDefault();
        runExec("insertOrderedList");
      } else if (e.key === "8" || e.key === "*") {
        e.preventDefault();
        runExec("insertUnorderedList");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      runExec(e.shiftKey ? "outdent" : "indent");
    }
  };

  const applyQuickPreset = (
    preset: "15m" | "1h" | "tonight" | "tomorrow" | "clear",
  ) => {
    if (preset === "clear") {
      setDueInput("");
      return;
    }
    const d = new Date();
    if (preset === "15m") {
      setDueInput(toLocalInputValue(Date.now() + 15 * 60_000));
    } else if (preset === "1h") {
      setDueInput(toLocalInputValue(Date.now() + 60 * 60_000));
    } else if (preset === "tonight") {
      d.setHours(19, 0, 0, 0);
      if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
      setDueInput(toLocalInputValue(d.getTime()));
    } else if (preset === "tomorrow") {
      d.setDate(d.getDate() + 1);
      d.setHours(9, 0, 0, 0);
      setDueInput(toLocalInputValue(d.getTime()));
    }
  };

  const addTask = () => {
    const cleaned = newTaskText.trim();
    if (!cleaned) return;
    setTasks((prev) => [
      ...prev,
      {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: cleaned,
        done: false,
      },
    ]);
    setNewTaskText("");
  };

  const pal = resolvePalette(color, customPalettes);
  const bg = isDark ? pal.darkBg : pal.lightBg;
  const border = isDark ? pal.darkBorder : pal.lightBorder;
  const completedTasks = tasks.filter((t) => t.done).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => void handleSaveAndStay(true)}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto no-print"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Reminder & To-Do Editor"
        className="w-full max-w-3xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        style={{
          backgroundColor: bg,
          borderColor: border,
          borderTopWidth: "5px",
          borderTopColor: pal.swatch,
        }}
      >
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5 bg-black/[0.025] dark:bg-white/[0.02]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold"
              style={{
                backgroundColor: `${pal.swatch}22`,
                color: pal.swatch,
              }}
            >
              {dueInput ? (
                <AlarmClock className="h-3.5 w-3.5" />
              ) : (
                <CheckSquare className="h-3.5 w-3.5" />
              )}
              <span>{dueInput ? "Reminder & Task" : "To-Do Item"}</span>
            </span>

            {/* Board status segmented toggle */}
            <div className="inline-flex items-center rounded-lg border border-black/10 dark:border-white/12 p-0.5 bg-white/50 dark:bg-black/25 text-[11px]">
              {(
                [
                  { id: "todo", label: "To Do" },
                  { id: "in_progress", label: "Doing" },
                  { id: "done", label: "Done" },
                ] as const
              ).map((st) => {
                const active = boardStatus === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setBoardStatus(st.id);
                      setReminderDone(st.id === "done");
                    }}
                    className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-semibold"
                        : "opacity-70 hover:opacity-100"
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const { updated, plainContent } = buildUpdatedNoteAndContent();
                onOpenFullNotebook(updated, plainContent);
              }}
              title="Switch to full Notebook Editor (Mermaid, LaTeX, Tables, Sketch, Attachments)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium border border-black/12 dark:border-white/14 hover:bg-black/6 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Full Notebook</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveAndStay(true)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "Saving…" : "Save & Close"}</span>
            </button>

            <button
              type="button"
              onClick={() => void onDelete(note)}
              title="Move to Trash"
              aria-label="Delete item"
              className="p-1.5 rounded-lg text-[#6B7280] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void handleSaveAndStay(true)}
              aria-label="Close editor"
              className="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {/* Title & Completion Checkbox */}
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => {
                const next = !reminderDone;
                setReminderDone(next);
                setBoardStatus(next ? "done" : "todo");
              }}
              aria-label={reminderDone ? "Mark incomplete" : "Mark complete"}
              className="mt-1.5 h-6 w-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform hover:scale-110 cursor-pointer"
              style={{
                borderColor: pal.swatch,
                backgroundColor: reminderDone ? pal.swatch : "transparent",
              }}
            >
              {reminderDone && (
                <Check className="h-3.5 w-3.5 text-[#14161A] stroke-[3]" />
              )}
            </button>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Reminder or To-Do title…"
              className={`flex-1 bg-transparent text-xl sm:text-2xl font-bold tracking-tight focus:outline-none placeholder:opacity-40 ${
                reminderDone ? "line-through opacity-65" : ""
              }`}
              style={{ fontFamily: "var(--font-display)" }}
            />
          </div>

          {/* Color & Folder Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {BUILT_IN_COLOR_KEYS.map((k) => {
                const cp = BUILT_IN_PALETTES[k];
                const active = color === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setColor(k)}
                    title={`${cp.label} · ${cp.suggestedTag}`}
                    className={`h-5 w-5 rounded-full cursor-pointer transition-transform ${
                      active
                        ? "ring-2 ring-offset-2 ring-[var(--echo-accent)] scale-110"
                        : "opacity-80 hover:opacity-100 hover:scale-105"
                    }`}
                    style={{ backgroundColor: cp.swatch }}
                  />
                );
              })}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs">
              <Folder className="h-3.5 w-3.5 opacity-65" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Folder"
                className="px-2 py-1 rounded-lg border border-black/12 dark:border-white/14 bg-white/70 dark:bg-[#171A21] text-xs cursor-pointer"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.name}>
                    {f.name}
                  </option>
                ))}
                {folders.length === 0 && (
                  <option value="General">General</option>
                )}
              </select>
            </label>
          </div>

          {/* Schedule, Early Alert, Repeat & Tone Card */}
          <div className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.03] dark:bg-black/25 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-85">
                <CalendarClock className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                <span>Schedule & Desktop Popup Alert</span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: "15m", label: "+15m" },
                    { id: "1h", label: "+1h" },
                    { id: "tonight", label: "Tonight 7p" },
                    { id: "tomorrow", label: "Tom 9a" },
                    { id: "clear", label: "No time" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyQuickPreset(p.id)}
                    className="px-2 py-0.5 rounded-md text-[11px] font-medium border border-black/10 dark:border-white/12 bg-white/60 dark:bg-white/[0.05] hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <input
                type="datetime-local"
                value={dueInput}
                onChange={(e) => setDueInput(e.target.value)}
                aria-label="Due date and time"
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 bg-white/80 dark:bg-[#171A21]"
              />

              <div className="flex items-center gap-1.5">
                <select
                  value={leadSelect}
                  onChange={(e) => setLeadSelect(e.target.value)}
                  disabled={!dueInput}
                  aria-label="Popup alert timing"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/14 bg-white/80 dark:bg-[#171A21] disabled:opacity-45 cursor-pointer"
                >
                  {REMINDER_LEAD_OPTIONS.map((opt) => (
                    <option key={opt.minutes} value={String(opt.minutes)}>
                      Alert: {opt.label}
                    </option>
                  ))}
                  <option value="custom">Custom mins…</option>
                </select>
                {leadSelect === "custom" && dueInput && (
                  <input
                    type="number"
                    min={1}
                    max={1440}
                    value={customLeadMins}
                    onChange={(e) =>
                      setCustomLeadMins(
                        Math.max(
                          1,
                          Math.min(1440, Number(e.target.value) || 1),
                        ),
                      )
                    }
                    className="w-14 px-2 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/14 bg-white/80 dark:bg-[#171A21]"
                    aria-label="Custom minutes before"
                  />
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Repeat className="h-3.5 w-3.5 opacity-60 shrink-0" />
                <select
                  value={recurrence}
                  onChange={(e) =>
                    setRecurrence(e.target.value as RecurrenceRule)
                  }
                  disabled={!dueInput}
                  aria-label="Repeat cadence"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/14 bg-white/80 dark:bg-[#171A21] disabled:opacity-45 cursor-pointer"
                >
                  <option value="none">One-time</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>

              <div className="flex items-center gap-1">
                <select
                  value={tone}
                  onChange={(e) => {
                    const next = e.target.value as NotificationToneId;
                    setTone(next);
                    soundscapeEngine.playNotificationTone(next);
                  }}
                  aria-label="Notification tone"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/14 bg-white/80 dark:bg-[#171A21] cursor-pointer"
                >
                  {NOTIFICATION_TONES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => soundscapeEngine.playNotificationTone(tone)}
                  title="Preview notification sound"
                  className="p-1.5 rounded-lg border border-black/12 dark:border-white/14 hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Interactive To-Do Checklist Section */}
          <div className="rounded-xl border border-black/10 dark:border-white/12 bg-white/55 dark:bg-black/20 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <CheckSquare className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                <span>To-Do Checklist</span>
              </div>
              {tasks.length > 0 && (
                <span className="text-[11px] font-medium opacity-75 tabular-nums">
                  {completedTasks} / {tasks.length} done
                </span>
              )}
            </div>

            {tasks.length > 0 && (
              <div className="h-1.5 w-full rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full transition-all duration-300 rounded-full"
                  style={{
                    width: `${Math.round((completedTasks / tasks.length) * 100)}%`,
                    backgroundColor: pal.swatch,
                  }}
                />
              </div>
            )}

            <div className="space-y-1.5">
              {tasks.map((task) => (
                <div key={task.id} className="flex items-center gap-2 group">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={(e) =>
                      setTasks((prev) =>
                        prev.map((t) =>
                          t.id === task.id
                            ? { ...t, done: e.target.checked }
                            : t,
                        ),
                      )
                    }
                    className="h-4 w-4 rounded accent-[var(--echo-accent)] cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={task.text}
                    onChange={(e) =>
                      setTasks((prev) =>
                        prev.map((t) =>
                          t.id === task.id ? { ...t, text: e.target.value } : t,
                        ),
                      )
                    }
                    placeholder="Task item…"
                    className={`flex-1 bg-transparent text-xs sm:text-sm py-1 focus:outline-none border-b border-transparent focus:border-[var(--echo-accent)] ${
                      task.done ? "line-through opacity-55" : ""
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setTasks((prev) => prev.filter((t) => t.id !== task.id))
                    }
                    aria-label="Remove task"
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-rose-500/12 hover:text-rose-500 transition-opacity cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Plus className="h-3.5 w-3.5 opacity-60 shrink-0" />
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTask();
                  }
                }}
                placeholder="Add a checklist step (press Enter)…"
                className="flex-1 bg-transparent text-xs sm:text-sm py-1 focus:outline-none placeholder:opacity-50"
              />
              {newTaskText.trim() && (
                <button
                  type="button"
                  onClick={addTask}
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
                >
                  Add
                </button>
              )}
            </div>
          </div>

          {/* MS Word-Style Rich Text Details Editor */}
          <div className="rounded-xl border border-black/12 dark:border-white/14 bg-white/75 dark:bg-[#13161D] overflow-hidden">
            {/* Formatting Ribbon Toolbar */}
            <div className="px-2.5 py-2 border-b border-black/8 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.03] flex flex-wrap items-center gap-0.5">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("undo");
                }}
                title="Undo (Ctrl+Z)"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("redo");
                }}
                title="Redo (Ctrl+Y)"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>

              <div className="h-4 w-px bg-black/12 dark:bg-white/12 mx-1" />

              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyHeadingBlock("H1");
                }}
                title="Heading 1"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Heading1 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyHeadingBlock("H2");
                }}
                title="Heading 2"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Heading2 className="h-3.5 w-3.5" />
              </button>

              <div className="h-4 w-px bg-black/12 dark:bg-white/12 mx-1" />

              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("bold");
                }}
                title="Bold (Ctrl+B)"
                className={`p-1.5 rounded cursor-pointer ${
                  activeMarks.bold
                    ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                    : "hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                <Bold className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("italic");
                }}
                title="Italic (Ctrl+I)"
                className={`p-1.5 rounded cursor-pointer ${
                  activeMarks.italic
                    ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                    : "hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                <Italic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("underline");
                }}
                title="Underline (Ctrl+U)"
                className={`p-1.5 rounded cursor-pointer ${
                  activeMarks.underline
                    ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                    : "hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                <Underline className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("strikeThrough");
                }}
                title="Strikethrough (Ctrl+Shift+X)"
                className={`p-1.5 rounded cursor-pointer ${
                  activeMarks.strike
                    ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                    : "hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                <Strikethrough className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  toggleHighlight("amber");
                }}
                title="Highlight Text (Ctrl+Shift+H)"
                className={`p-1.5 rounded cursor-pointer ${
                  activeMarks.highlight
                    ? "bg-amber-400 text-[#171208]"
                    : "hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                <Highlighter className="h-3.5 w-3.5" />
              </button>

              {/* Highlight & Text Color Swatches */}
              <div
                className="inline-flex items-center gap-1 px-1.5"
                title="Highlight & Text Color"
              >
                {(
                  [
                    { id: "emerald", bg: "#6EE7B7" },
                    { id: "rose", bg: "#FDA4AF" },
                    { id: "sky", bg: "#7DD3FC" },
                  ] as const
                ).map((hc) => (
                  <button
                    key={hc.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleHighlight(hc.id);
                    }}
                    title={`Highlight ${hc.id}`}
                    className="h-3.5 w-3.5 rounded-sm border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                    style={{ backgroundColor: hc.bg }}
                  />
                ))}
                <span className="h-3.5 w-px bg-black/15 dark:bg-white/15 mx-0.5" />
                {(
                  [
                    { id: "amber", hex: "#D97706" },
                    { id: "emerald", hex: "#059669" },
                    { id: "rose", hex: "#E11D48" },
                    { id: "sky", hex: "#0284C7" },
                  ] as const
                ).map((tc) => (
                  <button
                    key={`ink-${tc.id}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      toggleTextColor(tc.id);
                    }}
                    title={`Text color: ${tc.id}`}
                    className="h-3.5 w-3.5 rounded-full border border-black/15 cursor-pointer hover:scale-110 transition-transform flex items-center justify-center text-[8px] font-bold text-white"
                    style={{ backgroundColor: tc.hex }}
                  >
                    A
                  </button>
                ))}
              </div>

              <div className="h-4 w-px bg-black/12 dark:bg-white/12 mx-1" />

              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("insertUnorderedList");
                }}
                title="Bullets (Ctrl+Shift+8)"
                className={`p-1.5 rounded cursor-pointer ${
                  activeMarks.ul
                    ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                    : "hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("insertOrderedList");
                }}
                title="Numbering (Ctrl+Shift+7)"
                className={`p-1.5 rounded cursor-pointer ${
                  activeMarks.ol
                    ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                    : "hover:bg-black/8 dark:hover:bg-white/10"
                }`}
              >
                <ListOrdered className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("formatBlock", "BLOCKQUOTE");
                }}
                title="Quote"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Quote className="h-3.5 w-3.5" />
              </button>

              <div className="h-4 w-px bg-black/12 dark:bg-white/12 mx-1" />

              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("justifyLeft");
                }}
                title="Align Left (Ctrl+L)"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("justifyCenter");
                }}
                title="Center (Ctrl+E)"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("justifyRight");
                }}
                title="Align Right (Ctrl+R)"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <AlignRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("indent");
                }}
                title="Increase Indent (Tab)"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Indent className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("outdent");
                }}
                title="Decrease Indent (Shift+Tab)"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <Outdent className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  runExec("removeFormat");
                }}
                title="Clear Formatting (Ctrl+\)"
                className="p-1.5 rounded hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <RemoveFormatting className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Editable MS Word-style Canvas */}
            <div className="relative">
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onKeyDown={handleEditorKeyDown}
                onMouseUp={refreshActiveMarks}
                onKeyUp={refreshActiveMarks}
                aria-label="Reminder or task formatted details"
                className="echo-markdown min-h-[175px] max-h-[300px] overflow-y-auto px-4 py-3 text-sm leading-relaxed focus:outline-none [&_u]:underline [&_u]:underline-offset-4 [&_mark]:px-1 [&_mark]:rounded [&_mark]:bg-amber-300/50 dark:[&_mark]:bg-amber-400/35"
              />
            </div>

            <div className="px-3 py-1.5 border-t border-black/6 dark:border-white/8 text-[11px] opacity-65 flex flex-wrap items-center justify-between gap-2">
              <span>
                Shortcuts: Ctrl+B Bold · Ctrl+I Italic · Ctrl+U Underline ·
                Ctrl+Shift+H Highlight
              </span>
              <span>Ctrl+S Save</span>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
