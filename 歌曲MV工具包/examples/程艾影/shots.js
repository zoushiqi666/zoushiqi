// 《程艾影》歌词 MV · 小白与朵 · v2 —— 新镜头（依据：导演方案-v2.md）
// 成片 0 秒 = 原曲 41.307 秒（一个拍点）；76 BPM，每拍 0.789 秒；小节强拍在 0.79 + 3.158 × n
// 前半段（C1–C3）直接复用 v1 的镜头（shots-v1.js / mv-v1.js），v1 时间 = v2 时间 + SHIFT
// 歌词不画在镜头里，统一由 mv.js 的字卡层按逐字对齐的时间画（lyrics-v2.js）
// ---- 自动 import 开始（tools/auto-import.cjs 生成，不要手改）----
import { W, H } from '../../lib/core/stage.js';
import { withAlpha, cam, ease, TAU, easeIn, clamp, lerp, smooth, rng, rgba, mix } from '../../lib/core/util.js';
import { PAL } from '../../lib/core/common.js';
import { beatGrid } from '../../lib/rhythm/beat.js';
import { glow, stars, sparkles } from '../../lib/effects/paint.js';
import { sky, sun, moon, rainLines, hillsV, seaV, INK } from '../../lib/scenes/elements.js';
import { exprTrack, xb, idleO, CUP } from '../../lib/characters/pose.js';
import { cutout } from '../../lib/characters/layer.js';
import { potDuo } from '../../lib/characters/duo-pot.js';
import { setLyricsOn, brushText, handText, seal, KAI } from '../../lib/lyrics/cards.js';
import * as M from '../../lib/characters/motion.js';
// ---- 自动 import 结束 ----
import { s01 as v1s01, s03 as v1s03, mapScene, SH, WH, ship, candyWrapper, shanghaiStreet, fillStroke, stroke, routeAt, flock, bird } from './shots-v4a.js';

export const SHIFT = 5.527;
export const GRID = beatGrid(76, 0), BPM = GRID.bpm, BEAT0 = 0;
export const B2 = (k) => GRID.at(k);
export const DURATION = +B2(156).toFixed(3); // 123.158
const INKC = PAL.ink;

// ---------- 通用 ----------
function overlay(ctx, mode, col, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// 回忆色：暖棕 + 四周柔光（梦）
export function memoryTone(ctx, k) {
  if (k <= 0) return;
  overlay(ctx, 'multiply', '#F2D7AE', 0.55 * k);
  ctx.save(); ctx.globalAlpha = k;
  const g = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.22, W / 2, H * 0.55, H * 0.7);
  g.addColorStop(0, 'rgba(255,244,222,0)'); g.addColorStop(1, 'rgba(255,240,214,0.75)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// 皱信：米白信封，有折痕，封口贴着红白糖纸
export function letter(ctx, x, y, s, rot = 0, flat = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, 1 - 0.62 * flat);
  const w = s, h = s * 0.66, p = new Path2D();
  p.moveTo(-w / 2, -h / 2); p.lineTo(-w * 0.1, -h / 2 + 3); p.lineTo(w / 2, -h / 2); p.lineTo(w / 2 - 3, h * 0.1); p.lineTo(w / 2, h / 2); p.lineTo(-w / 2 + 4, h / 2 - 2); p.lineTo(-w / 2, h * 0.05); p.closePath();
  fillStroke(ctx, p, '#F7EEDC', Math.max(2, s * 0.025));
  ctx.strokeStyle = rgba(INKC, 0.35); ctx.lineWidth = Math.max(1.5, s * 0.015);
  ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(0, h * 0.08); ctx.lineTo(w / 2, -h / 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-w * 0.3, h * 0.42); ctx.lineTo(-w * 0.12, h * 0.2); ctx.lineTo(w * 0.05, h * 0.4); ctx.stroke(); // 折皱
  candyWrapper(ctx, 0, h * 0.06, s * 0.1);
  ctx.restore();
}


// 缓慢推近（只缩放，不晃）：在 fn 里画的东西以 (fx,fy) 为中心放大 z 倍
function push(ctx, z, fx, fy, fn) { ctx.save(); ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy); fn(); ctx.restore(); }
// 窗台上的小油灯：玻璃罩、火苗闪烁、墙上一圈暖光
function oilLamp(ctx, t, x, y, k) {
  if (k > 0) glow(ctx, x, y - 70, 260, '#FFC874', 0.55 * k * (0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 5.3)));
  const base = new Path2D(); base.ellipse(x, y - 14, 46, 14, 0, 0, TAU); base.rect(x - 46, y - 14, 92, 14); fillStroke(ctx, base, '#8A6A4A', 3.5);
  const body = new Path2D(); body.ellipse(x, y - 40, 38, 26, 0, 0, TAU); fillStroke(ctx, body, '#C9A27A', 3.5);
  if (k > 0) { const f = 1 + 0.12 * Math.sin(t * 13) + 0.08 * Math.sin(t * 7.7); withAlpha(ctx, k, () => { ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.moveTo(x, y - 112 * f); ctx.quadraticCurveTo(x + 13, y - 84, x, y - 70); ctx.quadraticCurveTo(x - 13, y - 84, x, y - 112 * f); ctx.fill(); ctx.fillStyle = '#FF9A4A'; ctx.beginPath(); ctx.ellipse(x, y - 80, 5, 9, 0, 0, TAU); ctx.fill(); }); }
  ctx.save(); ctx.globalAlpha = 0.5; const gl = new Path2D(); gl.moveTo(x - 22, y - 64); gl.quadraticCurveTo(x - 34, y - 100, x - 16, y - 136); gl.lineTo(x + 16, y - 136); gl.quadraticCurveTo(x + 34, y - 100, x + 22, y - 64); gl.closePath(); ctx.fillStyle = 'rgba(235,245,255,0.35)'; ctx.fill(gl); ctx.restore();
  stroke(ctx, (() => { const g = new Path2D(); g.moveTo(x - 22, y - 64); g.quadraticCurveTo(x - 34, y - 100, x - 16, y - 136); g.lineTo(x + 16, y - 136); g.quadraticCurveTo(x + 34, y - 100, x + 22, y - 64); return g; })(), 3, 0.6);
}
// 窗台上溅起的雨点（窗开着时）
function sillSplash(ctx, t, k) {
  if (k <= 0) return; const r = rng(55);
  ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = 'rgba(225,235,250,0.85)'; ctx.lineWidth = 2.5;
  for (let i = 0; i < 14; i++) { const x = WX0 + 40 + r() * (WX1 - WX0 - 80), ph = r(), u = (t * 2.2 + ph) % 1; ctx.globalAlpha = k * (1 - u); ctx.beginPath(); ctx.ellipse(x, SILL + 4, 6 + u * 22, 3 + u * 6, 0, Math.PI, TAU); ctx.stroke(); }
  ctx.restore();
}


