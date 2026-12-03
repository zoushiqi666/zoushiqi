// 道具：雨伞、长椅、心、灯笼、钟、石头、星星、玻璃罐、陶盆、蝴蝶结、拍立得
import { PAL } from '../core/common.js';
import { rgba, mix, rng, clamp, TAU, withAlpha } from '../core/util.js';
import { glow } from '../effects/paint.js';
import { puzzlePiece } from './puzzle.js';
import { RIB, RIB_D } from './ribbon.js';
import { SONG, handText } from '../lyrics/cards.js';

export function umbrella(ctx, hx, hy, r, ang, col = '#7fc0b4', open = 1) {
  // (hx,hy) 握手的位置；ang 伞杆朝向（-π/2 竖直向上）
  const L = r * 1.15, cx = hx + Math.cos(ang) * L, cy = hy + Math.sin(ang) * L;
  ctx.save(); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - Math.cos(ang) * r * 0.12, hy - Math.sin(ang) * r * 0.12); ctx.lineTo(cx, cy);
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = r * 0.06; ctx.stroke(); ctx.strokeStyle = '#8a5f3c'; ctx.lineWidth = r * 0.035; ctx.stroke();
  ctx.translate(cx, cy); ctx.rotate(ang + Math.PI / 2); ctx.scale(open, 1);
  const p = new Path2D(); p.moveTo(-r, r * 0.12);
  p.bezierCurveTo(-r, -r * 0.8, r, -r * 0.8, r, r * 0.12);
  const n = 5;
  for (let i = n; i > 0; i--) { const xa = -r + (2 * r * i) / n, xb2 = -r + (2 * r * (i - 1)) / n; p.quadraticCurveTo((xa + xb2) / 2, r * 0.02, xb2, r * 0.12); }
  const g = ctx.createLinearGradient(0, -r * 0.7, 0, r * 0.15); g.addColorStop(0, mix(col, '#ffffff', 0.25)); g.addColorStop(1, col);
  ctx.fillStyle = g; ctx.fill(p); ctx.lineWidth = Math.max(3, r * 0.03); ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  ctx.lineWidth = Math.max(2, r * 0.018); ctx.strokeStyle = rgba(PAL.ink, 0.4);
  for (let i = 1; i < n; i++) { const xa = -r + (2 * r * i) / n; ctx.beginPath(); ctx.moveTo(0, -r * 0.6); ctx.quadraticCurveTo(xa * 0.7, -r * 0.35, xa, r * 0.1); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, -r * 0.62, r * 0.05, 0, TAU); ctx.fillStyle = PAL.ink; ctx.fill();
  ctx.restore();
}
export function bench(ctx, cx, ground, w) {
  // 返回座面高度 y
  const seatY = ground - w * 0.2, backTop = seatY - w * 0.32;
  const wood = '#c08d5c', dark = '#8d6240', line = Math.max(3, w * 0.008);
  ctx.save(); ctx.lineJoin = 'round';
  const legs = [-0.4, 0.4];
  for (const lx of legs) { ctx.fillStyle = '#5a4636'; ctx.fillRect(cx + lx * w - w * 0.015, seatY - w * 0.02, w * 0.03, ground - seatY + w * 0.02); ctx.lineWidth = line; ctx.strokeStyle = PAL.ink; ctx.strokeRect(cx + lx * w - w * 0.015, seatY - w * 0.02, w * 0.03, ground - seatY + w * 0.02); }
  for (const lx of legs) { ctx.fillStyle = '#5a4636'; ctx.fillRect(cx + lx * w - w * 0.012, backTop, w * 0.024, seatY - backTop); ctx.strokeRect(cx + lx * w - w * 0.012, backTop, w * 0.024, seatY - backTop); }
  const plank = (y, h) => { ctx.beginPath(); ctx.roundRect(cx - w / 2, y, w, h, h * 0.3); ctx.fillStyle = wood; ctx.fill(); ctx.strokeStyle = PAL.ink; ctx.lineWidth = line; ctx.stroke(); ctx.fillStyle = rgba(dark, 0.35); ctx.fillRect(cx - w / 2 + 6, y + h * 0.65, w - 12, h * 0.25); };
  plank(backTop, w * 0.06); plank(backTop + w * 0.1, w * 0.06);
  plank(seatY - w * 0.045, w * 0.06);
  ctx.restore();
  return seatY - w * 0.045;
}
export function heart(ctx, x, y, s, col = '#ef7f86', line = 4) {
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.42);
  ctx.bezierCurveTo(x - s * 1.0, y - s * 0.2, x - s * 0.42, y - s * 0.95, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.42, y - s * 0.95, x + s * 1.0, y - s * 0.2, x, y + s * 0.42);
  ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = line; ctx.strokeStyle = PAL.ink; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(x - s * 0.38, y - s * 0.38, s * 0.12, s * 0.08, -0.6, 0, TAU); ctx.fill();
}
export function lantern(ctx, x, y, s, t, ph) {
  glow(ctx, x, y, s * 2.2, '#ffc56b', 0.55 + 0.15 * Math.sin(t * 4 + ph));
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.6 + ph) * 0.06);
  ctx.beginPath(); ctx.roundRect(-s * 0.42, -s * 0.55, s * 0.84, s * 1.1, s * 0.3);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.7); g.addColorStop(0, '#fff0c4'); g.addColorStop(1, '#f6a25a');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = PAL.ink; ctx.stroke();
  ctx.fillStyle = '#c0583f'; ctx.fillRect(-s * 0.28, -s * 0.62, s * 0.56, s * 0.1); ctx.fillRect(-s * 0.28, s * 0.52, s * 0.56, s * 0.1);
  ctx.restore();
}
export function clock(ctx, x, y, r, hh, mm) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = Math.max(3, r * 0.06); ctx.strokeStyle = PAL.ink; ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); ctx.lineWidth = Math.max(2, r * 0.035); ctx.stroke(); }
  const hand = (a, len, w) => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * len, -Math.cos(a) * len); ctx.lineWidth = w; ctx.stroke(); };
  hand(hh, r * 0.5, r * 0.08); hand(mm, r * 0.75, r * 0.05);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.07, 0, TAU); ctx.fillStyle = '#e8706a'; ctx.fill();
  ctx.restore();
}
export function rock(ctx, x, y, r, rot, cracks = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const p = new Path2D(); const pts = [[-1, -0.15], [-0.7, -0.75], [0.05, -0.95], [0.75, -0.6], [1, 0.1], [0.65, 0.8], [-0.2, 0.95], [-0.85, 0.55]];
  p.moveTo(pts[0][0] * r, pts[0][1] * r); for (const [a, b] of pts.slice(1)) p.lineTo(a * r, b * r); p.closePath();
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#9aa0a8'); g.addColorStop(1, '#5f6670');
  ctx.fillStyle = g; ctx.fill(p); ctx.lineWidth = Math.max(4, r * 0.03); ctx.lineJoin = 'round'; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  if (cracks > 0) {
    ctx.save(); ctx.clip(p); ctx.strokeStyle = PAL.ink; ctx.lineWidth = Math.max(3, r * 0.025);
    const L = r * 1.1 * cracks;
    for (const a of [-0.5, 0.8, 2.4, 3.6]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.5 + 12); ctx.lineTo(Math.cos(a + 0.2) * L, Math.sin(a + 0.2) * L); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}
// halo 为假时不画外面那圈光晕（导出透明素材用）
export function star(ctx, x, y, r, a = 1, halo = true) {
  if (a <= 0) return;
  if (halo) glow(ctx, x, y, r * 6, '#ffe4a0', a);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.fillStyle = '#fff6d6'; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
  ctx.closePath(); ctx.fill(); ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.strokeStyle = rgba(PAL.ink, 0.7); ctx.stroke(); ctx.restore();
}
// 圆润的灰石头（不开心）
export function stone(ctx, x, y, r, rot, cracks = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const p = new Path2D(), N = 12, pts = [];
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU, rr = r * (1 + Math.sin(i * 2.7) * 0.06); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.84]); }
  const mid = (i) => [(pts[i % N][0] + pts[(i + 1) % N][0]) / 2, (pts[i % N][1] + pts[(i + 1) % N][1]) / 2];
  p.moveTo(...mid(0)); for (let i = 1; i <= N; i++) p.quadraticCurveTo(...pts[i % N], ...mid(i)); p.closePath();
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.1); g.addColorStop(0, '#a9aeb4'); g.addColorStop(1, '#6f747c');
  ctx.fillStyle = g; ctx.fill(p); ctx.lineWidth = Math.max(3, r * 0.03); ctx.lineJoin = 'round'; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 0.38, r * 0.28, r * 0.14, -0.5, 0, TAU); ctx.fill();
  if (cracks > 0) {
    ctx.save(); ctx.clip(p); ctx.strokeStyle = rgba(PAL.ink, 0.8); ctx.lineWidth = Math.max(2.5, r * 0.012);
    const L = r * cracks;
    for (const a of [-0.4, 1.0, 2.5, 3.9]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * L * 0.45, Math.sin(a) * L * 0.45 + r * 0.03); ctx.lineTo(Math.cos(a + 0.18) * L, Math.sin(a + 0.18) * L); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}
