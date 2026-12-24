// 小白与朵 · 新画风（第 3 版，帽帽画风）在动画里怎么画
//   xiaobai(ctx, x, 脚底y, 身高, 参数)   小白：白色毛线帽 + 浅绿毛衣
//   duo(ctx, x, 脚底y, 身高, 参数)       朵：米白报童帽 + 黑长直 + 小白花 + 红毛衣
// 身高 S = 从朵的帽顶到鞋底的像素（小白的毛球会再高出一点）。竖屏全景 420～520，中景 700 左右
//
// 参数（都可省略）
//   表情  eyes   'open' 'happy' 'closed' 'squeeze'(>_<) 'heart' 'star' 'teary' 'side'(往一边看) 'dot'
//         mouth  'smile' 'open' 'big' 'cat' 'o' 'wobble' 'frown' 'flat' 'grin'
//         brows  'sad' 'firm' 'up'（默认不画眉毛）；blush 'normal' 'hot'(害羞斜线) 'none'
//         blink  0～1，>0.5 时睁着的眼睛闭上（idle 自动给）；look -1～1 眼珠往左 / 右瞟（走路自动给）
//   手    arms   ARMS 里的名字：'down' 'wave' 'cheer' 'hold' 'hug' 'shy' 'heart' 'v' 'salute' 'hips' 'reach'
//         armL / armR  单独指定一只手：{ to: [x, y], ctrl: [x, y], hand: 'fist'|'open'|'v'|'flat'|'none', dir: 手指朝向(度) }
//                      坐标是 512 画布里的（肩膀在 216,354 / 296,354）。混合两个姿势用 mixArm
//   身体  legs   'stand' 'jump' 'sit'；step -1～1 抬脚、stride -1～1 两脚张开 / 并拢（chibiWalk 自动给）；belly 吃撑的圆肚子；back 画背面
//         tilt   歪头（度，正值往右歪）；rock 上半身绕胯部摇（度，腿不动）
//   只有正面和背面（用户定的：不画侧面）。往哪边走靠横移 + 眼睛瞟 + 一点歪头；转向用 chibiTurn
//   贴片感（默认开）：edge 剪纸白边（true / false / 宽度，512 单位，默认 10）；shadow 脚下淡影子（true / false / 透明度）
//   整体  squash 压扁（正）/ 拉长（负）；hop 往上跳多少像素；lean 整个人倾斜（弧度）；flip 左右镜像；alpha 透明度
//         front / behind  额外 SVG（512 坐标），画在角色前面 / 后面，比如道具
import { character } from './draw.js';
import { drawSVG, drawSVGEdge } from './svg-canvas.js';
import { blinkAt } from '../motion.js';

const FOOT = 495, UNIT = 411; // 512 画布里鞋底在 495，朵的帽顶在 84
const TAU = Math.PI * 2;

const D = { L: { to: [198, 424], ctrl: [192, 392] }, R: { to: [314, 424], ctrl: [320, 392] } };
export const ARMS = {
  down: { L: D.L, R: D.R },
  wave: { L: D.L, R: { to: [370, 248], ctrl: [352, 330], hand: 'open', dir: -78 } },
  cheer: { L: { to: [146, 234], ctrl: [160, 330], hand: 'open', dir: -125 }, R: { to: [366, 234], ctrl: [352, 330], hand: 'open', dir: -55 } },
  hold: { L: { to: [212, 402], ctrl: [178, 398] }, R: { to: [300, 402], ctrl: [334, 398] } },
  hug: { L: { to: [138, 328], ctrl: [170, 352], hand: 'open', dir: -160 }, R: { to: [374, 328], ctrl: [342, 352], hand: 'open', dir: -20 } },
  shy: { L: { to: [246, 396], ctrl: [196, 412] }, R: { to: [268, 396], ctrl: [318, 412] } },
  heart: { L: { to: [186, 380], ctrl: [168, 410], hand: 'open', dir: -60 }, R: { to: [326, 380], ctrl: [344, 410], hand: 'open', dir: -120 } },
  v: { L: { to: [190, 412], ctrl: [156, 372] }, R: { to: [350, 268], ctrl: [384, 352], hand: 'v', dir: -72 } },
  salute: { L: { to: [194, 420], ctrl: [186, 382] }, R: { to: [328, 216], ctrl: [390, 300], hand: 'flat', dir: -150 } },
  hips: { L: { to: [196, 404], ctrl: [158, 372], hand: 'fist' }, R: { to: [316, 404], ctrl: [354, 372], hand: 'fist' } },
  reach: { L: { to: [150, 306], ctrl: [176, 372], hand: 'open', dir: -125 }, R: { to: [362, 306], ctrl: [336, 372], hand: 'open', dir: -55 } },
};

