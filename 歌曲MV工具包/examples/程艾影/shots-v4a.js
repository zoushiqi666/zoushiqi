// 《程艾影》歌词 MV · 小白与朵 · v1 —— 镜头
// 每个镜头是 sNN(ctx, t)，t 是成片时刻（秒）；转场时会在镜头区间外调用，所以都用 smooth / clamp 限制进度
// 成片 0 秒 = 原曲 35.78 秒；节拍 76 BPM，成片 0 秒正好是强拍（第 0 拍在成片 0.0025 秒）
// ---- 自动 import 开始（tools/auto-import.cjs 生成，不要手改）----
import { W, H } from '../../lib/core/stage.js';
import { withAlpha, cam, ease, backOut, TAU, clamp, lerp, smooth, rng, rgba, mix } from '../../lib/core/util.js';
import { PAL } from '../../lib/core/common.js';
import { beatGrid } from '../../lib/rhythm/beat.js';
import { glow, stars, sparkles } from '../../lib/effects/paint.js';
import { heart, clock } from '../../lib/props/items.js';
import { sky, sun, moon, hillsV, seaV, INK, cloudV } from '../../lib/scenes/elements.js';
import { handR, exprTrack, xb, idleO, CUP } from '../../lib/characters/pose.js';
import { cutout } from '../../lib/characters/layer.js';
import { duoCore, potDuo, potSoil } from '../../lib/characters/duo-pot.js';
import { lyricCards, brushText, glowText, handText, seal, KAI } from '../../lib/lyrics/cards.js';
import * as M from '../../lib/characters/motion.js';
// ---- 自动 import 结束 ----

export const GRID = beatGrid(76, 0.0025), BPM = GRID.bpm, BEAT0 = GRID.beat0;
const B = (k) => GRID.at(k);
export const DURATION = +B(80).toFixed(3); // 20 小节 ≈ 63.16 秒

// ---------- 歌词：每组字在 [t0, t1] 内依次出现（组的起止按人声能量曲线定，见 数据/vocal-profile.txt） ----------
const grp = (text, t0, t1) => { const n = [...text].length; return { text, ts: Array.from({ length: n }, (_, j) => +(t0 + (n > 1 ? j * (t1 - t0) / (n - 1) : 0)).toFixed(2)) }; };
export const L = {
  l1a: grp('伍岚正和程艾影', 6.05, 7.85), l1b: grp('从上海到武汉', 8.45, 11.6),
  l2a: grp('他们要坐十天马车', 13.55, 16.3), l2b: grp('三天两夜的轮船', 17.0, 20.3),
  l3a: grp('泥路上艾影含着糖', 25.15, 26.95), l3b: grp('靠着岚正的肩膀', 27.35, 30.8),
  l4a: grp('马车经过村庄', 32.45, 35.2), l4b: grp('石路颠簸', 35.85, 37.2), l4c: grp('不渝的情肠', 37.85, 39.3),
  l5a: grp('一路望', 40.95, 41.85), l5b: grp('跌跌撞', 42.6, 43.55), l5c: grp('午夜流星何去何往', 44.2, 47.7),
  l6a: grp('路海长', 49.45, 50.35), l6b: grp('青夜旷', 51.1, 52.0),
  l6c: { text: '越过群山追斜阳', ts: [52.7, 53.15, 53.6, 54.05, 55.6, 56.0, 56.4] },
};
// 一句字卡在 end 前 0.3 秒淡出
const fadeOut = (t, end) => 1 - smooth(end - 0.3, end, t);

// ---------- 通用 ----------
const INKC = PAL.ink;
const S0 = 440; // 小白全景身高（竖屏）
const GY = 1470; // 脚底
function stroke(ctx, p, w = 4, a = INK) { ctx.lineWidth = w; ctx.strokeStyle = rgba(INKC, a); ctx.stroke(p); }
function fillStroke(ctx, p, col, w = 4, a = INK) { ctx.fillStyle = col; ctx.fill(p); stroke(ctx, p, w, a); }
// 节拍上的一下颠簸（只给马车 / 角色用，整个画面不动）：强拍更重
function bump(t, amp = 8) {
  const { i, phase } = M.beatAt(t, BPM, BEAT0);
  const k = i % 4 === 0 ? 1 : 0.45;
  return -amp * k * Math.exp(-phase * 7) * Math.sin(Math.min(1, phase * 6) * Math.PI);
}
// 小白抱着陶盆（盆在身体右前方）：先画小白，再画盆
function carryDuo(c, x, gy, S, o, duoO = {}, extra = {}) {
  const k = S / 104;
  xb(c, x, gy, S, M.combine({ armR: 0.95, armL: 0.5 }, o));
  const side = (o.yaw ?? 0) > 0.6 ? 1 : 1;
  const px = x + side * 36 * k, pg = gy - 20 * k, fs = S * 0.36;
  const r = potDuo(c, px, pg, fs, { open: 1, ...duoO }, { t: extra.t ?? 0 });
  if (extra.wrapper) candyWrapper(c, px - fs * 0.16, pg - fs * 0.3, fs * 0.16);
  return r;
}

