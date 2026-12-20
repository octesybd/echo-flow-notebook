import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  RotateCcw,
  Shuffle,
  X,
  Zap,
} from "lucide-react";
import type { FlashcardItem } from "../lib/flashcards";
import {
  build30DayForecast,
  buildDueQueue,
  computeNextSrsState,
  defaultCardState,
  formatIntervalLabel,
  getSrsSummary,
  loadSrsStore,
  recordSrsReview,
  type RecallGrade,
} from "../lib/spacedRepetition";
import { RichMarkdown } from "./RichMarkdown";

interface FlashcardModalProps {
  cards: FlashcardItem[];
  title: string;
  isDark: boolean;
  onClose: () => void;
}

type StudyMode = "due" | "cram" | "forecast";

export function FlashcardModal({
  cards: allCards,
  title,
  isDark,
  onClose,
}: FlashcardModalProps) {
  const [srsVersion, setSrsVersion] = useState(0);
  const [studyMode, setStudyMode] = useState<StudyMode>(() =>
    buildDueQueue(allCards).length > 0 ? "due" : "cram",
  );
  const [deck, setDeck] = useState<FlashcardItem[]>(() => {
    const due = buildDueQueue(allCards);
    return due.length > 0 ? due : allCards;
  });
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [revealedOccIds, setRevealedOccIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [againIds, setAgainIds] = useState<Set<string>>(() => new Set());
  const [completed, setCompleted] = useState(false);

  const summary = useMemo(() => {
    void srsVersion;
    return getSrsSummary(allCards);
  }, [allCards, srsVersion]);

  const forecast = useMemo(() => {
    void srsVersion;
    return build30DayForecast(allCards);
  }, [allCards, srsVersion]);

  const maxForecast = useMemo(
    () => Math.max(1, ...forecast.map((f) => f.count)),
    [forecast],
  );

  const current = deck[idx];

  const intervalPreviews = useMemo(() => {
    void srsVersion;
    if (!current || studyMode === "cram") {
      return { again: "Requeue", hard: "Next", good: "Got it", easy: "Easy" };
    }
    const store = loadSrsStore();
    const state = store.cards[current.id] ?? defaultCardState(current.id);
    return {
      again: formatIntervalLabel(
        computeNextSrsState(state, "again").intervalDays,
        "again",
      ),
      hard: formatIntervalLabel(
        computeNextSrsState(state, "hard").intervalDays,
        "hard",
      ),
      good: formatIntervalLabel(
        computeNextSrsState(state, "good").intervalDays,
        "good",
      ),
      easy: formatIntervalLabel(
        computeNextSrsState(state, "easy").intervalDays,
        "easy",
      ),
    };
  }, [current, srsVersion, studyMode]);

  const switchMode = (nextMode: StudyMode) => {
    setStudyMode(nextMode);
    if (nextMode === "forecast") return;
    const nextDeck = nextMode === "due" ? buildDueQueue(allCards) : allCards;
    setDeck(nextDeck);
    setIdx(0);
    setFlipped(false);
    setRevealedOccIds(new Set());
    setCompleted(false);
  };

  const advance = useCallback(() => {
    setFlipped(false);
    setRevealedOccIds(new Set());
    if (idx + 1 >= deck.length) {
      setCompleted(true);
    } else {
      setIdx((i) => i + 1);
    }
  }, [idx, deck.length]);

  const handleGrade = useCallback(
    (grade: RecallGrade) => {
      if (!current) return;
      // In Cram Mode, do NOT disturb SM-2 scheduling intervals!
      if (studyMode === "due") {
        recordSrsReview(current.id, grade);
        setSrsVersion((v) => v + 1);
      }
      setSessionReviewed((c) => c + 1);
      if (grade !== "again") {
        setSessionCorrect((c) => c + 1);
        setAgainIds((prev) => {
          const next = new Set(prev);
          next.delete(current.id);
          return next;
        });
      } else {
        setAgainIds((prev) => new Set(prev).add(current.id));
      }
      advance();
    },
    [current, advance, studyMode],
  );

  const handleShuffle = () => {
    const copy = [...deck];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setDeck(copy);
    setIdx(0);
    setFlipped(false);
    setRevealedOccIds(new Set());
    setCompleted(false);
  };

  const handleRestartAll = () => {
    setStudyMode("cram");
    setDeck(allCards);
    setIdx(0);
    setFlipped(false);
    setRevealedOccIds(new Set());
    setAgainIds(new Set());
    setCompleted(false);
  };

  const handleStudyMissed = () => {
    const missed = allCards.filter((c) => againIds.has(c.id));
    if (missed.length === 0) {
      handleRestartAll();
      return;
    }
    setDeck(missed);
    setIdx(0);
    setFlipped(false);
    setRevealedOccIds(new Set());
    setAgainIds(new Set());
    setCompleted(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (studyMode === "forecast") {
        return;
      } else if (e.key === " " && !completed && current) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (!completed && current && flipped) {
        if (e.key === "1") {
          e.preventDefault();
          handleGrade("again");
        } else if (e.key === "2") {
          e.preventDefault();
          handleGrade("hard");
        } else if (e.key === "3") {
          e.preventDefault();
          handleGrade("good");
        } else if (e.key === "4") {
          e.preventDefault();
          handleGrade("easy");
        }
      } else if (e.key === "ArrowRight" && !completed) {
        e.preventDefault();
        setFlipped(false);
        setRevealedOccIds(new Set());
        setIdx((i) => Math.min(deck.length - 1, i + 1));
      } else if (e.key === "ArrowLeft" && !completed) {
        e.preventDefault();
        setFlipped(false);
        setRevealedOccIds(new Set());
        setIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    onClose,
    completed,
    current,
    deck.length,
    flipped,
    handleGrade,
    studyMode,
  ]);

  const toggleOcclusionBox = (occId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRevealedOccIds((prev) => {
      const next = new Set(prev);
      if (next.has(occId)) next.delete(occId);
      else next.add(occId);
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Spaced Repetition Active Recall"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-black/10 dark:border-white/12 bg-[var(--echo-bg-light)] dark:bg-[#13161C] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <GraduationCap className="h-5 w-5 text-[var(--echo-accent)] shrink-0" />
            <div className="min-w-0">
              <h2
                className="text-sm font-semibold truncate"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Active Recall (SM-2) · {title}
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                {summary.dueCount} due · {summary.masteredCount} mastered ·{" "}
                {summary.retentionRate}% retention · {summary.reviewedToday}{" "}
                today
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-black/6 dark:bg-white/8 text-[11px]">
              <button
                type="button"
                onClick={() => switchMode("due")}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  studyMode === "due"
                    ? "bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs"
                    : "text-[#6B7280] dark:text-[#8E96A4]"
                }`}
              >
                Due ({summary.dueCount})
              </button>
              <button
                type="button"
                onClick={() => switchMode("cram")}
                title="Practice all cards without altering SM-2 intervals"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  studyMode === "cram"
                    ? "bg-white dark:bg-[#222732] text-[var(--echo-accent)] shadow-xs"
                    : "text-[#6B7280] dark:text-[#8E96A4]"
                }`}
              >
                <Zap className="h-3 w-3" />
                Cram ({allCards.length})
              </button>
              <button
                type="button"
                onClick={() => switchMode("forecast")}
                title="30-day review load forecast"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  studyMode === "forecast"
                    ? "bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs"
                    : "text-[#6B7280] dark:text-[#8E96A4]"
                }`}
              >
                <BarChart3 className="h-3 w-3" />
                30d
              </button>
            </div>

            {studyMode !== "forecast" && deck.length > 1 && (
              <button
                type="button"
                onClick={handleShuffle}
                title="Shuffle deck"
                className="p-2 rounded-lg hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer"
              >
                <Shuffle className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close study mode"
              className="p-2 rounded-lg hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-8 overflow-y-auto">
          {studyMode === "forecast" ? (
            <div className="space-y-4">
              <div>
                <h3
                  className="text-base font-semibold"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  30-Day Review Load Forecast
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                  Cards scheduled for review each day based on your current SM-2
                  intervals.
                </p>
              </div>
              <div className="h-48 rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.025] p-4 flex items-end gap-1 overflow-x-auto">
                {forecast.map((day) => {
                  const pct = Math.round((day.count / maxForecast) * 100);
                  return (
                    <div
                      key={day.dayOffset}
                      className="flex-1 min-w-[10px] h-full flex flex-col justify-end items-center group"
                      title={`${day.label}: ${day.count} ${day.count === 1 ? "card" : "cards"}`}
                    >
                      <div
                        className={`w-full rounded-t-sm transition-all ${
                          day.dayOffset === 0
                            ? "bg-[var(--echo-accent)]"
                            : day.count > 0
                              ? "bg-emerald-500/75 group-hover:bg-emerald-400"
                              : "bg-black/8 dark:bg-white/10"
                        }`}
                        style={{
                          height: `${Math.max(day.count > 0 ? 10 : 3, pct)}%`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280] dark:text-[#8E96A4]">
                <span>Today ({forecast[0]?.count ?? 0} due)</span>
                <span>Day +15</span>
                <span>Day +30</span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center pt-1">
                <div className="rounded-xl border border-black/10 dark:border-white/10 p-3">
                  <div className="text-lg font-semibold tabular-nums">
                    {summary.dueCount}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                    Due Now
                  </div>
                </div>
                <div className="rounded-xl border border-black/10 dark:border-white/10 p-3">
                  <div className="text-lg font-semibold tabular-nums">
                    {summary.masteredCount}
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                    Mastered
                  </div>
                </div>
                <div className="rounded-xl border border-black/10 dark:border-white/10 p-3">
                  <div className="text-lg font-semibold tabular-nums">
                    {summary.retentionRate}%
                  </div>
                  <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                    Retention
                  </div>
                </div>
              </div>
            </div>
          ) : allCards.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-medium">No flashcards detected yet</p>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] max-w-md mx-auto leading-relaxed">
                Write cloze deletions like{" "}
                <code>{"{{c1::mitochondria::organelle}}"}</code>, image
                occlusions with <code>:::occlusion url</code>,{" "}
                <code>:::toggle Question :::</code> blocks, or{" "}
                <code>Q :: A</code> lines.
              </p>
            </div>
          ) : deck.length === 0 && studyMode === "due" ? (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500" />
              <div>
                <h3
                  className="text-xl font-semibold"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  All Caught Up for Today
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] mt-1 tabular-nums">
                  {summary.reviewedToday} reviewed today ·{" "}
                  {summary.retentionRate}% retention across {allCards.length}{" "}
                  cards
                </p>
              </div>
              <button
                type="button"
                onClick={() => switchMode("cram")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" />
                Start Cram Session ({allCards.length})
              </button>
            </div>
          ) : completed ? (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500" />
              <div>
                <h3
                  className="text-xl font-semibold"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {studyMode === "cram"
                    ? "Cram Session Complete"
                    : "Recall Session Complete"}
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] mt-1 tabular-nums">
                  {sessionCorrect}/{sessionReviewed} recalled
                  {studyMode === "cram"
                    ? " · SM-2 schedule untouched"
                    : ` · ${summary.retentionRate}% overall SM-2 retention`}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {againIds.size > 0 && (
                  <button
                    type="button"
                    onClick={handleStudyMissed}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
                  >
                    Re-queue Missed ({againIds.size})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRestartAll}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Cram Full Deck
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Progress bar */}
              <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4] mb-1.5 tabular-nums">
                <span className="inline-flex items-center gap-2">
                  Card {Math.min(idx + 1, deck.length)} of {deck.length}
                  {studyMode === "cram" && (
                    <span className="text-[var(--echo-accent)] font-semibold">
                      · Cram (no SM-2 change)
                    </span>
                  )}
                </span>
                <span>{sessionReviewed} graded</span>
              </div>
              <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/8 overflow-hidden mb-5">
                <div
                  className="h-full bg-[var(--echo-accent)] transition-all duration-300"
                  style={{
                    width: `${Math.round(((idx + 1) / deck.length) * 100)}%`,
                  }}
                />
              </div>

              {/* Flip Card */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setFlipped((f) => !f);
                }}
                className="min-h-[240px] rounded-2xl border border-black/10 dark:border-white/12 bg-white/80 dark:bg-[#191D26] p-6 sm:p-8 flex flex-col justify-between cursor-pointer select-none shadow-sm hover:border-[var(--echo-accent)] transition-colors"
              >
                <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                  <span>
                    {current.kind === "cloze"
                      ? "Cloze Deletion"
                      : current.kind === "occlusion"
                        ? "Image Occlusion"
                        : flipped
                          ? "Answer"
                          : "Prompt"}
                  </span>
                  <span className="truncate max-w-[240px]">
                    {current.sourceCategory} · {current.sourceTitle}
                  </span>
                </div>

                <div className="my-auto py-4">
                  {current.kind === "occlusion" && current.imageUrl ? (
                    <div className="space-y-3">
                      <div className="relative mx-auto max-w-full rounded-xl overflow-hidden border border-black/10 dark:border-white/12">
                        <img
                          src={current.imageUrl}
                          alt={current.question}
                          className="w-full max-h-[280px] object-contain block"
                        />
                        {(current.occlusions ?? []).map((box, bIdx) => {
                          const isShown = flipped || revealedOccIds.has(box.id);
                          return (
                            <button
                              key={box.id}
                              type="button"
                              onClick={(e) => toggleOcclusionBox(box.id, e)}
                              className={`absolute rounded border flex items-center justify-center text-[11px] font-semibold transition-all cursor-pointer ${
                                isShown
                                  ? "border-emerald-400 bg-emerald-500/20 text-white"
                                  : "border-[#E5A235] bg-[#E5A235] text-[#171208]"
                              }`}
                              style={{
                                left: `${box.x}%`,
                                top: `${box.y}%`,
                                width: `${box.w}%`,
                                height: `${box.h}%`,
                              }}
                            >
                              {isShown ? box.label : bIdx + 1}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-center text-xs opacity-75">
                        {current.question}
                      </p>
                    </div>
                  ) : !flipped ? (
                    <div
                      className="text-lg sm:text-xl font-semibold text-center leading-snug"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {current.kind === "cloze"
                        ? current.question
                            .split(/(\[[^\]]+\])/)
                            .map((part, pIdx) =>
                              part.startsWith("[") && part.endsWith("]") ? (
                                <span
                                  key={pIdx}
                                  className="mx-1 px-2 py-0.5 rounded bg-[var(--echo-accent)]/25 text-[var(--echo-accent)] font-mono text-base"
                                >
                                  {part}
                                </span>
                              ) : (
                                <span key={pIdx}>{part}</span>
                              ),
                            )
                        : current.question}
                    </div>
                  ) : (
                    <div className="text-sm sm:text-base leading-relaxed">
                      <RichMarkdown content={current.answer} isDark={isDark} />
                    </div>
                  )}
                </div>

                <div className="text-center text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                  {flipped
                    ? "Grade recall below (keys 1–4)"
                    : current.kind === "occlusion"
                      ? "Tap a masked box to peek, or press Space to reveal all"
                      : "Tap card or press Space to reveal answer"}
                </div>
              </div>

              {/* Controls */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      setFlipped(false);
                      setRevealedOccIds(new Set());
                      setIdx((i) => Math.max(0, i - 1));
                    }}
                    aria-label="Previous card"
                    className="p-2 rounded-lg border border-black/10 dark:border-white/12 disabled:opacity-35 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === deck.length - 1}
                    onClick={() => {
                      setFlipped(false);
                      setRevealedOccIds(new Set());
                      setIdx((i) => Math.min(deck.length - 1, i + 1));
                    }}
                    aria-label="Next card"
                    className="p-2 rounded-lg border border-black/10 dark:border-white/12 disabled:opacity-35 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {!flipped ? (
                  <button
                    type="button"
                    onClick={() => setFlipped(true)}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer"
                  >
                    Show Answer
                  </button>
                ) : (
                  <div className="grid grid-cols-4 gap-1.5 sm:gap-2 flex-1 sm:flex-initial">
                    <button
                      type="button"
                      onClick={() => handleGrade("again")}
                      className="px-2.5 py-2 rounded-xl text-xs font-medium border border-rose-500/35 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer text-center"
                    >
                      <span className="block font-semibold">Again</span>
                      <span className="block text-[10px] opacity-75 font-mono">
                        {intervalPreviews.again}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade("hard")}
                      className="px-2.5 py-2 rounded-xl text-xs font-medium border border-amber-500/35 text-amber-600 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer text-center"
                    >
                      <span className="block font-semibold">Hard</span>
                      <span className="block text-[10px] opacity-75 font-mono">
                        {intervalPreviews.hard}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade("good")}
                      className="px-2.5 py-2 rounded-xl text-xs font-medium border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer text-center"
                    >
                      <span className="block font-semibold">Good</span>
                      <span className="block text-[10px] opacity-75 font-mono">
                        {intervalPreviews.good}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade("easy")}
                      className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer text-center"
                    >
                      <span className="block font-semibold">Easy</span>
                      <span className="block text-[10px] opacity-80 font-mono">
                        {intervalPreviews.easy}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
