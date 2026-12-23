export type HabitFrequency = "daily" | "weekly_target" | "weekdays";

export interface HabitItem {
  id: string;
  label: string;
  colorHex: string;
  createdAt: number;
  frequency?: HabitFrequency;
  weeklyTarget?: number; // e.g., 4x per week
  weekdays?: number[]; // 0=Sun .. 6=Sat
  reminderTime?: string; // optional HH:MM daily reminder respecting quiet hours
}

export interface HabitStore {
  habits: HabitItem[];
  completions: Record<string, string[]>; // YYYY-MM-DD -> array of habitIds completed
  frozenDays?: Record<string, string[]>; // YYYY-MM-DD -> array of habitIds frozen / rest day
  notes?: Record<string, Record<string, string>>; // YYYY-MM-DD -> { habitId: micro-log / skip reason }
  freezeTokens?: number; // Rest day tokens earned / available
}

const HABITS_STORAGE_KEY = "echoflow_habits_v1";

export const HABIT_COLORS = [
  "#E5A235",
  "#5EA37A",
  "#4F86E8",
  "#E06C75",
  "#9B7BF7",
  "#2BB0A6",
];

export const DEFAULT_HABITS: HabitItem[] = [
  {
    id: "habit-deep-work",
    label: "Deep Work",
    colorHex: "#E5A235",
    createdAt: 1,
    frequency: "daily",
  },
  {
    id: "habit-journal",
    label: "Journal",
    colorHex: "#5EA37A",
    createdAt: 2,
    frequency: "daily",
  },
  {
    id: "habit-read",
    label: "Read 20m",
    colorHex: "#4F86E8",
    createdAt: 3,
    frequency: "daily",
  },
];

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function formatHabitDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isHabitScheduledOnDate(habit: HabitItem, date: Date): boolean {
  const freq = habit.frequency ?? "daily";
  if (
    freq === "weekdays" &&
    Array.isArray(habit.weekdays) &&
    habit.weekdays.length > 0
  ) {
    return habit.weekdays.includes(date.getDay());
  }
  return true;
}

export function describeHabitSchedule(habit: HabitItem): string {
  const freq = habit.frequency ?? "daily";
  if (freq === "weekly_target") {
    return `${habit.weeklyTarget ?? 4}× / week`;
  }
  if (
    freq === "weekdays" &&
    Array.isArray(habit.weekdays) &&
    habit.weekdays.length > 0
  ) {
    return habit.weekdays
      .slice()
      .sort((a, b) => a - b)
      .map((d) => WEEKDAY_SHORT[d] ?? "")
      .join(" · ");
  }
  return "Daily";
}

export function loadHabitStore(): HabitStore {
  try {
    const raw = window.localStorage.getItem(HABITS_STORAGE_KEY);
    if (!raw) {
      return {
        habits: [...DEFAULT_HABITS],
        completions: {},
        frozenDays: {},
        notes: {},
        freezeTokens: 3,
      };
    }
    const parsed = JSON.parse(raw) as Partial<HabitStore>;
    const habits = Array.isArray(parsed.habits)
      ? parsed.habits.filter(
          (h) => h && typeof h.id === "string" && typeof h.label === "string",
        )
      : [...DEFAULT_HABITS];
    const completions =
      parsed.completions && typeof parsed.completions === "object"
        ? parsed.completions
        : {};
    const frozenDays =
      parsed.frozenDays && typeof parsed.frozenDays === "object"
        ? parsed.frozenDays
        : {};
    const notes =
      parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {};
    const freezeTokens =
      typeof parsed.freezeTokens === "number" &&
      Number.isFinite(parsed.freezeTokens)
        ? Math.max(0, parsed.freezeTokens)
        : 3;
    return { habits, completions, frozenDays, notes, freezeTokens };
  } catch {
    return {
      habits: [...DEFAULT_HABITS],
      completions: {},
      frozenDays: {},
      notes: {},
      freezeTokens: 3,
    };
  }
}

