import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Info,
  Lightbulb,
  StickyNote,
} from "lucide-react";
import { slugifyHeading } from "../lib/wikiLinks";

const CODE_KEYWORDS = new Set([
  "import",
  "export",
  "from",
  "default",
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "for",
  "while",
  "switch",
  "case",
  "break",
  "continue",
  "try",
  "catch",
  "finally",
  "throw",
  "async",
  "await",
  "new",
  "class",
  "extends",
  "implements",
  "interface",
  "type",
  "enum",
  "public",
  "private",
  "protected",
  "true",
  "false",
  "null",
  "undefined",
  "void",
  "def",
  "elif",
  "lambda",
  "with",
  "as",
  "in",
  "not",
  "and",
  "or",
  "None",
  "True",
  "False",
  "SELECT",
  "FROM",
  "WHERE",
  "INSERT",
  "INTO",
  "UPDATE",
  "DELETE",
  "CREATE",
  "TABLE",
  "JOIN",
  "ON",
  "ORDER",
  "BY",
  "GROUP",
  "AS",
]);

function highlightCodeLine(line: string, keyPrefix: string): ReactNode[] {
  const tokenRegex =
    /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;
  const parts: ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(line.slice(lastIdx, match.index));
    }
    const token = match[0];
    if (token.startsWith("//") || token.startsWith("#")) {
      parts.push(
        <span key={`${keyPrefix}-${k++}`} className="text-[#7D8590] italic">
          {token}
        </span>,
      );
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith("`")
    ) {
      parts.push(
        <span key={`${keyPrefix}-${k++}`} className="text-[#A5D6FF]">
          {token}
        </span>,
      );
    } else if (/^\d/.test(token)) {
      parts.push(
        <span key={`${keyPrefix}-${k++}`} className="text-[#F2CC60]">
          {token}
        </span>,
      );
    } else if (CODE_KEYWORDS.has(token)) {
      parts.push(
        <span
          key={`${keyPrefix}-${k++}`}
          className="text-[#FF7B72] font-medium"
        >
          {token}
        </span>,
      );
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(token)) {
      parts.push(
        <span key={`${keyPrefix}-${k++}`} className="text-[#FFA657]">
          {token}
        </span>,
      );
    } else {
      parts.push(token);
    }
    lastIdx = match.index + token.length;
  }

  if (lastIdx < line.length) {
    parts.push(line.slice(lastIdx));
  }
  return parts.length > 0 ? parts : [""];
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);
  const cleanCode = code.replace(/\n$/, "");
  const lines = cleanCode.split("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-3.5 rounded-xl border border-white/10 bg-[#0D1117] text-[#E6EDF3] overflow-hidden not-prose">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/8 bg-white/[0.03] text-[11px] font-mono text-[#8B949E]">
        <span className="uppercase tracking-wider">{language || "code"}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-white/10 text-[#C9D1D9] transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="!my-0 !p-3.5 !bg-transparent !border-0 overflow-x-auto text-[12.5px] leading-relaxed font-mono">
        <code className="!bg-transparent !p-0">
          {lines.map((line, i) => (
            <div key={i} className="whitespace-pre">
              {highlightCodeLine(line, `l${i}`)}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}

interface RichMarkdownProps {
  content: string;
  isDark?: boolean;
  className?: string;
  onNavigateWikiLink?: (targetTitle: string) => void;
  onToggleCheckbox?: (checkboxIndex: number, nextChecked: boolean) => void;
}

function MermaidBlock({ code, isDark }: { code: string; isDark: boolean }) {
  const uid = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaidMod = await import("mermaid");
        const mermaid = mermaidMod.default;
        mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? "dark" : "default",
          securityLevel: "strict",
        });
        const { svg: rendered } = await mermaid.render(
          `mmd-${uid}-${Date.now()}`,
          code.trim(),
        );
        if (!cancelled) {
          setSvg(rendered);
          setErr(null);
        }
      } catch (e) {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : "Diagram syntax error");
          setSvg(null);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, isDark, uid]);

  if (err) {
    return (
      <div className="my-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
        <div className="font-medium text-amber-600 dark:text-amber-300 mb-1">
          Mermaid diagram preview
        </div>
        <pre className="!my-0 !p-2 text-[11px] overflow-x-auto">{code}</pre>
      </div>
    );
  }
  if (!svg) {
    return (
      <div className="my-3 rounded-xl border border-black/10 dark:border-white/10 p-4 text-xs opacity-60">
        Rendering diagram…
      </div>
    );
  }
  return (
    <div
      className="my-4 overflow-x-auto rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.03] dark:bg-white/[0.03] p-4 flex justify-center"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

type BlockPart =
  | { kind: "markdown"; text: string }
  | { kind: "toggle"; title: string; body: string };

function splitToggleBlocks(md: string): BlockPart[] {
  const regex = /^:::toggle\s+(.+)\n([\s\S]*?)^:::\s*$/gm;
  const parts: BlockPart[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(md)) !== null) {
    if (m.index > last) {
      parts.push({ kind: "markdown", text: md.slice(last, m.index) });
    }
    parts.push({ kind: "toggle", title: m[1].trim(), body: m[2].trim() });
    last = m.index + m[0].length;
  }
  if (last < md.length) {
    parts.push({ kind: "markdown", text: md.slice(last) });
  }
  return parts.length > 0 ? parts : [{ kind: "markdown", text: md }];
}

const MARK_COLOR_CLASSES: Record<string, string> = {
  amber: "bg-amber-300/55 dark:bg-amber-400/35 text-inherit",
  emerald: "bg-emerald-300/55 dark:bg-emerald-400/30 text-inherit",
  rose: "bg-rose-300/55 dark:bg-rose-400/35 text-inherit",
  sky: "bg-sky-300/55 dark:bg-sky-400/35 text-inherit",
  violet: "bg-violet-300/55 dark:bg-violet-400/35 text-inherit",
};

const INK_COLOR_CLASSES: Record<string, string> = {
  amber: "text-amber-700 dark:text-amber-300",
  emerald: "text-emerald-700 dark:text-emerald-300",
  rose: "text-rose-700 dark:text-rose-300",
  sky: "text-sky-700 dark:text-sky-300",
  violet: "text-violet-700 dark:text-violet-300",
};

function preprocessWikiLinks(md: string): string {
  // Preserve fenced code blocks & inline code while mapping WikiLinks, <u>, <mark>, and colored <span> safely
  const segments = md.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
  return segments
    .map((segment, index) => {
      if (index % 2 === 1) return segment;
      return segment
        .replace(
          /\[\[([^[\]|]+)(?:\|([^[\]]+))?\]\]/g,
          (_, target: string, label?: string) => {
            const display = (label ?? target).trim();
            const encoded = encodeURIComponent(target.trim());
            return `[${display}](wikilink://${encoded})`;
          },
        )
        .replace(/<u>((?:(?!<\/u>)[^\n])+)<\/u>/gi, (_, inner: string) => {
          return `[${inner}](echo-u://1)`;
        })
        .replace(
          /<mark(?:\s+data-color=["']([a-z]+)["'])?>((?:(?!<\/mark>)[^\n])+)<\/mark>/gi,
          (_, color: string | undefined, inner: string) => {
            const safeColor =
              color && MARK_COLOR_CLASSES[color.toLowerCase()]
                ? color.toLowerCase()
                : "amber";
            return `[${inner}](echo-mark://${safeColor})`;
          },
        )
        .replace(
          /<span\s+data-color=["']([a-z]+)["']>(((?!<\/span>)[^\n])+)<\/span>/gi,
          (_, color: string, inner: string) => {
            const safeColor = INK_COLOR_CLASSES[color.toLowerCase()]
              ? color.toLowerCase()
              : "amber";
            return `[${inner}](echo-ink://${safeColor})`;
          },
        );
    })
    .join("");
}

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node && typeof node === "object" && "props" in node) {
    const props = (node as { props?: { children?: ReactNode } }).props;
    return extractText(props?.children);
  }
  return "";
}

function ToggleSection({
  title,
  body,
  isDark,
  onNavigateWikiLink,
}: {
  title: string;
  body: string;
  isDark: boolean;
  onNavigateWikiLink?: (targetTitle: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="my-3 rounded-xl border border-black/12 dark:border-white/14 bg-black/[0.025] dark:bg-white/[0.03] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 px-3.5 py-2.5 text-left text-sm font-medium hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
      >
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 opacity-75" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 opacity-75" />
        )}
        <span>{title}</span>
      </button>
      {open && (
        <div className="px-4 pb-3.5 pt-1 border-t border-black/8 dark:border-white/10">
          <MarkdownChunk
            text={body}
            isDark={isDark}
            onNavigateWikiLink={onNavigateWikiLink}
          />
        </div>
      )}
    </div>
  );
}

const CALLOUT_STYLES = {
  NOTE: {
    icon: StickyNote,
    label: "Note",
    classes:
      "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-100",
    iconClass: "text-amber-600 dark:text-amber-400",
  },
  INFO: {
    icon: Info,
    label: "Info",
    classes: "border-sky-500/35 bg-sky-500/10 text-sky-900 dark:text-sky-100",
    iconClass: "text-sky-600 dark:text-sky-400",
  },
  TIP: {
    icon: Lightbulb,
    label: "Tip",
    classes:
      "border-emerald-500/35 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100",
    iconClass: "text-emerald-600 dark:text-emerald-400",
  },
  WARNING: {
    icon: AlertTriangle,
    label: "Warning",
    classes:
      "border-rose-500/35 bg-rose-500/10 text-rose-900 dark:text-rose-100",
    iconClass: "text-rose-600 dark:text-rose-400",
  },
} as const;

function MarkdownChunk({
  text,
  isDark,
  onNavigateWikiLink,
  onToggleCheckbox,
  checkboxCounter,
}: {
  text: string;
  isDark: boolean;
  onNavigateWikiLink?: (targetTitle: string) => void;
  onToggleCheckbox?: (checkboxIndex: number, nextChecked: boolean) => void;
  checkboxCounter?: { current: number };
}) {
  const prepared = useMemo(() => preprocessWikiLinks(text), [text]);
  const headingSeen = new Map<string, number>();
  const nextId = (children: ReactNode) => {
    const base = slugifyHeading(extractText(children));
    const count = headingSeen.get(base) ?? 0;
    headingSeen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      urlTransform={(url) => {
        if (
          url.startsWith("wikilink://") ||
          url.startsWith("echo-u://") ||
          url.startsWith("echo-mark://") ||
          url.startsWith("echo-ink://")
        ) {
          return url;
        }
        if (/^(https?:|mailto:|data:(?:image|audio)\/|\/)/i.test(url))
          return url;
        return "";
      }}
      components={{
        h1: ({ children }) => <h1 id={nextId(children)}>{children}</h1>,
        h2: ({ children }) => <h2 id={nextId(children)}>{children}</h2>,
        h3: ({ children }) => <h3 id={nextId(children)}>{children}</h3>,
        input: ({ type, checked, ...props }) => {
          if (type === "checkbox") {
            const idx = checkboxCounter ? checkboxCounter.current++ : 0;
            if (onToggleCheckbox) {
              return (
                <input
                  type="checkbox"
                  checked={Boolean(checked)}
                  onChange={(e) => {
                    e.stopPropagation();
                    onToggleCheckbox(idx, e.target.checked);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="mr-2 h-4 w-4 rounded accent-[var(--echo-accent)] cursor-pointer align-middle"
                />
              );
            }
          }
          return <input type={type} checked={checked} readOnly {...props} />;
        },
        a: ({ href, children }) => {
          if (href?.startsWith("echo-u://")) {
            return (
              <u className="underline underline-offset-4 decoration-[1.5px]">
                {children}
              </u>
            );
          }
          if (href?.startsWith("echo-mark://")) {
            const colorKey = href.slice("echo-mark://".length);
            const cls =
              MARK_COLOR_CLASSES[colorKey] ?? MARK_COLOR_CLASSES.amber;
            return (
              <mark className={`px-1 py-0.5 rounded ${cls}`}>{children}</mark>
            );
          }
          if (href?.startsWith("echo-ink://")) {
            const colorKey = href.slice("echo-ink://".length);
            const cls = INK_COLOR_CLASSES[colorKey] ?? INK_COLOR_CLASSES.amber;
            return <span className={`font-medium ${cls}`}>{children}</span>;
          }
          if (href?.startsWith("wikilink://")) {
            const target = decodeURIComponent(href.slice("wikilink://".length));
            return (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateWikiLink?.(target);
                }}
                className="inline font-medium text-[#C8861A] dark:text-[#F0B956] underline decoration-dotted underline-offset-4 hover:decoration-solid cursor-pointer"
                title={`Open linked note: ${target}`}
              >
                {children}
              </button>
            );
          }
          return (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          );
        },
        blockquote: ({ children }) => {
          const raw = extractText(children).trim();
          const match = raw.match(
            /^\[!(NOTE|INFO|TIP|WARNING)\]\s*([^\n]*)([\s\S]*)$/i,
          );
          if (match) {
            const kind = match[1].toUpperCase() as keyof typeof CALLOUT_STYLES;
            const cfg = CALLOUT_STYLES[kind];
            const Icon = cfg.icon;
            const heading = match[2].trim() || cfg.label;
            const rest = match[3].trim();
            return (
              <div
                className={`my-3.5 rounded-xl border px-4 py-3 not-italic ${cfg.classes}`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold mb-1">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${cfg.iconClass}`} />
                  <span>{heading}</span>
                </div>
                {rest && (
                  <p className="!my-0 text-sm opacity-90 whitespace-pre-wrap">
                    {rest}
                  </p>
                )}
              </div>
            );
          }
          return <blockquote>{children}</blockquote>;
        },
        pre: ({ children }) => <>{children}</>,
        code: ({ className, children, ...props }) => {
          const langMatch = className?.match(/language-([a-zA-Z0-9_-]+)/);
          const codeStr = String(children);
          if (langMatch?.[1] === "mermaid") {
            return <MermaidBlock code={codeStr} isDark={isDark} />;
          }
          if (langMatch || codeStr.includes("\n")) {
            return (
              <CodeBlock code={codeStr} language={langMatch?.[1] ?? "text"} />
            );
          }
          return (
            <code className={className} {...props}>
              {children}
            </code>
          );
        },
      }}
    >
      {prepared}
    </ReactMarkdown>
  );
}

export function RichMarkdown({
  content,
  isDark = true,
  className = "echo-markdown",
  onNavigateWikiLink,
  onToggleCheckbox,
}: RichMarkdownProps) {
  const parts = useMemo(() => splitToggleBlocks(content), [content]);
  const checkboxCounter = { current: 0 };
  return (
    <div className={className}>
      {parts.map((part, i) =>
        part.kind === "toggle" ? (
          <ToggleSection
            key={i}
            title={part.title}
            body={part.body}
            isDark={isDark}
            onNavigateWikiLink={onNavigateWikiLink}
          />
        ) : (
          <MarkdownChunk
            key={i}
            text={part.text}
            isDark={isDark}
            onNavigateWikiLink={onNavigateWikiLink}
            onToggleCheckbox={onToggleCheckbox}
            checkboxCounter={checkboxCounter}
          />
        ),
      )}
    </div>
  );
}