export const JAR_SLOTS = Array.from({ length: 12 }, (_, i) => { const r = rng(300 + i); return { x: (r() - 0.5) * 0.5, y: -0.1 - (i % 6) * 0.1 - Math.floor(i / 6) * 0.05 - r() * 0.03, rot: r() * 6, c: ['#f7cf5a', '#ef8a7a', '#f4a3b4', '#ffd98a', '#9fd3f0', '#f2b35b'][i % 6] }; });
export function jar(ctx, cx, by, h, n = 0, glowA = 0, t = 0) {
  const w = h * 0.74, lw = Math.max(2.5, h * 0.03), bh = h * 0.8;
  if (glowA > 0) glow(ctx, cx, by - bh * 0.45, h * 1.1, '#ffd98a', glowA);
  const body = new Path2D(); body.roundRect(cx - w / 2, by - bh, w, bh, w * 0.22);
  ctx.save(); ctx.fillStyle = 'rgba(214,236,246,0.42)'; ctx.fill(body);
  ctx.save(); ctx.clip(body);
  for (let i = 0; i < Math.min(12, Math.floor(n)); i++) { const s = JAR_SLOTS[i]; puzzlePiece(ctx, cx + s.x * w, by + s.y * bh - h * 0.06, h * 0.17, s.c, s.rot + Math.sin(t * 1.5 + i) * 0.08, [1, -1, 1, -1], Math.max(1.5, lw * 0.6)); }
  if (glowA > 0) { ctx.fillStyle = `rgba(255,236,170,${0.25 * glowA})`; ctx.fill(body); }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.roundRect(cx - w * 0.36, by - bh * 0.88, w * 0.09, bh * 0.66, w * 0.05); ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke(body);
  const lid = new Path2D(); lid.roundRect(cx - w * 0.4, by - bh - h * 0.17, w * 0.8, h * 0.19, h * 0.05);
  ctx.fillStyle = '#c3955f'; ctx.fill(lid); ctx.stroke(lid);
  ctx.restore();
}
export function bow(ctx, x, y, s, t = 0, a = 1) {
  if (a <= 0) return;
  const lw = Math.max(1.6, s * 0.1);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const sg of [-1, 1]) {
    const sw = Math.sin(t * 4 + sg) * 0.08;
    const q = new Path2D(); q.moveTo(0, 0); q.quadraticCurveTo(sg * s * 0.35, s * 0.6, sg * s * (0.55 + sw), s * 1.15);
    ctx.lineWidth = s * 0.3 + lw * 2; ctx.strokeStyle = PAL.ink; ctx.stroke(q); ctx.lineWidth = s * 0.3; ctx.strokeStyle = RIB; ctx.stroke(q);
  }
  for (const sg of [-1, 1]) {
    const p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(sg * s * 1.0, -s * 0.75, sg * s * 1.15, s * 0.55, 0, 0);
    ctx.fillStyle = RIB; ctx.fill(p); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  }
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.22, s * 0.2, 0, 0, TAU); ctx.fillStyle = RIB_D; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke();
  ctx.restore();
}
export function pot(ctx, x, gy, ph) {
  const tw = ph * 1.2, bw = ph * 0.88, rimH = ph * 0.26, rimW = ph * 1.38, lw = Math.max(2, ph * 0.06);
  const top = gy - ph;
  const body = new Path2D(); body.moveTo(x - tw / 2, top + rimH * 0.7); body.lineTo(x + tw / 2, top + rimH * 0.7); body.lineTo(x + bw / 2, gy); body.quadraticCurveTo(x, gy + ph * 0.05, x - bw / 2, gy); body.closePath();
  const g = ctx.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0); g.addColorStop(0, '#f7f0e2'); g.addColorStop(0.62, '#efe6d2'); g.addColorStop(1, '#d6c7a8');
  ctx.fillStyle = g; ctx.fill(body); ctx.lineWidth = lw; ctx.strokeStyle = PAL.ink; ctx.stroke(body);
  const rim = new Path2D(); rim.roundRect(x - rimW / 2, top, rimW, rimH, rimH * 0.4);
  ctx.fillStyle = '#f4ecdb'; ctx.fill(rim); ctx.stroke(rim);
  ctx.beginPath(); ctx.ellipse(x, top + rimH * 0.22, rimW * 0.4, rimH * 0.26, 0, 0, TAU); ctx.fillStyle = '#7a5a40'; ctx.fill();
  return top + rimH * 0.25;
}
export function lanternChar(ctx, x, y, s, ch, t, ph, a = 1) {
  withAlpha(ctx, a, () => {
    lantern(ctx, x, y, s, t, ph);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.6 + ph) * 0.06); ctx.font = `bold ${s * 0.5}px ${SONG}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#b8322c'; ctx.fillText(ch, 0, 2); ctx.restore();
  });
}
// 拍立得：img 是要放进照片的画面（画布或图片），crop = [x, y, 宽, 高] 是取景；pw 照片宽；cap 0～1 是底下手写字写到哪
export function polaroid(ctx, img, crop, cx, cy, pw, rot, cap = 0, caption = '一刹那') {
  const ph = pw * crop[3] / crop[2], m = pw * 0.06 / 0.88, cw = pw + m * 2, ch = ph + m + pw * 0.24;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fillRect(-cw / 2 + 14, -ch / 2 + 18, cw, ch);
  ctx.fillStyle = '#fbf8f1'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.lineWidth = Math.max(2, cw * 0.004); ctx.strokeStyle = PAL.ink; ctx.strokeRect(-cw / 2, -ch / 2, cw, ch);
  ctx.drawImage(img, ...crop, -pw / 2, -ch / 2 + m, pw, ph);
  ctx.strokeRect(-pw / 2, -ch / 2 + m, pw, ph);
  handText(ctx, caption, 0, ch / 2 - pw * 0.12, pw * 0.11, cap, rgba(PAL.ink, 0.8), -0.03, true);
  ctx.restore();
}
