// 画面基础效果：光晕、颗粒、星星、闪光、暗角
import { W, H } from '../core/stage.js';
import { rgba, rng, TAU } from '../core/util.js';

export function glow(ctx, x, y, r, col, a) {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, 0.85 * a)); g.addColorStop(0.4, rgba(col, 0.3 * a)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
export function grain(ctx, a = 1) {
  const r = rng(11);
  for (let i = 0; i < 5000; i++) { ctx.fillStyle = rgba(r() > 0.5 ? '#8a6f52' : '#ffffff', (0.03 + r() * 0.05) * a); ctx.fillRect(r() * W, r() * H, 1.6, 1.6); }
}
export function stars(ctx, t, n = 70, seed = 5, yMax = 0.6) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H * yMax, s = 1 + r() * 2.4, tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
    ctx.fillStyle = `rgba(255,246,220,${0.35 + 0.5 * tw * r()})`; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
  }
}
export function sparkles(ctx, t, x, y, R, n = 8, seed = 3, col = '#fff6c8') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = R * (0.3 + 0.7 * r()), ph = r() * TAU, s = 8 + r() * 10;
    const tw = Math.max(0, Math.sin(t * 3 + ph));
    if (tw <= 0.05) continue;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    ctx.save(); ctx.translate(px, py); ctx.scale(tw, tw); ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s); ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s); ctx.fill();
    ctx.restore();
  }
}
export function vignette(ctx, a = 0.22, col = '60,40,25') {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
