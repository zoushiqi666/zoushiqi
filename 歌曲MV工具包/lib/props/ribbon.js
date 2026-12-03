// 红丝带：颜色、飘在空中的宽纸带、沿样条曲线滑行的丝带
import { PAL } from '../core/common.js';
import { clamp } from '../core/util.js';

export const RIB = '#d9534f', RIB_D = '#a93a37';
// 飘着的丝带：一条宽纸带（中心线 pts，宽 w）
export function freeRibbon(ctx, pts, w) {
  ctx.save(); ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
  const p = new Path2D(); p.moveTo(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; p.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
  p.lineTo(...pts[pts.length - 1]);
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = w + 6; ctx.stroke(p);
  ctx.strokeStyle = RIB; ctx.lineWidth = w; ctx.stroke(p);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = w * 0.22; ctx.stroke(p);
  ctx.restore();
}
// 沿样条曲线飘的丝带：catmull 把控制点连成平滑曲线；splinePath 预先算好曲线和累计长度；
// ribAt 取曲线上某个长度处的位置和方向；ribbonAlong 画一段丝带（尾巴走的是头走过的路），宽度随翻转起伏，法线方向轻轻飘
export function catmull(pts, n = 14) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const s = k / n, s2 = s * s, s3 = s2 * s; out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * s + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * s2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * s3))); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
// 把控制点连成平滑曲线，并算好累计长度（给 ribAt / ribbonAlong 用）
export function splinePath(ctrl, n = 14) {
  const pts = catmull(ctrl, n), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, L: cum[cum.length - 1] };
}
export function ribAt(P, s) {
  s = clamp(s, 0, P.L);
  let lo = 0, hi = P.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.cum[m] < s) lo = m; else hi = m; }
  const f = (s - P.cum[lo]) / Math.max(1e-6, P.cum[hi] - P.cum[lo]), a = P.pts[lo], b = P.pts[hi];
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, tx: b[0] - a[0], ty: b[1] - a[1] };
}
export function ribbonAlong(ctx, P, head, len, w, t) {
  const s0 = Math.max(0, head - len), Lp = [], Rp = [];
  for (let s = s0; s <= head + 0.01; s += 8) {
    const p = ribAt(P, s), n = Math.hypot(p.tx, p.ty) || 1, nx = -p.ty / n, ny = p.tx / n;
    const k = (s - s0) / Math.max(1, head - s0);
    const flut = Math.sin(s * 0.03 - t * 8) * 10 * (1 - k * 0.7);
    const ww = w * (0.55 + 0.45 * Math.abs(Math.cos(s * 0.018 - t * 3))) * Math.min(1, 0.4 + k * 2.5);
    const cx = p.x + nx * flut, cy = p.y + ny * flut;
    Lp.push([cx + nx * ww / 2, cy + ny * ww / 2]); Rp.push([cx - nx * ww / 2, cy - ny * ww / 2]);
  }
  if (Lp.length < 2) return;
  const band = new Path2D(); band.moveTo(...Lp[0]); for (const q of Lp.slice(1)) band.lineTo(...q); for (const q of Rp.reverse()) band.lineTo(...q); band.closePath();
  ctx.save(); ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(60,30,20,0.18)'; ctx.translate(4, 8); ctx.fill(band); ctx.translate(-4, -8);
  ctx.fillStyle = RIB; ctx.fill(band); ctx.lineWidth = 3.5; ctx.strokeStyle = PAL.ink; ctx.stroke(band);
  ctx.restore();
}
