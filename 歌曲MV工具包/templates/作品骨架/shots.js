// 镜头：每个镜头是 sNN(ctx, t)，按成片时刻 t 画一整屏（t 可能在镜头区间外，转场时会用到）
// 默认画面（2026-12 轻量化，照参考片《红色高跟鞋》）：
//   · 平面舞台：每个镜头 2～3 层平面图（远景 / 场景 / 人物），drawFlat 用相机平移、推拉，各层按视差系数 p 少动或多动；不虚化、不加纹理
//   · 人物叠在场景上：xiaobai / duo 默认带剪纸白边 + 脚下影子；只有正面，走路 chibiWalk(t, 方向)（正面踩步 + 眼睛瞟向走的方向），转向 chibiTurn
//   · 分轨驱动：音乐地图 数据/music.js（tools/music-map.py 生成）→ mu.pulse('kick', t) 等，让画面里的东西分别跟不同的乐器动，不整屏闪
//   · 光：lightCone 路灯光锥、windowGlow 窗光（半透明形状，便宜）；雨雪用 particles(ctx, t, 'rain' | 'snow')，默认不铺
// 字卡不在这里画：在 mv.js 的字卡层统一画（lyrics.js；两级字卡 + 关键词词义特效）
// 写完运行 node <工具包>/tools/auto-import.cjs shots.js 自动补 import，再用 check-imports.cjs 查一遍
// ---- 自动 import 开始（tools/auto-import.cjs 生成，不要手改）----
import { W, H } from '__LIB__/core/stage.js';
import { smooth, lerp, clamp, rng } from '__LIB__/core/util.js';
import { musicMap } from '__LIB__/rhythm/music.js';
import { beatGrid } from '__LIB__/rhythm/beat.js';
import { drawFlat, camAt } from '__LIB__/flat/stage.js';
import { windField, scatter } from '__LIB__/ambience/ambience.js';
import { lightCone } from '__LIB__/post/light.js';
import { glow } from '__LIB__/effects/paint.js';
import { xiaobai, duo, chibiIdle, chibiWalk, chibiTurn, chibiMix } from '__LIB__/characters/chibi/chibi.js';
import { MUSIC_MAP } from './数据/music.js';
// ---- 自动 import 结束 ----

// ---------- 节拍、时长、音乐 ----------
// 节拍网格：tools/beatgrid.py 测（加 --offset 原曲起点，直接拿成片时间的 film.beat0）
export const GRID = beatGrid(120, 0.0);
export const DURATION = 8;
// 音乐地图：tools/music-map.py <歌> 数据 --from 原曲起 --to 原曲止（Demucs 分轨；没装就频段近似）。没测之前所有包络都是 0，画面照样能跑
export const mu = musicMap(MUSIC_MAP);
// 共享风场：草、布、字卡、飘带都从这里取风
export const WIND = windField({ base: 30, gust: 60, mu, seed: 7 });

// 角色大小（竖屏，像素，帽顶到鞋底）：全景 520，中景 700。小白和朵一样高
const S0 = 520, GY = 1560;
// 军鼓上角色身体被轻轻“顶”一下；底鼓上点头——画面里的东西各跟各的乐器
const snareSquash = (t) => 0.05 * mu.pulse('snare', t, { tier: ['big', 'mid'], decay: 0.12 });
const INK = '#3B2A2A';
const sky = (top, bot) => ({ p: 0.1, draw: (c, t, v) => { const g = c.createLinearGradient(0, v.y0, 0, v.y1); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); } });
const hill = (p, col, y, amp = 260) => ({ p, draw: (c, t, v) => { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(v.x0, y); c.quadraticCurveTo(540, y - amp, v.x1, y - 40); c.lineTo(v.x1, v.y1); c.lineTo(v.x0, v.y1); c.closePath(); c.fill(); c.stroke(); } });

