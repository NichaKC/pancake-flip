// Every tunable value in the game lives here
// Units: distance 1 = pan radius, height in "game metres", time in seconds, angles in degrees

export const DEFAULTS = {
  // ---------- Sensors / Calibration ----------
  calibrationTime: 1.5,       // seconds the phone must be held still to find the baseline
  calibrationStillRate: 45,   // if rotationRate (°/s) exceeds this while calibrating, the timer restarts
  calibrationMaxTime: 6,      // give up after this long and accept what we have
  tiltFilterTau: 0.08,        // tilt low-pass time constant (s); higher = smoother but laggier
  tiltDeadzone: 1.5,          // tilt below this (°) counts as level
  tiltMaxDeg: 18,             // tilt (°) that gives full pan push

  // ---------- Flip detection (state machine) ----------
  armAngle: 7,                // how far (°) below baseline the pan must dip to become ARMED
  armWindowMs: 600,           // after tilting back up, a flick still counts within this many ms
  flickThreshold: 120,        // rotation rate (°/s) that starts a flick
  strongFlick: 420,           // rotation rate (°/s) for maximum height (lower = less effort needed)
  releaseRatio: 0.45,         // release the pancake when rate drops below peak × this
  maxFlickMs: 450,            // force release after a flick this long
  flickCooldownMs: 500,       // delay after release before detecting again
  flickAxis: 'beta',          // 'beta' = pitch axis only (signed), 'mag' = magnitude of all 3 axes
  flickSign: 1,               // set to -1 if your device reports the axis reversed

  // ---------- Launch / Physics ----------
  gravity: 4.0,               // in-game gravity (lower = longer airtime, easier catch)
  minHeight: 0.35,            // height from the softest flick
  maxHeight: 1.6,             // height from the strongest flick
  heightCurve: 0.6,           // < 1 = gentle flicks still go high
  spinBase: 0.5,              // spins on the softest flick (0.5 = exactly one flip)
  spinRange: 2.0,             // extra spins on the strongest flick
  spinAssist: 0.5,            // 0..1 pulls spin count toward a clean flip (easier)
  driftMax: 0.9,              // max sideways drift (pan radii) from tilt during the flick
  pitchDriftScale: 0.5,       // multiplier for forward/back drift
  driftRandom: 0.12,          // random drift amount

  // ---------- Pan movement (marble style) ----------
  panAccel: 9,                // pan acceleration at full tilt
  panDamping: 2.5,            // velocity damping
  panMaxSpeed: 3.5,           // max speed
  panRecenter: 3,             // pull back to centre while the pancake sits on the pan
  worldLimit: 1.6,            // how far the pan can travel from centre
  controlDelay: 0.2,          // ignore tilt for this long after a flick (stops the flick itself jerking the pan)

  // ---------- Catch / judging ----------
  catchRadius: 0.75,          // max shadow-to-pan-centre distance that still catches (pan radii)
  perfectTol: 35,             // angle off a clean flip that still scores Perfect (°)
  okTol: 80,                  // angle off that still scores Ok (on its side); beyond = Miss (wrong side)

  // ---------- Score ----------
  scorePerfect: 100,
  scoreOk: 40,
  heightBonus: 40,            // bonus points per unit of height (Perfect only)
  comboStep: 0.5,             // multiplier added per consecutive Perfect
  maxMultiplier: 4,
  maxMisses: 3,
  resultShowTime: 1.0,        // how long the result stays on the pan (s)

  // ---------- Desktop fallback ----------
  chargeTime: 1.0,            // seconds of holding Space for full power
};

