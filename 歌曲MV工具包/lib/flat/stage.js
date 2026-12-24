// 平面舞台：一个镜头 = 2～3 层平面图（远景 / 场景 / 人物），像剪纸贴画叠在一起；相机只做平移、推拉、轻微旋转
//   全部直接画在主画布上：不开离屏画布、不用模糊滤镜、不逐层加纹理，低配电脑也跑得动
//
// 层（layer）：{ p 视差系数, draw(ctx, t, view), alpha, name }
//   p：1 = 人物所在的场景层（相机移多少它移多少）；<1 越远越少动（天空 0.1、远景 0.4、中景 0.7）；>1 是镜头前的前景（1.3）
//   draw 里照常按 1080×1920（或横屏 1920×1080）的坐标画；view = 这一层此刻能看到的范围，背景请铺满 view
//
// 相机：{ x, y 平移（像素，按 p = 1 的层算）, zoom 推拉倍数（1 = 原样）, roll 旋转（弧度）, cx, cy 推拉中心（默认画面中心） }
//   camAt(t, 关键帧)：[[时刻, { x, y, zoom… , ease }], …] 之间插值；ease: 'linear' | 'in' | 'out' | 'smooth'（默认）
//
// 用法：
//   drawFlat(ctx, t, camAt(t, CAM), [
//     { p: 0.2, draw: (c, t, v) => { 天空铺满 v } },
//     { p: 1, draw: (c, t) => { 街道、人物 } },
//   ])
//   project(cam, p, [x, y]) → 某一层上的点此刻在屏幕上的位置（字卡、特效对齐用）
import { W, H } from '../core/stage.js';
import { clamp } from '../core/util.js';

const smooth01 = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const CAM0 = { x: 0, y: 0, zoom: 1, roll: 0 };

export function camAt(t, keys) {
  if (!keys.length) return { ...CAM0 };
  if (t <= keys[0][0]) return { ...CAM0, ...keys[0][1] };
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1];
    if (t < t1) {
      let u = (t - t0) / Math.max(1e-6, t1 - t0);
      const e = b.ease || 'smooth';
      u = e === 'linear' ? u : e === 'in' ? u * u * u : e === 'out' ? 1 - Math.pow(1 - u, 3) : smooth01(u);
      const A = { ...CAM0, ...a }, B = { ...CAM0, ...a, ...b }, o = {};
      for (const k of Object.keys(B)) o[k] = typeof B[k] === 'number' && typeof A[k] === 'number' ? A[k] + (B[k] - A[k]) * u : B[k];
      return o;
    }
  }
  return { ...CAM0, ...keys[keys.length - 1][1] };
}

// 一层在屏幕上的变换：远的层平移、推拉都少一点
export function layerMatrix(cam, p = 1) {
  const c = { ...CAM0, ...cam };
  const cx = c.cx ?? W / 2, cy = c.cy ?? H / 2, z = 1 + (c.zoom - 1) * p;
  return new DOMMatrix().translateSelf(cx, cy).rotateSelf((c.roll * 180) / Math.PI * Math.min(1, p)).scaleSelf(z, z).translateSelf(-cx - c.x * p, -cy - c.y * p);
}
export function project(cam, p, [x, y]) { const q = layerMatrix(cam, p).transformPoint(new DOMPoint(x, y)); return [q.x, q.y]; }
export function unproject(cam, p, [x, y]) { const q = layerMatrix(cam, p).inverse().transformPoint(new DOMPoint(x, y)); return [q.x, q.y]; }

function viewOf(m, pad = 40) {
  const inv = m.inverse(), pts = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => inv.transformPoint(new DOMPoint(x, y)));
  const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y);
  return { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad };
}

// 画整个镜头：层按 p 从小到大（从远到近）画
export function drawFlat(ctx, t, cam, layers) {
  const list = layers.filter(Boolean).map((L, i) => ({ L, i })).sort((a, b) => (a.L.p ?? 1) - (b.L.p ?? 1) || a.i - b.i);
  for (const { L } of list) {
    const m = layerMatrix(cam, L.p ?? 1);
    ctx.save();
    ctx.setTransform(ctx.getTransform().multiply(m));
    if (L.alpha != null) ctx.globalAlpha *= L.alpha;
    L.draw(ctx, t, viewOf(m));
    ctx.restore();
  }
}

// 前景划过：一个大物件从镜头前慢慢横穿，返回它此刻的 x（从 x0 到 x1）
export const passBy = (t, t0, t1, x0, x1) => x0 + (x1 - x0) * clamp((t - t0) / (t1 - t0), 0, 1);