// 风铃：窗开着时摇得更厉害
function windChime(ctx, x, y, t, amp) {
  const sw = Math.sin(t * 2.3) * 0.08 * amp;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  ctx.strokeStyle = rgba(INKC, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.stroke();
  const top = new Path2D(); top.moveTo(-30, 52); top.quadraticCurveTo(0, 26, 30, 52); top.closePath(); fillStroke(ctx, top, '#C9A27A', 2.5);
  for (let i = 0; i < 4; i++) { const dx = -21 + i * 14, a = Math.sin(t * 4.1 + i) * 0.15 * amp; ctx.save(); ctx.translate(dx, 52); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30 + i % 2 * 12); ctx.stroke(); const tb = new Path2D(); tb.rect(-4, 30 + i % 2 * 12, 8, 34); fillStroke(ctx, tb, '#D9E2E8', 2); ctx.restore(); }
  ctx.save(); ctx.translate(0, 52); ctx.rotate(Math.sin(t * 2.9) * 0.2 * amp); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 110); ctx.stroke(); const pp = new Path2D(); pp.rect(-14, 110, 28, 40); fillStroke(ctx, pp, '#F2B8A8', 2); ctx.restore();
  ctx.restore();
}
// 一束倒挂的干花
function driedFlowers(ctx, x, y) {
  ctx.strokeStyle = rgba(INKC, 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30); ctx.stroke();
  ctx.strokeStyle = '#8C9A6A'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.16; ctx.beginPath(); ctx.moveTo(x, y + 34); ctx.lineTo(x + Math.sin(a) * 90, y + 34 + Math.cos(a) * 90); ctx.stroke(); }
  const r = rng(7); for (let i = 0; i < 12; i++) { const a = (r() - 0.5) * 0.9, d = 70 + r() * 30; ctx.fillStyle = ['#E8B8C4', '#E8D58A', '#C9A6D8'][i % 3]; ctx.beginPath(); ctx.arc(x + Math.sin(a) * d, y + 34 + Math.cos(a) * d, 7, 0, TAU); ctx.fill(); }
  const tie = new Path2D(); tie.rect(x - 10, y + 30, 20, 10); fillStroke(ctx, tie, '#C8473D', 2);
}
// 墙上的日历
function calendar(ctx, x, y, night) {
  const p = new Path2D(); p.rect(x - 70, y, 140, 160); fillStroke(ctx, p, mix('#F7F1E4', '#9AA2B8', night), 3);
  ctx.fillStyle = mix('#C8473D', '#7A4A5A', night); ctx.fillRect(x - 70, y, 140, 40);
  ctx.font = `bold 72px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = mix('#3A2A22', '#2A2A3A', night); ctx.fillText('廿', x, y + 100);
  ctx.font = `26px ${KAI}`; ctx.fillStyle = '#F7F1E4'; ctx.fillText('腊月', x, y + 21);
}

// ---------- 江边小屋的窗台（C4 离别 / C5、C7 雨夜） ----------
const WX0 = 110, WX1 = 970, WY0 = 300, WY1 = 1480, MIDX = 540, SILL = 1480, FLOOR = 1830;
export const DUO = { x: 760, fs: 330 };
function windowRoom(ctx, t, { outside, night = 0, curtain = 1, openK = 0, glassRain = 0, sway = 0, lamp = 0, splash = 0 }) {
  // 1 窗外
  ctx.save(); ctx.beginPath(); ctx.rect(WX0, WY0, WX1 - WX0, WY1 - WY0); ctx.clip(); outside(ctx, t);
  // 2 玻璃（两扇，openK 打开时向两边转开）
  if (openK < 1) {
    for (const [a, b, hinge] of [[WX0, MIDX, WX0], [MIDX, WX1, WX1]]) {
      const sx = Math.cos(openK * Math.PI / 2);
      ctx.save(); ctx.translate(hinge, 0); ctx.scale(sx, 1); ctx.translate(-hinge, 0);
      ctx.fillStyle = `rgba(200,220,240,${0.1 + night * 0.06})`; ctx.fillRect(a, WY0, b - a, WY1 - WY0);
      if (glassRain > 0) { const r = rng(a | 0); ctx.strokeStyle = `rgba(230,240,255,${0.45 * glassRain})`; ctx.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = a + r() * (b - a), sp = 60 + r() * 120, y0 = WY0 + ((r() * 1200 + t * sp) % (WY1 - WY0)); ctx.beginPath(); ctx.moveTo(x, y0); ctx.quadraticCurveTo(x + 4, y0 + 30, x - 2, y0 + 60 + r() * 50); ctx.stroke(); ctx.fillStyle = `rgba(235,245,255,${0.55 * glassRain})`; ctx.beginPath(); ctx.arc(x - 2, y0 + 62, 4, 0, TAU); ctx.fill(); } }
      ctx.strokeStyle = '#6E5238'; ctx.lineWidth = 14; ctx.strokeRect(a + 7, WY0 + 7, b - a - 14, WY1 - WY0 - 14);
      ctx.beginPath(); ctx.moveTo(a, (WY0 + WY1) / 2); ctx.lineTo(b, (WY0 + WY1) / 2); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
  // 3 墙（挖出窗洞）
  const wall = new Path2D(); wall.rect(-20, -20, W + 40, H + 40); wall.rect(WX0, WY0, WX1 - WX0, WY1 - WY0);
  ctx.fillStyle = mix('#E3CDA8', '#4E5A72', night); ctx.fill(wall, 'evenodd');
  // 4 窗框
  ctx.strokeStyle = '#7A5A3E'; ctx.lineWidth = 30; ctx.strokeRect(WX0 - 15, WY0 - 15, WX1 - WX0 + 30, WY1 - WY0 + 30);
  ctx.lineWidth = 4; ctx.strokeStyle = rgba(INKC, INK); ctx.strokeRect(WX0 - 30, WY0 - 30, WX1 - WX0 + 60, WY1 - WY0 + 60); ctx.strokeRect(WX0, WY0, WX1 - WX0, WY1 - WY0);
  // 5 窗帘（curtain 0 = 左帘拉上遮住大半，1 = 拉开到两边）
  const rod = WY0 - 60;
  ctx.fillStyle = '#6E5238'; ctx.fillRect(WX0 - 70, rod - 10, WX1 - WX0 + 140, 18);
  const panel = (x0, x1, side) => {
    const p = new Path2D(), sw = sway * 40 * side;
    p.moveTo(x0, rod); p.lineTo(x1, rod); p.quadraticCurveTo(x1 + sw * 0.5, (rod + WY1) / 2, x1 + sw, WY1 + 40); p.lineTo(x0, WY1 + 40); p.closePath();
    fillStroke(ctx, p, mix('#EAD7B6', '#8C93A8', night), 4);
    ctx.strokeStyle = rgba(INKC, 0.25); ctx.lineWidth = 3;
    for (let i = 1; i < 4; i++) { const x = lerp(x0, x1, i / 4); ctx.beginPath(); ctx.moveTo(x, rod + 10); ctx.quadraticCurveTo(x + sw * 0.3, (rod + WY1) / 2, x + sw * 0.6, WY1 + 30); ctx.stroke(); }
  };
  const lw = lerp(560, 90, curtain);
  panel(WX0 - 60, WX0 - 60 + lw, 1);
  panel(WX1 + 60 - 90, WX1 + 60, -1);
  // 6 窗台 + 地板
  const sl = new Path2D(); sl.rect(60, SILL, W - 120, 50); fillStroke(ctx, sl, mix('#B98A5A', '#5E5A6E', night * 0.8), 4.5);
  const fr = new Path2D(); fr.rect(80, SILL + 50, W - 160, 40); fillStroke(ctx, fr, mix('#A27848', '#4E4A60', night * 0.8), 4);
  const fl = new Path2D(); fl.rect(-20, FLOOR, W + 40, H - FLOOR + 20); fillStroke(ctx, fl, mix('#9C7B5C', '#3E4258', night * 0.8), 4);
  oilLamp(ctx, t, 250, SILL, lamp);
  sillSplash(ctx, t, splash);
  windChime(ctx, 880, WY0 - 50, t, 1 + 3 * openK);
  driedFlowers(ctx, 190, WY0 - 50);
  calendar(ctx, 170, 1630, night);
}
// 窗外：黄昏 → 夜的江面、码头、轮船
function riverOutside(ctx, t, { k = 0, shipX = 300, shipS = 130, tiny = null, moonK = 0, rain = 0, wetMoon = 0 }) {
  sky(ctx, [mix('#F2B36A', '#1E2A4A', k), mix('#F7D28E', '#2E3F6B', k), mix('#F9E3B8', '#4A5A86', k)], WY0, 1080);
  if (k < 0.9) glow(ctx, 250, 1060, 380, '#FFD98A', 0.9 * (1 - k));
  if (k > 0.3) withAlpha(ctx, smooth(0.3, 0.8, k), () => stars(ctx, t, 50, 17, 0.5));
  if (moonK > 0) {
    const my = lerp(1080, 640, ease(moonK));
    withAlpha(ctx, smooth(0, 0.3, moonK), () => {
      if (wetMoon > 0) { for (let i = 3; i >= 1; i--) glow(ctx, 760, my, 60 + i * 70 * wetMoon, '#DDE6F2', 0.25 * wetMoon); }
      moon(ctx, 760, my, 46);
      if (wetMoon > 0) { ctx.save(); ctx.globalAlpha = 0.35 * wetMoon; ctx.fillStyle = '#C9D4E6'; ctx.beginPath(); ctx.arc(760, my, 58, 0, TAU); ctx.fill(); ctx.restore(); }
    });
  }
  hillsV(ctx, [[1040, mix('#B98A6A', '#323D63', k), 30, 0.006, 2]], 0);
  seaV(ctx, t, 1090, [mix('#D9A878', '#34446E', k), mix('#C99A70', '#2E3D66', k), mix('#E2B888', '#3A4C78', k)], 8);
  // 码头（左边）
  const pier = new Path2D(); pier.rect(WX0 - 20, 1150, 380, 26); fillStroke(ctx, pier, mix('#9C6B45', '#4A4458', k), 3.5);
  for (const x of [140, 240, 340, 440]) { const p = new Path2D(); p.rect(x - 6, 1176, 12, 120); fillStroke(ctx, p, mix('#7A5236', '#3A3648', k), 3); }
  glow(ctx, 450, 1110, 50, '#FFD98A', 0.4 + 0.5 * k); const lp = new Path2D(); lp.rect(445, 1100, 10, 50); fillStroke(ctx, lp, '#5E3F2A', 2.5);
  if (shipS > 0) ship(ctx, shipX, 1150, shipS, t);
  if (tiny) { const [x, y, o] = tiny; xb(ctx, x, y, 64, o); }
  if (k < 0.7) { flock(ctx, t, 54.0, 61.0, [1000, 700], [100, 560], 3, 14, 21, '#F7F2E8'); flock(ctx, t, 61.5, 68.0, [150, 640], [1000, 480], 2, 12, 23, '#F0EADF'); }
  if (rain > 0) rainLines(ctx, t, rain, 7, 110, 'rgba(220,230,245,0.6)');
}

// ---------- C4｜52.89–70.26｜抵达（静止地图）与离别（窗台）----------
// 静音时的地图：红线已经连到武汉；独奏进来时武汉红点亮起
export function c4map(ctx, t) {
  mapScene(ctx, t, { route: 1, shLit: 1, whLit: smooth(52.5, 53.3, t) });
}
export function c4window(ctx, t) {
  const k = smooth(54.5, 69.6, t);
  // 小船：65.5 起离岸，越走越小
  const dep = clamp((t - 65.5) / 4.8), shipX = lerp(300, 120, ease(dep)), shipS = lerp(130, 70, dep);
  // 窗外的小小白：62.5 走上码头 → 63.95 上船 → 64.3–66.8 在甲板上挥手
  let tiny = null;
  if (t > 62.5 && t < 63.95) { const u = (t - 62.5) / 1.45, wk = M.walk(t, 0.6, 0); tiny = [lerp(450, 330, u), 1150 - wk.lift * 0.6, M.combine(wk.o, { yaw: -1.15 })]; }
  else if (t >= 64.3 && t < 69.0) tiny = [shipX - 50 * shipS / 130, 1150 - 28 * shipS / 100, M.combine({ yaw: 0.2, eyes: 'happy', mouth: 'smile' }, t < 66.8 ? M.wave(t, 1.1) : {})];
  const outside = (c, tt) => riverOutside(c, tt, { k, shipX, shipS, tiny, moonK: smooth(67.1, 70.3, t) });
  ctx.save(); const z4 = lerp(1, 1.06, ease(clamp((t - 53.7) / 16))); ctx.translate(640, 1300); ctx.scale(z4, z4); ctx.translate(-640, -1300);
  windowRoom(ctx, t, { outside, night: k * 0.75, curtain: 1, lamp: smooth(64.5, 66.5, t) });
  // 朵：伸叶子挽留，再收回
  const reachK = smooth(63.95, 64.6, t) * (1 - smooth(65.9, 66.7, t));
  const lean = lerp(0, -0.22, reachK) + M.duoBreeze(t) * 0.5;
  // 屋里的小白：看江 → 57.63 转向朵、点头 → 58.4 摸陶盆边的糖纸 → 60.0 回头笑（含泪）→ 60.79 向左走出画面
  const out = clamp((t - 60.79) / 1.6), walking = out > 0 && out < 1;
  const xbx = lerp(330, -260, ease(out)), wk = M.walk(t, 0.66, 0);
  const o = walking ? M.combine(wk.o, { mouth: 'smile', blush: 1.3, eyes: 'teary' }) : exprTrack(t, [
    [0, { yaw: Math.PI, headTilt: 0.04 }],
    [B2(73), { yaw: 0.75, look: 0.9, lookY: -0.1, eyes: 'open', mouth: 'small', blush: 1.3 }],
    [B2(73) + 0.6, M.combine({ yaw: 0.75, look: 0.9, eyes: 'happy', mouth: 'smile', blush: 1.5 }, M.beatNod(t, BPM, 0, 0.8))],
    [58.4, { yaw: 0.6, look: 0.9, eyes: 'happy', mouth: 'smile', blush: 1.6, armR: 1.6 }],
    [59.4, { yaw: 0.6, look: 0.8, eyes: 'happy', mouth: 'smile', blush: 1.6, armR: 0.6 }],
    [60.0, { yaw: 0, look: 0, eyes: 'teary', mouth: 'smile', blush: 1.6 }],
  ], 0.16);
  cutout(ctx, (c) => {
    potDuo(c, DUO.x, SILL, DUO.fs, { open: 1, lean, reach: { side: -1, ang: -2.5, len: 1.9, k: reachK } }, { t });
    candyWrapper(c, DUO.x - DUO.fs * 0.16, SILL - DUO.fs * 0.3, DUO.fs * 0.1);
    if (out < 1) {
      if (walking) { c.save(); c.translate(2 * xbx, 0); c.scale(-1, 1); xb(c, xbx, FLOOR - wk.lift * 6, 620, M.combine(o, idleO(t, 21))); c.restore(); }
      else xb(c, xbx, FLOOR, 620, M.combine(o, idleO(t, 21)));
    }
  });
  ctx.restore();
}

// ---------- C5｜70.26–86.84｜独守与回望 ----------
export function c5window(ctx, t, glowCore = 0) {
  const outside = (c, tt) => riverOutside(c, tt, { k: 1, shipS: 0, moonK: 1, rain: 1, wetMoon: 0.4 + 0.6 * smooth(74.4, 75.6, t) * (1 - smooth(77.0, 78.0, t)) });
  const cur = lerp(0.05, 1, smooth(70.9, 72.4, t));
  ctx.save(); const z5 = lerp(1.0, 1.07, ease(clamp((t - 70.26) / 8))); ctx.translate(700, 1200); ctx.scale(z5, z5); ctx.translate(-700, -1200);
  windowRoom(ctx, t, { outside, night: 1, curtain: t < 100 ? cur : 1, glassRain: 1, lamp: 1 });
  const reachK = smooth(70.32, 70.8, t) * (1 - smooth(72.3, 72.9, t));
  const lean = -0.12 + M.duoBreeze(t) * 0.4;
  let core;
  cutout(ctx, (c) => {
    const r = potDuo(c, DUO.x, SILL, DUO.fs * 1.1, { open: 1, lean, wilt: 0.08, reach: { side: -1, ang: -2.2, len: 2.3, k: reachK } }, { t });
    core = r.core;
    candyWrapper(c, DUO.x - DUO.fs * 1.1 * 0.16, SILL - DUO.fs * 1.1 * 0.3, DUO.fs * 0.1);
  });
  ctx.restore();
  overlay(ctx, 'multiply', '#9AA6C0', 0.25);
  if (glowCore > 0 && core) { glow(ctx, core[0], core[1], 260 + 400 * glowCore, '#FFE3B0', glowCore); sparkles(ctx, t, core[0], core[1], 160, 8, 51); }
}
// 回望：v1 开头的石库门街口，下雨、没有人、门上结了蛛网
function cobweb(ctx, x, y, r, dir) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.strokeStyle = 'rgba(235,235,240,0.75)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); }
  for (let j = 1; j <= 4; j++) { ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2, rr = r * j / 4.4; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (i === 0) ctx.moveTo(px, py); else ctx.quadraticCurveTo(Math.cos(a - 0.16) * rr * 0.86, Math.sin(a - 0.16) * rr * 0.86, px, py); } ctx.stroke(); }
  ctx.restore();
}
export function c5street(ctx, t) {
  const z = lerp(1, 1.22, ease(clamp((t - 77.37) / 8.3)));
  cam(ctx, z, 400, 1330, 540, 1100, () => {
    shanghaiStreet(ctx, t);
    for (let i = 0; i < 4; i++) { const x = -30 + i * 290; cobweb(ctx, x + 88, 1220, 70, 1); cobweb(ctx, x + 192, 1220, 55, -1); }
    // 蓝底白字的老式路牌：常德路
    const sg = new Path2D(); sg.roundRect(450, 1040, 210, 84, 10); fillStroke(ctx, sg, '#2F5D9A', 4);
    ctx.strokeStyle = '#F3F0E8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(460, 1050, 190, 64, 7); ctx.stroke();
    ctx.font = `bold 46px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#F7F3EA'; ctx.fillText('常德路', 555, 1084);
    for (const [x, y] of [[468, 1058], [642, 1058], [468, 1106], [642, 1106]]) { ctx.fillStyle = '#C9CED6'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); }
    // 积水
    ctx.fillStyle = 'rgba(160,180,205,0.35)'; for (const [x, w] of [[200, 260], [640, 320]]) { ctx.beginPath(); ctx.ellipse(x, 1650, w, 26, 0, 0, TAU); ctx.fill(); }
    { const r = rng(33); ctx.strokeStyle = 'rgba(235,240,250,0.8)'; ctx.lineWidth = 2; for (let i = 0; i < 16; i++) { const x = [200, 640][i % 2] + (r() - 0.5) * 380, ph = r(), u = (t * 1.6 + ph) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(x, 1650 + (r() - 0.5) * 30, 4 + u * 30, 1.5 + u * 6, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; }
  });
  overlay(ctx, 'saturation', 'rgb(128,128,128)', 0.75);
  overlay(ctx, 'multiply', '#8E9BB0', 0.6);
  rainLines(ctx, t, 1, 4, 120, 'rgba(225,232,245,0.55)');
}

