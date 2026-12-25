import type {
  BinauralMode,
  NotificationToneId,
  SoundscapeId,
  StartupSoundId,
} from '../types';

export interface SoundscapeMeta {
  id: SoundscapeId;
  label: string;
  description: string;
}

export interface NotificationToneMeta {
  id: NotificationToneId;
  label: string;
  description: string;
}

export interface StartupSoundMeta {
  id: StartupSoundId;
  label: string;
  description: string;
}

export const STARTUP_SOUNDS: StartupSoundMeta[] = [
  {
    id: 'aurora-bloom',
    label: 'Classic Bloom',
    description: 'Original warm pentatonic glass chime (v1/v2)',
  },
  {
    id: 'crystal-harp',
    label: 'Crystal Harp',
    description: 'Soothing sweeping ethereal harp arpeggio',
  },
  {
    id: 'velvet-bowl',
    label: 'Velvet Bowl',
    description: 'Deep calming Tibetan singing bowl shimmer',
  },
  {
    id: 'minimal-pulse',
    label: 'Minimal Pulse',
    description: 'Crisp gentle modern two-note chord swell',
  },
  {
    id: 'midnight-chime',
    label: 'Midnight Chime',
    description: 'Lush ambient rain-lit major-9th pad',
  },
  {
    id: 'off',
    label: 'Silent',
    description: 'Mute startup loader audio',
  },
];

export const BINAURAL_MODES: Array<{
  id: BinauralMode;
  label: string;
  beatHz: number;
  description: string;
}> = [
  { id: 'off', label: 'Off', beatHz: 0, description: 'No binaural layer' },
  { id: 'alpha', label: 'Alpha 10Hz', beatHz: 10, description: 'Calm relaxed focus' },
  { id: 'theta', label: 'Theta 6Hz', beatHz: 6, description: 'Creative flow & rest' },
  { id: 'beta', label: 'Beta 18Hz', beatHz: 18, description: 'Active deep problem-solving' },
];

export const NOTIFICATION_TONES: NotificationToneMeta[] = [
  { id: 'chime', label: 'Amber Chime', description: 'Warm ascending 3-note chime' },
  { id: 'fajr-breeze', label: 'Dawn Breeze', description: 'Serene Hijaz-inspired chime (ideal for prayers)' },
  { id: 'celestial-harp', label: 'Celestial Harp', description: 'Shimmering ethereal harp cascade' },
  { id: 'kalimba', label: 'Soft Kalimba', description: 'Warm wooden thumb-piano melody' },
  { id: 'wind-chime', label: 'Bamboo Wind Chime', description: 'Airy pentatonic sparkle flutter' },
  { id: 'ocean-bell', label: 'Ocean Bell', description: 'Deep resonant harbor bell tail' },
  { id: 'music-box', label: 'Velvet Music Box', description: 'Delicate crystalline lullaby triad' },
  { id: 'morning-dew', label: 'Morning Dew', description: 'Bright gentle rising droplets' },
  { id: 'sanctuary', label: 'Sanctuary Pad', description: 'Lush major-9th calm swell' },
  { id: 'crystal', label: 'Crystal Bell', description: 'Crisp glass harmonic bell' },
  { id: 'marimba', label: 'Warm Marimba', description: 'Soft wooden double tap' },
  { id: 'zen', label: 'Zen Singing Bowl', description: 'Deep meditative resonance' },
  { id: 'pulse', label: 'Gentle Pulse', description: 'Clean modern two-tone alert' },
  { id: 'aurora', label: 'Soft Aurora', description: 'Airy shimmering chord' },
  { id: 'custom', label: 'Custom Sound', description: 'Your uploaded alert audio' },
  { id: 'silent', label: 'Silent (Visual Only)', description: 'Show alert without sound' },
];

export const SOUNDSCAPES: SoundscapeMeta[] = [
  { id: 'rain', label: 'Gentle Rain', description: 'Soft window rainfall' },
  { id: 'forest', label: 'Forest Wind', description: 'Drifting alpine pines' },
  { id: 'fireplace', label: 'Warm Hearth', description: 'Low embers & crackle' },
  { id: 'cafe', label: 'Coffeehouse', description: 'Warm muffled room tone' },
  { id: 'brown', label: 'Brown Noise', description: 'Deep velvet focus' },
  { id: 'drone', label: '432Hz Calm', description: 'Soft harmonic pad' },
];

