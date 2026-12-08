import type { SoundscapeId } from '../types';

export interface SoundscapeMeta {
  id: SoundscapeId;
  label: string;
  description: string;
}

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
  private volumes: Record<SoundscapeId, number> = {
    rain: 0,
    forest: 0,
    fireplace: 0,
    cafe: 0,
    brown: 0,
    drone: 0,
  };
  private masterVolume = 0.7;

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

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown' | 'white', seconds = 4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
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

      // Gentle occasional crackle pops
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

  playChime(): void {
    const ctx = this.ensureContext();
    const notes = [528, 660, 792];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      const t = ctx.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.45);
    });
  }
}

export const soundscapeEngine = new SoundscapeEngine();