export function saveHabitStore(store: HabitStore): void {
  try {
    window.localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleHabitCompletion(
  store: HabitStore,
  dayKey: string,
  habitId: string,
): HabitStore {
  const prevIds = store.completions[dayKey] ?? [];
  const exists = prevIds.includes(habitId);
  const nextIds = exists
    ? prevIds.filter((id) => id !== habitId)
    : [...prevIds, habitId];
  // Clear frozen marker if user completes it
  const prevFrozen = store.frozenDays?.[dayKey] ?? [];
  const nextFrozen =
    !exists && prevFrozen.includes(habitId)
      ? {
          ...(store.frozenDays ?? {}),
          [dayKey]: prevFrozen.filter((id) => id !== habitId),
        }
      : (store.frozenDays ?? {});
  const nextStore: HabitStore = {
    ...store,
    completions: {
      ...store.completions,
      [dayKey]: nextIds,
    },
    frozenDays: nextFrozen,
  };
  saveHabitStore(nextStore);
  return nextStore;
}

export function toggleHabitFreezeDay(
  store: HabitStore,
  dayKey: string,
  habitId: string,
): { store: HabitStore; ok: boolean; message?: string } {
  const prevFrozenMap = store.frozenDays ?? {};
  const dayFrozen = prevFrozenMap[dayKey] ?? [];
  const alreadyFrozen = dayFrozen.includes(habitId);
  let tokens = store.freezeTokens ?? 3;

  if (alreadyFrozen) {
    const nextStore: HabitStore = {
      ...store,
      frozenDays: {
        ...prevFrozenMap,
        [dayKey]: dayFrozen.filter((id) => id !== habitId),
      },
      freezeTokens: tokens + 1,
    };
    saveHabitStore(nextStore);
    return {
      store: nextStore,
      ok: true,
      message: "Rest day removed (+1 freeze token returned).",
    };
  }

  if (tokens <= 0) {
    return { store, ok: false, message: "No streak freeze tokens remaining." };
  }

  tokens -= 1;
  const nextStore: HabitStore = {
    ...store,
    frozenDays: {
      ...prevFrozenMap,
      [dayKey]: [...dayFrozen, habitId],
    },
    freezeTokens: tokens,
  };
  saveHabitStore(nextStore);
  return {
    store: nextStore,
    ok: true,
    message: `Rest day applied (${tokens} tokens left).`,
  };
}

export function setHabitNote(
  store: HabitStore,
  dayKey: string,
  habitId: string,
  noteText: string,
): HabitStore {
  const prevNotes = store.notes ?? {};
  const dayMap = { ...(prevNotes[dayKey] ?? {}) };
  const cleaned = noteText.trim().slice(0, 220);
  if (cleaned) dayMap[habitId] = cleaned;
  else delete dayMap[habitId];

  const nextStore: HabitStore = {
    ...store,
    notes: {
      ...prevNotes,
      [dayKey]: dayMap,
    },
  };
  saveHabitStore(nextStore);
  return nextStore;
}

export function addCustomHabit(
  store: HabitStore,
  label: string,
  colorHex = "#9B7BF7",
  schedule?: {
    frequency: HabitFrequency;
    weeklyTarget?: number;
    weekdays?: number[];
  },
): HabitStore {
  const clean = label.trim().slice(0, 40);
  if (!clean) return store;
  const nextHabit: HabitItem = {
    id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: clean,
    colorHex,
    createdAt: Date.now(),
    frequency: schedule?.frequency ?? "daily",
    weeklyTarget: schedule?.weeklyTarget,
    weekdays: schedule?.weekdays,
  };
  const nextStore: HabitStore = {
    ...store,
    habits: [...store.habits, nextHabit],
  };
  saveHabitStore(nextStore);
  return nextStore;
}

export function setHabitReminderTime(
  store: HabitStore,
  habitId: string,
  reminderTime: string,
): HabitStore {
  const clean = /^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime.trim())
    ? reminderTime.trim()
    : "";
  const nextStore: HabitStore = {
    ...store,
    habits: store.habits.map((h) =>
      h.id === habitId ? { ...h, reminderTime: clean || undefined } : h,
    ),
  };
  saveHabitStore(nextStore);
  return nextStore;
}

/** Returns true when current local time falls inside [startHHMM, endHHMM). Handles overnight spans like 22:00–07:00. */
export function isWithinQuietHours(
  enabled: boolean | undefined,
  startHHMM = "22:00",
  endHHMM = "07:00",
  now = new Date(),
): boolean {
  if (!enabled) return false;
  const toMins = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
    if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
    return h * 60 + m;
  };
  const start = toMins(startHHMM);
  const end = toMins(endHHMM);
  if (start < 0 || end < 0 || start === end) return false;
  const cur = now.getHours() * 60 + now.getMinutes();
  if (start < end) return cur >= start && cur < end;
  return cur >= start || cur < end;
}

