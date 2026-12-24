// 老城街景积木（来自《鼓楼》）：天色时钟、夕阳、可熄灭的灯笼、炊烟、团状树、四合院灰瓦顶、中式屋顶、无脸路人、鸽子
// 画法和角色统一：暖深棕描边 + 平涂。随机都用 rng(种子)，逐帧渲染不闪
import { W } from '../core/stage.js';
import { clamp, lerp, rng, rgba, mix, withAlpha, TAU } from '../core/util.js';
import { PAL } from '../core/common.js';
import { glow } from '../effects/paint.js';
import { lantern } from '../props/items.js';

const INKA = 0.85;
function fs(ctx, p, col, w = 4, a = INKA) { ctx.fillStyle = col; ctx.fill(p); ctx.lineWidth = w; ctx.strokeStyle = rgba(PAL.ink, a); ctx.stroke(p); }

// ---------- 全局天色时钟 ----------
// skyClock(关键帧, 总时长, { sun: [开头太阳高度, 结尾太阳高度] }) → 函数 (t) => { top, mid, hor, u, sunH, warm }
//   关键帧：[[时刻, [天顶, 天中, 地平线]], …]，时刻从小到大；sunH 是太阳离地平线的高度（画面高度的比例，负数 = 落到地平线下）
//   所有镜头都从同一个时钟取天色和太阳位置，转场时不会出现两个太阳
//   例（《鼓楼》黄昏 18.81 秒，橙 → 粉紫）：
//     const duskAt = skyClock([[0, ['#F2A65A', '#F4B8A8', '#FBD9A8']], [9.4, ['#B7958F', '#DEB6B8', '#F6C9A4']], [18.81, ['#7C83B8', '#C9A3C8', '#F2B8A0']]], 18.81);
export function skyClock(keys, duration, { sun = [0.18, -0.02] } = {}) {
  return (t) => {
    const tt = clamp(t, keys[0][0], keys[keys.length - 1][0]);
    let i = 0; while (i + 2 < keys.length && tt >= keys[i + 1][0]) i++;
    const [a0, c0] = keys[i], [a1, c1] = keys[i + 1], k = (tt - a0) / (a1 - a0);
    const [top, mid, hor] = c0.map((c, j) => mix(c, c1[j], k));
    const u = clamp(t, 0, duration) / duration;
    return { top, mid, hor, u, sunH: lerp(sun[0], sun[1], u), warm: 1 - u };
  };
}
// 天空渐变：从 y0 到 y1，用时钟给的三个颜色
export function skyGrad(ctx, d, y0, y1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, d.top); g.addColorStop(0.55, d.mid); g.addColorStop(1, d.hor);
  ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
}
// 夕阳：越接近结尾越橙、光晕越弱；画在地面之前，落到地平线下就被地面盖住
export function sunDisc(ctx, x, y, r, d) {
  glow(ctx, x, y, r * 4.2, '#FFD9A0', 0.75 * (0.5 + 0.5 * d.warm));
  const p = new Path2D(); p.arc(x, y, r, 0, TAU);
  fs(ctx, p, mix('#FFE7A8', '#F6B07A', d.u), Math.max(2, r * 0.06), 0.5);
}

// ---------- 灯笼（能亮、能灭） ----------
// lampLit(ctx, x, y, 大小, t, 相位, 亮度 0～1)：0 是没亮的暗红灯笼，1 是 props/items.js 的亮灯笼（带光晕），中间按亮度叠加
//   依次亮起：lampLit(..., smooth(t0 + i * 0.08, t0 + i * 0.08 + 0.6, t))
export function lampLit(ctx, x, y, s, t, ph, lit) {
  if (lit < 1) withAlpha(ctx, 1 - lit, () => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.6 + ph) * 0.06);
    const p = new Path2D(); p.roundRect(-s * 0.42, -s * 0.55, s * 0.84, s * 1.1, s * 0.3);
    fs(ctx, p, '#A9473A', Math.max(1.5, s * 0.08));
    ctx.fillStyle = '#7A2E26'; ctx.fillRect(-s * 0.28, -s * 0.62, s * 0.56, s * 0.1); ctx.fillRect(-s * 0.28, s * 0.52, s * 0.56, s * 0.1);
    ctx.restore();
  });
  if (lit > 0) withAlpha(ctx, lit, () => lantern(ctx, x, y, s, t, ph));
}

