// 小白的配件：颈部红丝带（头身交界处绕一圈，一侧垂两条飘带）
import { PAL } from '../core/common.js';
import { TAU } from '../core/util.js';
import { RIB, RIB_D } from '../props/ribbon.js';

// 颈部的红丝带（头身交界处绕一圈，一侧垂两条宽飘带）
export function neckRibbon(ctx, x, gy, S, t, { drop = 0, yaw = 0, wind = 1, up = 0, a = 1 } = {}) {
  if (a <= 0) return;
  const k = S / 104;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, gy - 4 * k); ctx.scale(k, k); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const y = -43 + drop, lw = Math.max(2.5, S * 0.016) / k;
  const side = Math.cos(yaw) >= 0 ? 1 : -1, tx = 13 * side;
  for (const [len, ph] of [[19, 0], [15, 1.4]]) {
    const sw = Math.sin(t * 6 + ph) * 3 * wind;
    const p = new Path2D(); p.moveTo(tx, y + 3);
    p.quadraticCurveTo(tx + 6 * side + sw, y + 3 + len * 0.5 * (1 - 2 * up), tx + (5 + 9 * wind) * side + sw * 1.5, y + 3 + len * (1 - 2 * up));
    ctx.lineWidth = 7 + lw * 2; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
    ctx.lineWidth = 7; ctx.strokeStyle = RIB; ctx.stroke(p);
  }
  const band = new Path2D();
  band.moveTo(-25, y - 3); band.quadraticCurveTo(0, y + 6, 25, y - 3); band.lineTo(24, y + 4); band.quadraticCurveTo(0, y + 13, -24, y + 4); band.closePath();
  ctx.fillStyle = RIB; ctx.fill(band); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke(band);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-18, y + 0.5); ctx.quadraticCurveTo(0, y + 7, 18, y + 0.5); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(tx, y + 3, 4.2, 3.6, 0, 0, TAU); ctx.fillStyle = RIB_D; ctx.fill(); ctx.lineWidth = lw * 0.8; ctx.strokeStyle = PAL.ink; ctx.stroke();
  ctx.restore();
}