// S01｜0–4｜第一句：黄昏山坡，小白站着跟着底鼓点头；朵从右边走进来（正面踩步，眼睛瞟向左），停下转向镜头挥手
const S01_CAM = [[0, { zoom: 1.08, x: 40, y: 30 }], [4, { zoom: 1, x: 0, y: 0 }]];
export function s01(ctx, t) {
  const cam = camAt(t, S01_CAM);
  const nod = 5 * mu.pulse('kick', t, { tier: 'big', decay: 0.18 });
  const walkU = clamp((t - 0.3) / 2.3, 0, 1), dx = lerp(1250, 720, walkU);
  drawFlat(ctx, t, cam, [
    sky('#F2A65A', '#FBD9A8'),
    hill(0.4, '#C98E7A', 1250),
    { p: 1, draw: (c) => {
      hill(1, '#8FB07A', 1500).draw(c, t, { x0: -300, x1: W + 300, y0: -300, y1: H + 300 });
      scatter(c, t, { y0: 1380, y1: 1700, n: 40, wind: WIND, mu });
      xiaobai(c, 360, GY, S0, chibiMix(chibiIdle(t, 1), { eyes: t > GRID.at(4) ? 'happy' : 'open', mouth: 'smile', hop: nod, squash: snareSquash(t) }));
      const turn = chibiTurn(t, 2.65, 0.3, -1, 0);
      const o = walkU < 1 ? chibiWalk(t, -1) : chibiMix(chibiIdle(t, 2), turn, { eyes: 'happy', mouth: 'open', arms: t > 3.05 ? 'wave' : 'down' });
      duo(c, dx, GY, S0, chibiMix(o, { squash: snareSquash(t - 0.03) }));
    } },
    { p: 1.3, draw: (c) => scatter(c, t, { y0: 1860, y1: 1980, n: 18, seed: 4, kinds: ['tuft', 'grass', 'flower'], wind: WIND, mu, size: 2.2 }) }, // 前景草丛（比人物动得多一点）
  ]);
}

// S02｜4–8｜第二句：夜里的山坡，路灯下两人坐着看星星；镜头慢慢推近；结尾淡出
const S02_CAM = [[4, { zoom: 1, y: -40 }], [8, { zoom: 1.1, y: 30 }]];
export function s02(ctx, t) {
  const cam = camAt(t, S02_CAM);
  drawFlat(ctx, t, cam, [
    sky('#2E3466', '#8A6F9E'),
    { p: 0.15, draw: (c) => { const R = rng(3); for (let i = 0; i < 40; i++) { const x = R() * 1400 - 160, y = R() * 900, k = 0.5 + 0.5 * Math.sin(t * (1 + R() * 2) + R() * 9); glow(c, x, y, 6, '#FFF6D8', 0.5 * k + 0.3 * mu.pulse('hats', t, { decay: 0.12 })); } } }, // 星星跟镲闪
    hill(0.4, '#5A5A86', 1300),
    { p: 1, draw: (c) => {
      hill(1, '#4E6E5E', 1560, 180).draw(c, t, { x0: -300, x1: W + 300, y0: -300, y1: H + 300 });
      // 路灯：灯杆 + 光锥（亮度跟底鼓呼吸）
      c.fillStyle = '#3A3550'; c.fillRect(888, 1000, 14, 640); c.beginPath(); c.roundRect(860, 980, 70, 40, 10); c.fill();
      lightCone(c, 895, 1020, { len: 620, top: 50, bottom: 360, a: 0.26 + 0.1 * mu.pulse('kick', t, { decay: 0.25 }) });
      const sway = 6 * mu.pulse('kick', t, { decay: 0.2 });
      xiaobai(c, 370, 1640, S0, chibiMix(chibiIdle(t, 3), { legs: 'sit', look: 0.5, eyes: 'open', mouth: 'smile', hop: sway }));
      duo(c, 690, 1640, S0, chibiMix(chibiIdle(t, 4), { legs: 'sit', look: -0.5, eyes: 'happy', mouth: 'smile', blush: 'hot', hop: sway * 0.8 }));
    } },
  ]);
  const f = smooth(DURATION - 0.5, DURATION, t);
  if (f > 0) { ctx.fillStyle = `rgba(239,230,216,${clamp(f)})`; ctx.fillRect(0, 0, W, H); }
}
