// 角色层：把角色先画到离屏画布，再整体加一层很淡的接地投影
import { off } from '../core/canvas.js';

// 角色层：画好后整体加一层很淡的投影，让角色落在场景里（不加白纸边）
export let CUT_BUSY = false;
export function cutout(ctx, fn, sh = 0.2) {
  if (CUT_BUSY) { fn(ctx); return; }
  CUT_BUSY = true;
  const [c, x] = off('cut');
  x.setTransform(ctx.getTransform());
  fn(x);
  CUT_BUSY = false;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = `drop-shadow(3px 6px 5px rgba(50,35,20,${sh}))`;
  ctx.drawImage(c, 0, 0);
  ctx.restore();
}
