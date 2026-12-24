// 离屏画布：转场、角色层、拍立得这类需要“先画到一张图上再处理”的地方用
import { W, H } from './stage.js';

export const OFFS = {};
// 优先用页面里的 canvas（SVG 滤镜 url(#…) 只在页面 canvas 上生效，比如线条微颤）；没有页面时才用 OffscreenCanvas
export function newCanvas() { return typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : new OffscreenCanvas(W, H); }
export function off(name) {
  let c = OFFS[name];
  if (!c || c.width !== W || c.height !== H) c = OFFS[name] = newCanvas(); // 画布尺寸变了就重建
  const x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  x.clearRect(0, 0, W, H); x.lineJoin = 'round'; x.lineCap = 'round';
  return [c, x];
}
