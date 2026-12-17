import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  RotateCcw,
  Shuffle,
  X,
} from 'lucide-react';
import type { FlashcardItem } from '../lib/flashcards';
import {
  buildDueQueue,
  computeNextSrsState,
  defaultCardState,
  formatIntervalLabel,
  getSrsSummary,
  loadSrsStore,
  recordSrsReview,
  type RecallGrade,
} from '../lib/spacedRepetition';
import { RichMarkdown } from './RichMarkdown';

interface FlashcardModalProps {
  cards: FlashcardItem[];
  title: string;
  isDark: boolean;
  onClose: () => void;
}

export function FlashcardModal({
  cards: allCards,
  title,
  isDark,
  onClose,
}: FlashcardModalProps) {
  const [srsVersion, setSrsVersion] = useState(0);
  const [studyMode, setStudyMode] = useState<'due' | 'all'>(() =>
    buildDueQueue(allCards).length > 0 ? 'due' : 'all'
  );
  const [deck, setDeck] = useState<FlashcardItem[]>(() => {
    const due = buildDueQueue(allCards);
    return due.length > 0 ? due : allCards;
  });
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [againIds, setAgainIds] = useState<Set<string>>(() => new Set());
  const [completed, setCompleted] = useState(false);

  const summary = useMemo(() => {
    void srsVersion;
    return getSrsSummary(allCards);
  }, [allCards, srsVersion]);

  const current = deck[idx];

  const intervalPreviews = useMemo(() => {
    void srsVersion;
    if (!current) {
      return { again: '10m', hard: '1d', good: '1d', easy: '4d' };
    }
    const store = loadSrsStore();
    const state = store.cards[current.id] ?? defaultCardState(current.id);
    return {
      again: formatIntervalLabel(computeNextSrsState(state, 'again').intervalDays, 'again'),
      hard: formatIntervalLabel(computeNextSrsState(state, 'hard').intervalDays, 'hard'),
      good: formatIntervalLabel(computeNextSrsState(state, 'good').intervalDays, 'good'),
      easy: formatIntervalLabel(computeNextSrsState(state, 'easy').intervalDays, 'easy'),
    };
  }, [current, srsVersion]);

  const switchMode = (nextMode: 'due' | 'all') => {
    setStudyMode(nextMode);
    const nextDeck = nextMode === 'due' ? buildDueQueue(allCards) : allCards;
    setDeck(nextDeck);
    setIdx(0);
    setFlipped(false);
    setCompleted(false);
  };

  const advance = useCallback(() => {
    setFlipped(false);
    if (idx + 1 >= deck.length) {
      setCompleted(true);
    } else {
      setIdx((i) => i + 1);
    }
  }, [idx, deck.length]);

  const handleGrade = useCallback(
    (grade: RecallGrade) => {
      if (!current) return;
      recordSrsReview(current.id, grade);
      setSrsVersion((v) => v + 1);
      setSessionReviewed((c) => c + 1);
      if (grade !== 'again') {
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
    [current, advance]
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
    setCompleted(false);
  };

  const handleRestartAll = () => {
    setStudyMode('all');
    setDeck(allCards);
    setIdx(0);
    setFlipped(false);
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
    setAgainIds(new Set());
    setCompleted(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && !completed && current) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (!completed && current && flipped) {
        if (e.key === '1') {
          e.preventDefault();
          handleGrade('again');
        } else if (e.key === '2') {
          e.preventDefault();
          handleGrade('hard');
        } else if (e.key === '3') {
          e.preventDefault();
          handleGrade('good');
        } else if (e.key === '4') {
          e.preventDefault();
          handleGrade('easy');
        }
      } else if (e.key === 'ArrowRight' && !completed) {
        e.preventDefault();
        setFlipped(false);
        setIdx((i) => Math.min(deck.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' && !completed) {
        e.preventDefault();
        setFlipped(false);
        setIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, completed, current, deck.length, flipped, handleGrade]);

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
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Active Recall (SM-2) · {title}
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                {summary.dueCount} due · {summary.masteredCount} mastered · {summary.retentionRate}% retention · {summary.reviewedToday} today
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-black/6 dark:bg-white/8 text-[11px]">
              <button
                type="button"
                onClick={() => switchMode('due')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  studyMode === 'due'
                    ? 'bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs'
                    : 'text-[#6B7280] dark:text-[#8E96A4]'
                }`}
              >
                Due ({summary.dueCount})
              </button>
              <button
                type="button"
                onClick={() => switchMode('all')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  studyMode === 'all'
                    ? 'bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs'
                    : 'text-[#6B7280] dark:text-[#8E96A4]'
                }`}
              >
                All ({allCards.length})
              </button>
            </div>

            {deck.length > 1 && (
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
          {allCards.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-medium">No flashcards detected yet</p>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] max-w-md mx-auto leading-relaxed">
                Tag any note with <code>#flashcard</code>, add <code>:::toggle Question ... :::</code> blocks, or write{' '}
                <code>Question :: Answer</code> lines to queue daily SM-2 recall cards.
              </p>
            </div>
          ) : deck.length === 0 && studyMode === 'due' ? (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500" />
              <div>
                <h3
                  className="text-xl font-semibold"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  All Caught Up for Today
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] mt-1 tabular-nums">
                  {summary.reviewedToday} reviewed today · {summary.retentionRate}% retention across {allCards.length} cards
                </p>
              </div>
              <button
                type="button"
                onClick={() => switchMode('all')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Practice Full Deck ({allCards.length})
              </button>
            </div>
          ) : completed ? (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500" />
              <div>
                <h3
                  className="text-xl font-semibold"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Recall Session Complete
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] mt-1 tabular-nums">
                  {sessionCorrect}/{sessionReviewed} recalled · {summary.retentionRate}% overall SM-2 retention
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
                  Study Full Deck
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Progress bar */}
              <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4] mb-1.5 tabular-nums">
                <span>
                  Card {Math.min(idx + 1, deck.length)} of {deck.length}
                </span>
                <span>{sessionReviewed} graded this session</span>
              </div>
              <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/8 overflow-hidden mb-5">
                <div
                  className="h-full bg-[var(--echo-accent)] transition-all duration-300"
                  style={{ width: `${Math.round(((idx + 1) / deck.length) * 100)}%` }}
                />
              </div>

              {/* Flip Card */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setFlipped((f) => !f);
                }}
                className="min-h-[230px] rounded-2xl border border-black/10 dark:border-white/12 bg-white/80 dark:bg-[#191D26] p-6 sm:p-8 flex flex-col justify-between cursor-pointer select-none shadow-sm hover:border-[var(--echo-accent)] transition-colors"
              >
                <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                  <span>{flipped ? 'Answer' : 'Prompt'}</span>
                  <span className="truncate max-w-[220px]">
                    {current.sourceCategory} · {current.sourceTitle}
                  </span>
                </div>

                <div className="my-auto py-4">
                  {!flipped ? (
                    <div
                      className="text-lg sm:text-xl font-semibold text-center leading-snug"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {current.question}
                    </div>
                  ) : (
                    <div className="text-sm sm:text-base leading-relaxed">
                      <RichMarkdown content={current.answer} isDark={isDark} />
                    </div>
                  )}
                </div>

                <div className="text-center text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                  {flipped
                    ? 'Grade recall below (keys 1–4)'
                    : 'Tap card or press Space to reveal answer'}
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
                      onClick={() => handleGrade('again')}
                      className="px-2.5 py-2 rounded-xl text-xs font-medium border border-rose-500/35 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer text-center"
                    >
                      <span className="block font-semibold">Again</span>
                      <span className="block text-[10px] opacity-75 font-mono">{intervalPreviews.again}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade('hard')}
                      className="px-2.5 py-2 rounded-xl text-xs font-medium border border-amber-500/35 text-amber-600 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer text-center"
                    >
                      <span className="block font-semibold">Hard</span>
                      <span className="block text-[10px] opacity-75 font-mono">{intervalPreviews.hard}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade('good')}
                      className="px-2.5 py-2 rounded-xl text-xs font-medium border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer text-center"
                    >
                      <span className="block font-semibold">Good</span>
                      <span className="block text-[10px] opacity-75 font-mono">{intervalPreviews.good}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGrade('easy')}
                      className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer text-center"
                    >
                      <span className="block font-semibold">Easy</span>
                      <span className="block text-[10px] opacity-80 font-mono">{intervalPreviews.easy}</span>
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