// ---------- C6｜86.84–101.05｜梦（两次复现，更近、更暖） ----------
function petals(ctx, t) {
  for (const p of M.fallingPetals(t, 9, 77, 5)) {
    ctx.save(); ctx.translate(p.x * W, p.y * H); ctx.rotate(p.ang);
    const e = new Path2D(); e.ellipse(0, 0, 16, 8, 0, 0, TAU); fillStroke(ctx, e, '#FFFDF6', 2.5, 0.6); ctx.restore();
  }
}
export function c6cart(ctx, t) {
  const tv = 29.6 + (t - 86.84) * 0.6;
  setLyricsOn(false); cam(ctx, 1.12, 560, 1250, 560, 1250, () => v1s03(ctx, tv)); setLyricsOn(true);
  petals(ctx, t);
  memoryTone(ctx, 1);
}
export function c6bloom(ctx, t) {
  const tv = 7.6 + (t - 94.74) * 0.75;
  setLyricsOn(false); cam(ctx, 1.18, 560, 1250, 560, 1180, () => v1s01(ctx, tv)); setLyricsOn(true);
  memoryTone(ctx, 1);
}

// ---------- C7｜101.05–118.42｜朵不哭，写信，信乘飞雨 ----------
export function c7window(ctx, t) {
  const openK = ease(clamp((t - B2(144)) / 0.55));
  const outside = (c, tt) => riverOutside(c, tt, { k: 1, shipS: 0, moonK: 1, rain: 1, wetMoon: 0.5 });
  ctx.save(); const z7 = lerp(1.0, 1.1, ease(clamp((t - 101.05) / 9.5))) - 0.06 * ease(clamp((t - 112.5) / 2)); ctx.translate(760, 1250); ctx.scale(z7, z7); ctx.translate(-760, -1250);
  windowRoom(ctx, t, { outside, night: 1, curtain: 1, openK, glassRain: 1 - openK, sway: openK * (0.6 + 0.4 * Math.sin(t * 3)), lamp: 1 - 0.6 * openK * (0.5 + 0.5 * Math.sin(t * 17)), splash: openK });
  // 月光光柱和灰尘
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const beam = new Path2D(); beam.moveTo(700, WY0 + 60); beam.lineTo(940, WY0 + 60); beam.lineTo(900, FLOOR); beam.lineTo(360, FLOOR); beam.closePath();
  const g = ctx.createLinearGradient(0, WY0, 0, FLOOR); g.addColorStop(0, 'rgba(200,215,240,0.28)'); g.addColorStop(1, 'rgba(200,215,240,0.05)');
  ctx.fillStyle = g; ctx.fill(beam); ctx.restore();
  const r = rng(91);
  for (let i = 0; i < 46; i++) { const x0 = 420 + r() * 480, y0 = WY0 + r() * (FLOOR - WY0), ph = r() * TAU, sp = 6 + r() * 14; const x = x0 + Math.sin(t * 0.5 + ph) * 26, y = ((y0 - WY0 + t * sp) % (FLOOR - WY0)) + WY0; const a = 0.35 + 0.35 * Math.sin(t * 1.5 + ph); ctx.fillStyle = `rgba(235,240,255,${a})`; ctx.beginPath(); ctx.arc(x, y, 2 + r() * 2.5, 0, TAU); ctx.fill(); }
  // 朵：低着头 → 108.9 抬直、不哭 → 托起信
  const up = smooth(108.89, 109.7, t);
  const reachK = smooth(112.0, 112.7, t) * (1 - smooth(114.2, 114.6, t));
  const lean = lerp(-0.35, 0, up) + M.duoBreeze(t) * 0.3 * up;
  const wilt = lerp(0.28, 0, up);
  let core;
  cutout(ctx, (c) => {
    const r2 = potDuo(c, DUO.x, SILL, DUO.fs * 1.1, { open: 1, lean, wilt, reach: { side: -1, ang: -2.0, len: 2.2, k: reachK } }, { t });
    core = r2.core;
    candyWrapper(c, DUO.x - DUO.fs * 1.1 * 0.16, SILL - DUO.fs * 1.1 * 0.3, DUO.fs * 0.1);
  });
  overlay(ctx, 'multiply', '#9AA6C0', 0.22);
  if (core) { const gk = smooth(109.4, 110.0, t) * (1 - smooth(111.0, 112.0, t)); glow(ctx, core[0], core[1], 220, '#FFE7B8', gk); }
  // 信：111.5 出现在窗台上 → 112.0 叶子托起 → 113.68 窗被风吹开 → 114.47 飞出窗外
  if (t > 111.5) {
    const appear = smooth(111.5, 111.9, t), lift = ease(clamp((t - 112.1) / 1.3)), fly = easeIn(clamp((t - 114.47) / 0.8));
    const bx = lerp(560, 600, lift), by = lerp(SILL - 6, 1180, lift) + Math.sin(t * 3) * 6 * lift;
    const x = lerp(bx, 420, fly), y = lerp(by, 560, fly), s = lerp(150, 70, fly);
    withAlpha(ctx, appear * (1 - smooth(0.85, 1, fly)), () => letter(ctx, x, y, s, -0.15 + Math.sin(t * 2.4) * 0.12 * lift + fly * 0.8, 1 - lift));
  }
  ctx.restore();
  if (openK > 0) withAlpha(ctx, openK * 0.6, () => rainLines(ctx, t, 1, 12, 40, 'rgba(225,232,245,0.5)'));
}
// 信乘飞雨：跟着信飞过夜雨里的江面，镜头越拉越远，天边开始亮
export function c7fly(ctx, t) {
  const u = clamp((t - 115.26) / 3.16), scroll = (t - 115.26) * 420;
  const dawn = smooth(116.9, 118.4, t);
  const z = lerp(1.2, 0.92, ease(u));
  cam(ctx, z, 540, 960, 540, 960, () => {
    sky(ctx, [mix('#1E2A4A', '#6E6A9A', dawn), mix('#2E3F6B', '#C48E8A', dawn), mix('#4A5A86', '#F2C49A', dawn)], -200, 1200);
    if (dawn > 0) glow(ctx, 160, 1150, 520, '#FFD7A0', dawn * 0.9);
    stars(ctx, t, 60, 41, 0.5);
    hillsV(ctx, [[1020, mix('#2B3558', '#7A5E6E', dawn), 70, 0.003, 1]], -scroll * 0.12 * 0.003);
    hillsV(ctx, [[1110, mix('#243050', '#6A5060', dawn), 45, 0.005, 3]], -scroll * 0.3 * 0.005);
    seaV(ctx, t * 2, 1180, [mix('#34446E', '#B48A86', dawn), mix('#2E3D66', '#9E7C82', dawn), mix('#3A4C78', '#C49C90', dawn)], 12);
  });
  rainLines(ctx, t, 1 - dawn * 0.7, 19, 140, 'rgba(225,232,245,0.6)');
  const s = lerp(240, 90, ease(u)), x = 560 + Math.sin(t * 2.1) * 60 - u * 120, y = 820 + Math.sin(t * 1.3) * 70 - u * 160;
  glow(ctx, x, y, s * 1.4, '#FFF1D6', 0.35 + 0.3 * dawn);
  for (let i = 5; i >= 1; i--) { const tt = t - i * 0.07, uu = clamp((tt - 115.26) / 3.16); const px = 560 + Math.sin(tt * 2.1) * 60 - uu * 120, py = 820 + Math.sin(tt * 1.3) * 70 - uu * 160; withAlpha(ctx, 0.12 * (6 - i) / 5, () => letter(ctx, px, py, lerp(240, 90, ease(uu)), Math.sin(tt * 3.1) * 0.35, 0)); }
  letter(ctx, x, y, s, Math.sin(t * 3.1) * 0.35, 0);
}

