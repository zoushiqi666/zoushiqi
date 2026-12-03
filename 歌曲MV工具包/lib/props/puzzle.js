// 拼图：单块拼图路径、整面拼图墙、拼图块、配色
import { PAL } from '../core/common.js';
import { rgba, rng } from '../core/util.js';
import { INK } from '../scenes/elements.js';

export function edge(p, ax, ay, bx, by, tab) {
  if (!tab) { p.lineTo(bx, by); return; }
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = uy, ny = -ux;
  const P = (s, h) => [ax + ux * L * s + nx * L * h * tab, ay + uy * L * s + ny * L * h * tab];
  p.lineTo(...P(0.37, 0));
  p.bezierCurveTo(...P(0.42, 0.07), ...P(0.31, 0.26), ...P(0.5, 0.27));
  p.bezierCurveTo(...P(0.69, 0.26), ...P(0.58, 0.07), ...P(0.63, 0));
  p.lineTo(bx, by);
}
// 一块拼图：左上角 (x,y)，边长 s，tabs = [上, 右, 下, 左]，1 凸出、-1 凹进、0 平边
export function piecePath(x, y, s, tabs) {
  const p = new Path2D(); p.moveTo(x, y);
  edge(p, x, y, x + s, y, tabs[0]); edge(p, x + s, y, x + s, y + s, tabs[1]);
  edge(p, x + s, y + s, x, y + s, tabs[2]); edge(p, x, y + s, x, y, tabs[3]);
  p.closePath(); return p;
}
export const hsgn = (i, j, s) => (rng(((i + 50) * 7919 + (j + 50) * 104729 + s * 31) >>> 0)() > 0.5 ? 1 : -1);
export const tabsAt = (i, j, seed = 1) => [-hsgn(i, j - 1, seed), hsgn(i, j, seed + 7), hsgn(i, j, seed), -hsgn(i - 1, j, seed + 7)];
// 一面拼图墙：从 (x0,y0) 起铺 cols×rows 块；col(i,j) 返回颜色；skip(i,j) 为真的格子留空
export function drawWall(ctx, x0, y0, s, cols, rows, col, { seed = 1, line = 3, ink = 0.35, skip } = {}) {
  ctx.lineJoin = 'round';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (skip && skip(i, j)) continue;
    const p = piecePath(x0 + i * s, y0 + j * s, s, tabsAt(i, j, seed));
    ctx.fillStyle = col(i, j); ctx.fill(p);
    ctx.lineWidth = line; ctx.strokeStyle = rgba(PAL.ink, ink); ctx.stroke(p);
  }
}
export const pick = (arr, i, j, s = 1) => arr[Math.floor(rng((i + 99) * 131 + (j + 99) * 977 + s)() * arr.length)];
export function puzzlePiece(ctx, cx, cy, s, col, rot = 0, tabs = [1, -1, 1, -1], line = 3) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  const p = piecePath(-s / 2, -s / 2, s, tabs);
  ctx.fillStyle = col; ctx.fill(p); ctx.lineWidth = line; ctx.strokeStyle = PAL.ink; ctx.stroke(p);
  ctx.restore();
}
export const GREY_WALL = ['#d9d6d0', '#cfcfcc', '#dedad3', '#c9ccd0', '#d4d1ca', '#c8c4bc'];
export const COLOR_WALL = ['#bcd7ea', '#f2b6c6', '#f5d58a', '#cfe3f0', '#f7c6d0', '#e9d9a8'];
// 单块拼图（带投影）
export function pieceAt(ctx, x, y, s, tabs, col, line = 3, sh = 0.18) {
  const p = piecePath(x, y, s, tabs);
  ctx.save(); ctx.translate(6, 10); ctx.fillStyle = `rgba(60,45,30,${sh})`; ctx.fill(p); ctx.restore();
  ctx.fillStyle = col; ctx.fill(p); ctx.lineWidth = line; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(p);
  return p;
}
