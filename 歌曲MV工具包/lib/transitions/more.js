// 转场（平面、便宜，不用模糊）：照参考片，大多是“画面里的东西扫过去”。用法和 index.js 一样：TRANS 里 type 写名字（已注册进 TRANSITIONS）
//
// 道具扫屏 / 白雾
//   wipeBy       一个大东西从镜头前横穿，盖满画面的那一刻换镜
//                opts: { object: 'ribbon' 粉飘带 + 爱心 | 'umbrella' 大伞 | 'fog' 白雾 | 'petals' 花瓣雨 | 'branch' 树枝 | 'lanterns' 灯笼 | 'cloth' 布 | fn(ctx, x, u, colors),
//                        dir: 1 从左到右 / -1, colors, cut 换镜的进度（0.5） }
//   sweepOverlay(ctx, t, 时刻, 物件, { dur, dir })  不用转场表，直接把物件盖在最上层扫过（字卡“带转场”特效用；镜头在这个时刻硬切）
//   fogWipe      闪白雾：一团白雾从一边涌过来盖满画面，在最浓处换镜（= wipeBy 的 fog）  opts: { dir, colors }
// 撕纸
//   tearPaper    前一镜沿一条锯齿撕口被撕开拉走，撕口露出一道白纸边，下面是后一镜
//                opts: { dir: 'left' 往左撕走 | 'right' | 'up' | 'down', paper 纸边颜色, seed 撕口形状, width 纸边宽 }
// 纸条
//   pullTab      抽拉：后一镜像一张长纸条从一边抽进来，带一点回弹  opts: { dir: 'up'|'down'|'left'|'right' }
//   paperSlices  纸片一层层滑入：后一镜切成几条，错开滑进来          opts: { n: 5, dir: 'left'|'right', stagger: 0.12 }
// 形状
//   colorWipe    一团带毛边的颜色从某点涨满画面再退开，露出后一镜      opts: { color, from: [x, y] }
//   shapeMask    后一镜从一个形状里长出来（圆 / 心 / 星 / 花 / 叶）     opts: { shape, from: [x, y], ink, spin }
// 卡点快切（不是转场，是“镜头函数”）
//   beatCuts(镜头函数列表, 时刻表, { start })  在给定的鼓点上轮流切换几个镜头
//   freezeOn(镜头函数, 时刻表, hold)            在鼓点上定格 hold 秒
import { W, H } from '../core/stage.js';
import { rng, clamp, lerp, smooth, easeOut, easeIn, backOut, TAU } from '../core/util.js';
import { TRANSITIONS } from './index.js';

