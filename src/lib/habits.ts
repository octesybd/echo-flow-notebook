export interface HabitItem {
  id: string;
  label: string;
  colorHex: string;
  createdAt: number;
}

export interface HabitStore {
  habits: HabitItem[];
  completions: Record<string, string[]>; // YYYY-MM-DD -> array of habitIds completed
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
  },
  { id: "habit-journal", label: "Journal", colorHex: "#5EA37A", createdAt: 2 },
  { id: "habit-read", label: "Read 20m", colorHex: "#4F86E8", createdAt: 3 },
];

export function formatHabitDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function loadHabitStore(): HabitStore {
  try {
    const raw = window.localStorage.getItem(HABITS_STORAGE_KEY);
    if (!raw) {
      return { habits: [...DEFAULT_HABITS], completions: {} };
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
    return { habits, completions };
  } catch {
    return { habits: [...DEFAULT_HABITS], completions: {} };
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
  const nextStore: HabitStore = {
    ...store,
    completions: {
      ...store.completions,
      [dayKey]: nextIds,
    },
  };
  saveHabitStore(nextStore);
  return nextStore;
}

export function addCustomHabit(
  store: HabitStore,
  label: string,
  colorHex = "#9B7BF7",
): HabitStore {
  const clean = label.trim().slice(0, 40);
  if (!clean) return store;
  const nextHabit: HabitItem = {
    id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: clean,
    colorHex,
    createdAt: Date.now(),
  };
  const nextStore: HabitStore = {
    ...store,
    habits: [...store.habits, nextHabit],
  };
  saveHabitStore(nextStore);
  return nextStore;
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
  const nextStore: HabitStore = {
    habits: store.habits.filter((h) => h.id !== habitId),
    completions: nextCompletions,
  };
  saveHabitStore(nextStore);
  return nextStore;
}

/** Computes consecutive day streak for a specific habit ending today or yesterday. */
export function computeHabitStreak(
  store: HabitStore,
  habitId: string,
  refDate = new Date(),
): number {
  const cursor = new Date(refDate);
  cursor.setHours(0, 0, 0, 0);

  const todayIds = store.completions[formatHabitDayKey(cursor)] ?? [];
  if (!todayIds.includes(habitId)) {
    cursor.setDate(cursor.getDate() - 1);
    const yestIds = store.completions[formatHabitDayKey(cursor)] ?? [];
    if (!yestIds.includes(habitId)) return 0;
  }

  let streak = 0;
  while (streak < 3650) {
    const ids = store.completions[formatHabitDayKey(cursor)] ?? [];
    if (!ids.includes(habitId)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Computes longest historical consecutive streak for a habit across recorded dates. */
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

/** Computes 30-day completion rate percentage (0-100) ending on refDate. */
export function computeHabitCompletionRate(
  store: HabitStore,
  habitId: string,
  days = 30,
  refDate = new Date(),
): number {
  if (days <= 0) return 0;
  const cursor = new Date(refDate);
  cursor.setHours(0, 0, 0, 0);
  let hits = 0;
  for (let i = 0; i < days; i += 1) {
    const ids = store.completions[formatHabitDayKey(cursor)] ?? [];
    if (ids.includes(habitId)) hits += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return Math.round((hits / days) * 100);
}
