// จุดเริ่มต้น: เชื่อม sensors + game + render + UI

import { CONFIG, loadBest, saveBest } from './config.js';
import { Sensors } from './sensors.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { DebugPanel } from './debug.js';
import { Sfx, buzz } from './audio.js';

const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

const sfx = new Sfx();
const sensors = new Sensors();
const renderer = new Renderer($('#game'));
let best = loadBest();

const game = new Game(CONFIG, {
  onLaunch(L) {
    sfx.flip(L.strength);
    buzz(20);
    hideHint();
  },
  onResult(res) {
    if (res.result === 'perfect') { sfx.perfect(game.streak); buzz([30, 40, 60]); }
    else if (res.result === 'ok') { sfx.ok(); buzz(40); }
    else { sfx.miss(); buzz([120, 60, 120]); }
    updateHud();
  },
  onGameOver() {
    sfx.gameOver();
    showGameOver();
  },
});

const debug = new DebugPanel($('#debug'), sensors, game);

sensors.onFlick = (peak, tilt) => {
  game.launch(peak, tilt);
};

// ---------- UI ----------
const screens = {
  start: $('#screen-start'),
  calib: $('#screen-calib'),
  over: $('#screen-over'),
};
function show(name) {
  for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
  $('#hud').hidden = name !== null;
}

function updateHud() {
  $('#score').textContent = game.score.toLocaleString('th-TH');
  const m = game.multiplier;
  $('#combo').textContent = game.streak >= 2 ? `Combo ${game.streak} · x${m.toFixed(1)}` : '';
  const lives = CONFIG.maxMisses - game.misses;
  $('#lives').textContent = '🥞'.repeat(Math.max(0, lives)) + '🫥'.repeat(Math.max(0, game.misses));
}

let toastTimer = 0;
function toast(msg, ms = 3500) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

function setHint(text) {
  const el = $('#hint');
  el.textContent = text;
  el.hidden = !text;
}
function hideHint() {
  if (game.catches + game.misses === 0) return; // ซ่อนหลังรอบแรกเท่านั้น
  $('#hint').hidden = true;
}

$('#best').textContent = best ? `สถิติสูงสุด: ${best.toLocaleString('th-TH')}` : '';

// ---------- เริ่มเกม ----------
let started = false;
$('#btn-start').addEventListener('click', () => {
  // สำคัญ: ขอสิทธิ์เซ็นเซอร์ (iOS) ต้องเป็นสิ่งแรกใน click handler
  const permPromise = params.has('desktop') ? Promise.resolve('granted') : sensors.requestPermission();
  sfx.init();
  const lockPromise = isTouch ? tryLockPortrait() : Promise.resolve(true);
  permPromise.then(async (perm) => {
    let forceDesktop = params.has('desktop');
    if (perm !== 'granted') {
      // บนคอม (ไม่มีจอสัมผัส) ไม่มีเซ็นเซอร์อยู่แล้ว → ไปโหมดคีย์บอร์ดเลย
      if (isTouch) {
        showPermError(perm);
        return;
      }
      forceDesktop = true;
    }
    $('#perm-msg').hidden = true;
    $('#btn-start').disabled = true;
    $('#btn-start').textContent = 'กำลังเชื่อมต่อเซ็นเซอร์…';
    const mode = started ? sensors.mode : await sensors.start({ forceDesktop });
    started = true;
    $('#btn-start').disabled = false;
    $('#btn-start').textContent = 'เริ่มเกม 🍳';
    document.body.classList.toggle('desktop', mode === 'desktop');
    if (mode === 'desktop' && isTouch) {
      toast('ไม่พบเซ็นเซอร์ไจโร — ใช้โหมดแตะ/เมาส์แทน (แตะค้างแล้วปล่อยเพื่อพลิก)', 5000);
    }
    const locked = await lockPromise;
    if (!locked && isTouch) toast('ล็อกจอแนวตั้งไม่ได้ — แนะนำให้ปิด "หมุนจออัตโนมัติ" ก่อนเล่น', 5000);
    requestWakeLock();
    await runCalibration();
    startRound();
  });
});