// Values exposed as sliders in the debug panel (label = English, th = Thai)
export const TUNABLES = [
  { group: 'Flip', th: 'การกวัก (Flip)' },
  { key: 'armAngle', label: 'Dip angle before flick (°)', th: 'มุมเอียงลงก่อนกวัก (°)', min: 2, max: 25, step: 0.5 },
  { key: 'flickThreshold', label: 'Min flick rate (°/s)', th: 'แรงกวักขั้นต่ำ (°/s)', min: 30, max: 500, step: 5 },
  { key: 'strongFlick', label: 'Flick rate for max height (°/s)', th: 'แรงกวักที่ได้สูงสุด (°/s)', min: 150, max: 1200, step: 10 },
  { key: 'releaseRatio', label: 'Release when rate < peak ×', th: 'ปล่อยเมื่อ rate < peak ×', min: 0.1, max: 0.9, step: 0.05 },
  { key: 'armWindowMs', label: 'Flick window after arm (ms)', th: 'ช่วงเวลากวักหลัง arm (ms)', min: 100, max: 1500, step: 50 },
  { key: 'flickAxis', label: 'Flick detection axis', th: 'แกนที่ใช้ตรวจกวัก', options: ['beta', 'mag'] },
  { key: 'flickSign', label: 'Beta axis direction', th: 'ทิศแกน beta', options: [1, -1] },
  { group: 'Height / spin', th: 'ความสูง / การหมุน' },
  { key: 'heightCurve', label: 'Height curve (<1 = easier)', th: 'โค้งความสูง (<1 = ง่าย)', min: 0.2, max: 2, step: 0.05 },
  { key: 'minHeight', label: 'Min height', th: 'ความสูงต่ำสุด', min: 0.1, max: 1, step: 0.05 },
  { key: 'maxHeight', label: 'Max height', th: 'ความสูงสูงสุด', min: 0.5, max: 3, step: 0.05 },
  { key: 'gravity', label: 'Gravity', th: 'แรงโน้มถ่วง', min: 1, max: 12, step: 0.1 },
  { key: 'spinAssist', label: 'Flip assist', th: 'ช่วยหมุนให้กลับด้าน', min: 0, max: 1, step: 0.05 },
  { key: 'driftMax', label: 'Max drift', th: 'ระยะเบี่ยงสูงสุด', min: 0, max: 2, step: 0.05 },
  { group: 'Tilt / pan', th: 'การเอียง / กระทะ' },
  { key: 'tiltMaxDeg', label: 'Full-tilt angle (°)', th: 'มุมเอียงเต็มที่ (°)', min: 5, max: 40, step: 1 },
  { key: 'tiltFilterTau', label: 'Low-pass τ (s)', min: 0.01, max: 0.4, step: 0.01 },
  { key: 'tiltDeadzone', label: 'Deadzone (°)', min: 0, max: 6, step: 0.25 },
  { key: 'panAccel', label: 'Pan acceleration', th: 'ความเร่งกระทะ', min: 1, max: 25, step: 0.5 },
  { key: 'panDamping', label: 'Pan damping', th: 'แรงหน่วงกระทะ', min: 0, max: 8, step: 0.1 },
  { group: 'Catching', th: 'การรับ' },
  { key: 'catchRadius', label: 'Catch radius', th: 'รัศมีรับ', min: 0.3, max: 1.2, step: 0.05 },
  { key: 'perfectTol', label: 'Perfect ± (°)', min: 5, max: 90, step: 1 },
  { key: 'okTol', label: 'Ok ± (°)', min: 30, max: 170, step: 1 },
];

const STORAGE_KEY = 'pancakeflip.config.v1';

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    const out = {};
    for (const k of Object.keys(obj)) if (k in DEFAULTS) out[k] = obj[k];
    return out;
  } catch {
    return {};
  }
}

// Single shared object; edits take effect immediately
export const CONFIG = { ...DEFAULTS, ...loadSaved() };

export function saveConfig() {
  try {
    const diff = {};
    for (const k of Object.keys(DEFAULTS)) if (CONFIG[k] !== DEFAULTS[k]) diff[k] = CONFIG[k];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(diff));
  } catch { /* localStorage unavailable (e.g. private mode), skip */ }
}

export function resetConfig() {
  Object.assign(CONFIG, DEFAULTS);
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

export function loadBest() {
  try { return Number(localStorage.getItem('pancakeflip.best')) || 0; } catch { return 0; }
}

export function saveBest(v) {
  try { localStorage.setItem('pancakeflip.best', String(v)); } catch { /* ignore */ }
}
