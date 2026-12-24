// Short synthesized sounds with the Web Audio API (no audio files) + vibration

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // must be called from a user gesture (the Start button)
  init() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        const len = this.ctx.sampleRate * 0.5;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.7;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch { this.ctx = null; }
  }

  _ok() { return this.ctx && !this.muted; }

  tone(freq, dur, { type = 'sine', vol = 0.2, to = null, delay = 0 } = {}) {
    if (!this._ok()) return;
    const c = this.ctx;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise(dur, { vol = 0.2, f0 = 800, f1 = 800, q = 1, type = 'bandpass', delay = 0 } = {}) {
    if (!this._ok()) return;
    const c = this.ctx;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  flip(strength = 0.5) {
    this.noise(0.28, { vol: 0.35, f0: 500, f1: 2500 + strength * 2000, q: 1.2 });
    this.tone(260, 0.2, { type: 'triangle', vol: 0.12, to: 520 + strength * 300 });
  }

  thud() {
    this.tone(140, 0.14, { vol: 0.45, to: 55 });
    this.noise(0.12, { vol: 0.2, f0: 400, f1: 150, type: 'lowpass' });
  }

  sizzle() {
    this.noise(0.6, { vol: 0.08, f0: 5000, f1: 7000, q: 0.5, type: 'highpass', delay: 0.05 });
  }

  perfect(streak = 1) {
    this.thud();
    this.sizzle();
    const base = 660 * Math.pow(1.06, Math.min(streak - 1, 8));
    this.tone(base, 0.12, { type: 'triangle', vol: 0.2, delay: 0.04 });
    this.tone(base * 1.26, 0.12, { type: 'triangle', vol: 0.2, delay: 0.12 });
    this.tone(base * 1.5, 0.22, { type: 'triangle', vol: 0.22, delay: 0.2 });
  }

  ok() {
    this.thud();
    this.sizzle();
    this.tone(520, 0.15, { type: 'triangle', vol: 0.16, delay: 0.05 });
  }

  miss() {
    this.noise(0.25, { vol: 0.3, f0: 600, f1: 120, type: 'lowpass' });
    this.tone(330, 0.4, { type: 'sawtooth', vol: 0.08, to: 110, delay: 0.05 });
  }

  beep() {
    this.tone(880, 0.12, { type: 'sine', vol: 0.15 });
  }

  gameOver() {
    this.tone(440, 0.2, { type: 'triangle', vol: 0.18 });
    this.tone(349, 0.2, { type: 'triangle', vol: 0.18, delay: 0.2 });
    this.tone(262, 0.5, { type: 'triangle', vol: 0.18, delay: 0.4 });
  }
}

// Vibrate (silently skipped on iOS, which doesn't support it)
export function buzz(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch { /* ignore */ }
}