// ---------- 道具 ----------
// 糖：红白条纹糖纸包着，两头拧起来
export function candy(ctx, x, y, s, rot = 0, unwrap = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const lw = Math.max(2, s * 0.09);
  for (const sg of [-1, 1]) {
    const p = new Path2D(); const o = unwrap * s * 0.5;
    p.moveTo(sg * s * 0.5, 0); p.lineTo(sg * (s * 0.95 + o), -s * 0.38); p.lineTo(sg * (s * 1.02 + o), 0); p.lineTo(sg * (s * 0.95 + o), s * 0.38); p.closePath();
    fillStroke(ctx, p, '#F6EEE6', lw, 0.85);
  }
  const body = new Path2D(); body.ellipse(0, 0, s * 0.56, s * 0.42, 0, 0, TAU);
  ctx.save(); ctx.clip(body); ctx.fillStyle = '#E8483F'; ctx.fillRect(-s, -s, s * 2, s * 2);
  ctx.fillStyle = '#FBF3E6'; for (let i = -3; i <= 3; i++) { ctx.save(); ctx.rotate(0.6); ctx.fillRect(i * s * 0.28 - s * 0.06, -s, s * 0.12, s * 2); ctx.restore(); }
  ctx.restore(); stroke(ctx, body, lw, 0.9);
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.18, s * 0.14, s * 0.07, -0.4, 0, TAU); ctx.fill();
  ctx.restore();
}
// 糖纸（剥开后系在陶盆边上的小红白纸结）
function candyWrapper(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  for (const sg of [-1, 1]) { const p = new Path2D(); p.moveTo(0, 0); p.lineTo(sg * s, -s * 0.5); p.lineTo(sg * s * 0.9, s * 0.45); p.closePath(); fillStroke(ctx, p, sg < 0 ? '#E8483F' : '#F6EEE6', Math.max(1.5, s * 0.12), 0.8); }
  const k = new Path2D(); k.arc(0, 0, s * 0.22, 0, TAU); fillStroke(ctx, k, '#E8483F', Math.max(1.5, s * 0.1), 0.8);
  ctx.restore();
}
// 木牌“武汉 →”
function signPost(ctx, x, gy, k) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, gy); const s = backOut(k, 2); ctx.scale(1, s); ctx.translate(0, 0);
  const post = new Path2D(); post.rect(-10, -260, 20, 260); fillStroke(ctx, post, '#9C6B45', 4);
  const bd = new Path2D(); bd.moveTo(-110, -250); bd.lineTo(120, -250); bd.lineTo(160, -205); bd.lineTo(120, -160); bd.lineTo(-110, -160); bd.closePath();
  fillStroke(ctx, bd, '#D9B07A', 4.5);
  ctx.font = `bold 58px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4A3424'; ctx.fillText('武汉', 10, -204);
  ctx.restore();
}
// 车轮
function wheel(ctx, x, y, r, rot) {
  const p = new Path2D(); p.arc(x, y, r, 0, TAU); ctx.lineWidth = r * 0.16; ctx.strokeStyle = '#7A5236'; ctx.stroke(p); stroke(ctx, p, 4);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = '#7A5236'; ctx.lineWidth = r * 0.08;
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * TAU / 8) * r * 0.92, Math.sin(i * TAU / 8) * r * 0.92); ctx.stroke(); }
  ctx.restore();
  const hub = new Path2D(); hub.arc(x, y, r * 0.16, 0, TAU); fillStroke(ctx, hub, '#5E3F2A', 3);
}
// 马（圆润，棕色，一个点眼睛）：x,gy 前蹄落地处附近，s 身高；step 走路相位
function horse(ctx, x, gy, s, step, bob = 0) {
  const k = s / 100, by = gy - 52 * k + bob;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 腿（远侧两条先画、颜色深一点）
  const legs = [[-30, 0.5, '#8A5E40'], [24, 0, '#8A5E40'], [-22, 0, '#A0704C'], [32, 0.5, '#A0704C']];
  for (const [lx, ph, col] of legs) {
    const a = Math.sin(step * TAU + ph * TAU) * 0.35;
    ctx.save(); ctx.translate(x + lx * k, by + 6 * k); ctx.rotate(a);
    const p = new Path2D(); p.roundRect(-6 * k, 0, 12 * k, 44 * k, 5 * k); fillStroke(ctx, p, col, 3.5);
    const h = new Path2D(); h.roundRect(-7 * k, 38 * k, 14 * k, 9 * k, 3 * k); fillStroke(ctx, h, '#4A3424', 3);
    ctx.restore();
  }
  // 尾巴
  const tl = new Path2D(); tl.moveTo(x - 44 * k, by - 10 * k); tl.quadraticCurveTo(x - 66 * k, by + 4 * k + Math.sin(step * TAU) * 4 * k, x - 58 * k, by + 30 * k); tl.quadraticCurveTo(x - 52 * k, by + 8 * k, x - 42 * k, by - 2 * k); fillStroke(ctx, tl, '#5E3F2A', 3);
  // 身体
  const bd = new Path2D(); bd.ellipse(x, by, 48 * k, 24 * k, 0, 0, TAU); fillStroke(ctx, bd, '#A0704C', 4);
  // 脖子和头
  const nk = new Path2D(); nk.moveTo(x + 26 * k, by - 14 * k); nk.lineTo(x + 46 * k, by - 52 * k); nk.lineTo(x + 62 * k, by - 46 * k); nk.lineTo(x + 46 * k, by - 2 * k); nk.closePath(); fillStroke(ctx, nk, '#A0704C', 4);
  const hd = new Path2D(); hd.ellipse(x + 62 * k, by - 50 * k, 22 * k, 13 * k, 0.45, 0, TAU); fillStroke(ctx, hd, '#A0704C', 4);
  const mz = new Path2D(); mz.ellipse(x + 78 * k, by - 40 * k, 9 * k, 8 * k, 0.45, 0, TAU); fillStroke(ctx, mz, '#C79A72', 3);
  const ear = new Path2D(); ear.moveTo(x + 50 * k, by - 60 * k); ear.lineTo(x + 52 * k, by - 76 * k); ear.lineTo(x + 59 * k, by - 62 * k); fillStroke(ctx, ear, '#A0704C', 3);
  // 鬃毛
  const mn = new Path2D(); mn.moveTo(x + 30 * k, by - 18 * k); mn.quadraticCurveTo(x + 36 * k, by - 50 * k, x + 52 * k, by - 62 * k); mn.lineTo(x + 46 * k, by - 50 * k); mn.quadraticCurveTo(x + 40 * k, by - 30 * k, x + 38 * k, by - 12 * k); mn.closePath(); fillStroke(ctx, mn, '#5E3F2A', 3);
  ctx.fillStyle = '#2C1F19'; ctx.beginPath(); ctx.arc(x + 62 * k, by - 54 * k, 2.8 * k, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(244,164,156,0.6)'; ctx.beginPath(); ctx.ellipse(x + 66 * k, by - 45 * k, 5 * k, 3 * k, 0.4, 0, TAU); ctx.fill();
  ctx.restore();
  return { shaft: [x + 26 * k, by - 4 * k] };
}
// 马车（车板 + 栏杆 + 大轮），x 车板中心，gy 地面；返回车板顶面 y
function cart(ctx, x, gy, s, rot, marks = 0, markK = 1) {
  const k = s / 100, r = 34 * k, top = gy - r - 18 * k;
  const bed = new Path2D(); bed.roundRect(x - 78 * k, top, 156 * k, 16 * k, 3 * k); fillStroke(ctx, bed, '#B98A5A', 4);
  const side = new Path2D(); side.rect(x - 78 * k, top - 22 * k, 156 * k, 22 * k); fillStroke(ctx, side, '#C99A68', 4);
  ctx.strokeStyle = rgba(INKC, 0.5); ctx.lineWidth = 2.5; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - 78 * k + i * 26 * k, top - 22 * k); ctx.lineTo(x - 78 * k + i * 26 * k, top); ctx.stroke(); }
  // 刻痕：十天
  for (let i = 0; i < marks; i++) {
    const a = i < marks - 1 ? 1 : markK;
    withAlpha(ctx, a, () => { ctx.strokeStyle = '#5A3A24'; ctx.lineWidth = 3.5 * Math.max(1, k); const mx = x - 66 * k + i * 12.5 * k; ctx.beginPath(); ctx.moveTo(mx, top - 18 * k); ctx.lineTo(mx + 3 * k, top - 4 * k); ctx.stroke(); });
  }
  const sh = new Path2D(); sh.moveTo(x + 78 * k, top + 4 * k); sh.lineTo(x + 150 * k, top - 10 * k); sh.lineTo(x + 150 * k, top - 4 * k); sh.lineTo(x + 78 * k, top + 12 * k); sh.closePath(); fillStroke(ctx, sh, '#9C6B45', 3);
  wheel(ctx, x - 30 * k, gy - r, r, rot);
  return top - 22 * k;
}
// 轮船（侧面）：x 船中心，wy 水线
function ship(ctx, x, wy, s, t) {
  const k = s / 100;
  // 烟
  for (let i = 0; i < 6; i++) { const u = ((t * 0.35 + i / 6) % 1), sx = x + 22 * k - u * 140 * k, sy = wy - 118 * k - u * 90 * k, r = (10 + u * 26) * k; withAlpha(ctx, (1 - u) * 0.75, () => { const p = new Path2D(); p.arc(sx, sy, r, 0, TAU); fillStroke(ctx, p, '#D8D3CC', 3, 0.4); }); }
  const ch = new Path2D(); ch.rect(x + 10 * k, wy - 112 * k, 24 * k, 52 * k); fillStroke(ctx, ch, '#3A2A22', 3.5);
  ctx.fillStyle = '#C8473D'; ctx.fillRect(x + 10 * k, wy - 104 * k, 24 * k, 9 * k);
  const cab = new Path2D(); cab.roundRect(x - 60 * k, wy - 62 * k, 110 * k, 34 * k, 4 * k); fillStroke(ctx, cab, '#EFE6D2', 4);
  ctx.fillStyle = '#FFD98A'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x - 44 * k + i * 21 * k, wy - 45 * k, 5 * k, 0, TAU); ctx.fill(); }
  const hull = new Path2D(); hull.moveTo(x - 120 * k, wy - 28 * k); hull.lineTo(x + 110 * k, wy - 28 * k); hull.lineTo(x + 84 * k, wy + 18 * k); hull.lineTo(x - 100 * k, wy + 18 * k); hull.closePath(); fillStroke(ctx, hull, '#7A4A3A', 4.5);
  ctx.fillStyle = '#F2EEE4'; ctx.fillRect(x - 114 * k, wy - 20 * k, 220 * k, 7 * k);
  return wy - 28 * k; // 甲板
}
// 白墙黑瓦的村舍
function house(ctx, x, gy, w, h, seed) {
  const r = rng(seed);
  const wall = new Path2D(); wall.rect(x - w / 2, gy - h, w, h); fillStroke(ctx, wall, '#F2EEE4', 3.5);
  const rf = new Path2D(); const rh = h * 0.42;
  rf.moveTo(x - w / 2 - w * 0.12, gy - h + 4); rf.quadraticCurveTo(x - w * 0.3, gy - h - rh * 0.15, x - w * 0.36, gy - h - rh); rf.lineTo(x + w * 0.36, gy - h - rh); rf.quadraticCurveTo(x + w * 0.3, gy - h - rh * 0.15, x + w / 2 + w * 0.12, gy - h + 4); rf.closePath();
  fillStroke(ctx, rf, '#4A4A55', 3.5);
  const d = new Path2D(); d.rect(x - w * 0.1 + (r() - 0.5) * w * 0.3, gy - h * 0.55, w * 0.2, h * 0.55); fillStroke(ctx, d, '#6B4A35', 3);
  const wd = new Path2D(); wd.rect(x + w * 0.2, gy - h * 0.72, w * 0.16, h * 0.2); fillStroke(ctx, wd, '#8A7F70', 2.5);
}
// 流星：head 位置 + 拖尾方向
function meteor(ctx, x, y, len, a, big = 1) {
  const dx = Math.cos(2.45), dy = Math.sin(2.45); // 从右上往左下
  const g = ctx.createLinearGradient(x, y, x - dx * len, y - dy * len);
  g.addColorStop(0, `rgba(255,246,214,${0.95 * a})`); g.addColorStop(1, 'rgba(255,246,214,0)');
  ctx.save(); ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = 7 * big; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dx * len, y - dy * len); ctx.stroke(); ctx.restore();
  glow(ctx, x, y, 60 * big, '#fff3c4', a);
}


// ---------- v3 环境细节：飞鸟、炊烟、萤火虫 ----------
// 一只鸟：两段弧线，flap 是扇翅相位
export function bird(ctx, x, y, s, flap, col = '#3A2A22') {
  const a = Math.sin(flap) * 0.6;
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * 0.12); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s, -s * 0.3 * (1 + a)); ctx.quadraticCurveTo(-s * 0.45, -s * (0.55 + a * 0.5), 0, 0); ctx.quadraticCurveTo(s * 0.45, -s * (0.55 + a * 0.5), s, -s * 0.3 * (1 + a)); ctx.stroke();
  ctx.restore();
}
// 一群鸟从 (x0,y0) 飞到 (x1,y1)，时间 [t0,t1]
export function flock(ctx, t, t0, t1, [x0, y0], [x1, y1], n = 5, s = 18, seed = 3, col) {
  const u = (t - t0) / (t1 - t0); if (u <= 0 || u >= 1) return;
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const ox = (r() - 0.5) * 160, oy = (r() - 0.5) * 90, lag = r() * 0.12, uu = clamp((u - lag) / (1 - lag)); if (uu <= 0) continue;
    bird(ctx, lerp(x0, x1, uu) + ox + Math.sin(t * 2 + i) * 8, lerp(y0, y1, uu) + oy - Math.sin(uu * Math.PI) * 80, s * (0.8 + r() * 0.4), t * 11 + i * 1.7, col); }
}
export function smoke(ctx, t, x, y, s = 1, seed = 1) {
  for (let i = 0; i < 5; i++) { const u = ((t * 0.28 + i / 5 + seed * 0.13) % 1), r = (8 + u * 26) * s; withAlpha(ctx, (1 - u) * 0.55, () => { ctx.fillStyle = '#F4F0EA'; ctx.beginPath(); ctx.arc(x + Math.sin(u * 5 + seed) * 14 * s + u * 30 * s, y - u * 160 * s, r, 0, TAU); ctx.fill(); }); }
}
export function fireflies(ctx, t, cx, cy, R, n = 14, seed = 5) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const ph = r() * TAU, ax = r() * R, ay = r() * R * 0.5, sp = 0.3 + r() * 0.5; const x = cx + Math.sin(t * sp + ph) * ax, y = cy + Math.cos(t * sp * 1.3 + ph) * ay; const a = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2.5 + ph * 3)); glow(ctx, x, y, 22, '#FFF0A0', a); ctx.fillStyle = `rgba(255,250,200,${a})`; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, TAU); ctx.fill(); }
}


// ---------- v4 村庄零件 ----------
export function tree(ctx, x, gy, s, t = 0, col = '#7FB06A') {
  const sw = Math.sin(t * 1.3 + x * 0.01) * 0.04;
  const tr = new Path2D(); tr.rect(x - s * 0.08, gy - s * 0.55, s * 0.16, s * 0.55); fillStroke(ctx, tr, '#8A6A4A', 3);
  ctx.save(); ctx.translate(x, gy - s * 0.55); ctx.rotate(sw);
  const cr = new Path2D(); cr.arc(-s * 0.18, -s * 0.12, s * 0.3, 0, TAU); cr.moveTo(s * 0.48, -s * 0.14); cr.arc(s * 0.2, -s * 0.14, s * 0.28, 0, TAU); cr.moveTo(s * 0.32, -s * 0.36); cr.arc(0, -s * 0.36, s * 0.32, 0, TAU);
  ctx.lineWidth = 7; ctx.strokeStyle = rgba(INKC, INK); ctx.stroke(cr); ctx.fillStyle = col; ctx.fill(cr);
  ctx.fillStyle = rgba('#FFFFFF', 0.18); ctx.beginPath(); ctx.arc(-s * 0.08, -s * 0.44, s * 0.12, 0, TAU); ctx.fill();
  ctx.restore();
}
export function willow(ctx, x, gy, s, t) {
  const tr = new Path2D(); tr.moveTo(x - s * 0.06, gy); tr.quadraticCurveTo(x - s * 0.1, gy - s * 0.5, x, gy - s * 0.8); tr.lineTo(x + s * 0.06, gy - s * 0.8); tr.quadraticCurveTo(x, gy - s * 0.5, x + s * 0.06, gy); tr.closePath(); fillStroke(ctx, tr, '#7A5A3E', 3);
  ctx.strokeStyle = '#8CC070'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.4, bx = x + Math.sin(a) * s * 0.35, by = gy - s * 0.8 - Math.cos(a) * s * 0.12, len = s * (0.45 + 0.2 * Math.cos(a)), w = Math.sin(t * 1.6 + i) * s * 0.05; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + w * 0.5 + Math.sin(a) * s * 0.1, by + len * 0.5, bx + w, by + len); ctx.stroke(); }
}
export function haystack(ctx, x, gy, s) {
  const p = new Path2D(); p.moveTo(x - s * 0.55, gy); p.quadraticCurveTo(x - s * 0.6, gy - s * 0.7, x, gy - s); p.quadraticCurveTo(x + s * 0.6, gy - s * 0.7, x + s * 0.55, gy); p.closePath(); fillStroke(ctx, p, '#E2C06E', 3.5);
  ctx.strokeStyle = rgba('#A07C2E', 0.7); ctx.lineWidth = 2.5; for (let i = 1; i < 4; i++) { const yy = gy - s * i * 0.22; ctx.beginPath(); ctx.moveTo(x - s * (0.5 - i * 0.08), yy); ctx.quadraticCurveTo(x, yy + s * 0.08, x + s * (0.5 - i * 0.08), yy); ctx.stroke(); }
  const c = new Path2D(); c.rect(x - s * 0.04, gy - s * 1.15, s * 0.08, s * 0.2); fillStroke(ctx, c, '#A07C2E', 2.5);
}
export function fence(ctx, x0, x1, gy, h = 46) {
  const rail = new Path2D(); rail.rect(x0, gy - h * 0.72, x1 - x0, 7); rail.rect(x0, gy - h * 0.35, x1 - x0, 7); fillStroke(ctx, rail, '#C9A27A', 2.5);
  for (let x = x0; x <= x1; x += 34) { const p = new Path2D(); p.moveTo(x - 6, gy); p.lineTo(x - 6, gy - h); p.lineTo(x, gy - h - 8); p.lineTo(x + 6, gy - h); p.lineTo(x + 6, gy); p.closePath(); fillStroke(ctx, p, '#D9B48A', 2.5); }
}
export function pagoda(ctx, x, gy, s, col = '#B7A98F') {
  for (let i = 0; i < 5; i++) { const w = s * (0.5 - i * 0.07), y = gy - i * s * 0.28; const b = new Path2D(); b.rect(x - w * 0.6, y - s * 0.22, w * 1.2, s * 0.22); fillStroke(ctx, b, col, 2.5, 0.5); const r = new Path2D(); r.moveTo(x - w, y - s * 0.22); r.quadraticCurveTo(x, y - s * 0.32, x + w, y - s * 0.22); r.lineTo(x + w * 0.7, y - s * 0.3); r.lineTo(x - w * 0.7, y - s * 0.3); r.closePath(); fillStroke(ctx, r, mix(col, '#4A4A55', 0.4), 2.5, 0.5); }
  ctx.strokeStyle = rgba(INKC, 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, gy - s * 1.5); ctx.lineTo(x, gy - s * 1.75); ctx.stroke();
}
export function redLantern(ctx, x, y, s, t) {
  const sw = Math.sin(t * 2 + x) * 0.12;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  ctx.strokeStyle = rgba(INKC, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, s * 0.3); ctx.stroke();
  glow(ctx, 0, s * 0.75, s * 1.1, '#FF9A6A', 0.35);
  const b = new Path2D(); b.ellipse(0, s * 0.75, s * 0.42, s * 0.45, 0, 0, TAU); fillStroke(ctx, b, '#D9473D', 3);
  ctx.fillStyle = '#E8B04A'; ctx.fillRect(-s * 0.22, s * 0.27, s * 0.44, s * 0.08); ctx.fillRect(-s * 0.22, s * 1.17, s * 0.44, s * 0.08);
  ctx.strokeStyle = '#E8B04A'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, s * 1.25); ctx.lineTo(0, s * 1.5); ctx.stroke();
  ctx.restore();
}
export function laundry(ctx, x0, x1, y, t, cols = ['#E9E2D4', '#9EC1D9', '#F2B8A8', '#E8D58A']) {
  ctx.strokeStyle = rgba(INKC, 0.7); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + 30, x1, y); ctx.stroke();
  const n = cols.length;
  for (let i = 0; i < n; i++) { const u = (i + 0.7) / (n + 0.4), x = lerp(x0, x1, u), yy = y + 30 * 4 * u * (1 - u) * 0.5 + 2, w = 54, h = 62 + (i % 2) * 14, wv = Math.sin(t * 2.4 + i) * 6;
    const p = new Path2D(); p.moveTo(x - w / 2, yy); p.lineTo(x + w / 2, yy); p.lineTo(x + w / 2 + wv, yy + h); p.lineTo(x - w / 2 + wv, yy + h); p.closePath(); fillStroke(ctx, p, cols[i], 2.5); }
}
export function chicken(ctx, x, gy, s, t, ph = 0, dir = 1) {
  const peck = Math.pow(Math.max(0, Math.sin(t * 3 + ph)), 6);
  ctx.save(); ctx.translate(x, gy); ctx.scale(dir, 1);
  const b = new Path2D(); b.ellipse(0, -s * 0.45, s * 0.5, s * 0.38, 0, 0, TAU); fillStroke(ctx, b, '#FBF6EC', 2.5);
  const tl = new Path2D(); tl.moveTo(-s * 0.4, -s * 0.6); tl.lineTo(-s * 0.7, -s * 0.95); tl.lineTo(-s * 0.55, -s * 0.5); fillStroke(ctx, tl, '#FBF6EC', 2.5);
  ctx.save(); ctx.translate(s * 0.35, -s * 0.7); ctx.rotate(peck * 1.0);
  const h = new Path2D(); h.arc(s * 0.1, -s * 0.12, s * 0.22, 0, TAU); fillStroke(ctx, h, '#FBF6EC', 2.5);
  ctx.fillStyle = '#D9473D'; ctx.beginPath(); ctx.arc(s * 0.08, -s * 0.36, s * 0.09, 0, TAU); ctx.fill();
  ctx.fillStyle = '#E8A83A'; ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.14); ctx.lineTo(s * 0.45, -s * 0.08); ctx.lineTo(s * 0.3, -s * 0.03); ctx.fill();
  ctx.fillStyle = '#2C1F19'; ctx.beginPath(); ctx.arc(s * 0.16, -s * 0.15, s * 0.035, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#E8A83A'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.1); ctx.lineTo(-s * 0.1, 0); ctx.moveTo(s * 0.1, -s * 0.1); ctx.lineTo(s * 0.12, 0); ctx.stroke();
  ctx.restore();
}
export function duck(ctx, x, y, s, t, ph = 0) {
  const bob = Math.sin(t * 2 + ph) * s * 0.05;
  ctx.save(); ctx.translate(x + Math.sin(t * 0.4 + ph) * s * 0.6, y + bob);
  const b = new Path2D(); b.moveTo(-s * 0.55, -s * 0.2); b.quadraticCurveTo(-s * 0.5, s * 0.15, 0, s * 0.12); b.quadraticCurveTo(s * 0.5, s * 0.15, s * 0.45, -s * 0.15); b.quadraticCurveTo(0, -s * 0.05, -s * 0.55, -s * 0.2); fillStroke(ctx, b, '#FBF6EC', 2.5);
  const h = new Path2D(); h.arc(s * 0.38, -s * 0.38, s * 0.18, 0, TAU); fillStroke(ctx, h, '#FBF6EC', 2.5);
  ctx.fillStyle = '#E8A83A'; ctx.beginPath(); ctx.ellipse(s * 0.6, -s * 0.36, s * 0.12, s * 0.05, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2C1F19'; ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.42, s * 0.03, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, s * 0.16, s * 0.6, s * 0.08, 0, 0, Math.PI); ctx.stroke();
  ctx.restore();
}
export function pond(ctx, x, y, w, h, t) {
  const p = new Path2D(); p.ellipse(x, y, w, h, 0, 0, TAU); fillStroke(ctx, p, '#9CC7D2', 3.5);
  ctx.save(); ctx.clip(p); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) { const u = (t * 0.4 + i / 4) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(x - w * 0.3 + i * w * 0.2, y, 10 + u * 50, 3 + u * 12, 0, 0, TAU); ctx.stroke(); }
  ctx.restore();
  for (const [dx, dy, r] of [[-0.5, 0.1, 0.16], [0.45, -0.25, 0.12]]) { const l = new Path2D(); l.ellipse(x + dx * w, y + dy * h, r * w, r * h * 0.9, 0, 0.3, TAU); l.lineTo(x + dx * w, y + dy * h); l.closePath(); fillStroke(ctx, l, '#6FA65A', 2); }
}
export function well(ctx, x, gy, s) {
  const b = new Path2D(); b.rect(x - s * 0.4, gy - s * 0.4, s * 0.8, s * 0.4); fillStroke(ctx, b, '#B7AE9E', 3);
  ctx.strokeStyle = rgba(INKC, 0.3); ctx.lineWidth = 2; for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.4, gy - s * 0.13 * i); ctx.lineTo(x + s * 0.4, gy - s * 0.13 * i); ctx.stroke(); }
  const posts = new Path2D(); posts.rect(x - s * 0.38, gy - s * 1.0, s * 0.07, s * 0.6); posts.rect(x + s * 0.31, gy - s * 1.0, s * 0.07, s * 0.6); fillStroke(ctx, posts, '#8A6A4A', 2.5);
  const roof = new Path2D(); roof.moveTo(x - s * 0.55, gy - s * 0.95); roof.lineTo(x, gy - s * 1.3); roof.lineTo(x + s * 0.55, gy - s * 0.95); roof.closePath(); fillStroke(ctx, roof, '#4A4A55', 3);
  const bk = new Path2D(); bk.rect(x - s * 0.1, gy - s * 0.72, s * 0.2, s * 0.16); fillStroke(ctx, bk, '#A07C5A', 2.5);
}
export function grassTufts(ctx, t, y0, y1, n, seed, col = '#6FA65A') {
  const r = rng(seed); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const x = r() * W, y = y0 + r() * (y1 - y0), h = 14 + r() * 16, sw = Math.sin(t * 2 + i) * 4; for (const d of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(x + d, y); ctx.quadraticCurveTo(x + d * 1.3, y - h * 0.6, x + d * 1.6 + sw, y - h); ctx.stroke(); } }
}
export function wildflowers(ctx, t, y0, y1, n, seed) {
  const r = rng(seed); const cols = ['#F4A3B4', '#FFE08A', '#FBF6EC', '#C9A6F0'];
  for (let i = 0; i < n; i++) { const x = r() * W, y = y0 + r() * (y1 - y0), c = cols[i % 4], sw = Math.sin(t * 1.8 + i) * 3; ctx.strokeStyle = '#5E9A4E'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sw, y - 18); ctx.stroke(); ctx.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k * TAU / 5; ctx.beginPath(); ctx.arc(x + sw + Math.cos(a) * 5, y - 18 + Math.sin(a) * 5, 4, 0, TAU); ctx.fill(); } ctx.fillStyle = '#E8A83A'; ctx.beginPath(); ctx.arc(x + sw, y - 18, 3, 0, TAU); ctx.fill(); }
}
// 车外流动的村庄：远处的塔和山、中景的村舍和树（带炊烟）、近处的篱笆草垛野花，按视差往后退
export function villageStrip(ctx, t, scroll) {
  const wrap = (x, P) => ((x % P) + P) % P;
  // 远：塔
  pagoda(ctx, wrap(820 - scroll * 0.12, 1700) - 300, 905, 120);
  // 中：村舍 + 树 + 炊烟 + 红灯笼
  const P = 1500, mid = scroll * 0.45;
  const items = [['h', 80, 190, 130, 1], ['t', 300, 150], ['h', 470, 230, 150, 2], ['w', 720, 150], ['h', 900, 200, 130, 3], ['t', 1120, 170], ['hs', 1260, 90], ['h', 1380, 210, 140, 4]];
  for (const it of items) {
    const x = wrap(it[1] - mid, P) - 200, gy = 1105;
    if (x < -260 || x > W + 260) continue;
    if (it[0] === 'h') { smoke(ctx, t, x + it[2] * 0.25, gy - it[3] - it[3] * 0.42 + 10, 0.6, it[4]); house(ctx, x, gy, it[2], it[3], it[4]); if (it[4] % 2) redLantern(ctx, x - it[2] * 0.3, gy - it[3] + 6, 30, t); }
    else if (it[0] === 't') tree(ctx, x, gy, it[2], t);
    else if (it[0] === 'w') willow(ctx, x, gy, it[2], t);
    else haystack(ctx, x, gy, it[2]);
  }
  // 近：田埂、篱笆、草垛、野花
  const gr = new Path2D(); gr.rect(-20, 1105, W + 40, 420); fillStroke(ctx, gr, '#A9CC88', 4);
  ctx.strokeStyle = rgba('#6FA65A', 0.6); ctx.lineWidth = 3; for (let i = 0; i < 9; i++) { const x0 = wrap(i * 160 - scroll * 0.8, 1440) - 180; ctx.beginPath(); ctx.moveTo(x0, 1130); ctx.lineTo(x0 - 120, 1500); ctx.stroke(); }
  const near = scroll * 1.0;
  fence(ctx, wrap(100 - near, 1600) - 300, wrap(100 - near, 1600) - 300 + 420, 1300, 52);
  haystack(ctx, wrap(900 - near, 1600) - 300, 1330, 130);
  ctx.save(); ctx.translate(-wrap(near, 1080), 0); wildflowers(ctx, t, 1340, 1480, 10, 17); ctx.translate(1080, 0); wildflowers(ctx, t, 1340, 1480, 10, 17); ctx.restore();
}


// ---------- v4 街口 / 江面 细节 ----------
function cat(ctx, x, y, s, t) {
  const b = new Path2D(); b.ellipse(x, y - s * 0.3, s * 0.45, s * 0.3, 0, 0, TAU); fillStroke(ctx, b, '#E9A15A', 2.5);
  const h = new Path2D(); h.arc(x + s * 0.42, y - s * 0.55, s * 0.22, 0, TAU); h.moveTo(x + s * 0.28, y - s * 0.7); h.lineTo(x + s * 0.3, y - s * 0.92); h.lineTo(x + s * 0.42, y - s * 0.76); h.moveTo(x + s * 0.5, y - s * 0.76); h.lineTo(x + s * 0.6, y - s * 0.92); h.lineTo(x + s * 0.62, y - s * 0.68); fillStroke(ctx, h, '#E9A15A', 2.5);
  ctx.fillStyle = '#2C1F19'; for (const dx of [0.36, 0.5]) { ctx.beginPath(); ctx.arc(x + s * dx, y - s * 0.56, s * 0.03, 0, TAU); ctx.fill(); }
  const sw = Math.sin(t * 2.2) * s * 0.25;
  ctx.strokeStyle = '#3A2A22'; ctx.lineWidth = s * 0.1 + 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - s * 0.4, y - s * 0.25); ctx.quadraticCurveTo(x - s * 0.8, y - s * 0.2, x - s * 0.75 + sw, y - s * 0.7); ctx.stroke();
  ctx.strokeStyle = '#E9A15A'; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(x - s * 0.4, y - s * 0.25); ctx.quadraticCurveTo(x - s * 0.8, y - s * 0.2, x - s * 0.75 + sw, y - s * 0.7); ctx.stroke();
}
function pottedPlant(ctx, x, gy, s, t) {
  ctx.strokeStyle = '#5E9A4E'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6, sw = Math.sin(t * 1.5 + i) * 0.05; ctx.beginPath(); ctx.moveTo(x, gy - s * 0.4); ctx.quadraticCurveTo(x + Math.sin(a + sw) * s * 0.3, gy - s * 0.8, x + Math.sin(a + sw) * s * 0.5, gy - s * (0.95 - Math.abs(a) * 0.2)); ctx.stroke(); }
  const p = new Path2D(); p.moveTo(x - s * 0.3, gy - s * 0.42); p.lineTo(x + s * 0.3, gy - s * 0.42); p.lineTo(x + s * 0.22, gy); p.lineTo(x - s * 0.22, gy); p.closePath(); fillStroke(ctx, p, '#C9784A', 3);
}
export function streetDetails(ctx, t) {
  // 竹竿晾衣（石库门的样子）
  ctx.strokeStyle = '#B9935A'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(560, 1020); ctx.lineTo(1080, 1035); ctx.stroke(); stroke(ctx, (() => { const q = new Path2D(); q.moveTo(560, 1020); q.lineTo(1080, 1035); return q; })(), 2, 0.5);
  laundry(ctx, 600, 1040, 1026, t, ['#9EC1D9', '#F2B8A8', '#E9E2D4', '#B7D3A8', '#E8D58A']);
  // 门口的红灯笼和盆栽
  redLantern(ctx, 18, 1196, 40, t); redLantern(ctx, 202, 1196, 40, t + 0.5); redLantern(ctx, 598, 1196, 40, t + 1.1); redLantern(ctx, 782, 1196, 40, t + 1.6);
  pottedPlant(ctx, 40, 1472, 80, t); pottedPlant(ctx, 975, 1472, 90, t);
  // 屋顶上的猫
  cat(ctx, 330, 972, 70, t);
}
function junk(ctx, x, y, s, night) {
  const hull = new Path2D(); hull.moveTo(x - s, y); hull.quadraticCurveTo(x, y + s * 0.35, x + s, y - s * 0.1); hull.lineTo(x + s * 0.8, y - s * 0.12); hull.lineTo(x - s * 0.9, y - s * 0.08); hull.closePath(); fillStroke(ctx, hull, mix('#8A5E40', '#2B3150', night), 2.5);
  const sail = new Path2D(); sail.moveTo(x - s * 0.05, y - s * 0.1); sail.lineTo(x - s * 0.55, y - s * 1.1); sail.lineTo(x + s * 0.3, y - s * 1.2); sail.lineTo(x + s * 0.35, y - s * 0.12); sail.closePath(); fillStroke(ctx, sail, mix('#C98A5A', '#3A3F62', night), 2.5);
  ctx.strokeStyle = rgba(INKC, 0.35); ctx.lineWidth = 2; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.05 - s * 0.5 * i / 4, y - s * 0.1 - s * i / 4); ctx.lineTo(x + s * 0.35 - s * 0.05 * i / 4, y - s * 0.12 - s * 1.08 * i / 4); ctx.stroke(); }
}

// ---------- 旧地图（S00 片名 / S07 片尾） ----------
export const SH = [790, 1330], WH = [250, 760]; // 上海、武汉
const RIVER = [[1120, 1400], [900, 1360], SH, [680, 1250], [560, 1120], [470, 1040], [380, 960], [300, 860], WH, [150, 640], [-40, 560]];
const ROUTE = [SH, [700, 1300], [600, 1220], [520, 1150], [450, 1090], [400, 1000], [330, 920], [290, 840], WH];
let ROUTE_LEN = null;
function routeLens() { if (ROUTE_LEN) return ROUTE_LEN; const ls = [0]; for (let i = 1; i < ROUTE.length; i++) ls.push(ls[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1])); return (ROUTE_LEN = ls); }
function routeAt(p) { const ls = routeLens(), d = p * ls[ls.length - 1]; let i = 1; while (i < ls.length - 1 && ls[i] < d) i++; const u = (d - ls[i - 1]) / (ls[i] - ls[i - 1]); return [lerp(ROUTE[i - 1][0], ROUTE[i][0], u), lerp(ROUTE[i - 1][1], ROUTE[i][1], u), i]; }
function smoothPath(pts) { const p = new Path2D(); p.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } p.lineTo(...pts[pts.length - 1]); return p; }
function cityDot(ctx, [x, y], name, lit, t, side = 1) {
  if (lit > 0) glow(ctx, x, y, 90, '#FF9A6A', lit * (0.75 + 0.25 * Math.sin(t * 4)));
  const p = new Path2D(); p.arc(x, y, 16, 0, TAU); fillStroke(ctx, p, mix('#E9D9B8', '#C8473D', lit), 4);
  ctx.font = `bold 64px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#4A3424'; ctx.fillText(name, x + side * 10, y + 66);
}
export function mapScene(ctx, t, { route = 0, shLit = 0, whLit = 0, traveler = 0 } = {}) {
  sky(ctx, ['#F3E8CE', '#EFE2C4', '#E8D8B6']);
  // 纸边框
  ctx.lineWidth = 6; ctx.strokeStyle = rgba(INKC, 0.55); ctx.strokeRect(54, 150, W - 108, H - 300);
  ctx.lineWidth = 2.5; ctx.strokeRect(70, 166, W - 140, H - 332);
  // 山（小三角）和田（小点）
  const r = rng(77);
  for (let i = 0; i < 16; i++) { const x = 140 + r() * 800, y = 620 + r() * 900; if (Math.hypot(x - SH[0], y - SH[1]) < 160 || Math.hypot(x - WH[0], y - WH[1]) < 160) continue; const s = 22 + r() * 18; const p = new Path2D(); p.moveTo(x - s, y); p.lineTo(x, y - s * 0.9); p.lineTo(x + s, y); stroke(ctx, p, 3, 0.45); }
  // 长江
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const rv = smoothPath(RIVER); ctx.lineWidth = 34; ctx.strokeStyle = rgba(INKC, 0.55); ctx.stroke(rv); ctx.lineWidth = 27; ctx.strokeStyle = '#A9C3C6'; ctx.stroke(rv);
  ctx.restore();
  ctx.font = `36px ${KAI}`; ctx.fillStyle = rgba('#4A6A70', 0.8); ctx.save(); ctx.translate(540, 1150); ctx.rotate(0.72); ctx.textAlign = 'center'; ctx.fillText('长  江', 0, -30); ctx.restore();
  // 指北针
  ctx.save(); ctx.translate(900, 600); const cp = new Path2D(); cp.moveTo(0, -60); cp.lineTo(14, 0); cp.lineTo(0, 60); cp.lineTo(-14, 0); cp.closePath(); fillStroke(ctx, cp, '#E9D9B8', 3); ctx.font = `bold 34px ${KAI}`; ctx.textAlign = 'center'; ctx.fillStyle = '#4A3424'; ctx.fillText('北', 0, -78); ctx.restore();
  // 路线（红虚线，画到 route 进度）
  if (route > 0) {
    const ls = routeLens(), [hx, hy, idx] = routeAt(route), pts = ROUTE.slice(0, idx).concat([[hx, hy]]);
    ctx.save(); ctx.setLineDash([22, 16]); ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#C8473D'; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.stroke(); ctx.restore();
    if (traveler > 0) withAlpha(ctx, traveler, () => {
      cutout(ctx, (c) => { xb(c, hx + 6, hy - 10, 120, { eyes: 'happy', mouth: 'smile', blush: 1.4, armR: 0.9 }); potDuo(c, hx + 48, hy - 12, 40, { open: 1, lean: M.duoBreeze(t) }, { t }); candyWrapper(c, hx + 42, hy - 20, 8); });
    });
  }
  cityDot(ctx, SH, '上海', shLit, t, 1);
  cityDot(ctx, WH, '武汉', whLit, t, -1);
}
// 片名卡：地图 + 毛笔“程艾影” + 赵雷 + 印章
const TITLE = { text: '程艾影', ts: [0.79, 1.05, 1.31] };
export function s00(ctx, t) {
  const z = lerp(1, 1.08, ease(t / 5.5));
  cam(ctx, z, SH[0], SH[1], SH[0], SH[1], () => mapScene(ctx, t, { shLit: smooth(3.0, 3.4, t) }));
  brushText(ctx, t, TITLE, { x: 540, y: 400, size: 170, col: '#4A3424', halo: '#F6ECD6', gap: 10 });
  handText(ctx, '赵雷', 540, 540, 54, smooth(1.6, 2.2, t), '#6B5640');
  seal(ctx, 790, 330, clamp((t - 2.37) / 0.2), { chars: ['白', '朵'], size: 74 });
}
// 片尾：路线从上海画到武汉，小白抱着朵沿路线走，武汉亮起，“下次见”
export function s07(ctx, t) {
  const p = ease(clamp((t - 57.7) / (B(76) - 57.7)));
  mapScene(ctx, t, { route: Math.max(0.001, p), shLit: 1, whLit: smooth(B(76) - 0.1, B(76) + 0.3, t), traveler: smooth(57.7, 58.1, t) });
  brushText(ctx, 99, TITLE, { x: 540, y: 400, size: 170, col: '#4A3424', halo: '#F6ECD6', gap: 10 });
  handText(ctx, '赵雷', 540, 540, 54, 1, '#6B5640');
  seal(ctx, 790, 330, 1, { chars: ['白', '朵'], size: 74 });
  handText(ctx, '下次见', 540, 1600, 76, smooth(B(77), B(77) + 0.6, t), '#C8473D', -0.03, true);
}