const INK = '#3B2A2A';
// 接缝阴影：一条渐变带（代替 shadowBlur，便宜）
function seam(ctx, x0, y0, x1, y1, a) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(40,25,20,${a})`); g.addColorStop(1, 'rgba(40,25,20,0)');
  ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || W, Math.abs(y1 - y0) || H);
}
const heartAt = (ctx, x, y, s) => { ctx.beginPath(); ctx.moveTo(x, y + s * 0.35); ctx.bezierCurveTo(x - s * 0.7, y - s * 0.1, x - s * 0.45, y - s * 0.65, x, y - s * 0.3); ctx.bezierCurveTo(x + s * 0.45, y - s * 0.65, x + s * 0.7, y - s * 0.1, x, y + s * 0.35); ctx.closePath(); };

// ---------- 道具扫屏 ----------
const OBJECTS = {
  // 粉色飘带：一条很宽的波浪带子，中间一道浅色条纹，边上飘几颗爱心（参考 18.5 秒“香水味”）
  ribbon(ctx, x, u, cols) {
    const w = W * 1.25, pts = [];
    for (let y = -100; y <= H + 100; y += 40) pts.push([x + Math.sin(y * 0.0032 + u * 5) * 170, y]);
    const band = (half, col) => {
      ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px - half, py) : ctx.moveTo(px - half, py)));
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(pts[i][0] + half, pts[i][1]);
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    };
    band(w / 2, cols[0]); band(w * 0.16, cols[1]);
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 8;
    ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px - w / 2, py) : ctx.moveTo(px - w / 2, py))); ctx.stroke(); ctx.restore();
    const R = rng(11);
    for (let i = 0; i < 9; i++) { const hy = R() * H, hx = x - w / 2 - 40 - R() * 160 + Math.sin(u * 7 + i) * 20; ctx.fillStyle = cols[2]; heartAt(ctx, hx, hy, 46 + R() * 40); ctx.fill(); }
  },
  // 大伞：一把巨大的伞面从镜头前扫过（伞面边缘带波浪，伞骨几道深色线，伞柄）
  umbrella: (ctx, x, u, cols) => {
    const cy = H * 1.02, rx = W * 1.15, ry = H * 1.08; // 伞面要盖满整个画面（盖满时正好换镜）
    ctx.save(); ctx.translate(x, cy); ctx.rotate((u - 0.5) * 0.25);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, Math.PI, TAU);
    const n = 6; for (let i = n; i >= 0; i--) { const a = -rx + (2 * rx * i) / n, b = -rx + (2 * rx * (i - 1)) / n; if (i > 0) ctx.quadraticCurveTo((a + b) / 2, 140, b, 0); }
    ctx.closePath(); ctx.fillStyle = cols[0]; ctx.fill(); ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = cols[1]; ctx.lineWidth = 10;
    for (let i = 1; i < n; i++) { const a = -rx + (2 * rx * i) / n; ctx.beginPath(); ctx.moveTo(0, -ry); ctx.quadraticCurveTo(a * 0.6, -ry * 0.5, a, 0); ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(0, -ry); ctx.lineTo(0, H); ctx.stroke();
    ctx.strokeStyle = '#7A5A44'; ctx.lineWidth = 22; ctx.stroke();
    ctx.restore();
  },
  // 白雾：一大团叠起来的白色圆团（半透明，边缘软一点，不用模糊）
  fog(ctx, x, u, cols) {
    const R = rng(23);
    for (let ring = 0; ring < 3; ring++) {
      ctx.fillStyle = cols[ring % cols.length];
      ctx.globalAlpha = [0.35, 0.6, 0.95][ring];
      const spread = [1.0, 0.82, 0.64][ring];
      for (let i = 0; i < 26; i++) { const yy = -200 + R() * (H + 400), xx = x + (R() - 0.5) * W * 1.5 * spread, r = (260 + R() * 260) * spread; ctx.beginPath(); ctx.arc(xx + Math.sin(u * 4 + i) * 30, yy, r, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  },
  // 花瓣雨：一大片花瓣成团扫过
  petals(ctx, x, u, cols) {
    const R = rng(31);
    for (let i = 0; i < 170; i++) {
      const yy = -100 + R() * (H + 200), xx = x + (R() - 0.5) * W * 1.5 * (0.55 + 0.45 * Math.sin(yy * 0.004 + 1)), r = 40 + R() * 70, rot = R() * TAU + u * (R() - 0.5) * 6;
      ctx.save(); ctx.translate(xx, yy); ctx.rotate(rot); ctx.scale(0.55 + 0.45 * Math.abs(Math.cos(u * 5 + i)), 1); ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r); ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r); ctx.fill(); ctx.restore();
    }
  },
  branch(ctx, x, u, cols) {
    const R = rng(7); ctx.save(); ctx.translate(x, H * 0.5); ctx.rotate(-0.15 + u * 0.1);
    ctx.strokeStyle = INK; ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -H * 0.8); ctx.quadraticCurveTo(80, 0, -40, H * 0.8); ctx.stroke();
    ctx.strokeStyle = '#7A5A44'; ctx.lineWidth = 16; ctx.stroke();
    for (let i = 0; i < 46; i++) {
      const yy = -H * 0.75 + R() * H * 1.5, xx = (R() - 0.5) * 900, s = 70 + R() * 110, rot = R() * TAU;
      ctx.save(); ctx.translate(xx, yy); ctx.rotate(rot); ctx.fillStyle = cols[i % cols.length]; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.7, 0, 0, s); ctx.quadraticCurveTo(-s * 0.7, 0, 0, -s); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  },
  lanterns(ctx, x, u, cols) {
    for (let i = 0; i < 4; i++) {
      const lx = x + (i - 1.5) * 300, ly = H * (0.2 + (i % 2) * 0.35), s = 300;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.sin(u * 6 + i) * 0.08);
      ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, -H); ctx.lineTo(0, -s * 0.6); ctx.stroke();
      ctx.fillStyle = cols[i % cols.length]; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.62, s * 0.55, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F2C14E'; ctx.fillRect(-s * 0.25, -s * 0.66, s * 0.5, s * 0.14); ctx.strokeRect(-s * 0.25, -s * 0.66, s * 0.5, s * 0.14);
      ctx.restore();
    }
  },
  cloth(ctx, x, u, cols) {
    ctx.save(); ctx.fillStyle = cols[0]; ctx.strokeStyle = INK; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(x - 700, -50);
    for (let y = 0; y <= H + 100; y += 80) ctx.lineTo(x - 700 + Math.sin(y * 0.01 + u * 8) * 60, y);
    ctx.lineTo(x + 700 + Math.sin(u * 8) * 60, H + 100);
    for (let y = H + 100; y >= -50; y -= 80) ctx.lineTo(x + 700 + Math.sin(y * 0.012 + u * 9) * 70, y);
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  },
};
export const WIPE_COLORS = {
  ribbon: ['#F4A6BC', '#FBD9E2', '#E8607E'], petals: ['#F7C4CF', '#FBE0E4', '#F2A7B6', '#E86A82'], umbrella: ['#5E86A8', '#3E607E'], fog: ['#FFFFFF', '#F4F1EC', '#FFFFFF'],
  branch: ['#7FA766', '#6C9558', '#93B874'], lanterns: ['#D8463A', '#E0553F', '#C83A30'], cloth: ['#E8C8A0'],
};
// 把物件画在扫屏进度 u（0～1，0.5 时盖满画面中央）的位置
function drawObject(ctx, u, object, dir, colors) {
  const span = W * 1.6;
  const x = dir > 0 ? lerp(-span, W + span, smooth(0, 1, u)) : lerp(W + span, -span, smooth(0, 1, u));
  const cols = colors || WIPE_COLORS[typeof object === 'string' ? object : 'ribbon'] || WIPE_COLORS.ribbon;
  const fn = typeof object === 'function' ? object : OBJECTS[object];
  ctx.save(); if (dir < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); } fn(ctx, dir < 0 ? W - x : x, u, cols); ctx.restore();
}
export function wipeBy(io, { object = 'ribbon', dir = 1, colors = null, cut = 0.5 } = {}) {
  const { ctx, u } = io;
  (u < cut ? io.drawA : io.drawB)(ctx);
  drawObject(ctx, u, object, dir, colors);
}
// 不走转场表、直接盖在画面最上层的扫屏：at 时刻盖满画面（字卡的“带转场”特效用它；镜头表在 at 硬切，切点被藏住）
export function sweepOverlay(ctx, t, at, object = 'ribbon', { dur = 0.9, dir = 1, colors = null } = {}) {
  const u = (t - (at - dur / 2)) / dur;
  if (u <= 0 || u >= 1) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); drawObject(ctx, u, object, dir, colors); ctx.restore();
}
export const fogWipe = (io, o = {}) => wipeBy(io, { ...o, object: 'fog' });

// ---------- 撕纸 ----------
// 撕口：沿 y（竖撕）或 x（横撕）方向的一串锯齿点
function tearLine(seed, len, n = 28, amp = 34) {
  const R = rng(seed); const pts = [];
  for (let i = 0; i <= n; i++) pts.push([(R() - 0.5) * amp * 2 + Math.sin(i * 0.7) * amp * 0.6, -60 + (len + 120) * (i / n)]);
  return pts;
}
export function tearPaper(io, { dir = 'left', paper = '#FBF6EC', seed = 9, width = 26 } = {}) {
  const { ctx, u } = io;
  io.drawB(ctx);
  const vert = dir === 'left' || dir === 'right', len = vert ? H : W, across = vert ? W : H;
  const sgn = dir === 'left' || dir === 'up' ? -1 : 1;
  const e = easeIn(clamp(u, 0, 1)) * 0.55 + smooth(0, 1, u) * 0.45;
  // 撕口从画面另一边扫过来：前一镜只剩撕口“后面”那一块
  const edge = sgn < 0 ? lerp(across + 80, -80, e) : lerp(-80, across + 80, e);
  const line = tearLine(seed, len).map(([d, s]) => (vert ? [edge + d, s] : [s, edge + d]));
  const keep = (off) => {
    ctx.beginPath();
    line.forEach(([x, y], i) => { const px = vert ? x + off * -sgn : x, py = vert ? y : y + off * -sgn; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    if (vert) { const far = sgn < 0 ? -200 : W + 200; ctx.lineTo(far, H + 200); ctx.lineTo(far, -200); }
    else { const far = sgn < 0 ? -200 : H + 200; ctx.lineTo(W + 200, far); ctx.lineTo(-200, far); }
    ctx.closePath();
  };
  // 前一镜：被撕走的那一块（在撕口朝 sgn 的一侧），往 sgn 方向滑走一点、微微转
  const A = io.imgA(), slide = e * across * 0.25 * sgn;
  ctx.save();
  if (vert) ctx.translate(slide, 0); else ctx.translate(0, slide);
  ctx.rotate(e * 0.04 * sgn);
  keep(width); ctx.fillStyle = paper; ctx.fill();      // 白纸边（比画面多出一圈）
  ctx.save(); keep(0); ctx.clip(); ctx.drawImage(A, 0, 0); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(59,42,42,0.25)'; keep(width); ctx.stroke();
  ctx.restore();
  // 撕口旁边后一镜上的一道淡影
  const sx = vert ? edge + slide - sgn * width : 0, sy = vert ? 0 : edge + slide - sgn * width;
  if (vert) seam(ctx, sx, 0, sx + 50 * -sgn, 0, 0.25 * Math.sin(Math.PI * u)); else seam(ctx, 0, sy, 0, sy + 50 * -sgn, 0.25 * Math.sin(Math.PI * u));
}

// ---------- 纸条 ----------
export function pullTab(io, { dir = 'up', overshoot = 1.25 } = {}) {
  const { ctx, u } = io;
  io.drawA(ctx);
  const B = io.imgB(), k = backOut(clamp(u, 0, 1), overshoot);
  const off = 1 - k;
  const dx = dir === 'left' ? W * off : dir === 'right' ? -W * off : 0, dy = dir === 'up' ? H * off : dir === 'down' ? -H * off : 0;
  ctx.fillStyle = `rgba(40,25,20,${0.25 * u})`; ctx.fillRect(0, 0, W, H);
  // 纸条前缘的一道阴影
  if (dir === 'up') seam(ctx, 0, dy, 0, dy - 40, 0.35); else if (dir === 'down') seam(ctx, 0, dy + H, 0, dy + H + 40, 0.35);
  else if (dir === 'left') seam(ctx, dx, 0, dx - 40, 0, 0.35); else seam(ctx, dx + W, 0, dx + W + 40, 0, 0.35);
  ctx.drawImage(B, dx, dy);
  const tx = dir === 'left' ? dx + 0 : dir === 'right' ? dx + W : W / 2, ty = dir === 'up' ? dy : dir === 'down' ? dy + H : H / 2;
  ctx.save(); ctx.fillStyle = '#F2C14E'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath();
  if (dir === 'up' || dir === 'down') ctx.roundRect(tx - 70, ty - (dir === 'up' ? 40 : 0), 140, 40, 10); else ctx.roundRect(tx - (dir === 'left' ? 40 : 0), ty - 70, 40, 140, 10);
  ctx.fill(); ctx.stroke(); ctx.restore();
}
export function paperSlices(io, { n = 5, dir = 'left', stagger = 0.12, dur = 0.5 } = {}) {
  const { ctx, u } = io;
  io.drawA(ctx);
  const B = io.imgB(), h = H / n, sgn = dir === 'left' ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const k = backOut(clamp((u - i * stagger) / dur, 0, 1), 1.3);
    if (k <= 0) continue;
    const x = sgn * W * (1 - k);
    seam(ctx, 0, (i + 1) * h, 0, (i + 1) * h + 24, 0.3);
    ctx.save(); ctx.beginPath(); ctx.rect(x, i * h - 1, W, h + 2); ctx.clip(); ctx.drawImage(B, x, 0); ctx.restore();
  }
}

// ---------- 形状 ----------
function blobPath(ctx, cx, cy, r, seed, t) {
  const R = rng(seed), k = 96, ph = Array.from({ length: 4 }, () => R() * TAU);
  ctx.beginPath();
  for (let i = 0; i <= k; i++) {
    const a = (i / k) * TAU, w = 1 + 0.08 * Math.sin(a * 3 + ph[0] + t * 2) + 0.05 * Math.sin(a * 5 + ph[1]) + 0.04 * Math.sin(a * 8 + ph[2] - t * 3);
    const x = cx + Math.cos(a) * r * w, y = cy + Math.sin(a) * r * w;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
export function colorWipe(io, { color = '#F2C14E', from = [W / 2, H / 2], seed = 3 } = {}) {
  const { ctx, u } = io;
  const rMax = Math.hypot(W, H) * 0.65;
  if (u < 0.5) {
    io.drawA(ctx);
    const r = rMax * easeIn(u * 2);
    ctx.save(); blobPath(ctx, from[0], from[1], r, seed, u); ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  } else {
    ctx.fillStyle = color; ctx.fillRect(0, 0, W, H);
    const B = io.imgB(), r = rMax * easeOut((u - 0.5) * 2);
    ctx.save(); blobPath(ctx, W / 2, H / 2, r, seed + 1, u); ctx.save(); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  }
}
export function shapePath(ctx, shape, x, y, r, rot = 0) {
  ctx.beginPath();
  const pt = (a, rr) => [x + Math.cos(a + rot) * rr, y + Math.sin(a + rot) * rr];
  if (shape === 'circle') { ctx.arc(x, y, r, 0, TAU); return; }
  if (shape === 'star') { for (let i = 0; i < 10; i++) { const [px, py] = pt(-Math.PI / 2 + i * Math.PI / 5, i % 2 ? r * 0.48 : r); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); return; }
  if (shape === 'flower') { for (let i = 0; i <= 120; i++) { const a = (i / 120) * TAU, rr = r * (0.78 + 0.22 * Math.cos(a * 5)); const [px, py] = pt(a, rr); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); return; }
  if (shape === 'leaf') { ctx.save(); ctx.translate(x, y); ctx.rotate(rot + 0.6); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.95, 0, 0, r); ctx.quadraticCurveTo(-r * 0.95, 0, 0, -r); ctx.restore(); return; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const s = r / 16;
  for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU; const hx = 16 * Math.pow(Math.sin(a), 3) * s, hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s; i ? ctx.lineTo(hx, hy) : ctx.moveTo(hx, hy); }
  ctx.closePath();
  ctx.restore();
}
export function shapeMask(io, { shape = 'heart', from = [W / 2, H / 2], ink = INK, spin = 0.6, power = 1.7 } = {}) {
  const { ctx, u } = io;
  io.drawA(ctx);
  const B = io.imgB(), rMax = Math.hypot(W, H) * (shape === 'star' ? 1.5 : 1.1), r = rMax * Math.pow(u, power) + 4;
  const cx = lerp(from[0], W / 2, smooth(0.3, 1, u)), cy = lerp(from[1], H / 2, smooth(0.3, 1, u)), rot = (1 - u) * spin;
  ctx.save(); shapePath(ctx, shape, cx, cy, r, rot); ctx.save(); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore();
  ctx.lineWidth = 10; ctx.strokeStyle = ink; ctx.globalAlpha = 1 - smooth(0.7, 1, u); ctx.stroke(); ctx.restore();
}

// ---------- 卡点快切 ----------
export function beatCuts(fns, times, { start = 0 } = {}) {
  const ts = [...times].sort((a, b) => a - b);
  return (ctx, t) => { let k = start; for (const h of ts) if (t >= h) k++; fns[((k % fns.length) + fns.length) % fns.length](ctx, t); };
}
export function freezeOn(fn, times, hold = 0.25) {
  return (ctx, t) => { let tt = t; for (const h of times) if (t >= h && t < h + hold) tt = h; fn(ctx, tt); };
}

Object.assign(TRANSITIONS, { wipeBy, fogWipe, tearPaper, pullTab, paperSlices, colorWipe, shapeMask });
