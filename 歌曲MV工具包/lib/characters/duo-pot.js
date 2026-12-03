// 陶盆里的朵：朵 + 陶盆 + 蝴蝶结；花心位置；土面高度
import { drawDuo } from './duo.js';
import { pot, bow } from '../props/items.js';

export function duoCore(x, soil, fs, lean = 0, wilt = 0) {
  const k = fs / 160, tx = 126 * 0.42 * wilt, ty = -126 * (1 - 0.3 * wilt);
  return [x + (tx * Math.cos(lean) - ty * Math.sin(lean)) * k, soil + (tx * Math.sin(lean) + ty * Math.cos(lean)) * k];
}
// 陶盆 + 朵：fs 是朵（不含盆）的高度，盆高 = 朵的 40%
export function potDuo(ctx, x, gy, fs, o = {}, { bow: withBow = 0, stemBow = 0, t = 0 } = {}) {
  const ph = fs * 0.4;
  const soil = pot(ctx, x, gy, ph);
  drawDuo(ctx, x, soil, fs, o);
  if (withBow > 0) bow(ctx, x, soil + ph * 0.42, ph * 0.3, t, withBow);
  if (stemBow > 0) bow(ctx, x + 1, soil - fs * 0.24, fs * 0.11, t, stemBow);
  return { soil, core: duoCore(x, soil, fs, o.lean ?? 0, o.wilt ?? 0) };
}
export function potSoil(gy, fs) { const ph = fs * 0.4; return gy - ph + ph * 0.26 * 0.25; }