export function deleteCustomHabit(
  store: HabitStore,
  habitId: string,
): HabitStore {
  const nextCompletions: Record<string, string[]> = {};
  for (const [day, ids] of Object.entries(store.completions)) {
    const filtered = ids.filter((id) => id !== habitId);
    if (filtered.length > 0) nextCompletions[day] = filtered;
  }
  const nextFrozen: Record<string, string[]> = {};
  for (const [day, ids] of Object.entries(store.frozenDays ?? {})) {
    const filtered = ids.filter((id) => id !== habitId);
    if (filtered.length > 0) nextFrozen[day] = filtered;
  }
  const nextStore: HabitStore = {
    ...store,
    habits: store.habits.filter((h) => h.id !== habitId),
    completions: nextCompletions,
    frozenDays: nextFrozen,
  };
  saveHabitStore(nextStore);
  return nextStore;
}

/**
 * Computes flexible habit streak respecting:
 * - daily (with frozen rest days preserving streak)
 * - weekdays (only counts scheduled weekdays; unscheduled days are neutral)
 * - weekly_target (counts consecutive weeks meeting X times/week!)
 */
export function computeHabitStreak(
  store: HabitStore,
  habitId: string,
  refDate = new Date(),
): number {
  const habit = store.habits.find((h) => h.id === habitId);
  const freq = habit?.frequency ?? "daily";

  if (freq === "weekly_target" && habit) {
    const target = Math.max(1, Math.min(7, habit.weeklyTarget ?? 4));
    let streakWeeks = 0;
    const cursor = new Date(refDate);
    cursor.setHours(0, 0, 0, 0);
    // Align to start of current week (Sunday)
    cursor.setDate(cursor.getDate() - cursor.getDay());
    for (let w = 0; w < 104; w += 1) {
      let count = 0;
      for (let d = 0; d < 7; d += 1) {
        const dt = new Date(cursor);
        dt.setDate(cursor.getDate() + d);
        const dk = formatHabitDayKey(dt);
        if (
          (store.completions[dk] ?? []).includes(habitId) ||
          (store.frozenDays?.[dk] ?? []).includes(habitId)
        ) {
          count += 1;
        }
      }
      if (count >= target) {
        streakWeeks += 1;
      } else if (w === 0) {
        // Current week still in progress; allow checking previous week
      } else {
        break;
      }
      cursor.setDate(cursor.getDate() - 7);
    }
    return streakWeeks;
  }

  const cursor = new Date(refDate);
  cursor.setHours(0, 0, 0, 0);

  const isHit = (dk: string) => (store.completions[dk] ?? []).includes(habitId);
  const isFrozen = (dk: string) =>
    (store.frozenDays?.[dk] ?? []).includes(habitId);

  const todayKey = formatHabitDayKey(cursor);
  if (!isHit(todayKey) && !isFrozen(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  for (let i = 0; i < 3650; i += 1) {
    const dk = formatHabitDayKey(cursor);
    const scheduled = habit ? isHabitScheduledOnDate(habit, cursor) : true;
    if (isHit(dk)) {
      streak += 1;
    } else if (isFrozen(dk)) {
      // Rest day freezes streak without breaking it
    } else if (!scheduled) {
      // Unscheduled weekday is neutral
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function computeBestHabitStreak(
  store: HabitStore,
  habitId: string,
): number {
  const doneDays = Object.entries(store.completions)
    .filter(([, ids]) => Array.isArray(ids) && ids.includes(habitId))
    .map(([dk]) => dk)
    .sort();
  if (doneDays.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < doneDays.length; i += 1) {
    const [py, pm, pd] = doneDays[i - 1].split("-").map(Number);
    const [cy, cm, cd] = doneDays[i].split("-").map(Number);
    const prev = new Date(py, (pm || 1) - 1, pd || 1);
    const cur = new Date(cy, (cm || 1) - 1, cd || 1);
    const diffDays = Math.round(
      (cur.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000),
    );
    if (diffDays === 1) {
      run += 1;
      if (run > best) best = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }
  return best;
}

export function computeHabitCompletionRate(
  store: HabitStore,
  habitId: string,
  days = 30,
  refDate = new Date(),
): number {
  if (days <= 0) return 0;
  const habit = store.habits.find((h) => h.id === habitId);
  const cursor = new Date(refDate);
  cursor.setHours(0, 0, 0, 0);
  let hits = 0;
  let possible = 0;
  for (let i = 0; i < days; i += 1) {
    const dk = formatHabitDayKey(cursor);
    const scheduled = habit ? isHabitScheduledOnDate(habit, cursor) : true;
    const isFrozen = (store.frozenDays?.[dk] ?? []).includes(habitId);
    if (scheduled && !isFrozen) {
      possible += 1;
      if ((store.completions[dk] ?? []).includes(habitId)) hits += 1;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  if (possible === 0) return 0;
  if (habit?.frequency === "weekly_target") {
    const expected = Math.max(1, ((habit.weeklyTarget ?? 4) / 7) * days);
    return Math.min(100, Math.round((hits / expected) * 100));
  }
  return Math.round((hits / possible) * 100);
}

/** Builds a 53-week (371-day) GitHub-style annual mosaic grid ending today. */
export function buildAnnualHabitMosaic(
  store: HabitStore,
  habitFilterId?: string | null,
  refDate = new Date(),
): Array<
  Array<{
    date: Date;
    key: string;
    count: number;
    total: number;
    frozen: boolean;
    hasNote: boolean;
  }>
> {
  const end = new Date(refDate);
  end.setHours(0, 0, 0, 0);
  // Start on a Sunday 52 weeks back
  const start = new Date(end);
  start.setDate(end.getDate() - 364 - end.getDay());

  const targetHabits = habitFilterId
    ? store.habits.filter((h) => h.id === habitFilterId)
    : store.habits;
  const total = Math.max(1, targetHabits.length);

  const weeks: Array<
    Array<{
      date: Date;
      key: string;
      count: number;
      total: number;
      frozen: boolean;
      hasNote: boolean;
    }>
  > = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const col: Array<{
      date: Date;
      key: string;
      count: number;
      total: number;
      frozen: boolean;
      hasNote: boolean;
    }> = [];
    for (let d = 0; d < 7; d += 1) {
      const cellDate = new Date(cursor);
      const dk = formatHabitDayKey(cellDate);
      const doneIds = store.completions[dk] ?? [];
      const frozenIds = store.frozenDays?.[dk] ?? [];
      const noteMap = store.notes?.[dk] ?? {};
      const count = targetHabits.filter((h) => doneIds.includes(h.id)).length;
      const frozen = targetHabits.some((h) => frozenIds.includes(h.id));
      const hasNote = targetHabits.some((h) => Boolean(noteMap[h.id]));
      col.push({ date: cellDate, key: dk, count, total, frozen, hasNote });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(col);
  }
  return weeks;
}
