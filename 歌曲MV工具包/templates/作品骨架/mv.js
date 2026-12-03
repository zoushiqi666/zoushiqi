// 作品总装：画幅、镜头表、转场表、成片 / 封面的绘制函数
// 横屏：把 setStage(1080, 1920) 改成 setStage(1920, 1080)，镜头里的坐标用 W、H 的比例写
import { setStage, W, H } from '__LIB__/core/stage.js';
import { grain, vignette } from '__LIB__/effects/paint.js';
import { KAI, setLyricsOn } from '__LIB__/lyrics/cards.js';
import { makeTimeline } from '__LIB__/transitions/timeline.js';
import * as S from './shots.js';

setStage(1080, 1920);
export { W, H };
export const FPS = 24;
export const DURATION = S.DURATION;
// 原曲：file 填音频或视频的路径（相对本文件夹或绝对路径），start 从原曲第几秒开始用；也可以渲染时加 --music
export const MUSIC = { file: '', start: 0, fadeIn: 0.02, fadeOut: 0.3 };
export const MUSIC_VOL = 1;

// 镜头表：[开始时刻, 绘制函数]
export const SHOTS = [[0, S.s01], [4, S.s02]];
// 转场表：type 可选 iris / slideDown / slideUp / pushLeft / zoomMatch / irisOpen / shatter / crossFade / whiteFlash / dip
//   起点放在半拍、终点落在拍上最顺（用 tools/snap.py 检查）
export const TRANS = [
  { from: 3.75, to: 4.0, type: 'pushLeft', a: 0, b: 1 },
];

const frame = makeTimeline(SHOTS, TRANS);
export function drawMV(ctx, t) {
  frame(ctx, t);
  grain(ctx, 0.8);
  vignette(ctx, 0.2);
}
// 封面：挑最好看的一镜（关掉歌词）+ 歌名 + 账号名；竖屏标题放在 y 240～1680（抖音 3:4 安全区）
export function drawCover(ctx) {
  setLyricsOn(false); S.s02(ctx, 6); setLyricsOn(true);
  grain(ctx, 0.8); vignette(ctx, 0.25);
  ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.font = `bold 116px ${KAI}`; ctx.lineWidth = 20; ctx.strokeStyle = 'rgba(28,22,44,0.85)'; ctx.strokeText('歌名', W / 2, 560); ctx.fillStyle = '#fff3dc'; ctx.fillText('歌名', W / 2, 560);
  ctx.font = `bold 60px ${KAI}`; ctx.lineWidth = 12; ctx.strokeText('账号名', W / 2, 670); ctx.fillStyle = '#f2c14e'; ctx.fillText('账号名', W / 2, 670);
  ctx.restore();
}
