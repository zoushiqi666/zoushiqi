// 朵：守护小白的小白花
// drawDuo(ctx, x, y, size, o)
//   x, y  ：花茎底部（画布像素）
//   size  ：直立盛开时的整体高度（像素）。内部按高 160 的单位坐标绘制
//   o.open：0 花苞，0.5 半开，1 盛开
//   o.lean：左右摇摆（弧度，正值往右）
//   o.wilt：枯萎程度 0～1（花头垂下、花瓣下垂变黄、掉一片花瓣）
//   o.fallen：false 时不画掉在地上的那片花瓣（动画里自己画它飘落）
//   o.line：描边像素宽度
import { PAL, clamp, lerp, mix, rgba } from '../core/common.js';

export const UNIT_H = 160;
const STEM = 126;

// 三次贝塞尔上的点和切线方向
const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  const pt = [0, 1].map((i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]);
  const d = [0, 1].map((i) => 3 * u * u * (p1[i] - p0[i]) + 6 * u * t * (p2[i] - p1[i]) + 3 * t * t * (p3[i] - p2[i]));
  return { x: pt[0], y: pt[1], ang: Math.atan2(d[1], d[0]) };
};

export function drawDuo(ctx, x, y, size, o = {}) {
  const k = size / UNIT_H;
  const open = clamp(o.open ?? 1), w = clamp(o.wilt ?? 0), lean = o.lean ?? 0;
  const lw = (o.line ?? Math.max(2, size * 0.013)) / k;
  const stemCol = mix(PAL.stem, PAL.wiltStem, w);

  ctx.save();
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // 花茎：直立时笔直，枯萎时先往上再弯向右下
  const rot = (p) => [p[0] * Math.cos(lean) - p[1] * Math.sin(lean), p[0] * Math.sin(lean) + p[1] * Math.cos(lean)];
  const tip = rot([STEM * 0.42 * w, -STEM * (1 - 0.3 * w)]);
  const face = -Math.PI / 2 + lean + w * 2.25; // 花朵朝向
  const p0 = [0, 0], p1 = [0, -STEM * 0.5]; // 底部始终竖直，摇摆时茎是弯的而不是整根歪
  const p2 = [tip[0] - Math.cos(face) * STEM * 0.3, tip[1] - Math.sin(face) * STEM * 0.3];
  const stem = new Path2D(); stem.moveTo(...p0); stem.bezierCurveTo(...p1, ...p2, ...tip);
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.4 + lw * 1.6; ctx.stroke(stem);
  ctx.strokeStyle = stemCol; ctx.lineWidth = 4.4; ctx.stroke(stem);

  // 叶子：长在茎上，枯萎时下垂
  // o.reach = { side: 1 右叶 / -1 左叶, ang: 目标角度（弧度，0 朝右、-π/2 朝上）, len: 长度倍数, k: 0～1 伸出程度 }
  // 朵没有手：解丝带、勾纸角、拍石头都靠伸出一片叶子
  const leafAt = (t, side, len) => {
    const p = bez(p0, p1, p2, tip, t);
    let a = p.ang + side * 1.05;
    let d = Math.PI / 2 - a; d = Math.atan2(Math.sin(d), Math.cos(d)); // 枯萎时往正下方耷拉
    a += d * w * 0.45;
    const r = o.reach;
    if (r && r.side === side && (r.k ?? 1) > 0) {
      const k = clamp(r.k ?? 1);
      let da = r.ang - a; da = Math.atan2(Math.sin(da), Math.cos(da));
      a += da * k; len *= 1 + ((r.len ?? 1.6) - 1) * k;
    }
    drawLeaf(ctx, p.x, p.y, len, a, w, lw);
  };
  leafAt(0.3, 1, 40);
  leafAt(0.46, -1, 34);

  // 花头
  ctx.save();
  ctx.translate(...tip); ctx.rotate(face + Math.PI / 2);
  ctx.scale(1, 1 - 0.4 * w); // 垂下时看到的是侧面，略压扁
  drawHead(ctx, open, w, lw);
  ctx.restore();

  // 枯萎后掉在地上的花瓣
  if (w > 0.6 && o.fallen !== false) {
    ctx.save(); ctx.translate(46, -4); ctx.rotate(0.4); ctx.globalAlpha = smoothIn(w, 0.6, 0.85);
    petal(ctx, 20, 0.85, mix(PAL.petal, PAL.wiltPetal, w), lw);
    ctx.restore();
  }
  ctx.restore();
}

