import type { Note } from "../types";

export interface FlashcardItem {
  id: string;
  question: string;
  answer: string;
  sourceNoteId?: string;
  sourceTitle: string;
  sourceCategory: string;
}

function stableHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/**
 * Extracts study flashcards from a note's markdown using:
 * 1) `:::toggle Question\nAnswer\n:::` blocks
 * 2) `Question :: Answer` inline pairs
 * 3) When tagged `#flashcard` / `flashcards` (or `#srs`):
 *    - `Q: ...` followed by `A: ...`
 *    - `## Heading` sections with body as answer
 *    - `**Term**: Definition` pairs
 */
export function extractFlashcardsFromText(
  content: string,
  sourceTitle = "Untitled Note",
  sourceCategory = "General",
  options?: { noteId?: string; tags?: string[] },
): FlashcardItem[] {
  const cards: FlashcardItem[] = [];
  const seen = new Set<string>();
  const scope = options?.noteId ?? sourceTitle;

  const pushCard = (qRaw: string, aRaw: string) => {
    const q = qRaw.trim();
    const a = aRaw.trim();
    if (!q || !a) return;
    const key = q.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    cards.push({
      id: `fc-${stableHash(`${scope}::${q}`)}`,
      question: q,
      answer: a,
      sourceNoteId: options?.noteId,
      sourceTitle,
      sourceCategory,
    });
  };

  // 1) Toggle blocks
  const toggleRegex = /^:::toggle\s+(.+)\n([\s\S]*?)^:::\s*$/gm;
  let match: RegExpExecArray | null;
  while ((match = toggleRegex.exec(content)) !== null) {
    pushCard(match[1], match[2]);
  }

  // 2) Single-line `Question :: Answer` syntax (outside code fences)
  const strippedCode = content.replace(/```[\s\S]*?```/g, "");
  const lines = strippedCode.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim().replace(/^[-*+]\s+/, "");
    const sepIndex = line.indexOf(" :: ");
    if (sepIndex > 0) {
      pushCard(line.slice(0, sepIndex), line.slice(sepIndex + 4));
    }
  }

  // 3) Extra extraction for notes tagged #flashcard / #flashcards / #srs
  const isFlashcardNote =
    Boolean(
      options?.tags?.some((t) =>
        /^(flashcards?|srs|active-recall)$/i.test(t.trim()),
      ),
    ) || /(?:^|\s)#flashcards?\b/i.test(content);

  if (isFlashcardNote) {
    // 3a) Q: / A: blocks
    const qaRegex = /(?:^|\n)Q:\s*(.+)\nA:\s*([\s\S]*?)(?=\n(?:Q:|##+\s|$))/gi;
    let qaMatch: RegExpExecArray | null;
    while ((qaMatch = qaRegex.exec(strippedCode)) !== null) {
      pushCard(qaMatch[1], qaMatch[2]);
    }

    // 3b) **Term**: Definition lines
    for (const rawLine of lines) {
      const line = rawLine.trim().replace(/^[-*+]\s+/, "");
      const boldColon = line.match(/^\*\*(.+?)\*\*\s*:\s*(.+)$/);
      if (boldColon?.[1] && boldColon?.[2]) {
        pushCard(boldColon[1], boldColon[2]);
      }
    }

    // 3c) ## Prompt sections (H2/H3 heading -> body) if no explicit pairs found yet
    if (cards.length === 0) {
      const sections = strippedCode.split(/^##+\s+/m).slice(1);
      for (const sec of sections) {
        const nl = sec.indexOf("\n");
        if (nl <= 0) continue;
        const heading = sec.slice(0, nl).trim();
        const body = sec.slice(nl + 1).trim();
        if (heading && body) {
          pushCard(heading, body);
        }
      }
    }
  }

  return cards;
}

export function extractFlashcardsFromNotes(
  notes: Note[],
  decryptedMap: Record<string, string>,
): FlashcardItem[] {
  const all: FlashcardItem[] = [];
  for (const note of notes) {
    if (note.deletedAt || note.archived) continue;
    if (note.isEncrypted && decryptedMap[note.id] === undefined) continue;
    const text = note.isEncrypted
      ? (decryptedMap[note.id] ?? "")
      : note.content;
    const items = extractFlashcardsFromText(text, note.title, note.category, {
      noteId: note.id,
      tags: note.tags,
    });
    all.push(...items);
  }
  return all;
}
