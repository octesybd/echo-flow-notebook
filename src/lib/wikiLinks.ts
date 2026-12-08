import type { Note } from '../types';

export interface HeadingItem {
  id: string;
  level: 1 | 2 | 3;
  text: string;
  lineIndex: number;
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'section';
}

export function extractHeadings(markdown: string): HeadingItem[] {
  const lines = markdown.split('\n');
  const items: HeadingItem[] = [];
  let inCode = false;
  const seen = new Map<string, number>();

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      inCode = !inCode;
      return;
    }
    if (inCode) return;
    const match = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (!match) return;
    const level = match[1].length as 1 | 2 | 3;
    const rawText = match[2].replace(/[*_`~[\]]/g, '').trim();
    const base = slugifyHeading(rawText);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    items.push({
      id: count === 0 ? base : `${base}-${count}`,
      level,
      text: rawText,
      lineIndex: idx,
    });
  });

  return items;
}

export function extractWikiLinks(markdown: string): string[] {
  const regex = /\[\[([^[\]|]+)(?:\|[^[\]]+)?\]\]/g;
  const links = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = regex.exec(markdown)) !== null) {
    const target = m[1].trim();
    if (target) links.add(target);
  }
  return Array.from(links);
}

export function findBacklinks(targetNote: Note, allNotes: Note[]): Note[] {
  const targetTitle = targetNote.title.trim().toLowerCase();
  if (!targetTitle) return [];
  return allNotes.filter((n) => {
    if (n.id === targetNote.id || n.deletedAt || n.isEncrypted) return false;
    const links = extractWikiLinks(n.content);
    return links.some((l) => l.toLowerCase() === targetTitle);
  });
}

export function stripMarkdownForSpeech(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' code block omitted. ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' math equation. ')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/:::toggle\s*(.*)/g, '$1.')
    .replace(/^:::$/gm, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[\[([^[\]|]+)(?:\|([^[\]]+))?\]\]/g, (_, a, b) => b || a)
    .replace(/^>\s*\[!(NOTE|TIP|WARNING|INFO)\]\s*/gim, '$1: ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+(\[[x\s]\]\s*)?/gim, '')
    .replace(/[*_`~|#>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseMarkdownImport(
  rawText: string,
  filename: string
): { title: string; content: string; tags: string[] } {
  const fallbackTitle = filename.replace(/\.(md|markdown|txt)$/i, '').trim() || 'Imported Note';
  let body = rawText.replace(/\r\n/g, '\n');
  let title = fallbackTitle;
  const tags = new Set<string>();

  // Extract optional YAML frontmatter (Obsidian / Notion / Hugo style)
  if (body.startsWith('---\n')) {
    const endIdx = body.indexOf('\n---\n', 4);
    if (endIdx !== -1) {
      const fm = body.slice(4, endIdx);
      body = body.slice(endIdx + 5).trimStart();
      const titleMatch = fm.match(/^title:\s*["']?(.+?)["']?\s*$/m);
      if (titleMatch?.[1]) title = titleMatch[1].trim();

      const inlineTags = fm.match(/^tags:\s*\[([^\]]*)\]/m);
      if (inlineTags?.[1]) {
        inlineTags[1]
          .split(',')
          .map((t) => t.replace(/["'#\s]/g, '').trim())
          .filter(Boolean)
          .forEach((t) => tags.add(t));
      } else {
        const listMatch = fm.match(/^tags:\s*\n((?:\s*-\s*.+\n?)+)/m);
        if (listMatch?.[1]) {
          listMatch[1]
            .split('\n')
            .map((l) => l.replace(/^\s*-\s*["'#]?/, '').replace(/["']\s*$/, '').trim())
            .filter(Boolean)
            .forEach((t) => tags.add(t));
        }
      }
    }
  }

  // If no frontmatter title, check if first line is an H1
  if (title === fallbackTitle) {
    const h1 = body.match(/^#\s+(.+)\n?/);
    if (h1?.[1]) {
      title = h1[1].trim();
      body = body.slice(h1[0].length).trimStart();
    }
  }

  // Also capture inline #tags (max 6)
  const hashRegex = /(?:^|\s)#([a-zA-Z][a-zA-Z0-9_-]{1,24})\b/g;
  let hm: RegExpExecArray | null;
  while ((hm = hashRegex.exec(body)) !== null && tags.size < 6) {
    tags.add(hm[1].toLowerCase());
  }

  return {
    title,
    content: body,
    tags: Array.from(tags).slice(0, 8),
  };
}