// ---------- S01｜5.53–13.42｜伍岚正和程艾影 / 从上海到武汉 ----------
function shanghaiStreet(ctx, t) {
  sky(ctx, ['#F6E6C6', '#F9EFDA', '#F4E8D2'], 0, 1300);
  glow(ctx, 760, 520, 420, '#FFE7B0', 0.8);
  // 远处外滩：钟楼和楼群剪影
  ctx.save(); ctx.globalAlpha = 0.9;
  const fb = [[60, 170, 300], [200, 140, 360], [330, 120, 250], [640, 150, 330], [780, 200, 280], [960, 160, 340]];
  for (const [x, w, h] of fb) { const p = new Path2D(); p.rect(x, 1060 - h, w, h + 40); fillStroke(ctx, p, '#D9CBB2', 3, 0.5); }
  const tw = new Path2D(); tw.rect(470, 640, 120, 460); fillStroke(ctx, tw, '#CFBFA4', 3.5, 0.6);
  const tp = new Path2D(); tp.moveTo(470, 640); tp.lineTo(530, 560); tp.lineTo(590, 640); tp.closePath(); fillStroke(ctx, tp, '#BCA98A', 3.5, 0.6);
  clock(ctx, 530, 720, 42, 7 + t * 0.02, 0.3 + t * 0.2);
  ctx.restore();
  cloudV(ctx, 220 + Math.sin(t * 0.3) * 10, 420, 240, '#FBF4E6'); cloudV(ctx, 880 + Math.sin(t * 0.3 + 2) * 10, 330, 200, '#FBF4E6');
  // 石库门一排
  for (let i = 0; i < 4; i++) {
    const x = -30 + i * 290, wall = new Path2D(); wall.rect(x, 1000, 280, 480); fillStroke(ctx, wall, i % 2 ? '#B9AFA3' : '#ADA397', 4);
    ctx.strokeStyle = rgba(INKC, 0.18); ctx.lineWidth = 2; for (let y = 1030; y < 1470; y += 30) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 280, y); ctx.stroke(); }
    const fr = new Path2D(); fr.rect(x + 70, 1190, 140, 280); fr.moveTo(x + 50, 1190); fr.lineTo(x + 230, 1190); fillStroke(ctx, fr, '#E3D9C8', 4);
    const ar = new Path2D(); ar.moveTo(x + 50, 1190); ar.quadraticCurveTo(x + 140, 1100, x + 230, 1190); ar.closePath(); fillStroke(ctx, ar, '#E3D9C8', 4);
    const dr = new Path2D(); dr.rect(x + 88, 1220, 104, 250); fillStroke(ctx, dr, '#6B4A35', 3.5);
    ctx.strokeStyle = rgba(INKC, 0.6); ctx.beginPath(); ctx.moveTo(x + 140, 1220); ctx.lineTo(x + 140, 1470); ctx.stroke();
    const rf = new Path2D(); rf.moveTo(x - 6, 1000); rf.lineTo(x + 286, 1000); rf.lineTo(x + 270, 970); rf.lineTo(x + 10, 970); rf.closePath(); fillStroke(ctx, rf, '#4A4A55', 3.5);
    // 门牌灯
    glow(ctx, x + 250, 1150, 60, '#FFD98A', 0.6); const lp = new Path2D(); lp.arc(x + 250, 1150, 12, 0, TAU); fillStroke(ctx, lp, '#FFE3A0', 3);
  }
  // 街面
  const st = new Path2D(); st.rect(-20, 1470, W + 40, 500); fillStroke(ctx, st, '#CDBFA6', 4);
  ctx.strokeStyle = rgba(INKC, 0.22); ctx.lineWidth = 2.5; for (let y = 1530; y < H; y += 70) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); for (let x = (y / 70 % 2) * 60; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 70); ctx.stroke(); } }
}
export function s01(ctx, t) {
  shanghaiStreet(ctx, t);
  streetDetails(ctx, t);
  const o = exprTrack(t, [
    [0, { look: 0.3, lookY: 0.3, mouth: 'small', blush: 1.1 }],
    [B(8), { look: 0.6, lookY: -0.5, eyes: 'open', mouth: 'o', blush: 1.2 }],
    [B(12) + 0.3, { look: 0.7, lookY: -0.2, eyes: 'happy', mouth: 'smile', blush: 1.5 }],
  ], 0.14);
  const open = lerp(0.45, 1, smooth(B(12) - 0.4, B(12) + 0.4, t));
  cutout(ctx, (c) => carryDuo(c, 430, GY, S0, M.combine(o, idleO(t, 2)), { open, lean: M.duoBreeze(t) }, { t }));
  if (t > B(12)) sparkles(ctx, t, 430 + 36 * S0 / 104, GY - 260, 110, 6, 12);
  signPost(ctx, 860, GY, clamp((t - 11.05) / 0.35));
  flock(ctx, t, 5.4, 9.6, [-120, 760], [1200, 420], 6, 20, 7);
  flock(ctx, t, 9.8, 13.2, [1180, 520], [-150, 300], 3, 16, 9);
  const a1 = fadeOut(t, 13.0);
  lyricCards(ctx, t, L.l1a, { y: 250, hi: [1, 2, 5, 6], seed: 11, alpha: a1 });
  lyricCards(ctx, t, L.l1b, { y: 370, seed: 12, alpha: a1 });
}

