// 词义特效库：关键词大字按词义配特效（照参考片《红色高跟鞋》：风 → 白雾吹过，香水味 → 粉飘带，停止 → 红印章，冲突 → 火花…）
//   全部是“形状 + 透明度”画出来的，不用模糊滤镜，低配电脑也跑得动
//
// 16 种（名字写在 mv.js 字卡选项的 kw 里，或者交给 FX_WORDS 词典自动匹配）：
//   天气光影  wind 风雾（冰蓝字被风吹进来，一团白雾吹过画面）  rain 雨（雨丝 + 字往下滴水）  snow 雪（雪花 + 字顶积雪）  rays 光芒爆开（字背后放射光）
//   情绪动作  shake 抖（字一直发抖 + 抖动线）  heartbeat 心跳（字跟着心跳一缩一放 + 小爱心）  crack 碎裂（落定后裂开、掉碎片）  drop 掉落（最后一个字歪着掉下去）
//   物件      ribbon 飘带爱心（一条粉飘带带着爱心飘出来）  seal 红印章（一个字一个红印盖下去）  sparks 火花（落定时火花四溅）  petals 花瓣（花瓣从字里飘落）
//   带转场    ribbonSweep / fogSweep / umbrellaSweep / petalSweep：同上，句末再让飘带 / 白雾 / 大伞 / 花瓣变大扫过整屏，
//             盖满画面的时刻（kw.sweep，默认这一句收掉的时刻）就是换镜头的时刻：镜头表在这个时刻硬切，扫屏会把切点藏住
//   plain     默认样式（奶油色立体字，没有额外特效）：没匹配到词典时，用唱得最长的那个字
//
// 每种特效 = { face 字面色, side 厚度色, edge 描边色, enter 进场（'ghost' 大虚影缩回 | 'stamp' 盖章 | 'blown' 被风吹进 | 'drop' 从上掉下）,
//             char(j, I) 每个字的额外位移 / 旋转 / 缩放, back(ctx, I) 画在字后面, front(ctx, I) 画在字前面, screen(ctx, I) 画满全屏, drawChar 自己画字 }
//   I（info）= { t, t0 第一个字出现, age = t - t0, end 收掉的时刻, out 离场进度 0～1, x, y 整组字的中心, w, h, size, chars: [{ x, y, ch, t0 }], mu, wind, seed }
import { W, H } from '../core/stage.js';
import { rng, clamp, lerp, easeOut, easeIn, backOut, TAU } from '../core/util.js';
import { particles } from '../ambience/ambience.js';
import { sweepOverlay } from '../transitions/more.js';

export const BIG_FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Source Han Sans SC", sans-serif';
const KAI = 'KaiTi, STKaiti, "Kaiti SC", serif';

