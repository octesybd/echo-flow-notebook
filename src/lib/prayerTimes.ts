import type { NotificationToneId } from '../types';

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerCalcMethod = 'karachi' | 'mwl' | 'isna' | 'umm-al-qura' | 'egypt';
export type AsrSchool = 'hanafi' | 'shafi';

export interface PrayerCityPreset {
  id: string;
  label: string;
  country: string;
  lat: number;
  lng: number;
  defaultMethod: PrayerCalcMethod;
  defaultSchool: AsrSchool;
}

export const PRAYER_CITY_PRESETS: PrayerCityPreset[] = [
  { id: 'dhaka', label: 'Dhaka', country: 'BD', lat: 23.8103, lng: 90.4125, defaultMethod: 'karachi', defaultSchool: 'hanafi' },
  { id: 'chattogram', label: 'Chattogram', country: 'BD', lat: 22.3569, lng: 91.7832, defaultMethod: 'karachi', defaultSchool: 'hanafi' },
  { id: 'sylhet', label: 'Sylhet', country: 'BD', lat: 24.8949, lng: 91.8687, defaultMethod: 'karachi', defaultSchool: 'hanafi' },
  { id: 'rajshahi', label: 'Rajshahi', country: 'BD', lat: 24.3745, lng: 88.6042, defaultMethod: 'karachi', defaultSchool: 'hanafi' },
  { id: 'khulna', label: 'Khulna', country: 'BD', lat: 22.8456, lng: 89.5403, defaultMethod: 'karachi', defaultSchool: 'hanafi' },
  { id: 'barishal', label: 'Barishal', country: 'BD', lat: 22.701, lng: 90.3535, defaultMethod: 'karachi', defaultSchool: 'hanafi' },
  { id: 'rangpur', label: 'Rangpur', country: 'BD', lat: 25.7439, lng: 89.2752, defaultMethod: 'karachi', defaultSchool: 'hanafi' },
  { id: 'mymensingh', label: 'Mymensingh', country: 'BD', lat: 24.7471, lng: 90.4203, defaultMethod: 'karachi', defaultSchool: 'hanafi' },
  { id: 'makkah', label: 'Makkah', country: 'SA', lat: 21.4225, lng: 39.8262, defaultMethod: 'umm-al-qura', defaultSchool: 'shafi' },
  { id: 'madinah', label: 'Madinah', country: 'SA', lat: 24.5247, lng: 39.5692, defaultMethod: 'umm-al-qura', defaultSchool: 'shafi' },
  { id: 'dubai', label: 'Dubai', country: 'AE', lat: 25.2048, lng: 55.2708, defaultMethod: 'umm-al-qura', defaultSchool: 'shafi' },
  { id: 'kuala-lumpur', label: 'Kuala Lumpur', country: 'MY', lat: 3.139, lng: 101.6869, defaultMethod: 'mwl', defaultSchool: 'shafi' },
  { id: 'singapore', label: 'Singapore', country: 'SG', lat: 1.3521, lng: 103.8198, defaultMethod: 'mwl', defaultSchool: 'shafi' },
  { id: 'london', label: 'London', country: 'UK', lat: 51.5072, lng: -0.1276, defaultMethod: 'mwl', defaultSchool: 'shafi' },
  { id: 'new-york', label: 'New York', country: 'US', lat: 40.7128, lng: -74.006, defaultMethod: 'isna', defaultSchool: 'shafi' },
  { id: 'toronto', label: 'Toronto', country: 'CA', lat: 43.6532, lng: -79.3832, defaultMethod: 'isna', defaultSchool: 'shafi' },
];

export const PRAYER_META: Record<
  PrayerKey,
  { name: string; arabic: string; bn: string; gradient: string; accent: string }
> = {
  fajr: {
    name: 'Fajr',
    arabic: 'الفجر',
    bn: 'ফজর',
    gradient: 'from-indigo-500/20 via-sky-500/12 to-amber-400/10',
    accent: '#818CF8',
  },
  dhuhr: {
    name: 'Dhuhr',
    arabic: 'الظهر',
    bn: 'যোহর',
    gradient: 'from-amber-400/22 via-yellow-500/10 to-orange-400/8',
    accent: '#F59E0B',
  },
  asr: {
    name: 'Asr',
    arabic: 'العصر',
    bn: 'আসর',
    gradient: 'from-orange-400/22 via-amber-500/12 to-rose-400/8',
    accent: '#FB923C',
  },
  maghrib: {
    name: 'Maghrib',
    arabic: 'المغرب',
    bn: 'মাগরিব',
    gradient: 'from-rose-500/22 via-orange-500/14 to-purple-500/12',
    accent: '#F43F5E',
  },
  isha: {
    name: 'Isha',
    arabic: 'العشاء',
    bn: 'এশা',
    gradient: 'from-emerald-500/18 via-teal-500/12 to-indigo-500/14',
    accent: '#34D399',
  },
};

