// Draws everything with Canvas 2D: kitchen floor, pan, pancake shadow, pancake on the pan, effects

import { clamp } from './physics.js';
import { t as tr } from './i18n.js';

const PANCAKE_R = 0.42; // pancake radius (in pan radii)
const TILE = 0.5;       // floor tile size

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
    this.S = Math.min(w * 0.42, h * 0.3);
    this.cx = w / 2;
    this.cy = h * 0.47;
  }

  // world/relative → screen
  rel(x, y) {
    return [this.cx + x * this.S, this.cy + y * this.S];
  }

  draw(game, cfg, extra = {}) {
    const { ctx } = this;
    const { pan } = game;
    ctx.clearRect(0, 0, this.w, this.h);
    this._floor(pan);
    for (const d of game.decals) this._splat(d, pan);
    this._pan(game, cfg);

    const p = game.pancake;
    if (p.state === 'flying') {
      this._shadow(p, pan, cfg);
    } else if (p.state === 'onPan') {
      const s = easeOutBack(p.appear);
      // pancake slides a little with inertia
      const [x, y] = this.rel(-pan.vx * 0.04, -pan.vy * 0.04);
      this._pancake(x, y, PANCAKE_R * this.S * s, { face: 'raw', mood: 'sleepy' });
    } else if (p.state === 'landed') {
      const [x, y] = this.rel(p.rx, p.ry);
      const pop = 1 + 0.12 * Math.max(0, p.timer - cfg.resultShowTime + 0.25) * 4;
      if (p.face === 'cooked') {
        this._pancake(x, y, PANCAKE_R * this.S * pop, { face: 'cooked', mood: 'happy', butter: true });
      } else if (p.face === 'side') {
        this._pancake(x, y, PANCAKE_R * this.S, { face: 'half', mood: 'meh', squish: 0.62, tilt: 0.25 });
      } else {
        this._pancake(x, y, PANCAKE_R * this.S, { face: 'raw', mood: 'sad' });
      }
    }

    this._particles(game);
    if (p.state === 'flying') this._offscreenArrow(p, pan);
    this._popups(game);
    if (extra.charge > 0) this._chargeRing(extra.charge);
  }

  // ---------- Kitchen floor (scrolls opposite the pan) ----------
  _floor(pan) {
    const { ctx, S, w, h } = this;
    const x0 = pan.x - this.cx / S;
    const y0 = pan.y - this.cy / S;
    const x1 = pan.x + (w - this.cx) / S;
    const y1 = pan.y + (h - this.cy) / S;
    ctx.fillStyle = '#fbe9cf';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f6d7b0';
    for (let ix = Math.floor(x0 / TILE); ix <= Math.ceil(x1 / TILE); ix++) {
      for (let iy = Math.floor(y0 / TILE); iy <= Math.ceil(y1 / TILE); iy++) {
        if ((ix + iy) & 1) {
          const [sx, sy] = this.rel(ix * TILE - pan.x, iy * TILE - pan.y);
          ctx.fillRect(sx, sy, TILE * S + 0.5, TILE * S + 0.5);
        }
      }
    }
    // grout lines
    ctx.strokeStyle = 'rgba(200,150,110,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let ix = Math.floor(x0 / TILE); ix <= Math.ceil(x1 / TILE); ix++) {
      const [sx] = this.rel(ix * TILE - pan.x, 0);
      ctx.moveTo(sx, 0); ctx.lineTo(sx, h);
    }
    for (let iy = Math.floor(y0 / TILE); iy <= Math.ceil(y1 / TILE); iy++) {
      const [, sy] = this.rel(0, iy * TILE - pan.y);
      ctx.moveTo(0, sy); ctx.lineTo(w, sy);
    }
    ctx.stroke();
  }

  _splat(d, pan) {
    const { ctx, S } = this;
    const [x, y] = this.rel(d.x - pan.x, d.y - pan.y);
    const r = PANCAKE_R * S * 1.05;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(d.rot);
    ctx.fillStyle = 'rgba(120,80,40,0.15)';
    blob(ctx, 4, 4, r * 1.02, d.seed);
    ctx.fill();
    ctx.fillStyle = '#f3dca0';
    blob(ctx, 0, 0, r, d.seed);
    ctx.fill();
    ctx.strokeStyle = '#ddb874';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.rotate(-d.rot);
    face(ctx, 0, 0, r * 0.7, 'dizzy');
    ctx.restore();
  }

  // ---------- Pan ----------
  _pan(game, cfg) {
    const { ctx, S, cx, cy, h } = this;
    // handle (player holds the bottom)
    const hw = S * 0.17;
    ctx.fillStyle = 'rgba(80,40,10,0.18)';
    roundRect(ctx, cx - hw + S * 0.05, cy + S * 0.9, hw * 2, h, hw * 0.6);
    ctx.fill();
    const g = ctx.createLinearGradient(cx - hw, 0, cx + hw, 0);
    g.addColorStop(0, '#8a5230');
    g.addColorStop(0.5, '#b4733f');
    g.addColorStop(1, '#7a4626');
    ctx.fillStyle = g;
    roundRect(ctx, cx - hw, cy + S * 0.85, hw * 2, h, hw * 0.6);
    ctx.fill();
    ctx.fillStyle = '#9a9aa6';
    roundRect(ctx, cx - hw * 0.8, cy + S * 0.9, hw * 1.6, S * 0.22, 6);
    ctx.fill();

    // pan shadow on the floor
    ctx.fillStyle = 'rgba(90,50,20,0.22)';
    ctx.beginPath();
    ctx.arc(cx + S * 0.05, cy + S * 0.07, S * 1.09, 0, Math.PI * 2);
    ctx.fill();
    // pan rim
    ctx.fillStyle = '#2c2c34';
    ctx.beginPath();
    ctx.arc(cx, cy, S * 1.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4d4d5a';
    ctx.beginPath();
    ctx.arc(cx, cy, S * 1.03, 0, Math.PI * 2);
    ctx.fill();
    // pan surface
    const rg = ctx.createRadialGradient(cx - S * 0.25, cy - S * 0.3, S * 0.1, cx, cy, S);
    rg.addColorStop(0, '#4a4a56');
    rg.addColorStop(1, '#25252c');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.97, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 2;
    for (let r = 0.25; r < 0.95; r += 0.18) {
      ctx.beginPath();
      ctx.arc(cx, cy, S * r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = S * 0.04;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.88, Math.PI * 1.1, Math.PI * 1.4);
    ctx.stroke();

    // catch ring
    const p = game.pancake;
    let inside = false;
    if (p.state === 'flying') inside = Math.hypot(p.x - game.pan.x, p.y - game.pan.y) <= cfg.catchRadius;
    ctx.setLineDash([S * 0.06, S * 0.05]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.state === 'flying'
      ? (inside ? 'rgba(140,255,170,0.65)' : 'rgba(255,190,150,0.45)')
      : 'rgba(255,255,255,0.13)';
    ctx.beginPath();
    ctx.arc(cx, cy, S * cfg.catchRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // ---------- Shadow of the airborne pancake ----------
  _shadow(p, pan, cfg) {
    const { ctx, S } = this;
    const hn = clamp(p.z / Math.max(cfg.maxHeight, 0.01), 0, 1);
    const scale = 1 - 0.6 * hn;           // higher = smaller
    const alpha = 0.6 - 0.45 * hn;        // higher = fainter
    const squish = Math.max(0.12, Math.abs(Math.cos((p.angle * Math.PI) / 180))); // edge-on → flat shadow
    const [x, y] = this.rel(p.x - pan.x, p.y - pan.y);
    const r = PANCAKE_R * S * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squish);
    const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.15);
    g.addColorStop(0, `rgba(10,5,0,${alpha})`);
    g.addColorStop(0.75, `rgba(10,5,0,${alpha * 0.85})`);
    g.addColorStop(1, 'rgba(10,5,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _offscreenArrow(p, pan) {
    const { ctx, w, h } = this;
    const [x, y] = this.rel(p.x - pan.x, p.y - pan.y);
    const m = 28;
    if (x >= m && x <= w - m && y >= m && y <= h - m) return;
    const ax = clamp(x, m, w - m);
    const ay = clamp(y, m, h - m);
    const ang = Math.atan2(y - this.cy, x - this.cx);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(230,90,60,0.9)';
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -12);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---------- Pancake ----------
  _pancake(x, y, r, { face: side = 'raw', mood = 'happy', butter = false, squish = 1, tilt = 0 } = {}) {
    const { ctx } = this;
    if (r <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(1, squish);
    // shadow under the pancake
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(r * 0.04, r * 0.1, r * 1.02, 0, Math.PI * 2);
    ctx.fill();

    if (side === 'raw') {
      ctx.fillStyle = '#f7e3aa';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e4c47c';
      ctx.lineWidth = r * 0.06;
      ctx.stroke();
      ctx.fillStyle = '#ead08c';
      for (const [bx, by, br] of BUBBLES) {
        ctx.beginPath(); ctx.arc(bx * r, by * r, br * r, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      g.addColorStop(0, side === 'half' ? '#e9b765' : '#d9892f');
      g.addColorStop(0.8, side === 'half' ? '#e0a552' : '#c8752a');
      g.addColorStop(1, '#f0c37a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a95f20';
      ctx.lineWidth = r * 0.04;
      ctx.stroke();
      if (side === 'half') {
        // half still raw (on its side / folded)
        ctx.fillStyle = '#f7e3aa';
        ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.05, Math.PI * 0.95); ctx.closePath(); ctx.fill();
      }
      if (butter) {
        ctx.fillStyle = '#d27b1f';
        ctx.beginPath();
        ctx.ellipse(r * 0.05, -r * 0.35, r * 0.42, r * 0.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff3a6';
        ctx.save();
        ctx.translate(r * 0.05, -r * 0.42);
        ctx.rotate(0.25);
        roundRect(ctx, -r * 0.16, -r * 0.12, r * 0.32, r * 0.24, r * 0.05);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
    ctx.save();
    ctx.translate(x, y + r * 0.12 * squish);
    face(ctx, 0, 0, r * 0.55 * Math.max(squish, 0.7), mood);
    ctx.restore();
  }

  _particles(game) {
    const { ctx, S } = this;
    for (const q of game.particles) {
      const [x, y] = this.rel(q.x, q.y);
      const a = 1 - q.age / q.life;
      ctx.globalAlpha = a;
      ctx.fillStyle = q.color;
      star(ctx, x, y, q.size * S * (0.6 + a * 0.6));
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _popups(game) {
    const { ctx, S, cx, cy } = this;
    for (const pp of game.popups) {
      const t = pp.age / 1.2;
      const a = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
      const scale = 0.7 + 0.3 * easeOutBack(Math.min(1, pp.age * 4));
      const y = cy - S * 1.28 - t * S * 0.25;
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.translate(cx, y);
      ctx.scale(scale, scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const size = Math.round(S * 0.26);
      ctx.font = `800 ${size}px Mali, "Segoe UI", sans-serif`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = size * 0.18;
      ctx.strokeStyle = '#fff';
      ctx.fillStyle = pp.kind === 'perfect' ? '#ff7a2f' : pp.kind === 'ok' ? '#3aa86b' : '#e0475c';
      const text = tr(pp.textKey);
      ctx.strokeText(text, 0, 0);
      ctx.fillText(text, 0, 0);
      if (pp.points > 0) {
        const s2 = Math.round(size * 0.5);
        ctx.font = `700 ${s2}px Mali, "Segoe UI", sans-serif`;
        const label = `+${pp.points}` + (pp.kind === 'perfect' && pp.mult > 1 ? `  x${pp.mult.toFixed(1)}` : '');
        ctx.lineWidth = s2 * 0.2;
        ctx.strokeText(label, 0, size * 0.85);
        ctx.fillStyle = '#7a4a1e';
        ctx.fillText(label, 0, size * 0.85);
      }
      ctx.restore();
    }
  }

  _chargeRing(c) {
    const { ctx, S, cx, cy } = this;
    ctx.save();
    ctx.lineWidth = S * 0.06;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(cx, cy, S * 1.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `hsl(${40 - c * 40}, 95%, 55%)`;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 1.2, -Math.PI / 2, -Math.PI / 2 + c * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// ---------- helpers ----------
const BUBBLES = [[-0.4, -0.2, 0.06], [0.3, -0.45, 0.05], [0.45, 0.3, 0.07], [-0.2, 0.5, 0.05], [0.05, -0.05, 0.04], [-0.55, 0.25, 0.04]];

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function blob(ctx, x, y, r, seed) {
  ctx.beginPath();
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + 0.12 * Math.sin(a * 3 + seed * 10) + 0.08 * Math.sin(a * 5 + seed * 30));
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

// Cute face on the pancake
function face(ctx, x, y, s, mood) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#5a3416';
  ctx.fillStyle = '#5a3416';
  ctx.lineWidth = Math.max(1.5, s * 0.07);
  ctx.lineCap = 'round';
  const ex = s * 0.38;
  const ey = -s * 0.15;
  if (mood === 'sleepy') {
    for (const sx of [-ex, ex]) { ctx.beginPath(); ctx.arc(sx, ey, s * 0.1, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  } else if (mood === 'dizzy') {
    for (const sx of [-ex, ex]) {
      ctx.beginPath();
      ctx.moveTo(sx - s * 0.08, ey - s * 0.08); ctx.lineTo(sx + s * 0.08, ey + s * 0.08);
      ctx.moveTo(sx + s * 0.08, ey - s * 0.08); ctx.lineTo(sx - s * 0.08, ey + s * 0.08);
      ctx.stroke();
    }
  } else if (mood === 'happy') {
    for (const sx of [-ex, ex]) { ctx.beginPath(); ctx.arc(sx, ey + s * 0.04, s * 0.1, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
  } else {
    for (const sx of [-ex, ex]) { ctx.beginPath(); ctx.arc(sx, ey, s * 0.07, 0, Math.PI * 2); ctx.fill(); }
  }
  // mouth
  ctx.beginPath();
  if (mood === 'sad' || mood === 'dizzy') ctx.arc(0, s * 0.28, s * 0.14, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'meh') { ctx.moveTo(-s * 0.1, s * 0.15); ctx.lineTo(s * 0.1, s * 0.15); }
  else ctx.arc(0, s * 0.05, s * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // rosy cheeks
  ctx.fillStyle = 'rgba(255,120,140,0.35)';
  for (const sx of [-s * 0.6, s * 0.6]) { ctx.beginPath(); ctx.ellipse(sx, s * 0.08, s * 0.13, s * 0.08, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
