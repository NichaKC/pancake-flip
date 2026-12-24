// Pure physics (no DOM): launch, flight, pan movement, judging

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// Turn flick strength (peak °/s) + tilt at flick time → flight parameters
export function launchParams(peak, tiltDeg, cfg, rand = Math.random) {
  const span = Math.max(1, cfg.strongFlick - cfg.flickThreshold);
  const n = clamp((peak - cfg.flickThreshold) / span, 0, 1);
  const k = Math.pow(n, cfg.heightCurve);
  const h = lerp(cfg.minHeight, cfg.maxHeight, k);
  const vz = Math.sqrt(2 * cfg.gravity * h);
  const T = (2 * vz) / cfg.gravity; // total airtime

  // number of spins: n.5 turns = clean flip
  let rotations = cfg.spinBase + k * cfg.spinRange;
  const target = Math.floor(rotations) + 0.5;
  rotations += (target - rotations) * cfg.spinAssist;

  const tx = clamp(tiltDeg.x / cfg.tiltMaxDeg, -1, 1);
  const ty = clamp(tiltDeg.y / cfg.tiltMaxDeg, -1, 1);
  const dx = tx * cfg.driftMax + (rand() * 2 - 1) * cfg.driftRandom;
  const dy = ty * cfg.driftMax * cfg.pitchDriftScale + (rand() * 2 - 1) * cfg.driftRandom;

  return {
    strength: n, k, h, vz, T, rotations,
    spin: (rotations * 360) / T, // °/s
    vx: dx / T,
    vy: dy / T,
  };
}

// Create an airborne pancake from the pan position
export function makeFlying(pan, L) {
  return {
    state: 'flying',
    x0: pan.x, y0: pan.y,
    x: pan.x, y: pan.y, z: 0,
    vx: L.vx, vy: L.vy, vz: L.vz,
    spin: L.spin, angle: 0,
    t: 0, T: L.T, h: L.h, rotations: L.rotations, strength: L.strength,
  };
}

// Returns true when z reaches 0 (back at pan level)
export function stepPancake(p, dt, g) {
  p.t = Math.min(p.T, p.t + dt);
  const t = p.t;
  p.x = p.x0 + p.vx * t;
  p.y = p.y0 + p.vy * t;
  p.z = Math.max(0, p.vz * t - 0.5 * g * t * t);
  p.angle = p.spin * t;
  return p.t >= p.T;
}

// Pan moves like a rolling marble: tilt = acceleration
export function stepPan(pan, tilt, dt, cfg, recenter) {
  let ax = tilt.x * cfg.panAccel;
  let ay = tilt.y * cfg.panAccel;
  if (recenter) {
    ax -= pan.x * cfg.panRecenter * 4 + pan.vx * cfg.panRecenter;
    ay -= pan.y * cfg.panRecenter * 4 + pan.vy * cfg.panRecenter;
  }
  pan.vx += ax * dt;
  pan.vy += ay * dt;
  const damp = Math.exp(-cfg.panDamping * dt);
  pan.vx *= damp;
  pan.vy *= damp;
  const sp = Math.hypot(pan.vx, pan.vy);
  if (sp > cfg.panMaxSpeed) {
    pan.vx *= cfg.panMaxSpeed / sp;
    pan.vy *= cfg.panMaxSpeed / sp;
  }
  pan.x += pan.vx * dt;
  pan.y += pan.vy * dt;
  const L = cfg.worldLimit;
  if (pan.x > L) { pan.x = L; pan.vx = Math.min(0, pan.vx); }
  if (pan.x < -L) { pan.x = -L; pan.vx = Math.max(0, pan.vx); }
  if (pan.y > L) { pan.y = L; pan.vy = Math.min(0, pan.vy); }
  if (pan.y < -L) { pan.y = -L; pan.vy = Math.max(0, pan.vy); }
}

export function normAngle(a) {
  return ((a % 360) + 360) % 360;
}

// Judge the landing
export function judgeLanding(p, pan, cfg) {
  const dist = Math.hypot(p.x - pan.x, p.y - pan.y);
  const ang = normAngle(p.angle);
  const off = Math.abs(ang - 180); // 0 = clean flip
  if (dist > cfg.catchRadius) return { result: 'miss', reason: 'floor', dist, off };
  if (off <= cfg.perfectTol) return { result: 'perfect', dist, off };
  if (off <= cfg.okTol) return { result: 'ok', dist, off };
  return { result: 'miss', reason: 'wrong-side', dist, off };
}
