// 小白的常用姿势和位置：脚底定位、呼吸眨眼、捧东西的手、手和头的位置；表情 / 姿势平滑过渡
import { drawXiaobai } from './xiaobai.js';
import * as M from './motion.js';

export const xb = (ctx, x, gy, S, o) => drawXiaobai(ctx, x, gy - 4 * S / 104, S, o);
export const idleO = (t, seed = 3) => { const i = M.idle(t, seed); return { squash: i.squash, blink: i.blink }; };
export const CUP = [{ x: -16, y: -38, ang: -0.85, front: true }, { x: 16, y: -38, ang: 0.85, front: true }];
export function handR(x, gy, S, armR, drop = 0) { const k = S / 104, fy = gy - 4 * k; return [x + (28 + 20 * Math.sin(armR)) * k, fy + (-42 + drop + 20 * Math.cos(armR)) * k]; }
export function headC(x, gy, S, drop = 0) { const k = S / 104; return [x, gy - 4 * k + (-72 + drop) * k]; }
// 表情 / 姿势时间轴：keys = [[时刻, 参数], ...]；切换点前后 half 秒用 blendExpr 过渡（数值缓动、中点眨一下眼），不再瞬间跳变
export function exprTrack(t, keys, half = 0.12) {
  let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  if (i + 1 < keys.length && t > keys[i + 1][0] - half) return M.blendExpr(keys[i][1], keys[i + 1][1], (t - (keys[i + 1][0] - half)) / (2 * half));
  if (i > 0 && t < keys[i][0] + half) return M.blendExpr(keys[i - 1][1], keys[i][1], (t - (keys[i][0] - half)) / (2 * half));
  return keys[i][1];
}
