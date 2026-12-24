// 《程艾影》歌词 MV · 小白与朵 · v3 —— 总装（依据：导演方案-v2.md；v3：字卡提前、地名牌、日夜交替、动机转场、环境细节）
// 原曲 41.307 → 164.465（123.16 秒），哼唱里淡出；前半段复用 v1（mv-v1.js 的镜头和转场，时间平移 SHIFT）
import { setStage, W, H } from '../../lib/core/stage.js';
import { clamp, smooth, lerp, ease, easeIn, withAlpha, rng, TAU } from '../../lib/core/util.js';
import { grain, vignette, glow } from '../../lib/effects/paint.js';
import { KAI, setLyricsOn, seal, lyricCards, glowText } from '../../lib/lyrics/cards.js';
import { makeTimeline } from '../../lib/transitions/timeline.js';
import * as V1 from './mv-v4a.js';
import * as S from './shots.js';
import { LINES } from './lyrics-v2.js';
import { routeAt } from './shots-v4a.js';

setStage(1080, 1920);
export { W, H };
export const FPS = 24;
export const DURATION = S.DURATION;
export const MUSIC = { file: '', start: 41.307, fadeIn: 0.3, fadeOut: 2.37 };
export const MUSIC_VOL = 1;
const B2 = S.B2;

// v1 的前半段（去掉片名卡之后的 S01–S06，以及它们之间的转场；不要 v1 的片尾地图和通往它的转场）
const frameV1 = makeTimeline(V1.SHOTS.slice(0, 7), V1.TRANS.filter((r) => r.b !== 7));
const firstHalf = (ctx, t) => { setLyricsOn(false); frameV1(ctx, t + S.SHIFT); setLyricsOn(true); };

export const SHOTS = [
  [0, firstHalf],
  [B2(66), S.c4map],
  [B2(68), S.c4window],
  [B2(89), (c, t) => S.c5window(c, t)],
  [B2(98), S.c5street],
  [B2(108), (c, t) => S.c5window(c, t, smooth(85.3, 86.6, t))],
  [B2(110), S.c6cart],
  [B2(120), S.c6bloom],
  [B2(128), S.c7window],
  [B2(146), S.c7fly],
  [B2(150), S.c8deck],
  [B2(154), S.c8map],
];
const sunAt = [540, 1030];
// 跟着一个点推进去：前一镜以 fa 为中心放大，后一镜从稍远处迎上来（信飞出窗 → 跟着信飞）
function zoomThrough(io, { fa, fb = [W / 2, H / 2], za = 3.2, zb0 = 0.82 }) {
  const { ctx, u } = io;
  const A = io.imgA(), Bc = io.imgB(), z = lerp(1, za, easeIn(u)), zb = lerp(zb0, 1, ease(u));
  ctx.save(); ctx.translate(fa[0], fa[1]); ctx.scale(z, z); ctx.translate(-fa[0], -fa[1]); ctx.drawImage(A, 0, 0); ctx.restore();
  withAlpha(ctx, smooth(0.3, 0.85, u), () => { ctx.save(); ctx.translate(fb[0], fb[1]); ctx.scale(zb, zb); ctx.translate(-fb[0], -fb[1]); ctx.drawImage(Bc, 0, 0); ctx.restore(); });
}
// 缩回：前一镜缩成圆角画框，落到后一镜里的某一点（甲板 → 地图上的那封信）
function shrinkInto(io, { to, s1 = 0.08 }) {
  const { ctx, u, e } = io;
  io.drawB(ctx);
  const A = io.imgA(), sc = lerp(1, s1, e), cx = lerp(W / 2, to[0], e), cy = lerp(H / 2, to[1], e);
  ctx.save(); ctx.globalAlpha = 1 - smooth(0.6, 1, u); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.beginPath(); ctx.roundRect(-W / 2, -H / 2, W, H, 70); ctx.clip(); ctx.drawImage(A, -W / 2, -H / 2); ctx.restore();
}
const letterOnMap = routeAt(0.5);
export const TRANS = [
  { from: B2(65), to: B2(66), type: 'iris', a: 0, b: 1, opts: { r0: W / 2, r1: 26, from: sunAt, focus: sunAt, to: S.WH } },
  { from: B2(67), to: B2(68) + 0.4, type: 'irisOpen', a: 1, b: 2, opts: { center: S.WH, power: 1.7 } },
  { from: B2(88), to: B2(89), type: 'crossFade', a: 2, b: 3 },
  { from: B2(96), to: B2(98), type: 'crossFade', a: 3, b: 4 },
  { from: B2(107), to: B2(108), type: 'crossFade', a: 4, b: 5 },
  { from: B2(109), to: B2(110), type: 'whiteFlash', a: 5, b: 6, opts: { color: '255,236,200', peak: 0.9 } },
  { from: B2(119), to: B2(120), type: 'crossFade', a: 6, b: 7 },
  { from: B2(127), to: B2(128), type: 'crossFade', a: 7, b: 8 },
  { from: B2(145), to: B2(146), type: zoomThrough, a: 8, b: 9, opts: { fa: [430, 600], fb: [560, 820] } },
  { from: B2(149), to: B2(150), type: 'crossFade', a: 9, b: 10 },
  { from: B2(153), to: B2(154) + 0.3, type: shrinkInto, a: 10, b: 11, opts: { to: [letterOnMap[0], letterOnMap[1] - 6] } },
];