// 两个手臂姿势之间插值（k=0 是 a，1 是 b；手型过半切换）
export function mixArm(a, b, k) {
  const l = (p, q) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const h = k < 0.5 ? a : b;
  return { ...h, to: l(a.to, b.to), ctrl: l(a.ctrl || a.to, b.ctrl || b.to), dir: (a.dir ?? -90) + ((b.dir ?? -90) - (a.dir ?? -90)) * k };
}
export function mixArms(nameA, nameB, k) {
  const A = ARMS[nameA] || nameA, B = ARMS[nameB] || nameB;
  return { armL: mixArm(A.L, B.L, k), armR: mixArm(A.R, B.R, k) };
}

const OPEN_EYES = new Set([undefined, 'open', 'teary', 'star', 'side', 'dot', 'heart']);
function svgOpts(who, o) {
  const s = { who, eyes: o.eyes, eyeL: o.eyeL, eyeR: o.eyeR, look: o.look, mouth: o.mouth, brows: o.brows, blush: o.blush, legs: o.legs, step: o.step, stride: o.stride, rock: o.rock, belly: o.belly, back: o.back, tilt: o.tilt, faceFx: o.faceFx, front: o.front, behind: o.behind };
  const set = ARMS[o.arms || 'down'] || ARMS.down;
  s.armL = o.armL || set.L; s.armR = o.armR || set.R;
  if ((o.blink ?? 0) > 0.5 && OPEN_EYES.has(o.eyes) && !o.eyeL && !o.eyeR) s.eyes = 'closed';
  if (s.step) s.step = Math.round(s.step * 20) / 20; // 量化一下，缓存命中更多
  if (s.stride) s.stride = Math.round(s.stride * 20) / 20;
  if (s.look) s.look = Math.round(s.look * 20) / 20;
  if (s.rock) s.rock = Math.round(s.rock * 4) / 4;
  return s;
}

