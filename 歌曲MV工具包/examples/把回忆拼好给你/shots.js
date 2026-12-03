// 示例《把回忆拼好给你》的 16 个镜头（小白与朵版，竖屏 1080×1920）
// 由 shots.raw.js 改用工具包积木而来；每个 sNN(ctx, t) 按时刻画一整屏
import { W, H } from '../../lib/core/stage.js';
import { ease, backOut, TAU, withAlpha, cam, easeIn, pushK, clamp, lerp, smooth, rng, rgba, mix } from '../../lib/core/util.js';
import { PAL } from '../../lib/core/common.js';
import { newCanvas, off } from '../../lib/core/canvas.js';
import { beatGrid } from '../../lib/rhythm/beat.js';
import { glow, stars, sparkles } from '../../lib/effects/paint.js';
import { burst, launch } from '../../lib/effects/fireworks.js';
import { rippleFlipWall } from '../../lib/effects/ripple.js';
import { tearLine, tornPaper } from '../../lib/effects/tear.js';
import { puzzleBoard } from '../../lib/effects/board.js';
import { edge, piecePath, tabsAt, drawWall, pick, puzzlePiece, GREY_WALL, COLOR_WALL, pieceAt } from '../../lib/props/puzzle.js';
import { umbrella, bench, heart, clock, star, stone, jar, lanternChar, polaroid } from '../../lib/props/items.js';
import { RIB, freeRibbon, splinePath, ribbonAlong } from '../../lib/props/ribbon.js';
import { sky, cloud, sun, moon, rainLines, INK, cloudV, hillsV, cloudRow, seaV } from '../../lib/scenes/elements.js';
import { rainCity, nightRoof, deepSea, sunset } from '../../lib/scenes/backdrops.js';
import { xb, idleO, CUP, handR, headC, exprTrack } from '../../lib/characters/pose.js';
import { cutout } from '../../lib/characters/layer.js';
import { neckRibbon } from '../../lib/characters/accessories.js';
import { duoCore, potDuo, potSoil } from '../../lib/characters/duo-pot.js';
import { charT, setLyricsOn, lyricsOn, lyricCards, brushText, glowText, handText, seal } from '../../lib/lyrics/cards.js';
import * as M from '../../lib/characters/motion.js';

// 节拍网格（tools/beatgrid.py 实测）：140.82 BPM，每拍 0.426s，第 0 拍 0.115s，每 4 拍一个强拍
export const GRID = beatGrid(140.82, 0.115), BPM = GRID.bpm, BEAT0 = GRID.beat0;
export const DURATION = 56.04;