// 立体厚字：往右下的厚度（一层层叠出来）+ 白描边 + 字面色
export function blockText(ctx, ch, x, y, size, { face = '#FFF1D2', side = '#B9783E', edge = '#FFFFFF', depth = 0.085, alpha = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = `bold ${Math.round(size)}px ${BIG_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const d = size * depth, step = Math.max(1.5, size * 0.015);
  ctx.fillStyle = side; ctx.strokeStyle = side; ctx.lineWidth = size * 0.11;
  for (let k = d; k > 0; k -= step) { ctx.strokeText(ch, x + k, y + k); ctx.fillText(ch, x + k, y + k); }
  ctx.strokeStyle = edge; ctx.lineWidth = size * 0.11; ctx.strokeText(ch, x, y);
  ctx.fillStyle = face; ctx.fillText(ch, x, y);
  ctx.restore();
}

const hex = (h, a) => { const n = parseInt(h.replace('#', ''), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const heartPath = (ctx, x, y, s) => { ctx.beginPath(); ctx.moveTo(x, y + s * 0.35); ctx.bezierCurveTo(x - s * 0.7, y - s * 0.1, x - s * 0.45, y - s * 0.65, x, y - s * 0.3); ctx.bezierCurveTo(x + s * 0.45, y - s * 0.65, x + s * 0.7, y - s * 0.1, x, y + s * 0.35); ctx.closePath(); };
const petal = (ctx, x, y, r, rot, col, flip = 1) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(Math.max(0.2, Math.abs(flip)), 1); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r); ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r); ctx.fill(); ctx.restore(); };
// 特效整体强度：出现时淡入，离场时淡出
const live = (I, fadeIn = 0.15) => clamp(I.age / fadeIn, 0, 1) * (1 - I.out);

// ---------------- 各种特效 ----------------
const plain = { face: '#FFF1D2', side: '#B9783E', edge: '#FFFFFF', enter: 'ghost' };

const wind = {
  face: '#D3F1F7', side: '#3F8AA6', edge: '#FFFFFF', enter: 'blown',
  char: (j, I) => { const wv = I.wind ? I.wind.at(I.t, I.chars[j].x) : 0.5 + 0.5 * Math.sin(I.t * 1.7 + j); return { dx: wv * I.size * 0.05, rot: wv * 0.05 }; },
  // 一团白雾从左往右吹过整个画面（1.8 秒），字被吹进来
  screen(ctx, I) {
    const u = clamp(I.age / 1.8, 0, 1); if (u >= 1) return;
    const x = lerp(-W * 0.7, W * 1.7, easeOut(u)), a = Math.sin(u * Math.PI) * 0.75, R = rng(I.seed + 5);
    ctx.save(); ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 22; i++) { const yy = R() * H, xx = x + (R() - 0.5) * W * 0.9, r = 160 + R() * 240; ctx.globalAlpha = a * (0.25 + R() * 0.3); ctx.beginPath(); ctx.ellipse(xx, yy, r * 1.4, r * 0.7, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
};
const rain = {
  face: '#CCDDF2', side: '#46668E', edge: '#FFFFFF', enter: 'drop',
  screen(ctx, I) { const k = live(I, 0.4); if (k > 0.01) particles(ctx, I.t, 'rain', { n: 70, alpha: k, seed: I.seed, wind: I.wind }); },
  front(ctx, I) { // 字底下一直往下滴水
    const k = live(I); if (k <= 0.01) return;
    ctx.save(); ctx.fillStyle = hex('#9CC2EA', 0.9 * k);
    I.chars.forEach((c, j) => { const ph = (I.t * 0.9 + j * 0.37) % 1, y = c.y + I.size * 0.45 + easeIn(ph) * I.size * 1.1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(c.x + I.size * 0.1, y, I.size * 0.04, I.size * 0.07, 0, 0, TAU); ctx.fill(); });
    ctx.restore();
  },
};
const snow = {
  face: '#FFFFFF', side: '#8FA9C6', edge: '#E8F1FB', enter: 'drop',
  screen(ctx, I) { const k = live(I, 0.4); if (k > 0.01) particles(ctx, I.t, 'snow', { n: 45, alpha: k, seed: I.seed, wind: I.wind, size: 0.9 }); },
  front(ctx, I) { // 字顶积雪：落定后慢慢堆起来
    I.chars.forEach((c) => { const k = clamp((I.t - c.t0 - 0.3) / 0.8, 0, 1) * (1 - I.out); if (k <= 0) return;
      ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#B8C8DA'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(c.x, c.y - I.size * 0.42, I.size * 0.36, I.size * 0.1 * k + 2, 0, Math.PI, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); });
  },
};
const rays = {
  face: '#FFE9A8', side: '#C9632F', edge: '#FFFFFF', enter: 'ghost',
  back(ctx, I) { // 字背后一圈放射光，出现时“砰”地张开，之后慢慢转
    const k = live(I), s = backOut(clamp(I.age / 0.35, 0, 1), 2.2); if (k <= 0.01) return;
    const r = Math.max(I.w, I.h, I.size * 1.6) * 1.1 * s, n = 16;
    ctx.save(); ctx.translate(I.x, I.y); ctx.rotate(I.t * 0.25); ctx.globalAlpha *= 0.8 * k; ctx.fillStyle = '#FFE38E';
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, da = 0.07; ctx.beginPath(); ctx.moveTo(Math.cos(a - da) * r * 0.25, Math.sin(a - da) * r * 0.25); ctx.lineTo(Math.cos(a) * r * (i % 2 ? 0.8 : 1.15), Math.sin(a) * r * (i % 2 ? 0.8 : 1.15)); ctx.lineTo(Math.cos(a + da) * r * 0.25, Math.sin(a + da) * r * 0.25); ctx.fill(); }
    ctx.globalAlpha = 0.8 * k; ctx.fillStyle = '#FFF6D8'; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.fill();
    const ring = clamp(I.age / 0.6, 0, 1); ctx.globalAlpha = (1 - ring) * k; ctx.strokeStyle = '#FFF6D8'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]); ctx.beginPath(); ctx.arc(0, 0, r * (0.4 + ring * 0.9), 0, TAU); ctx.stroke();
    ctx.restore();
  },
};
const shake = {
  face: '#FFF1D2', side: '#B9783E', edge: '#FFFFFF', enter: 'ghost',
  char: (j, I) => { const R = rng(Math.floor(I.t * 30) * 7 + j * 13 + I.seed), a = I.size * 0.045 * (1 - I.out); return { dx: (R() - 0.5) * 2 * a, dy: (R() - 0.5) * 2 * a, rot: (R() - 0.5) * 0.1 }; },
  front(ctx, I) { // 左右两边的抖动线
    const k = live(I); if (k <= 0.01) return;
    ctx.save(); ctx.globalAlpha *= k; ctx.strokeStyle = '#FFF6E6'; ctx.lineWidth = I.size * 0.05; ctx.lineCap = 'round';
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const x = I.x + sd * (I.w / 2 + I.size * (0.2 + i * 0.12)), y = I.y + (i - 1) * I.size * 0.3, j = Math.sin(I.t * 40 + i) * 4; ctx.beginPath(); ctx.moveTo(x, y - I.size * 0.12 + j); ctx.lineTo(x + sd * I.size * 0.06, y + j); ctx.lineTo(x, y + I.size * 0.12 + j); ctx.stroke(); }
    ctx.restore();
  },
};
// 心跳：有底鼓就跟底鼓，没有就按 72 次 / 分钟“咚咚”跳
const beatK = (I) => {
  if (I.mu && I.mu.hits('kick').length) return I.mu.pulse('kick', I.t, { decay: 0.18 });
  const p = (I.t * 1.2) % 1; return Math.exp(-p * 9) + 0.7 * Math.exp(-Math.max(0, p - 0.18) * 9) * (p > 0.18 ? 1 : 0);
};
const heartbeat = {
  face: '#FF8FA8', side: '#B8324F', edge: '#FFFFFF', enter: 'ghost',
  char: (j, I) => ({ sc: 1 + 0.14 * beatK(I) * (1 - I.out) }),
  back(ctx, I) { // 周围冒小爱心，往上飘
    const k = live(I); if (k <= 0.01) return; const R = rng(I.seed + 9);
    for (let i = 0; i < 7; i++) { const ph = (I.t * 0.6 + R()) % 1, x = I.x + (R() - 0.5) * (I.w + I.size), y = I.y + I.size * 0.4 - ph * I.size * 1.6; ctx.save(); ctx.globalAlpha *= k * Math.sin(ph * Math.PI); ctx.fillStyle = i % 2 ? '#FF6F8E' : '#FFB3C4'; heartPath(ctx, x, y, I.size * (0.22 + R() * 0.16)); ctx.fill(); ctx.restore(); }
  },
};
const crack = {
  face: '#EDE7DC', side: '#6E6258', edge: '#FFFFFF', enter: 'ghost',
  // 落定 0.45 秒后裂开：左右两半各歪一点、往下沉一点
  char: (j, I) => { const k = easeOut(clamp((I.age - 0.45) / 0.25, 0, 1)), sd = I.chars[j].x < I.x ? -1 : 1; return { dx: sd * k * I.size * 0.06, dy: k * I.size * 0.04, rot: sd * k * 0.08 }; },
  front(ctx, I) {
    const k = clamp((I.age - 0.4) / 0.15, 0, 1) * (1 - I.out); if (k <= 0) return;
    const R = rng(I.seed + 3), top = I.y - I.h * 0.6, n = 7;
    ctx.save(); ctx.globalAlpha *= k; ctx.strokeStyle = '#3B2A2A'; ctx.lineWidth = I.size * 0.05; ctx.lineJoin = 'miter';
    ctx.beginPath(); for (let i = 0; i <= n; i++) { const y = top + (I.h * 1.2 * i) / n, x = I.x + (i % 2 ? 1 : -1) * I.size * (0.08 + R() * 0.1); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    // 掉下来的碎片
    const f = clamp((I.age - 0.45) / 0.9, 0, 1);
    for (let i = 0; i < 6; i++) { const x = I.x + (R() - 0.5) * I.size * 0.6, y = I.y + I.size * 0.3 + easeIn(f) * I.size * (1.2 + R()), s = I.size * (0.05 + R() * 0.05); ctx.globalAlpha = k * (1 - f); ctx.fillStyle = '#EDE7DC'; ctx.save(); ctx.translate(x, y); ctx.rotate(f * 4 + i); ctx.fillRect(-s, -s * 0.6, s * 2, s * 1.2); ctx.restore(); }
    ctx.restore();
  },
};
const drop = {
  face: '#FFF1D2', side: '#8E6A4A', edge: '#FFFFFF', enter: 'ghost',
  // 最后一个字落定后又往下掉、歪着停住（像“退路”的“路”）
  char: (j, I) => { if (j !== I.chars.length - 1) return null; const k = clamp((I.t - I.chars[j].t0 - 0.35) / 0.45, 0, 1); const b = k < 1 ? easeIn(k) : 1; const bounce = k >= 1 ? 0 : Math.sin(k * Math.PI) * 0.05; return { dy: b * I.size * 0.55, rot: b * 0.32 + bounce, dx: b * I.size * 0.08 }; },
};
const ribbon = {
  face: '#FFB7CB', side: '#C8557A', edge: '#FFFFFF', enter: 'ghost',
  // 一条粉飘带从 I.from（默认字的左下方）往右上飘出来，越飘越长，带着一串小爱心
  back(ctx, I) {
    const k = live(I); if (k <= 0.01) return;
    const [ox, oy] = I.from || [I.x - I.w / 2 - I.size * 0.6, I.y + I.size * 1.1];
    const len = clamp(I.age / 1.2, 0, 1) * (W * 0.75), pts = [];
    for (let s = 0; s <= len; s += 12) pts.push([ox + s, oy - s * 0.25 + Math.sin(s * 0.012 - I.t * 3) * I.size * 0.35]);
    if (pts.length < 2) return;
    ctx.save(); ctx.globalAlpha *= k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const stroke = (wd, col) => { ctx.lineWidth = wd; ctx.strokeStyle = col; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
    stroke(I.size * 0.32, '#F4A6BC'); stroke(I.size * 0.1, '#FFE3EA');
    for (let i = 3; i < pts.length; i += 7) { const [x, y] = pts[i]; ctx.fillStyle = i % 2 ? '#E8607E' : '#FF8FA8'; heartPath(ctx, x, y - I.size * 0.28, I.size * 0.2); ctx.fill(); }
    ctx.restore();
  },
};
const seal = {
  face: '#C8343C', enter: 'stamp',
  // 每个字盖成一个红印：红方框 + 红楷体字，盖下去时溅一点印泥
  drawChar(ctx, ch, x, y, size, I, k = 1) {
    const s = size * 0.95, h = s / 2;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= 0.88;
    ctx.strokeStyle = '#C8343C'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.roundRect(-h, -h, s, s, s * 0.08); ctx.stroke();
    ctx.font = `bold ${Math.round(s * 0.72)}px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#C8343C'; ctx.fillText(ch, 0, s * 0.03);
    const R = rng(ch.charCodeAt(0)); ctx.fillStyle = '#FFF8EC'; for (let i = 0; i < 9; i++) { ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc((R() - 0.5) * s, (R() - 0.5) * s, s * (0.01 + R() * 0.025), 0, TAU); ctx.fill(); }
    ctx.restore();
  },
};
const sparks = {
  face: '#FFF1D2', side: '#D2602A', edge: '#FFFFFF', enter: 'ghost',
  // 每个字落定时火花四溅：放射线 + 橙色碎点 + 一个白色爆炸星
  front(ctx, I) {
    I.chars.forEach((c, j) => {
      const u = clamp((I.t - c.t0 - 0.28) / 0.55, 0, 1); if (u <= 0 || u >= 1) return;
      const R = rng(I.seed + j * 17); ctx.save(); ctx.translate(c.x, c.y);
      if (u < 0.35) { ctx.globalAlpha = 1 - u / 0.35; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = I.size * (i % 2 ? 0.35 : 0.85) * (0.6 + u); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); }
      ctx.globalAlpha = 1 - u; ctx.strokeStyle = '#FFD27A'; ctx.lineWidth = I.size * 0.035; ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const a = R() * TAU, r0 = I.size * (0.4 + u * 0.6), r1 = r0 + I.size * (0.25 + R() * 0.3) * (1 - u); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
      ctx.fillStyle = '#F08A3C'; for (let i = 0; i < 8; i++) { const a = R() * TAU, r = I.size * (0.5 + u * 1.2 * (0.6 + R())); ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r + u * u * I.size * 0.5, I.size * 0.03, 0, TAU); ctx.fill(); }
      ctx.restore();
    });
  },
};
const petals = {
  face: '#FFC7D4', side: '#C24F6C', edge: '#FFFFFF', enter: 'ghost',
  // 花瓣从字里冒出来，往右下飘落、翻转
  front(ctx, I) {
    const k = live(I); if (k <= 0.01) return; const R = rng(I.seed + 21), cols = ['#F7C4CF', '#FBE0E4', '#F2A7B6', '#E86A82'];
    for (let i = 0; i < 16; i++) { const ph = (I.age * 0.45 + R()) % 1, x0 = I.x + (R() - 0.5) * I.w, x = x0 + ph * I.size * (1.2 + R()) + Math.sin(I.t * 2 + i) * I.size * 0.15, y = I.y + ph * I.size * 2.6; ctx.save(); ctx.globalAlpha *= k * Math.min(1, (1 - ph) * 3) * Math.min(1, ph * 6); petal(ctx, x, y, I.size * (0.08 + R() * 0.06), I.t * (1 + R()) + i, cols[i % 4], Math.cos(I.t * 3 + i)); ctx.restore(); }
  },
};
// 带转场：同名特效 + 句末扫屏
const sweep = (base, object) => ({ ...base, sweep: object });