// 画一个角色。x, gy = 脚底中心；S = 身高（像素）
export function chibi(ctx, who, x, gy, S, o = {}) {
  const k = S / UNIT, sq = o.squash ?? 0, hop = o.hop ?? 0;
  // 脚下影子：跳得越高越小越淡
  if (o.shadow !== false && o.legs !== 'sit') {
    const up = Math.min(0.5, Math.max(0, hop) / S * 2.5), sa = (typeof o.shadow === 'number' ? o.shadow : 0.22) * (1 - up) * (o.alpha ?? 1);
    ctx.save(); ctx.globalAlpha *= sa; ctx.fillStyle = '#2A1E2A';
    ctx.beginPath(); ctx.ellipse(x, gy - S * 0.004, S * 0.2 * (1 - up * 0.6), S * 0.032 * (1 - up * 0.6), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.save();
  ctx.translate(x, gy - hop);
  if (o.lean) ctx.rotate(o.lean);
  ctx.scale(k * (o.flip ? -1 : 1) * (1 + sq * 0.5), k * (1 - sq));
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.translate(-256, -FOOT);
  const svg = character(svgOpts(who, o));
  if (o.edge !== false) drawSVGEdge(ctx, svg, typeof o.edge === 'number' ? o.edge : 10);
  drawSVG(ctx, svg);
  ctx.restore();
}
export const xiaobai = (ctx, x, gy, S, o) => chibi(ctx, 'xiaobai', x, gy, S, o);
export const duo = (ctx, x, gy, S, o) => chibi(ctx, 'duo', x, gy, S, o);

// 头的中心、手的位置（像素），用来对齐道具、特效
export function chibiPoint(x, gy, S, px, py, o = {}) {
  const k = S / UNIT;
  return [x + (px - 256) * k * (o.flip ? -1 : 1), gy - (o.hop ?? 0) + (py - FOOT) * k];
}
export const headCenter = (x, gy, S, o) => chibiPoint(x, gy, S, 256, 250, o);

// ---------------- 动作（都只由时间决定） ----------------
// 待机：呼吸（轻微压扁）+ 眨眼 + 很轻地歪头
export function chibiIdle(t, seed = 1) {
  return { squash: Math.sin(t * TAU / 3.2) * 0.015, blink: blinkAt(t, seed), tilt: Math.sin(t * TAU / 5.1 + seed) * 2 };
}
// 走路（照参考片的正面纸片人，不画侧面）：脸一直朝镜头，上半身一步一摇、一颠一颠，两脚交替抬起、一开一合，
//   眼睛瞟向走的方向、头往那边歪一点，手前后摆。dir = 1 往右走 / -1 往左走。位移自己算：x = 起点 + dir * 速度 * t
//   stepsPerSec 每秒几步（2.2 左右是散步，3 以上是小跑）
export function chibiWalk(t, dir = 1, stepsPerSec = 2.2, seed = 1) {
  const ph = t * stepsPerSec * Math.PI;
  const s = Math.sin(ph), c = Math.cos(ph);
  const sw = s * 0.5 + 0.5;
  return {
    step: s, stride: Math.abs(c) * 0.9 - 0.25, hop: Math.abs(s) * 9, rock: s * 4.5, lean: dir * 0.02,
    look: dir * 0.85, tilt: dir * 3 + s * 1.5, blink: blinkAt(t, seed),
    armL: mixArm({ to: [204, 418], ctrl: [190, 390] }, { to: [186, 410], ctrl: [194, 386] }, sw),
    armR: mixArm({ to: [326, 410], ctrl: [318, 386] }, { to: [308, 418], ctrl: [322, 390] }, sw),
  };
}
// 转向：t0 起 dur 秒内眼睛从 a 瞟到 b（-1 左、1 右、0 看镜头），中间眨一下眼、轻轻一蹲，过半时左右镜像（发卡、刘海跟着换边）
//   返回 { look, blink, flip, squash }，用 chibiMix 合进去
export function chibiTurn(t, t0, dur, a, b) {
  const u = Math.max(0, Math.min(1, (t - t0) / dur)), e = u * u * (3 - 2 * u);
  return { look: a + (b - a) * e, blink: u > 0.3 && u < 0.7 ? 1 : 0, flip: (u < 0.5 ? a : b) < 0, squash: Math.sin(u * Math.PI) * 0.04 };
}
// 挥手：右手在头边左右摆（speed 每秒来回几次）
export function chibiWave(t, speed = 2.5) {
  const k = Math.sin(t * speed * TAU) * 0.5 + 0.5;
  return { armR: mixArm({ to: [358, 252], ctrl: [356, 334], hand: 'open', dir: -95 }, { to: [384, 262], ctrl: [356, 334], hand: 'open', dir: -60 }, k) };
}
// 跟拍子跳：每拍落地一次（beatGrid 的 bpm、beat0），amp 跳多高（像素）
export function chibiBounce(t, bpm, beat0 = 0, amp = 18) {
  const b = (t - beat0) * bpm / 60, ph = b - Math.floor(b);
  const up = Math.sin(ph * Math.PI);
  const land = ph < 0.12 ? (0.12 - ph) / 0.12 : 0;
  return { hop: up * amp, squash: land * 0.06 - up * 0.02 };
}
// 表情时间轴：keys = [[时刻, 参数], ...]。切换的那一刻前后各 0.06 秒自动眨一下眼，不显得生硬
export function chibiTrack(t, keys, half = 0.06) {
  let i = 0;
  while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const o = { ...keys[i][1] };
  const near = keys.some(([k], j) => j > 0 && Math.abs(t - k) < half);
  if (near) o.blink = 1;
  return o;
}
// 合并几组参数（后面的覆盖前面的；hop、squash、lean、tilt 相加）
export function chibiMix(...list) {
  const out = {};
  for (const o of list) for (const [k, v] of Object.entries(o || {})) {
    if (['hop', 'squash', 'lean', 'tilt', 'rock'].includes(k)) out[k] = (out[k] ?? 0) + v;
    else if (k === 'blink') out[k] = Math.max(out[k] ?? 0, v);
    else out[k] = v;
  }
  return out;
}

// 不画到画布，直接拿 SVG（512 坐标；hop 这里按 512 单位算）：素材包出图、导出静态图用
export function chibiSVG(who, o = {}) {
  const sq = o.squash ?? 0;
  const tr = `translate(256 ${FOOT - (o.hop ?? 0)}) rotate(${((o.lean ?? 0) * 180) / Math.PI}) scale(${(o.flip ? -1 : 1) * (1 + sq * 0.5)} ${1 - sq}) translate(-256 -${FOOT})`;
  return `<g transform="${tr}">${character(svgOpts(who, o))}</g>`;
}
