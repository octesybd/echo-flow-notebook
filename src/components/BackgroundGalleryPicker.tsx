import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Sparkles } from 'lucide-react';
import {
  ANIMATED_BACKGROUNDS,
  BACKGROUND_CATEGORIES,
  BACKGROUND_INTENSITIES,
  type AnimatedBackgroundId,
  type BackgroundCategory,
  type BackgroundIntensity,
} from '../lib/backgrounds';
import { AnimatedBackground } from './AnimatedBackground';

interface BackgroundGalleryPickerProps {
  selectedId: AnimatedBackgroundId;
  intensity: BackgroundIntensity;
  isDark: boolean;
  accentHex: string;
  accentFg: string;
  reduceMotion?: boolean;
  compact?: boolean;
  onSelectBackground: (id: AnimatedBackgroundId) => void;
  onSelectIntensity: (intensity: BackgroundIntensity) => void;
  onApplyRecommendedAccent?: (hex: string) => void;
}

export function BackgroundGalleryPicker({
  selectedId,
  intensity,
  isDark,
  accentHex,
  accentFg,
  reduceMotion = false,
  compact = false,
  onSelectBackground,
  onSelectIntensity,
  onApplyRecommendedAccent,
}: BackgroundGalleryPickerProps) {
  const [category, setCategory] = useState<BackgroundCategory>('all');

  const items = useMemo(
    () =>
      category === 'all'
        ? ANIMATED_BACKGROUNDS
        : ANIMATED_BACKGROUNDS.filter((b) => b.category === category),
    [category]
  );

  return (
    <div className="space-y-3">
      {/* Category Filter Tabs & Intensity Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`flex items-center gap-1 p-1 rounded-xl border overflow-x-auto no-scrollbar max-w-full ${
            isDark
              ? 'border-white/10 bg-white/[0.04]'
              : 'border-black/10 bg-black/[0.03]'
          }`}
        >
          {BACKGROUND_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`relative px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'font-semibold'
                    : isDark
                      ? 'text-white/60 hover:text-white'
                      : 'text-black/60 hover:text-black'
                }`}
                style={active ? { color: accentFg } : undefined}
              >
                {active && (
                  <motion.span
                    layoutId={compact ? 'welcome-bg-cat-active' : 'settings-bg-cat-active'}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg shadow-xs"
                    style={{ backgroundColor: accentHex }}
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Motion Intensity Control */}
        <div
          className={`inline-flex items-center gap-0.5 p-1 rounded-xl border shrink-0 ${
            isDark
              ? 'border-white/10 bg-white/[0.04]'
              : 'border-black/10 bg-black/[0.03]'
          }`}
          role="group"
          aria-label="Background intensity"
        >
          {BACKGROUND_INTENSITIES.map((opt) => {
            const active = intensity === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectIntensity(opt.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-white/15 text-white font-semibold shadow-xs'
                      : 'bg-white text-[#14161A] font-semibold shadow-xs'
                    : isDark
                      ? 'text-white/55 hover:text-white/90'
                      : 'text-black/55 hover:text-black/90'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Animated Preview Grid */}
      <div
        className={`grid gap-2.5 ${
          compact
            ? 'grid-cols-2 sm:grid-cols-4'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
        }`}
      >
        {items.map((preset) => {
          const selected = selectedId === preset.id;
          return (
            <motion.button
              key={preset.id}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelectBackground(preset.id)}
              className={`group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer flex flex-col ${
                selected
                  ? 'ring-2 ring-offset-1 shadow-md'
                  : isDark
                    ? 'border-white/12 hover:border-white/28'
                    : 'border-black/12 hover:border-black/28'
              }`}
              style={
                selected
                  ? {
                      borderColor: accentHex,
                      boxShadow: `0 0 0 1px ${accentHex}, 0 8px 20px -8px ${accentHex}66`,
                    }
                  : undefined
              }
            >
              {/* Animated Preview Stage */}
              <div
                className={`relative w-full overflow-hidden ${
                  compact ? 'h-16' : 'h-22'
                }`}
                style={{
                  background: isDark ? preset.previewDark : preset.previewLight,
                }}
              >
                {preset.id !== 'none' && (
                  <AnimatedBackground
                    backgroundId={preset.id}
                    intensity={intensity}
                    isDark={isDark}
                    reduceMotion={reduceMotion}
                    compact
                  />
                )}

                {/* Tiny Glass UI Mockup inside Thumbnail so users see how cards float */}
                <div
                  className={`absolute inset-x-2.5 bottom-2 h-4 rounded-md border backdrop-blur-sm flex items-center px-1.5 gap-1 ${
                    isDark
                      ? 'bg-black/25 border-white/15'
                      : 'bg-white/55 border-black/10'
                  }`}
                  aria-hidden="true"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.swatchColors[0] }}
                  />
                  <span
                    className="h-1 flex-1 rounded-full opacity-45"
                    style={{ backgroundColor: isDark ? '#FFFFFF' : '#14161A' }}
                  />
                </div>

                {/* Selected checkmark */}
                {selected && (
                  <span
                    className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full flex items-center justify-center shadow-sm"
                    style={{ backgroundColor: accentHex, color: accentFg }}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                )}
              </div>

              {/* Clean unboxed caption */}
              <div
                className={`px-2.5 py-2 flex-1 flex flex-col justify-between ${
                  isDark ? 'bg-[#151A24]/90' : 'bg-white/95'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold leading-tight truncate">
                    {preset.name}
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 truncate ${
                      isDark ? 'text-white/50' : 'text-black/50'
                    }`}
                  >
                    {preset.categoryLabel}
                  </div>
                </div>
                {!compact && selected && onApplyRecommendedAccent && preset.id !== 'none' && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      onApplyRecommendedAccent(preset.recommendedAccent);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        onApplyRecommendedAccent(preset.recommendedAccent);
                      }
                    }}
                    className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold hover:underline underline-offset-2"
                    style={{ color: preset.recommendedAccent }}
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    Match accent
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
