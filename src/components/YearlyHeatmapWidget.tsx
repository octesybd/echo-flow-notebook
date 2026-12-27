import { useMemo, useState } from 'react';
import { Flame, Grid3X3 } from 'lucide-react';
import type { FocusLogEntry, Note } from '../types';
import { formatHabitDayKey, type HabitStore } from '../lib/habits';
import { countPrayersDone, formatPrayerDayKey, type PrayerLog } from '../lib/prayerTimes';

type HeatmapLayer = 'all' | 'notes' | 'focus' | 'habits' | 'prayers';

interface YearlyHeatmapWidgetProps {
  notes: Note[];
  focusLog: FocusLogEntry[];
  habitStore: HabitStore;
  prayerLog: PrayerLog;
}

const LAYER_META: Record<
  HeatmapLayer,
  { label: string; palette: [string, string, string, string, string] }
> = {
  all: {
    label: 'All Activity',
    palette: ['rgba(148,163,184,0.14)', '#FDE68A66', '#F59E0B99', '#F59E0BCC', '#10B981'],
  },
  notes: {
    label: 'Notes',
    palette: ['rgba(148,163,184,0.14)', '#93C5FD55', '#60A5FA99', '#3B82F6CC', '#2563EB'],
  },
  focus: {
    label: 'Study Focus',
    palette: ['rgba(148,163,184,0.14)', '#C4B5FD55', '#A78BFA99', '#8B5CF6CC', '#7C3AED'],
  },
  habits: {
    label: 'Habits',
    palette: ['rgba(148,163,184,0.14)', '#FDBA7455', '#FB923C99', '#F97316CC', '#EA580C'],
  },
  prayers: {
    label: 'Prayers',
    palette: ['rgba(148,163,184,0.14)', '#6EE7B755', '#34D39999', '#10B981CC', '#059669'],
  },
};

export function YearlyHeatmapWidget({
  notes,
  focusLog,
  habitStore,
  prayerLog,
}: YearlyHeatmapWidgetProps) {
  const [layer, setLayer] = useState<HeatmapLayer>('all');
  const [hoverInfo, setHoverInfo] = useState<{
    dateLabel: string;
    notes: number;
    focusMins: number;
    habits: number;
    prayers: number;
  } | null>(null);

  const { weeks, activeDays, longestStreak } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const noteCounts = new Map<string, number>();
    for (const n of notes) {
      if (n.deletedAt) continue;
      const k = formatHabitDayKey(new Date(n.updatedAt || n.createdAt));
      noteCounts.set(k, (noteCounts.get(k) ?? 0) + 1);
    }

    const focusCounts = new Map<string, number>();
    for (const f of focusLog) {
      const k = formatHabitDayKey(new Date(f.completedAt));
      focusCounts.set(k, (focusCounts.get(k) ?? 0) + (f.minutes || 0));
    }

    // 26-week (half-year) clean visual mosaic aligned Sun..Sat
    const totalWeeks = 26;
    const end = new Date(today);
    const start = new Date(today);
    start.setDate(end.getDate() - (totalWeeks * 7 - 1) - end.getDay());

    const resultWeeks: Array<
      Array<{
        key: string;
        dateLabel: string;
        notes: number;
        focusMins: number;
        habits: number;
        prayers: number;
        level: 0 | 1 | 2 | 3 | 4;
        isFuture: boolean;
      }>
    > = [];

    let active = 0;
    let streak = 0;
    let best = 0;

    const cursor = new Date(start);
    for (let w = 0; w < totalWeeks; w++) {
      const col: (typeof resultWeeks)[number] = [];
      for (let d = 0; d < 7; d++) {
        const key = formatHabitDayKey(cursor);
        const pKey = formatPrayerDayKey(cursor);
        const nCount = noteCounts.get(key) ?? 0;
        const fMins = focusCounts.get(key) ?? 0;
        const hDone = (habitStore.completions[key] ?? []).length;
        const pDone = countPrayersDone(prayerLog, pKey);
        const isFuture = cursor.getTime() > today.getTime();

        let score = 0;
        if (layer === 'all') {
          score = (nCount > 0 ? 1 : 0) + (fMins >= 15 ? 1 : 0) + (hDone > 0 ? 1 : 0) + (pDone >= 3 ? 1 : 0);
        } else if (layer === 'notes') {
          score = nCount >= 4 ? 4 : nCount;
        } else if (layer === 'focus') {
          score = fMins >= 90 ? 4 : fMins >= 45 ? 3 : fMins >= 20 ? 2 : fMins > 0 ? 1 : 0;
        } else if (layer === 'habits') {
          score = hDone >= 4 ? 4 : hDone >= 3 ? 3 : hDone >= 2 ? 2 : hDone > 0 ? 1 : 0;
        } else {
          score = pDone >= 5 ? 4 : pDone >= 4 ? 3 : pDone >= 2 ? 2 : pDone > 0 ? 1 : 0;
        }

        const level = Math.min(4, Math.max(0, score)) as 0 | 1 | 2 | 3 | 4;
        if (!isFuture && level > 0) {
          active += 1;
          streak += 1;
          if (streak > best) best = streak;
        } else if (!isFuture) {
          streak = 0;
        }

        col.push({
          key,
          dateLabel: cursor.toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          notes: nCount,
          focusMins: fMins,
          habits: hDone,
          prayers: pDone,
          level,
          isFuture,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      resultWeeks.push(col);
    }

    return { weeks: resultWeeks, activeDays: active, longestStreak: best };
  }, [notes, focusLog, habitStore, prayerLog, layer]);

  const palette = LAYER_META[layer].palette;

  return (
    <div className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-8 w-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Grid3X3 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold truncate">Consistency Mosaic</h3>
            <p className="text-[11px] opacity-60 tabular-nums">
              {activeDays} active days · Best {longestStreak}d streak · Last 26 weeks
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04]">
          {(Object.keys(LAYER_META) as HeatmapLayer[]).map((k) => {
            const active = layer === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setLayer(k)}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-semibold'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                {LAYER_META[k].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto no-scrollbar pb-1">
        <div className="inline-flex gap-1 min-w-full justify-between">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((day) => (
                <button
                  key={day.key}
                  type="button"
                  disabled={day.isFuture}
                  onMouseEnter={() => setHoverInfo(day)}
                  onFocus={() => setHoverInfo(day)}
                  onMouseLeave={() => setHoverInfo(null)}
                  title={`${day.dateLabel}: ${day.notes} notes, ${day.focusMins}m focus, ${day.habits} habits, ${day.prayers}/5 prayers`}
                  aria-label={`${day.dateLabel}`}
                  className="h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-[4px] transition-transform hover:scale-125 focus-visible:scale-125 disabled:opacity-20 cursor-pointer"
                  style={{ backgroundColor: palette[day.level] }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Footer Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/8 dark:border-white/8 text-[11px]">
        <div className="min-w-0 opacity-75 tabular-nums truncate">
          {hoverInfo ? (
            <span>
              <strong className="opacity-100">{hoverInfo.dateLabel}</strong> ·{' '}
              {hoverInfo.notes} notes · {hoverInfo.focusMins}m study · {hoverInfo.habits} habits ·{' '}
              {hoverInfo.prayers}/5 prayers
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3 w-3 text-amber-500" />
              Hover any tile to inspect writing, study, habits &amp; prayers
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 opacity-70">
          <span>Less</span>
          {palette.map((c, idx) => (
            <span
              key={idx}
              className="h-2.5 w-2.5 rounded-[2px]"
              style={{ backgroundColor: c }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