// ---------- 环境 ----------
// 炊烟：从 (x, y) 往上飘、变大、变淡；s 缩放，seed 让几缕烟不同步
export function smoke(ctx, t, x, y, s = 1, seed = 1) {
  for (let i = 0; i < 5; i++) {
    const u = ((t * 0.28 + i / 5 + seed * 0.13) % 1), r = (8 + u * 26) * s;
    withAlpha(ctx, (1 - u) * 0.5, () => { ctx.fillStyle = '#F7EFE8'; ctx.beginPath(); ctx.arc(x + Math.sin(u * 5 + seed) * 14 * s + u * 30 * s, y - u * 160 * s, r, 0, TAU); ctx.fill(); });
  }
}
// 团状树（槐树之类）：(x, y) 是树干底部附近，r 是树冠大小；树冠随风极轻微地动
//   先描粗边再整体填色，只留外轮廓（不会出现一圈圈的描边）
export function tree(ctx, x, y, r, col, t, seed = 1) {
  const R = rng(seed);
  const trunk = new Path2D(); trunk.rect(x - r * 0.1, y - r * 0.2, r * 0.2, r * 0.9);
  fs(ctx, trunk, '#6E5444', Math.max(1.5, r * 0.04));
  const p = new Path2D();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + R(), rr = r * (0.45 + R() * 0.2); p.moveTo(x + Math.cos(a) * r * 0.42 + rr, y - r * 0.55 + Math.sin(a) * r * 0.3); p.arc(x + Math.cos(a) * r * 0.42, y - r * 0.55 + Math.sin(a) * r * 0.3 + Math.sin(t * 1.1 + i) * r * 0.015, rr, 0, TAU); }
  const lw = Math.max(1.5, r * 0.035);
  ctx.lineWidth = lw * 2; ctx.strokeStyle = rgba(PAL.ink, INKA); ctx.stroke(p);
  ctx.fillStyle = col; ctx.fill(p);
  withAlpha(ctx, 0.25, () => { ctx.fillStyle = '#FFF4D6'; ctx.beginPath(); ctx.ellipse(x - r * 0.2, y - r * 0.85, r * 0.28, r * 0.16, -0.3, 0, TAU); ctx.fill(); });
}

// ---------- 建筑 ----------
// 四合院灰瓦顶（侧面看）：(x, y) 是左边、墙顶；w 宽、h 高；一道梯形屋顶 + 瓦垄线 + 白墙。远小近大排几排就是一片胡同
export function hutongRoof(ctx, x, y, w, h, roofCol, wallCol) {
  const wall = new Path2D(); wall.rect(x + w * 0.06, y, w * 0.88, h * 0.9);
  fs(ctx, wall, wallCol, Math.max(1, h * 0.04));
  const roof = new Path2D(); roof.moveTo(x, y + h * 0.1); roof.lineTo(x + w * 0.12, y - h * 0.55); roof.lineTo(x + w * 0.88, y - h * 0.55); roof.lineTo(x + w, y + h * 0.1); roof.closePath();
  fs(ctx, roof, roofCol, Math.max(1, h * 0.05));
  ctx.strokeStyle = rgba(PAL.ink, 0.25); ctx.lineWidth = Math.max(0.8, h * 0.025);
  for (let i = 1; i < 8; i++) { const xx = x + w * 0.12 + (w * 0.76 * i) / 8; ctx.beginPath(); ctx.moveTo(xx, y - h * 0.5); ctx.lineTo(xx + (xx - x - w / 2) * 0.12, y + h * 0.05); ctx.stroke(); }
}
// 中式屋顶（正面看，庑殿 / 歇山的简化）：x 中心，y 屋檐底边，w 宽，h 高；檐角上翘，带瓦垄线和正脊
//   叠两层就是楼阁：hipRoof(ctx, 540, 900, 1000, 120, 灰) + 二层墙 + hipRoof(ctx, 540, 620, 760, 170, 灰)
export function hipRoof(ctx, x, y, w, h, col, lw = 4) {
  const p = new Path2D();
  p.moveTo(x - w / 2, y - h * 0.18);
  p.quadraticCurveTo(x - w * 0.42, y, x - w * 0.34, y);
  p.lineTo(x + w * 0.34, y);
  p.quadraticCurveTo(x + w * 0.42, y, x + w / 2, y - h * 0.18);
  p.quadraticCurveTo(x + w * 0.36, y - h * 0.45, x + w * 0.26, y - h);
  p.lineTo(x - w * 0.26, y - h);
  p.quadraticCurveTo(x - w * 0.36, y - h * 0.45, x - w / 2, y - h * 0.18);
  p.closePath();
  fs(ctx, p, col, lw);
  ctx.save(); ctx.clip(p); ctx.strokeStyle = rgba(PAL.ink, 0.22); ctx.lineWidth = lw * 0.5;
  for (let i = -14; i <= 14; i++) { const xx = x + (i / 14) * w * 0.48; ctx.beginPath(); ctx.moveTo(xx * 0.55 + x * 0.45, y - h); ctx.lineTo(xx, y); ctx.stroke(); }
  ctx.restore();
  const ridge = new Path2D(); ridge.roundRect(x - w * 0.28, y - h - h * 0.12, w * 0.56, h * 0.14, h * 0.05);
  fs(ctx, ridge, mix(col, '#3A3436', 0.25), lw * 0.8);
}

