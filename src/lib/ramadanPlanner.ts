import {
  PRAYER_ORDER,
  formatPrayerDayKey,
  type PrayerLog,
  type TasbihStore,
} from './prayerTimes';

export const RAMADAN_2027_BASE_START = '2027-02-08'; // Projected 1 Ramadan 1448 AH
export const RAMADAN_TOTAL_DAYS = 30;
export const RAMADAN_TOTAL_JUZ = 30;
export const RAMADAN_TOTAL_PAGES = 604; // Standard Madani Mushaf pages

export const RAUDATUL_QURAN_URL = 'https://raudatul-quran.vercel.app/';
export const RAUDATUL_SADAQAH_URL = 'https://raudatul-quran.vercel.app/sadaqah';

export const RAMADAN_STORAGE_KEY = 'echoflow_ramadan_2027_v1';

export type FastStatus = 'none' | 'fasted' | 'missed' | 'exempted';
export type TaraweehRakats = 0 | 8 | 20;

export interface RamadanDeedDef {
  id: string;
  label: string;
  arabic: string;
  detail: string;
}

export const RAMADAN_DEEDS: RamadanDeedDef[] = [
  { id: 'morning-adhkar', label: 'Morning Adhkar', arabic: 'أذكار الصباح', detail: 'After Fajr remembrance' },
  { id: 'evening-adhkar', label: 'Evening Adhkar', arabic: 'أذكار المساء', detail: 'Before Maghrib serenity' },
  { id: 'iftar-dua', label: 'Dua Before Iftar', arabic: 'دعاء الإفطار', detail: 'Quiet supplication at sunset' },
  { id: 'istighfar', label: 'Istighfar & Repentance', arabic: 'أستغفر الله', detail: 'Seeking forgiveness gently' },
  { id: 'salawat', label: 'Salawat on the Prophet', arabic: 'صلوات', detail: 'Sending peace and blessings' },
  { id: 'share-iftar', label: 'Feed or Share Iftar', arabic: 'إفطار صائم', detail: 'Share a meal, date, or water' },
  { id: 'kindness', label: 'Quiet Act of Kindness', arabic: 'إحسان', detail: 'Soft words, help family, forgive' },
  { id: 'guard-tongue', label: 'Guard Tongue & Gaze', arabic: 'حفظ اللسان', detail: 'Digital & speech mindfulness' },
];

export interface RamadanDayLog {
  fastStatus: FastStatus;
  taraweeh: TaraweehRakats;
  tahajjud: boolean;
  duha: boolean;
  witr: boolean;
  quranPages: number;
  quranMinutes: number;
  quranSurahNote: string;
  sadaqahDone: boolean;
  sadaqahAmount: number;
  sadaqahNote: string;
  deeds: Record<string, boolean>;
  duaNote: string;
  reflection: string;
}

export interface RamadanDuaItem {
  id: string;
  text: string;
  answered: boolean;
  createdAt: number;
}

export interface RamadanStore {
  year: number;
  hijriYear: number;
  startDateOffsetDays: number; // -2 to +2 moon-sighting adjustment
  dailyQuranPageGoal: number;
  khatamCount: number;
  completedJuz: number[]; // 1..30
  currencySymbol: string;
  days: Record<string, RamadanDayLog>; // keyed by YYYY-MM-DD (same as PrayerLog)
  duas: RamadanDuaItem[];
}

export interface AshraInfo {
  index: 1 | 2 | 3;
  name: string;
  arabic: string;
  theme: string;
  duaArabic: string;
  duaTranslation: string;
  accent: string;
  rangeLabel: string;
}

export const ASHRA_LIST: AshraInfo[] = [
  {
    index: 1,
    name: 'Rahmah',
    arabic: 'رَحْمَة',
    theme: 'Days of Mercy',
    duaArabic: 'رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ',
    duaTranslation: 'My Lord, forgive and have mercy, for You are the best of those who show mercy.',
    accent: '#10B981',
    rangeLabel: 'Days 1–10',
  },
  {
    index: 2,
    name: 'Maghfirah',
    arabic: 'مَغْفِرَة',
    theme: 'Days of Forgiveness',
    duaArabic: 'أَسْتَغْفِرُ اللَّهَ رَبِّي مِنْ كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ',
    duaTranslation: 'I seek forgiveness from Allah, my Lord, from every sin and turn to Him in repentance.',
    accent: '#38BDF8',
    rangeLabel: 'Days 11–20',
  },
  {
    index: 3,
    name: 'Najah',
    arabic: 'نَجَاة',
    theme: 'Seeking Laylatul Qadr',
    duaArabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    duaTranslation: 'O Allah, You are Pardoning and love to pardon, so pardon me.',
    accent: '#E5A235',
    rangeLabel: 'Days 21–30',
  },
];