export const L = {
  l1: { text: '我们都是渺小真实存在', ts: [1.25, 1.58, 1.96, 2.29, 2.46, 2.88, 3.17, 3.33, 3.63, 3.96] },
  l2: { text: '祈愿小世界里不只有挫败', ts: [4.71, 5.13, 5.54, 5.71, 5.96, 6.38, 6.83, 6.96, 7.17, 7.45, 7.75] },
  l3: { text: '直到遇见你我以为就光明起来', ts: [8.55, 8.72, 8.84, 9.09, 9.3, 9.63, 10.01, 10.18, 10.34, 10.52, 10.72, 10.93, 11.08] },
  l4a: { text: '眼睛里看到的都是', ts: [11.7, 11.95, 12.2, 12.45, 12.7, 12.95, 13.1, 13.23] },
  l4b: { text: '广袤无垠的大海', ts: [13.45, 13.75, 14.0, 14.15, 14.35, 14.6, 14.85] },
  l5: { text: '有你在的日子里不可能被取代', ts: [15.59, 15.72, 15.93, 16.13, 16.34, 16.55, 16.97, 17.09, 17.3, 17.51, 17.72, 17.97, 18.34] },
  l6: { text: '在最灰暗的日子你陪着我发呆', ts: [19.17, 19.42, 19.6, 19.78, 19.97, 20.09, 20.38, 20.51, 20.8, 21.05, 21.3, 21.55, 21.75] },
  l7: { text: '你让我学会如何拨开阴霾', ts: [22.05, 22.51, 22.72, 22.93, 23.34, 23.63, 23.8, 24.01, 24.22, 24.55, 24.84] },
  l8a: { text: '将快乐全部收集', ts: [25.25, 25.45, 25.65, 25.95, 26.2, 26.4, 26.6] },
  l8b: { text: '将不开心全部淘汰', ts: [26.88, 27.17, 27.5, 27.67, 27.84, 27.97, 28.2, 28.38] },
  l9: { text: '你对我说的情话', ts: [28.75, 29.1, 29.45, 29.75, 30.05, 30.45, 30.8] },
  l10: { text: '像转瞬即逝的烟花', ts: [31.45, 31.85, 32.3, 32.7, 32.95, 33.2, 33.5, 33.9] },
  l11: { text: '只停在绽放一刹那', ts: [35.6, 35.95, 36.3, 36.6, 36.95, 37.2, 37.6, 37.9] },
  l12: { text: '我却已无法自拔', ts: [38.75, 39.15, 39.6, 39.95, 40.3, 40.85, 41.3] },
  l13: { text: '我们的爱总有时差', ts: [42.49, 42.58, 42.91, 43.08, 43.33, 43.55, 43.75, 44.15] },
  l14: { text: '也为你骗自己放下', ts: [44.78, 44.98, 45.17, 45.58, 45.99, 46.45, 47.1, 47.49] },
  l15a: { text: '爱炙热的你', ts: [48.8, 49.3, 49.6, 50.0, 50.5] },
  l15b: { text: '却忘了爱自己', ts: [50.95, 51.25, 51.7, 52.09, 52.68, 53.26] },
  title: { text: '把回忆拼好给你', t0: 54.3, t1: 54.9 },
};
export const S0 = 420, SM = 500, GY = 1470;  // 全景小白 420（画面 22%）、中景 500（26%）；脚底在画面 76.5%
export const DR = 0.45;                       // 朵默认 = 小白身高 × 0.45
// S01｜0:00–4.45 我们都是渺小真实存在：“舞台”布局——上方一排云、中间错落的大拼图墙、下方台面；小白从米黄拼图后探头爬上去，镜头拉远
export const S01_BACK = [[-130, 660, 330, [0, 1, 0, 0], '#d4d1ca'], [160, 740, 300, [1, -1, 0, 1], '#dcdad5'], [590, 690, 320, [-1, 1, 0, -1], '#d0d3d6'], [860, 780, 300, [1, 0, 0, 1], '#d8d4cc']];
export const S01_MID = [[40, 930, 260, [1, -1, 0, 0], '#e3e0da'], [690, 900, 270, [-1, 0, 0, 1], '#e0dedb'], [300, 980, 220, [1, 1, 0, -1], '#d9d7d2']];
export function s01(ctx, t) {
  sky(ctx, ['#bdb8af', '#c6c2ba', '#b9b4ab']);
  const P = 170, X0 = 455, Y0 = 1130;
  const z = lerp(3.0, 1, ease((t - 1.40) / 2.12));
  cam(ctx, z, 540, 1120, 540, 1120, () => {
    cloudRow(ctx, t, 250);
    for (const [x, y, s, tabs, c] of S01_BACK) pieceAt(ctx, x, y, s, tabs, c, 3.5, 0.12);
    for (const [x, y, s, tabs, c] of S01_MID) pieceAt(ctx, x, y, s, tabs, c, 3.5, 0.2);
    ctx.fillStyle = '#b3ada3'; ctx.fillRect(-700, 1290, 2500, 900); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.beginPath(); ctx.moveTo(-700, 1290); ctx.lineTo(1800, 1290); ctx.stroke();
    for (let i = 0; i < 6; i++) pieceAt(ctx, -40 + i * 200, 1370 + (i % 2) * 30, 52, [1, -1, 1, -1], pick(GREY_WALL, i, 2, 7), 2.5, 0.15);
    const glowA = smooth(3.10, 3.6, t);
    glow(ctx, X0 + P / 2, Y0 + P / 2, 280, '#ffe3a8', glowA * 0.9);
    const S = 110, tabs = [-1, 1, 0, -1], top = Y0;
    const rise = (1 - ease((t - 0.52) / 0.45)) * 125;
    const kid = () => cutout(ctx, (c) => xb(c, 540, top + rise + 2, S, M.combine({ mouth: 'small', blush: 1.1, lookY: t < 1.1 ? -0.2 : 0.1, armL: 0.35, armR: 0.35 }, idleO(t, 2))));
    if (t < 1.1) kid();
    const mine = pieceAt(ctx, X0, Y0, P, tabs, mix('#e8d5a8', '#f6e2b0', glowA), 3, 0.25);
    for (const [tx, ty, a] of [[X0 + 26, Y0 + 16, -0.6], [X0 + P - 28, Y0 + 18, 0.6]]) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(a); ctx.fillStyle = 'rgba(240,232,210,0.85)'; ctx.fillRect(-17, -7, 34, 14); ctx.restore(); }
    if (t >= 1.1) kid();
  });
  lyricCards(ctx, t, L.l1, { y: 250, rows: [6, 4], sizes: { 4: 0.38, 5: 0.38, 6: 1.45, 7: 1.45, 8: 1.45, 9: 1.45 }, drop: [6, 7, 8, 9], seed: 1 });
  const f = 1 - smooth(0.0, 0.4, t);
  if (f > 0) { ctx.fillStyle = `rgba(28,24,38,${f})`; ctx.fillRect(0, 0, W, H); }
}
// S02｜4.45–8.10 祈愿小世界里不只有挫败
export const PL = { x: 540, y: 1180, R: 300, s: 100 };
export const PL_FALL = [[4, 4, 7.78], [5, 3, 7.85], [3, 5, 7.92], [5, 4, 7.99]];
export function s02(ctx, t) {
  sky(ctx, ['#4b5462', '#3f4652', '#353b46']);
  stars(ctx, t, 40, 8, 0.9);
  const { x: cx, y: cy, R, s } = PL;
  const circ = new Path2D(); circ.arc(cx, cy, R, 0, TAU);
  glow(ctx, cx, cy, R * 1.6, '#9fb0c8', 0.25);
  ctx.save(); ctx.clip(circ);
  const g = ctx.createRadialGradient(cx - 90, cy - 110, 30, cx, cy, R); g.addColorStop(0, '#dfe4ea'); g.addColorStop(1, '#a9b3c1');
  ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  drawWall(ctx, cx - 3 * s, cy - 3 * s, s, 6, 6, (i, j) => (pick([0, 1, 2], i, j, 4) === 0 ? 'rgba(140,160,190,0.35)' : 'rgba(255,255,255,0.08)'), { seed: 8, ink: 0.55, line: 2.8 });
  for (const [i, j, t0] of PL_FALL) if (t > t0) { ctx.fillStyle = '#3f4652'; ctx.fill(piecePath(cx - 3 * s + i * s, cy - 3 * s + j * s, s, tabsAt(i, j, 8))); }
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = PAL.ink; ctx.stroke(circ);
  for (const [i, j, t0] of PL_FALL) {
    const u = t - t0; if (u <= 0) continue;
    const px = cx - 3 * s + i * s, py = cy - 3 * s + j * s;
    ctx.save(); ctx.translate(px + s / 2 + u * 160, py + s / 2 + u * u * 900); ctx.rotate(u * 2.4); ctx.translate(-s / 2, -s / 2);
    const p = piecePath(0, 0, s, tabsAt(i, j, 8)); ctx.fillStyle = '#c3ccd8'; ctx.fill(p); ctx.lineWidth = 3; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
    ctx.restore();
  }
  const S = 150, gy = cy - R + 4;
  cloud(ctx, cx - 80 + Math.sin(t * 0.8) * 6, gy - S - 140, 260, '#7d8592', 4, INK);
  ctx.strokeStyle = 'rgba(200,220,240,0.8)'; ctx.lineWidth = 3;
  const r = rng(4);
  for (let i = 0; i < 11; i++) { const x = cx - 150 + r() * 180, ph = r(), y = gy - S - 110 + ((t * 1.6 + ph) % 1) * 170; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 18); ctx.stroke(); }
  // 星星：就出现在小白头边
  const sa = smooth(5.95, 6.2, t), hc = headC(cx, gy, S, 4);
  star(ctx, hc[0] + 92 + Math.sin(t * 1.3) * 10, hc[1] - 40 + Math.cos(t * 1.7) * 8 - smooth(6.4, 7.6, t) * 30, 18, sa);
  const o = exprTrack(t, [[0, { eyes: 'half', lid: -0.6, mouth: 'small', lookY: 0.6, headDrop: 2, hands: CUP }],
    [5.65, { eyes: 'open', lookY: -0.6, look: 0.3, mouth: 'small', hands: CUP }],
    [6.08, { eyes: 'wide', look: 0.9, lookY: -0.7, mouth: 'o', blush: 1.3, hands: CUP, yaw: 0.2 }],
    [6.93, { eyes: 'closed', mouth: 'smile', blush: 1.5, hands: [{ x: -14, y: -50, ang: -1.05, front: true }, { x: 13, y: -49, ang: 1.0, front: true }], headTilt: 0.08 }]], 0.15);
  cutout(ctx, (c) => xb(c, cx, gy, S, M.combine({ sit: 1, bodyDrop: 4 }, o, idleO(t, 4))));
  lyricCards(ctx, t, L.l2, { y: 280, rows: [6, 5], seed: 2, grey: [9, 10], exit: (j, tt) => { if (j < 9) return null; const u = tt - 7.98 - (j - 9) * 0.06; return u > 0 ? { dy: u * u * 1400, dx: u * 60, rot: u * 2, a: 1 - smooth(0.4, 0.7, u) } : null; } });
}
// S03｜8.10–11.25 直到遇见你我以为就光明起来：星星落地开出朵；以朵为中心，灰拼图半挂着垂下，露出一团彩色和暖光
export const S03 = { xb: 330, xd: 720, P: 200, x0: -60, y0: -80 };
export function s03(ctx, t) {
  const { P, x0, y0 } = S03, cols = 6, rows = 8, fs = S0 * DR;
  const core0 = duoCore(S03.xd, potSoil(GY, fs), fs);
  const rc = [S03.xd - 40, core0[1] - 220]; // 彩色以朵的上方为中心展开
  // 镜头：10.85 起缓推向小白，接下一镜的近景
  const hc = headC(S03.xb, GY, S0), pz = smooth(10.7, 11.35, t); // 10.7 起就开始缓推，推得很慢
  ctx.save(); ctx.translate(hc[0], hc[1]); ctx.scale(1 + 0.22 * pz, 1 + 0.22 * pz); ctx.translate(-hc[0], -hc[1]);
  // 拼图墙：以朵上方为圆心，一块块像卡片一样翻面，从灰色翻成彩色，像涟漪一样往外扩散；外圈颜色淡一些，边缘柔和
  // 墙后面是一层暖光：拼图翻面时从缝里透出来
  ctx.fillStyle = '#efe3c8'; ctx.fillRect(-200, -200, W + 400, H + 400);
  glow(ctx, rc[0], rc[1], 700, '#fff4d6', 0.9);
  rippleFlipWall(ctx, t, { x0, y0, P, cols, rows, center: rc, start: 10.34, flip: 0.34, delay: 0.12, radius: 2.4, soft: 1.5, seed: 5, colorA: (i, j) => pick(GREY_WALL, i, j, 5), colorB: (i, j) => pick(COLOR_WALL, i, j, 6) });
  glow(ctx, rc[0], rc[1] + 120, lerp(150, 720, smooth(10.4, 11.2, t)), '#ffe6a8', 0.75 * smooth(10.4, 10.85, t));
  const g = new Path2D(); g.moveTo(-20, GY + 18); g.quadraticCurveTo(540, GY - 40, W + 20, GY + 18); g.lineTo(W + 20, H + 20); g.lineTo(-20, H + 20); g.closePath();
  ctx.fillStyle = mix('#b8b2a8', '#c9d1bf', smooth(10.6, 11.3, t)); ctx.fill(g); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(g);
  const land = 8.64, u = ease((t - 8.0) / (land - 8.0));
  const sx = lerp(930, S03.xd, u) + Math.sin(u * Math.PI) * 50, sy = lerp(470, GY - 60, u) - Math.sin(u * Math.PI) * 120;
  if (t < land + 0.1) star(ctx, sx + Math.sin(t * 2) * 6 * (1 - u), sy, 18, 1 - smooth(land, land + 0.1, t));
  const flash = smooth(land - 0.05, land + 0.05, t) * (1 - smooth(land + 0.1, land + 0.5, t));
  const popK = clamp((t - land) / 0.25), grow = smooth(land, land + 0.2, t);
  const open = t < 9.06 ? lerp(0, 0.5, smooth(land + 0.08, 9.06, t)) : lerp(0.5, 1, smooth(9.06, 9.49, t));
  const lean = M.duoBreeze(t), core = duoCore(S03.xd, potSoil(GY, fs), fs, lean);
  if (popK > 0) glow(ctx, core[0], core[1], 170, '#ffe7b0', 0.6 + 0.3 * Math.sin(t * 3));
  glow(ctx, S03.xd, GY - 60, 300, '#fff1c8', flash);
  const look = clamp((sx - S03.xb) / 300, -1, 1);
  const o = exprTrack(t, [[0, { look, lookY: clamp((sy - 1100) / 300, -1, 0.6), mouth: 'small', yaw: 0.15 }],
    [8.75, { look: 1, lookY: 0.4, yaw: 0.3, eyes: 'wide', mouth: 'o', blush: 1.3 }],
    [10.77, { look: 1, lookY: 0.3, yaw: 0.3, eyes: 'happy', mouth: 'open', blush: 1.7 }]], 0.15);
  cutout(ctx, (c) => {
    xb(c, S03.xb, GY, S0, M.combine(o, idleO(t, 5)));
    if (popK > 0) {
      c.save(); c.translate(S03.xd, GY); c.scale(backOut(popK, 1.6), backOut(popK, 1.6) * lerp(0.2, 1, grow)); c.translate(-S03.xd, -GY);
      potDuo(c, S03.xd, GY, fs, { open, lean }, { bow: 1, t });
      c.restore();
    }
  });
  if (popK > 0) star(ctx, core[0], core[1] - 4, 9 * clamp(1.2 - (t - land) * 0.4, 0.4, 1), 0.9);
  if (t > 10.9) sparkles(ctx, t, S03.xd, GY - 240, 280, 10, 9);
  ctx.restore();
  lyricCards(ctx, t, L.l3, { y: 240, rows: [5, 8], hi: [9, 10, 11, 12], seed: 3 });
}
// S04｜11.25–13.05 眼睛里看到的都是：小白近景，快推进右眼
// 和参考一样分三段：先是半身中近景（头约占画面宽度 60%，身体下半出画），11.2–12.55 慢慢推近，12.55 才快推进眼睛
export const S04 = { S: 1100, head: [540, 1150] };
export let S04_CAM = null; // 转场时由外面指定：小白缩放多少、头放在哪（背景墙不缩放，始终铺满）
export function setS04Cam(v) { S04_CAM = v; }
export function s04(ctx, t) {
  drawWall(ctx, -230, -170, 420, 4, 6, (i, j) => pick(COLOR_WALL, i, j, 4), { seed: 9, ink: INK, line: 6 });
  const { S, head } = S04, k = S / 104, gy = head[1] + 76 * k;
  const eye = [head[0] + 31 * Math.sin(0.33) * k, head[1] - 2 * k];
  const f = ease((t - 12.47) / 0.43);
  const z = lerp(lerp(1, 1.3, smooth(11.15, 12.47, t)), 6.2, f * f);
  const fx = lerp(head[0], eye[0], f), fy = lerp(head[1], eye[1], f);
  const pre = S04_CAM;
  cam(ctx, z * (pre ? pre.s : 1), fx, fy, pre ? pre.x : 540, pre ? pre.y : lerp(head[1], 960, f), () => {
    // 开头接上一镜：侧身、眯眼笑；11.55 起慢慢转成正脸、睁大眼睛
    const ex = exprTrack(t, [[0, { yaw: 0.3, look: 1, lookY: 0.3, eyes: 'happy', mouth: 'open', blush: 1.7 }], [11.7, { yaw: 0, look: 0, lookY: -0.1, eyes: 'wide', mouth: 'o', blush: 1.35 }]], 0.15);
    cutout(ctx, (c) => xb(c, head[0], gy, S, M.combine(ex, { squash: M.idle(t).squash * 0.4 })));
    const gl = Math.sin(clamp((t - 12.2) / 0.35) * Math.PI);
    if (gl > 0) for (const sg of [-1, 1]) sparkles(ctx, 12.4, head[0] + sg * 31 * Math.sin(0.33) * k - 1.5 * k, head[1] - 4.5 * k, 2.5 * k * gl, 2, 60 + sg, '#ffffff');
  });
  lyricCards(ctx, t, L.l4a, { y: 210, seed: 4, alpha: 1 - smooth(12.75, 12.95, t) });
}
export function s05(ctx, t) {
  sky(ctx, ['#a6cfe6', '#cfe5ee', '#f1f0e4'], 0, 1010);
  cloudRow(ctx, t * 0 + (t - 13) * 0.4, 560, '#fbf7ef', 4, 300);
  glow(ctx, 540, 1010, 420, '#fff6d8', 0.8);
  sun(ctx, 540, 1010, 120, t, false);
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4;
  for (const [x0, y0, s] of [[330, 880, 26], [400, 840, 20], [720, 910, 22]]) {
    const x = x0 + (t - 13) * 40, y = y0 + Math.sin(t * 2 + x0) * 8, fl = Math.sin(t * 8 + x0) * 0.4;
    ctx.beginPath(); ctx.moveTo(x - s, y - s * (0.3 + fl)); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.4, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.4, x + s, y - s * (0.3 + fl)); ctx.stroke();
  }
  seaV(ctx, t, 1010, ['#5fa8c9', '#86c3d2', '#a8d8d3', '#5d9fb8', '#8fcac6', '#b9e2da', '#6fb2c4']);
  sparkles(ctx, t, 540, 1250, 420, 16, 21, '#ffffff');
  lyricCards(ctx, t, L.l4a, { y: 210, seed: 4, alpha: 1 - smooth(13.1, 13.6, t) });
  brushText(ctx, t, L.l4b, { y: 400, size: 132 });
}
// S06｜15.05–18.70 有你在的日子里不可能被取代：2×2 四格铺满整个画面，格与格之间只有拼图缝
// 每格是一个整屏场景缩小一半画进去；左上格 = S07 的雨中长椅，推进去正好接上
export const PCELL = 270; // 拼图块边长（画面坐标）
export function bikeScene(ctx, t) {
  sky(ctx, ['#c6e6f6', '#eef6f4'], 0, 1300);
  cloudV(ctx, ((600 - t * 60) % 1400 + 1400) % 1400 - 160, 380, 320);
  ctx.save(); ctx.translate(-((t * 200) % 700), 0);
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(300 + i * 700, 1200, 460, 230, 0, Math.PI, 0); ctx.fillStyle = i % 2 ? '#a8d38a' : '#94c77a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#d9d2c2'; ctx.fillRect(0, 1190, W, 120); ctx.fillStyle = '#9ccc7f'; ctx.fillRect(0, 1310, W, H);
  ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.beginPath(); ctx.moveTo(0, 1190); ctx.lineTo(W, 1190); ctx.moveTo(0, 1310); ctx.lineTo(W, 1310); ctx.stroke();
  const wy = 1300, wr = 110, bx1 = 330, bx2 = 760, sp = t * 7;
  for (const bx of [bx1, bx2]) { ctx.save(); ctx.translate(bx, wy); ctx.rotate(sp); ctx.lineWidth = 10; ctx.strokeStyle = PAL.ink; ctx.beginPath(); ctx.arc(0, 0, wr, 0, TAU); ctx.stroke(); ctx.lineWidth = 3; for (let a = 0; a < 6; a++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * wr, Math.sin(a) * wr); ctx.stroke(); } ctx.restore(); }
  ctx.strokeStyle = RIB; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(bx1, wy); ctx.lineTo(500, wy - 160); ctx.lineTo(720, wy - 160); ctx.lineTo(bx2, wy); ctx.moveTo(500, wy - 160); ctx.lineTo(560, wy); ctx.lineTo(bx1, wy); ctx.moveTo(720, wy - 160); ctx.lineTo(700, wy - 250); ctx.stroke();
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(660, wy - 255); ctx.lineTo(740, wy - 255); ctx.stroke();
  cutout(ctx, (c) => {
    xb(c, 490, wy - 140, S0, M.combine({ sit: 1, bodyDrop: 4, yaw: 1.0, eyes: 'happy', mouth: 'open', blush: 1.4, swingR: -1.2, armR: 0.6 }, idleO(t, 7)));
    potDuo(c, 790, wy - 262, S0 * DR, { open: 1, lean: -0.25 + Math.sin(t * 5) * 0.05 }, { bow: 1, t });
  });
  const bk = new Path2D(); bk.roundRect(720, wy - 272, 150, 76, 12); ctx.fillStyle = 'rgba(196,149,95,0.92)'; ctx.fill(bk); ctx.lineWidth = 5; ctx.strokeStyle = PAL.ink; ctx.stroke(bk);
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(720 + i * 37.5, wy - 272); ctx.lineTo(720 + i * 37.5, wy - 196); ctx.lineWidth = 2.5; ctx.stroke(); }
}
export function starScene(ctx, t) {
  sky(ctx, ['#1b2444', '#2c3962'], 0, H);
  stars(ctx, t, 90, 12, 0.7);
  const st = ((t - 15.6) % 2.2) / 0.7;
  if (st > 0 && st < 1) { ctx.strokeStyle = `rgba(255,246,220,${1 - st})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(900 - st * 500, 200 + st * 260); ctx.lineTo(970 - st * 500, 170 + st * 260); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(540, 1560, 1100, 260, 0, Math.PI, 0); ctx.lineTo(1640, H + 20); ctx.lineTo(-560, H + 20); ctx.closePath(); ctx.fillStyle = '#2b4a45'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke();
  cutout(ctx, (c) => { xb(c, 450, 1420, SM, { yaw: Math.PI, sit: 1, bodyDrop: 4, headTilt: 0.12 }); potDuo(c, 690, 1420, SM * DR, { open: 1, lean: -0.36 + M.duoBreeze(t) * 0.3 }, { bow: 1, t }); });
}
export function kiteScene(ctx, t) {
  sky(ctx, ['#bfe2f5', '#eef6f2'], 0, 1300);
  cloudV(ctx, 240, 400, 300); cloudV(ctx, 860, 620, 240);
  ctx.fillStyle = '#9ccc7f'; ctx.fillRect(0, 1300, W, H); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.beginPath(); ctx.moveTo(0, 1300); ctx.lineTo(W, 1300); ctx.stroke();
  const armR = 2.4, x = 380, gy = GY, [hx, hy] = handR(x, gy, SM, armR);
  const kx = 800 + Math.sin(t * 1.5) * 40, ky = 420 + Math.cos(t * 1.9) * 30;
  ctx.strokeStyle = rgba(PAL.ink, 0.85); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + kx) / 2 + 80, (hy + ky) / 2 + 120, kx, ky + 100); ctx.stroke();
  ctx.save(); ctx.translate(kx, ky); ctx.rotate(Math.sin(t * 1.5) * 0.15);
  ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(80, 0); ctx.lineTo(0, 100); ctx.lineTo(-80, 0); ctx.closePath(); ctx.fillStyle = '#e8706a'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = PAL.ink; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(0, 100); ctx.moveTo(-80, 0); ctx.lineTo(80, 0); ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 100); for (let i = 1; i <= 6; i++) ctx.lineTo(Math.sin(t * 4 + i) * 22, 100 + i * 36); ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
  cutout(ctx, (c) => { xb(c, x, gy, SM, M.combine({ armR, lookY: -1, look: 0.5, eyes: 'happy', mouth: 'open', blush: 1.3 }, idleO(t, 8))); potDuo(c, 760, gy, SM * DR, { open: 1, lean: M.duoSway(t, BPM / 2, BEAT0, 0.14) }, { bow: 1, t }); });
}
export const PANELS = [[(c, t) => rainBench(c, t), 0, 0], [bikeScene, 1, 0], [starScene, 0, 1], [kiteScene, 1, 1]];
// 弹起 / 飞走的大块：[格, 整幅拼图里的列, 行（270px 一块）, 起, 止, 飞走]
export const PNL_POPS = [[3, 3, 5, 17.58, 17.93, false], [3, 2, 4, 17.69, 18.01, false], [1, 3, 1, 18.01, 18.38, true]];
export function drawPanel(ctx, n, t) {
  const [fn, i, j] = PANELS[n], x = i * 540, y = j * 960;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, 540, 960); ctx.clip();
  ctx.save(); ctx.translate(x, y); ctx.scale(0.5, 0.5); fn(ctx, t); ctx.restore();
  for (const [pn, ii, jj, a, b, fly] of PNL_POPS) {
    if (pn !== n || t < a) continue;
    const u = clamp((t - a) / (b - a)), px = ii * PCELL, py = jj * PCELL, pp = piecePath(px, py, PCELL, tabsAt(ii, jj, 31));
    if (fly || u < 1) { ctx.fillStyle = '#5a5047'; ctx.fill(pp); }
    if (!fly && u >= 1) continue;
    const lift = fly ? u * u * 1100 : Math.sin(u * Math.PI) * 110, dx = fly ? u * u * 600 : 0, rot = fly ? u * 3 : Math.sin(u * Math.PI) * 0.22;
    ctx.save(); ctx.translate(px + PCELL / 2 + dx, py + PCELL / 2 - lift); ctx.rotate(rot); ctx.translate(-(px + PCELL / 2), -(py + PCELL / 2));
    ctx.fillStyle = 'rgba(40,30,20,0.3)'; ctx.translate(8, 14); ctx.fill(pp); ctx.translate(-8, -14);
    ctx.save(); ctx.clip(pp); ctx.translate(x, y); ctx.scale(0.5, 0.5); fn(ctx, t); ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = PAL.ink; ctx.stroke(pp);
    ctx.restore();
  }
  ctx.restore();
}
export function s06(ctx, t, lyr = true) {
  const zk = ease((t - 18.44) / 0.24), z = lerp(1, 2, zk);
  cam(ctx, z, 270, 480, lerp(270, 540, zk), lerp(480, 960, zk), () => {
    for (let n = 0; n < 4; n++) drawPanel(ctx, n, t);
    // 整幅拼图的缝：白色宽缝 + 细描边
    for (let jj = 0; jj < 8; jj++) for (let ii = 0; ii < 4; ii++) {
      const p = piecePath(ii * PCELL, jj * PCELL, PCELL, tabsAt(ii, jj, 31).map((v, q) => ((q === 0 && jj === 0) || (q === 3 && ii === 0) || (q === 1 && ii === 3) ? 0 : v)));
      ctx.lineWidth = 6 * (1 - zk); ctx.strokeStyle = 'rgba(255,252,244,0.9)'; ctx.stroke(p); ctx.lineWidth = 2 * (1 - zk); ctx.strokeStyle = rgba(PAL.ink, 0.5); ctx.stroke(p);
    }
    ctx.lineWidth = 12 * (1 - zk); ctx.strokeStyle = '#fbf7ee'; ctx.beginPath(); ctx.moveTo(540, 0); ctx.lineTo(540, H); ctx.moveTo(0, 960); ctx.lineTo(W, 960); ctx.stroke();
  });
  lyricCards(ctx, t, L.l5, { y: 230, rows: [7, 6], seed: 5, alpha: 1 - zk });
}
// S07｜18.70–22.30 在最灰暗的日子 你陪着我发呆：雨中长椅；朵用叶子解开丝带，风把它绕到小白脖子上（推近看清）
export const S07 = { xb: 390, xd: 720, benchW: 700 };
export function rainBench(ctx, t) {
  rainCity(ctx, t);
  const seat = bench(ctx, 540, GY, S07.benchW), fs = SM * DR;
  const armR = 2.35, tilt = 0.2, [hx, hy] = handR(S07.xb, seat, SM, armR, 4);
  const lean = -0.12 + M.duoBreeze(t) * 0.5;
  const reachK = smooth(20.4, 20.57, t) * (1 - smooth(20.99, 21.25, t));
  const fly = clamp((t - 20.99) / 0.62), onNeck = t > 21.61;
  const soil = potSoil(seat, fs), ph = fs * 0.4;
  const bowPos = [S07.xd, soil + ph * 0.42];
  const [nx, ny] = [S07.xb + 10, seat - 4 * SM / 104 + (-43 + 4) * SM / 104];
  const look = onNeck ? { look: 0.1, lookY: 0.9, eyes: 'happy', blush: 1.9, blushLines: true, mouth: 'smile' } : { look: 0.7, lookY: 0.2, mouth: 'small', blush: 1.2 };
  cutout(ctx, (c) => {
    potDuo(c, S07.xd, seat, fs, { open: 1, lean, reach: { side: -1, ang: 2.2, len: 1.7, k: reachK } }, { bow: t < 20.99 ? 1 : 0, t });
    xb(c, S07.xb, seat, SM, M.combine({ sit: 1, bodyDrop: 4, yaw: 0.25, armR, armL: 0.5 }, look, idleO(t, 7), { swingL: Math.sin(t * 3) * 0.1 }));
    if (onNeck) neckRibbon(c, S07.xb, seat, SM, t, { drop: 4, wind: 0.6 });
  });
  if (fly > 0 && fly < 1) {
    const e = ease(fly), pts = [];
    for (let i = 0; i <= 8; i++) { const s = i / 8, q = clamp(e - s * 0.25); const bx = lerp(bowPos[0], nx, q) + Math.sin(q * Math.PI) * -40, by = lerp(bowPos[1], ny, q) - Math.sin(q * Math.PI) * 180; pts.push([bx + Math.sin(t * 12 + i) * 6, by + i * 3]); }
    freeRibbon(ctx, pts, 22);
  }
  umbrella(ctx, hx, hy, 290, -Math.PI / 2 + tilt, '#7fc0b4');
  rainLines(ctx, t, 1, 3, 90);
}
export function s07(ctx, t) {
  const zk = pushK(t, 20.5, 20.8, 21.55, 21.9);
  cam(ctx, 1 + 0.3 * zk, 560, 1150, 560, 1150, () => rainBench(ctx, t));
  lyricCards(ctx, t, L.l6, { cols: [[908, 120, 7], [830, 160, 6]], size: 70, gap: 8, thread: 0, seed: 6 });
}
// S08｜22.30–25.10 你让我学会如何拨开阴霾：撕口是一条贴着头顶的平滑长弧；朵用叶子勾住撕口垂下的一条纸，小白跳起来抓住撕口，灰纸从右往左撕开
export const tearEdge = (t) => tearLine(t, { start: 23.55, dur: 1.28, baseY: 760 });
export function s08(ctx, t) {
  sky(ctx, ['#9fd0ee', '#cbe6f3', '#eef3ea'], 0, 1300);
  sun(ctx, 540, 430, 110, t, true);
  cloudV(ctx, 210, 700, 260); cloudV(ctx, 870, 600, 220);
  const S = SM, fs = S * DR;
  ctx.fillStyle = '#b8bec4'; ctx.fillRect(0, 1380, W, H); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.beginPath(); ctx.moveTo(0, 1380); ctx.lineTo(W, 1380); ctx.stroke();
  const seat = bench(ctx, 540, GY, 780);
  const stand = smooth(23.0, 23.25, t), xbX = lerp(380, 470, stand);
  const jump = Math.sin(Math.PI * clamp((t - 23.25) / 0.6)) * 210 * (t > 23.25 ? 1 : 0); // 23.55 拍跳到最高
  const reach = smooth(23.25, 23.5, t) * (1 - smooth(24.2, 24.5, t));
  const lit = smooth(24.4, 24.83, t), glowK = smooth(22.55, 22.7, t);
  const reachK = smooth(22.7, 22.95, t) * (1 - smooth(23.55, 23.8, t));
  const lean = 0.08 + M.duoBreeze(t) * 0.3, soil = potSoil(seat, fs), core = duoCore(780, soil, fs, lean);
  glow(ctx, core[0], core[1], 190, '#ffe7a8', glowK * (0.7 + 0.2 * Math.sin(t * 5)));
  // 灰纸 + 撕口处垂下的一条窄纸（朵勾的就是它）
  const pts = tearEdge(t);
  tornPaper(ctx, pts);
  const stripX = 850, ei = Math.round((stripX + 20) / 30), top = pts[ei][1], hangL = lerp(300, 250, reachK) * (1 - smooth(23.8, 24.1, t));
  if (hangL > 5) {
    const sway = Math.sin(t * 2.2) * 10 - reachK * 25;
    const sp = new Path2D(); sp.moveTo(stripX - 22, top - 4); sp.quadraticCurveTo(stripX - 18 + sway, top + hangL * 0.5, stripX - 8 + sway * 1.6, top + hangL); sp.lineTo(stripX + 14 + sway * 1.6, top + hangL - 8); sp.quadraticCurveTo(stripX + 20 + sway, top + hangL * 0.5, stripX + 24, top - 4); sp.closePath();
    ctx.fillStyle = '#a3a7ab'; ctx.fill(sp); ctx.lineWidth = 3.5; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(sp);
  }
  const o = t < 23.0 ? { sit: 1, bodyDrop: 4, look: 0.8, lookY: -0.6, mouth: 'o', blush: 1.2 }
    : { sit: 1 - stand, bodyDrop: 4 * (1 - stand), armR: lerp(0.5, 2.6, reach), armL: lerp(0.4, 2.4, reach), lookY: -1, look: 0.2, eyes: lit > 0.5 ? 'happy' : 'open', mouth: lit > 0.5 ? 'open' : 'o', blush: 1.3 + lit * 0.4, squash: jump > 20 ? -0.08 : 0 };
  cutout(ctx, (c) => {
    potDuo(c, 780, seat, fs, { open: 1, lean, reach: { side: 1, ang: -1.25, len: 2.1, k: reachK } });
    xb(c, xbX, seat - jump, S, M.combine(o, idleO(t, 8)));
    neckRibbon(c, xbX, seat - jump, S, t, { drop: 4 * (1 - stand), wind: 1 + lit });
  });
  if (lit > 0) { glow(ctx, 540, 1100, 600, '#fff1c2', lit * 0.6); sparkles(ctx, t, 560, 1100, 300, 10, 31); }
  lyricCards(ctx, t, L.l7, { y: 230, rows: [5, 6], seed: 7 });
}
// S09｜25.10–28.45 将快乐全部收集 将不开心全部淘汰
export const S09 = { xb: 360, xd: 740 };
export const SUN09 = [540, 600];
export const PIECES09 = [25.13, 25.34, 25.56, 25.77, 25.98].map((t0, i) => ({ t0, c: ['#f7cf5a', '#ef8a7a', '#f2b35b', '#f4a3b4', '#ffd98a'][i], sx: (i - 2) * 30 }));
export const STONES09 = [{ t0: 27.13, hit: 27.38, from: [1200, 760], dir: 1 }, { t0: 27.35, hit: 27.60, from: [-150, 820], dir: -1 }, { t0: 27.56, hit: 27.81, from: [1200, 880], dir: 1 }];
export function s09(ctx, t) {
  const zk = pushK(t, 27.1, 27.35, 27.95, 28.15);
  cam(ctx, 1 + 0.18 * zk, 640, 1200, 640, 1200, () => {
    sky(ctx, ['#a8d8f2', '#d6edf6', '#f4f1dc'], 0, 1400);
    sun(ctx, SUN09[0], SUN09[1], 115, t, true);
    for (const [x, y, w] of [[190, 840, 280], [890, 790, 250]]) cloudV(ctx, x + Math.sin(t * 0.4 + x) * 12, y, w);
    hillsV(ctx, [[1200, '#a9d68c', 40, 0.006, 1], [1300, '#8cc874', 30, 0.009, 3], [1400, '#79bb66', 18, 0.012, 5]]);
    const S = SM, k = S / 104, fs = SM * DR, jx = S09.xb + 4, jy = GY - 16 * k, jh = S * 0.42;
    const n = PIECES09.filter((p) => t > p.t0 + 0.55).length + (t > 26.85 ? 2 : 0);
    let lean = M.duoSway(t, BPM / 2, BEAT0, 0.12), reach = null, startled = false;
    for (const s of STONES09) { const kk = 1 - Math.abs(t - s.hit) / 0.12; if (kk > 0) { reach = { side: s.dir, ang: s.dir > 0 ? -0.5 : -2.6, len: 2.0, k: kk }; lean = s.dir * 0.2 * kk; } if (t > s.t0 && t < s.hit) startled = true; }
    const happy = M.combine({ eyes: 'happy', mouth: 'open', blush: 1.6 }, M.beatNod(t, BPM / 2, BEAT0, 0.7)), wow = { eyes: 'wide', mouth: 'o', fx: ['exclaim'], blush: 1.2 };
    const o = exprTrack(t, [[0, { lookY: -0.8, look: 0.4, eyes: 'sparkle', mouth: 'o', blush: 1.3 }], [25.68, happy], [27.13, wow], [27.95, happy], [28.12, wow]], 0.1);
    cutout(ctx, (c) => { xb(c, S09.xb, GY, S, M.combine({ hands: CUP }, o, idleO(t, 9))); potDuo(c, S09.xd, GY, fs, { open: 1, lean, reach }); });
    jar(ctx, jx, jy, jh, n, 0.35 + 0.08 * n, t);
    for (const p of PIECES09) {
      const u = (t - p.t0) / 0.55; if (u <= 0 || u >= 1) continue;
      const e = ease(u), x = lerp(SUN09[0] + p.sx, jx, e) + Math.sin(u * Math.PI * 2) * 40 * (1 - u), y = lerp(SUN09[1] + 60, jy - jh * 0.9, e);
      glow(ctx, x, y, 100, '#ffe08a', 0.8); puzzlePiece(ctx, x, y, 64, p.c, t * 3 + p.sx, [1, -1, 1, -1], 3.5);
    }
    const core = duoCore(S09.xd, potSoil(GY, fs), fs);
    for (const s of STONES09) {
      if (t < s.t0) continue;
      const hitP = [core[0] + s.dir * 80, core[1] - 20];
      let x, y, rot;
      if (t < s.hit) { const u = ease((t - s.t0) / (s.hit - s.t0)); x = lerp(s.from[0], hitP[0], u); y = lerp(s.from[1], hitP[1], u) - Math.sin(u * Math.PI) * 120; rot = u * 3; }
      else { const u = t - s.hit; x = hitP[0] + s.dir * u * 1800; y = hitP[1] - u * 1300 + u * u * 600; rot = u * 12; }
      if (x > -200 && x < W + 200) stone(ctx, x, y, 44, rot, 0);
      if (t > s.hit && t < s.hit + 0.25) sparkles(ctx, t * 3, hitP[0], hitP[1], 70, 5, 33, '#fff6c8');
    }
    const fly = (j, tt, [cx, cy]) => { const u = clamp((tt - 26.53 - j * 0.04) / 0.4); if (u <= 0) return null; const e = ease(u); return { dx: (jx - cx) * e, dy: (jy - jh * 0.6 - cy) * e - Math.sin(e * Math.PI) * 120, sc: lerp(1, 0.25, e), a: 1 - smooth(0.85, 1, u) }; };
    lyricCards(ctx, t, L.l8a, { y: 260, hi: [5, 6], seed: 8, exit: fly });
  });
  lyricCards(ctx, t, L.l8b, { y: 260, hi: [6, 7], seed: 9 });
  const bu = (t - 28.15) / 0.3;
  if (bu > 0) { const e = easeIn(Math.min(1, bu)); stone(ctx, lerp(760, 540, e), lerp(760, 980, e), lerp(30, 1500, e), lerp(0, 0.4, e), smooth(28.28, 28.4, t)); }
}
export const LAN = [...'你对我说的情话'].map((ch, i) => ({ ch, x: 150 + i * 130, y: -330 - Math.sin((i / 6) * Math.PI) * 200, ph: i * 1.3, s: 96 }));
export function lanternAt(t, i, pan, core) {
  const L0 = LAN[i], t0 = charT(L.l9, i), u = ease((t - t0) / 1.8);
  return [lerp(core[0], L0.x, u) + Math.sin(t * 1.1 + L0.ph) * 8, lerp(core[1] - pan, L0.y, u) + Math.sin(t * 1.3 + L0.ph) * 10 + pan, u];
}
export const BURST_T = (i) => 33.78 + i * 0.213;
export const FW_COLS = ['#f4a3c4', '#ffd86a', '#c9a6f0', '#f6b6d8', '#ffe08a', '#b9a6ec', '#f4a3b4'];
export const FW_COLS2 = ['#ffe08a', '#f4a3c4', '#fff1c8', '#ffd86a', '#c9a6f0', '#fff1c8', '#ffd86a'];
// 灯笼炸完之后，天上再接连开几朵（画面坐标）
export const FW10 = [[34.2, 300, 360, 260, 0], [34.42, 820, 300, 240, 1], [34.63, 560, 220, 300, 2], [34.84, 220, 620, 220, 3]];
export function s10(ctx, t) {
  const pan = 980 * ease((t - 31.3) / 1.7);
  nightRoof(ctx, t, pan);
  const S = SM, xbX = 430, k = S / 104, fs = S * DR;
  const potX = 610, potGy = GY + pan;
  const whisper = smooth(28.9, 29.2, t) * (1 - smooth(30.9, 31.2, t)), up = smooth(30.9, 31.3, t);
  const lean = lerp(-0.26 * whisper, 0.05, up) + M.duoBreeze(t) * 0.2;
  const soil = potSoil(potGy, fs), core = duoCore(potX, soil, fs, lean);
  glow(ctx, core[0], core[1], 140, '#ffd98a', 0.5);
  cutout(ctx, (c) => {
    xb(c, xbX, GY + pan, S, M.combine({ sit: 1, bodyDrop: 4, yaw: 0.3, armL: 0.3, armR: 0.3 }, up > 0.5 ? { lookY: -1, look: 0.3, eyes: 'sparkle', mouth: 'open', blush: 1.6 } : { look: 0.7, lookY: 0.2, eyes: 'happy', mouth: 'smile', blush: lerp(1.3, 2, whisper), blushLines: whisper > 0.5 }, idleO(t, 10)));
    neckRibbon(c, xbX, GY + pan, S, t, { drop: 4, wind: 0.5 });
    potDuo(c, potX, potGy, fs, { open: 1, lean });
  });
  const sk = (t - 33.65) / 0.14;
  if (sk > 0 && sk < 1.2) { const [lx, ly] = lanternAt(t, 0, pan, core); const x = lerp(-60, lx, clamp(sk)), y = lerp(ly - 160, ly, clamp(sk)); glow(ctx, x, y, 100, '#fff1c2', 1); ctx.strokeStyle = 'rgba(255,246,220,0.8)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 130, y - 44); ctx.lineTo(x, y); ctx.stroke(); }
  LAN.forEach((ln, i) => {
    if (t < charT(L.l9, i)) return;
    const [x, y, u] = lanternAt(t, i, pan, core);
    if (t < BURST_T(i)) lanternChar(ctx, x, y, lerp(34, ln.s, u), ln.ch, t, ln.ph, smooth(0, 0.15, u + 0.02));
    burst(ctx, x, y, t, BURST_T(i), FW_COLS[i], i === 0 ? 56 : 44, i === 0 ? 230 : 250, i === 0, 1.6, { col2: FW_COLS2[i], seed: i + 1 });
  });
  for (const [t0, x, y, R, i] of FW10) { launch(ctx, x, y, t, t0, FW_COLS[(i + 3) % 7]); burst(ctx, x, y, t, t0, FW_COLS[(i + 3) % 7], 48, R, false, 1.8, { col2: FW_COLS2[(i + 2) % 7], seed: 20 + i, willow: i === 2 }); }
  glowText(ctx, t, L.l10, { y: 1150, size: 90 });
}
// S11｜35.10–38.00 只停在绽放一刹那：背影放大、靠近画面中线
export const FW11 = Array.from({ length: 16 }, (_, i) => { const r = rng(500 + i); return { t0: 34.84 + i * 0.213, x: 150 + r() * 780, y: 220 + r() * 470, c: FW_COLS[i % 7], c2: FW_COLS2[(i + 3) % 7], R: 190 + r() * 140, willow: i % 5 === 2 }; });
export function s11(ctx, t) {
  nightRoof(ctx, t, 0, 300);
  for (const [i, f] of FW11.entries()) { launch(ctx, f.x, f.y, t, f.t0, f.c, 1250); burst(ctx, f.x, f.y, t, f.t0, f.c, 46, f.R, false, f.willow ? 2.2 : 1.8, { col2: f.c2, seed: 40 + i, willow: f.willow }); }
  // 烟花把楼群和天空映亮一点
  const flashA = FW11.reduce((m, f) => Math.max(m, 1 - smooth(0, 0.5, t - f.t0) * (t > f.t0 ? 1 : 0) - (t < f.t0 ? 1 : 0)), 0);
  if (flashA > 0) { ctx.fillStyle = `rgba(255,210,235,${0.06 * flashA})`; ctx.fillRect(0, 0, W, H); }
  const S = 540;
  cutout(ctx, (c) => {
    xb(c, 470, GY, S, { yaw: Math.PI, sit: 1, bodyDrop: 4, headTilt: 0.1 });
    neckRibbon(c, 470, GY, S, t, { drop: 4, yaw: Math.PI, wind: 0.5 });
    potDuo(c, 700, GY, S * DR, { open: 1, lean: -0.42 + M.duoBreeze(t) * 0.2 });
  });
  glowText(ctx, t, L.l11, { y: 800, size: 84 });
  const pre = smooth(37.96, 38.04, t) * 0.8;
  if (pre > 0) { ctx.fillStyle = 'rgba(255,253,246,' + pre + ')'; ctx.fillRect(0, 0, W, H); }
}
// S12｜38.00–42.30 我却已无法自拔
export let SNAP = null;
export function snap() {
  if (!SNAP) { SNAP = newCanvas(); const x = SNAP.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round'; const keep = lyricsOn(); setLyricsOn(false); s11(x, 37.95); setLyricsOn(keep); }
  return SNAP;
}
export const CROP = [0, 320, 1080, 1215];
export const GRAB = [740, 860];
export function s12(ctx, t) {
  const under = smooth(38.5, 38.95, t), bright = smooth(41.5, 42.3, t);
  ctx.fillStyle = '#1d2340'; ctx.fillRect(0, 0, W, H); stars(ctx, t, 40, 3, 1);
  withAlpha(ctx, under, () => deepSea(ctx, t, bright));
  const bob = Math.sin(t * 1.4) * 14, gy = 1500 + bob, S = SM;
  const reach = smooth(39.8, 40.17, t), grab = smooth(41.3, 41.44, t);
  const tw = Math.sin((t - 40) * 3.2) * 0.25 * (1 - grab);
  const [hx, hy] = handR(540, gy, S, lerp(0.6, 2.55 + tw, reach));
  const tp = [lerp(GRAB[0], hx, grab), lerp(GRAB[1] + Math.sin(t) * 10, hy, grab)];
  withAlpha(ctx, under, () => {
    glow(ctx, tp[0], tp[1], 150, '#ffd6de', 0.6);
    puzzlePiece(ctx, tp[0], tp[1], 100, '#f4a3b4', t * 0.3 * (1 - grab), [1, -1, 1, -1], 4);
    cutout(ctx, (c) => {
      xb(c, 540, gy, S, M.combine({ armR: lerp(0.6, 2.55 + tw, reach), armL: lerp(0.8, 1.6, reach), lookY: -1, look: 0.5, eyes: grab > 0.5 ? 'sparkle' : 'teary', mouth: grab > 0.5 ? 'o' : 'small', blush: 1.2, tilt: 0.05 }, idleO(t, 12)));
      neckRibbon(c, 540, gy, S, t, { wind: 0.8, up: 1 });
    });
  });
  const a = ease((t - 38.08) / 0.42), s = ease((t - 39.0) / 1.6);
  const pw = lerp(lerp(CROP[2], 760, a), 560, s);
  const m0 = CROP[2] * 0.06 / 0.88, cy0 = CROP[1] - m0 + (CROP[3] + m0 + CROP[2] * 0.24) / 2; // 满屏时照片正好盖在原画面上
  const cx = lerp(540, 380, s), cy = lerp(lerp(cy0, 860, a), 3100, easeIn(s));
  polaroid(ctx, snap(), CROP, cx, cy, pw, lerp(0, -0.12, a) + s * -0.6, smooth(38.15, 38.55, t));
  lyricCards(ctx, t, L.l12, { y: 250, bob: 8, seed: 12 });
  const fl = 0.8 * (1 - smooth(38.04, 38.24, t));
  if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${fl})`; ctx.fillRect(0, 0, W, H); }
  if (bright > 0) { ctx.fillStyle = `rgba(255,255,252,${0.45 * Math.pow(bright, 1.4)})`; ctx.fillRect(0, 0, W, H); }
}
// S13｜42.30–44.65 我们的爱总有时差：上白天（朵，放大）/ 下黑夜（小白）；中缝是一个大拼图凸起
export const SEAM = 1000;
export function seamEdge(p) { p.lineTo(-20, SEAM); edge(p, -20, SEAM, 540, SEAM, 1); edge(p, 540, SEAM, W + 20, SEAM, -1); }
export function half13(side) {
  const p = new Path2D();
  if (side < 0) { p.moveTo(W + 20, -20); p.lineTo(-20, -20); } else { p.moveTo(W + 20, H + 20); p.lineTo(-20, H + 20); }
  seamEdge(p); p.closePath(); return p;
}
export function s13(ctx, t) {
  const S = 460, fs = 300, dayGy = 950, nightGy = 1560;
  ctx.save(); ctx.clip(half13(-1));
  sky(ctx, ['#bfe2f5', '#e6f2ef'], 0, SEAM); sun(ctx, 150, 430, 64, t, false); cloudV(ctx, 300, 560, 250); cloudV(ctx, 930, 420, 190);
  clock(ctx, 860, 640, 120, t * 2.1, t * 12.6);
  const gr = new Path2D(); gr.moveTo(-20, 880); gr.quadraticCurveTo(540, 840, W + 20, 885); gr.lineTo(W + 20, SEAM + 200); gr.lineTo(-20, SEAM + 200); gr.closePath();
  ctx.fillStyle = '#a9d38a'; ctx.fill(gr); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(gr);
  const reachK = smooth(42.45, 42.72, t);
  cutout(ctx, (c) => potDuo(c, 600, dayGy, fs, { open: 1, lean: -0.12 * reachK + M.duoBreeze(t) * 0.3, reach: { side: -1, ang: 1.7, len: 2.2, k: reachK } }));
  ctx.restore();
  ctx.save(); ctx.clip(half13(1));
  sky(ctx, ['#26304f', '#1f2744', '#2a2f52'], SEAM, H); stars(ctx, t, 80, 14, 1);
  moon(ctx, 190, 1210, 52);
  clock(ctx, 870, 1330, 120, -t * 1.3 + 2, t * 7.7 + 1);
  hillsV(ctx, [[1520, '#4f4268', 25, 0.008, 2], [1560, '#3f3657', 18, 0.011, 4]]);
  const up = smooth(43.3, 43.57, t);
  cutout(ctx, (c) => { xb(c, 520, nightGy, S, M.combine({ armR: lerp(0.5, 2.8, up), yaw: -0.15, lookY: -1, look: 0.4, eyes: 'open', mouth: 'small', blush: 1.1 }, idleO(t, 14))); neckRibbon(c, 520, nightGy, S, t, { wind: 0.5 }); });
  ctx.restore();
  const sm = new Path2D(); sm.moveTo(-20, SEAM); edge(sm, -20, SEAM, 540, SEAM, 1); edge(sm, 540, SEAM, W + 20, SEAM, -1);
  ctx.lineWidth = 14; ctx.strokeStyle = '#f7f3ea'; ctx.stroke(sm); ctx.lineWidth = 4; ctx.strokeStyle = PAL.ink; ctx.stroke(sm);
  lyricCards(ctx, t, L.l13, { seed: 13, sizes: { 6: 1.4, 7: 1.4 }, place: (j) => (j === 6 ? [330, 760] : j === 7 ? [810, 1150] : [540 + (j - 2.5) * 92, 250]) });
  const wf = 0.3 * (1 - smooth(42.3, 42.75, t));
  if (wf > 0) { ctx.fillStyle = `rgba(255,255,252,${wf})`; ctx.fillRect(0, 0, W, H); }
}
// S14｜44.65–48.60 也为你骗自己放下：推近幅度减小；丝带是一条宽而短的纸带
export function s14(ctx, t) {
  sky(ctx, ['#7a6898', '#a57fa8', '#d99ab0', '#efb7a8'], 0, 1380);
  for (const [x, y, w] of [[210, 620, 300], [830, 500, 260], [620, 840, 220]]) cloudV(ctx, x + Math.sin(t * 0.4 + x) * 12, y, w, '#e7a9c0');
  hillsV(ctx, [[1270, '#6a5a8c', 45, 0.005, 2], [1360, '#58497a', 35, 0.008, 4], [1450, '#4c5a4c', 18, 0.011, 1]]);
  const S = 460, gy = 1480, x0 = 540;
  const zk = smooth(45.4, 45.71, t) - smooth(46.6, 46.98, t), z = 1 + 1.0 * zk;
  const hc = headC(x0, gy, S);
  const walk = clamp((t - 47.84) / 1.4), wk = M.walk(t, 0.56, 0);
  const x = x0 - 520 * (walk < 0.25 ? 2 * walk * walk : walk - 0.125) / 0.875; // 起步缓入，之后匀速走
  const release = clamp((t - 47.41) / 1.0), untie = smooth(44.95, 45.28, t);
  const armR = lerp(lerp(0.6, 1.35, untie), 0.6, smooth(47.41, 47.75, t)); // 松手后手臂慢慢放下
  const wv = M.wave(t, 1.8);
  const o = walk > 0 ? M.combine(wk.o, { yaw: -1.15 * smooth(0, 0.3, walk), stride: -wk.o.stride, mouth: 'small', blush: 1.1 }) : exprTrack(t, [
    [0, { armR, look: 0.6, lookY: 0.6, mouth: 'small', blush: 1.1 }],
    [45.71, { armR, eyes: 'closed', mouth: 'smile', blush: 1.4 }],
    [46.56, { armR, eyes: 'teary', lid: -1, mouth: 'wavy', fx: ['tearDrop'], blush: 1.3 }],
    [47.45, M.combine(wv, { eyes: 'teary', mouth: 'small', blush: 1.2, look: 0.6, lookY: -0.4 })]], 0.15);
  cam(ctx, z, hc[0], hc[1] + 120, lerp(hc[0], 540, zk), lerp(hc[1] + 120, 1100, zk), () => {
    cutout(ctx, (c) => {
      xb(c, x, gy - (walk > 0 ? wk.lift * S / 104 : 0), S, M.combine(o, idleO(t, 15)));
      neckRibbon(c, x, gy, S, t, { a: 1 - untie });
    });
    if (untie > 0 && release < 1) {
      const [hx, hy] = handR(x0, gy, S, 1.35), pts = [];
      const fx = easeIn(release) * 900, fy = -easeIn(release) * 1100;
      const len = lerp(50, 170, untie);
      for (let i = 0; i <= 8; i++) { const s = i / 8; pts.push([hx + fx * (0.3 + s * 0.7) + s * len, hy + fy * (0.3 + s * 0.7) - s * 20 + Math.sin(t * 7 - s * 5) * 16 * s]); }
      freeRibbon(ctx, pts, 34);
    }
  });
  const blow = (j, tt) => { if (j < 6) return null; const u = tt - 47.95 - (j - 6) * 0.1; if (u <= 0) return null; return { dx: u * 900, dy: -u * 380 + Math.sin(u * 8) * 30, rot: u * 5, a: 1 - smooth(0.5, 0.9, u) }; };
  lyricCards(ctx, t, L.l14, { y: 250, seed: 14, exit: blow });
}
// S15｜48.60–53.70 爱炙热的你 却忘了爱自己：朵放大到小白的 0.5 倍；心形拼图嵌入时推近
export const S15 = { xd: 720, xb: 350 };
export const FS15 = SM * 0.5;
export let RIB15 = null;
export function ribPath15() {
  if (RIB15) return RIB15;
  const soil = potSoil(GY, FS15), st = [S15.xd + 1, soil - FS15 * 0.24];
  const ctrl = [[-260, 470], [20, 610], [260, 560], [440, 700], [560, 930], [600, 1090]];
  const N = 16, turns = 1.25;
  for (let i = 1; i <= N; i++) { const u = i / N, a = Math.PI * 1.1 + u * turns * TAU, R = 150 * Math.pow(1 - u, 0.85); ctrl.push([st[0] + Math.cos(a) * R, st[1] - 70 * (1 - u) + Math.sin(a) * R * 0.36]); }
  return (RIB15 = splinePath(ctrl, 14));
}
export function s15(ctx, t, lyrA = 1) {
  const zk = pushK(t, 52.4, 52.72, 53.2, 53.55);
  const soil = potSoil(GY, FS15);
  cam(ctx, 1 + 0.4 * zk, S15.xd - 60, soil - 120, S15.xd - 60, soil - 120, () => {
    sunset(ctx, t);
    const heal = smooth(52.95, 53.3, t), tieA = smooth(50.6, 50.82, t);
    const wilt = lerp(lerp(0.9, 0.72, smooth(50.6, 51.0, t)), 0, heal);
    const lean = heal > 0.5 ? M.duoSway(t, BPM / 2, BEAT0, 0.1) : 0;
    const core = duoCore(S15.xd, soil, FS15, lean, wilt);
    if (heal > 0) glow(ctx, core[0], core[1], 300, '#ffe3b0', heal);
    const wu = clamp((t - 51.24) / 0.85), x = lerp(-160, S15.xb, ease(wu)), wk = M.walk(t, 0.5, 0);
    const walking = wu > 0 && wu < 1, S = SM, k = S / 104;
    // 走进来 → 站定转向朵（转身用 0.25 秒过渡，不再一下子转过去）→ 惊讶 → 开心
    const o = walking ? M.combine(wk.o, { hands: CUP, mouth: 'small', blush: 1.2 }) : exprTrack(t, [
      [0, { hands: CUP, yaw: lerp(1.15, 0.3, smooth(52.0, 52.3, t)), look: 0.8, lookY: 0.4, mouth: 'smile', blush: 1.3 }],
      [52.4, { hands: CUP, yaw: 0.3, look: 0.8, eyes: 'wide', mouth: 'o', blush: 1.4 }],
      [52.95, M.combine({ hands: CUP, yaw: 0.25, eyes: 'happy', mouth: 'open', blush: 1.7 }, M.beatNod(t, BPM / 2, BEAT0, 0.6))]], 0.14);
    cutout(ctx, (c) => {
      potDuo(c, S15.xd, GY, FS15, { open: 1, wilt, lean }, { stemBow: tieA, t });
      if (wu > 0) xb(c, x, GY - (walking ? wk.lift * k : 0), S, M.combine(o, idleO(t, 16)));
    });
    if (wu > 0) jar(ctx, x + 4, GY - 16 * k, S * 0.42, 10, t > 52.4 ? lerp(0.9, 0.4, smooth(52.4, 52.8, t)) : 0.9, t);
    // 丝带头沿曲线前进：开头带一点初速度、结尾缓缓收住；越接近花茎越短，像一圈圈绕上去
    if (t > 48.7 && tieA < 1) {
      const P = ribPath15(), u = clamp((t - 48.7) / 2.12);
      const hd = P.L * ((1 - Math.pow(1 - u, 2.2)) * 0.15 + smooth(0, 1, u) * 0.85), len = 380 * (1 - smooth(P.L - 420, P.L, hd)) + 20;
      withAlpha(ctx, 1 - tieA, () => ribbonAlong(ctx, P, hd, len, 30, t));
    }
    const jt = [S15.xb + 4, GY - 16 * k - S * 0.42 * 0.6], mid = [(jt[0] + core[0]) / 2, Math.min(jt[1], core[1]) - 120];
    const gather = clamp((t - 52.4) / 0.33), into = clamp((t - 52.75) / 0.2);
    if (gather > 0 && into < 1) {
      for (let i = 0; i < 8; i++) { if (gather >= 1) break; const r = rng(600 + i), e = ease(gather); const x0 = jt[0] + (r() - 0.5) * 70, y0 = jt[1] + (r() - 0.5) * 70; const px = lerp(x0, mid[0], e) + Math.sin(e * Math.PI) * (r() - 0.5) * 220, py = lerp(y0, mid[1], e) - Math.sin(e * Math.PI) * 130; glow(ctx, px, py, 46, '#ffe08a', 1); }
      if (gather > 0.7) { const e = ease(into), hx = lerp(mid[0], core[0], e), hy = lerp(mid[1], core[1], e), s = lerp(60, 24, e); withAlpha(ctx, smooth(0.7, 1, gather), () => { glow(ctx, hx, hy, 140, '#ffe08a', 1); heart(ctx, hx, hy, s, '#f7cf5a', 4); ctx.strokeStyle = rgba(PAL.ink, 0.5); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(hx, hy - s * 0.4); ctx.lineTo(hx - s * 0.1, hy); ctx.lineTo(hx + s * 0.1, hy + s * 0.12); ctx.lineTo(hx, hy + s * 0.42); ctx.stroke(); }); }
    }
    if (heal > 0) sparkles(ctx, t, core[0], core[1], 220, 12, 41);
  });
  brushText(ctx, t, L.l15a, { y: 270, size: 124, col: '#c8343c', a: lyrA });
  lyricCards(ctx, t, L.l15b, { y: 380, hi: [3, 4, 5], seed: 15, alpha: lyrA });
}
// S16｜53.62–56.04 片名卡：片名放大、毛笔粗字，印章淡一些
export function s16(ctx, t) {
  sky(ctx, ['#f1e9db', '#ece2d1', '#e6dac6']);
  const [cv, x] = off('board'); s15(x, t, 1 - smooth(53.62, 53.95, t));
  const u = ease((t - 53.80) / 0.43), lineA = smooth(53.62, 53.8, t);
  puzzleBoard(ctx, cv, u, { lineA, w1: 640, y1: 150, cols: 5, seed: 23 });
  const kk = clamp((t - L.title.t0) / (L.title.t1 - L.title.t0));
  const tw = handText(ctx, L.title.text, 480, 1470, 100, kk, PAL.ink, 0, true) ?? 0;
  const sp = clamp((t - 55.08) / 0.2);
  seal(ctx, 480 + tw / 2 + 56, 1474, sp);
  const f = smooth(55.5, DURATION, t);
  if (f > 0) { ctx.fillStyle = `rgba(239,230,216,${f})`; ctx.fillRect(0, 0, W, H); }
}
