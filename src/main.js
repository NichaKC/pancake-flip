// Entry point: wires sensors + game + render + UI together

import { CONFIG, loadBest, saveBest } from './config.js';
import { Sensors } from './sensors.js';
import { Game } from './game.js';
import { Renderer } from './render.js';
import { DebugPanel } from './debug.js';
import { Sfx, buzz } from './audio.js';
import { t, num, applyStatic, toggleLang, onLangChange } from './i18n.js';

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
  $('#btn-lang').hidden = name === null; // in-game the HUD has its own language button
}

function updateHud() {
  $('#score').textContent = num(game.score);
  const m = game.multiplier;
  $('#combo').textContent = game.streak >= 2 ? t('hud.combo', { n: game.streak, m: m.toFixed(1) }) : '';
  const lives = CONFIG.maxMisses - game.misses;
  $('#lives').textContent = '🥞'.repeat(Math.max(0, lives)) + '🫥'.repeat(Math.max(0, game.misses));
}

let toastTimer = 0;
let toastKey = null;
function toast(key, ms = 3500) {
  const el = $('#toast');
  toastKey = key;
  el.textContent = t(key);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

let hintKey = null;
function setHint(key) {
  hintKey = key || null;
  const el = $('#hint');
  el.textContent = key ? t(key) : '';
  el.hidden = !key;
}
function hideHint() {
  if (game.catches + game.misses === 0) return; // only hide after the first round
  hintKey = null;
  $('#hint').hidden = true;
}

function renderBest() {
  $('#best').textContent = best ? t('best', { n: num(best) }) : '';
}

// ---------- Language ----------
let busy = false;       // start button is showing "connecting…"
let permState = null;   // last sensor-permission failure, re-rendered on language change
let overNewBest = false;
let calibStill = null;

function refreshDynamicText() {
  renderBest();
  $('#btn-start').textContent = t(busy ? 'start.connecting' : 'start.btn');
  if (permState !== null) renderPermError();
  if (hintKey) $('#hint').textContent = t(hintKey);
  if (toastKey && !$('#toast').hidden) $('#toast').textContent = t(toastKey);
  $('#calib-text').textContent = t(calibStill === null ? 'calib.measuring' : calibStill ? 'calib.still' : 'calib.moving');
  if (game.over) renderGameOverText();
  updateHud();
}

applyStatic();
refreshDynamicText();
onLangChange(refreshDynamicText);
$('#btn-lang').addEventListener('click', toggleLang);
$('#btn-lang-hud').addEventListener('click', toggleLang);

// ---------- Start ----------
let started = false;
$('#btn-start').addEventListener('click', () => {
  // Important: the iOS sensor-permission request must be the first thing in the click handler
  const permPromise = params.has('desktop') ? Promise.resolve('granted') : sensors.requestPermission();
  sfx.init();
  const lockPromise = isTouch ? tryLockPortrait() : Promise.resolve(true);
  permPromise.then(async (perm) => {
    let forceDesktop = params.has('desktop');
    if (perm !== 'granted') {
      // On a computer (no touchscreen) there are no sensors anyway → go straight to keyboard mode
      if (isTouch) {
        showPermError(perm);
        return;
      }
      forceDesktop = true;
    }
    permState = null;
    $('#perm-msg').hidden = true;
    $('#btn-start').disabled = true;
    busy = true;
    $('#btn-start').textContent = t('start.connecting');
    const mode = started ? sensors.mode : await sensors.start({ forceDesktop });
    started = true;
    $('#btn-start').disabled = false;
    busy = false;
    $('#btn-start').textContent = t('start.btn');
    document.body.classList.toggle('desktop', mode === 'desktop');
    if (mode === 'desktop' && isTouch) {
      toast('toast.noGyro', 5000);
    }
    const locked = await lockPromise;
    if (!locked && isTouch) toast('toast.noLock', 5000);
    requestWakeLock();
    await runCalibration();
    startRound();
  });
});

function showPermError(perm) {
  permState = String(perm);
  renderPermError();
}
function renderPermError() {
  const el = $('#perm-msg');
  el.hidden = false;
  el.innerHTML = t('perm.html', { perm: escapeHtml(permState) });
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
  calibStill = null;
  txt.textContent = t('calib.measuring');
  await sensors.calibrate((p, still) => {
    bar.style.width = Math.round(p * 100) + '%';
    calibStill = !!still;
    txt.textContent = t(still ? 'calib.still' : 'calib.moving');
  });
  sfx.beep();
  buzz(30);
}

function startRound() {
  game.reset();
  game.running = true;
  show(null);
  updateHud();
  setHint(sensors.mode === 'device' ? 'hint.device' : (isTouch ? 'hint.touch' : 'hint.desktop'));
}

function showGameOver() {
  overNewBest = game.score > best;
  if (overNewBest) {
    best = game.score;
    saveBest(best);
  }
  renderGameOverText();
  setHint('');
  show('over');
}

function renderGameOverText() {
  $('#over-best').textContent = overNewBest ? t('over.newBest') : t('best', { n: num(best) });
  $('#over-score').textContent = num(game.score);
  $('#over-stats').textContent = t('over.stats', { p: game.perfects, c: game.catches, s: game.bestStreak });
  renderBest();
}

$('#btn-again').addEventListener('click', () => {
  sfx.init();
  requestWakeLock();
  startRound();
});

$('#btn-recal').addEventListener('click', async () => {
  if (sensors.mode !== 'device') { toast('toast.noCalib'); return; }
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
  } catch { /* iOS has no fullscreen API */ }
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
  } catch { /* unsupported or denied */ }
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

// For debugging from the console
window.pancake = { game, sensors, CONFIG, debug };
