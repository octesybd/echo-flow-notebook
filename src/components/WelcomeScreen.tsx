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
  ACCENT_PRESETS,
  SURFACE_TINTS,
  applyProfileThemeVars,
  getContrastText,
  getGreeting,
  getInitials,
  type LocalProfile,
  type SurfaceTintKey,
} from '../lib/profile';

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
  const activeTint =
    SURFACE_TINTS.find((t) => t.id === surfaceTint) ?? SURFACE_TINTS[0];
  const previewBg = isDark ? activeTint.darkBg : activeTint.lightBg;
  const previewSidebar = isDark ? activeTint.darkSidebar : activeTint.lightSidebar;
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
      defaultNoteColor,
      localAutoSave,
      onboarded: initialProfile.onboarded,
    };
    applyProfileThemeVars(draft);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [accentHex, surfaceTint, theme, defaultNoteColor, trimmedName, localAutoSave, initialProfile]);

  const buildProfile = (): LocalProfile => ({
    ...initialProfile,
    displayName: trimmedName,
    accentHex,
    surfaceTint,
    theme,
    defaultNoteColor,
    localAutoSave,
    onboarded: true,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(buildProfile());
  };

  const handleCancel = () => {
    // Restore original profile variables when dismissing edits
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
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to EchoFlow"
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className={`relative w-full max-w-4xl rounded-3xl overflow-hidden border shadow-2xl grid grid-cols-1 lg:grid-cols-12 ${
          isDark
            ? 'border-white/10 text-[#F1F3F5]'
            : 'border-black/10 text-[#14161A]'
        }`}
        style={{ backgroundColor: previewBg }}
      >
        {isEditing && onCancel && (
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close personalization"
            className="absolute top-4 right-4 z-10 p-2 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Left Column — Live Interactive Studio Preview */}
        <div
          className={`lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between border-b lg:border-b-0 lg:border-r ${
            isDark ? 'border-white/8' : 'border-black/8'
          }`}
          style={{ backgroundColor: previewSidebar }}
        >
          <div>
            {/* Animated Stacked-Folio Brand Mark tinted with chosen accent */}
            <div className="flex items-center gap-3 mb-7">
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
                  className={`text-[10px] tracking-[0.18em] uppercase mt-1 font-medium ${
                    isDark ? 'text-white/45' : 'text-black/45'
                  }`}
                >
                  Powered by Octesy
                </div>
              </div>
            </div>

            <h1
              className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {trimmedName ? (
                <>
                  {getGreeting()},{' '}
                  <span style={{ color: accentHex }}>{trimmedName}</span>.
                </>
              ) : (
                <>
                  Make this notebook{' '}
                  <span style={{ color: accentHex }}>yours</span>.
                </>
              )}
            </h1>
            <p
              className={`mt-2.5 text-sm leading-relaxed ${
                isDark ? 'text-[#9BA3B0]' : 'text-[#5A6270]'
              }`}
            >
              Start writing offline right away. Your name and colors stay saved on
              this device—sign in only when you want cloud backup.
            </p>
          </div>

          {/* Miniature Live Workspace Preview Card */}
          <div
            className={`mt-8 rounded-2xl p-4 border shadow-lg ${
              isDark ? 'border-white/10' : 'border-black/10'
            }`}
            style={{ backgroundColor: previewBg }}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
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
                      isDark ? 'text-white/45' : 'text-black/45'
                    }`}
                  >
                    {isAuthenticated ? 'Cloud synced' : 'Local mode · Offline'}
                  </div>
                </div>
              </div>
              <span
                className="px-2 py-1 rounded-md text-[10px] font-semibold shrink-0 transition-colors"
                style={{ backgroundColor: accentHex, color: accentFg }}
              >
                + New Note
              </span>
            </div>

            {/* Stacked miniature note cards */}
            <div className="relative pt-5">
              <div
                className="h-10 rounded-t-xl mx-3 opacity-60 transition-colors"
                style={{ backgroundColor: '#4F86E8' }}
              />
              <div
                className="h-10 rounded-t-xl mx-1.5 -mt-6 opacity-80 transition-colors"
                style={{ backgroundColor: '#5EA37A' }}
              />
              <div
                className="rounded-xl p-3.5 -mt-6 shadow-md transition-colors"
                style={{
                  backgroundColor: selectedDeckSwatch,
                  color: getContrastText(selectedDeckSwatch),
                }}
              >
                <div className="text-xs font-bold tracking-tight">
                  {trimmedName ? `${trimmedName}’s First Note` : 'Daily Reflections'}
                </div>
                <div className="text-[11px] opacity-75 mt-1 leading-snug">
                  Live preview of your default note deck, canvas tone, and accent color.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column — Personalization Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 p-7 sm:p-9 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-5">
            {/* Display Name */}
            <div>
              <label
                htmlFor="welcome-display-name"
                className="block text-xs font-semibold uppercase tracking-[0.12em] opacity-70 mb-2"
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
                className={`w-full px-4 py-3 rounded-xl text-sm border outline-none transition-colors ${
                  isDark
                    ? 'bg-white/[0.04] border-white/12 placeholder:text-white/30 focus:border-white/40'
                    : 'bg-black/[0.03] border-black/12 placeholder:text-black/35 focus:border-black/40'
                }`}
              />
              <p
                className={`mt-1.5 text-[11px] ${
                  isDark ? 'text-white/45' : 'text-black/50'
                }`}
              >
                Displayed inside your workspace even without logging in.
              </p>
            </div>

            {/* Theme Mode */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.12em] opacity-70 mb-2">
                Appearance
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    isDark
                      ? 'border-transparent shadow-sm'
                      : 'border-black/12 hover:bg-black/5'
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
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    !isDark
                      ? 'border-transparent shadow-sm'
                      : 'border-white/12 hover:bg-white/5'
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

            {/* Accent Color */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] opacity-70">
                  Accent Color
                </span>
                <span className="text-[11px] font-mono opacity-55 uppercase">
                  {accentHex}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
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
                      className={`h-9 w-9 rounded-xl flex items-center justify-center transition-transform cursor-pointer ${
                        selected
                          ? 'scale-110 ring-2 ring-offset-2 ring-current'
                          : 'hover:scale-105'
                      }`}
                      style={{
                        backgroundColor: preset.hex,
                        color: getContrastText(preset.hex),
                      }}
                    >
                      {selected && <Check className="h-4 w-4 stroke-[2.6]" />}
                    </button>
                  );
                })}

                {/* Custom Hex Picker */}
                <label
                  title="Pick any custom color"
                  className={`relative h-9 px-3 rounded-xl border inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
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

            {/* Workspace Canvas Tint */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.12em] opacity-70 mb-2">
                Canvas Atmosphere
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SURFACE_TINTS.map((tint) => {
                  const selected = tint.id === surfaceTint;
                  const swatchBg = isDark ? tint.darkBg : tint.lightBg;
                  const swatchSide = isDark ? tint.darkSidebar : tint.lightSidebar;
                  return (
                    <button
                      key={tint.id}
                      type="button"
                      onClick={() => setSurfaceTint(tint.id)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                        selected
                          ? isDark
                            ? 'border-white/60 bg-white/8'
                            : 'border-black/60 bg-black/5'
                          : isDark
                            ? 'border-white/10 hover:border-white/25'
                            : 'border-black/10 hover:border-black/25'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-md border border-black/20 dark:border-white/20 overflow-hidden flex shrink-0"
                        aria-hidden="true"
                      >
                        <span className="w-1/2 h-full" style={{ backgroundColor: swatchSide }} />
                        <span className="w-1/2 h-full" style={{ backgroundColor: swatchBg }} />
                      </span>
                      <span className="truncate">{tint.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Default Note Card Color */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.12em] opacity-70 mb-2">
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
                      className={`h-7 w-7 rounded-lg flex items-center justify-center transition-transform cursor-pointer ${
                        selected ? 'scale-110 ring-2 ring-current' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: palette.swatch,
                        color: getContrastText(palette.swatch),
                      }}
                    >
                      {selected && <Check className="h-3.5 w-3.5 stroke-[2.6]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Local Device Auto-Save Toggle */}
            <label
              className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                isDark
                  ? 'border-white/10 bg-white/[0.03] hover:border-white/20'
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
                  Turn on to keep notes locally across restarts, or leave off for ephemeral Guest Mode.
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

          {/* Actions */}
          <div className="pt-2 space-y-3">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold shadow-md transition-opacity hover:opacity-92 cursor-pointer"
              style={{ backgroundColor: accentHex, color: accentFg }}
            >
              <span>{isEditing ? 'Save Appearance' : 'Enter EchoFlow'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            {!isAuthenticated && (
              <div className="flex items-center justify-center gap-2 text-xs">
                <span className={isDark ? 'text-white/50' : 'text-black/55'}>
                  Want cloud save &amp; sync?
                </span>
                <button
                  type="button"
                  onClick={() => onOpenAuth(buildProfile())}
                  className="inline-flex items-center gap-1 font-semibold hover:underline underline-offset-2 cursor-pointer"
                  style={{ color: accentHex }}
                >
                  <Cloud className="h-3.5 w-3.5" />
                  Sign in (optional)
                </button>
              </div>
            )}
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