// ---------- S02｜13.42–24.47｜他们要坐十天马车 / 三天两夜的轮船 ----------
function fieldRoad(ctx, t, scroll, dusk = 0) {
  sky(ctx, [mix('#BFDDEB', '#E9B98A', dusk), mix('#DCEDF2', '#F3D6A8', dusk), mix('#F4EED8', '#F6E2BE', dusk)], 0, 1250);
  const th0 = cycleAt(t).th, sx = 540 + Math.sin(th0) * 720, sy = 1360 - Math.cos(th0) * 720;
  sun(ctx, sx, sy, 72, t, true);
  for (const [x, y, w] of [[200, 420, 230], [760, 330, 200], [1150, 470, 240]]) cloudV(ctx, ((x - scroll * 0.15) % 1400 + 1400) % 1400 - 160, y, w);
  const layers = [[1050, '#B5D29A', 45, 0.004, 1, 0.25], [1160, '#9DBF7A', 30, 0.007, 3, 0.5], [1290, '#8AB36A', 18, 0.01, 5, 0.8]];
  for (const [y, col, amp, f, ph, par] of layers) hillsV(ctx, [[y, col, amp, f, ph]], scroll * par * f);
  // 土路
  const rd = new Path2D(); rd.rect(-20, 1380, W + 40, 600); fillStroke(ctx, rd, '#D9B77A', 4);
  ctx.fillStyle = rgba('#8A6A3E', 0.35); const r = rng(9);
  for (let i = 0; i < 30; i++) { const x = ((r() * 1400 - scroll) % 1400 + 1400) % 1400 - 160, y = 1420 + r() * 480; ctx.beginPath(); ctx.ellipse(x, y, 16 + r() * 20, 5 + r() * 4, 0, 0, TAU); ctx.fill(); }
}
// 三天两夜：太阳和月亮挂在同一个大圆轮的两端，转两整圈（白天 → 夜 → 白天 → 夜 → 白天），中段快、两头慢
// 马车段（16.2 之前）太阳沿同一个圆轮从左下升到正上方，所以马车 → 轮船溶接时两边是同一个太阳
export function cycleAt(t) {
  if (t < 16.2) { const th = lerp(-0.75, 0, smooth(12.6, 16.2, t)); return { th, night: 0 }; }
  const u = clamp((t - 16.2) / 5.2); const th = TAU * 2 * smooth(0, 1, u); return { th, night: (1 - Math.cos(th)) / 2 };
}
function nightRiver(ctx, t) {
  const { th, night } = cycleAt(t);
  const dusk = Math.pow(Math.abs(Math.sin(th)), 3) * 0.8; // 日出日落时的一抹橙
  sky(ctx, [mix(mix('#9FCFEA', '#E9A06A', dusk), '#1E2A4A', night), mix(mix('#CFE6F0', '#F3C28E', dusk), '#2E3F6B', night), mix(mix('#F3EED8', '#F7D9A8', dusk), '#4A5A86', night)], 0, 1250);
  withAlpha(ctx, smooth(0.45, 0.9, night), () => stars(ctx, t, 90, 21, 0.6));
  const cx = 540, cy = 1360, R = 720;
  const sx = cx + Math.sin(th) * R, sy = cy - Math.cos(th) * R, mx = cx - Math.sin(th) * R, my = cy + Math.cos(th) * R;
  if (sy < 1300) sun(ctx, sx, sy, 72, t, true);
  if (my < 1300) moon(ctx, mx, my, 56);
  for (const [x, y, w] of [[230, 430, 230], [820, 360, 200]]) withAlpha(ctx, 1 - night * 0.7, () => cloudV(ctx, x + Math.sin(t * 0.3 + x) * 14, y, w, mix('#FBF7EF', '#5A6488', night)));
  hillsV(ctx, [[1120, mix('#9CB98A', '#3B4670', night), 50, 0.004, 2], [1190, mix('#86A878', '#323D63', night), 28, 0.007, 4]], 0);
  junk(ctx, 1040 - (t - 15) * 6, 1258, 44, night); junk(ctx, 40 + (t - 15) * 5, 1246, 30, night);
  if (night < 0.5) flock(ctx, t, 16.0, 21.5, [1150, 600], [-120, 450], 3, 14, 51, '#FBF8F0');
  seaV(ctx, t, 1250, [mix('#7FB6CF', '#3E5482', night), mix('#94C4D6', '#46608E', night), mix('#78AECA', '#3A507C', night), mix('#A2CEDC', '#4E6A98', night)], 12);
  // 倒影：白天是太阳的碎金，夜里是月光
  const rx = night > 0.5 ? mx : sx, ra = Math.abs(night - 0.5) * 2;
  withAlpha(ctx, ra * 0.7, () => { for (let i = 0; i < 8; i++) { ctx.fillStyle = night > 0.5 ? 'rgba(255,240,200,0.5)' : 'rgba(255,236,170,0.65)'; ctx.fillRect(rx - 60 + Math.sin(t * 2 + i) * 20, 1290 + i * 34, 120 - i * 10, 5); } });
}
export function s02(ctx, t) {
  const toShip = smooth(B(20), B(21), t);
  if (toShip < 1) {
    const scroll = (t - 13.42) * 260;
    fieldRoad(ctx, t, scroll, smooth(14.5, 16.5, t) * 0.6);
    const bb = bump(t, 7), cx = 470, gy = 1560;
    const step = (t - 13.42) * 1.3;
    const h = horse(ctx, cx + 260, gy + bb * 0.3, 230, step, bb * 0.5);
    const marks = Math.min(10, Math.max(0, Math.floor((t - 13.82) / 0.3) + 1));
    const mk = clamp(((t - 13.82) % 0.3) / 0.12);
    const top = cart(ctx, cx, gy + bb, 260, -(t - 13.42) * 2.6, marks, marks >= 10 && t > 13.82 + 2.9 ? 1 : mk);
    cutout(ctx, (c) => {
      xb(c, cx - 40, top + 4, 300, M.combine({ sit: 1, bodyDrop: 4, yaw: 0.35, look: 0.6, lookY: -0.1, eyes: t > 15 ? 'happy' : 'open', mouth: 'smile', blush: 1.3 }, idleO(t, 3)));
      potDuo(c, cx + 70, top + 2, 120, { open: 1, lean: M.duoSway(t, BPM, BEAT0, 0.1) }, { t });
    });
    if (toShip > 0) withAlpha(ctx, toShip, () => s02ship(ctx, t));
  } else s02ship(ctx, t);
  lyricCards(ctx, t, L.l2a, { y: 250, rows: [4, 4], sizes: { 4: 1.25, 5: 1.25 }, hi: [4, 5], seed: 21, alpha: fadeOut(t, 23.9) });
  lyricCards(ctx, t, L.l2b, { y: 480, sizes: { 0: 1.2, 1: 1.2, 2: 1.2, 3: 1.2 }, hi: [0, 1, 2, 3], seed: 22, alpha: fadeOut(t, 23.9) });
}
function s02ship(ctx, t) {
  nightRiver(ctx, t);
  const bob = Math.sin(t * 1.6) * 6, x = 540 + (t - 16.6) * 8, wy = 1330 + bob;
  const deck = ship(ctx, x, wy, 360, t);
  cutout(ctx, (c) => {
    const cyc = cycleAt(t); xb(c, x - 260, deck + 2, 210, M.combine({ sit: 1, bodyDrop: 4, yaw: 0.3, look: clamp(Math.sin(cyc.th) * (cyc.night > 0.5 ? -1 : 1), -0.9, 0.9), lookY: -0.7, eyes: cyc.night > 0.5 ? 'sparkle' : 'happy', mouth: 'small', blush: 1.3 }, idleO(t, 5)));
    potDuo(c, x - 180, deck + 2, 90, { open: 1, lean: M.duoBreeze(t) }, { t });
  });
  // 船头翻起的水花
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3) % 1; ctx.beginPath(); ctx.arc(x + 300 + u * 60, wy + 30, 10 + u * 30, Math.PI, TAU); ctx.stroke(); }
}

