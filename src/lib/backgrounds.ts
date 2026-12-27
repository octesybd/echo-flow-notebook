import { calculateDailyPrayerTimes, type PrayerConfig } from './prayerTimes';

export type AnimatedBackgroundId =
  | 'aurora-dawn'
  | 'starlight-mirage'
  | 'ocean-silk'
  | 'sunset-horizon'
  | 'botanical-canopy'
  | 'study-ember'
  | 'geometric-pulse'
  | 'none';

export type BackgroundCategory =
  | 'all'
  | 'nature'
  | 'abstract'
  | 'zen'
  | 'minimal';

export type BackgroundIntensity = 'subtle' | 'balanced' | 'vivid';

export interface AnimatedBackgroundPreset {
  id: AnimatedBackgroundId;
  name: string;
  category: Exclude<BackgroundCategory, 'all'>;
  categoryLabel: string;
  description: string;
  recommendedAccent: string;
  previewDark: string;
  previewLight: string;
  swatchColors: [string, string, string];
  suggestedTheme?: 'dark' | 'light';
}

export const BACKGROUND_CATEGORIES: Array<{
  id: BackgroundCategory;
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'abstract', label: 'Abstract & Glow' },
  { id: 'nature', label: 'Nature & Sky' },
  { id: 'zen', label: 'Zen & Study' },
  { id: 'minimal', label: 'Minimal' },
];

export const BACKGROUND_INTENSITIES: Array<{
  id: BackgroundIntensity;
  label: string;
  scale: number;
}> = [
  { id: 'subtle', label: 'Subtle', scale: 0.65 },
  { id: 'balanced', label: 'Balanced', scale: 1 },
  { id: 'vivid', label: 'Vivid', scale: 1.32 },
];

export const ANIMATED_BACKGROUNDS: AnimatedBackgroundPreset[] = [
  {
    id: 'aurora-dawn',
    name: 'Aurora Dawn',
    category: 'abstract',
    categoryLabel: 'Abstract & Glow',
    description: 'Drifting silk ribbons of sapphire, warm gold, and mint light.',
    recommendedAccent: '#4F86E8',
    previewDark: 'linear-gradient(135deg, #101B2E 0%, #163047 45%, #1D353C 75%, #2D2618 100%)',
    previewLight: 'linear-gradient(135deg, #EEF4FF 0%, #E3F6F3 45%, #FEF6E4 100%)',
    swatchColors: ['#4F86E8', '#2DD4BF', '#F59E0B'],
  },
  {
    id: 'sunset-horizon',
    name: 'Sunset Horizon',
    category: 'abstract',
    categoryLabel: 'Abstract & Glow',
    description: 'Warm golden-hour washes shifting gently across coral and lavender.',
    recommendedAccent: '#F59E0B',
    previewDark: 'linear-gradient(135deg, #241628 0%, #3E1F2E 42%, #4B2A20 75%, #2C2135 100%)',
    previewLight: 'linear-gradient(135deg, #FFF3E8 0%, #FDE8EE 48%, #EFEAFC 100%)',
    swatchColors: ['#F59E0B', '#FB7185', '#A78BFA'],
  },
  {
    id: 'starlight-mirage',
    name: 'Starlight Mirage',
    category: 'nature',
    categoryLabel: 'Nature & Sky',
    description: 'Twinkling twilight stars, soft nebulae, and rare shooting stars.',
    recommendedAccent: '#818CF8',
    previewDark: 'linear-gradient(135deg, #0D1428 0%, #182140 50%, #1E253E 100%)',
    previewLight: 'linear-gradient(135deg, #EBF0FA 0%, #F1ECFB 52%, #E8F2F9 100%)',
    swatchColors: ['#6366F1', '#60A5FA', '#E2E8F0'],
  },
  {
    id: 'ocean-silk',
    name: 'Ocean Silk',
    category: 'nature',
    categoryLabel: 'Nature & Sky',
    description: 'Layered pelagic waves with serene teal and sunlit aqua caustics.',
    recommendedAccent: '#14B8A6',
    previewDark: 'linear-gradient(135deg, #0B1F2A 0%, #103240 52%, #133B3E 100%)',
    previewLight: 'linear-gradient(135deg, #E6F7F7 0%, #E3F1FB 55%, #ECFBF6 100%)',
    swatchColors: ['#0EA5E9', '#14B8A6', '#5EEAD4'],
  },
  {
    id: 'botanical-canopy',
    name: 'Botanical Canopy',
    category: 'nature',
    categoryLabel: 'Nature & Sky',
    description: 'Dappled emerald sunlight and slow-floating golden pollen motes.',
    recommendedAccent: '#34D399',
    previewDark: 'linear-gradient(135deg, #0E1F19 0%, #163226 52%, #202B1A 100%)',
    previewLight: 'linear-gradient(135deg, #EDF8F1 0%, #F1F8E9 55%, #FAF6E6 100%)',
    swatchColors: ['#10B981', '#84CC16', '#FBBF24'],
  },
  {
    id: 'study-ember',
    name: 'Study Ember',
    category: 'zen',
    categoryLabel: 'Zen & Study',
    description: 'Warm desk-lamp radiance with peaceful rising amber dust motes.',
    recommendedAccent: '#E5A235',
    previewDark: 'linear-gradient(135deg, #1E1713 0%, #2D2016 52%, #241B18 100%)',
    previewLight: 'linear-gradient(135deg, #FDF6EA 0%, #FBF0DF 55%, #F4EEE5 100%)',
    swatchColors: ['#E5A235', '#F97316', '#FDE68A'],
  },
  {
    id: 'geometric-pulse',
    name: 'Geometric Pulse',
    category: 'zen',
    categoryLabel: 'Zen & Study',
    description: 'Minimal architectural wave grid with soft breathing harmonic rings.',
    recommendedAccent: '#60A5FA',
    previewDark: 'linear-gradient(135deg, #121722 0%, #192232 52%, #151D2B 100%)',
    previewLight: 'linear-gradient(135deg, #F3F6FA 0%, #EAF0F7 52%, #F4F5F8 100%)',
    swatchColors: ['#60A5FA', '#94A3B8', '#38BDF8'],
  },
  {
    id: 'none',
    name: 'Pure Minimal',
    category: 'minimal',
    categoryLabel: 'Minimal',
    description: 'Clean solid canvas tint with zero motion for total stillness.',
    recommendedAccent: '#E5A235',
    previewDark: 'linear-gradient(135deg, #11151D 0%, #161B24 100%)',
    previewLight: 'linear-gradient(135deg, #F7F6F2 0%, #EFECE5 100%)',
    swatchColors: ['#475569', '#64748B', '#94A3B8'],
  },
];