// ---------- C8｜118.42–123.16｜接住信，回到地图 ----------
export function c8deck(ctx, t) {
  sky(ctx, ['#E9A98C', '#F3C99A', '#FBE6C8'], 0, 1320);
  glow(ctx, 860, 1180, 600, '#FFE0A8', 0.9); sun(ctx, 860, 1210, 90, t, false);
  seaV(ctx, t, 1230, ['#C89A88', '#D9AE96', '#E6C0A2'], 8);
  // 甲板：栏杆 + 木板
  const dk = new Path2D(); dk.rect(-20, 1560, W + 40, 400); fillStroke(ctx, dk, '#B98A5A', 4.5);
  ctx.strokeStyle = rgba(INKC, 0.35); ctx.lineWidth = 3; for (let y = 1620; y < H; y += 70) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const rail = new Path2D(); rail.rect(-20, 1380, W + 40, 16); fillStroke(ctx, rail, '#8A5E40', 3.5);
  for (let x = 30; x < W; x += 110) { const p = new Path2D(); p.rect(x - 7, 1390, 14, 172); fillStroke(ctx, p, '#8A5E40', 3); }
  { const lr = new Path2D(); lr.arc(190, 1470, 62, 0, TAU); lr.arc(190, 1470, 34, 0, TAU, true); fillStroke(ctx, lr, '#F2EEE4', 3.5); ctx.fillStyle = '#D9473D'; for (let k = 0; k < 4; k++) { ctx.save(); ctx.beginPath(); ctx.arc(190, 1470, 62, k * TAU / 4, k * TAU / 4 + 0.45); ctx.arc(190, 1470, 34, k * TAU / 4 + 0.45, k * TAU / 4, true); ctx.closePath(); ctx.fill(); ctx.restore(); } }
  { ctx.strokeStyle = '#C9A27A'; for (let k = 0; k < 4; k++) { ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(900, 1700 - k * 9, 90 - k * 14, 26 - k * 3, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = rgba(INKC, 0.5); ctx.stroke(); ctx.strokeStyle = '#C9A27A'; } }
  // 信从左上飘下来，119.95 落进小白手里
  const catchT = 119.95, d = clamp((t - 118.42) / (catchT - 118.42));
  const X = 600, GYd = 1700, S = 520, k = S / 104;
  const hands = [X, GYd - 40 * k];
  const o = exprTrack(t, [
    [0, { look: -0.7, lookY: -1, eyes: 'wide', mouth: 'o', blush: 1.3 }],
    [119.3, { look: -0.3, lookY: -0.8, eyes: 'wide', mouth: 'o', blush: 1.4, armL: 2.3, armR: 2.3 }],
    [catchT, { lookY: 0.6, eyes: 'open', mouth: 'small', blush: 1.5, hands: CUP }],
    [120.3, { lookY: 0.5, eyes: 'happy', mouth: 'smile', blush: 1.9, hands: CUP, fx: ['tearDrop'] }],
  ], 0.14);
  flock(ctx, t, 118.4, 122.0, [1150, 700], [-120, 520], 3, 20, 31, '#FFFDF6');
  cutout(ctx, (c) => xb(c, X, GYd, S, M.combine(o, idleO(t, 31))));
  if (d < 1) letter(ctx, lerp(150, hands[0], ease(d)) + Math.sin(d * 9) * 70 * (1 - d), lerp(260, hands[1] - 60, d * d * (3 - 2 * d)), lerp(110, 120, d), Math.sin(t * 3) * 0.4 * (1 - d), 0);
  else { letter(ctx, hands[0], hands[1] - 30, 130, -0.05, 0); sparkles(ctx, t, hands[0], hands[1] - 40, 140, 7, 71); }
}
const TITLE2 = { text: '程艾影', ts: [121.75, 121.95, 122.15] };
export function c8map(ctx, t) {
  mapScene(ctx, t, { route: 1, shLit: 1, whLit: 1 });
  const [x, y] = routeAt(0.5);
  glow(ctx, x, y, 90, '#FFE7B0', 0.8);
  letter(ctx, x, y - 6, 70, -0.1, 0);
  brushText(ctx, t, TITLE2, { x: 540, y: 400, size: 170, col: '#4A3424', halo: '#F6ECD6', gap: 10 });
  handText(ctx, '赵雷', 540, 540, 54, smooth(122.3, 122.8, t), '#6B5640');
  seal(ctx, 790, 330, clamp((t - 122.6) / 0.2), { chars: ['白', '朵'], size: 74 });
}

export { WH, SH };
