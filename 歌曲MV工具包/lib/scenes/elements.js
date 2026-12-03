// 场景元素：天空、云、太阳、月亮、山丘、楼群、雨、大海
import { PAL } from '../core/common.js';
import { W, H } from '../core/stage.js';
import { rgba, mix, rng, TAU } from '../core/util.js';
import { glow } from '../effects/paint.js';
import { pick } from '../props/puzzle.js';

export function sky(ctx, cols, y0 = 0, y1 = H) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  cols.forEach((c, i) => g.addColorStop(i / (cols.length - 1), c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
export function cloud(ctx, cx, cy, w, col = '#fbf7ef', line = 4, ink = 0.6) {
  const h = w * 0.34, p = new Path2D();
  p.moveTo(cx - w / 2, cy + h * 0.3);
  p.bezierCurveTo(cx - w * 0.6, cy - h * 0.1, cx - w * 0.38, cy - h * 0.55, cx - w * 0.22, cy - h * 0.35);
  p.bezierCurveTo(cx - w * 0.16, cy - h * 1.1, cx + w * 0.16, cy - h * 1.05, cx + w * 0.14, cy - h * 0.4);
  p.bezierCurveTo(cx + w * 0.3, cy - h * 0.75, cx + w * 0.58, cy - h * 0.45, cx + w * 0.46, cy - h * 0.05);
  p.bezierCurveTo(cx + w * 0.6, cy + h * 0.05, cx + w * 0.58, cy + h * 0.32, cx + w * 0.44, cy + h * 0.3);
  p.closePath();
  ctx.fillStyle = col; ctx.fill(p); ctx.lineWidth = line; ctx.strokeStyle = rgba(PAL.ink, ink); ctx.stroke(p);
}
export function sun(ctx, x, y, r, t, rays = true) {
  glow(ctx, x, y, r * 3.2, '#fff1c2', 0.9);
  if (rays) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.15);
    for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(r * 1.2, -r * 0.18); ctx.lineTo(r * 4.5, -r * 0.45); ctx.lineTo(r * 4.5, r * 0.45); ctx.lineTo(r * 1.2, r * 0.18); ctx.fillStyle = 'rgba(255,248,215,0.28)'; ctx.fill(); }
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#ffd86a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = PAL.ink; ctx.stroke();
}
export function moon(ctx, x, y, r) {
  glow(ctx, x, y, r * 3, '#fff3c8', 0.5);
  const p = new Path2D(); p.arc(x, y, r, 0, TAU);
  ctx.save(); ctx.clip(p); ctx.fillStyle = '#fff4d0'; ctx.fill(p);
  ctx.beginPath(); ctx.arc(x + r * 0.45, y - r * 0.25, r * 0.85, 0, TAU); ctx.fillStyle = '#26304f'; ctx.fill(); ctx.restore();
}
export function hills(ctx, layers, t = 0) {
  for (const [y, col, amp, f, ph] of layers) {
    const p = new Path2D(); p.moveTo(-20, H + 20);
    for (let x = -20; x <= W + 20; x += 30) p.lineTo(x, y + Math.sin(x * f + ph + t) * amp + Math.sin(x * f * 2.3 + ph) * amp * 0.3);
    p.lineTo(W + 20, H + 20); p.closePath();
    ctx.fillStyle = col; ctx.fill(p); ctx.lineWidth = 3.5; ctx.strokeStyle = rgba(PAL.ink, 0.4); ctx.stroke(p);
  }
}
export function city(ctx, base, seed, { night = true, scale = 1, lit = 0.55 } = {}) {
  const r = rng(seed);
  let x = -40;
  const bodyCols = night ? ['#2c3557', '#343d63', '#283150', '#3a4170'] : ['#c9ccd1', '#bfc3ca', '#d2d4d8', '#b6bac2'];
  while (x < W + 40) {
    const w = (90 + r() * 110) * scale, h = (260 + r() * 520) * scale;
    ctx.fillStyle = bodyCols[Math.floor(r() * bodyCols.length)];
    ctx.fillRect(x, base - h, w, h + 400);
    ctx.lineWidth = 3; ctx.strokeStyle = rgba(night ? '#0e1226' : PAL.ink, night ? 0.6 : 0.35); ctx.strokeRect(x, base - h, w, h + 400);
    for (let wy = base - h + 26 * scale; wy < base - 20; wy += 52 * scale) for (let wx = x + 16 * scale; wx < x + w - 26 * scale; wx += 36 * scale) {
      const on = r() < lit;
      ctx.fillStyle = night ? (on ? '#ffd98a' : '#1f2742') : (on ? '#e9ecef' : '#aeb3bb');
      ctx.fillRect(wx, wy, 16 * scale, 24 * scale);
    }
    x += w + r() * 14;
  }
}
export function rainLines(ctx, t, amt = 1, seed = 2, n = 70, col = 'rgba(255,255,255,0.75)') {
  if (amt <= 0) return;
  const r = rng(seed);
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.globalAlpha *= amt;
  for (let i = 0; i < n; i++) {
    const x0 = r() * (W + 200), sp = 1200 + r() * 500, ph = r() * H;
    const y = (ph + t * sp) % (H + 200) - 100, x = x0 - (y * 0.12);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 46); ctx.stroke();
  }
  ctx.restore();
}
export const INK = 0.85; // 背景描边浓度：和角色的描边统一
export const cloudV = (ctx, x, y, w, col = '#fbf7ef') => cloud(ctx, x, y, w, col, Math.max(3, w * 0.014), INK);
export function hillsV(ctx, layers, t = 0) {
  for (const [y, col, amp, f, ph] of layers) {
    const p = new Path2D(); p.moveTo(-20, H + 20);
    for (let x = -20; x <= W + 20; x += 30) p.lineTo(x, y + Math.sin(x * f + ph + t) * amp + Math.sin(x * f * 2.3 + ph) * amp * 0.3);
    p.lineTo(W + 20, H + 20); p.closePath();
    ctx.fillStyle = col; ctx.fill(p); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(p);
  }
}
export function cloudRow(ctx, t, y, col = '#f4f1ea', n = 5, w = 330) {
  for (let i = 0; i < n; i++) cloudV(ctx, -40 + i * (W + 80) / (n - 1) + Math.sin(t * 0.3 + i) * 6, y + (i % 2) * 40, w, col);
}
// S05｜13.05–15.05 广袤无垠的大海
export function seaV(ctx, t, top, cols, amp = 16) {
  cols.forEach((c, i) => {
    const y0 = top + i * ((H - top) / cols.length) * 0.9;
    const p = new Path2D(); p.moveTo(-20, H + 20);
    for (let x = -20; x <= W + 20; x += 24) p.lineTo(x, y0 + Math.sin(x * 0.013 + t * (1.2 + i * 0.2) + i) * amp + Math.sin(x * 0.033 - t * 0.8 + i * 2) * amp * 0.35);
    p.lineTo(W + 20, H + 20); p.closePath();
    ctx.fillStyle = c; ctx.fill(p); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, 0.6); ctx.stroke(p);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.save(); ctx.translate(0, 5); ctx.stroke(p); ctx.restore();
  });
}
export function dayCity(ctx, base, seed) {
  const r = rng(seed); let x = -40;
  while (x < W + 40) {
    const w = 120 + r() * 120, h = 380 + r() * 520;
    ctx.fillStyle = pick(['#c9ccd1', '#bfc3ca', '#d2d4d8', '#b6bac2'], Math.floor(x), 1, seed); ctx.fillRect(x, base - h, w, h + 400);
    ctx.lineWidth = 3.5; ctx.strokeStyle = rgba(PAL.ink, 0.6); ctx.strokeRect(x, base - h, w, h + 400);
    for (let wy = base - h + 34; wy < base - 30; wy += 64) for (let wx = x + 20; wx < x + w - 30; wx += 44) if (r() < 0.6) { ctx.fillStyle = r() < 0.3 ? '#e9ecef' : '#aeb3bb'; ctx.fillRect(wx, wy, 20, 30); }
    x += w + r() * 16;
  }
}
// S10｜28.45–35.10 你对我说的情话 / 像转瞬即逝的烟花：楼群深蓝 / 灰紫交错、窗户稀疏；灯笼放大，上摇结束前全部到位
export const NIGHT_BLD = ['#2b3358', '#5c5578', '#353d63', '#6a5f84', '#262d4f'];
export function nightCity(ctx, base, seed, scale = 1, lit = 0.25, dim = 0) {
  const r = rng(seed); let x = -40;
  while (x < W + 40) {
    const w = (120 + r() * 140) * scale, h = (320 + r() * 560) * scale;
    ctx.fillStyle = mix(NIGHT_BLD[Math.floor(r() * NIGHT_BLD.length)], '#232849', dim);
    ctx.fillRect(x, base - h, w, h + 900); ctx.lineWidth = 3.5; ctx.strokeStyle = rgba('#14152a', 0.8); ctx.strokeRect(x, base - h, w, h + 900);
    for (let wy = base - h + 34 * scale; wy < base - 24; wy += 62 * scale) for (let wx = x + 20 * scale; wx < x + w - 30 * scale; wx += 44 * scale) {
      const v = r(); if (v < lit) { ctx.fillStyle = mix('#f2c96b', '#3a3558', dim); ctx.fillRect(wx, wy, 19 * scale, 27 * scale); }
    }
    x += w + r() * 14;
  }
}
