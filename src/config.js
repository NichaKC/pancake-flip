// ค่าที่จูนได้ทั้งหมดของเกมรวมไว้ที่นี่
// หน่วยระยะในเกม: 1 = รัศมีกระทะ, ความสูงเป็น "เมตรเกม", เวลาเป็นวินาที, มุมเป็นองศา

export const DEFAULTS = {
  // ---------- Sensors / Calibration ----------
  calibrationTime: 1.5,       // วินาทีที่ต้องถือนิ่งเพื่อหา baseline
  calibrationStillRate: 45,   // ถ้า rotationRate (°/s) เกินนี้ระหว่าง calibrate จะเริ่มนับใหม่
  calibrationMaxTime: 6,      // calibrate นานสุดเท่านี้แล้วยอมรับค่าที่มี
  tiltFilterTau: 0.08,        // time constant ของ low-pass filter มุมเอียง (วินาที) มาก = นุ่มแต่หน่วง
  tiltDeadzone: 1.5,          // มุมเอียงน้อยกว่านี้ (°) ถือว่าไม่เอียง
  tiltMaxDeg: 18,             // เอียงเท่านี้ (°) = แรงเลื่อนกระทะเต็มที่

  // ---------- Flip detection (state machine) ----------
  armAngle: 7,                // ต้องเอียงหน้ากระทะลงต่ำกว่า baseline เกินกี่องศาถึงจะ ARMED
  armWindowMs: 600,           // หลังเงยกลับขึ้นมาแล้ว ยังกวักได้ภายในกี่ ms
  flickThreshold: 120,        // rotation rate (°/s) ที่นับว่าเริ่มกวัก
  strongFlick: 420,           // rotation rate (°/s) ที่ได้ความสูงสูงสุด (ยิ่งต่ำยิ่งไม่ต้องกวักแรง)
  releaseRatio: 0.45,         // ปล่อยแพนเค้กเมื่อ rate ลดลงเหลือ < peak * ค่านี้
  maxFlickMs: 450,            // กวักนานสุดเท่านี้แล้วปล่อยเลย
  flickCooldownMs: 500,       // หน่วงหลังปล่อยก่อนตรวจจับครั้งต่อไป
  flickAxis: 'beta',          // 'beta' = ใช้แกน pitch อย่างเดียว (มีทิศ), 'mag' = ใช้ขนาดรวม 3 แกน
  flickSign: 1,               // ถ้าเครื่องรายงานทิศกลับด้าน ให้ตั้งเป็น -1

  // ---------- Launch / Physics ----------
  gravity: 4.0,               // แรงโน้มถ่วงในเกม (ต่ำ = ลอยนาน รับง่าย)
  minHeight: 0.35,            // ความสูงเมื่อกวักเบาสุด
  maxHeight: 1.6,             // ความสูงเมื่อกวักแรงสุด
  heightCurve: 0.6,           // < 1 = กวักเบา ๆ ก็ได้ความสูงเยอะ
  spinBase: 0.5,              // จำนวนรอบหมุนเมื่อกวักเบาสุด (0.5 = กลับด้านพอดี)
  spinRange: 2.0,             // จำนวนรอบที่เพิ่มขึ้นเมื่อกวักแรงสุด
  spinAssist: 0.5,            // 0..1 ดึงจำนวนรอบเข้าหา "กลับด้านพอดี" ช่วยให้ง่ายขึ้น
  driftMax: 0.9,              // ระยะเบี่ยงแนวนอนสูงสุด (หน่วยรัศมีกระทะ) จากการเอียงตอนกวัก
  pitchDriftScale: 0.5,       // ตัวคูณการเบี่ยงแนวหน้า-หลัง
  driftRandom: 0.12,          // ความสุ่มของการเบี่ยง

  // ---------- Pan movement (marble style) ----------
  panAccel: 9,                // ความเร่งของกระทะเมื่อเอียงเต็มที่
  panDamping: 2.5,            // แรงหน่วงความเร็ว
  panMaxSpeed: 3.5,           // ความเร็วสูงสุด
  panRecenter: 3,             // แรงดึงกระทะกลับกลางเมื่อแพนเค้กอยู่บนกระทะ
  worldLimit: 1.6,            // กระทะเลื่อนได้ไกลสุดจากจุดกลาง
  controlDelay: 0.2,          // หลังกวัก ไม่รับการเอียงกี่วินาที (กันกระทะกระตุกจากแรงกวัก)

  // ---------- Catch / judging ----------
  catchRadius: 0.75,          // ระยะเงา-กลางกระทะที่ยังรับได้ (หน่วยรัศมีกระทะ)
  perfectTol: 35,             // มุมคลาดจาก "กลับด้านพอดี" ที่ยังได้ Perfect (°)
  okTol: 80,                  // มุมคลาดที่ยังได้ Ok (ตะแคง) เกินกว่านี้ = Miss (คว่ำผิดด้าน)

  // ---------- Score ----------
  scorePerfect: 100,
  scoreOk: 40,
  heightBonus: 40,            // คะแนนพิเศษต่อความสูง 1 หน่วย (เฉพาะ Perfect)
  comboStep: 0.5,             // Perfect ติดกันเพิ่ม multiplier ครั้งละเท่านี้
  maxMultiplier: 4,
  maxMisses: 3,
  resultShowTime: 1.0,        // แสดงผลบนกระทะกี่วินาที

  // ---------- Desktop fallback ----------
  chargeTime: 1.0,            // กด Space ค้างกี่วินาทีถึงได้แรงสูงสุด
};

