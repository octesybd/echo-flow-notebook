export type KeystrokeSoundMode = 'off' | 'typewriter' | 'fountain-pen' | 'soft-thock';

export const KEYSTROKE_SOUND_OPTIONS: Array<{
  id: KeystrokeSoundMode;
  label: string;
  desc: string;
}> = [
  { id: 'off', label: 'Silent', desc: 'No typing sound' },
  { id: 'typewriter', label: 'Typewriter', desc: 'Soft vintage click & carriage bell' },
  { id: 'fountain-pen', label: 'Fountain Pen', desc: 'Whisper-soft paper nib brush' },
  { id: 'soft-thock', label: 'Soft Thock', desc: 'Muted mechanical key press' },
];

class TactileAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private lastPlayedAt = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return null;
        this.ctx = new AudioCtor();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private ensureNoise(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf) return this.noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
  }

  playKey(mode: KeystrokeSoundMode, key: string): void {
    if (mode === 'off') return;
    if (
      key === 'Shift' ||
      key === 'Control' ||
      key === 'Alt' ||
      key === 'Meta' ||
      key === 'CapsLock' ||
      key === 'Tab'
    ) {
      return;
    }

    const nowMs = performance.now();
    if (nowMs - this.lastPlayedAt < 28) return; // Prevent jitter burst
    this.lastPlayedAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    if (mode === 'typewriter') {
      if (key === 'Enter') {
        // Gentle carriage-return chime
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1680, now);
        osc.frequency.exponentialRampToValueAtTime(1620, now + 0.16);
        gain.gain.setValueAtTime(0.032, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
        return;
      }

      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoise(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((key === ' ' ? 1100 : 2100) * pitchJitter, now);
      filter.Q.setValueAtTime(3.2, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(key === ' ' ? 0.045 : 0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.046);
      return;
    }

    if (mode === 'fountain-pen') {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoise(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2800 * pitchJitter, now);

      const gain = ctx.createGain();
      const dur = key === ' ' ? 0.055 : 0.045;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.018, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.005);
      return;
    }

    if (mode === 'soft-thock') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = key === ' ' ? 165 : key === 'Backspace' ? 195 : 230;
      osc.frequency.setValueAtTime(base * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.05);
      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  }
}

export const tactileAudio = new TactileAudioEngine();