// ---------- 路人和鸟 ----------
// 路人剪影（无脸，不抢主角）：(x, y) 脚底，s 身高，ph 走路相位；kind 0 普通、1 推自行车、2 牵小狗
export const PEOPLE = ['#8C7B8F', '#A38A7A', '#7F8C99', '#B39A88', '#6F7A8A', '#9A8578'];
export function person(ctx, x, y, s, col, ph, kind = 0) {
  const bob = Math.abs(Math.sin(ph)) * s * 0.03, lw = Math.max(1.2, s * 0.03);
  if (kind === 1) { // 推着的自行车在身体右侧：前后两个轮子 + 车架 + 车把
    const bx = x + s * 0.42;
    ctx.lineWidth = lw * 1.4; ctx.strokeStyle = rgba(PAL.ink, 0.7);
    for (const wy of [y - s * 0.16, y - s * 0.78]) { ctx.beginPath(); ctx.arc(bx, wy, s * 0.16, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(bx, y - s * 0.16); ctx.lineTo(bx, y - s * 0.78); ctx.moveTo(bx - s * 0.13, y - s * 0.5); ctx.lineTo(bx + s * 0.13, y - s * 0.5); ctx.stroke();
  }
  if (kind === 2) { const dog = new Path2D(); dog.ellipse(x - s * 0.42, y - s * 0.1, s * 0.16, s * 0.09, 0, 0, TAU); dog.moveTo(x - s * 0.52, y - s * 0.18); dog.arc(x - s * 0.58, y - s * 0.2, s * 0.07, 0, TAU); fs(ctx, dog, mix(col, '#F3E6D4', 0.4), lw); ctx.strokeStyle = rgba(PAL.ink, 0.6); ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.moveTo(x - s * 0.15, y - s * 0.45); ctx.lineTo(x - s * 0.52, y - s * 0.2); ctx.stroke(); }
  const body = new Path2D(); body.roundRect(x - s * 0.2, y - s * 0.72 - bob, s * 0.4, s * 0.68, s * 0.18);
  fs(ctx, body, col, lw, 0.6);
  const head = new Path2D(); head.arc(x, y - s * 0.86 - bob, s * 0.15, 0, TAU);
  fs(ctx, head, mix(col, '#2E2633', 0.25), lw, 0.6);
}
// 鸽子：flying 为真时是两段弧线的翅膀（深色描边 + 浅色）+ 小身体，flap 是扇翅相位；为假时是停着的小圆身体
export function pigeon(ctx, x, y, s, flap, col, flying = true) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round';
  if (flying) {
    const a = Math.sin(flap) * 0.7;
    const wing = () => { ctx.beginPath(); ctx.moveTo(-s, -s * 0.3 * (1 + a)); ctx.quadraticCurveTo(-s * 0.45, -s * (0.55 + a * 0.5), 0, 0); ctx.quadraticCurveTo(s * 0.45, -s * (0.55 + a * 0.5), s, -s * 0.3 * (1 + a)); ctx.stroke(); };
    ctx.strokeStyle = rgba(PAL.ink, 0.55); ctx.lineWidth = Math.max(3, s * 0.16) + 3; wing();
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * 0.16); wing();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, s * 0.05, s * 0.22, s * 0.14, 0, 0, TAU); ctx.fill();
  } else {
    const p = new Path2D(); p.ellipse(0, -s * 0.3, s * 0.42, s * 0.3, 0, 0, TAU); p.moveTo(s * 0.5, -s * 0.62); p.arc(s * 0.32, -s * 0.62, s * 0.18, 0, TAU);
    fs(ctx, p, col, Math.max(1, s * 0.08), 0.6);
  }
  ctx.restore();
}
