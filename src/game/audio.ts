/**
 * Procedural Web Audio synthesizer for La Tomatina: Tomato Blitz.
 * Wet tomato splats, two-tone brass truck horn, ascending combo marimba,
 * throw whooshes, slip-dash slides, shield clangs, and mega explosions.
 */

const COMBO_SCALE = [330, 392, 440, 494, 523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5];

export class TomatinaAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private lastSplatAt = 0;

  constructor(enabled = true) {
    this.enabled = enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public unlock(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (!this.noiseBuffer && this.ctx) {
        const sr = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, Math.floor(sr * 0.8), sr);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private safePlay(fn: (ctx: AudioContext, t: number) => void): void {
    if (!this.enabled) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx || ctx.state === 'closed') return;
      fn(ctx, ctx.currentTime);
    } catch {
      // Never let a Web Audio limit or transient error crash the frame loop
    }
  }

  public playThrow(pitchJitter = 0): void {
    this.safePlay((ctx, t) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const base = Math.max(80, 240 + pitchJitter * 55);
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 2.2, t + 0.085);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        g.disconnect();
      };
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playSplat(combo = 1, isHeavy = false): void {
    this.safePlay((ctx, t) => {
      if (!this.noiseBuffer) return;
      if (!isHeavy && t - this.lastSplatAt < 0.045) return;
      this.lastSplatAt = t;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isHeavy ? 820 : 1280, t);
      filter.frequency.exponentialRampToValueAtTime(280, t + (isHeavy ? 0.24 : 0.14));
      filter.Q.value = 1.6;

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(isHeavy ? 0.22 : 0.14, t + 0.01);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + (isHeavy ? 0.28 : 0.16));

      src.connect(filter);
      filter.connect(ng);
      ng.connect(ctx.destination);
      src.onended = () => {
        src.disconnect();
        filter.disconnect();
        ng.disconnect();
      };
      src.start(t);
      src.stop(t + 0.3);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isHeavy ? 210 : 320, t);
      osc.frequency.exponentialRampToValueAtTime(70, t + 0.1);
      const og = ctx.createGain();
      og.gain.setValueAtTime(isHeavy ? 0.18 : 0.11, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        og.disconnect();
      };
      osc.start(t);
      osc.stop(t + 0.13);

      if (combo >= 2) {
        const freq = COMBO_SCALE[Math.min(COMBO_SCALE.length - 1, combo - 1)];
        const chime = ctx.createOscillator();
        chime.type = 'triangle';
        chime.frequency.setValueAtTime(freq, t + 0.02);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, t + 0.02);
        cg.gain.linearRampToValueAtTime(0.11, t + 0.035);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
        chime.connect(cg);
        cg.connect(ctx.destination);
        chime.onended = () => {
          chime.disconnect();
          cg.disconnect();
        };
        chime.start(t + 0.02);
        chime.stop(t + 0.28);
      }
    });
  }

  public playShieldClang(): void {
    this.safePlay((ctx, t) => {
      const freqs = [520, 780, 1180];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.05 / (idx + 1), t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    });
  }

  public playMegaExplosion(): void {
    this.safePlay((ctx, t) => {
      if (!this.noiseBuffer) return;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.42);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.32, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      osc.connect(og);
      og.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, t);
      filter.frequency.exponentialRampToValueAtTime(220, t + 0.52);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.28, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      src.connect(filter);
      filter.connect(ng);
      ng.connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.58);
    });
  }

  public playDash(): void {
    this.safePlay((ctx, t) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(650, t);
      filter.frequency.exponentialRampToValueAtTime(1950, t + 0.14);
      filter.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(t);
      src.stop(t + 0.2);
    });
  }

  /** Classic joyful two-tone brass truck horn announcing each wave */
  public playTruckHorn(isBoss = false): void {
    this.safePlay((ctx, t) => {
      const blasts = isBoss ? [0, 0.26, 0.52] : [0, 0.24];
      const chord = isBoss ? [246.94, 311.13] : [311.13, 392.0];

      blasts.forEach((offset, bIdx) => {
        const dur = bIdx === blasts.length - 1 ? 0.32 : 0.16;
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, t + offset);

          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 1150;

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t + offset);
          g.gain.linearRampToValueAtTime(0.06, t + offset + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + offset + dur);

          osc.connect(filter);
          filter.connect(g);
          g.connect(ctx.destination);
          osc.start(t + offset);
          osc.stop(t + offset + dur + 0.03);
        });
      });
    });
  }

  public playPowerUp(): void {
    this.safePlay((ctx, t) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + i * 0.05);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t + i * 0.05);
        g.gain.linearRampToValueAtTime(0.11, t + i * 0.05 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.05 + 0.25);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t + i * 0.05);
        osc.stop(t + i * 0.05 + 0.28);
      });
    });
  }

  public playPlayerHit(): void {
    this.safePlay((ctx, t) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(62, t + 0.24);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playGameOver(): void {
    this.safePlay((ctx, t) => {
      [392, 349.23, 329.63, 261.63].forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t + i * 0.14);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.12, t + i * 0.14);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.14 + 0.4);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t + i * 0.14);
        osc.stop(t + i * 0.14 + 0.44);
      });
    });
  }
}