// ---------- S03｜24.47–32.37｜泥路上艾影含着糖 / 靠着岚正的肩膀 ----------
const S3 = { xb: 420, xd: 705, gy: 1520, S: 580, fs: 340, crate: 95 };
export function s03(ctx, t) {
  const scroll = (t - 24.47) * 180;
  // 车外：田野往后退
  sky(ctx, ['#BFDDEB', '#DCEDF2', '#F4EED8'], 0, 1100);
  cloudV(ctx, ((300 - scroll * 0.1) % 1500 + 1500) % 1500 - 200, 360, 260);
  hillsV(ctx, [[900, '#B5D29A', 40, 0.004, 1]], scroll * 0.3 * 0.004);
  villageStrip(ctx, t, scroll);
  const bb = bump(t, 6);
  // 车篷（布，拱形）框住画面
  ctx.save(); ctx.translate(0, bb * 0.4);
  const cv = new Path2D(); cv.moveTo(-20, -20); cv.lineTo(W + 20, -20); cv.lineTo(W + 20, 1180); cv.quadraticCurveTo(W - 30, 420, 540, 330); cv.quadraticCurveTo(30, 420, -20, 1180); cv.closePath();
  fillStroke(ctx, cv, '#C9A27A', 5);
  ctx.strokeStyle = rgba(INKC, 0.3); ctx.lineWidth = 3; for (const k of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.moveTo(W * k, -20); ctx.lineTo(W * k + (k - 0.5) * 300, 360 + Math.abs(k - 0.5) * 300); ctx.stroke(); }
  // 车厢底板
  const fl = new Path2D(); fl.rect(-20, 1500, W + 40, 500); fillStroke(ctx, fl, '#B98A5A', 5);
  ctx.strokeStyle = rgba(INKC, 0.35); ctx.lineWidth = 3; for (let y = 1560; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  // 角色
  const lean = -0.5 * ease(clamp((t - 28.0) / 0.9)) + (t > 28.9 ? Math.sin(t * 1.2) * 0.02 : M.duoBreeze(t) * 0.5);
  const fed = smooth(26.7, 26.9, t);
  const o = exprTrack(t, [
    [0, { sit: 1, bodyDrop: 4, look: 0.5, lookY: 0.1, mouth: 'small', blush: 1.2 }],
    [B(32), { sit: 1, bodyDrop: 4, look: 0.3, lookY: 0.4, mouth: 'smile', blush: 1.3, armR: 1.4 }],
    [26.0, { sit: 1, bodyDrop: 4, look: 0.9, lookY: -0.2, mouth: 'open', blush: 1.5, armR: 2.0 }],
    [26.95, { sit: 1, bodyDrop: 4, look: 0.8, lookY: -0.2, eyes: 'wide', mouth: 'o', blush: 1.5, armR: 0.6 }],
    [B(36), { sit: 1, bodyDrop: 4, look: 0.6, lookY: 0.1, eyes: 'happy', mouth: 'smile', blush: 1.9, headTilt: 0.12, armR: 0.6 }],
  ], 0.14);
  const by = S3.gy + bump(t, 5), cy = by - S3.crate;
  let core;
  cutout(ctx, (c) => {
    // 小木箱：把陶盆垫高，花头到小白脸侧
    const cr = new Path2D(); cr.rect(S3.xd - 105, cy, 210, S3.crate); fillStroke(c, cr, '#C99A68', 4.5);
    c.strokeStyle = rgba(INKC, 0.45); c.lineWidth = 3; c.beginPath(); c.moveTo(S3.xd - 105, cy + S3.crate / 2); c.lineTo(S3.xd + 105, cy + S3.crate / 2); c.stroke();
    xb(c, S3.xb, by, S3.S, M.combine(o, idleO(t, 7)));
    const r = potDuo(c, S3.xd, cy, S3.fs, { open: 1, lean }, { t });
    core = r.core;
    if (t > 27.0) candyWrapper(c, S3.xd - S3.fs * 0.16, cy - S3.fs * 0.3, S3.fs * 0.1);
  });
  if (!core) core = duoCore(S3.xd, potSoil(cy, S3.fs), S3.fs, lean, 0);
  // 糖：25.26 出现在手里 → 剥开 → 26.0–26.84 递到花心
  const hand = handR(S3.xb, by, S3.S, lerp(1.4, 2.0, smooth(25.9, 26.1, t)), 4);
  if (t > B(32) && t < 26.95) {
    const pop = backOut(clamp((t - B(32)) / 0.25), 2), mv = ease(clamp((t - 26.0) / 0.84));
    const x = lerp(hand[0] + 20, core[0], mv), y = lerp(hand[1] - 30, core[1], mv) - Math.sin(mv * Math.PI) * 120;
    candy(ctx, x, y, 60 * pop * lerp(1, 0.55, mv), -0.3 + mv * 0.5, smooth(25.4, 25.9, t));
  }
  if (fed > 0) { glow(ctx, core[0], core[1], 160, '#FFE08A', fed * (1 - 0.5 * smooth(27.5, 29, t))); sparkles(ctx, t, core[0], core[1], 120, 7, 31); }
  if (t > 28.9) { glow(ctx, (S3.xb + S3.xd) / 2, by - 300, 200, '#FFD7B0', 0.35 * smooth(28.9, 29.5, t)); }
  const a = fadeOut(t, 31.9);
  lyricCards(ctx, t, L.l3a, { y: 250, hi: [3, 4], sizes: { 7: 1.15 }, seed: 31, alpha: a });
  lyricCards(ctx, t, L.l3b, { y: 370, hi: [2, 3], seed: 32, alpha: a });
}

// ---------- S04｜32.37–40.26｜马车经过村庄 / 石路颠簸 / 不渝的情肠 ----------
export function s04(ctx, t) {
  const pan = lerp(0, -120, ease(clamp((t - 32.37) / 7.9)));
  sky(ctx, ['#BFDDEB', '#E0EEF0', '#F4EBD0'], 0, 1300);
  sun(ctx, 820, 360, 62, t, false);
  ctx.save(); ctx.translate(-pan * 0.3, 0);
  cloudV(ctx, 200, 480, 240); cloudV(ctx, 900, 400, 200);
  hillsV(ctx, [[980, '#B5D29A', 50, 0.004, 1]], 0);
  pagoda(ctx, 660, 960, 110);
  for (const x of [120, 300, 900, 1050]) tree(ctx, x, 985, 70, t, '#9CC584');
  flock(ctx, t, 32.6, 38.5, [1150, 520], [-150, 380], 4, 16, 41);
  ctx.restore();
  ctx.save(); ctx.translate(-pan * 0.6, 0);
  hillsV(ctx, [[1080, '#A3C985', 30, 0.006, 2]], 0);
  for (const [x, w, h, s] of [[120, 200, 150, 1], [380, 240, 170, 2], [700, 210, 150, 3], [980, 230, 160, 4], [1240, 200, 150, 5]]) { smoke(ctx, t, x + w * 0.25, 1170 - h - h * 0.42 + 10, 0.7, s); house(ctx, x, 1170, w, h, s); }
  // 红灯笼挂在屋檐下
  for (const [x, w, h] of [[380, 240, 170], [980, 230, 160]]) { redLantern(ctx, x - w * 0.32, 1170 - h + 4, 34, t); redLantern(ctx, x + w * 0.32, 1170 - h + 4, 34, t + 0.7); }
  // 树、柳树
  tree(ctx, 250, 1172, 120, t); tree(ctx, 860, 1172, 110, t); willow(ctx, 560, 1175, 170, t); tree(ctx, 1130, 1172, 125, t);
  // 晾衣竿
  for (const x of [255, 345]) { const p = new Path2D(); p.rect(x - 4, 1060, 8, 112); fillStroke(ctx, p, '#8A6A4A', 2.5); }
  laundry(ctx, 255, 345, 1064, t, ['#9EC1D9', '#F2B8A8', '#E9E2D4']);
  ctx.restore();
  // 石子路
  ctx.save(); ctx.translate(-pan, 0);
  const rd = new Path2D(); rd.moveTo(-200, 1240); rd.lineTo(W + 200, 1220); rd.lineTo(W + 200, H + 20); rd.lineTo(-200, H + 20); rd.closePath(); fillStroke(ctx, rd, '#CFC4B0', 4);
  const r = rng(14);
  for (let i = 0; i < 90; i++) { const x = -180 + r() * 1460, y = 1260 + r() * 640, s = 14 + r() * 22; const p = new Path2D(); p.ellipse(x, y, s, s * 0.6, r(), 0, TAU); fillStroke(ctx, p, r() < 0.5 ? '#BDB29D' : '#D8CEBB', 2.5, 0.5); }
  const gr = new Path2D(); gr.rect(-200, 1170, W + 400, 70); fillStroke(ctx, gr, '#9DBF7A', 3.5);
  fence(ctx, -120, 380, 1236, 44); fence(ctx, 720, 1180, 1236, 44);
  haystack(ctx, 470, 1238, 92); haystack(ctx, 640, 1238, 70);
  well(ctx, 1120, 1300, 110);
  grassTufts(ctx, t, 1180, 1236, 20, 61);
  ctx.restore();
  // 啄米的鸡：马车经过时往路边跳开
  const cartX = lerp(820, 300, clamp((t - 32.37) / 7.9));
  for (const [x0, ph, dir] of [[430, 0, 1], [500, 1.7, -1], [900, 0.9, -1], [960, 2.4, 1]]) {
    const near = Math.max(0, 1 - Math.abs(cartX - x0) / 170), flee = smooth(0, 1, near);
    const hop = Math.abs(Math.sin(t * 9 + ph)) * 16 * flee;
    chicken(ctx, x0 + (x0 > cartX ? 1 : -1) * 90 * flee - pan, 1300 - 30 * flee - hop, 34, t, ph, dir);
  }
  // 马车从右往左
  const u = clamp((t - 32.37) / 7.9), cx = lerp(820, 300, u), gy = 1420, bb = bump(t, 10);
  ctx.save(); ctx.translate(2 * cx, 0); ctx.scale(-1, 1); // 镜像：车头朝左
  horse(ctx, cx + 150, gy + bb * 0.3, 140, (t - 32.37) * 1.2, bb * 0.4);
  const top = cart(ctx, cx, gy + bb, 150, (t - 32.37) * 2.2, 10, 1);
  cutout(ctx, (c) => {
    xb(c, cx - 10, top + 4, 170, M.combine({ sit: 1, bodyDrop: 4, yaw: -0.3, look: -0.5, eyes: 'happy', mouth: 'smile', blush: 1.4 }, idleO(t, 9)));
    potDuo(c, cx - 70, top + 2, 72, { open: 1, lean: 0.35 + M.duoBreeze(t) * 0.3 }, { t });
  });
  ctx.restore();
  // 前景：池塘和鸭子、野花
  pond(ctx, 200, 1745, 210, 70, t);
  duck(ctx, 150, 1740, 46, t, 0); duck(ctx, 260, 1755, 38, t, 2.1);
  wildflowers(ctx, t, 1660, 1900, 14, 23); grassTufts(ctx, t, 1640, 1900, 18, 29);
  tree(ctx, 1080, 1990, 400, t, '#86B870');
  // 心从花心升起
  const core = [cx + 70, gy + bb - 150 - 72 * 0.4 - 72 * 0.75];
  const hk = clamp((t - 36.84) / 2.6);
  if (hk > 0 && hk < 1) withAlpha(ctx, Math.sin(hk * Math.PI) * 1.3, () => { const hx = core[0] + Math.sin(hk * 6) * 18, hy = core[1] - hk * 380; glow(ctx, hx, hy, 90, '#FFD0C0', 0.8); heart(ctx, hx, hy, lerp(18, 44, ease(hk * 2)), '#EF7F86', 4); });
  const a = fadeOut(t, 39.9);
  lyricCards(ctx, t, L.l4a, { y: 250, seed: 41, alpha: a });
  lyricCards(ctx, t, L.l4b, { y: 370, x: 360, seed: 42, alpha: a });
  lyricCards(ctx, t, L.l4c, { y: 490, x: 650, hi: [0, 1], seed: 43, alpha: a });
}

// ---------- S05｜40.26–48.95｜一路望 / 跌跌撞 / 午夜流星何去何往 ----------
const METEORS = [[B(52), 1.0, [880, 260]], [B(55), 1.0, [980, 420]], [B(58), 1.7, [1000, 160]]];
export function s05(ctx, t) {
  const up = smooth(B(52), B(56), t) * (1 - smooth(B(60) - 0.4, B(61) + 0.2, t));
  const oy = up * 300;
  ctx.save(); ctx.translate(0, oy);
  sky(ctx, ['#141C36', '#1E2A4A', '#2E3F6B'], -320, 1400);
  ctx.fillStyle = '#141C36'; ctx.fillRect(0, -400, W, 400);
  ctx.save(); ctx.translate(0, -300); stars(ctx, t, 160, 33, 0.9); ctx.restore();
  // 流星
  for (const [t0, big, [x0, y0]] of METEORS) {
    const k = clamp((t - t0) / 0.7); if (k <= 0 || k >= 1) continue;
    const dx = Math.cos(2.45), dy = Math.sin(2.45), d = ease(k) * 900 * big;
    meteor(ctx, x0 + dx * d, y0 - 300 + dy * d, 260 * big, Math.sin(k * Math.PI), big);
  }
  hillsV(ctx, [[1230, '#263256', 60, 0.004, 1], [1330, '#1F2848', 35, 0.007, 3]], 0);
  // 马车停在坡上，小白坐在车尾抬头
  const gy = 1500;
  const hill = new Path2D(); hill.moveTo(-20, 1520); hill.quadraticCurveTo(540, 1420, W + 20, 1480); hill.lineTo(W + 20, H + 400); hill.lineTo(-20, H + 400); hill.closePath(); fillStroke(ctx, hill, '#2A3558', 4, 0.9);
  const top = cart(ctx, 700, gy, 300, 0, 10, 1);
  const last = smooth(B(58) + 0.15, B(58) + 0.4, t) * (1 - smooth(B(60), B(60) + 0.4, t));
  const o = exprTrack(t, [
    [0, { sit: 1, bodyDrop: 4, look: 0.2, lookY: -0.4, eyes: 'open', mouth: 'small', blush: 1.1, hands: CUP }],
    [B(52) + 0.1, { sit: 1, bodyDrop: 4, look: 0.5, lookY: -1, eyes: 'wide', mouth: 'o', blush: 1.2, hands: CUP }],
    [B(53) + 0.2, { sit: 1, bodyDrop: 4, look: 0.4, lookY: -1, eyes: 'open', mouth: 'small', blush: 1.2, hands: CUP }],
    [B(58) + 0.2, { sit: 1, bodyDrop: 4, look: 0.5, lookY: -1, eyes: 'sparkle', mouth: 'open', blush: 1.6, hands: CUP }],
    [B(61), { sit: 1, bodyDrop: 4, look: 0.3, lookY: -0.6, eyes: 'happy', mouth: 'smile', blush: 1.5, hands: CUP }],
  ], 0.14);
  cutout(ctx, (c) => {
    xb(c, 560, top + 6, 360, M.combine(o, idleO(t, 12)));
    potDuo(c, 590, top - 40, 120, { open: 1, lean: 0.15 + M.duoBreeze(t) * 0.4 }, { t });
    candyWrapper(c, 570, top - 64, 12);
  });
  if (last > 0) glow(ctx, 560, top - 250, 200, '#FFF3C4', last * 0.6);
  fireflies(ctx, t, 600, 1380, 420, 16, 8);
  grassTufts(ctx, t, 1500, 1720, 30, 71, '#3E4A70');
  ctx.restore();
  const a = fadeOut(t, 48.6);
  glowText(ctx, t, L.l5a, { x: 300, y: 330, size: 88, a });
  glowText(ctx, t, L.l5b, { x: 760, y: 470, size: 88, a });
  glowText(ctx, t, L.l5c, { x: 540, y: 640, size: 92, a });
}

// ---------- S06｜48.95–57.63｜路海长 / 青夜旷 / 越过群山追斜阳 ----------
const SKY6 = [
  [48.9, ['#1E2A4A', '#2E3F6B', '#4A5A86']],
  [B(64), ['#4E4C86', '#8C7BB0', '#C7A3C0']],
  [B(68), ['#F2A65A', '#F7C27A', '#FFE3A6']],
];
function sky6(t) {
  let i = 0; while (i + 1 < SKY6.length && t >= SKY6[i + 1][0]) i++;
  if (i + 1 >= SKY6.length) return SKY6[i][1];
  const [t0, a] = SKY6[i], [t1, b] = SKY6[i + 1], k = smooth(t0, t1, t);
  return a.map((c, j) => mix(c, b[j], k));
}
export const SUN6 = () => [760, 1030];
export function s06(ctx, t) {
  const walkE = 1 - smooth(B(68) - 0.5, B(68), t);
  const scroll = (Math.min(t, B(68)) - 48.95) * 230 - (1 - walkE) * 0;
  const cols = sky6(t), warm = smooth(B(64), B(68), t);
  sky(ctx, cols, 0, 1250);
  withAlpha(ctx, 1 - smooth(B(62), B(65), t), () => stars(ctx, t, 90, 33, 0.55));
  // 太阳从远山后升起
  const sr = smooth(B(66), B(68) + 0.4, t), [sx] = SUN6(), sy = lerp(1180, 1030, sr);
  if (sr > 0) { glow(ctx, sx, sy, 520, '#FFD27A', sr); sun(ctx, sx, sy, 110, t, false); }
  hillsV(ctx, [[1080, mix('#3B4670', '#C98A6A', warm), 70, 0.003, 1]], scroll * 0.15 * 0.003);
  hillsV(ctx, [[1180, mix('#323D63', '#B8785E', warm), 50, 0.005, 2]], scroll * 0.3 * 0.005);
  hillsV(ctx, [[1300, mix('#2A3558', '#8E6A58', warm), 34, 0.008, 4]], scroll * 0.6 * 0.008);
  const fg = new Path2D(); fg.moveTo(-20, 1470); fg.quadraticCurveTo(540, 1440, W + 20, 1470); fg.lineTo(W + 20, H + 20); fg.lineTo(-20, H + 20); fg.closePath();
  fillStroke(ctx, fg, mix('#26304F', '#7A5E4E', warm), 4);
  for (const [x, s] of [[120, 110], [930, 130], [1010, 90]]) tree(ctx, ((x - scroll * 0.6) % 1300 + 1300) % 1300 - 110, 1300 + Math.sin(x) * 10, s, t, mix('#2E3A60', '#8C7A50', warm));
  wildflowers(ctx, t, 1520, 1880, 20, 83); grassTufts(ctx, t, 1490, 1900, 24, 87, mix('#3E4A70', '#6E6A4A', warm));
  // 长影子
  if (sr > 0) withAlpha(ctx, sr * 0.35, () => { ctx.fillStyle = '#3A2A22'; ctx.beginPath(); ctx.moveTo(380, 1475); ctx.lineTo(-60, 1530); ctx.lineTo(-60, 1560); ctx.lineTo(470, 1480); ctx.closePath(); ctx.fill(); });
  // 小白抱着朵往右走，53.68 停下看斜阳，56.05 朵转向小白
  const wk = M.walk(t, 0.79 * 2, 0);
  const k = S0 / 104;
  const turnD = smooth(56.05, 56.6, t);
  const o = walkE > 0.02 ? M.combine(wk.o, { mouth: 'small', blush: 1.2, look: 0.6, eyes: 'open' })
    : exprTrack(t, [[0, { yaw: 0.6, look: 0.8, lookY: -0.2, eyes: 'sparkle', mouth: 'o', blush: 1.5 }], [B(70), { yaw: 0.4, look: 0.5, eyes: 'happy', mouth: 'smile', blush: 1.9, headTilt: 0.08 }]], 0.16);
  const lift = walkE > 0.02 ? wk.lift * k : 0;
  let core;
  cutout(ctx, (c) => {
    const r = carryDuo(c, 380, GY - lift, S0, M.combine(o, idleO(t, 14)), { open: 1, lean: lerp(M.duoBreeze(t), -0.35, turnD) }, { t, wrapper: true });
    core = r.core;
  });
  if (turnD > 0 && core) { glow(ctx, core[0], core[1], 140, '#FFE08A', turnD); sparkles(ctx, t, core[0], core[1], 110, 6, 61); }
  flock(ctx, t, B(67), B(72) + 0.5, [-100, 900], [900, 760], 5, 16, 13, mix('#2A3558', '#5A3A2A', smooth(B(64), B(68), t)));
  const a = fadeOut(t, 57.3);
  lyricCards(ctx, t, L.l6a, { y: 250, x: 330, seed: 61, alpha: a });
  lyricCards(ctx, t, L.l6b, { y: 250, x: 750, seed: 62, alpha: a });
  lyricCards(ctx, t, L.l6c, { y: 380, hi: [5, 6], sizes: { 5: 1.2, 6: 1.2 }, seed: 63, alpha: a });
}

// v2 复用的绘制函数
export { ship, candyWrapper, shanghaiStreet, fillStroke, stroke, routeAt, cart, house };
