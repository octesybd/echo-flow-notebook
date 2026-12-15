import type { NotificationToneId, SoundscapeId } from "../types";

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

export const NOTIFICATION_TONES: NotificationToneMeta[] = [
  {
    id: "chime",
    label: "Amber Chime",
    description: "Warm ascending 3-note chime",
  },
  {
    id: "crystal",
    label: "Crystal Bell",
    description: "Crisp glass harmonic bell",
  },
  {
    id: "marimba",
    label: "Warm Marimba",
    description: "Soft wooden double tap",
  },
  {
    id: "zen",
    label: "Zen Singing Bowl",
    description: "Deep meditative resonance",
  },
  {
    id: "pulse",
    label: "Gentle Pulse",
    description: "Clean modern two-tone alert",
  },
  { id: "aurora", label: "Soft Aurora", description: "Airy shimmering chord" },
  {
    id: "custom",
    label: "Custom Sound",
    description: "Your uploaded alert audio",
  },
  {
    id: "silent",
    label: "Silent (Visual Only)",
    description: "Show alert without sound",
  },
];

export const SOUNDSCAPES: SoundscapeMeta[] = [
  { id: "rain", label: "Gentle Rain", description: "Soft window rainfall" },
  { id: "forest", label: "Forest Wind", description: "Drifting alpine pines" },
  {
    id: "fireplace",
    label: "Warm Hearth",
    description: "Low embers & crackle",
  },
  { id: "cafe", label: "Coffeehouse", description: "Warm muffled room tone" },
  { id: "brown", label: "Brown Noise", description: "Deep velvet focus" },
  { id: "drone", label: "432Hz Calm", description: "Soft harmonic pad" },
];