export const PRAYER_ORDER: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const CALC_METHOD_LABELS: Record<PrayerCalcMethod, string> = {
  karachi: 'Karachi (Bangladesh / South Asia)',
  mwl: 'Muslim World League (MWL)',
  isna: 'ISNA (North America)',
  'umm-al-qura': 'Umm al-Qura (Makkah)',
  egypt: 'Egyptian General Authority',
};

export interface PrayerConfig {
  cityId: string;
  cityLabel: string;
  lat: number;
  lng: number;
  method: PrayerCalcMethod;
  school: AsrSchool;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  alertTone: NotificationToneId;
  leadMinutes: number; // 0, 5, 10, 15
  enabledPrayers: Record<PrayerKey, boolean>;
  offsets: Record<PrayerKey, number>; // manual minute adjustment
}

export const DEFAULT_PRAYER_CONFIG: PrayerConfig = {
  cityId: 'dhaka',
  cityLabel: 'Dhaka',
  lat: 23.8103,
  lng: 90.4125,
  method: 'karachi',
  school: 'hanafi',
  notificationsEnabled: true,
  soundEnabled: true,
  alertTone: 'fajr-breeze',
  leadMinutes: 5,
  enabledPrayers: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  offsets: {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  },
};

export type PrayerLog = Record<string, Partial<Record<PrayerKey, boolean>>>;

