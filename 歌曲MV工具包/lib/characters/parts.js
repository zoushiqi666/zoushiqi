// 小道具：大叶子（当伞）、飘落的花瓣、雨滴
import { PAL, rgba, rng } from '../core/common.js';

// 大叶子：(x, y) 是叶片中心，w 宽度（像素），ang 倾斜；叶片朝下弯成伞的样子
export function drawBigLeaf(ctx, x, y, w, ang = 0, line = Math.max(2.5, w * 0.022)) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const h = w * 0.62;
  const p = new Path2D();
  p.moveTo(-w / 2, h * 0.32);
  p.bezierCurveTo(-w * 0.5, -h * 0.7, w * 0.25, -h * 0.95, w * 0.5, -h * 0.05);
  p.bezierCurveTo(w * 0.53, h * 0.25, w * 0.4, h * 0.4, w * 0.32, h * 0.3);
  p.quadraticCurveTo(w * 0.12, h * 0.05, 0, h * 0.28);
  p.quadraticCurveTo(-w * 0.15, h * 0.08, -w * 0.32, h * 0.35);
  p.quadraticCurveTo(-w * 0.45, h * 0.45, -w / 2, h * 0.32);
  const g = ctx.createLinearGradient(0, -h * 0.8, 0, h * 0.4);
  g.addColorStop(0, PAL.leafB); g.addColorStop(1, PAL.leafA);
  ctx.fillStyle = g; ctx.fill(p);
  // 右下暗面
  ctx.save(); ctx.clip(p); ctx.fillStyle = rgba(PAL.leafVein, 0.25); ctx.beginPath(); ctx.ellipse(w * 0.18, h * 0.25, w * 0.42, h * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // 叶脉
  ctx.strokeStyle = rgba(PAL.leafVein, 0.6); ctx.lineWidth = line * 0.5;
  ctx.beginPath(); ctx.moveTo(-w * 0.42, h * 0.15); ctx.quadraticCurveTo(0, -h * 0.55, w * 0.45, -h * 0.05); ctx.stroke();
  for (let i = 1; i <= 5; i++) {
    const t = i / 6, bx = -w * 0.42 + t * w * 0.87, by = h * 0.15 - Math.sin(t * Math.PI) * h * 0.42;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + w * 0.04, by + h * 0.2, bx + w * 0.02, by + h * 0.38); ctx.stroke();
  }
  ctx.lineWidth = line; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  ctx.restore();
}

// 叶柄：从 (x0,y0) 弯到 (x1,y1)
export function drawStem(ctx, x0, y0, x1, y1, width, line) {
  ctx.save(); ctx.lineCap = 'round';
  const cx = (x0 + x1) / 2 + (y1 - y0) * 0.12, cy = (y0 + y1) / 2;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = width + line * 2; ctx.stroke();
  ctx.strokeStyle = PAL.stem; ctx.lineWidth = width; ctx.stroke();
  ctx.restore();
}

// 飘落的花瓣（朵的花瓣）
export function drawPetal(ctx, x, y, len, ang, line = Math.max(2, len * 0.08)) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const p = new Path2D(); p.moveTo(0, 0);
  p.bezierCurveTo(len * 0.25, -len * 0.5, len * 1.06, -len * 0.46, len, 0);
  p.bezierCurveTo(len * 1.06, len * 0.46, len * 0.25, len * 0.5, 0, 0);
  const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, PAL.petalShade); g.addColorStop(0.5, PAL.petal);
  ctx.fillStyle = g; ctx.fill(p); ctx.lineWidth = line; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  ctx.restore();
}

// 雨滴：pts = [[x, y, 大小], …]
export function drawRain(ctx, pts, line) {
  for (const [x, y, r] of pts) {
    ctx.beginPath(); ctx.moveTo(x, y - r * 2.2);
    ctx.bezierCurveTo(x + r * 0.5, y - r, x + r, y - r * 0.3, x + r, y + r * 0.2);
    ctx.arc(x, y + r * 0.2, r, 0, Math.PI);
    ctx.bezierCurveTo(x - r, y - r * 0.3, x - r * 0.5, y - r, x, y - r * 2.2);
    ctx.fillStyle = '#bfe3f7'; ctx.fill(); ctx.lineWidth = line; ctx.strokeStyle = PAL.ink; ctx.stroke();
  }
}

// 一片普通叶子：从 (x,y) 指向 ang 方向，len 长
export function drawLeaf(ctx, x, y, len, ang, col, line = Math.max(2, len * 0.03), wk = 0.36) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const p = new Path2D(); p.moveTo(0, 0);
  p.bezierCurveTo(len * 0.25, -len * wk, len * 0.75, -len * wk * 0.95, len, 0);
  p.bezierCurveTo(len * 0.72, len * wk * 0.85, len * 0.25, len * wk * 0.85, 0, 0);
  ctx.fillStyle = col; ctx.fill(p);
  ctx.save(); ctx.clip(p); ctx.fillStyle = rgba(PAL.leafVein, 0.18); ctx.fillRect(0, 0, len * 1.1, len); ctx.restore(); // 下半片略暗
  ctx.lineWidth = line; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  ctx.beginPath(); ctx.moveTo(len * 0.08, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.04, len * 0.86, 0);
  ctx.lineWidth = line * 0.5; ctx.strokeStyle = rgba(PAL.leafVein, 0.5); ctx.stroke();
  ctx.restore();
}

// 角落的一丛绿植（守护的意象）：从 (x,y) 朝 dir 方向扇形展开
//   r 大小（像素）；grow 0～1 长出来的程度；t 时间（轻摆）；seed 固定形状
export function drawFoliage(ctx, x, y, r, dir, { grow = 1, t = 0, seed = 1, n = 13, spread = 1.5, line, base = 0 } = {}) {
  const rr = rng(seed);
  const cols = [PAL.stem, PAL.leafA, PAL.leafB, '#8cc56a', PAL.leafA];
  const items = [];
  for (let i = 0; i < n; i++) {
    const depth = rr();
    // base：叶子根部沿垂直于 dir 的方向散开（像一丛植物，而不是从一个点长出来）
    const off = (rr() - 0.5) * base;
    items.push({ depth, a: dir + (rr() - 0.5) * spread * 2, len: r * (0.45 + 0.55 * rr()), ph: rr() * 6, delay: rr() * 0.4,
      bx: x + Math.cos(dir + Math.PI / 2) * off, by: y + Math.sin(dir + Math.PI / 2) * off });
  }
  items.sort((p, q) => p.depth - q.depth);
  for (const it of items) {
    const g = Math.max(0, Math.min(1, (grow - it.delay) / 0.6));
    if (g <= 0) continue;
    const e = 1 - Math.pow(1 - g, 3);
    const col = cols[Math.min(cols.length - 1, Math.floor(it.depth * cols.length))];
    drawLeaf(ctx, it.bx, it.by, it.len * e, it.a + Math.sin(t * 1.3 + it.ph) * 0.04, col, line ?? Math.max(2.5, r * 0.014), 0.34);
  }
}