const smoothIn = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function drawLeaf(ctx, x, y, len, ang, w, lw) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const leaf = new Path2D();
  leaf.moveTo(0, 0);
  leaf.bezierCurveTo(len * 0.25, -len * 0.36, len * 0.75, -len * 0.34, len, 0);
  leaf.bezierCurveTo(len * 0.72, len * 0.3, len * 0.25, len * 0.3, 0, 0);
  const g = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
  g.addColorStop(0, mix(PAL.leafB, PAL.wiltStem, w)); g.addColorStop(1, mix(PAL.leafA, PAL.wiltStem, w * 0.9));
  ctx.fillStyle = g; ctx.fill(leaf);
  ctx.lineWidth = lw * 0.85; ctx.strokeStyle = PAL.ink; ctx.stroke(leaf);
  ctx.beginPath(); ctx.moveTo(len * 0.08, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.04, len * 0.86, 0);
  ctx.lineWidth = lw * 0.45; ctx.strokeStyle = rgba(PAL.leafVein, 0.55); ctx.stroke();
  ctx.restore();
}

// 一片花瓣：从根部 (0,0) 指向 +x，len 长，wk 宽度系数
function petal(ctx, len, wk, col, lw) {
  const p = new Path2D();
  p.moveTo(0, 0);
  p.bezierCurveTo(len * 0.25, -len * 0.5 * wk, len * 1.06, -len * 0.46 * wk, len, 0);
  p.bezierCurveTo(len * 1.06, len * 0.46 * wk, len * 0.25, len * 0.5 * wk, 0, 0);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, PAL.petalShade); g.addColorStop(0.45, col); g.addColorStop(1, col);
  ctx.fillStyle = g; ctx.fill(p);
  ctx.lineWidth = lw * 0.85; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  ctx.beginPath(); ctx.moveTo(len * 0.22, 0); ctx.lineTo(len * 0.68, 0);
  ctx.lineWidth = lw * 0.35; ctx.strokeStyle = rgba(PAL.ink, 0.22); ctx.stroke();
}

// 花头：本地坐标里 -y 是花朵朝向
function drawHead(ctx, open, w, lw) {
  const col = mix(PAL.petal, PAL.wiltPetal, w);
  // 花萼：花苞时包住花瓣根部
  const sep = 1 - open * 0.6;
  for (const a of [-0.55, 0.55, 0]) {
    ctx.save(); ctx.rotate(Math.PI / 2 + a * (1 + open * 1.4)); // 朝下的萼片
    ctx.scale(-1, 1);
    const g = new Path2D(); g.moveTo(0, 0); g.bezierCurveTo(6, -5, 14 * sep + 4, -3, 16 * sep + 4, 0); g.bezierCurveTo(14 * sep + 4, 3, 6, 5, 0, 0);
    ctx.rotate(Math.PI);
    ctx.fillStyle = mix(PAL.leafA, PAL.wiltStem, w); ctx.fill(g); ctx.lineWidth = lw * 0.7; ctx.strokeStyle = PAL.ink; ctx.stroke(g);
    ctx.restore();
  }
  const n = 6;
  const items = [];
  for (let i = 0; i < n; i++) {
    if (w > 0.6 && i === 1) continue; // 掉了一片
    // 盛开时的角度；左半边的花瓣用负角度，展开时从左边绕过去，左右对称
    let openA = (i / n) * Math.PI * 2 - Math.PI / 2 + 0.18;
    if (i >= 4) openA -= Math.PI * 2;
    // 花苞时两两重叠成三瓣（左、中、右），避免一排细线挤在一起
    const budA = -Math.PI / 2 + [0, 0.42, 0.42, 0, -0.42, -0.42][i];
    let a = lerp(budA, openA, open);
    a = lerp(a, Math.PI / 2, w * 0.28 * Math.abs(Math.cos(a))); // 枯萎时往下耷拉
    const len = lerp(27, 31, open) * (1 - 0.12 * w);
    const wk = lerp(0.8, 1, open);
    // 花苞时外侧的花瓣先画，中间的最后画，层次清楚
    const order = open < 0.5 ? [3, 1, 0, 2, 0, 1][i] : Math.sin(openA);
    items.push({ a, len, wk, order });
  }
  items.sort((p, q) => p.order - q.order);
  for (const it of items) { ctx.save(); ctx.rotate(it.a); petal(ctx, it.len, it.wk, col, lw); ctx.restore(); }
  // 花心
  const cr = 9 * smoothIn(open, 0.25, 0.8);
  if (cr > 0.5) {
    const cc = mix(PAL.core, PAL.wiltCore, w);
    ctx.beginPath(); ctx.arc(0, 0, cr, 0, Math.PI * 2); ctx.fillStyle = cc; ctx.fill();
    ctx.lineWidth = lw * 0.8; ctx.strokeStyle = PAL.ink; ctx.stroke();
    ctx.fillStyle = rgba(PAL.coreDot, 0.8);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = cr * 0.55 * Math.sqrt((i + 0.5) / 9); ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, cr * 0.09, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-cr * 0.35, -cr * 0.35, cr * 0.22, 0, Math.PI * 2); ctx.fill();
  }
}