interface ActiveChannel {
  gain: GainNode;
  cleanup: () => void;
}

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channels = new Map<SoundscapeId, ActiveChannel>();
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
    this.customAlertToneUrl = url && url.startsWith("data:audio/") ? url : null;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    type: "pink" | "brown" | "white",
    seconds = 4,
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === "white") {
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    if (type === "pink") {
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
      return buffer;
    }

    // brown noise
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

    if (id === "rain") {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, "pink", 5);
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 320;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 3200;

      src.connect(hp);
      hp.connect(lp);
      lp.connect(out);
      src.start();
      nodesToStop.push(src);
    } else if (id === "forest") {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, "pink", 6);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 420;
      filter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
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
    } else if (id === "fireplace") {
      const rumble = ctx.createBufferSource();
      rumble.buffer = this.createNoiseBuffer(ctx, "brown", 5);
      rumble.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 240;
      const rGain = ctx.createGain();
      rGain.gain.value = 0.65;
      rumble.connect(lp);
      lp.connect(rGain);
      rGain.connect(out);
      rumble.start();
      nodesToStop.push(rumble);

      // Gentle occasional crackle pops
      const crackleBuf = this.createNoiseBuffer(ctx, "white", 0.08);
      const timer = window.setInterval(() => {
        if (!this.ctx || Math.random() > 0.45) return;
        const pop = this.ctx.createBufferSource();
        pop.buffer = crackleBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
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
    } else if (id === "cafe") {
      const base = ctx.createBufferSource();
      base.buffer = this.createNoiseBuffer(ctx, "pink", 6);
      base.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 950;
      const bp = ctx.createBiquadFilter();
      bp.type = "peaking";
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
    } else if (id === "brown") {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, "brown", 5);
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 420;
      const g = ctx.createGain();
      g.gain.value = 0.45;
      src.connect(lp);
      lp.connect(g);
      g.connect(out);
      src.start();
      nodesToStop.push(src);
    } else if (id === "drone") {
      const freqs = [108, 216, 324, 432];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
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

  setMasterVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.masterVolume,
        this.ctx.currentTime,
        0.08,
      );
    }
  }

  stopAll(): void {
    (Object.keys(this.volumes) as SoundscapeId[]).forEach((id) => {
      this.setVolume(id, 0);
    });
  }

  playNotificationTone(id: NotificationToneId = "chime"): void {
    if (id === "silent") return;
    if (id === "custom") {
      if (this.customAlertToneUrl) {
        try {
          const audio = new Audio(this.customAlertToneUrl);
          audio.volume = 0.85;
          void audio.play().catch(() => {
            this.playNotificationTone("chime");
          });
          return;
        } catch {
          // Fall back to chime if audio decode fails
        }
      }
      id = "chime";
    }
    try {
      const ctx = this.ensureContext();
      const playTone = (
        freq: number,
        delay: number,
        duration: number,
        peakGain: number,
        type: OscillatorType = "sine",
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

      if (id === "chime") {
        [528, 660, 792].forEach((freq, i) =>
          playTone(freq, i * 0.14, 1.35, 0.14, "sine"),
        );
      } else if (id === "crystal") {
        playTone(1046.5, 0, 1.4, 0.11, "sine");
        playTone(1567.98, 0.02, 1.15, 0.06, "sine");
        playTone(2093, 0.18, 1.1, 0.08, "sine");
      } else if (id === "marimba") {
        playTone(440, 0, 0.38, 0.18, "triangle");
        playTone(587.33, 0.15, 0.55, 0.16, "triangle");
      } else if (id === "zen") {
        playTone(220, 0, 2.2, 0.14, "sine");
        playTone(440, 0.02, 1.9, 0.07, "sine");
        playTone(659.25, 0.04, 1.5, 0.04, "triangle");
      } else if (id === "pulse") {
        playTone(698.46, 0, 0.24, 0.13, "sine");
        playTone(880, 0.22, 0.42, 0.13, "sine");
      } else if (id === "aurora") {
        [392, 493.88, 587.33, 739.99].forEach((freq, i) =>
          playTone(freq, i * 0.09, 1.6, 0.08, "sine"),
        );
      }
    } catch {
      // Browser autoplay restriction or AudioContext unavailable
    }
  }

  /**
   * Warm ambient harmonic startup chime bloom. Returns true if Web Audio started
   * immediately, or false if the browser suspended audio awaiting user gesture.
   */
  async playStartupSound(options?: {
    isCancelled?: () => boolean;
  }): Promise<boolean> {
    try {
      const ctx = this.ensureContext();
      if (ctx.state === "suspended") {
        try {
          await Promise.race([
            ctx.resume(),
            new Promise<void>((resolve) => window.setTimeout(resolve, 140)),
          ]);
        } catch {
          return false;
        }
      }
      if (options?.isCancelled?.()) {
        return false;
      }
      if (ctx.state !== "running") {
        return false;
      }

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2600;
      lp.connect(ctx.destination);

      const triggerVoice = (
        freq: number,
        delay: number,
        attack: number,
        decay: number,
        peak: number,
        type: OscillatorType = "sine",
      ) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = freq;
        const g = ctx.createGain();
        const t = ctx.currentTime + delay;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(peak, t + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
        osc.connect(g);
        g.connect(lp);
        osc.start(t);
        osc.stop(t + attack + decay + 0.08);
      };

      // Warm grounding pad fifth (C3 + G3)
      triggerVoice(130.81, 0.0, 0.28, 2.5, 0.085, "sine");
      triggerVoice(196.0, 0.05, 0.3, 2.35, 0.06, "triangle");

      // Ascending warm pentatonic glass bloom (C5 -> E5 -> G5 -> B5 -> D6)
      const sparkle = [
        { freq: 523.25, delay: 0.08, peak: 0.09 },
        { freq: 659.25, delay: 0.24, peak: 0.085 },
        { freq: 783.99, delay: 0.42, peak: 0.08 },
        { freq: 987.77, delay: 0.62, peak: 0.065 },
        { freq: 1174.66, delay: 0.86, peak: 0.055 },
      ];
      for (const note of sparkle) {
        triggerVoice(note.freq, note.delay, 0.035, 1.85, note.peak, "sine");
      }
      return true;
    } catch {
      return false;
    }
  }

  playChime(): void {
    this.playNotificationTone("chime");
  }
}

export const soundscapeEngine = new SoundscapeEngine();
