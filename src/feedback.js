/**
 * Synthesized Web Audio sound effects (no external assets) and Canvas floating effects.
 */

export class SoundEffects {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.12, type = 'sine', gainPeak = 0.06, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  arrival() {
    this.playTone(587.33, 0.12, 'triangle', 0.045, 0);
    this.playTone(783.99, 0.14, 'triangle', 0.04, 0.08);
  }

  assign() {
    this.playTone(523.25, 0.1, 'sine', 0.055, 0);
    this.playTone(659.25, 0.14, 'sine', 0.055, 0.07);
  }

  complete() {
    this.playTone(523.25, 0.1, 'sine', 0.05, 0);
    this.playTone(659.25, 0.1, 'sine', 0.05, 0.07);
    this.playTone(783.99, 0.18, 'sine', 0.06, 0.14);
  }

  demandChange() {
    this.playTone(440, 0.12, 'triangle', 0.04, 0);
    this.playTone(493.88, 0.14, 'triangle', 0.04, 0.09);
  }

  error() {
    this.playTone(220, 0.14, 'sawtooth', 0.03, 0);
  }
}

export function spawnEffect(state, { x, y, text, color = '#e5c176', ringColor = null }) {
  if (!state.effects) state.effects = [];
  state.effects.push({
    x,
    y,
    text,
    color,
    ringColor,
    age: 0,
    duration: 1.15,
  });
}

export function updateEffects(state, dt) {
  if (!state.effects?.length) return;
  for (const fx of state.effects) {
    fx.age += dt;
    fx.y -= 24 * dt;
  }
  state.effects = state.effects.filter((fx) => fx.age < fx.duration);
}