export const RAMADAN_REFLECTIONS: string[] = [
  'And when My servants ask you concerning Me — indeed I am near.',
  'Fasting is a shield; let your heart grow quieter than your tongue.',
  'Verily, with every hardship comes ease.',
  'He who fasts with faith and hope is forgiven what has passed.',
  'The best charity is that given in the quiet generosity of Ramadan.',
  'In the remembrance of Allah do hearts find rest.',
  'Make your Suhoor blessed, even with a sip of cool water.',
  'Every verse read unhurriedly leaves a lamp inside the heart.',
  'Softness in speech is a quiet form of worship.',
  'Mercy begins in the small unseen moments of the home.',
  'Turn back to Allah before fatigue turns into forgetfulness.',
  'No sincere Dua whispered before Iftar goes unheard.',
  'Forgive someone today so your own heart travels lighter.',
  'What you conceal of good deeds often shines brightest.',
  'Halfway through the blessed month — renew your intention softly.',
  'The Quran is a spring for the weary soul; return to a few verses.',
  'Guard your dawn; peace settles first in the early hours.',
  'Gratitude turns enough into abundance.',
  'Let charity break the grip of worry over tomorrow.',
  'Prepare your quiet space; the last ten nights are arriving.',
  'Seek Laylatul Qadr in sincerity, humility, and stillness.',
  'A single tear of repentance weighs heavier than mountains of words.',
  'Tonight is an odd night — keep your heart awake in gentle Dhikr.',
  'Stand lightly, pray peacefully, and ask without hesitation.',
  'The angels descend with peace until the rising of dawn.',
  'Spend even a little in secret; it shelters the soul.',
  'Laylatul Qadr is better than a thousand months.',
  'Ask for steadfastness beyond Ramadan, not only emotion within it.',
  'Thank Allah for every Fajr you reached and every verse you opened.',
  'Hold onto the serenity you found here as Shawwal begins.',
];

export const DEFAULT_DUAS: RamadanDuaItem[] = [
  {
    id: 'dua-seed-1',
    text: 'Grant me sincerity, calm focus in Salah, and a heart attached to the Quran.',
    answered: false,
    createdAt: Date.now() - 2000,
  },
  {
    id: 'dua-seed-2',
    text: 'Bless my family and loved ones with health, mercy, and guidance.',
    answered: false,
    createdAt: Date.now() - 1000,
  },
];

export function createEmptyDayLog(): RamadanDayLog {
  return {
    fastStatus: 'none',
    taraweeh: 0,
    tahajjud: false,
    duha: false,
    witr: false,
    quranPages: 0,
    quranMinutes: 0,
    quranSurahNote: '',
    sadaqahDone: false,
    sadaqahAmount: 0,
    sadaqahNote: '',
    deeds: {},
    duaNote: '',
    reflection: '',
  };
}

export const DEFAULT_RAMADAN_STORE: RamadanStore = {
  year: 2027,
  hijriYear: 1448,
  startDateOffsetDays: 0,
  dailyQuranPageGoal: 20, // ~1 Juz per day
  khatamCount: 0,
  completedJuz: [],
  currencySymbol: '৳',
  days: {},
  duas: DEFAULT_DUAS,
};

export function loadRamadanStore(): RamadanStore {
  try {
    const raw = window.localStorage.getItem(RAMADAN_STORAGE_KEY);
    if (!raw) return DEFAULT_RAMADAN_STORE;
    const parsed = JSON.parse(raw) as Partial<RamadanStore>;
    return {
      ...DEFAULT_RAMADAN_STORE,
      ...parsed,
      completedJuz: Array.isArray(parsed.completedJuz) ? parsed.completedJuz : [],
      days: parsed.days && typeof parsed.days === 'object' ? parsed.days : {},
      duas: Array.isArray(parsed.duas) ? parsed.duas : DEFAULT_DUAS,
    };
  } catch {
    return DEFAULT_RAMADAN_STORE;
  }
}

