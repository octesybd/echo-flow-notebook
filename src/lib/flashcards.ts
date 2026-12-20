import type { Note } from "../types";

export interface OcclusionBox {
  id: string;
  label: string;
  x: number; // percentage 0-100
  y: number;
  w: number;
  h: number;
}

export interface FlashcardItem {
  id: string;
  kind?: "qa" | "cloze" | "occlusion";
  question: string;
  answer: string;
  imageUrl?: string;
  occlusions?: OcclusionBox[];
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
 * Extracts study flashcards from markdown:
 * 1) `:::toggle Question\nAnswer\n:::` blocks
 * 2) `:::occlusion https://... (or data:image/...)\nlabel @ x,y,w,h\n:::` image occlusion cards
 * 3) `{{c1::answer}}` or `{{c1::answer::hint}}` cloze deletions (anywhere!)
 * 4) `Question :: Answer` inline pairs
 * 5) For notes tagged `#flashcard` / `#srs`: `Q:/A:`, `**Term**: Def`, `## Heading`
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

  const pushCard = (
    qRaw: string,
    aRaw: string,
    extra?: Partial<Pick<FlashcardItem, "kind" | "imageUrl" | "occlusions">>,
  ) => {
    const q = qRaw.trim();
    const a = aRaw.trim();
    if (!q || (!a && extra?.kind !== "occlusion")) return;
    const key = `${extra?.kind ?? "qa"}::${q.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    cards.push({
      id: `fc-${stableHash(`${scope}::${key}`)}`,
      kind: extra?.kind ?? "qa",
      question: q,
      answer: a,
      imageUrl: extra?.imageUrl,
      occlusions: extra?.occlusions,
      sourceNoteId: options?.noteId,
      sourceTitle,
      sourceCategory,
    });
  };

  // 1) Toggle blocks
  const toggleRegex = /^:::toggle\s+(.+)\n([\s\S]*?)^:::\s*$/gm;
  let match: RegExpExecArray | null;
  while ((match = toggleRegex.exec(content)) !== null) {
    pushCard(match[1], match[2], { kind: "qa" });
  }

  // 2) Image Occlusion blocks
  const occRegex = /^:::occlusion\s+(\S+)\n([\s\S]*?)^:::\s*$/gm;
  let occMatch: RegExpExecArray | null;
  while ((occMatch = occRegex.exec(content)) !== null) {
    const imgUrl = occMatch[1].trim();
    const boxes: OcclusionBox[] = [];
    occMatch[2]
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .forEach((line, idx) => {
        const bm = line.match(
          /^(.+?)\s*@\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)$/,
        );
        if (bm) {
          boxes.push({
            id: `occ-${idx}`,
            label: bm[1].trim(),
            x: Number(bm[2]),
            y: Number(bm[3]),
            w: Number(bm[4]),
            h: Number(bm[5]),
          });
        }
      });
    if (boxes.length > 0) {
      pushCard(
        `Identify the ${boxes.length} hidden ${boxes.length === 1 ? "region" : "regions"}`,
        boxes.map((b, i) => `${i + 1}. **${b.label}**`).join("\n"),
        { kind: "occlusion", imageUrl: imgUrl, occlusions: boxes },
      );
    }
  }

  // 3) Cloze deletion syntax: {{c1::answer}} or {{c1::answer::hint}}
  const strippedCode = content.replace(/```[\s\S]*?```/g, "");
  const lines = strippedCode.split(/\r?\n/);
  for (const rawLine of lines) {
    const clozeRe = /\{\{c(\d+)::([^:}]+)(?:::([^}]+))?\}\}/gi;
    const matches = Array.from(rawLine.matchAll(clozeRe));
    if (matches.length === 0) continue;
    const groupIds = Array.from(new Set(matches.map((m) => m[1])));
    for (const gid of groupIds) {
      const prompt = rawLine
        .replace(
          new RegExp(`\\{\\{c${gid}::([^:}]+)(?:::([^}]+))?\\}\\}`, "gi"),
          (_, _ans, hint) => (hint ? `[ ${hint} ]` : "[ ______ ]"),
        )
        .replace(/\{\{c\d+::([^:}]+)(?:::[^}]+)?\}\}/gi, "$1");
      const revealed = rawLine.replace(
        /\{\{c\d+::([^:}]+)(?:::[^}]+)?\}\}/gi,
        "**$1**",
      );
      pushCard(prompt.trim(), revealed.trim(), { kind: "cloze" });
    }
  }

  // 4) Single-line `Question :: Answer` syntax
  for (const rawLine of lines) {
    const line = rawLine.trim().replace(/^[-*+]\s+/, "");
    const sepIndex = line.indexOf(" :: ");
    if (sepIndex > 0) {
      pushCard(line.slice(0, sepIndex), line.slice(sepIndex + 4), {
        kind: "qa",
      });
    }
  }

  // 5) Extra extraction for notes tagged #flashcard / #flashcards / #srs
  const isFlashcardNote =
    Boolean(
      options?.tags?.some((t) =>
        /^(flashcards?|srs|active-recall)$/i.test(t.trim()),
      ),
    ) || /(?:^|\s)#flashcards?\b/i.test(content);

  if (isFlashcardNote) {
    const qaRegex = /(?:^|\n)Q:\s*(.+)\nA:\s*([\s\S]*?)(?=\n(?:Q:|##+\s|$))/gi;
    let qaMatch: RegExpExecArray | null;
    while ((qaMatch = qaRegex.exec(strippedCode)) !== null) {
      pushCard(qaMatch[1], qaMatch[2], { kind: "qa" });
    }

    for (const rawLine of lines) {
      const line = rawLine.trim().replace(/^[-*+]\s+/, "");
      const boldColon = line.match(/^\*\*(.+?)\*\*\s*:\s*(.+)$/);
      if (boldColon?.[1] && boldColon?.[2]) {
        pushCard(boldColon[1], boldColon[2], { kind: "qa" });
      }
    }

    if (cards.length === 0) {
      const sections = strippedCode.split(/^##+\s+/m).slice(1);
      for (const sec of sections) {
        const nl = sec.indexOf("\n");
        if (nl <= 0) continue;
        const heading = sec.slice(0, nl).trim();
        const body = sec.slice(nl + 1).trim();
        if (heading && body) pushCard(heading, body, { kind: "qa" });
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
