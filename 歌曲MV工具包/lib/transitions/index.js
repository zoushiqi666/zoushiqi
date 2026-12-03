// 转场库：每种转场都是 fn(io, opts)
//   io.ctx 主画布；io.t 当前时刻；io.u 转场进度 0～1；io.e 缓动后的进度；io.lt 转场开始后过了多久（秒）
//   io.drawA(ctx) / io.drawB(ctx)  把前 / 后一个镜头直接画到某个画布上
//   io.imgA() / io.imgB(prep)      把前 / 后一个镜头画到离屏画布上并返回它（prep 在画之前调用，转场结束后自动还原）
// 用法见 timeline.js：[{ from, to, type: 'slideDown', a: 前镜头序号, b: 后镜头序号, opts: {...} }]
import { PAL } from '../core/common.js';
import { W, H } from '../core/stage.js';
import { rgba, rng, clamp, lerp, smooth, withAlpha, TAU } from '../core/util.js';
import { piecePath, tabsAt } from '../props/puzzle.js';

// 圆形缩入：前一镜被裁成一个圆（一开始和画面同宽），圆缩小、移到 to，圆里的画面渐渐溶成后一镜
//   opts.r0 起始半径（默认画面宽度一半）；opts.r1 结束半径；opts.from 圆心起点；opts.to 圆心终点；opts.focus 前一镜画面里对准圆心的点
export function iris(io, { r0 = W / 2, r1 = 300, from = [W / 2, H / 2], to = [W / 2, H / 2], focus = from, ink = PAL.ink } = {}) {
  const { ctx, u, e } = io;
  io.drawB(ctx);
  const A = io.imgA(), r = lerp(r0, r1, e), cx = lerp(from[0], to[0], e), cy = lerp(from[1], to[1], e), sc = r / r0;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip(); ctx.globalAlpha = 1 - smooth(0.5, 1, u);
  ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-focus[0], -focus[1]); ctx.drawImage(A, 0, 0); ctx.restore();
  withAlpha(ctx, 1 - smooth(0.75, 1, u), () => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = ink; ctx.stroke(); });
}

// 推移：后一镜从上（down）/ 下（up）/ 右（push）推进来，前一镜被推出去；接缝处一道随动的淡阴影
function slide(io, dir, { shadow = 0.28, shadowW = 60 } = {}) {
  const { ctx, u, e } = io;
  const A = io.imgA(), B = io.imgB();
  const sh = shadow * Math.sin(Math.PI * u);
  const seamShadow = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(30,20,15,' + sh + ')'); g.addColorStop(1, 'rgba(30,20,15,0)'); ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) || W, Math.abs(y1 - y0) || H); };
  if (dir === 'down') { ctx.drawImage(A, 0, H * e); ctx.drawImage(B, 0, -H * (1 - e)); const y = H * e; seamShadow(0, y, 0, y + shadowW); }
  else if (dir === 'up') { ctx.drawImage(A, 0, -H * e); ctx.drawImage(B, 0, H * (1 - e)); const y = H * (1 - e); seamShadow(0, y, 0, y - shadowW); }
  else { ctx.drawImage(A, -W * e, 0); ctx.drawImage(B, W * (1 - e), 0); const x = W * (1 - e); seamShadow(x, 0, x - shadowW, 0); }
}
export const slideDown = (io, o) => slide(io, 'down', o);
export const slideUp = (io, o) => slide(io, 'up', o);
export const pushLeft = (io, o) => slide(io, 'push', o);

// 推近溶接（主体对齐）：前一镜里的主体（比如角色的头）一边放大一边移到后一镜里主体的位置，
// 每一帧两边主体一样大、重合在一起，中段交叉溶接——看起来是同一个角色连续长大
//   opts.from / opts.to  主体在前 / 后一镜里的位置；opts.sizeA(t) / opts.sizeB(t) 主体在前 / 后一镜里这一刻的大小
//   opts.setB(cfg)  后一镜画之前调用：cfg = { s 缩放, x, y 主体应在的位置 }，由后一镜自己只缩放角色、背景照常铺满；转场结束后会以 null 再调用一次
//   opts.fade = [开始, 结束]（转场进度）
export function zoomMatch(io, { from, to, sizeA, sizeB, setB, fade = [0.32, 0.68] }) {
  const { ctx, t, u, e } = io;
  const A = io.imgA();
  const hA = sizeA(t), hB = sizeB(t), hT = lerp(hA, hB, e), sA = hT / hA, sB = hT / hB, px = lerp(from[0], to[0], e), py = lerp(from[1], to[1], e);
  const B = io.imgB(() => setB && setB({ s: sB, x: px, y: py }));
  if (setB) setB(null);
  ctx.save(); ctx.translate(px, py); ctx.scale(sA, sA); ctx.translate(-from[0], -from[1]); ctx.drawImage(A, 0, 0); ctx.restore();
  withAlpha(ctx, smooth(fade[0], fade[1], u), () => ctx.drawImage(B, 0, 0));
}

