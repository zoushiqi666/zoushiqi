// 烟花：双层火星、拖尾、减速下坠、闪烁碎光、柳条型；升空尾焰
import { rgba, rng, clamp, lerp, smooth, easeOut, TAU } from '../core/util.js';
import { glow } from './paint.js';

// 烟花：叠加发光（lighter）；外圈主色 + 内圈副色两层，每颗火星带渐隐拖尾、阻力减速和下坠，
// 后半段火星闪烁并洒下碎光；炸开瞬间一团白光。willow = 柳条型（更慢、下坠更多、拖尾更长）
export function burst(ctx, x, y, t, t0, col, n = 34, R = 230, heartShape = false, dur = 1.6, { col2 = '#fff1c8', seed = 1, willow = false } = {}) {
  const v = (t - t0) / dur; if (v <= 0 || v >= 1) return;
  const rr = rng(seed * 131 + 7);
  const a = 1 - smooth(willow ? 0.6 : 0.5, 1, v), grav = willow ? 0.9 : 0.42, tail = willow ? 0.22 : 0.13;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  glow(ctx, x, y, R * 0.8, '#fff6e2', 0.95 * (1 - smooth(0, 0.16, v)));
  glow(ctx, x, y, R * 1.5, col, 0.3 * (1 - smooth(0.15, 1, v)));
  const shells = [[n, 1, col], [Math.round(n * 0.6), 0.55, col2]];
  for (const [m, rs, c] of shells) for (let i = 0; i < m; i++) {
    const ang = (i / m) * TAU + (rr() - 0.5) * 0.12, sp = rs * (0.86 + rr() * 0.28), ph = rr() * TAU;
    let dx = Math.cos(ang), dy = Math.sin(ang);
    if (heartShape && rs === 1) { const th = (i / m) * TAU; dx = Math.pow(Math.sin(th), 3); dy = -(13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) / 16; }
    const pos = (vv) => { const k = 1 - Math.pow(1 - Math.min(1, Math.max(0, vv) * 1.3), 3); return [x + dx * R * sp * k, y + dy * R * sp * k + vv * vv * R * grav]; };
    const [x1, y1] = pos(v), [xt, yt] = pos(v - tail);
    const g = ctx.createLinearGradient(xt, yt, x1, y1); g.addColorStop(0, rgba(c, 0)); g.addColorStop(1, rgba(c, a));
    ctx.strokeStyle = g; ctx.lineWidth = (rs === 1 ? 4.5 : 3.5) * (1 - v * 0.45); ctx.beginPath(); ctx.moveTo(xt, yt); ctx.lineTo(x1, y1); ctx.stroke();
    const tw = v > 0.5 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 34 + ph)) : 1;
    ctx.fillStyle = rgba('#fffaf0', a * tw); ctx.beginPath(); ctx.arc(x1, y1, (rs === 1 ? 3.6 : 2.8) * (1 - v * 0.35), 0, TAU); ctx.fill();
    if (v > 0.32 && i % 2 === 0) for (let q = 1; q <= 3; q++) { // 洒下来的碎光
      const [sx, sy] = pos(v - q * 0.045), flick = Math.abs(Math.sin(t * 27 + ph + q * 1.7));
      ctx.fillStyle = rgba(q === 1 ? '#fff6dc' : c, a * 0.6 * flick); ctx.beginPath(); ctx.arc(sx + Math.sin(ph + q) * 5, sy + q * 4, 1.8, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}
// 升空：一道带火花的尾焰从楼群后面升到炸点
export function launch(ctx, x, y, t, t0, col, from = 1450, dur = 0.38) {
  const u = (t - (t0 - dur)) / dur; if (u <= 0 || u >= 1) return;
  const e = easeOut(u), cy = lerp(from, y, e), cx = x + Math.sin(u * 7) * 4;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const g = ctx.createLinearGradient(cx, cy + 140, cx, cy); g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba('#fff6dc', 0.9));
  ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy + 140); ctx.lineTo(cx, cy); ctx.stroke();
  glow(ctx, cx, cy, 34, '#fff1c8', 0.9);
  for (let q = 0; q < 5; q++) { const r = rng(q * 17 + Math.floor(t0 * 10)); ctx.fillStyle = rgba(col, 0.7 * (1 - q / 5)); ctx.beginPath(); ctx.arc(cx + (r() - 0.5) * 16, cy + 20 + q * 22, 2, 0, TAU); ctx.fill(); }
  ctx.restore();
}
