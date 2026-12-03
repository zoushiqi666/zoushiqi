// 动作库：给定时间（秒），返回 drawXiaobai / drawDuo 用的参数
// 画面只由时间决定（不用 Math.random），同一时间永远画出同一帧，方便 Remotion 逐帧渲染
import { rng, clamp, lerp, smooth } from '../core/common.js';

const TAU = Math.PI * 2;
const ease = (x) => smooth(0, 1, x);

// ---------- 节拍 ----------
// 以 beat0 秒为第 0 拍。返回第几拍、拍内进度 0～1
export function beatAt(t, bpm, beat0 = 0) {
  const b = (t - beat0) * bpm / 60;
  const i = Math.floor(b);
  return { i, phase: b - i, beat: 60 / bpm };
}

// ---------- 待机：呼吸 + 眨眼 + 轻晃 ----------
// 眨眼时刻：每 2.4～4.2 秒一次，位置由 seed 固定
export function blinkAt(t, seed = 1) {
  const r = rng(seed);
  let at = 0.6 + r() * 1.5;
  while (at < t + 0.2) {
    const d = t - at;
    if (d >= 0 && d < 0.18) return 1 - Math.abs(d - 0.09) / 0.09; // 0.18 秒一次：合上再睁开
    at += 2.4 + r() * 1.8;
  }
  return 0;
}
export function idle(t, seed = 1) {
  return {
    squash: Math.sin(t * TAU / 3.2) * 0.035,       // 呼吸：3.2 秒一次
    tilt: Math.sin(t * TAU / 5.1 + seed) * 0.018,   // 很轻的左右晃
    blink: blinkAt(t, seed),
  };
}

// ---------- 走路、小跑（侧身朝右） ----------
// 返回 { o: 小白参数, dx: 已走的距离（小白身高的倍数）, lift: 身体抬起（单位） }
function gait(t, period, amp, liftMax, bob, speed) {
  const ph = (t / period) * TAU;
  const st = Math.sin(ph) * amp;
  const c = Math.cos(ph);
  return {
    o: {
      yaw: 1.15, stride: st,
      swingL: st * 0.7, swingR: -st * 0.7,                 // 手和同侧的脚反着摆
      footLift: [Math.max(0, -c) * liftMax, Math.max(0, c) * liftMax], // 往前迈的那只脚抬起
    },
    dx: (t / period) * speed,
    lift: (1 - Math.abs(Math.sin(ph))) * bob,              // 两脚交错经过时身体最高
  };
}
export const walk = (t, period = 1.5, speed = 0.33) => gait(t, period, 0.7, 3, 1.6, speed);
export function run(t, period = 0.76, speed = 0.42) {
  const g = gait(t, period, 1, 7, 4, speed);
  Object.assign(g.o, { tilt: 0.12, squash: -0.05, fx: ['speed'], mouth: 'open' });
  return g;
}

// ---------- 开心地蹦一下（dur 秒） ----------
// 返回 { o, lift }
export function hop(t, dur = 1) {
  const p = clamp(t / dur);
  const a = 0.18, b = 0.72;                       // 下蹲 → 腾空 → 落地缓冲
  let squash = 0, lift = 0, arms = 0.6;
  if (p < a) { squash = 0.35 * ease(p / a); }
  else if (p < b) {
    const q = (p - a) / (b - a);
    lift = 4 * q * (1 - q) * 24;                  // 抛物线，最高 24 单位
    squash = lerp(-0.25, 0, ease(q * 2)) + (q > 0.8 ? 0.15 * (q - 0.8) / 0.2 : 0);
    arms = lerp(0.6, 2.6, ease(Math.min(1, q * 2.5)));
  } else {
    const q = (p - b) / (1 - b);
    squash = 0.3 * (1 - ease(q)); arms = lerp(2.6, 1.2, ease(q));
  }
  return { o: { squash, armL: arms, armR: arms, eyes: 'happy', mouth: 'open', blush: 1.3 }, lift };
}

// ---------- 挥手 ----------
export function wave(t, perSec = 1.3) {
  const s = Math.sin(t * TAU * perSec);
  return { armR: 2.45 + s * 0.3, headTilt: 0.08 + s * 0.03, mouth: 'open', blush: 1.1 };
}

// ---------- 坐下 / 站起：p 0 站，1 坐 ----------
export function sitDown(p) {
  const e = ease(p);
  return { sit: e, bodyDrop: 4 * e, squash: Math.sin(p * Math.PI) * 0.12 };
}

// ---------- 转身：p 0～1 从 from 转到 to（弧度） ----------
export const turn = (p, from = 0, to = Math.PI) => ({ yaw: lerp(from, to, ease(p)) });