// ค่าที่โผล่เป็น slider ใน debug panel
export const TUNABLES = [
  { group: 'การกวัก (Flip)' },
  { key: 'armAngle', label: 'มุมเอียงลงก่อนกวัก (°)', min: 2, max: 25, step: 0.5 },
  { key: 'flickThreshold', label: 'แรงกวักขั้นต่ำ (°/s)', min: 30, max: 500, step: 5 },
  { key: 'strongFlick', label: 'แรงกวักที่ได้สูงสุด (°/s)', min: 150, max: 1200, step: 10 },
  { key: 'releaseRatio', label: 'ปล่อยเมื่อ rate < peak ×', min: 0.1, max: 0.9, step: 0.05 },
  { key: 'armWindowMs', label: 'ช่วงเวลากวักหลัง arm (ms)', min: 100, max: 1500, step: 50 },
  { key: 'flickAxis', label: 'แกนที่ใช้ตรวจกวัก', options: ['beta', 'mag'] },
  { key: 'flickSign', label: 'ทิศแกน beta', options: [1, -1] },
  { group: 'ความสูง / การหมุน' },
  { key: 'heightCurve', label: 'โค้งความสูง (<1 = ง่าย)', min: 0.2, max: 2, step: 0.05 },
  { key: 'minHeight', label: 'ความสูงต่ำสุด', min: 0.1, max: 1, step: 0.05 },
  { key: 'maxHeight', label: 'ความสูงสูงสุด', min: 0.5, max: 3, step: 0.05 },
  { key: 'gravity', label: 'แรงโน้มถ่วง', min: 1, max: 12, step: 0.1 },
  { key: 'spinAssist', label: 'ช่วยหมุนให้กลับด้าน', min: 0, max: 1, step: 0.05 },
  { key: 'driftMax', label: 'ระยะเบี่ยงสูงสุด', min: 0, max: 2, step: 0.05 },
  { group: 'การเอียง / กระทะ' },
  { key: 'tiltMaxDeg', label: 'มุมเอียงเต็มที่ (°)', min: 5, max: 40, step: 1 },
  { key: 'tiltFilterTau', label: 'Low-pass τ (s)', min: 0.01, max: 0.4, step: 0.01 },
  { key: 'tiltDeadzone', label: 'Deadzone (°)', min: 0, max: 6, step: 0.25 },
  { key: 'panAccel', label: 'ความเร่งกระทะ', min: 1, max: 25, step: 0.5 },
  { key: 'panDamping', label: 'แรงหน่วงกระทะ', min: 0, max: 8, step: 0.1 },
  { group: 'การรับ' },
  { key: 'catchRadius', label: 'รัศมีรับ', min: 0.3, max: 1.2, step: 0.05 },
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

// อ็อบเจกต์เดียวที่ทุกโมดูลใช้ร่วมกัน แก้ค่าแล้วมีผลทันที
export const CONFIG = { ...DEFAULTS, ...loadSaved() };

export function saveConfig() {
  try {
    const diff = {};
    for (const k of Object.keys(DEFAULTS)) if (CONFIG[k] !== DEFAULTS[k]) diff[k] = CONFIG[k];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(diff));
  } catch { /* localStorage ใช้ไม่ได้ (เช่น private mode) ก็ข้ามไป */ }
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
