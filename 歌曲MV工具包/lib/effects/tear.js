// 撕纸：一整张纸挡住画面上半部，撕口是一条平滑起伏的长弧线，从一侧往另一侧、一路向上撕开
//   tearLine(t, { start, dur, baseY })  算出这一刻的撕口（从左到右的点）；fromRight 为真时从右往左撕
//   tornPaper(ctx, pts, { color })      把撕口以上涂成纸，撕口画一道浅色宽边 + 深色细线
import { PAL } from '../core/common.js';
import { W } from '../core/stage.js';
import { rgba, clamp, lerp, ease, easeIn } from '../core/util.js';
import { INK } from '../scenes/elements.js';

export function tearLine(t, { start, dur, baseY = 760, amp = 40, step = 30, fromRight = true, away = -200 } = {}) {
  const p = ease((t - start) / dur), pts = [];
  for (let x = -20; x <= W + 20; x += step) {
    const order = fromRight ? (W - x) / W : x / W, k = clamp(p * 1.7 - order * 0.7);
    const y = baseY + Math.sin(x * 0.006 + 0.8) * amp + Math.sin(x * 0.05) * 6 + Math.sin(x * 0.17) * 3;
    pts.push([x, lerp(y, away, easeIn(k))]);
  }
  return pts;
}
export function tornPaper(ctx, pts, { color = '#9a9ea3', top = -240, edge = '#eceae6', edgeW = 12, ink = INK } = {}) {
  const paper = new Path2D(); paper.moveTo(-20, top); paper.lineTo(W + 20, top); for (let i = pts.length - 1; i >= 0; i--) paper.lineTo(...pts[i]); paper.closePath();
  ctx.fillStyle = color; ctx.fill(paper);
  ctx.save(); ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  ctx.lineWidth = edgeW; ctx.strokeStyle = edge; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, ink); ctx.stroke(); ctx.restore();
}
