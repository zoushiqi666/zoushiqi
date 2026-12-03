// 离屏画布：转场、角色层、拍立得这类需要“先画到一张图上再处理”的地方用
import { W, H } from './stage.js';

export const OFFS = {};
export function newCanvas() { return typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }); }
export function off(name) {
  let c = OFFS[name];
  if (!c || c.width !== W || c.height !== H) c = OFFS[name] = newCanvas(); // 画布尺寸变了就重建
  const x = c.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.filter = 'none'; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  x.clearRect(0, 0, W, H); x.lineJoin = 'round'; x.lineCap = 'round';
  return [c, x];
}
