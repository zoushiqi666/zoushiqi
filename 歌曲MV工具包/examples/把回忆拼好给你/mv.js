// 示例《把回忆拼好给你》（小白与朵版）总装：画面尺寸、镜头表、转场表、成片 / 封面的绘制函数
// 竖屏 1080×1920、24fps、56.04 秒。镜头在 shots.js，积木在 ../../lib
import { setStage, W, H } from '../../lib/core/stage.js';
import { grain, vignette } from '../../lib/effects/paint.js';
import { KAI, setLyricsOn } from '../../lib/lyrics/cards.js';
import { headC } from '../../lib/characters/pose.js';
import { smooth, lerp } from '../../lib/core/util.js';
import { makeTimeline } from '../../lib/transitions/timeline.js';
import * as S from './shots.js';

setStage(1080, 1920);
export { W, H };
export const FPS = 24;
export const DURATION = S.DURATION;
// 原曲：不随工具包分发。渲染带声音的版本时把原曲（音频或视频都行）的路径填在 file，或者渲染时加 --music <路径>
//   start 从原曲第几秒开始用；fadeIn / fadeOut 头尾淡入淡出秒数
export const MUSIC = { file: '', start: 0, fadeIn: 0.02, fadeOut: 0.3 };
export const MUSIC_VOL = 1;

// 镜头表：[开始时刻, 绘制函数]
export const SHOTS = [[0, S.s01], [4.38, S.s02], [8.10, S.s03], [11.25, S.s04], [13.05, S.s05], [15.03, S.s06], [18.70, S.s07], [22.27, S.s08],
  [25.25, S.s09], [28.45, S.s10], [35.05, S.s11], [38.04, S.s12], [42.30, S.s13], [44.65, S.s14], [48.60, S.s15], [53.62, S.s16]];

// 转场表：起止时刻按参考成片逐帧量出，再对到节拍网格上
const { S0, GY, PL, S03, S04 } = S;
export const TRANS = [
  { from: 4.38, to: 4.80, type: 'iris', a: 0, b: 1, opts: { r0: 540, r1: PL.R, from: [540, 1120], to: [PL.x, PL.y] } },
  { from: 7.99, to: 8.21, type: 'slideDown', a: 1, b: 2 },
  { from: 10.98, to: 11.45, type: 'zoomMatch', a: 2, b: 3, opts: {
    from: headC(S03.xb, GY, S0), to: S04.head,
    sizeA: (t) => 58 * S0 / 104 * (1 + 0.22 * smooth(10.7, 11.35, t)),          // 上一镜 10.7 起缓推
    sizeB: (t) => 58 * S04.S / 104 * lerp(1, 1.3, smooth(11.15, 12.47, t)),     // 下一镜自己的慢推
    setB: S.setS04Cam,
  } },
  { from: 12.90, to: 13.33, type: 'irisOpen', a: 3, b: 4, opts: { center: [540, 960], rMax: 1150, power: 1.5 } },
  { from: 15.03, to: 15.45, type: 'shatter', a: 4, b: 5, opts: { cell: S.PCELL, cols: 4, rows: 8, seed: 31 } },
  { from: 18.66, to: 18.86, type: 'crossFade', a: 5, b: 6 },
  { from: 22.06, to: 22.27, type: 'slideDown', a: 6, b: 7 },
  { from: 25.05, to: 25.45, type: 'whiteFlash', a: 7, b: 8 },
  { from: 28.45, to: 28.66, type: 'dip', a: 8, b: 9, opts: { inEnd: 0.05, mid: 0.07, outEnd: 0.20 } },
  { from: 34.96, to: 35.08, type: 'crossFade', a: 9, b: 10 },
  { from: 42.1, to: 42.5, type: 'crossFade', a: 11, b: 12 },
  { from: 44.43, to: 44.75, type: 'slideUp', a: 12, b: 13 },
  { from: 48.27, to: 48.69, type: 'pushLeft', a: 13, b: 14 },
];

const frame = makeTimeline(SHOTS, TRANS);
export function drawMV(ctx, t) {
  frame(ctx, t);
  grain(ctx, 0.8);
  vignette(ctx, 0.2);
}
// 封面：楼顶背影看烟花那一镜（不带歌词）+ 歌名 + 账号名，都在抖音 3:4 安全区（y 240～1680）内
export function drawCover(ctx) {
  setLyricsOn(false); S.s11(ctx, 36.9); setLyricsOn(true);
  grain(ctx, 0.8); vignette(ctx, 0.25);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.font = `bold 116px ${KAI}`; ctx.lineWidth = 20; ctx.strokeStyle = 'rgba(28,22,44,0.85)'; ctx.strokeText('把回忆拼好给你', W / 2, 560); ctx.fillStyle = '#fff3dc'; ctx.fillText('把回忆拼好给你', W / 2, 560);
  ctx.font = `bold 60px ${KAI}`; ctx.lineWidth = 12; ctx.strokeText('小白与朵', W / 2, 670); ctx.fillStyle = '#f2c14e'; ctx.fillText('小白与朵', W / 2, 670);
  ctx.restore();
}