// ---------- 字卡层：逐字时间来自 align-lyrics.py（lyrics-v2.js） ----------
// 每句拆成几组，组 = [起字, 止字, 选项]；后半段（L7 起）用浅灰纸表示独白
const range = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
const LAYOUT = [
  [[0, 7, { y: 250, hi: [1, 2, 5, 6] }], [7, 13, { y: 370 }]],
  [[0, 8, { y: 250, rows: [4, 4], sizes: { 4: 1.25, 5: 1.25 }, hi: [4, 5] }], [8, 15, { y: 480, sizes: { 0: 1.2, 1: 1.2, 2: 1.2, 3: 1.2 }, hi: [0, 1, 2, 3] }]],
  [[0, 8, { y: 250, hi: [3, 4, 7] }], [8, 15, { y: 370, hi: [2, 3] }]],
  [[0, 6, { y: 250 }], [6, 10, { y: 370, x: 360 }], [10, 15, { y: 490, x: 650, hi: [0, 1] }]],
  [[0, 3, { glow: true, x: 300, y: 330 }], [3, 6, { glow: true, x: 760, y: 470 }], [6, 14, { glow: true, x: 540, y: 640 }]],
  [[0, 3, { y: 250, x: 330 }], [3, 6, { y: 250, x: 750 }], [6, 13, { y: 380, hi: [5, 6], sizes: { 5: 1.2, 6: 1.2 } }]],
  [[0, 8, { y: 250 }], [8, 15, { y: 370, hi: [5, 6] }]],
  [[0, 5, { y: 250 }], [5, 9, { y: 370 }], [9, 16, { y: 490 }]],
  [[0, 8, { y: 250, hi: [4, 5, 6, 7] }], [8, 15, { y: 370 }]],
  [[0, 10, { y: 250, size: 78 }], [10, 15, { y: 370 }]],
  [[0, 4, { y: 250, x: 330 }], [4, 8, { y: 250, x: 750 }], [8, 16, { y: 370, hi: [3, 4, 5, 6, 7] }]],
  [[0, 4, { y: 250, x: 330 }], [4, 8, { y: 250, x: 750 }], [8, 15, { y: 370, hi: [0, 1, 2, 3] }]],
];
const LEAD = 0.3; // 字卡比人声早 0.3 秒开始弹出（弹出动画 0.22 秒，落定时正好唱到）
const LINES3 = LINES.map((l) => ({ ...l, ts: l.ts.map((x) => Math.max(0.05, +(x - LEAD).toFixed(2))) }));
function lyricsLayer(ctx, t) {
  LINES3.forEach((ln, i) => {
    const t0 = ln.ts[0], last = ln.ts[ln.ts.length - 1];
    const next = LINES3[i + 1] ? LINES3[i + 1].ts[0] : 1e9;
    const end = i === 5 ? 51.9 : Math.min(next - 0.1, last + 1.6); // L6 在地图静音前收掉（留白）
    if (t < t0 - 0.1 || t > end + 0.4) return;
    const a = 1 - smooth(end - 0.2, end + 0.3, t);
    // 离场：每个字依次往上飘、轻轻转、淡出
    const exit = (j, tt) => { const k = clamp((tt - (end - 0.45) - j * 0.035) / 0.5); if (k <= 0) return null; const e = ease(k); return { dy: -46 * e, rot: (j % 2 ? 0.12 : -0.1) * e, sc: 1 - 0.12 * e, a: 1 - e }; };
    const chars = [...ln.text];
    LAYOUT[i].forEach(([s, e, o], g) => {
      const sub = { text: chars.slice(s, e).join(''), ts: ln.ts.slice(s, e) };
      if (o.glow) glowText(ctx, t, sub, { x: o.x, y: o.y, size: 88, a });
      else lyricCards(ctx, t, sub, { ...o, exit, seed: i * 10 + g + 1, grey: i >= 6 ? range(0, e - s) : undefined });
    });
  });
}

