import type { LucideIcon } from 'lucide-react';
import {
  BookMarked,
  BookOpen,
  Briefcase,
  Calendar,
  Code2,
  Compass,
  Feather,
  Flame,
  FlaskConical,
  Folder,
  Globe,
  GraduationCap,
  Heart,
  Home,
  Layers,
  Lightbulb,
  MoonStar,
  Music,
  NotebookPen,
  Palette,
  Rocket,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';

export interface NoteCoverPreset {
  id: string;
  label: string;
  category: 'Gradient' | 'Nature' | 'Editorial' | 'Warm';
  css: string;
  accentHex: string;
}

export const NOTE_COVER_PRESETS: NoteCoverPreset[] = [
  {
    id: 'dawn-silk',
    label: 'Dawn Silk',
    category: 'Gradient',
    css: 'linear-gradient(120deg, #1E3A5F 0%, #2C7A7B 50%, #D69E2E 100%)',
    accentHex: '#2DD4BF',
  },
  {
    id: 'amber-dusk',
    label: 'Amber Dusk',
    category: 'Warm',
    css: 'linear-gradient(120deg, #3E1F2E 0%, #C05621 55%, #F6AD55 100%)',
    accentHex: '#F59E0B',
  },
  {
    id: 'emerald-canopy',
    label: 'Emerald Canopy',
    category: 'Nature',
    css: 'linear-gradient(120deg, #0D2818 0%, #1B4332 45%, #52B788 100%)',
    accentHex: '#34D399',
  },
  {
    id: 'starlight-indigo',
    label: 'Starlight Indigo',
    category: 'Gradient',
    css: 'radial-gradient(circle at 20% 30%, #6366F1 0%, transparent 55%), radial-gradient(circle at 80% 70%, #38BDF8 0%, transparent 50%), linear-gradient(135deg, #0F172A 0%, #1E1B4B 100%)',
    accentHex: '#818CF8',
  },
  {
    id: 'rose-quartz',
    label: 'Rose Horizon',
    category: 'Warm',
    css: 'linear-gradient(120deg, #831843 0%, #E11D48 52%, #FDBA74 100%)',
    accentHex: '#FB7185',
  },
  {
    id: 'ocean-tide',
    label: 'Ocean Tide',
    category: 'Nature',
    css: 'linear-gradient(125deg, #0C4A6E 0%, #0284C7 48%, #5EEAD4 100%)',
    accentHex: '#38BDF8',
  },
  {
    id: 'paper-archival',
    label: 'Archival Linen',
    category: 'Editorial',
    css: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 10px), linear-gradient(120deg, #27272A 0%, #44403C 55%, #78716C 100%)',
    accentHex: '#D6D3D1',
  },
  {
    id: 'botanical-gold',
    label: 'Sage & Gold',
    category: 'Nature',
    css: 'linear-gradient(125deg, #1E3A2F 0%, #4D7C5F 50%, #EAB308 100%)',
    accentHex: '#86EFAC',
  },
  {
    id: 'editorial-blueprint',
    label: 'Blueprint Grid',
    category: 'Editorial',
    css: 'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
    accentHex: '#93C5FD',
  },
  {
    id: 'midnight-plum',
    label: 'Velvet Plum',
    category: 'Gradient',
    css: 'linear-gradient(120deg, #2E1065 0%, #6D28D9 52%, #EC4899 100%)',
    accentHex: '#C084FC',
  },
  {
    id: 'terracotta-sun',
    label: 'Sand & Clay',
    category: 'Warm',
    css: 'linear-gradient(120deg, #7C2D12 0%, #C2410C 50%, #FDE68A 100%)',
    accentHex: '#FB923C',
  },
  {
    id: 'aurora-mesh',
    label: 'Aurora Mesh',
    category: 'Gradient',
    css: 'radial-gradient(circle at 12% 20%, #34D399 0%, transparent 45%), radial-gradient(circle at 52% 80%, #3B82F6 0%, transparent 50%), radial-gradient(circle at 88% 25%, #A78BFA 0%, transparent 45%), #0F172A',
    accentHex: '#60A5FA',
  },
];

export interface MinimalIconOption {
  key: string;
  label: string;
  Icon: LucideIcon;
}

export const NOTE_ICON_OPTIONS: MinimalIconOption[] = [
  { key: 'notebook', label: 'Notebook', Icon: NotebookPen },
  { key: 'book', label: 'Book', Icon: BookOpen },
  { key: 'bookmark', label: 'Bookmark', Icon: BookMarked },
  { key: 'study', label: 'Study', Icon: GraduationCap },
  { key: 'idea', label: 'Idea', Icon: Lightbulb },
  { key: 'sparkles', label: 'Spark', Icon: Sparkles },
  { key: 'target', label: 'Goal', Icon: Target },
  { key: 'rocket', label: 'Launch', Icon: Rocket },
  { key: 'briefcase', label: 'Work', Icon: Briefcase },
  { key: 'code', label: 'Code', Icon: Code2 },
  { key: 'lab', label: 'Lab', Icon: FlaskConical },
  { key: 'feather', label: 'Journal', Icon: Feather },
  { key: 'moon', label: 'Faith', Icon: MoonStar },
  { key: 'heart', label: 'Wellness', Icon: Heart },
  { key: 'flame', label: 'Habit', Icon: Flame },
  { key: 'calendar', label: 'Schedule', Icon: Calendar },
  { key: 'compass', label: 'Travel', Icon: Compass },
  { key: 'globe', label: 'World', Icon: Globe },
  { key: 'music', label: 'Audio', Icon: Music },
  { key: 'palette', label: 'Design', Icon: Palette },
  { key: 'star', label: 'Favorite', Icon: Star },
  { key: 'home', label: 'Personal', Icon: Home },
  { key: 'layers', label: 'Project', Icon: Layers },
  { key: 'folder', label: 'Folder', Icon: Folder },
];

export function getCoverPreset(coverId?: string): NoteCoverPreset | undefined {
  if (!coverId) return undefined;
  return NOTE_COVER_PRESETS.find((c) => c.id === coverId);
}

export function getMinimalIcon(iconKey?: string): LucideIcon | null {
  if (!iconKey) return null;
  return NOTE_ICON_OPTIONS.find((i) => i.key === iconKey)?.Icon ?? null;
}
