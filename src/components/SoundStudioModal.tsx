import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Check, MoonStar, Play, Sparkles, Volume2, X } from 'lucide-react';
import type { NotificationToneId, StartupSoundId } from '../types';
import {
  NOTIFICATION_TONES,
  STARTUP_SOUNDS,
  soundscapeEngine,
} from '../lib/soundscapes';

interface SoundStudioModalProps {
  reminderTone: NotificationToneId;
  prayerTone: NotificationToneId;
  startupSoundId: StartupSoundId;
  onChangeReminderTone: (tone: NotificationToneId) => void;
  onChangePrayerTone: (tone: NotificationToneId) => void;
  onChangeStartupSound: (sound: StartupSoundId) => void;
  onClose: () => void;
}

type StudioTab = 'reminders' | 'prayer' | 'startup';

function EqualizerBars({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-end gap-[2px] h-3 w-3.5 shrink-0" aria-hidden="true">
      {[0.4, 0.9, 0.6].map((h, i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-current"
          animate={
            active
              ? { height: ['25%', '100%', '40%', '85%', '25%'] }
              : { height: `${Math.round(h * 100)}%` }
          }
          transition={
            active
              ? { duration: 0.7, repeat: Infinity, delay: i * 0.12, ease: 'easeInOut' }
              : { duration: 0.2 }
          }
        />
      ))}
    </span>
  );
}

export function SoundStudioModal({
  reminderTone,
  prayerTone,
  startupSoundId,
  onChangeReminderTone,
  onChangePrayerTone,
  onChangeStartupSound,
  onClose,
}: SoundStudioModalProps) {
  const [tab, setTab] = useState<StudioTab>('reminders');
  const [playingId, setPlayingId] = useState<string | null>(null);

  const triggerPreview = (id: string, fn: () => void) => {
    setPlayingId(id);
    fn();
    window.setTimeout(() => {
      setPlayingId((cur) => (cur === id ? null : cur));
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#11151D] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/8 dark:border-white/8 bg-gradient-to-r from-[#E5A235]/10 via-[#8B5CF6]/10 to-[#10B981]/10">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#4F86E8] text-white flex items-center justify-center shadow-sm">
              <Volume2 className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold leading-tight" style={{ fontFamily: 'var(--font-display)' }}>
                Sound Studio
              </h2>
              <p className="text-[11px] opacity-65">
                16 handcrafted offline chimes for reminders, prayers &amp; startup
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-lg hover:bg-black/8 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Close Sound Studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Animated Tabs */}
        <div className="px-5 pt-3.5 pb-2">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.05]">
            {(
              [
                { id: 'reminders', label: 'Reminders & Focus', icon: Bell, accent: '#E5A235' },
                { id: 'prayer', label: 'Prayer Chime', icon: MoonStar, accent: '#10B981' },
                { id: 'startup', label: 'Startup Bloom', icon: Sparkles, accent: '#8B5CF6' },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active ? 'text-[#14161A] dark:text-white' : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ef-sound-studio-tab"
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#1C2330] shadow-xs"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    />
                  )}
                  <t.icon className="h-3.5 w-3.5 relative z-10" style={active ? { color: t.accent } : undefined} />
                  <span className="relative z-10 truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tone Grid */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          <AnimatePresence mode="wait">
            {tab === 'startup' ? (
              <motion.div
                key="startup"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {STARTUP_SOUNDS.map((s) => {
                  const selected = s.id === startupSoundId;
                  const playing = playingId === `st-${s.id}`;
                  return (
                    <motion.div
                      key={s.id}
                      whileHover={{ y: -2 }}
                      className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                        selected
                          ? 'border-[#8B5CF6]/55 bg-[#8B5CF6]/12'
                          : 'border-black/8 dark:border-white/9 hover:bg-black/[0.025] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onChangeStartupSound(s.id);
                          triggerPreview(`st-${s.id}`, () => void soundscapeEngine.playStartupSound({ soundId: s.id }));
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold truncate">{s.label}</span>
                          {selected && <Check className="h-3.5 w-3.5 text-[#8B5CF6] shrink-0" />}
                        </div>
                        <div className="text-[10.5px] opacity-60 truncate mt-0.5">{s.description}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          triggerPreview(`st-${s.id}`, () => void soundscapeEngine.playStartupSound({ soundId: s.id }))
                        }
                        className="h-8 w-8 rounded-lg bg-black/5 dark:bg-white/8 hover:bg-[#8B5CF6] hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
                        aria-label={`Preview ${s.label}`}
                      >
                        {playing ? <EqualizerBars active /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                      </button>
                    </motion.div>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {NOTIFICATION_TONES.filter((t) => t.id !== 'custom').map((tone) => {
                  const selected = (tab === 'prayer' ? prayerTone : reminderTone) === tone.id;
                  const playing = playingId === `${tab}-${tone.id}`;
                  const accent = tab === 'prayer' ? '#10B981' : '#E5A235';
                  return (
                    <motion.div
                      key={tone.id}
                      whileHover={{ y: -2 }}
                      className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                        selected
                          ? 'bg-black/[0.03] dark:bg-white/[0.06]'
                          : 'border-black/8 dark:border-white/9 hover:bg-black/[0.025] dark:hover:bg-white/[0.03]'
                      }`}
                      style={selected ? { borderColor: `${accent}88` } : undefined}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (tab === 'prayer') onChangePrayerTone(tone.id);
                          else onChangeReminderTone(tone.id);
                          triggerPreview(`${tab}-${tone.id}`, () => soundscapeEngine.playNotificationTone(tone.id));
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold truncate">{tone.label}</span>
                          {selected && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />}
                        </div>
                        <div className="text-[10.5px] opacity-60 truncate mt-0.5">{tone.description}</div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          triggerPreview(`${tab}-${tone.id}`, () => soundscapeEngine.playNotificationTone(tone.id))
                        }
                        className="h-8 w-8 rounded-lg bg-black/5 dark:bg-white/8 flex items-center justify-center cursor-pointer transition-colors shrink-0 hover:text-white"
                        style={playing ? { backgroundColor: accent, color: '#fff' } : undefined}
                        aria-label={`Preview ${tone.label}`}
                      >
                        {playing ? <EqualizerBars active /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                      </button>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="px-5 py-3 border-t border-black/8 dark:border-white/8 flex items-center justify-between text-[11px] opacity-70">
          <span>All chimes are synthesized 100% offline via Web Audio.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-(--echo-accent) text-(--echo-accent-fg) text-xs font-bold cursor-pointer opacity-100"
          >
            Done
          </button>
        </div>
      </motion.div>
    </div>
  );
}
