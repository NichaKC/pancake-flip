// Reads sensors (DeviceOrientation + DeviceMotion), calibrates, low-pass filters,
// and detects flicks with a state machine
// Includes a desktop fallback (mouse/arrows + hold Space)

import { CONFIG } from './config.js';

const now = () => performance.now() / 1000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HISTORY_SEC = 3;

export class Sensors {
  constructor() {
    this.mode = 'none';                 // 'device' | 'desktop'
    this.raw = { beta: 0, gamma: 0 };    // latest raw angles
    this.filt = { beta: 0, gamma: 0 };   // low-passed angles
    this.base = { beta: 0, gamma: 0 };   // baseline from calibration
    this.rate = { alpha: 0, beta: 0, gamma: 0 }; // rotationRate (°/s)
    this.acc = { x: 0, y: 0, z: 0 };
    this.gotGyro = false;
    this.gotOrientation = false;
    this.rateSource = 'gyro';            // 'gyro' | 'derived' (derived from beta when there is no gyro)

    this.flick = {
      state: 'BLOCKED', peak: 0, lastPeak: 0, metric: 0,
      armedUntil: 0, flickStart: 0, cooldownUntil: 0,
      tiltAtPeak: { x: 0, y: 0 },
    };
    this.canFlip = false;
    this.onFlick = null;                 // (peak, tiltDeg{x,y}) => void
    this.history = [];                   // [{t, a, b, g}]

    this._filtInit = false;
    this._lastOriT = 0;
    this._prevBeta = null;
    this._derivedRate = 0;
    this._calib = null;

    // desktop
    this.keys = new Set();
    this.mouseTilt = null;
    this.charging = false;
    this.chargeStart = 0;

    this._onOrient = this._onOrient.bind(this);
    this._onMotion = this._onMotion.bind(this);
  }

  static needsPermission() {
    return typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
  }

