// 光和调色（都很便宜：只画半透明形状和整帧混合，不用模糊）
//   lightCone(ctx, x, y, o)        路灯 / 台灯的光锥：从灯头往下一个梯形，越往下越淡，地上一块椭圆光斑
//   windowGlow(ctx, x, y, w, h, o) 窗光：窗户本身亮一点，外面一圈暖光
//   grade(ctx, g)                  调色：暗部偏色、亮部偏色、整体饱和度 / 亮度（每个段落一套，段落之间插值 gradeMix）
import { W, H } from '../core/stage.js';
import { clamp } from '../core/util.js';
import { off } from '../core/canvas.js';

const hex2rgb = (h) => { const s = h.replace('#', ''); const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbaOf = (col, a) => `rgba(${hex2rgb(col).join(',')},${a})`;

// 光锥：(x, y) 灯头；len 光锥长度（一般到地面）；top / bottom 上下宽度；a 亮度（可以跟音乐：0.3 + 0.2 * mu.pulse(...)）
export function lightCone(ctx, x, y, { len = 520, top = 40, bottom = 300, a = 0.28, color = '#FFE6A8', pool = true } = {}) {
  if (a <= 0.005) return;
  ctx.save();
  const g = ctx.createLinearGradient(0, y, 0, y + len);
  g.addColorStop(0, rgbaOf(color, a)); g.addColorStop(1, rgbaOf(color, a * 0.15));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x - top / 2, y); ctx.lineTo(x + top / 2, y); ctx.lineTo(x + bottom / 2, y + len); ctx.lineTo(x - bottom / 2, y + len); ctx.closePath(); ctx.fill();
  if (pool) {
    const r = bottom * 0.62, gy = y + len;
    const pg = ctx.createRadialGradient(x, gy, 0, x, gy, r);
    pg.addColorStop(0, rgbaOf(color, a * 1.1)); pg.addColorStop(1, rgbaOf(color, 0));
    ctx.translate(x, gy); ctx.scale(1, 0.22); ctx.translate(-x, -gy);
    ctx.fillStyle = pg; ctx.fillRect(x - r, gy - r, r * 2, r * 2);
  }
  ctx.restore();
}

// 窗光：(x, y) 窗户左上角，w × h 窗户大小；a 亮度；spread 外圈光晕伸出多远
export function windowGlow(ctx, x, y, w, h, { a = 0.35, color = '#FFD98A', spread = 60 } = {}) {
  if (a <= 0.005) return;
  ctx.save();
  ctx.fillStyle = rgbaOf(color, a * 0.6); ctx.fillRect(x, y, w, h);
  const cx = x + w / 2, cy = y + h / 2, r = Math.max(w, h) / 2 + spread;
  const g = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.3, cx, cy, r);
  g.addColorStop(0, rgbaOf(color, a * 0.5)); g.addColorStop(1, rgbaOf(color, 0));
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

// 调色：g = { shadow: '#2a2050', shadowA: 0.25（暗部往这个颜色偏）, high: '#ffd8a0', highA: 0.2（亮部偏色）,
//             sat: 1.05, bright: 1, contrast: 1.03（这三项要多拷一次整帧，不用就别写）, tint: null, tintA: 0（整体罩一层色） }
export function grade(ctx, g = {}) {
  const { shadow, shadowA = 0, high, highA = 0, sat = 1, bright = 1, contrast = 1, tint, tintA = 0 } = g;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (sat !== 1 || bright !== 1 || contrast !== 1) {
    const [c, x] = off('grade');
    x.drawImage(ctx.canvas, 0, 0);
    ctx.filter = `saturate(${sat}) brightness(${bright}) contrast(${contrast})`;
    ctx.globalCompositeOperation = 'copy'; ctx.drawImage(c, 0, 0); ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
  }
  if (shadow && shadowA > 0) { ctx.globalCompositeOperation = 'lighten'; ctx.globalAlpha = shadowA; ctx.fillStyle = shadow; ctx.fillRect(0, 0, W, H); }
  if (high && highA > 0) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = highA; ctx.fillStyle = high; ctx.fillRect(0, 0, W, H); }
  if (tint && tintA > 0) { ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = tintA; ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}
// 两套调色之间插值（数值插值，颜色在 k 过半时切换——颜色项用 alpha 渐变，看不出跳）
export function gradeMix(a, b, k) {
  k = clamp(k, 0, 1);
  const o = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const va = a[key], vb = b[key];
    if (typeof va === 'number' || typeof vb === 'number') o[key] = (va ?? (key.endsWith('A') ? 0 : 1)) * (1 - k) + (vb ?? (key.endsWith('A') ? 0 : 1)) * k;
    else o[key] = k < 0.5 ? va ?? vb : vb ?? va;
  }
  for (const [ck, ak] of [['shadow', 'shadowA'], ['high', 'highA'], ['tint', 'tintA']]) if (a[ck] && b[ck] && a[ck] !== b[ck]) o[ak] *= Math.abs(k - 0.5) * 2;
  return o;
}
