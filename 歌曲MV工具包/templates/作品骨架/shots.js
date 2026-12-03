// 镜头：每个镜头是 sNN(ctx, t)，按成片时刻 t 画一整屏（t 可能在镜头区间外，转场时会用到）
// 写法：背景（场景预设或自己画）→ 角色（画在 cutout 投影层里）→ 道具 / 特效 → 字卡
// 写完运行 node <工具包>/tools/auto-import.cjs shots.js 自动补 import，再用 check-imports.cjs 查一遍
// ---- 自动 import 开始（tools/auto-import.cjs 生成，不要手改）----
import { W, H } from '__LIB__/core/stage.js';
import { ease, smooth, lerp, clamp, cam } from '__LIB__/core/util.js';
import { beatGrid } from '__LIB__/rhythm/beat.js';
import { sparkles } from '__LIB__/effects/paint.js';
import { sunnyHills, sunsetShore, groundY } from '__LIB__/scenes/presets.js';
import { xb, idleO, exprTrack } from '__LIB__/characters/pose.js';
import { cutout } from '__LIB__/characters/layer.js';
import { potDuo } from '__LIB__/characters/duo-pot.js';
import { lyricCards } from '__LIB__/lyrics/cards.js';
import * as M from '__LIB__/characters/motion.js';
// ---- 自动 import 结束 ----

// 节拍网格：用 tools/beatgrid.py 测出来填这里
export const GRID = beatGrid(120, 0.0), BPM = GRID.bpm, BEAT0 = GRID.beat0;
export const DURATION = 8;

// 逐字时刻：每句 { text, ts: [每个字出现的时刻] }（用 tools/lyric-onsets.py 测，或按人声手工标）
export const L = {
  l1: { text: '第一句歌词', ts: [0.5, 0.75, 1.0, 1.25, 1.5] },
  l2: { text: '第二句歌词', ts: [4.5, 4.75, 5.0, 5.25, 5.5] },
};

// 角色大小（竖屏）：全景 420，中景 500；朵默认是小白的 0.45 倍
const S0 = 420, DR = 0.45;

// S01｜0–4｜第一句：晴天山丘，小白站在左边，朵在右边跟着节拍摇
export function s01(ctx, t) {
  const z = lerp(1.15, 1, ease(t / 3)); // 开场缓缓拉远
  cam(ctx, z, W / 2, H * 0.6, W / 2, H * 0.6, () => {
    sunnyHills(ctx, t);
    const gy = groundY();
    const o = exprTrack(t, [[0, { look: 0.6, mouth: 'small' }], [GRID.at(4), { eyes: 'happy', mouth: 'open', blush: 1.5 }]], 0.12);
    cutout(ctx, (c) => {
      xb(c, W * 0.33, gy, S0, M.combine(o, idleO(t, 1)));
      potDuo(c, W * 0.68, gy, S0 * DR, { open: 1, lean: M.duoSway(t, BPM / 2, BEAT0, 0.12) }, { bow: 1, t });
    });
  });
  lyricCards(ctx, t, L.l1, { y: 260, seed: 1 });
}

// S02｜4–8｜第二句：日落海边，朵放大，小白笑
export function s02(ctx, t) {
  sunsetShore(ctx, t);
  const gy = groundY();
  cutout(ctx, (c) => {
    xb(c, W * 0.32, gy, S0, M.combine({ eyes: 'happy', mouth: 'smile', blush: 1.6, yaw: 0.25 }, idleO(t, 2)));
    potDuo(c, W * 0.66, gy, S0 * 0.55, { open: 1, lean: M.duoBreeze(t) * 0.3 }, { stemBow: 1, t });
  });
  sparkles(ctx, t, W * 0.66, gy - 300, 200, 8, 5);
  lyricCards(ctx, t, L.l2, { y: 260, seed: 2 });
  const f = smooth(DURATION - 0.5, DURATION, t);
  if (f > 0) { ctx.fillStyle = `rgba(239,230,216,${clamp(f)})`; ctx.fillRect(0, 0, W, H); }
}