export interface DailyPrayerTimes {
  dateKey: string;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

const PRAYER_CONFIG_STORAGE = 'echoflow_prayer_config_v1';
const PRAYER_LOG_STORAGE = 'echoflow_prayer_log_v1';
const TASBIH_STORAGE = 'echoflow_tasbih_v1';

export function formatPrayerDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadPrayerConfig(): PrayerConfig {
  try {
    const raw = window.localStorage.getItem(PRAYER_CONFIG_STORAGE);
    if (!raw) return DEFAULT_PRAYER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PrayerConfig>;
    return {
      ...DEFAULT_PRAYER_CONFIG,
      ...parsed,
      enabledPrayers: {
        ...DEFAULT_PRAYER_CONFIG.enabledPrayers,
        ...(parsed.enabledPrayers ?? {}),
      },
      offsets: {
        ...DEFAULT_PRAYER_CONFIG.offsets,
        ...(parsed.offsets ?? {}),
      },
    };
  } catch {
    return DEFAULT_PRAYER_CONFIG;
  }
}

export function savePrayerConfig(cfg: PrayerConfig): void {
  try {
    window.localStorage.setItem(PRAYER_CONFIG_STORAGE, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

export function loadPrayerLog(): PrayerLog {
  try {
    const raw = window.localStorage.getItem(PRAYER_LOG_STORAGE);
    if (!raw) return {};
    return JSON.parse(raw) as PrayerLog;
  } catch {
    return {};
  }
}

export function savePrayerLog(log: PrayerLog): void {
  try {
    window.localStorage.setItem(PRAYER_LOG_STORAGE, JSON.stringify(log));
  } catch {
    // ignore
  }
}

export function countPrayersDone(log: PrayerLog, dateKey: string): number {
  const entry = log[dateKey];
  if (!entry) return 0;
  return PRAYER_ORDER.reduce((acc, k) => acc + (entry[k] ? 1 : 0), 0);
}

export function computePrayerStreak(log: PrayerLog, refDate = new Date()): number {
  let streak = 0;
  for (let i = 0; i < 365; i += 1) {
    const d = new Date(refDate);
    d.setDate(d.getDate() - i);
    const key = formatPrayerDayKey(d);
    const count = countPrayersDone(log, key);
    if (count === 5) {
      streak += 1;
    } else if (i === 0) {
      // Today might still be in progress
      continue;
    } else {
      break;
    }
  }
  return streak;
}

/* ------------------------------------------------------------------ */
/* Offline Astronomical Solar Prayer-Time Calculation                 */
/* ------------------------------------------------------------------ */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function fixAngle(a: number): number {
  return ((a % 360) + 360) % 360;
}

function fixHour(h: number): number {
  return ((h % 24) + 24) % 24;
}

function julianDay(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqt: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(g * DEG2RAD) + 0.02 * Math.sin(2 * g * DEG2RAD));
  const e = 23.439 - 0.00000036 * D;
  const RA = fixHour((Math.atan2(Math.cos(e * DEG2RAD) * Math.sin(L * DEG2RAD), Math.cos(L * DEG2RAD)) * RAD2DEG) / 15);
  const eqt = q / 15 - RA;
  const decl = Math.asin(Math.sin(e * DEG2RAD) * Math.sin(L * DEG2RAD)) * RAD2DEG;
  return { decl, eqt };
}

function hourAngleForAltitude(lat: number, decl: number, altitudeDeg: number): number {
  const cosH =
    (Math.sin(altitudeDeg * DEG2RAD) - Math.sin(lat * DEG2RAD) * Math.sin(decl * DEG2RAD)) /
    (Math.cos(lat * DEG2RAD) * Math.cos(decl * DEG2RAD));
  const clamped = Math.max(-1, Math.min(1, cosH));
  return (Math.acos(clamped) * RAD2DEG) / 15;
}

function getMethodAngles(method: PrayerCalcMethod): { fajr: number; isha: number | null; ishaMins?: number } {
  switch (method) {
    case 'karachi':
      return { fajr: 18, isha: 18 };
    case 'mwl':
      return { fajr: 18, isha: 17 };
    case 'isna':
      return { fajr: 15, isha: 15 };
    case 'umm-al-qura':
      return { fajr: 18.5, isha: null, ishaMins: 90 };
    case 'egypt':
      return { fajr: 19.5, isha: 17.5 };
  }
}

function hoursToDateOnDay(baseDate: Date, hours: number, offsetMinutes = 0): Date {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0);
  const totalMs = Math.round((hours * 60 + offsetMinutes) * 60 * 1000);
  d.setTime(d.getTime() + totalMs);
  return d;
}

/**
 * Computes accurate local prayer times 100% offline using solar position equations.
 */
export function calculateDailyPrayerTimes(date: Date, cfg: PrayerConfig): DailyPrayerTimes {
  const tzOffsetHours = -date.getTimezoneOffset() / 60;
  const jd = julianDay(date.getFullYear(), date.getMonth() + 1, date.getDate()) - cfg.lng / (15 * 24);
  const { decl, eqt } = sunPosition(jd + 0.5);

  const midday = fixHour(12 + tzOffsetHours - cfg.lng / 15 - eqt);
  const params = getMethodAngles(cfg.method);

  const fajrH = midday - hourAngleForAltitude(cfg.lat, decl, -params.fajr);
  const sunriseH = midday - hourAngleForAltitude(cfg.lat, decl, -0.833);
  const maghribH = midday + hourAngleForAltitude(cfg.lat, decl, -0.833);

  const asrFactor = cfg.school === 'hanafi' ? 2 : 1;
  const asrAngle = Math.atan(1 / (asrFactor + Math.tan(Math.abs(cfg.lat - decl) * DEG2RAD))) * RAD2DEG;
  const asrH = midday + hourAngleForAltitude(cfg.lat, decl, asrAngle);

  const ishaH =
    params.isha !== null
      ? midday + hourAngleForAltitude(cfg.lat, decl, -params.isha)
      : maghribH + (params.ishaMins ?? 90) / 60;

  return {
    dateKey: formatPrayerDayKey(date),
    fajr: hoursToDateOnDay(date, fajrH, cfg.offsets.fajr ?? 0),
    sunrise: hoursToDateOnDay(date, sunriseH, 0),
    dhuhr: hoursToDateOnDay(date, midday, (cfg.offsets.dhuhr ?? 0) + 1),
    asr: hoursToDateOnDay(date, asrH, cfg.offsets.asr ?? 0),
    maghrib: hoursToDateOnDay(date, maghribH, cfg.offsets.maghrib ?? 0),
    isha: hoursToDateOnDay(date, ishaH, cfg.offsets.isha ?? 0),
  };
}

export interface NextPrayerInfo {
  currentKey: PrayerKey;
  nextKey: PrayerKey;
  nextTime: Date;
  prevTime: Date;
  remainingMs: number;
  progress: number; // 0..1 along arc from prevTime -> nextTime
}

export function getNextPrayerInfo(now: Date, cfg: PrayerConfig): NextPrayerInfo {
  const todayTimes = calculateDailyPrayerTimes(now, cfg);
  const nowMs = now.getTime();

  const timeline: Array<{ key: PrayerKey; time: Date }> = PRAYER_ORDER.map((k) => ({
    key: k,
    time: todayTimes[k],
  }));

  for (let i = 0; i < timeline.length; i += 1) {
    if (timeline[i].time.getTime() > nowMs) {
      const next = timeline[i];
      let prevTime: Date;
      let currentKey: PrayerKey;
      if (i === 0) {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        prevTime = calculateDailyPrayerTimes(yesterday, cfg).isha;
        currentKey = 'isha';
      } else {
        prevTime = timeline[i - 1].time;
        currentKey = timeline[i - 1].key;
      }
      const span = Math.max(1, next.time.getTime() - prevTime.getTime());
      return {
        currentKey,
        nextKey: next.key,
        nextTime: next.time,
        prevTime,
        remainingMs: Math.max(0, next.time.getTime() - nowMs),
        progress: Math.max(0, Math.min(1, (nowMs - prevTime.getTime()) / span)),
      };
    }
  }

  // After Isha -> next prayer is tomorrow's Fajr
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowFajr = calculateDailyPrayerTimes(tomorrow, cfg).fajr;
  const span = Math.max(1, tomorrowFajr.getTime() - todayTimes.isha.getTime());
  return {
    currentKey: 'isha',
    nextKey: 'fajr',
    nextTime: tomorrowFajr,
    prevTime: todayTimes.isha,
    remainingMs: Math.max(0, tomorrowFajr.getTime() - nowMs),
    progress: Math.max(0, Math.min(1, (nowMs - todayTimes.isha.getTime()) / span)),
  };
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatPrayerClock(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ------------------------------------------------------------------ */
/* Digital Tasbih / Prayer Counter Store                              */
/* ------------------------------------------------------------------ */

export interface TasbihPreset {
  id: string;
  label: string;
  arabic: string;
  target: number;
}

export const TASBIH_PRESETS: TasbihPreset[] = [
  { id: 'subhanallah', label: 'SubhanAllah', arabic: 'سُبْحَانَ اللَّهِ', target: 33 },
  { id: 'alhamdulillah', label: 'Alhamdulillah', arabic: 'الْحَمْدُ لِلَّهِ', target: 33 },
  { id: 'allahuakbar', label: 'Allahu Akbar', arabic: 'اللَّهُ أَكْبَرُ', target: 34 },
  { id: 'astaghfirullah', label: 'Astaghfirullah', arabic: 'أَسْتَغْفِرُ اللَّهَ', target: 100 },
  { id: 'tahlil', label: 'La ilaha illallah', arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ', target: 100 },
  { id: 'custom', label: 'Custom Dhikr', arabic: 'ذِكْر', target: 33 },
];

export interface TasbihStore {
  activePresetId: string;
  customTarget: number;
  count: number;
  cycles: number;
  soundEnabled: boolean;
  autoAdvance: boolean;
  dailyCounts: Record<string, number>;
}

export const DEFAULT_TASBIH_STORE: TasbihStore = {
  activePresetId: 'subhanallah',
  customTarget: 33,
  count: 0,
  cycles: 0,
  soundEnabled: true,
  autoAdvance: true,
  dailyCounts: {},
};

export function loadTasbihStore(): TasbihStore {
  try {
    const raw = window.localStorage.getItem(TASBIH_STORAGE);
    if (!raw) return DEFAULT_TASBIH_STORE;
    const parsed = JSON.parse(raw) as Partial<TasbihStore>;
    return {
      ...DEFAULT_TASBIH_STORE,
      ...parsed,
      dailyCounts: parsed.dailyCounts ?? {},
    };
  } catch {
    return DEFAULT_TASBIH_STORE;
  }
}

export function saveTasbihStore(store: TasbihStore): void {
  try {
    window.localStorage.setItem(TASBIH_STORAGE, JSON.stringify(store));
  } catch {
    // ignore
  }
}

/* ------------------------------------------------------------------ */
/* Calm Offline Web Audio Feedback (Bead Click & Chimes)              */
/* ------------------------------------------------------------------ */

let sharedAudioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playTasbihClick(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // ignore
  }
}

export function playTasbihCycleChime(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.001, now + i * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.085 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.9);
    });
  } catch {
    // ignore
  }
}

export function playPrayerAlertChime(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    // Calm, resonant Adhan-inspired pentatonic chime
    const notes = [293.66, 369.99, 440.0, 587.33, 440.0];
    notes.forEach((freq, i) => {
      const start = now + i * 0.24;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.4);
    });
  } catch {
    // ignore
  }
}
