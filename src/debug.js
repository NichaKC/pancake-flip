// Debug overlay: live sensor values + rotationRate graph + tuning sliders

import { CONFIG, TUNABLES, saveConfig, resetConfig } from './config.js';
import { getLang, onLangChange } from './i18n.js';

export class DebugPanel {
  constructor(root, sensors, game) {
    this.root = root;
    this.sensors = sensors;
    this.game = game;
    this.visible = false;
    this.values = root.querySelector('#dbg-values');
    this.graph = root.querySelector('#dbg-graph');
    this.gctx = this.graph.getContext('2d');
    this.sliders = root.querySelector('#dbg-sliders');
    this._lastText = 0;
    this._buildSliders();
    root.querySelector('#dbg-reset').addEventListener('click', () => {
      resetConfig();
      this._buildSliders();
    });
    root.querySelector('#dbg-close').addEventListener('click', () => this.toggle(false));
    onLangChange(() => this._buildSliders());
  }

  toggle(force) {
    this.visible = force ?? !this.visible;
    this.root.hidden = !this.visible;
  }

  _buildSliders() {
    this.sliders.innerHTML = '';
    for (const t of TUNABLES) {
      if (t.group) {
        const h = document.createElement('div');
        h.className = 'dbg-group';
        h.textContent = getLang() === 'th' && t.th ? t.th : t.group;
        this.sliders.appendChild(h);
        continue;
      }
      const row = document.createElement('label');
      row.className = 'dbg-row';
      const name = document.createElement('span');
      name.className = 'dbg-name';
      name.textContent = getLang() === 'th' && t.th ? t.th : t.label;
      const val = document.createElement('span');
      val.className = 'dbg-val';
      let input;
      if (t.options) {
        input = document.createElement('select');
        for (const o of t.options) {
          const op = document.createElement('option');
          op.value = String(o);
          op.textContent = String(o);
          input.appendChild(op);
        }
        input.value = String(CONFIG[t.key]);
        input.addEventListener('change', () => {
          const v = input.value;
          CONFIG[t.key] = typeof t.options[0] === 'number' ? Number(v) : v;
          saveConfig();
        });
      } else {
        input = document.createElement('input');
        input.type = 'range';
        input.min = t.min;
        input.max = t.max;
        input.step = t.step;
        input.value = CONFIG[t.key];
        val.textContent = fmt(CONFIG[t.key]);
        input.addEventListener('input', () => {
          CONFIG[t.key] = Number(input.value);
          val.textContent = fmt(CONFIG[t.key]);
          saveConfig();
        });
      }
      row.append(name, val, input);
      this.sliders.appendChild(row);
    }
  }

  update() {
    if (!this.visible) return;
    const s = this.sensors;
    const nowMs = performance.now();
    if (nowMs - this._lastText > 80) {
      this._lastText = nowMs;
      const f = s.flick;
      const tilt = s.getTilt();
      const p = this.game.pancake;
      this.values.textContent =
        `mode: ${s.mode}  rate: ${s.rateSource}\n` +
        `beta  ${f1(s.raw.beta)}  (filt ${f1(s.filt.beta)}, base ${f1(s.base.beta)})\n` +
        `gamma ${f1(s.raw.gamma)}  (filt ${f1(s.filt.gamma)}, base ${f1(s.base.gamma)})\n` +
        `rot α ${f0(s.rate.alpha)}  β ${f0(s.rate.beta)}  γ ${f0(s.rate.gamma)} °/s\n` +
        `flip: ${f.state}  metric ${f0(f.metric)}  peak ${f0(f.peak)}  last ${f0(f.lastPeak)}\n` +
        `tilt x ${tilt.x.toFixed(2)} y ${tilt.y.toFixed(2)}  pancake: ${p.state}` +
        (p.state === 'flying' ? `  z ${p.z.toFixed(2)} h ${p.h.toFixed(2)} rot ${p.rotations.toFixed(2)}` : '') +
        (this.game.lastResult ? `\nlast: ${this.game.lastResult.result}${this.game.lastResult.reason ? ' (' + this.game.lastResult.reason + ')' : ''}  dist ${this.game.lastResult.dist.toFixed(2)}  off ${f0(this.game.lastResult.off)}°` : '');
    }
    this._drawGraph();
  }

  _drawGraph() {
    const c = this.graph;
    const ctx = this.gctx;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, w, h);
    const range = Math.max(300, CONFIG.strongFlick * 1.2);
    const yOf = (v) => h / 2 - (v / range) * (h / 2);
    // zero line and thresholds
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.moveTo(0, yOf(0)); ctx.lineTo(w, yOf(0)); ctx.stroke();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#ffcc33';
    ctx.beginPath(); ctx.moveTo(0, yOf(CONFIG.flickThreshold)); ctx.lineTo(w, yOf(CONFIG.flickThreshold)); ctx.stroke();
    ctx.strokeStyle = '#ff6655';
    ctx.beginPath(); ctx.moveTo(0, yOf(CONFIG.strongFlick)); ctx.lineTo(w, yOf(CONFIG.strongFlick)); ctx.stroke();
    ctx.setLineDash([]);

    const hist = this.sensors.history;
    if (hist.length < 2) return;
    const tEnd = performance.now() / 1000;
    const xOf = (t) => w - ((tEnd - t) / 3) * w;
    for (const [key, color] of [['a', '#ff6b8b'], ['b', '#6bff9a'], ['g', '#6bb8ff']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = key === 'b' ? 2 : 1.2;
      ctx.beginPath();
      hist.forEach((s, i) => {
        const x = xOf(s.t);
        const y = Math.max(0, Math.min(h, yOf(s[key])));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.font = '10px monospace';
    ctx.fillText('α', 4, 11);
    ctx.fillStyle = '#6bff9a'; ctx.fillText('β', 16, 11);
    ctx.fillStyle = '#6bb8ff'; ctx.fillText('γ', 28, 11);
    ctx.fillStyle = '#ffcc33'; ctx.fillText('threshold', 40, 11);
    ctx.fillStyle = '#ff6655'; ctx.fillText('strong', 100, 11);
  }
}

const fmt = (v) => (Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(2));
const f1 = (v) => (v == null ? '—' : v.toFixed(1).padStart(6));
const f0 = (v) => (v == null ? '—' : v.toFixed(0).padStart(5));