export const WORD_FX = {
  plain, wind, rain, snow, rays, shake, heartbeat, crack, drop, ribbon, seal, sparks, petals,
  ribbonSweep: sweep(ribbon, 'ribbon'), fogSweep: sweep(wind, 'fog'), umbrellaSweep: sweep(rain, 'umbrella'), petalSweep: sweep(petals, 'petals'),
};

// 扫屏：在 at 时刻盖满画面（dur 秒内从一边扫到另一边）
export function drawSweep(ctx, t, at, object, { dur = 0.9, dir = 1 } = {}) {
  sweepOverlay(ctx, t, at, object, { dur, dir });
}

// ---------------- 自动匹配：词 → 特效 ----------------
// 长的词优先；同一句只自动挑 1 组（AI 可以在 mv.js 字卡选项的 kw 里多写）。可以写颜色覆盖：{ w: '红', fx: 'rays', face, side }
export const FX_WORDS = [
  ...['风', '吹', '飘', '自由', '捉摸'].map((w) => ({ w, fx: 'wind' })),
  ...['雨', '泪', '哭', '湿'].map((w) => ({ w, fx: 'rain' })),
  ...['雪', '冬', '冷', '寒', '冰'].map((w) => ({ w, fx: 'snow' })),
  ...['光', '亮', '太阳', '梦', '闪', '星', '晴'].map((w) => ({ w, fx: 'rays' })),
  { w: '红', fx: 'rays', face: '#E8483A', side: '#7E1F1A' },
  ...['疯狂', '疯', '狂', '怒', '抖', '怕', '慌', '乱'].map((w) => ({ w, fx: 'shake' })),
  ...['喜欢', '想你', '心跳', '爱', '心', '吻'].map((w) => ({ w, fx: 'heartbeat' })),
  ...['碎', '痛', '伤', '裂', '散', '破'].map((w) => ({ w, fx: 'crack' })),
  ...['退路', '离开', '退', '落', '掉', '坠', '输', '沉', '跌'].map((w) => ({ w, fx: 'drop' })),
  ...['香水', '思念', '香', '味', '牵', '缠', '绕'].map((w) => ({ w, fx: 'ribbon' })),
  ...['停止', '不要', '永远', '承诺', '停', '止', '别', '禁'].map((w) => ({ w, fx: 'seal' })),
  ...['冲突', '冲', '炸', '燃', '火', '烧', '撞'].map((w) => ({ w, fx: 'sparks' })),
  ...['温柔', '花', '春', '开', '美', '樱'].map((w) => ({ w, fx: 'petals' })),
].sort((a, b) => [...b.w].length - [...a.w].length);

// 给一句歌词自动挑关键词：先查词典，没有就挑唱得最长的字（超过 0.45 秒）用 plain
//   返回 [{ at 起始字序号, len 字数, fx, face?, side? }]
export function autoKeywords(text, ts, dict = FX_WORDS) {
  for (const d of dict) { const p = text.indexOf(d.w); if (p >= 0) return [{ at: [...text.slice(0, p)].length, len: [...d.w].length, ...d }]; }
  if (ts && ts.length > 1) {
    let best = -1, bd = 0.45;
    for (let j = 0; j < ts.length - 1; j++) { const d = ts[j + 1] - ts[j]; if (d > bd) { bd = d; best = j; } }
    if (best >= 0) return [{ at: best, len: 1, fx: 'plain' }];
  }
  return [];
}
