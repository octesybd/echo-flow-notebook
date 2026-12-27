import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CalendarHeart,
  Check,
  PenLine,
  Sparkles,
} from 'lucide-react';
import type { Note } from '../types';

export type MoodKey = 'peaceful' | 'focused' | 'grateful' | 'energized' | 'reflective' | 'low';

interface MoodEntry {
  mood: MoodKey;
  gratitude: string;
  updatedAt: number;
}

const MOOD_STORAGE_KEY = 'echoflow_daily_mood_v1';

const MOODS: Array<{ key: MoodKey; label: string; dot: string }> = [
  { key: 'peaceful', label: 'Peaceful', dot: '#10B981' },
  { key: 'focused', label: 'Focused', dot: '#3B82F6' },
  { key: 'grateful', label: 'Grateful', dot: '#F59E0B' },
  { key: 'energized', label: 'Energized', dot: '#F97316' },
  { key: 'reflective', label: 'Reflective', dot: '#8B5CF6' },
  { key: 'low', label: 'Rest Needed', dot: '#64748B' },
];

function loadMoodLog(): Record<string, MoodEntry> {
  try {
    const raw = window.localStorage.getItem(MOOD_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, MoodEntry>;
  } catch {
    return {};
  }
}

function saveMoodLog(log: Record<string, MoodEntry>): void {
  try {
    window.localStorage.setItem(MOOD_STORAGE_KEY, JSON.stringify(log));
  } catch {
    // ignore
  }
}

interface OnThisDayWidgetProps {
  notes: Note[];
  onOpenNote: (note: Note) => void;
  onNewJournalNote: (moodLabel?: string, gratitude?: string) => void;
}

export function OnThisDayWidget({
  notes,
  onOpenNote,
  onNewJournalNote,
}: OnThisDayWidgetProps) {
  const today = useMemo(() => new Date(), []);
  const dayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const [moodLog, setMoodLog] = useState<Record<string, MoodEntry>>(() => loadMoodLog());
  const todayEntry = moodLog[dayKey];
  const [gratitudeDraft, setGratitudeDraft] = useState(todayEntry?.gratitude ?? '');
  const [savedFlash, setSavedFlash] = useState(false);

  const memories = useMemo(() => {
    const active = notes.filter((n) => !n.deletedAt);
    const sameMonthDay = active.filter((n) => {
      const d = new Date(n.createdAt);
      return (
        d.getMonth() === today.getMonth() &&
        d.getDate() === today.getDate() &&
        d.getFullYear() < today.getFullYear()
      );
    });
    if (sameMonthDay.length > 0) {
      return {
        label: 'From previous years',
        items: sameMonthDay.slice(0, 3),
      };
    }

    // Fallback: same day of previous months so newer vaults still surface memories
    const sameDayPrevMonths = active.filter((n) => {
      const d = new Date(n.createdAt);
      return (
        d.getDate() === today.getDate() &&
        (d.getFullYear() < today.getFullYear() || d.getMonth() < today.getMonth())
      );
    });
    if (sameDayPrevMonths.length > 0) {
      return {
        label: 'Earlier on this day',
        items: sameDayPrevMonths.slice(0, 3),
      };
    }

    // Otherwise resurface oldest thoughtful notes for reflection
    const oldest = [...active]
      .sort((a, b) => a.createdAt - b.createdAt)
      .filter((n) => today.getTime() - n.createdAt > 1000 * 60 * 60 * 24);
    return {
      label: oldest.length > 0 ? 'Revisit an earlier note' : 'Start your memory timeline',
      items: oldest.slice(0, 2),
    };
  }, [notes, today]);

  const updateMood = (mood: MoodKey) => {
    const nextEntry: MoodEntry = {
      mood,
      gratitude: gratitudeDraft.trim(),
      updatedAt: Date.now(),
    };
    const nextLog = { ...moodLog, [dayKey]: nextEntry };
    setMoodLog(nextLog);
    saveMoodLog(nextLog);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1400);
  };

  const handleSaveGratitude = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = gratitudeDraft.trim();
    const nextEntry: MoodEntry = {
      mood: todayEntry?.mood ?? 'grateful',
      gratitude: cleaned,
      updatedAt: Date.now(),
    };
    const nextLog = { ...moodLog, [dayKey]: nextEntry };
    setMoodLog(nextLog);
    saveMoodLog(nextLog);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1400);
  };

  const selectedMood = MOODS.find((m) => m.key === todayEntry?.mood);

  return (
    <div className="p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-8 w-8 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
            <CalendarHeart className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold truncate">On This Day</h3>
            <p className="text-[11px] opacity-60 truncate">
              {memories.label} · {today.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </p>
          </div>
        </div>
        {savedFlash && (
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-500 shrink-0">
            <Check className="h-3 w-3" />
            Saved
          </span>
        )}
      </div>

      {/* Mood Stamp */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] opacity-70">
          <span>Today&apos;s mood stamp</span>
          {selectedMood && (
            <span className="font-semibold" style={{ color: selectedMood.dot }}>
              {selectedMood.label}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MOODS.map((m) => {
            const active = todayEntry?.mood === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => updateMood(m.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'border-transparent shadow-xs font-semibold text-white'
                    : 'border-black/10 dark:border-white/10 hover:border-black/22 dark:hover:border-white/25 opacity-80 hover:opacity-100'
                }`}
                style={active ? { backgroundColor: m.dot } : undefined}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#FFFFFF' : m.dot }}
                />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1-Line Gratitude Stamp */}
      <form onSubmit={handleSaveGratitude} className="flex items-center gap-1.5">
        <input
          type="text"
          value={gratitudeDraft}
          onChange={(e) => setGratitudeDraft(e.target.value)}
          placeholder="One thing I'm grateful for today…"
          className="flex-1 h-8.5 px-3 rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.025] dark:bg-white/[0.04] text-xs outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
        />
        <button
          type="submit"
          title="Save gratitude note"
          className="h-8.5 px-3 rounded-xl bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] text-xs font-semibold cursor-pointer hover:opacity-90 shrink-0"
        >
          Stamp
        </button>
      </form>

      {/* Surfaced Past Notes */}
      {memories.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/12 dark:border-white/14 p-3.5 text-center space-y-2">
          <Sparkles className="h-4 w-4 mx-auto opacity-50 text-amber-500" />
          <p className="text-[11.5px] opacity-70">
            Write your first reflection today—future you will love seeing it here.
          </p>
          <button
            type="button"
            onClick={() => onNewJournalNote(selectedMood?.label, gratitudeDraft.trim())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-500/15 text-rose-500 hover:bg-rose-500/24 transition-colors cursor-pointer"
          >
            <PenLine className="h-3 w-3" />
            Write Today&apos;s Journal
          </button>
        </div>
      ) : (
        <div className="space-y-1.5">
          {memories.items.map((n) => (
            <motion.button
              key={n.id}
              type="button"
              whileHover={{ x: 2 }}
              onClick={() => onOpenNote(n)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] hover:border-rose-400/45 text-left transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{n.title || 'Untitled Note'}</div>
                <div className="text-[10.5px] opacity-60 tabular-nums">
                  {new Date(n.createdAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}{' '}
                  · {n.category}
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 opacity-55 shrink-0" />
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