// ---------- 地名牌：每到一个新地方，左上方垂下一块小木牌（摆两下停住），离开时收回 ----------
const PLACES = [
  ['上海', '石库门', 0.6, 7.0], ['上海 → 武汉', '土路', 7.95, 10.9], ['长江', '轮船', 11.2, 18.6],
  ['途经', '村庄', 27.0, 34.2], ['山坡', '午夜', 35.2, 42.4], ['群山', '追斜阳', 43.6, 50.9],
  ['武汉', '江边', 54.0, 69.3], ['武汉', '雨夜', 70.6, 76.4], ['上海', '常德路', 77.6, 84.3],
  ['梦里', '车篷下', 87.1, 93.7], ['梦里', '初见', 94.9, 100.1], ['武汉', '雨夜', 101.3, 114.3],
  ['长江', '夜雨', 115.5, 117.5], ['江上', '清晨', 118.7, 120.6],
];
function placeTag(ctx, t, [a, b, t0, t1]) {
  const kin = clamp((t - t0) / 0.6), kout = clamp((t - (t1 - 0.4)) / 0.4);
  if (kin <= 0 || kout >= 1) return;
  const drop = (1 - ease(kin)) * -260 - ease(kout) * 260, swing = Math.sin((t - t0) * 5.5) * 0.22 * Math.exp(-(t - t0) * 2.2) * (1 - kout);
  const x = 175, y = 800 + drop;
  ctx.save(); ctx.globalAlpha = 1 - kout; ctx.translate(x, y - 120); ctx.rotate(swing); ctx.translate(-x, -(y - 120));
  ctx.strokeStyle = 'rgba(58,42,34,0.7)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 46, y - 120); ctx.lineTo(x - 60, y - 34); ctx.moveTo(x + 46, y - 120); ctx.lineTo(x + 60, y - 34); ctx.stroke();
  ctx.font = `bold 50px ${KAI}`; const w = Math.max(ctx.measureText(a).width, 150) + 60;
  ctx.fillStyle = 'rgba(40,25,15,0.25)'; ctx.beginPath(); ctx.roundRect(x - w / 2 + 6, y - 34 + 8, w, 128, 14); ctx.fill();
  ctx.fillStyle = '#F4E6C8'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 34, w, 128, 14); ctx.fill();
  ctx.strokeStyle = '#3A2A22'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#C8473D'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(x - w / 2 + 9, y - 25, w - 18, 110, 9); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3A2A22'; ctx.fillText(a, x, y + 12);
  ctx.font = `34px ${KAI}`; ctx.fillStyle = '#C8473D'; ctx.fillText(b, x, y + 62);
  ctx.fillStyle = '#C8473D'; ctx.beginPath(); ctx.arc(x, y - 120, 7, 0, TAU); ctx.fill();
  ctx.restore();
}

const frame = makeTimeline(SHOTS, TRANS);
export function drawMV(ctx, t) {
  frame(ctx, t);
  lyricsLayer(ctx, t);
  for (const p of PLACES) placeTag(ctx, t, p);
  grain(ctx, 0.8);
  vignette(ctx, 0.2);
  if (t < 0.35) { ctx.fillStyle = `rgba(20,16,12,${1 - clamp(t / 0.35)})`; ctx.fillRect(0, 0, W, H); }
}
// 封面：梦里车篷下朵靠着小白（暖色回忆）+ 歌名 + 账号名；标题在 y 240～1680
export function drawCover(ctx) {
  S.c6cart(ctx, 90.5);
  grain(ctx, 0.8); vignette(ctx, 0.25);
  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = `bold 150px ${KAI}`; ctx.lineWidth = 22; ctx.strokeStyle = 'rgba(58,42,34,0.85)'; ctx.strokeText('程艾影', W / 2, 520); ctx.fillStyle = '#FFF3DC'; ctx.fillText('程艾影', W / 2, 520);
  ctx.font = `bold 58px ${KAI}`; ctx.lineWidth = 12; ctx.strokeText('褶皱的信乘飞雨', W / 2, 640); ctx.fillStyle = '#F2C14E'; ctx.fillText('褶皱的信乘飞雨', W / 2, 640);
  ctx.font = `bold 50px ${KAI}`; ctx.lineWidth = 10; ctx.strokeText('小白与朵', W / 2, 1665); ctx.fillStyle = '#FFF3DC'; ctx.fillText('小白与朵', W / 2, 1665);
  ctx.restore();
  seal(ctx, 820, 430, 1, { chars: ['白', '朵'], size: 70, alpha: 0.75 });
}