function showPermError(perm) {
  const el = $('#perm-msg');
  el.hidden = false;
  el.innerHTML =
    '<b>ไม่ได้รับสิทธิ์เข้าถึงเซ็นเซอร์การเคลื่อนไหว 😢</b><br>' +
    'เกมนี้ต้องใช้ไจโรสโคปเพื่อรู้ว่าคุณกวักกระทะ<br>' +
    'บน iPhone: กด "อนุญาต" เมื่อมีหน้าต่างถาม ถ้าเคยกด "ไม่อนุญาต" ไปแล้ว ให้ปิดแท็บนี้แล้วเปิดใหม่ ' +
    'หรือไปที่ การตั้งค่า › Safari › ขั้นสูง › ข้อมูลเว็บไซต์ แล้วลบข้อมูลของเว็บนี้ จากนั้นลองใหม่<br>' +
    '<small>(' + escapeHtml(String(perm)) + ')</small><br>' +
    '<a href="?desktop=1">หรือเล่นแบบไม่ใช้เซ็นเซอร์</a>';
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

async function runCalibration() {
  if (sensors.mode !== 'device') return;
  show('calib');
  const bar = $('#calib-fill');
  const txt = $('#calib-text');
  bar.style.width = '0%';
  await sensors.calibrate((p, still) => {
    bar.style.width = Math.round(p * 100) + '%';
    txt.textContent = still ? 'ดีมาก ถือนิ่ง ๆ ไว้…' : 'ขยับอยู่นะ ลองถือให้นิ่งกว่านี้';
  });
  sfx.beep();
  buzz(30);
}

function startRound() {
  game.reset();
  game.running = true;
  show(null);
  updateHud();
  setHint(sensors.mode === 'device'
    ? 'เอียงหน้ากระทะลงนิดนึง แล้วกวักขึ้นเร็ว ๆ!'
    : (isTouch ? 'แตะค้างแล้วปล่อยเพื่อพลิก · ลากนิ้วเพื่อเลื่อนกระทะ' : 'กด Space ค้างแล้วปล่อยเพื่อพลิก · เมาส์/ลูกศรเลื่อนกระทะ'));
}

function showGameOver() {
  if (game.score > best) {
    best = game.score;
    saveBest(best);
    $('#over-best').textContent = '🏆 สถิติใหม่!';
  } else {
    $('#over-best').textContent = `สถิติสูงสุด: ${best.toLocaleString('th-TH')}`;
  }
  $('#over-score').textContent = game.score.toLocaleString('th-TH');
  $('#over-stats').textContent = `Perfect ${game.perfects} ครั้ง · รับได้ ${game.catches} ครั้ง · Combo สูงสุด ${game.bestStreak}`;
  $('#best').textContent = `สถิติสูงสุด: ${best.toLocaleString('th-TH')}`;
  setHint('');
  show('over');
}

$('#btn-again').addEventListener('click', () => {
  sfx.init();
  requestWakeLock();
  startRound();
});

$('#btn-recal').addEventListener('click', async () => {
  if (sensors.mode !== 'device') { toast('โหมดเดสก์ท็อปไม่ต้อง calibrate'); return; }
  const wasRunning = game.running;
  game.running = false;
  await runCalibration();
  show(wasRunning || !game.over ? null : 'over');
  game.running = wasRunning;
});

$('#btn-debug').addEventListener('click', () => debug.toggle());
if (params.has('debug')) debug.toggle(true);

// ---------- Desktop / touch fallback input ----------
const canvas = $('#game');
function pointerTilt(e) {
  const S = renderer.S * 1.3;
  sensors.setPointer((e.clientX - renderer.cx) / S, (e.clientY - renderer.cy) / S);
}
canvas.addEventListener('pointermove', (e) => { if (sensors.mode === 'desktop') pointerTilt(e); });
canvas.addEventListener('pointerdown', (e) => {
  if (sensors.mode !== 'desktop' || !game.running) return;
  if (e.pointerType !== 'mouse') pointerTilt(e);
  sensors.pointerDown();
});
window.addEventListener('pointerup', () => { if (sensors.mode === 'desktop') sensors.pointerUp(); });
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') sensors.mouseTilt = null; });

// ---------- Orientation lock / wake lock ----------
async function tryLockPortrait() {
  try {
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    }
  } catch { /* iOS ไม่รองรับ fullscreen */ }
  try {
    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('portrait');
      return true;
    }
  } catch { /* ignore */ }
  return false;
}

let wakeLock = null;
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch { /* ไม่รองรับหรือถูกปฏิเสธ */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && game.running) requestWakeLock();
});

// ---------- Main loop ----------
let last = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
  last = ts;
  sensors.canFlip = game.canFlip;
  sensors.update();
  sensors.canFlip = game.canFlip;
  game.update(dt, game.running ? sensors.getTilt() : { x: 0, y: 0 });
  renderer.draw(game, CONFIG, { charge: sensors.chargeLevel() });
  debug.update();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// สำหรับดีบักผ่าน console
window.pancake = { game, sensors, CONFIG, debug };
