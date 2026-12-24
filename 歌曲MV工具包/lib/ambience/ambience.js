// 氛围零件：共享风场、雨雪、飘落的花瓣纸屑、手动摆放的小生命（鸟、蝴蝶）和地面散布；每帧只由 t 决定，不会闪
//   默认不铺任何东西，镜头里要什么画什么（用户定的：不自动铺，下雨下雪的镜头再开）
//
//   const wind = windField({ base: 30, gust: 60, mu })   共享风场：同一阵风从左吹到右有先后（布、柳条、字卡、飘带都从这里取风）
//   particles(ctx, t, kind, o)   kind: rain 雨丝 snow 雪 petal 花瓣 leaf 落叶 confetti 纸屑
//   flyingBirds(ctx, t, o)       远处飞过的鸟群
//   perchBirds(ctx, t, o)        停着的鸟：张望、啄、军鼓重音上一惊、偶尔飞走
//   butterfly(ctx, t, o)         蝴蝶沿利萨如曲线飞
//   scatter(ctx, t, o)           草丛、小花、石子撒在一条地面带上，跟风和贝斯摇
import { W, H } from '../core/stage.js';
import { rng, clamp, TAU } from '../core/util.js';

export const INK = '#3B2A2A';
const hex = (h, a) => { const s = h.replace('#', ''); const n = parseInt(s, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const fract = (x) => x - Math.floor(x);
const wrap = (v, lo, hi) => lo + ((((v - lo) % (hi - lo)) + (hi - lo)) % (hi - lo));

// ---------- 共享风场 ----------
// base 常风（像素 / 秒，正 = 往右），gust 阵风强度；音乐“其他”轨越响风越大（mu 可省）
export function windField({ base = 30, gust = 60, mu = null, dir = 1, seed = 3 } = {}) {
  const R = rng(seed), ph = [R() * 9, R() * 9, R() * 9];
  // 累计位移：∫ 风速 dt —— 只由 t 决定
  const drift = (t) => dir * (base * t + gust * (mu ? mu.acc('other', t) * 0.8 : 0) + gust * 0.35 * (Math.sin(t * 0.37 + ph[0]) * 2.7 + Math.sin(t * 0.61 + ph[1]) * 1.6));
  // 此刻某个 x 处的风力（-1～1 的摆动量，用来让布、草、柳条摆）：阵风从上风处往下风处传，有先后
  const at = (t, x = W / 2) => {
    const tt = t - dir * (x / W) * 0.6;
    const g = mu ? mu.env('other', tt) : 0.5;
    return clamp(0.25 + 0.5 * g + 0.25 * Math.sin(tt * 1.3 + ph[2]) * Math.sin(tt * 0.47 + ph[0]), 0, 1.2) * dir;
  };
  return { drift, at, dir };
}

// ---------- 粒子 ----------
// o: { n 数量, seed, area {x0,y0,x1,y1}（默认整个画布外扩一点）, wind 风场, size 大小倍数, color, color2, alpha,
//      mu 音乐地图（镲让光点闪、贝斯让花瓣晃）, depth 0～1（越大越近：越大越快越虚）, glow 光晕 }
export function particles(ctx, t, kind, o = {}) {
  const { n = 30, seed = 1, wind = null, size = 1, alpha = 1, mu = null, depth = 0.5 } = o;
  const A = o.area || { x0: -100, y0: -100, x1: W + 100, y1: H + 100 };
  const R = rng(seed * 131 + kind.length * 17);
  const dw = wind ? wind.drift(t) : t * 20;
  const twinkle = mu ? mu.pulse('hats', t, { decay: 0.12 }) : 0;
  const sway = mu ? mu.env('bass', t) : 0.5;
  const spd = 0.6 + depth * 0.9;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const rx = R(), ry = R(), rs = R(), rp = R() * TAU, rv = R(), rc = R();
    const s = (0.6 + rs * 0.8) * size * (0.7 + depth * 0.8);
    let x, y, rot = 0, a = alpha;
    const ww = A.x1 - A.x0, hh = A.y1 - A.y0;
    switch (kind) {
      case 'rain': {
        const fall = 1900 * spd * (0.8 + rv * 0.4);
        x = wrap(A.x0 + rx * ww + dw * 0.4, A.x0, A.x1); y = wrap(A.y0 + ry * hh + t * fall, A.y0, A.y1);
        const len = 34 * s * spd, tilt = (wind ? wind.at(t, x) : 0.2) * 0.25;
        ctx.strokeStyle = hex(o.color || '#DDE6F2', 0.55 * a); ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - tilt * len, y - len); ctx.stroke();
        continue;
      }
      case 'snow': {
        x = wrap(A.x0 + rx * ww + dw * spd * 0.6 + Math.sin(t * (0.8 + rv) + rp) * 30, A.x0, A.x1);
        y = wrap(A.y0 + ry * hh + t * 70 * spd * (0.7 + rv * 0.6), A.y0, A.y1);
        dot(ctx, x, y, 6 * s, o.color || '#FFFFFF', 0.9 * a, true); continue;
      }
      case 'petal': case 'leaf': case 'confetti': {
        x = wrap(A.x0 + rx * ww + dw * spd * (0.7 + rv * 0.6) + Math.sin(t * (0.9 + rv) + rp) * (30 + sway * 40), A.x0, A.x1);
        y = wrap(A.y0 + ry * hh + t * (kind === 'leaf' ? 90 : 55) * spd * (0.7 + rv * 0.6), A.y0, A.y1);
        rot = t * (1 + rv * 2) * (rc < 0.5 ? 1 : -1) + rp;
        const flip = Math.cos(t * (2 + rv * 3) + rp); // 翻面：宽度跟着变
        const cols = o.colors || (kind === 'petal' ? ['#F7C4CF', '#FBE0E4', '#F2A7B6'] : kind === 'leaf' ? ['#E0A048', '#C8763A', '#9DB46A'] : ['#F2C14E', '#E86A5A', '#7FB7D6', '#F6EFE0']);
        piece(ctx, kind, x, y, 11 * s, rot, flip, cols[Math.floor(rc * cols.length)], a);
        continue;
      }
    }
  }
  ctx.restore();
}
function dot(ctx, x, y, r, col, a, line = false) {
  ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  if (line) { ctx.strokeStyle = hex(INK, 0.35); ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function piece(ctx, kind, x, y, r, rot, flip, col, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(Math.max(0.15, Math.abs(flip)), 1); ctx.globalAlpha = a;
  ctx.fillStyle = col; ctx.strokeStyle = hex(INK, 0.7); ctx.lineWidth = 2;
  ctx.beginPath();
  if (kind === 'petal') { ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r); ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r); }
  else if (kind === 'leaf') { ctx.moveTo(0, -r * 1.2); ctx.quadraticCurveTo(r * 0.8, 0, 0, r * 1.2); ctx.quadraticCurveTo(-r * 0.8, 0, 0, -r * 1.2); }
  else ctx.rect(-r * 0.5, -r * 0.7, r, r * 1.4);
  ctx.fill(); ctx.stroke();
  if (kind === 'leaf') { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke(); }
  ctx.restore();
}

