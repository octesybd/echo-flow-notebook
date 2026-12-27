import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Cloud,
  Moon,
  Palette,
  Sun,
  X,
} from 'lucide-react';
import type { BuiltInColorKey } from '../types';
import { BUILT_IN_COLOR_KEYS, BUILT_IN_PALETTES } from '../lib/palettes';
import {
  getBackgroundPreset,
  type AnimatedBackgroundId,
  type BackgroundIntensity,
} from '../lib/backgrounds';
import {
  ACCENT_PRESETS,
  SURFACE_TINTS,
  applyProfileThemeVars,
  getContrastText,
  getGreeting,
  getInitials,
  type LocalProfile,
  type SurfaceTintKey,
} from '../lib/profile';
import { AnimatedBackground } from './AnimatedBackground';
import { BackgroundGalleryPicker } from './BackgroundGalleryPicker';

interface WelcomeScreenProps {
  initialProfile: LocalProfile;
  isEditing?: boolean;
  isAuthenticated: boolean;
  authUserName?: string | null;
  onComplete: (profile: LocalProfile) => void;
  onOpenAuth: (profile: LocalProfile) => void;
  onCancel?: () => void;
}

export function WelcomeScreen({
  initialProfile,
  isEditing = false,
  isAuthenticated,
  authUserName,
  onComplete,
  onOpenAuth,
  onCancel,
}: WelcomeScreenProps) {
  const [displayName, setDisplayName] = useState(
    initialProfile.displayName || authUserName || ''
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(initialProfile.theme);
  const [backgroundId, setBackgroundId] = useState<AnimatedBackgroundId>(
    initialProfile.backgroundId ?? 'aurora-dawn'
  );
  const [backgroundIntensity, setBackgroundIntensity] =
    useState<BackgroundIntensity>(
      initialProfile.backgroundIntensity ?? 'balanced'
    );
  const [accentHex, setAccentHex] = useState(initialProfile.accentHex);
  const [surfaceTint, setSurfaceTint] = useState<SurfaceTintKey>(
    initialProfile.surfaceTint
  );
  const [defaultNoteColor, setDefaultNoteColor] = useState<BuiltInColorKey>(
    initialProfile.defaultNoteColor
  );
  const [localAutoSave, setLocalAutoSave] = useState<boolean>(
    Boolean(initialProfile.localAutoSave)
  );

  const isDark = theme === 'dark';
  const accentFg = getContrastText(accentHex);
  const activeBgPreset = getBackgroundPreset(backgroundId);
  const activeTint =
    SURFACE_TINTS.find((t) => t.id === surfaceTint) ?? SURFACE_TINTS[0];
  const previewBg = isDark ? activeTint.darkBg : activeTint.lightBg;
  const trimmedName = displayName.trim();
  const isCustomAccent = !ACCENT_PRESETS.some(
    (p) => p.hex.toLowerCase() === accentHex.toLowerCase()
  );

  // Live preview CSS variables on the underlying document while customizing
  useEffect(() => {
    const draft: LocalProfile = {
      ...initialProfile,
      displayName: trimmedName,
      accentHex,
      surfaceTint,
      theme,
      backgroundId,
      backgroundIntensity,
      defaultNoteColor,
      localAutoSave,
      onboarded: initialProfile.onboarded,
    };
    applyProfileThemeVars(draft);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [
    accentHex,
    surfaceTint,
    theme,
    backgroundId,
    backgroundIntensity,
    defaultNoteColor,
    trimmedName,
    localAutoSave,
    initialProfile,
  ]);

  const buildProfile = (): LocalProfile => ({
    ...initialProfile,
    displayName: trimmedName,
    accentHex,
    surfaceTint,
    theme,
    backgroundId,
    backgroundIntensity,
    defaultNoteColor,
    localAutoSave,
    onboarded: true,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(buildProfile());
  };

  const handleCancel = () => {
    applyProfileThemeVars(initialProfile);
    document.documentElement.classList.toggle('dark', initialProfile.theme === 'dark');
    onCancel?.();
  };

  const selectedDeckSwatch = BUILT_IN_PALETTES[defaultNoteColor].swatch;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to EchoFlow"
      style={{ backgroundColor: previewBg }}
    >
      {/* Live full-screen animated backdrop behind onboarding card */}
      <AnimatedBackground
        backgroundId={backgroundId}
        intensity={backgroundIntensity}
        isDark={isDark}
        reduceMotion={initialProfile.reduceMotion}
      />

      {/* Soft translucent vignette so modal pops with crisp readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 45%, rgba(10,14,22,0.18), rgba(6,9,15,0.52))'
            : 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.15), rgba(226,232,240,0.45))',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.975 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.975 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className={`relative z-10 w-full max-w-5xl max-h-[94dvh] rounded-3xl overflow-hidden border shadow-2xl grid grid-cols-1 lg:grid-cols-12 backdrop-blur-2xl ${
          isDark
            ? 'border-white/14 text-[#F1F3F5] bg-[#10151E]/78'
            : 'border-black/10 text-[#14161A] bg-white/80'
        }`}
      >
        {isEditing && onCancel && (
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close personalization"
            className={`absolute top-4 right-4 z-20 p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'border-white/12 bg-black/20 hover:bg-white/12'
                : 'border-black/10 bg-white/60 hover:bg-black/6'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Left Column — Live Interactive Studio Preview */}
        <div
          className={`lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r ${
            isDark
              ? 'border-white/10 bg-[#0D121A]/55'
              : 'border-black/8 bg-[#F4F6F9]/60'
          }`}
        >
          <div>
            {/* Brand mark tinted with chosen accent */}
            <div className="flex items-center gap-3 mb-6">
              <motion.svg
                width="36"
                height="36"
                viewBox="0 0 36 36"
                fill="none"
                aria-hidden="true"
                initial={{ rotate: -4 }}
                animate={{ rotate: 0 }}
                transition={{ duration: 0.5 }}
              >
                <rect
                  x="3"
                  y="11"
                  width="20"
                  height="20"
                  rx="4.5"
                  fill="#4F86E8"
                  opacity="0.78"
                  transform="rotate(-11 13 21)"
                />
                <rect
                  x="10"
                  y="7"
                  width="20"
                  height="20"
                  rx="4.5"
                  fill="#5EA37A"
                  opacity="0.88"
                  transform="rotate(7 20 17)"
                />
                <rect
                  x="8"
                  y="6"
                  width="20"
                  height="20"
                  rx="4.5"
                  fill={accentHex}
                />
                <rect
                  x="12"
                  y="12"
                  width="12"
                  height="2"
                  rx="1"
                  fill={accentFg}
                  opacity="0.85"
                />
                <rect
                  x="12"
                  y="16.5"
                  width="9"
                  height="1.75"
                  rx="0.875"
                  fill={accentFg}
                  opacity="0.55"
                />
              </motion.svg>
              <div>
                <div
                  className="text-xl font-bold tracking-tight leading-none"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  EchoFlow
                </div>
                <div
                  className={`text-[10.5px] tracking-[0.14em] mt-1 font-medium ${
                    isDark ? 'text-white/50' : 'text-black/50'
                  }`}
                >
                  Powered by Octesy
                </div>
              </div>
            </div>

            <h1
              className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight leading-tight text-balance"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {trimmedName ? (
                <>
                  {getGreeting()},{' '}
                  <span style={{ color: accentHex }}>{trimmedName}</span>.
                </>
              ) : (
                <>
                  Shape your calm{' '}
                  <span style={{ color: accentHex }}>workspace</span>.
                </>
              )}
            </h1>
            <p
              className={`mt-2.5 text-sm leading-relaxed ${
                isDark ? 'text-white/65' : 'text-black/60'
              }`}
            >
              Pick an animated atmosphere, your theme mode, and your accent color.
              Everything works offline and saves privately on this device.
            </p>
          </div>

          {/* Miniature Live Workspace Preview Card with the chosen Animated Background */}
          <div
            className={`mt-7 relative rounded-2xl overflow-hidden border shadow-xl ${
              isDark ? 'border-white/15' : 'border-black/10'
            }`}
            style={{
              background: isDark
                ? activeBgPreset.previewDark
                : activeBgPreset.previewLight,
            }}
          >
            {backgroundId !== 'none' && (
              <AnimatedBackground
                backgroundId={backgroundId}
                intensity={backgroundIntensity}
                isDark={isDark}
                reduceMotion={initialProfile.reduceMotion}
                compact
              />
            )}

            <div className="relative z-10 p-4">
              <div
                className={`flex items-center justify-between gap-2 mb-4 px-2.5 py-2 rounded-xl border backdrop-blur-md ${
                  isDark
                    ? 'bg-black/28 border-white/12'
                    : 'bg-white/65 border-black/8'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="h-7 w-7 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 transition-colors"
                    style={{ backgroundColor: accentHex, color: accentFg }}
                  >
                    {getInitials(trimmedName)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {trimmedName || 'Your Workspace'}
                    </div>
                    <div
                      className={`text-[10px] truncate ${
                        isDark ? 'text-white/55' : 'text-black/55'
                      }`}
                    >
                      {activeBgPreset.name} · {isAuthenticated ? 'Cloud' : 'Offline'}
                    </div>
                  </div>
                </div>
                <span
                  className="px-2 py-1 rounded-md text-[10px] font-semibold shrink-0 transition-colors"
                  style={{ backgroundColor: accentHex, color: accentFg }}
                >
                  + New
                </span>
              </div>

              {/* Stacked miniature note cards */}
              <div className="relative pt-4">
                <div
                  className="h-9 rounded-t-xl mx-3 opacity-65 transition-colors"
                  style={{ backgroundColor: '#4F86E8' }}
                />
                <div
                  className="h-9 rounded-t-xl mx-1.5 -mt-5 opacity-82 transition-colors"
                  style={{ backgroundColor: '#5EA37A' }}
                />
                <div
                  className="rounded-xl p-3.5 -mt-5 shadow-md transition-colors"
                  style={{
                    backgroundColor: selectedDeckSwatch,
                    color: getContrastText(selectedDeckSwatch),
                  }}
                >
                  <div className="text-xs font-bold tracking-tight">
                    {trimmedName ? `${trimmedName}’s First Note` : 'Daily Reflections'}
                  </div>
                  <div className="text-[11px] opacity-80 mt-1 leading-snug">
                    {activeBgPreset.description}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column — Scrollable Personalization Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 flex flex-col max-h-[82dvh] lg:max-h-[90dvh] min-h-0"
        >
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-5">
            {/* Name + Theme Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              <div className="sm:col-span-7">
                <label
                  htmlFor="welcome-display-name"
                  className="block text-xs font-semibold opacity-75 mb-2"
                >
                  What should we call you?
                </label>
                <input
                  id="welcome-display-name"
                  type="text"
                  maxLength={48}
                  autoFocus={!isEditing}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your name (e.g. Mustaquim)"
                  className={`w-full px-4 py-2.5 rounded-xl text-sm border outline-none transition-colors ${
                    isDark
                      ? 'bg-white/[0.06] border-white/14 placeholder:text-white/35 focus:border-white/45'
                      : 'bg-white/75 border-black/12 placeholder:text-black/38 focus:border-black/40'
                  }`}
                />
              </div>

              <div className="sm:col-span-5">
                <div className="text-xs font-semibold opacity-75 mb-2">
                  Appearance Mode
                </div>
                <div
                  className={`grid grid-cols-2 gap-1 p-1 rounded-xl border ${
                    isDark
                      ? 'border-white/12 bg-white/[0.04]'
                      : 'border-black/10 bg-black/[0.03]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      isDark
                        ? 'shadow-xs'
                        : 'text-black/65 hover:text-black'
                    }`}
                    style={
                      isDark
                        ? { backgroundColor: accentHex, color: accentFg }
                        : undefined
                    }
                  >
                    <Moon className="h-3.5 w-3.5" />
                    Dark Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      !isDark
                        ? 'shadow-xs'
                        : 'text-white/65 hover:text-white'
                    }`}
                    style={
                      !isDark
                        ? { backgroundColor: accentHex, color: accentFg }
                        : undefined
                    }
                  >
                    <Sun className="h-3.5 w-3.5" />
                    Light Paper
                  </button>
                </div>
              </div>
            </div>

            {/* Animated Backgrounds Picker */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-semibold opacity-80">
                  Choose Animated Background
                </span>
                <span
                  className={`text-[11px] truncate ${
                    isDark ? 'text-white/50' : 'text-black/50'
                  }`}
                >
                  {activeBgPreset.name} · {activeBgPreset.categoryLabel}
                </span>
              </div>
              <BackgroundGalleryPicker
                selectedId={backgroundId}
                intensity={backgroundIntensity}
                isDark={isDark}
                accentHex={accentHex}
                accentFg={accentFg}
                reduceMotion={initialProfile.reduceMotion}
                compact
                onSelectBackground={(id) => {
                  setBackgroundId(id);
                  const preset = getBackgroundPreset(id);
                  if (id !== 'none') {
                    setAccentHex(preset.recommendedAccent);
                  }
                }}
                onSelectIntensity={setBackgroundIntensity}
              />
            </div>

            {/* Accent Color & Default Note Color */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold opacity-75">
                    Accent Color
                  </span>
                  <span className="text-[11px] font-mono opacity-55 uppercase tabular-nums">
                    {accentHex}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((preset) => {
                    const selected =
                      preset.hex.toLowerCase() === accentHex.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.label}
                        aria-label={preset.label}
                        onClick={() => setAccentHex(preset.hex)}
                        className={`h-8 w-8 rounded-xl flex items-center justify-center transition-transform cursor-pointer ${
                          selected
                            ? 'scale-110 ring-2 ring-offset-2 ring-current'
                            : 'hover:scale-105'
                        }`}
                        style={{
                          backgroundColor: preset.hex,
                          color: getContrastText(preset.hex),
                        }}
                      >
                        {selected && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                      </button>
                    );
                  })}

                  <label
                    title="Pick any custom color"
                    className={`relative h-8 px-2.5 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                      isDark
                        ? 'border-white/15 hover:bg-white/8'
                        : 'border-black/15 hover:bg-black/5'
                    } ${isCustomAccent ? 'ring-2 ring-current' : ''}`}
                  >
                    <Palette className="h-3.5 w-3.5" />
                    <span>Custom</span>
                    <input
                      type="color"
                      value={accentHex}
                      onChange={(e) => setAccentHex(e.target.value)}
                      aria-label="Custom accent color"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold opacity-75 mb-2">
                  Default Note Color
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {BUILT_IN_COLOR_KEYS.map((key) => {
                    const palette = BUILT_IN_PALETTES[key];
                    const selected = defaultNoteColor === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        title={palette.label}
                        aria-label={`Default note color: ${palette.label}`}
                        onClick={() => setDefaultNoteColor(key)}
                        className={`h-8 w-8 rounded-xl flex items-center justify-center transition-transform cursor-pointer ${
                          selected ? 'scale-110 ring-2 ring-current' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{
                          backgroundColor: palette.swatch,
                          color: getContrastText(palette.swatch),
                        }}
                      >
                        {selected && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Canvas Tint (compact horizontal strip for minimal mode / surface tint) */}
            <div>
              <div className="text-xs font-semibold opacity-75 mb-2">
                Surface Tint
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SURFACE_TINTS.map((tint) => {
                  const selected = tint.id === surfaceTint;
                  const swatchBg = isDark ? tint.darkBg : tint.lightBg;
                  const swatchSide = isDark ? tint.darkSidebar : tint.lightSidebar;
                  return (
                    <button
                      key={tint.id}
                      type="button"
                      onClick={() => setSurfaceTint(tint.id)}
                      className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11.5px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                        selected
                          ? isDark
                            ? 'border-white/55 bg-white/10'
                            : 'border-black/55 bg-black/6'
                          : isDark
                            ? 'border-white/10 hover:border-white/25'
                            : 'border-black/10 hover:border-black/25'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-black/20 dark:border-white/20 overflow-hidden flex shrink-0"
                        aria-hidden="true"
                      >
                        <span className="w-1/2 h-full" style={{ backgroundColor: swatchSide }} />
                        <span className="w-1/2 h-full" style={{ backgroundColor: swatchBg }} />
                      </span>
                      <span>{tint.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Local Auto-Save Toggle */}
            <label
              className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                isDark
                  ? 'border-white/12 bg-white/[0.04] hover:border-white/22'
                  : 'border-black/10 bg-black/[0.025] hover:border-black/20'
              }`}
            >
              <div>
                <div className="text-xs font-semibold">
                  Auto-save notes on this device (no account required)
                </div>
                <div
                  className={`text-[11px] mt-0.5 ${
                    isDark ? 'text-white/55' : 'text-black/55'
                  }`}
                >
                  Keep notes locally across restarts, or leave off for ephemeral Guest Mode.
                </div>
              </div>
              <input
                type="checkbox"
                checked={localAutoSave}
                onChange={(e) => setLocalAutoSave(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[var(--echo-accent)] shrink-0 cursor-pointer"
              />
            </label>
          </div>

          {/* Sticky Bottom Actions Footer */}
          <div
            className={`px-6 sm:px-8 py-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 backdrop-blur-md ${
              isDark
                ? 'border-white/10 bg-[#0F141E]/75'
                : 'border-black/8 bg-white/75'
            }`}
          >
            {!isAuthenticated ? (
              <div className="flex items-center gap-2 text-xs">
                <span className={isDark ? 'text-white/55' : 'text-black/55'}>
                  Want cloud sync?
                </span>
                <button
                  type="button"
                  onClick={() => onOpenAuth(buildProfile())}
                  className="inline-flex items-center gap-1 font-semibold hover:underline underline-offset-2 cursor-pointer whitespace-nowrap"
                  style={{ color: accentHex }}
                >
                  <Cloud className="h-3.5 w-3.5" />
                  Sign in (optional)
                </button>
              </div>
            ) : (
              <div className={`text-xs ${isDark ? 'text-white/55' : 'text-black/55'}`}>
                Signed in · Cloud sync ready
              </div>
            )}

            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: accentHex, color: accentFg }}
            >
              <span>{isEditing ? 'Save Appearance' : 'Enter EchoFlow'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
