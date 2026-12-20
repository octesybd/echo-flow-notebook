import type { FlashcardItem } from "./flashcards";

export type RecallGrade = "again" | "hard" | "good" | "easy";

export interface SrsCardState {
  cardId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewAt: number;
  lastReviewedAt?: number;
  lapses: number;
  totalReviews: number;
  correctReviews: number;
}

interface SrsStore {
  cards: Record<string, SrsCardState>;
  dailyCounts: Record<string, number>;
}

const SRS_STORAGE_KEY = "echoflow_srs_v1";
const DAY_MS = 24 * 60 * 60 * 1000;

function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function loadSrsStore(): SrsStore {
  try {
    const raw = window.localStorage.getItem(SRS_STORAGE_KEY);
    if (!raw) return { cards: {}, dailyCounts: {} };
    const parsed = JSON.parse(raw) as Partial<SrsStore>;
    return {
      cards:
        parsed.cards && typeof parsed.cards === "object" ? parsed.cards : {},
      dailyCounts:
        parsed.dailyCounts && typeof parsed.dailyCounts === "object"
          ? parsed.dailyCounts
          : {},
    };
  } catch {
    return { cards: {}, dailyCounts: {} };
  }
}

export function saveSrsStore(store: SrsStore): void {
  try {
    window.localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function defaultCardState(
  cardId: string,
  now = Date.now(),
): SrsCardState {
  return {
    cardId,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    nextReviewAt: now,
    lapses: 0,
    totalReviews: 0,
    correctReviews: 0,
  };
}

export function computeNextSrsState(
  prev: SrsCardState,
  grade: RecallGrade,
  now = Date.now(),
): SrsCardState {
  const quality =
    grade === "again" ? 1 : grade === "hard" ? 3 : grade === "good" ? 4 : 5;
  let ef = prev.easeFactor;
  let reps = prev.repetitions;
  let intervalDays = prev.intervalDays;
  let lapses = prev.lapses;

  ef = ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (ef < 1.3) ef = 1.3;

  let nextReviewAt = now;

  if (grade === "again") {
    reps = 0;
    intervalDays = 0;
    lapses += 1;
    nextReviewAt = now + 10 * 60_000;
  } else if (grade === "hard") {
    intervalDays = reps === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    reps += 1;
    nextReviewAt = now + intervalDays * DAY_MS;
  } else if (grade === "good") {
    if (reps === 0) intervalDays = 1;
    else if (reps === 1) intervalDays = 6;
    else
      intervalDays = Math.max(intervalDays + 1, Math.round(intervalDays * ef));
    reps += 1;
    nextReviewAt = now + intervalDays * DAY_MS;
  } else {
    if (reps === 0) intervalDays = 4;
    else if (reps === 1) intervalDays = 8;
    else
      intervalDays = Math.max(
        intervalDays + 2,
        Math.round(intervalDays * ef * 1.3),
      );
    reps += 1;
    nextReviewAt = now + intervalDays * DAY_MS;
  }

  return {
    cardId: prev.cardId,
    easeFactor: Number(ef.toFixed(2)),
    intervalDays,
    repetitions: reps,
    nextReviewAt,
    lastReviewedAt: now,
    lapses,
    totalReviews: prev.totalReviews + 1,
    correctReviews: prev.correctReviews + (grade === "again" ? 0 : 1),
  };
}

export function formatIntervalLabel(days: number, grade?: RecallGrade): string {
  if (grade === "again" || days === 0) return "10m";
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo`;
  return `${(days / 365).toFixed(1)}y`;
}

export function recordSrsReview(cardId: string, grade: RecallGrade): SrsStore {
  const store = loadSrsStore();
  const prev = store.cards[cardId] ?? defaultCardState(cardId);
  const next = computeNextSrsState(prev, grade);
  const tk = todayKey();
  const updated: SrsStore = {
    cards: { ...store.cards, [cardId]: next },
    dailyCounts: {
      ...store.dailyCounts,
      [tk]: (store.dailyCounts[tk] ?? 0) + 1,
    },
  };
  saveSrsStore(updated);
  return updated;
}

export interface SrsSummaryStats {
  dueCount: number;
  newCount: number;
  masteredCount: number;
  reviewedToday: number;
  retentionRate: number;
}

export function getSrsSummary(
  cards: FlashcardItem[],
  now = Date.now(),
): SrsSummaryStats {
  const store = loadSrsStore();
  let dueCount = 0;
  let newCount = 0;
  let masteredCount = 0;
  let totalRev = 0;
  let totalCorrect = 0;

  for (const c of cards) {
    const st = store.cards[c.id];
    if (!st) {
      newCount += 1;
      dueCount += 1;
      continue;
    }
    if (st.nextReviewAt <= now) dueCount += 1;
    if (st.intervalDays >= 6 && st.repetitions >= 2) masteredCount += 1;
    totalRev += st.totalReviews;
    totalCorrect += st.correctReviews;
  }

  const reviewedToday = store.dailyCounts[todayKey(new Date(now))] ?? 0;
  const retentionRate =
    totalRev > 0 ? Math.round((totalCorrect / totalRev) * 100) : 100;

  return { dueCount, newCount, masteredCount, reviewedToday, retentionRate };
}

export function buildDueQueue(
  cards: FlashcardItem[],
  now = Date.now(),
): FlashcardItem[] {
  const store = loadSrsStore();
  return cards
    .filter((c) => {
      const st = store.cards[c.id];
      return !st || st.nextReviewAt <= now;
    })
    .sort((a, b) => {
      const sa = store.cards[a.id];
      const sb = store.cards[b.id];
      if (!sa && !sb) return 0;
      if (!sa) return 1;
      if (!sb) return -1;
      return sa.nextReviewAt - sb.nextReviewAt;
    });
}

/** Builds a 30-day review load forecast showing how many cards fall due each day. */
export function build30DayForecast(
  cards: FlashcardItem[],
  now = Date.now(),
): Array<{ dayOffset: number; label: string; count: number }> {
  const store = loadSrsStore();
  const base = new Date(now);
  base.setHours(0, 0, 0, 0);
  const buckets = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    return {
      dayOffset: i,
      label:
        i === 0
          ? "Today"
          : d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      count: 0,
    };
  });

  for (const c of cards) {
    const st = store.cards[c.id];
    if (!st || st.nextReviewAt <= base.getTime() + DAY_MS) {
      buckets[0].count += 1;
      continue;
    }
    const diff = Math.floor((st.nextReviewAt - base.getTime()) / DAY_MS);
    if (diff >= 0 && diff < 30) {
      buckets[diff].count += 1;
    }
  }
  return buckets;
}
