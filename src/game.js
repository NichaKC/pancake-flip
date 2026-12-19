// สถานะเกม: คะแนน, combo, ชีวิต, แพนเค้ก, กระทะ

import { launchParams, makeFlying, stepPancake, stepPan, judgeLanding } from './physics.js';

const TEXT = {
  perfect: 'Perfect! ✨',
  ok: 'Ok 👍',
  floor: 'ตกพื้น! 😵',
  'wrong-side': 'ไม่กลับด้าน! 😣',
};

export class Game {
  constructor(cfg, hooks = {}) {
    this.cfg = cfg;
    this.hooks = hooks;
    this.reset();
    this.running = false;
  }

  reset() {
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.perfects = 0;
    this.catches = 0;
    this.misses = 0;
    this.over = false;
    this.time = 0;
    this.controlLock = 0;
    this.pan = { x: 0, y: 0, vx: 0, vy: 0 };
    this.decals = [];
    this.popups = [];
    this.particles = [];
    this.lastResult = null;
    this.pancake = this._newPancake();
  }

  _newPancake() {
    // rx, ry = ตำแหน่งเทียบกับกลางกระทะ (ตอนอยู่บนกระทะ)
    return { state: 'onPan', rx: 0, ry: 0, angle: 0, appear: 0, timer: 0.35, face: 'raw' };
  }

  get multiplier() {
    if (this.streak < 2) return 1;
    return Math.min(this.cfg.maxMultiplier, 1 + this.cfg.comboStep * (this.streak - 1));
  }

  get canFlip() {
    return this.running && !this.over && this.pancake.state === 'onPan' && this.pancake.timer <= 0;
  }

  launch(peak, tiltDeg) {
    if (!this.canFlip) return null;
    const L = launchParams(peak, tiltDeg, this.cfg);
    this.pancake = makeFlying(this.pan, L);
    this.controlLock = this.cfg.controlDelay;
    this.hooks.onLaunch && this.hooks.onLaunch(L, peak);
    return L;
  }

  update(dt, tilt) {
    this.time += dt;
    const p = this.pancake;
    const flying = p.state === 'flying';
    this.controlLock -= dt;
    const t = this.running && this.controlLock <= 0 ? tilt : { x: 0, y: 0 };
    stepPan(this.pan, t, dt, this.cfg, !flying);

    if (flying) {
      if (stepPancake(p, dt, this.cfg.gravity)) this._land(p);
    } else if (p.state === 'landed' || p.state === 'dropped') {
      p.timer -= dt;
      if (p.timer <= 0) {
        if (this.misses >= this.cfg.maxMisses) {
          this.over = true;
          this.running = false;
          this.hooks.onGameOver && this.hooks.onGameOver();
          this.pancake = this._newPancake();
        } else {
          this.pancake = this._newPancake();
          this.hooks.onNewPancake && this.hooks.onNewPancake();
        }
      }
    } else if (p.state === 'onPan') {
      p.timer -= dt;
      p.appear = Math.min(1, p.appear + dt * 4);
    }

    for (const pp of this.popups) pp.age += dt;
    this.popups = this.popups.filter((pp) => pp.age < 1.2);
    for (const q of this.particles) {
      q.age += dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= Math.exp(-2 * dt);
      q.vy *= Math.exp(-2 * dt);
    }
    this.particles = this.particles.filter((q) => q.age < q.life);
  }

  _land(p) {
    const res = judgeLanding(p, this.pan, this.cfg);
    this.lastResult = res;
    let points = 0;
    if (res.result === 'perfect') {
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.perfects++;
      this.catches++;
      points = Math.round((this.cfg.scorePerfect + p.h * this.cfg.heightBonus) * this.multiplier);
      this._burst(p.x - this.pan.x, p.y - this.pan.y, 14, ['#ffd84d', '#ff9ec7', '#fff']);
    } else if (res.result === 'ok') {
      this.streak = 0;
      this.catches++;
      points = this.cfg.scoreOk;
      this._burst(p.x - this.pan.x, p.y - this.pan.y, 6, ['#fff3c4']);
    } else {
      this.streak = 0;
      this.misses++;
    }
    this.score += points;

    const key = res.result === 'miss' ? res.reason : res.result;
    this.popups.push({ text: TEXT[key], kind: res.result, points, mult: this.multiplier, age: 0 });

    const landed = {
      state: res.result === 'miss' && res.reason === 'floor' ? 'dropped' : 'landed',
      result: res.result,
      rx: p.x - this.pan.x,
      ry: p.y - this.pan.y,
      wx: p.x, wy: p.y,
      angle: p.angle,
      face: res.result === 'perfect' ? 'cooked' : res.result === 'ok' ? 'side' : 'raw',
      timer: this.cfg.resultShowTime,
      appear: 1,
    };
    if (landed.state === 'dropped') {
      this.decals.push({ x: p.x, y: p.y, rot: Math.random() * Math.PI * 2, seed: Math.random() });
      if (this.decals.length > 12) this.decals.shift();
      landed.timer = this.cfg.resultShowTime * 0.8;
    }
    this.pancake = landed;
    this.hooks.onResult && this.hooks.onResult(res, points);
  }

  _burst(x, y, n, colors) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 0.6 + Math.random() * 1.4;
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        age: 0, life: 0.6 + Math.random() * 0.5,
        color: colors[i % colors.length], size: 0.03 + Math.random() * 0.04,
      });
    }
  }
}