interface ActiveChannel {
  gain: GainNode;
  cleanup: () => void;
}

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channels = new Map<SoundscapeId, ActiveChannel>();
  private binauralNodes: {
    left: OscillatorNode;
    right: OscillatorNode;
    gain: GainNode;
    mode: BinauralMode;
  } | null = null;
  private sleepTimerId: number | null = null;
  private sleepIntervalId: number | null = null;
  private volumes: Record<SoundscapeId, number> = {
    rain: 0,
    forest: 0,
    fireplace: 0,
    cafe: 0,
    brown: 0,
    drone: 0,
  };
  private masterVolume = 0.7;
  private customAlertToneUrl: string | null = null;

  setCustomAlertToneUrl(url?: string | null): void {
    this.customAlertToneUrl = url && url.startsWith('data:audio/') ? url : null;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    type: 'pink' | 'brown' | 'white',
    seconds = 4
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      return buffer;
    }

    if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
      return buffer;
    }

    let lastOut = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.4;
    }
    return buffer;
  }

  private startChannel(id: SoundscapeId): ActiveChannel {
    const ctx = this.ensureContext();
    const out = ctx.createGain();
    out.gain.value = 0.0001;
    out.connect(this.masterGain!);

    const nodesToStop: AudioScheduledSourceNode[] = [];
    const intervals: number[] = [];

    if (id === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 5);
      src.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 320;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3200;
      src.connect(hp);
      hp.connect(lp);
      lp.connect(out);
      src.start();
      nodesToStop.push(src);
    } else if (id === 'forest') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink', 6);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.6;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 210;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      src.connect(filter);
      filter.connect(out);
      src.start();
      lfo.start();
      nodesToStop.push(src, lfo);
    } else if (id === 'fireplace') {
      const rumble = ctx.createBufferSource();
      rumble.buffer = this.createNoiseBuffer(ctx, 'brown', 5);
      rumble.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 240;
      const rGain = ctx.createGain();
      rGain.gain.value = 0.65;
      rumble.connect(lp);
      lp.connect(rGain);
      rGain.connect(out);
      rumble.start();
      nodesToStop.push(rumble);

      const crackleBuf = this.createNoiseBuffer(ctx, 'white', 0.08);
      const timer = window.setInterval(() => {
        if (!this.ctx || Math.random() > 0.45) return;
        const pop = this.ctx.createBufferSource();
        pop.buffer = crackleBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1600 + Math.random() * 2400;
        bp.Q.value = 3;
        const g = this.ctx.createGain();
        const peak = 0.08 + Math.random() * 0.18;
        const t = this.ctx.currentTime;
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        pop.connect(bp);
        bp.connect(g);
        g.connect(out);
        pop.start(t);
        pop.stop(t + 0.055);
      }, 240);
      intervals.push(timer);
    } else if (id === 'cafe') {
      const base = ctx.createBufferSource();
      base.buffer = this.createNoiseBuffer(ctx, 'pink', 6);
      base.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 950;
      const bp = ctx.createBiquadFilter();
      bp.type = 'peaking';
      bp.frequency.value = 500;
      bp.gain.value = 4;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.27;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);
      base.connect(bp);
      bp.connect(lp);
      lp.connect(out);
      base.start();
      lfo.start();
      nodesToStop.push(base, lfo);
    } else if (id === 'brown') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown', 5);
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      const g = ctx.createGain();
      g.gain.value = 0.45;
      src.connect(lp);
      lp.connect(g);
      g.connect(out);
      src.start();
      nodesToStop.push(src);
    } else if (id === 'drone') {
      const freqs = [108, 216, 324, 432];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.09 : idx === 1 ? 0.05 : 0.025;
        osc.connect(g);
        g.connect(out);
        osc.start();
        nodesToStop.push(osc);
      });
    }

    return {
      gain: out,
      cleanup: () => {
        intervals.forEach((t) => clearInterval(t));
        nodesToStop.forEach((n) => {
          try {
            n.stop();
          } catch {
            // already stopped
          }
        });
        out.disconnect();
      },
    };
  }

  setVolume(id: SoundscapeId, volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.volumes[id] = clamped;

    if (clamped <= 0.005) {
      const ch = this.channels.get(id);
      if (ch && this.ctx) {
        ch.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
        window.setTimeout(() => {
          if (this.volumes[id] <= 0.005) {
            const current = this.channels.get(id);
            if (current) {
              current.cleanup();
              this.channels.delete(id);
            }
          }
        }, 450);
      }
      return;
    }

    let ch = this.channels.get(id);
    if (!ch) {
      ch = this.startChannel(id);
      this.channels.set(id, ch);
    }
    if (this.ctx) {
      ch.gain.gain.setTargetAtTime(clamped * 0.55, this.ctx.currentTime, 0.12);
    }
  }

  setBinauralMode(mode: BinauralMode): void {
    if (this.binauralNodes) {
      try {
        const old = this.binauralNodes;
        this.binauralNodes = null;
        if (this.ctx) {
          old.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
        }
        window.setTimeout(() => {
          try {
            old.left.stop();
            old.right.stop();
            old.gain.disconnect();
          } catch {
            // ignore
          }
        }, 450);
      } catch {
        // ignore
      }
    }

    if (mode === 'off') return;
    const meta = BINAURAL_MODES.find((b) => b.id === mode);
    if (!meta || meta.beatHz <= 0) return;

    try {
      const ctx = this.ensureContext();
      const baseHz = 200;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      gain.connect(this.masterGain!);

      const leftOsc = ctx.createOscillator();
      leftOsc.type = 'sine';
      leftOsc.frequency.value = baseHz;
      const rightOsc = ctx.createOscillator();
      rightOsc.type = 'sine';
      rightOsc.frequency.value = baseHz + meta.beatHz;

      if (typeof ctx.createStereoPanner === 'function') {
        const leftPan = ctx.createStereoPanner();
        leftPan.pan.value = -0.85;
        const rightPan = ctx.createStereoPanner();
        rightPan.pan.value = 0.85;
        leftOsc.connect(leftPan);
        leftPan.connect(gain);
        rightOsc.connect(rightPan);
        rightPan.connect(gain);
      } else {
        leftOsc.connect(gain);
        rightOsc.connect(gain);
      }

      leftOsc.start();
      rightOsc.start();
      gain.gain.setTargetAtTime(0.065, ctx.currentTime, 0.25);
      this.binauralNodes = { left: leftOsc, right: rightOsc, gain, mode };
    } catch {
      // ignore audio init error
    }
  }

  cancelSleepTimer(): void {
    if (this.sleepTimerId !== null) {
      window.clearTimeout(this.sleepTimerId);
      this.sleepTimerId = null;
    }
    if (this.sleepIntervalId !== null) {
      window.clearInterval(this.sleepIntervalId);
      this.sleepIntervalId = null;
    }
  }

  startSleepTimer(minutes: number, onTick?: (remainingSecs: number) => void, onDone?: () => void): void {
    this.cancelSleepTimer();
    if (minutes <= 0) {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.15);
      }
      return;
    }
    const totalSecs = Math.round(minutes * 60);
    const startedAt = Date.now();
    const startVol = this.masterVolume;

    this.sleepIntervalId = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, totalSecs - elapsed);
      onTick?.(remaining);
      // Gentle fade-out during the final 30 seconds
      if (remaining <= 30 && this.masterGain && this.ctx) {
        const ratio = Math.max(0.001, remaining / 30);
        this.masterGain.gain.setTargetAtTime(startVol * ratio, this.ctx.currentTime, 0.25);
      }
      if (remaining <= 0) {
        this.cancelSleepTimer();
        this.stopAll();
        this.setBinauralMode('off');
        // Restore nominal master gain for next session
        window.setTimeout(() => {
          if (this.masterGain && this.ctx) {
            this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
          }
        }, 600);
        onDone?.();
      }
    }, 1000);
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.08);
    }
  }

  stopAll(): void {
    (Object.keys(this.volumes) as SoundscapeId[]).forEach((id) => {
      this.setVolume(id, 0);
    });
  }

  playNotificationTone(id: NotificationToneId = 'chime'): void {
    if (id === 'silent') return;
    if (id === 'custom') {
      if (this.customAlertToneUrl) {
        try {
          const audio = new Audio(this.customAlertToneUrl);
          audio.volume = 0.85;
          void audio.play().catch(() => {
            this.playNotificationTone('chime');
          });
          return;
        } catch {
          // fallback
        }
      }
      id = 'chime';
    }
    try {
      const ctx = this.ensureContext();
      const playTone = (
        freq: number,
        delay: number,
        duration: number,
        peakGain: number,
        type: OscillatorType = 'sine'
      ) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        const g = ctx.createGain();
        const t = ctx.currentTime + delay;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(peakGain, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + duration + 0.05);
      };

      if (id === 'chime') {
        [528, 660, 792].forEach((freq, i) => playTone(freq, i * 0.14, 1.35, 0.14, 'sine'));
      } else if (id === 'crystal') {
        playTone(1046.5, 0, 1.4, 0.11, 'sine');
        playTone(1567.98, 0.02, 1.15, 0.06, 'sine');
        playTone(2093, 0.18, 1.1, 0.08, 'sine');
      } else if (id === 'marimba') {
        playTone(440, 0, 0.38, 0.18, 'triangle');
        playTone(587.33, 0.15, 0.55, 0.16, 'triangle');
      } else if (id === 'zen') {
        playTone(220, 0, 2.2, 0.14, 'sine');
        playTone(440, 0.02, 1.9, 0.07, 'sine');
        playTone(659.25, 0.04, 1.5, 0.04, 'triangle');
      } else if (id === 'pulse') {
        playTone(698.46, 0, 0.24, 0.13, 'sine');
        playTone(880, 0.22, 0.42, 0.13, 'sine');
      } else if (id === 'aurora') {
        [392, 493.88, 587.33, 739.99].forEach((freq, i) =>
          playTone(freq, i * 0.09, 1.6, 0.08, 'sine')
        );
      } else if (id === 'celestial-harp') {
        [349.23, 440, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          playTone(freq, i * 0.08, 1.8, 0.075, 'sine');
          playTone(freq * 1.003, i * 0.08 + 0.14, 1.2, 0.025, 'sine');
        });
      } else if (id === 'kalimba') {
        [523.25, 659.25, 587.33, 783.99, 1046.5].forEach((freq, i) => {
          playTone(freq, i * 0.12, 0.55, 0.13, 'triangle');
          playTone(freq * 2, i * 0.12, 0.18, 0.03, 'sine');
        });
      } else if (id === 'wind-chime') {
        [1046.5, 1318.5, 1174.66, 1567.98, 1760, 1318.5].forEach((freq, i) =>
          playTone(freq, i * 0.095, 1.45, 0.055, 'sine')
        );
      } else if (id === 'fajr-breeze') {
        // Serene spiritual Hijaz-inspired chime
        [293.66, 311.13, 369.99, 440, 587.33, 440].forEach((freq, i) => {
          playTone(freq, i * 0.22, 1.8, i === 4 ? 0.11 : 0.085, 'sine');
          if (i === 4) playTone(freq * 0.5, i * 0.22, 2.1, 0.055, 'triangle');
        });
      } else if (id === 'ocean-bell') {
        playTone(196, 0, 3.0, 0.14, 'sine');
        playTone(392, 0.01, 2.4, 0.08, 'sine');
        playTone(587.33, 0.02, 1.8, 0.045, 'triangle');
        playTone(783.99, 0.32, 1.6, 0.04, 'sine');
      } else if (id === 'music-box') {
        [783.99, 987.77, 1174.66, 1567.98, 1174.66].forEach((freq, i) => {
          playTone(freq, i * 0.16, 1.15, 0.08, 'sine');
          playTone(freq * 2, i * 0.16, 0.4, 0.022, 'sine');
        });
      } else if (id === 'morning-dew') {
        [587.33, 880, 1174.66, 1318.5].forEach((freq, i) =>
          playTone(freq, i * 0.1, 0.95, 0.095, 'sine')
        );
      } else if (id === 'sanctuary') {
        [261.63, 329.63, 392, 493.88, 587.33].forEach((freq, i) =>
          playTone(freq, i * 0.07, 2.6, 0.065, 'sine')
        );
      }
    } catch {
      // autoplay blocked
    }
  }

  /**
   * Plays the selected soothing startup loader sound.
   * Preserves the classic 'aurora-bloom' sound while adding 4 soothing v3.0.0 alternatives.
   */
  async playStartupSound(options?: {
    soundId?: StartupSoundId;
    isCancelled?: () => boolean;
  }): Promise<boolean> {
    const soundId = options?.soundId ?? 'aurora-bloom';
    if (soundId === 'off') return true;
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        try {
          await Promise.race([
            ctx.resume(),
            new Promise<void>((resolve) => window.setTimeout(resolve, 140)),
          ]);
        } catch {
          return false;
        }
      }
      if (options?.isCancelled?.()) return false;
      if (ctx.state !== 'running') return false;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = soundId === 'velvet-bowl' ? 1400 : 2800;
      lp.connect(ctx.destination);

      const triggerVoice = (
        freq: number,
        delay: number,
        attack: number,
        decay: number,
        peak: number,
        type: OscillatorType = 'sine',
        detune = 0
      ) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        osc.detune.value = detune;
        const g = ctx.createGain();
        const t = ctx.currentTime + delay;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
        osc.connect(g);
        g.connect(lp);
        osc.start(t);
        osc.stop(t + attack + decay + 0.12);
      };

      if (soundId === 'crystal-harp') {
        // Soft ethereal harp bloom (F major 9 sweeping upward with gentle echo tail)
        triggerVoice(174.61, 0, 0.35, 3.2, 0.065, 'sine');
        triggerVoice(261.63, 0.08, 0.3, 2.9, 0.05, 'triangle');
        const notes = [349.23, 440, 523.25, 659.25, 783.99, 880, 1046.5, 1318.5];
        notes.forEach((f, idx) => {
          triggerVoice(f, 0.1 + idx * 0.14, 0.025, 2.2, 0.065 - idx * 0.004, 'sine');
          triggerVoice(f, 0.42 + idx * 0.14, 0.04, 1.7, 0.022, 'sine', 4);
        });
      } else if (soundId === 'velvet-bowl') {
        // Warm deep harmonic singing bowl shimmer
        triggerVoice(136.1, 0, 0.45, 3.8, 0.11, 'sine');
        triggerVoice(136.1, 0, 0.5, 3.8, 0.05, 'sine', 3.5);
        triggerVoice(272.2, 0.12, 0.35, 3.2, 0.06, 'sine');
        triggerVoice(408.3, 0.25, 0.4, 2.8, 0.038, 'triangle');
        triggerVoice(544.4, 0.48, 0.3, 2.4, 0.028, 'sine');
        triggerVoice(816.6, 0.82, 0.25, 2.0, 0.018, 'sine');
      } else if (soundId === 'minimal-pulse') {
        // Clean modern warm swell (Dmaj7)
        triggerVoice(293.66, 0, 0.08, 1.5, 0.075, 'sine');
        triggerVoice(440, 0.08, 0.08, 1.6, 0.065, 'sine');
        triggerVoice(554.37, 0.18, 0.12, 1.85, 0.06, 'sine');
        triggerVoice(739.99, 0.28, 0.12, 2.0, 0.045, 'triangle');
      } else if (soundId === 'midnight-chime') {
        // Ambient twilight chord pad (Ebmaj9)
        [155.56, 233.08, 311.13, 392.0, 466.16].forEach((f, idx) => {
          triggerVoice(f, idx * 0.06, 0.55, 3.4, 0.048, 'sine', idx % 2 === 0 ? -3 : 3);
        });
        [587.33, 783.99, 932.33, 1174.66].forEach((f, idx) => {
          triggerVoice(f, 0.35 + idx * 0.22, 0.06, 2.1, 0.055, 'sine');
        });
      } else {
        // Classic original EchoFlow v1/v2 'aurora-bloom' sound (preserved!)
        triggerVoice(130.81, 0.0, 0.28, 2.5, 0.085, 'sine');
        triggerVoice(196.0, 0.05, 0.3, 2.35, 0.06, 'triangle');
        const sparkle = [
          { freq: 523.25, delay: 0.08, peak: 0.09 },
          { freq: 659.25, delay: 0.24, peak: 0.085 },
          { freq: 783.99, delay: 0.42, peak: 0.08 },
          { freq: 987.77, delay: 0.62, peak: 0.065 },
          { freq: 1174.66, delay: 0.86, peak: 0.055 },
        ];
        for (const note of sparkle) {
          triggerVoice(note.freq, note.delay, 0.035, 1.85, note.peak, 'sine');
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  playChime(): void {
    this.playNotificationTone('chime');
  }
}

export const soundscapeEngine = new SoundscapeEngine();