export const VALID_BACKGROUND_IDS: AnimatedBackgroundId[] = ANIMATED_BACKGROUNDS.map(
  (b) => b.id
);

export const VALID_BACKGROUND_INTENSITIES: BackgroundIntensity[] = [
  'subtle',
  'balanced',
  'vivid',
];

export function getBackgroundPreset(id?: AnimatedBackgroundId): AnimatedBackgroundPreset {
  return (
    ANIMATED_BACKGROUNDS.find((b) => b.id === id) ?? ANIMATED_BACKGROUNDS[0]
  );
}

export function getIntensityScale(intensity?: BackgroundIntensity): number {
  return (
    BACKGROUND_INTENSITIES.find((i) => i.id === intensity)?.scale ?? 1
  );
}

export interface SolarBackgroundMatch {
  phase: 'fajr' | 'midday' | 'afternoon' | 'maghrib' | 'isha';
  phaseLabel: string;
  backgroundId: AnimatedBackgroundId;
  summary: string;
}

/**
 * Resolves the animated background matching the user's current offline solar phase.
 * Uses the exact same NOAA/Meeus calculation as EchoFlow Prayer Times.
 */
export function resolveSolarBackground(
  now: Date,
  prayerConfig: PrayerConfig,
  nightChoice: 'starlight-mirage' | 'study-ember' = 'starlight-mirage'
): SolarBackgroundMatch {
  const times = calculateDailyPrayerTimes(now, prayerConfig);
  const ms = now.getTime();
  const fajrMs = times.fajr.getTime();
  const sunriseMs = times.sunrise.getTime();
  const asrMs = times.asr.getTime();
  const maghribMs = times.maghrib.getTime();
  const ishaMs = times.isha.getTime();

  // Golden morning window: Fajr -> 75 min past sunrise
  if (ms >= fajrMs && ms < sunriseMs + 75 * 60_000) {
    return {
      phase: 'fajr',
      phaseLabel: 'Dawn (Fajr)',
      backgroundId: 'aurora-dawn',
      summary: 'Aurora Dawn glows gently from Fajr through morning sunrise.',
    };
  }
  // Midday calm: Morning -> Asr
  if (ms >= sunriseMs + 75 * 60_000 && ms < asrMs) {
    return {
      phase: 'midday',
      phaseLabel: 'Daylight (Dhuhr)',
      backgroundId: 'ocean-silk',
      summary: 'Ocean Silk keeps midday hours bright, cool, and focused.',
    };
  }
  // Late afternoon: Asr -> Maghrib - 20m
  if (ms >= asrMs && ms < maghribMs - 20 * 60_000) {
    return {
      phase: 'afternoon',
      phaseLabel: 'Afternoon (Asr)',
      backgroundId: 'botanical-canopy',
      summary: 'Botanical Canopy brings soft sunlit warmth through Asr.',
    };
  }
  // Golden dusk: Maghrib - 20m -> Isha
  if (ms >= maghribMs - 20 * 60_000 && ms < ishaMs) {
    return {
      phase: 'maghrib',
      phaseLabel: 'Dusk (Maghrib)',
      backgroundId: 'sunset-horizon',
      summary: 'Sunset Horizon paints golden dusk from Maghrib to Isha.',
    };
  }
  // Night sanctuary: Isha -> Fajr
  return {
    phase: 'isha',
    phaseLabel: 'Night (Isha)',
    backgroundId: nightChoice,
    summary:
      nightChoice === 'study-ember'
        ? 'Study Ember adds warm desk-lamp light after Isha.'
        : 'Starlight Mirage creates a calm night sky from Isha to Fajr.',
  };
}
