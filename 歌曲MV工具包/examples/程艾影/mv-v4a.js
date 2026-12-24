// 《程艾影》歌词 MV · 小白与朵 · v1 —— 总装：画幅、镜头表、转场表、成片 / 封面
import { setStage, W, H } from '../../lib/core/stage.js';
import { clamp, lerp, smooth, ease, easeIn, withAlpha } from '../../lib/core/util.js';
import { grain, vignette, glow } from '../../lib/effects/paint.js';
import { KAI, setLyricsOn, seal } from '../../lib/lyrics/cards.js';
import { makeTimeline } from '../../lib/transitions/timeline.js';
import * as S from './shots-v4a.js';

setStage(1080, 1920);
export { W, H };
export const FPS = 24;
export const DURATION = S.DURATION;
// 原曲 0:35.78 起（正好一个强拍），共 20 小节
export const MUSIC = { file: '', start: 35.78, fadeIn: 0.5, fadeOut: 2.0 };
export const MUSIC_VOL = 1;

const B = (k) => S.GRID.at(k);
export const SHOTS = [[0, S.s00], [B(7), S.s01], [B(17), S.s02], [B(31), S.s03], [B(41), S.s04], [B(51), S.s05], [B(62), S.s06], [B(73), S.s07]];

// 推进红点：前一镜围绕 focus 放大（先慢后快），中段溶出后一镜
function zoomInto(io, { focus, z1 = 7, fade = [0.4, 0.85] }) {
  const { ctx, u } = io;
  const A = io.imgA(), z = lerp(1, z1, easeIn(u));
  ctx.save(); ctx.translate(focus[0], focus[1]); ctx.scale(z, z); ctx.translate(-focus[0], -focus[1]); ctx.drawImage(A, 0, 0); ctx.restore();
  const Bc = io.imgB(); withAlpha(ctx, smooth(fade[0], fade[1], u), () => ctx.drawImage(Bc, 0, 0));
  glow(ctx, focus[0], focus[1], 300 * z * 0.4, '#FFE7B0', Math.sin(u * Math.PI) * 0.8);
}
// 流星扫屏：一道亮线从右上扫到左下，扫过的地方换成后一镜
function meteorWipe(io) {
  const { ctx, e } = io;
  const A = io.imgA(), Bc = io.imgB();
  ctx.drawImage(A, 0, 0);
  const nx = Math.cos(2.45), ny = Math.sin(2.45); // 扫的方向（右上 → 左下）
  const px = -ny, py = nx; // 线的方向
  const span = W * Math.abs(nx) + H * Math.abs(ny);
  const cx = W + 200 + nx * e * (span + 600), cy = -200 + ny * e * (span + 600);
  ctx.save(); ctx.beginPath();
  ctx.moveTo(W + 400, -400); ctx.lineTo(cx + px * 3000, cy + py * 3000); ctx.lineTo(cx - px * 3000, cy - py * 3000); ctx.closePath();
  // 扫过的一侧（右上）是后一镜
  ctx.beginPath(); ctx.moveTo(cx + px * 3000, cy + py * 3000); ctx.lineTo(cx + px * 3000 - nx * 4000, cy + py * 3000 - ny * 4000); ctx.lineTo(cx - px * 3000 - nx * 4000, cy - py * 3000 - ny * 4000); ctx.lineTo(cx - px * 3000, cy - py * 3000); ctx.closePath();
  ctx.clip(); ctx.drawImage(Bc, 0, 0); ctx.restore();
  // 亮线
  ctx.save(); ctx.lineCap = 'round';
  for (const [w, a] of [[90, 0.18], [40, 0.35], [12, 0.95]]) { ctx.strokeStyle = `rgba(255,246,214,${a * Math.sin(Math.PI * io.u)})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx + px * 3000, cy + py * 3000); ctx.lineTo(cx - px * 3000, cy - py * 3000); ctx.stroke(); }
  ctx.restore();
}

// 拉远：前一镜缩小成一个圆角画框，落进后一镜里的 to 位置（车篷中景 → 远景里的那辆马车）
function shrinkInto(io, { to, s1 = 0.14 }) {
  const { ctx, u, e } = io;
  io.drawB(ctx);
  const A = io.imgA(), sc = lerp(1, s1, e), cx = lerp(W / 2, to[0], e), cy = lerp(H / 2, to[1], e);
  ctx.save(); ctx.globalAlpha = 1 - smooth(0.55, 1, u);
  ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.beginPath(); ctx.roundRect(-W / 2, -H / 2, W, H, 60); ctx.clip(); ctx.drawImage(A, -W / 2, -H / 2); ctx.restore();
}
export const TRANS = [
  { from: B(6), to: B(7), type: zoomInto, a: 0, b: 1, opts: { focus: S.SH } },
  { from: B(16), to: B(17), type: 'pushLeft', a: 1, b: 2 },
  { from: B(30), to: B(31), type: 'crossFade', a: 2, b: 3 },
  { from: B(40) - 0.4, to: B(41), type: shrinkInto, a: 3, b: 4, opts: { to: [820, 1300] } },
  { from: B(50), to: B(51), type: 'dip', a: 4, b: 5, opts: { color: '20,26,50', inEnd: 0.32, mid: 0.4, outEnd: 0.79 } },
  { from: B(61), to: B(62), type: meteorWipe, a: 5, b: 6 },
  { from: B(72), to: B(73), type: 'iris', a: 6, b: 7, opts: { r0: W / 2, r1: 26, from: [W / 2, S.SUN6()[1]], focus: [W / 2, S.SUN6()[1]], to: S.WH } },
];

const frame = makeTimeline(SHOTS, TRANS);
export function drawMV(ctx, t) {
  frame(ctx, t);
  grain(ctx, 0.8);
  vignette(ctx, 0.2);
}
// 封面：S06 斜阳下小白抱着朵（关掉歌词）+ 歌名 + 账号名；标题放在 y 240～1680
export function drawCover(ctx) {
  setLyricsOn(false); S.s06(ctx, 56.5); setLyricsOn(true);
  grain(ctx, 0.8); vignette(ctx, 0.25);
  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = `bold 150px ${KAI}`; ctx.lineWidth = 22; ctx.strokeStyle = 'rgba(58,42,34,0.85)'; ctx.strokeText('程艾影', W / 2, 560); ctx.fillStyle = '#FFF3DC'; ctx.fillText('程艾影', W / 2, 560);
  ctx.font = `bold 58px ${KAI}`; ctx.lineWidth = 12; ctx.strokeText('从上海到武汉', W / 2, 680); ctx.fillStyle = '#F2C14E'; ctx.fillText('从上海到武汉', W / 2, 680);
  ctx.font = `bold 50px ${KAI}`; ctx.lineWidth = 10; ctx.strokeText('小白与朵', W / 2, 1560); ctx.fillStyle = '#FFF3DC'; ctx.fillText('小白与朵', W / 2, 1560);
  ctx.restore();
  seal(ctx, 820, 470, 1, { chars: ['白', '朵'], size: 70, alpha: 0.75 });
}