// ---------- 表情过渡 ----------
// 数值参数平滑变化；眼型、嘴型、符号在中点切换，中点顺带眨一下眼，符号淡出再淡入
const NUM = ['look', 'lookY', 'headTilt', 'headDrop', 'blush', 'lid', 'squash', 'armL', 'armR', 'yaw', 'bodyDrop', 'sit', 'tilt'];
const DEF = { armL: 0.6, armR: 0.6, blush: 1 };
const toHands = (o) => o.hands ?? [
  { x: -28, y: -42, ang: o.armL ?? 0.6, front: false },
  { x: 28, y: -42, ang: -(o.armR ?? 0.6), front: false },
];
export function blendExpr(a, b, p) {
  if (p <= 0) return { ...a };
  if (p >= 1) return { ...b };
  const out = {};
  for (const k of NUM) {
    const va = typeof a[k] === 'boolean' ? +a[k] : a[k] ?? DEF[k] ?? 0;
    const vb = typeof b[k] === 'boolean' ? +b[k] : b[k] ?? DEF[k] ?? 0;
    out[k] = lerp(va, vb, ease(p));
  }
  const late = p >= 0.5, src = late ? b : a;
  for (const k of ['eyes', 'mouth', 'fx', 'blushLines']) if (src[k] !== undefined) out[k] = src[k];
  out.blink = clamp(1 - Math.abs(p - 0.5) / 0.22);
  out.fxAlpha = late ? ease((p - 0.5) * 2) : 1 - ease(p * 2);
  if (a.hands || b.hands) {
    const ha = toHands(a), hb = toHands(b);
    out.hands = ha.map((h, i) => ({
      x: lerp(h.x, hb[i].x, ease(p)), y: lerp(h.y, hb[i].y, ease(p)), ang: lerp(h.ang, hb[i].ang, ease(p)),
      front: late ? hb[i].front : h.front,
    }));
  }
  return out;
}

// 叠加两组参数：数值相加（squash、tilt、headTilt 这类），其他字段以后者为准
const ADD = ['squash', 'tilt', 'headTilt'];
export function combine(...list) {
  const out = {};
  for (const o of list) for (const [k, v] of Object.entries(o)) {
    if (ADD.includes(k) && typeof v === 'number') out[k] = (out[k] ?? 0) + v;
    else if (k === 'blink') out.blink = Math.max(out.blink ?? 0, v);
    else out[k] = v;
  }
  return out;
}

// ---------- 跟节拍：每拍点一下头、身体左右轻摆（只动角色，不动整个画面） ----------
export function beatNod(t, bpm, beat0 = 0, amount = 1) {
  const { i, phase } = beatAt(t, bpm, beat0);
  const side = i % 2 ? 1 : -1;
  const hit = Math.exp(-phase * 5);                    // 拍点上最强，随后回落
  const swayK = Math.sin(Math.min(1, phase * 1.6) * Math.PI);
  return {
    headTilt: side * 0.07 * swayK * amount,
    tilt: side * 0.03 * swayK * amount,
    squash: 0.07 * hit * amount,
  };
}

// ---------- 朵 ----------
// 跟节拍左右摇
export function duoSway(t, bpm, beat0 = 0, amp = 0.14) {
  const { i, phase } = beatAt(t, bpm, beat0);
  const side = i % 2 ? 1 : -1;
  return side * amp * Math.sin(Math.min(1, phase * 1.4) * Math.PI) + Math.sin(t * 1.3) * 0.03;
}
// 随风轻摆（不跟节拍时用）
export const duoBreeze = (t, seed = 0) => Math.sin(t * 1.4 + seed) * 0.06 + Math.sin(t * 2.3 + seed * 2) * 0.025;
export const bloom = (p) => ({ open: ease(p) });
// 枯萎再恢复：p 0→0.5 枯萎，0.5→1 恢复
export const wiltAndRecover = (p) => ({ open: 1, wilt: p < 0.5 ? ease(p * 2) : 1 - ease((p - 0.5) * 2) });

// 飘落的花瓣：返回 [{x, y, ang}]（相对区域的比例坐标 0～1），每片按 seed 固定轨迹
export function fallingPetals(t, n = 6, seed = 3, fallTime = 4.5) {
  const r = rng(seed), out = [];
  for (let k = 0; k < n; k++) {
    const x0 = 0.1 + r() * 0.8, delay = r() * fallTime, ph = r() * TAU, spin = (r() - 0.5) * 3;
    const life = ((t + delay) % fallTime) / fallTime;
    out.push({ x: x0 + Math.sin(life * TAU * 1.2 + ph) * 0.06, y: -0.05 + life * 1.1, ang: ph + spin * life * TAU * 0.3 });
  }
  return out;
}