export function saveRamadanStore(store: RamadanStore): void {
  try {
    window.localStorage.setItem(RAMADAN_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function getRamadanStartDate(offsetDays = 0): Date {
  const [y, m, d] = RAMADAN_2027_BASE_START.split('-').map(Number);
  const start = new Date(y, m - 1, d, 0, 0, 0, 0);
  start.setDate(start.getDate() + Math.max(-2, Math.min(2, Math.round(offsetDays))));
  return start;
}

export function getRamadanDateForDay(dayNum: number, offsetDays = 0): Date {
  const start = getRamadanStartDate(offsetDays);
  const safeDay = Math.max(1, Math.min(RAMADAN_TOTAL_DAYS, Math.round(dayNum)));
  start.setDate(start.getDate() + (safeDay - 1));
  return start;
}

export function getRamadanDayKey(dayNum: number, offsetDays = 0): string {
  return formatPrayerDayKey(getRamadanDateForDay(dayNum, offsetDays));
}

export function getRamadanDayIndex(date: Date, offsetDays = 0): number | null {
  const start = getRamadanStartDate(offsetDays);
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  const diffDays = Math.round((target.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0 || diffDays >= RAMADAN_TOTAL_DAYS) return null;
  return diffDays + 1;
}

export function getMsUntilRamadan(now: Date, offsetDays = 0): number {
  const start = getRamadanStartDate(offsetDays);
  return Math.max(0, start.getTime() - now.getTime());
}

export function getAshraInfo(dayNum: number): AshraInfo {
  if (dayNum <= 10) return ASHRA_LIST[0];
  if (dayNum <= 20) return ASHRA_LIST[1];
  return ASHRA_LIST[2];
}

export function isLaylatulQadrOddNight(dayNum: number): boolean {
  return dayNum === 21 || dayNum === 23 || dayNum === 25 || dayNum === 27 || dayNum === 29;
}

export function formatShortRamadanDate(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export interface RamadanSummaryStats {
  fastedCount: number;
  missedCount: number;
  exemptedCount: number;
  currentFastStreak: number;
  totalPrayersDone: number;
  perfectPrayerDays: number;
  taraweehNights: number;
  tahajjudNights: number;
  totalQuranPages: number;
  totalQuranMinutes: number;
  completedJuzCount: number;
  sadaqahDays: number;
  sadaqahTotalAmount: number;
  totalTasbihInRamadan: number;
  todayTasbihCount: number;
  deedsCompleted: number;
  oddNightsObserved: number;
}

export function computeRamadanStats(
  store: RamadanStore,
  prayerLog: PrayerLog,
  tasbihStore: TasbihStore
): RamadanSummaryStats {
  let fastedCount = 0;
  let missedCount = 0;
  let exemptedCount = 0;
  let totalPrayersDone = 0;
  let perfectPrayerDays = 0;
  let taraweehNights = 0;
  let tahajjudNights = 0;
  let totalQuranPages = 0;
  let totalQuranMinutes = 0;
  let sadaqahDays = 0;
  let sadaqahTotalAmount = 0;
  let totalTasbihInRamadan = 0;
  let deedsCompleted = 0;
  let oddNightsObserved = 0;

  let currentFastStreak = 0;
  let streakRunning = 0;

  for (let dayNum = 1; dayNum <= RAMADAN_TOTAL_DAYS; dayNum += 1) {
    const key = getRamadanDayKey(dayNum, store.startDateOffsetDays);
    const log = store.days[key];
    const pEntry = prayerLog[key];

    const prayersToday = pEntry
      ? PRAYER_ORDER.reduce((acc, pk) => acc + (pEntry[pk] ? 1 : 0), 0)
      : 0;
    totalPrayersDone += prayersToday;
    if (prayersToday === 5) perfectPrayerDays += 1;

    totalTasbihInRamadan += tasbihStore.dailyCounts[key] ?? 0;

    if (log) {
      if (log.fastStatus === 'fasted') {
        fastedCount += 1;
        streakRunning += 1;
        if (streakRunning > currentFastStreak) currentFastStreak = streakRunning;
      } else {
        if (log.fastStatus === 'missed') missedCount += 1;
        if (log.fastStatus === 'exempted') exemptedCount += 1;
        streakRunning = 0;
      }
      if (log.taraweeh > 0) taraweehNights += 1;
      if (log.tahajjud) tahajjudNights += 1;
      totalQuranPages += Math.max(0, Number(log.quranPages) || 0);
      totalQuranMinutes += Math.max(0, Number(log.quranMinutes) || 0);
      if (log.sadaqahDone || (Number(log.sadaqahAmount) || 0) > 0) sadaqahDays += 1;
      sadaqahTotalAmount += Math.max(0, Number(log.sadaqahAmount) || 0);
      deedsCompleted += Object.values(log.deeds ?? {}).filter(Boolean).length;

      if (
        isLaylatulQadrOddNight(dayNum) &&
        (log.taraweeh > 0 || log.tahajjud || log.quranPages > 0 || log.sadaqahDone)
      ) {
        oddNightsObserved += 1;
      }
    } else {
      streakRunning = 0;
    }
  }

  const todayKey = formatPrayerDayKey(new Date());
  return {
    fastedCount,
    missedCount,
    exemptedCount,
    currentFastStreak,
    totalPrayersDone,
    perfectPrayerDays,
    taraweehNights,
    tahajjudNights,
    totalQuranPages,
    totalQuranMinutes,
    completedJuzCount: store.completedJuz.length,
    sadaqahDays,
    sadaqahTotalAmount,
    totalTasbihInRamadan,
    todayTasbihCount: tasbihStore.dailyCounts[todayKey] ?? 0,
    deedsCompleted,
    oddNightsObserved,
  };
}
