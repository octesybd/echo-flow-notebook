import { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  X,
} from 'lucide-react';
import type { AuthUser } from '../types';

interface AuthModalProps {
  initialMode?: 'login' | 'signup';
  hasGuestEdits: boolean;
  onSuccess: (user: AuthUser, token: string, importGuestEdits: boolean) => void;
  onClose: () => void;
}

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'transparent' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', color: '#E11D48' };
  if (score === 2) return { score: 2, label: 'Fair', color: '#E5A235' };
  if (score === 3) return { score: 3, label: 'Strong', color: '#3CAEA3' };
  return { score: 4, label: 'Very strong', color: '#5EA37A' };
}

export function AuthModal({
  initialMode = 'login',
  hasGuestEdits,
  onSuccess,
  onClose,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepGuestEdits, setKeepGuestEdits] = useState(hasGuestEdits);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        mode === 'signup'
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        user?: AuthUser;
        token?: string;
        error?: string;
      };

      if (!res.ok || !data.user || !data.token) {
        throw new Error(data.error || 'Authentication failed. Please try again.');
      }

      onSuccess(data.user, data.token, hasGuestEdits && keepGuestEdits);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach authentication server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative grid grid-cols-1 md:grid-cols-12 w-full max-w-3xl rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#12151B] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden items-stretch"
      >
        {/* Left Editorial Artwork Column */}
        <div className="relative hidden md:flex md:col-span-5 flex-col justify-between p-7 bg-[#0B0D10] text-white overflow-hidden">
          {!imgFailed ? (
            <img
              src="/src/assets/images/note_desk_architecture_1796675938439.jpg"
              alt="Minimalist writing desk by a rain-streaked window"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-70"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(155deg, #1b2230 0%, #0f131a 60%, #261e11 100%)',
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/35" />

          {/* Top brand mark */}
          <div className="relative z-10 flex items-center gap-2.5">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="2" y="7" width="14" height="14" rx="3" fill="#4F86E8" opacity="0.8" transform="rotate(-10 9 14)" />
              <rect x="6" y="5" width="14" height="14" rx="3" fill="#5EA37A" opacity="0.9" transform="rotate(6 13 12)" />
              <rect x="5" y="4" width="14" height="14" rx="3" fill="#E5A235" />
            </svg>
            <span
              className="text-lg font-bold tracking-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              EchoFlow
            </span>
          </div>

          {/* Copy */}
          <div className="relative z-10 space-y-5 my-auto pt-12">
            <h2
              className="text-2xl font-semibold leading-snug tracking-tight"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              Keep every note saved, encrypted, and in sync.
            </h2>

            <ul className="space-y-2.5 text-xs text-white/80">
              <li className="flex items-start gap-2">
                <Check className="h-3.5 w-3.5 text-[#E5A235] mt-0.5 shrink-0" />
                <span>Automatic offline persistence & instant cloud sync</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-3.5 w-3.5 text-[#E5A235] mt-0.5 shrink-0" />
                <span>Private per-account vault with AES-GCM-256 notes</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-3.5 w-3.5 text-[#E5A235] mt-0.5 shrink-0" />
                <span>Custom color schemes & handwriting preferences saved</span>
              </li>
            </ul>
          </div>

          <p className="relative z-10 text-[11px] text-white/55">
            Powered by Octesy
          </p>
        </div>

        {/* Right Form Column */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            {/* Top row: mode switch + close */}
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-black/[0.05] dark:bg-white/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-white dark:bg-[#202530] text-[#14161A] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-[#98A0AE] hover:text-[#14161A] dark:hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-[#202530] text-[#14161A] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-[#98A0AE] hover:text-[#14161A] dark:hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3
              className="text-xl font-semibold tracking-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {mode === 'login' ? 'Welcome back' : 'Create your EchoFlow account'}
            </h3>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-[#8E96A4]">
              {mode === 'login'
                ? 'Sign in to load your saved offline vault and resume syncing.'
                : 'Start saving notes offline and syncing your personal vault.'}
            </p>

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-[#374151] dark:text-[#C4CBD6] mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    autoFocus
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full rounded-xl border border-black/12 dark:border-white/14 bg-[#F7F6F2] dark:bg-[#0D1015] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-[#374151] dark:text-[#C4CBD6] mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  autoFocus={mode === 'login'}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-black/12 dark:border-white/14 bg-[#F7F6F2] dark:bg-[#0D1015] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#374151] dark:text-[#C4CBD6] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    required
                    minLength={mode === 'signup' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                    className="w-full rounded-xl border border-black/12 dark:border-white/14 bg-[#F7F6F2] dark:bg-[#0D1015] pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[#6B7280] hover:text-[#14161A] dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {mode === 'signup' && password.length > 0 && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 grid grid-cols-4 gap-1 h-1">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className="rounded-full transition-colors"
                          style={{
                            backgroundColor:
                              strength.score >= step
                                ? strength.color
                                : 'rgba(128,134,145,0.22)',
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                      {strength.label}
                    </span>
                  </div>
                )}
              </div>

              {hasGuestEdits && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F6F2] dark:bg-[#0D1015] text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={keepGuestEdits}
                    onChange={(e) => setKeepGuestEdits(e.target.checked)}
                    className="mt-0.5 rounded accent-[#E5A235]"
                  />
                  <span className="leading-snug text-[#374151] dark:text-[#C4CBD6]">
                    Save my current unsaved guest changes into this account after signing in.
                  </span>
                </label>
              )}

              {error && (
                <div className="p-3 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-55 transition-colors cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {mode === 'signup' ? 'Creating account…' : 'Signing in…'}
                  </>
                ) : (
                  <>
                    {mode === 'signup' ? 'Create Account & Save Data' : 'Sign In & Save Data'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#6B7280] dark:text-[#8E96A4]">
              Login is optional. Guest edits clear on refresh.
            </span>
            <button
              type="button"
              onClick={onClose}
              className="font-medium text-[#14161A] dark:text-[#F1F3F5] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Continue as guest
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
