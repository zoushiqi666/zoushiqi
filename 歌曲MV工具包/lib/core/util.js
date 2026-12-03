// 通用小工具：缓动、透明度、镜头（推拉摇）
import { clamp, smooth } from './common.js';
export { clamp, lerp, smooth, rng, rgba, mix } from './common.js';

export const ease = (x) => smooth(0, 1, x);
export const backOut = (x, c = 1.5) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const TAU = Math.PI * 2;
export function withAlpha(ctx, a, fn) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= Math.min(1, a); fn(); ctx.restore(); }
export function cam(ctx, z, fx, fy, sx, sy, fn) { ctx.save(); ctx.translate(sx, sy); ctx.scale(z, z); ctx.translate(-fx, -fy); fn(); ctx.restore(); }
export const easeIn = (x) => Math.pow(clamp(x), 2);
// 推近（只动镜头，不晃）：在 [a,b] 推到 z，[c,d] 退回
export function pushK(t, a, b, c, d) { return smooth(a, b, t) * (1 - smooth(c, d, t)); }
