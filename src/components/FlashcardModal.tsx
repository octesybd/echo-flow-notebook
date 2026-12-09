import { useEffect, useState } from 'react';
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
import { RichMarkdown } from './RichMarkdown';

interface FlashcardModalProps {
  cards: FlashcardItem[];
  title: string;
  isDark: boolean;
  onClose: () => void;
}

export function FlashcardModal({
  cards: initialCards,
  title,
  isDark,
  onClose,
}: FlashcardModalProps) {
  const [deck, setDeck] = useState<FlashcardItem[]>(initialCards);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mastered, setMastered] = useState<Set<string>>(() => new Set());
  const [reviewLater, setReviewLater] = useState<Set<string>>(() => new Set());
  const [completed, setCompleted] = useState(false);

  const current = deck[idx];

  const advance = () => {
    setFlipped(false);
    if (idx + 1 >= deck.length) {
      setCompleted(true);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const handleMark = (known: boolean) => {
    if (!current) return;
    setMastered((prev) => {
      const next = new Set(prev);
      if (known) next.add(current.id);
      else next.delete(current.id);
      return next;
    });
    setReviewLater((prev) => {
      const next = new Set(prev);
      if (!known) next.add(current.id);
      else next.delete(current.id);
      return next;
    });
    advance();
  };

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
    setDeck(initialCards);
    setIdx(0);
    setFlipped(false);
    setMastered(new Set());
    setReviewLater(new Set());
    setCompleted(false);
  };

  const handleStudyMissed = () => {
    const missed = initialCards.filter((c) => reviewLater.has(c.id));
    if (missed.length === 0) {
      handleRestartAll();
      return;
    }
    setDeck(missed);
    setIdx(0);
    setFlipped(false);
    setReviewLater(new Set());
    setCompleted(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && !completed && current) {
        e.preventDefault();
        setFlipped((f) => !f);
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
  }, [onClose, completed, current, deck.length]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Flashcard Study Mode"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-black/10 dark:border-white/12 bg-[var(--echo-bg-light)] dark:bg-[#13161C] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <GraduationCap className="h-5 w-5 text-[var(--echo-accent)] shrink-0" />
            <div className="min-w-0">
              <h2
                className="text-sm font-semibold truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Flashcards · {title}
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                {deck.length === 0
                  ? 'No cards found'
                  : `${Math.min(idx + 1, deck.length)} of ${deck.length} · ${mastered.size} mastered`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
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
        <div className="p-6 sm:p-8">
          {deck.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-medium">No flashcards detected yet</p>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] max-w-md mx-auto leading-relaxed">
                Add collapsible <code>:::toggle Question ... :::</code> blocks or{' '}
                <code>Question :: Answer</code> lines inside any note to study them here.
              </p>
            </div>
          ) : completed ? (
            <div className="py-8 text-center space-y-4">
              <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500" />
              <div>
                <h3
                  className="text-xl font-semibold"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Session Complete
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] mt-1 tabular-nums">
                  {mastered.size} mastered · {reviewLater.size} marked to review again
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {reviewLater.size > 0 && (
                  <button
                    type="button"
                    onClick={handleStudyMissed}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
                  >
                    Review Missed ({reviewLater.size})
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
              <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/8 overflow-hidden mb-6">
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
                className="min-h-[240px] rounded-2xl border border-black/10 dark:border-white/12 bg-white/80 dark:bg-[#191D26] p-6 sm:p-8 flex flex-col justify-between cursor-pointer select-none shadow-sm hover:border-[var(--echo-accent)] transition-colors"
              >
                <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                  <span>{flipped ? 'Answer' : 'Prompt'}</span>
                  <span className="truncate max-w-[200px]">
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
                  Click card or press <kbd className="font-mono">Space</kbd> to flip
                </div>
              </div>

              {/* Controls */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleMark(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium border border-amber-500/35 text-amber-600 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                  >
                    Still Learning
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMark(true)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer"
                  >
                    Got It
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
