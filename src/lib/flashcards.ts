import type { Note } from '../types';

export interface FlashcardItem {
  id: string;
  question: string;
  answer: string;
  sourceTitle: string;
  sourceCategory: string;
}

/**
 * Extracts study flashcards from a note's markdown using:
 * 1) `:::toggle Question\nAnswer\n:::` blocks
 * 2) `Question :: Answer` inline pairs
 */
export function extractFlashcardsFromText(
  content: string,
  sourceTitle = 'Untitled Note',
  sourceCategory = 'General'
): FlashcardItem[] {
  const cards: FlashcardItem[] = [];
  let idx = 0;

  // 1) Toggle blocks
  const toggleRegex = /^:::toggle\s+(.+)\n([\s\S]*?)^:::\s*$/gm;
  let match: RegExpExecArray | null;
  while ((match = toggleRegex.exec(content)) !== null) {
    const q = match[1].trim();
    const a = match[2].trim();
    if (q && a) {
      cards.push({
        id: `fc-${sourceTitle}-${idx++}`,
        question: q,
        answer: a,
        sourceTitle,
        sourceCategory,
      });
    }
  }

  // 2) Single-line `Question :: Answer` syntax (outside code fences)
  const strippedCode = content.replace(/```[\s\S]*?```/g, '');
  const lines = strippedCode.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim().replace(/^[-*+]\s+/, '');
    const sepIndex = line.indexOf(' :: ');
    if (sepIndex > 0) {
      const q = line.slice(0, sepIndex).trim();
      const a = line.slice(sepIndex + 4).trim();
      if (q && a) {
        cards.push({
          id: `fc-${sourceTitle}-${idx++}`,
          question: q,
          answer: a,
          sourceTitle,
          sourceCategory,
        });
      }
    }
  }

  return cards;
}

export function extractFlashcardsFromNotes(
  notes: Note[],
  decryptedMap: Record<string, string>
): FlashcardItem[] {
  const all: FlashcardItem[] = [];
  for (const note of notes) {
    if (note.deletedAt || note.archived) continue;
    if (note.isEncrypted && decryptedMap[note.id] === undefined) continue;
    const text = note.isEncrypted ? (decryptedMap[note.id] ?? '') : note.content;
    const items = extractFlashcardsFromText(text, note.title, note.category);
    all.push(...items);
  }
  return all;
}