  // must be called synchronously inside the click handler (iOS)
  requestPermission() {
    if (!Sensors.needsPermission()) return Promise.resolve('granted');
    try {
      const reqs = [DeviceMotionEvent.requestPermission()];
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        reqs.push(DeviceOrientationEvent.requestPermission());
      }
      return Promise.all(reqs)
        .then((rs) => (rs.every((r) => r === 'granted') ? 'granted' : 'denied'))
        .catch((e) => 'error: ' + (e && e.message ? e.message : e));
    } catch (e) {
      return Promise.resolve('error: ' + e.message);
    }
  }

  // start listening; if no data arrives in time, fall back to desktop mode
  async start({ forceDesktop = false } = {}) {
    if (!forceDesktop && (typeof DeviceOrientationEvent !== 'undefined' || typeof DeviceMotionEvent !== 'undefined')) {
      window.addEventListener('deviceorientation', this._onOrient);
      window.addEventListener('devicemotion', this._onMotion);
      const ok = await this._waitForData(1200);
      if (ok) {
        this.mode = 'device';
        // wait a little longer to see whether a gyro exists
        await new Promise((r) => setTimeout(r, 200));
        this.rateSource = this.gotGyro ? 'gyro' : 'derived';
        return this.mode;
      }
      window.removeEventListener('deviceorientation', this._onOrient);
      window.removeEventListener('devicemotion', this._onMotion);
    }
    this._setupDesktop();
    this.mode = 'desktop';
    return this.mode;
  }

  _waitForData(timeoutMs) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const check = () => {
        if (this.gotOrientation) return resolve(true);
        if (performance.now() - t0 > timeoutMs) return resolve(false);
        setTimeout(check, 50);
      };
      check();
    });
  }

  // ---------- Device events ----------
  _onOrient(e) {
    if (e.beta == null || e.gamma == null) return;
    this.gotOrientation = true;
    const t = now();
    const dt = this._lastOriT ? clamp(t - this._lastOriT, 0.001, 0.2) : 1 / 60;
    this._lastOriT = t;
    this.raw.beta = e.beta;
    this.raw.gamma = e.gamma;

    if (!this._filtInit) {
      this.filt.beta = e.beta;
      this.filt.gamma = e.gamma;
      this._filtInit = true;
    } else {
      const a = 1 - Math.exp(-dt / Math.max(0.001, CONFIG.tiltFilterTau));
      this.filt.beta += a * (e.beta - this.filt.beta);
      this.filt.gamma += a * (e.gamma - this.filt.gamma);
    }

    // no gyro → estimate rate from the derivative of beta
    if (!this.gotGyro) {
      if (this._prevBeta != null) {
        const d = (e.beta - this._prevBeta) / dt;
        this._derivedRate += 0.5 * (d - this._derivedRate);
        this.rate = { alpha: 0, beta: this._derivedRate, gamma: 0 };
      }
      this._prevBeta = e.beta;
      this._afterSample(t);
    }
    if (this._calib) this._calibSample(t);
  }

  _onMotion(e) {
    const r = e.rotationRate;
    if (r && r.beta != null) {
      this.gotGyro = true;
      this.rateSource = 'gyro';
      this.rate = { alpha: r.alpha || 0, beta: r.beta || 0, gamma: r.gamma || 0 };
    }
    const a = e.acceleration || e.accelerationIncludingGravity;
    if (a) this.acc = { x: a.x || 0, y: a.y || 0, z: a.z || 0 };
    if (this.gotGyro) this._afterSample(now());
  }

  _afterSample(t) {
    this.history.push({ t, a: this.rate.alpha, b: this.rate.beta, g: this.rate.gamma });
    while (this.history.length && this.history[0].t < t - HISTORY_SEC) this.history.shift();
    this._updateFlick(t);
  }

  // ---------- Calibration ----------
  calibrate(onProgress) {
    if (this.mode !== 'device') {
      this.base = { beta: 0, gamma: 0 };
      onProgress && onProgress(1, true);
      return Promise.resolve(this.base);
    }
    return new Promise((resolve) => {
      const t = now();
      this._calib = { samples: [], start: t, firstStart: t, onProgress, resolve };
    });
  }

  _calibSample(t) {
    const c = this._calib;
    const r = this.rate;
    const motion = Math.hypot(r.alpha, r.beta, r.gamma);
    if (motion > CONFIG.calibrationStillRate) {
      c.samples = [];
      c.start = t;
      c.onProgress && c.onProgress(0, false);
      if (t - c.firstStart < CONFIG.calibrationMaxTime) return;
    }
    c.samples.push({ beta: this.raw.beta, gamma: this.raw.gamma });
    const p = clamp((t - c.start) / CONFIG.calibrationTime, 0, 1);
    c.onProgress && c.onProgress(p, true);
    const timedOut = t - c.firstStart > CONFIG.calibrationMaxTime;
    if (p >= 1 || (timedOut && c.samples.length)) {
      const n = c.samples.length;
      this.base = {
        beta: c.samples.reduce((s, v) => s + v.beta, 0) / n,
        gamma: c.samples.reduce((s, v) => s + v.gamma, 0) / n,
      };
      this._calib = null;
      c.resolve(this.base);
    }
  }

  // ---------- Tilt (moves the pan) ----------
  // returns {x, y} in [-1, 1]  x+ = right, y+ = toward the player (down the screen)
  getTilt() {
    if (this.mode === 'desktop') return this._desktopTilt();
    const dz = CONFIG.tiltDeadzone;
    const shape = (d) => {
      const s = Math.sign(d);
      const m = Math.max(0, Math.abs(d) - dz);
      return clamp((s * m) / Math.max(1, CONFIG.tiltMaxDeg - dz), -1, 1);
    };
    const d = this.tiltDegrees();
    return { x: shape(d.x), y: shape(d.y) };
  }

  tiltDegrees() {
    if (this.mode === 'desktop') {
      const t = this._desktopTilt();
      return { x: t.x * CONFIG.tiltMaxDeg, y: t.y * CONFIG.tiltMaxDeg };
    }
    // right edge down (gamma +) = x+ / top edge down (beta decreases) = y- (up the screen = forward)
    return {
      x: this.filt.gamma - this.base.gamma,
      y: this.filt.beta - this.base.beta,
    };
  }

  // ---------- Flip state machine ----------
  _flickMetric() {
    const r = this.rate;
    if (CONFIG.flickAxis === 'mag') return Math.hypot(r.alpha, r.beta, r.gamma);
    return r.beta * (Number(CONFIG.flickSign) || 1);
  }

  _updateFlick(t) {
    if (this.mode !== 'device') return;
    const f = this.flick;
    const ms = t * 1000;
    const m = this._flickMetric();
    f.metric = m;
    const pitch = this.raw.beta - this.base.beta; // negative = pan tilted down

    switch (f.state) {
      case 'BLOCKED':
        if (this.canFlip) f.state = 'IDLE';
        break;
      case 'COOLDOWN':
        if (ms >= f.cooldownUntil) f.state = this.canFlip ? 'IDLE' : 'BLOCKED';
        break;
      case 'IDLE':
        if (!this.canFlip) { f.state = 'BLOCKED'; break; }
        if (pitch < -CONFIG.armAngle) {
          f.state = 'ARMED';
          f.armedUntil = ms + CONFIG.armWindowMs;
        }
        break;
      case 'ARMED':
        if (!this.canFlip) { f.state = 'BLOCKED'; break; }
        if (pitch < -CONFIG.armAngle * 0.5) f.armedUntil = ms + CONFIG.armWindowMs;
        if (m > CONFIG.flickThreshold) {
          f.state = 'FLICKING';
          f.peak = m;
          f.flickStart = ms;
          f.tiltAtPeak = this.tiltDegrees();
        } else if (ms > f.armedUntil) {
          f.state = 'IDLE';
        }
        break;
      case 'FLICKING':
        if (m > f.peak) {
          f.peak = m;
          f.tiltAtPeak = this.tiltDegrees();
        }
        if (m < f.peak * CONFIG.releaseRatio || ms - f.flickStart > CONFIG.maxFlickMs) {
          this._release(f.peak, f.tiltAtPeak, ms);
        }
        break;
      default:
        f.state = 'IDLE';
    }
  }

  _release(peak, tilt, ms) {
    const f = this.flick;
    f.lastPeak = peak;
    f.state = 'COOLDOWN';
    f.cooldownUntil = ms + CONFIG.flickCooldownMs;
    if (this.canFlip && this.onFlick) this.onFlick(peak, tilt);
  }

  // called every frame from the main loop (handles timeouts + desktop)
  update() {
    const t = now();
    if (this.mode === 'desktop') {
      const f = this.flick;
      if (this.charging) {
        f.state = 'CHARGING';
      } else if (f.state === 'COOLDOWN') {
        if (t * 1000 >= f.cooldownUntil) f.state = this.canFlip ? 'IDLE' : 'BLOCKED';
      } else {
        f.state = this.canFlip ? 'IDLE' : 'BLOCKED';
      }
      // debug graph: show charge as a simulated rate
      const c = this.chargeLevel();
      this.rate = { alpha: 0, beta: c * CONFIG.strongFlick, gamma: 0 };
      this.history.push({ t, a: 0, b: this.rate.beta, g: 0 });
      while (this.history.length && this.history[0].t < t - HISTORY_SEC) this.history.shift();
    } else if (this.mode === 'device') {
      // let ARMED time out even without new events
      this._updateFlick(t);
    }
  }

  // ---------- Desktop fallback ----------
  _setupDesktop() {
    if (this._desktopReady) return;
    this._desktopReady = true;
    const tiltKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
    window.addEventListener('keydown', (e) => {
      if (tiltKeys.includes(e.code)) {
        this.keys.add(e.code);
        e.preventDefault();
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) this._startCharge();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        this._endCharge();
      }
    });
    window.addEventListener('blur', () => { this.keys.clear(); this.charging = false; });
  }

  // called from main when the mouse moves over the canvas
  setPointer(nx, ny) {
    this.mouseTilt = { x: clamp(nx, -1, 1), y: clamp(ny, -1, 1) };
  }

  pointerDown() { this._startCharge(); }
  pointerUp() { this._endCharge(); }

  _startCharge() {
    if (this.mode !== 'desktop' || !this.canFlip || this.charging) return;
    this.charging = true;
    this.chargeStart = now();
  }

  _endCharge() {
    if (!this.charging) return;
    const strength = this.chargeLevel();
    this.charging = false;
    const peak = CONFIG.flickThreshold + Math.max(0.03, strength) * (CONFIG.strongFlick - CONFIG.flickThreshold);
    this._release(peak, this.tiltDegrees(), now() * 1000);
  }

  chargeLevel() {
    if (!this.charging) return 0;
    return clamp((now() - this.chargeStart) / Math.max(0.1, CONFIG.chargeTime), 0, 1);
  }

  _desktopTilt() {
    const k = this.keys;
    const kx = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
    const ky = (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0) - (k.has('ArrowUp') || k.has('KeyW') ? 1 : 0);
    if (kx || ky) {
      const l = Math.hypot(kx, ky);
      return { x: kx / l, y: ky / l };
    }
    if (this.mouseTilt) {
      // small deadzone in the middle
      const { x, y } = this.mouseTilt;
      const l = Math.hypot(x, y);
      if (l < 0.08) return { x: 0, y: 0 };
      const s = clamp((l - 0.08) / 0.92, 0, 1) / l;
      return { x: x * s, y: y * s };
    }
    return { x: 0, y: 0 };
  }
}
