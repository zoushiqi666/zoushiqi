// 涟漪翻牌：一面拼图墙以 center 为圆心，一块块像卡片一样翻面（从 A 面翻到 B 面），像涟漪一样往外扩散
// o 参数：
//   x0, y0   墙左上角；P 每块边长；cols, rows 列数行数；seed 拼图凹凸的随机种子
//   center   涟漪中心 [x, y]；start 第一块开始翻的时刻；flip 每块翻多久（秒）；delay 离中心每远一块多等多久
//   radius   翻到多远（单位：块）；soft 从多远开始，B 面颜色渐渐混回 A 面（外圈柔和过渡）
//   colorA(i, j) / colorB(i, j)  两面的颜色；ink 描边浓度
// 墙后面的底色 / 光晕由调用方先画好（翻面时会从缝里透出来）
import { PAL } from '../core/common.js';
import { rgba, mix, clamp, smooth } from '../core/util.js';
import { piecePath, tabsAt } from '../props/puzzle.js';

export function rippleFlipWall(ctx, t, o) {
  const { x0, y0, P, cols, rows, center: rc, start, flip = 0.34, delay = 0.12, radius = 2.4, soft = 1.5, colorA, colorB, seed = 5, ink = 0.55 } = o;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const cx = x0 + (i + 0.5) * P, cy = y0 + (j + 0.5) * P, d = Math.hypot(cx - rc[0], cy - rc[1]) / P;
    const k = d < radius ? clamp((t - start - d * delay) / flip) : 0, e = smooth(0, 1, k);
    const grey = colorA(i, j), colr = mix(colorB(i, j), grey, clamp((d - soft) / (radius - soft)) * 0.6);
    const sx = Math.max(0.03, Math.abs(Math.cos(e * Math.PI))), lift = Math.sin(e * Math.PI);
    const p = piecePath(x0 + i * P, y0 + j * P, P, tabsAt(i, j, seed));
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sx, 1 + 0.05 * lift); ctx.translate(-cx, -cy);
    if (lift > 0.02) { ctx.save(); ctx.translate(8 * lift, 14 * lift); ctx.fillStyle = `rgba(60,45,30,${0.22 * lift})`; ctx.fill(p); ctx.restore(); }
    ctx.fillStyle = e < 0.5 ? mix(grey, '#9e988e', lift * 0.35) : mix(colr, '#ffffff', lift * 0.25); ctx.fill(p);
    ctx.lineWidth = 3; ctx.strokeStyle = rgba(PAL.ink, ink); ctx.stroke(p);
    ctx.restore();
  }
}
