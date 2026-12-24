// 作品总装：画幅、音乐、镜头表、转场表、字卡层、调色、封面
// 横屏：把 setStage(1080, 1920) 改成 setStage(1920, 1080)，镜头里的坐标用 W、H 的比例写
import { setStage, W, H } from '__LIB__/core/stage.js';
import { vignette } from '__LIB__/effects/paint.js';
import { setLyricsOn } from '__LIB__/lyrics/cards.js';
import { kineticLyrics, titleSeal } from '__LIB__/lyrics/kinetic.js';
import { makeTimeline } from '__LIB__/transitions/timeline.js';
import { grade, gradeMix } from '__LIB__/post/light.js';
import { smooth } from '__LIB__/core/util.js';
import * as S from './shots.js';
import { LINES } from './lyrics.js';

setStage(1080, 1920);
export { W, H };
export const FPS = 30;
export const DURATION = S.DURATION;
// 原曲：file 填音频或视频的路径（相对本文件夹或绝对路径），start 从原曲第几秒开始用；也可以渲染时加 --music
export const MUSIC = { file: '', start: 0, fadeIn: 0.02, fadeOut: 0.3 };
export const MUSIC_VOL = 1;

// 镜头表：[开始时刻, 绘制函数]
export const SHOTS = [[0, S.s01], [4, S.s02]];
// 转场表：起点放在半拍、终点落在拍上（tools/snap.py 检查）。可选（全是平面的，不用模糊）：
//   道具扫屏 / 白雾：wipeBy（object: 'ribbon' 粉飘带 | 'umbrella' 大伞 | 'fog' 白雾 | 'petals' 花瓣雨 | 'branch' | 'lanterns' | 'cloth'）、fogWipe 闪白雾
//   撕纸：tearPaper（dir: 'left' | 'right' | 'up' | 'down'）
//   基础：crossFade whiteFlash dip iris irisOpen slideDown slideUp pushLeft zoomMatch shatter
//   纸条 / 形状：pullTab paperSlices colorWipe shapeMask
//   卡点快切（镜头函数）：beatCuts([镜头…], 鼓点时刻)、freezeOn(镜头, 鼓点, 定格秒数)
//   字卡里带转场的特效（ribbonSweep 等）不用写在这里：镜头表在扫屏盖满的时刻硬切就行
export const TRANS = [
  { from: 3.7, to: 4.3, type: 'tearPaper', a: 0, b: 1, opts: { dir: 'left' } },
];
const frame = makeTimeline(SHOTS, TRANS);

// 调色：每个镜头一套，镜头之间平滑过渡（sat / bright / contrast 要多拷一次整帧，确实需要再写）
const G1 = { shadow: '#4A2E5A', shadowA: 0.1, high: '#FFD6A0', highA: 0.16 };
const G2 = { shadow: '#1E2250', shadowA: 0.16, high: '#C8D0FF', highA: 0.12 };
const gradeAt = (t) => gradeMix(G1, G2, smooth(3.7, 4.3, t));

// 字卡层：两级字卡（小撕边纸片字 + 关键词立体大字），关键词按词义自动配特效（lib/lyrics/wordfx.js）
//   kw：做片的 AI 按歌词本意写关键词和特效（不用问用户）；不写就按词典自动挑。例：kw: { 0: [{ word: '风', fx: 'fogSweep', sweep: 4 }] }
//   style(i) 给第 i 句定位置（每个镜头放到画面空的地方）
//   ends 单独指定某句收掉的时刻；lead 提前量默认 0.3
const LYR = { mu: S.mu, wind: S.WIND, kw: {}, style: (i) => (i === 0 ? { x: 70, y: 260 } : { x: 70, y: 300 }), ends: {} };
export function drawMV(ctx, t) {
  frame(ctx, t);
  kineticLyrics(ctx, t, LINES, LYR);
  grade(ctx, gradeAt(t));
  vignette(ctx, 0.16);
}
// 片名：在 drawMV 里 titleSeal(ctx, t, '歌名', { at: 写的时刻, dur: 0.6, y: 420 })
// 封面：挑最好看的一镜（关掉歌词）+ 歌名 + 印章；竖屏标题放在 y 240～1680（抖音 3:4 安全区）
export function drawCover(ctx) {
  setLyricsOn(false); S.s01(ctx, 3.6); setLyricsOn(true);
  titleSeal(ctx, 99, '歌名', { y: 420, size: 160 }); // 粗楷体 + 红色“白朵”印章（换成用户的账号：seal: { chars: ['账', '号'] }）
  grade(ctx, G1); vignette(ctx, 0.2);
}
