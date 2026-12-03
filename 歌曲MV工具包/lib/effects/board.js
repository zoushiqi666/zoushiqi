// 拼图化缩小（片尾常用）：整个画面先浮出一层拼图缝，再缩成一块带白边和投影的“拼好的拼图”，留出位置写片名
//   puzzleBoard(ctx, img, u, { lineA, w1, y1, cols, seed })
//     img   要缩小的画面（离屏画布，比如 off('board') 画好的上一镜）
//     u     缩小进度 0～1（建议先 ease 一下）；lineA 拼图缝的浓度 0～1（通常比缩小早一点出现）
//     w1    缩完后的宽度；y1 缩完后上边缘的位置；cols 横向几块（块是正方形）；seed 拼图凹凸
// 返回缩完的位置 { x, y, w, h }，方便在下面写字
import { PAL } from '../core/common.js';
import { W, H } from '../core/stage.js';
import { rgba, lerp } from '../core/util.js';
import { piecePath, tabsAt } from '../props/puzzle.js';

export function puzzleBoard(ctx, img, u, { lineA = 1, w1 = 640, y1 = 150, cols = 5, seed = 23 } = {}) {
  const bw = lerp(W, w1, u), bh = bw * H / W, bx = (W - bw) / 2, by = lerp(0, y1, u);
  ctx.fillStyle = 'rgba(70,50,30,0.22)'; ctx.fillRect(bx + 12, by + 16, bw, bh);
  ctx.drawImage(img, bx, by, bw, bh);
  const s = bw / cols, rows = Math.ceil(bh / s);
  ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const p = piecePath(bx + i * s, by + j * s, s, tabsAt(i, j, seed)); ctx.lineWidth = 2.4; ctx.strokeStyle = `rgba(255,255,255,${0.6 * lineA})`; ctx.stroke(p); ctx.lineWidth = 1.1; ctx.strokeStyle = rgba(PAL.ink, 0.28 * lineA); ctx.stroke(p); }
  ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = '#fbf8f1'; ctx.strokeRect(bx, by, bw, bh); ctx.lineWidth = 2.5; ctx.strokeStyle = rgba(PAL.ink, 0.6); ctx.strokeRect(bx - 3, by - 3, bw + 6, bh + 6);
  return { x: bx, y: by, w: bw, h: bh };
}