// ---------- 小生命 ----------
// 一只鸟（侧面剪影、扇翅膀）：flap 0～1 翅膀位置
export function bird(ctx, x, y, s, flap, col = '#4A4458', dir = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  const w = Math.sin(flap * TAU) * 0.9;
  ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.6 / s; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(8, -2, 3.6, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -1); ctx.quadraticCurveTo(-6, -12 * w - 4, -14, -16 * w); ctx.quadraticCurveTo(-6, -6 * w, 4, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
// 远处飞过的鸟群：n 只，从 x0 飞到 x1（循环），高度 y 附近；军鼓大重音时扇得更快
export function flyingBirds(ctx, t, { n = 5, seed = 2, y = 400, spread = 160, speed = 90, s = 1.6, col = '#5A5268', mu = null, dir = 1, period = 0 } = {}) {
  const R = rng(seed);
  const T = period || (W + 400) / speed;
  for (let i = 0; i < n; i++) {
    const dx = (R() - 0.5) * 220, dy = (R() - 0.5) * spread, ph = R(), fr = 2.2 + R() * 1.2;
    const u = fract(t / T + ph * 0.15);
    const x = dir > 0 ? -200 + u * (W + 400) + dx : W + 200 - u * (W + 400) + dx;
    const yy = y + dy + Math.sin(t * 0.9 + ph * 6) * 18;
    const boost = mu ? mu.pulse('snare', t, { tier: 'big', decay: 0.3 }) : 0;
    bird(ctx, x, yy, s * (0.8 + R() * 0.4), fract(t * fr * (1 + boost * 0.8) + ph), col, dir);
  }
}
// 停在一条线上的鸟：perch = [[x, y], …]（电线、屋檐、栏杆上的点）。行为：张望、啄，军鼓大重音上一惊（跳起一下）
//   flyAt: 第 i 只在这个时刻起飞（不给就不飞）
export function perchBirds(ctx, t, perch, { seed = 5, s = 1.4, col = '#6A6278', mu = null, flyAt = [] } = {}) {
  const R = rng(seed);
  const jolt = mu ? mu.hits('snare', 'big') : [];
  perch.forEach(([x, y], i) => {
    const look = R() < 0.5 ? 1 : -1, ph = R() * 10, peck = R();
    const ft = flyAt[i];
    if (ft != null && t > ft) {
      const u = t - ft; bird(ctx, x + look * u * 260, y - u * 220 - u * u * 60, s, fract(t * 3.2 + ph), col, look); return;
    }
    let hop = 0; for (const h of jolt) { const d = t - h - (i % 3) * 0.03; if (d >= 0 && d < 0.3) hop = Math.max(hop, Math.sin(d / 0.3 * Math.PI) * 9); }
    const turn = Math.sin(t * 0.6 + ph) > 0.4 ? -look : look; // 偶尔转头
    const pk = peck < 0.4 && Math.sin(t * 2.1 + ph) > 0.85 ? 0.35 : 0;
    ctx.save(); ctx.translate(x, y - hop); ctx.rotate(pk * turn);
    ctx.scale(turn * s, s);
    ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.6 / s;
    ctx.beginPath(); ctx.ellipse(0, -6, 8, 6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(6, -12, 4, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, -5); ctx.lineTo(-14, -1); ctx.lineTo(-7, -2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E8A848'; ctx.beginPath(); ctx.moveTo(10, -12); ctx.lineTo(14, -11); ctx.lineTo(10, -10); ctx.fill();
    ctx.restore();
  });
}
export function butterfly(ctx, t, { x = W / 2, y = H / 2, rx = 260, ry = 140, seed = 1, s = 1, col = '#F6D06A', mu = null } = {}) {
  const R = rng(seed), ph = R() * 9, a1 = 0.31 + R() * 0.2, a2 = 0.47 + R() * 0.2;
  const px = x + Math.sin(t * a1 * TAU / 2 + ph) * rx, py = y + Math.sin(t * a2 * TAU / 2 + ph * 1.3) * ry;
  const fl = Math.abs(Math.sin(t * 9 + ph)) * (mu ? 0.8 + mu.env('hats', t) * 0.4 : 1);
  ctx.save(); ctx.translate(px, py); ctx.scale(s, s); ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
  for (const sd of [-1, 1]) { ctx.save(); ctx.scale(sd * (0.25 + fl * 0.75), 1); ctx.beginPath(); ctx.ellipse(8, -6, 9, 11, 0.4, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(6, 7, 6, 7, -0.3, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = INK; ctx.fillRect(-1.5, -10, 3, 20); ctx.restore();
}

// ---------- 散布：草丛、小花、石子 ----------
// o: { x0, x1, y0, y1 地面带, n, seed, kinds ['grass','flower','stone','tuft'], wind, mu, scale（远处小近处大，按 y 自动）, palette }
export function scatter(ctx, t, o = {}) {
  const { x0 = -60, x1 = W + 60, y0 = H * 0.75, y1 = H, n = 40, seed = 9, kinds = ['grass', 'grass', 'tuft', 'flower', 'stone'], wind = null, mu = null, size = 1 } = o;
  const pal = o.palette || { grass: ['#7FA766', '#93B874', '#6C9558'], flower: ['#F7F2E6', '#F2C14E', '#F2A7B6', '#B9A2E0'], stone: ['#B8AFA4', '#CFC6BA'] };
  const R = rng(seed);
  const items = [];
  for (let i = 0; i < n; i++) items.push({ x: x0 + R() * (x1 - x0), y: y0 + Math.pow(R(), 0.8) * (y1 - y0), k: kinds[Math.floor(R() * kinds.length)], r: R(), c: R(), ph: R() * TAU });
  items.sort((a, b) => a.y - b.y);
  const bass = mu ? mu.env('bass', t) : 0.5, kick = mu ? mu.pulse('kick', t, { decay: 0.15 }) : 0;
  for (const it of items) {
    const sc = size * (0.55 + 0.75 * (it.y - y0) / Math.max(1, y1 - y0)) * (0.75 + it.r * 0.5);
    const wv = wind ? wind.at(t, it.x) : 0.3;
    const sw = (wv * 0.22 + Math.sin(t * (1.4 + it.r) + it.ph) * 0.06 * (0.6 + bass)) ;
    ctx.save(); ctx.translate(it.x, it.y); ctx.scale(sc, sc);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (it.k === 'grass' || it.k === 'tuft') {
      const blades = it.k === 'tuft' ? 7 : 4, col = pal.grass[Math.floor(it.c * pal.grass.length)];
      ctx.fillStyle = col;
      for (let b = 0; b < blades; b++) {
        const bx = (b - (blades - 1) / 2) * 7, h = (it.k === 'tuft' ? 34 : 46) * (0.7 + fract(it.r * 7 + b * 0.37) * 0.6), lean = sw * (0.8 + b * 0.1) + (b - blades / 2) * 0.08;
        ctx.beginPath(); ctx.moveTo(bx - 5, 0); ctx.quadraticCurveTo(bx + lean * h * 0.4, -h * 0.6, bx + lean * h, -h); ctx.quadraticCurveTo(bx + lean * h * 0.3, -h * 0.5, bx + 5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if (it.k === 'flower') {
      const col = pal.flower[Math.floor(it.c * pal.flower.length)], h = 40 * (0.8 + it.r * 0.5), lean = sw * 1.2;
      const hop = kick * 3 * (it.r > 0.5 ? 1 : 0);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(lean * h * 0.3, -h * 0.5, lean * h, -h - hop); ctx.strokeStyle = '#4E7A44'; ctx.lineWidth = 3; ctx.stroke();
      ctx.translate(lean * h, -h - hop); ctx.rotate(lean * 0.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillStyle = col;
      for (let p = 0; p < 5; p++) { ctx.save(); ctx.rotate(p * TAU / 5); ctx.beginPath(); ctx.ellipse(0, -7, 4.5, 7, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, TAU); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = pal.stone[Math.floor(it.c * pal.stone.length)];
      ctx.beginPath(); ctx.ellipse(0, -5, 12 + it.r * 10, 7 + it.r * 4, 0, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}