// 圆孔打开（比如从眼睛里看到下一镜）：前一镜不动，以 center 为圆心开一个圆，圆里是后一镜，先慢后快地扩大
export function irisOpen(io, { center = [W / 2, H / 2], rMax = Math.hypot(W, H) / 2 + 50, power = 1.5 } = {}) {
  const { ctx, u } = io;
  io.drawA(ctx);
  const B = io.imgB(), r = lerp(0, rMax, Math.pow(u, power));
  ctx.save(); ctx.beginPath(); ctx.arc(center[0], center[1], r, 0, TAU); ctx.clip(); ctx.drawImage(B, 0, 0); ctx.restore();
}

// 拼图碎裂：前一镜碎成大块拼图，每块翻面（背面纯色）后先后错开往下掉，露出下面的后一镜；所有碎片在转场时长内落完
//   opts.cell 每块边长；cols / rows 块数（要铺满画面）；back 背面颜色；seed 拼图凹凸；spread / stagger / fallDur 控制先后和下落快慢
export function shatter(io, { cell = 270, cols = Math.ceil(W / 270), rows = Math.ceil(H / 270), back = '#2b3150', seed = 31, spread = 0.12, stagger = 0.02, fallDur = 0.26 } = {}) {
  const { ctx, lt } = io;
  io.drawB(ctx);
  const A = io.imgA(), s = cell;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const r = rng(i * 17 + j * 131 + 5), d = r() * spread + ((rows - j) % 3) * stagger;
    const k = clamp((lt - d) / fallDur);
    const tabs = tabsAt(i, j, seed).map((v, q) => ((q === 0 && j === 0) || (q === 3 && i === 0) || (q === 1 && i === cols - 1) || (q === 2 && j === rows - 1) ? 0 : v));
    const p = piecePath(i * s, j * s, s, tabs);
    const flip = Math.cos(Math.min(1, k * 1.6) * Math.PI), fall = Math.max(0, k - 0.35) / 0.65;
    if (fall >= 1) continue;
    ctx.save();
    ctx.translate(i * s + s / 2 + (r() - 0.5) * 120 * fall, j * s + s / 2 + fall * fall * 1500); ctx.rotate(fall * (r() - 0.5) * 2); ctx.scale(Math.max(0.02, Math.abs(flip)), 1); ctx.translate(-(i * s + s / 2), -(j * s + s / 2));
    if (flip >= 0) { ctx.save(); ctx.clip(p); ctx.drawImage(A, 0, 0); ctx.restore(); }
    else { ctx.fillStyle = back; ctx.fill(p); }
    if (k > 0) { ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, 0.7); ctx.stroke(p); }
    ctx.restore();
  }
}

// 交叉溶接：前一镜不动，后一镜渐渐显出来（很短时用来代替硬切）
export function crossFade(io) {
  const { ctx, u } = io;
  io.drawA(ctx); const B = io.imgB(); withAlpha(ctx, u, () => ctx.drawImage(B, 0, 0));
}

// 白化：前一镜渐渐变白，中点最白，再从白里淡出后一镜
export function whiteFlash(io, { color = '255,252,240', peak = 0.95 } = {}) {
  const { ctx, u } = io;
  if (u < 0.5) { io.drawA(ctx); ctx.fillStyle = `rgba(${color},${u * 2 * peak})`; }
  else { io.drawB(ctx); ctx.fillStyle = `rgba(${color},${(1 - u) * 2 * peak})`; }
  ctx.fillRect(0, 0, W, H);
}

// 压暗：前一镜很快压成纯色，停一下，再从纯色里淡出后一镜（时间都按转场开始后的秒数）
//   opts.inEnd 压到全暗的时刻；opts.mid 换成后一镜的时刻；opts.outEnd 后一镜完全显出的时刻
export function dip(io, { color = '28,31,58', inEnd = 0.05, mid = 0.07, outEnd = 0.2 } = {}) {
  const { ctx, lt } = io;
  if (lt < mid) { io.drawA(ctx); ctx.fillStyle = `rgba(${color},${smooth(0, inEnd, lt)})`; }
  else { io.drawB(ctx); ctx.fillStyle = `rgba(${color},${1 - smooth(mid, outEnd, lt)})`; }
  ctx.fillRect(0, 0, W, H);
}

export const TRANSITIONS = { iris, slideDown, slideUp, pushLeft, zoomMatch, irisOpen, shatter, crossFade, whiteFlash, dip };
