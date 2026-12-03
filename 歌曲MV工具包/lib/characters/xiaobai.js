// 小白：白色圆润的小人，安静敏感、需要被守护
// drawXiaobai(ctx, x, y, size, o)
//   x, y  ：脚底中心（画布像素）
//   size  ：整体高度（像素）。内部按高 104 的单位坐标绘制（下面说的“单位”都指这个）
//
// 身体
//   o.yaw      转身角度（弧度）。0 正面，>0 朝画面右转，Math.PI 背面
//   o.tilt     整个身体左右倾斜；o.headTilt 只歪头
//   o.squash   压扁（正）/ 拉长（负），做弹跳用
//   o.bodyDrop 身体整体下沉（单位），坐下时用；o.headDrop 头再额外低下去
//   o.armL / o.armR  手臂外张角度（弧度），0 自然下垂，约 2.6 举过头顶
//   o.swingL / o.swingR  手臂前后摆（弧度，叠加在外张上），走路用
//   o.hands    自定义手的位置，覆盖默认手臂：[{ x, y, ang, front }]
//              x, y 是肩膀支点（单位，站姿坐标，会自动跟着 bodyDrop 下沉）；ang 旋转角；front 为真时画在身体前面
//   o.sit      坐下：脚伸到身前（true 或 0～1 的进度）；o.blink 眨眼 0～1；o.fxAlpha 情绪符号透明度
//   o.stride   迈步幅度（-1～1），侧身走路用；o.footLift [左, 右] 抬脚高度（单位）
//
// 脸（不加眉毛）
//   o.eyes   'open' 睁眼 | 'closed' 安静闭眼 ‿ | 'happy' 笑眯眼 ^ | 'half' 困 | 'wide' 睁大
//            'blank' 发呆（没有高光）| 'teary' 含泪 | 'sparkle' 眼里闪光
//   o.lid    眼皮斜度：>0 生气（内眼角压低），<0 担心、委屈（外眼角压低）
//   o.look / o.lookY  视线左右 / 上下（-1～1）
//   o.mouth  'smile' | 'small' | 'open' | 'o' | 'frown' | 'wavy' | 'pout' | 'none'
//   o.blush  腮红浓度（默认 1，最高 2）；o.blushLines 腮红上加害羞的斜线
//   o.fx     情绪小符号：'sweat' 汗滴 'tearDrop' 一滴泪 'tears' 两行泪 'hearts' 爱心 'zzz' 睡觉
//            'question' 问号 'exclaim' 惊讶线 'anger' 生气符号 'dots' 省略号 'sparkles' 闪光 'speed' 速度线
//   o.line   描边像素宽度
import { PAL, rgba, mix } from '../core/common.js';

export const UNIT_H = 104;
const HEAD = { y: -72, rx: 31, ry: 29 };
const BODY = { y: -30, rx: 33, ry: 31 };
const LIGHT = { x: 9, y: 7 }; // 光从左上来：亮面整体往左上偏，右下边缘留出暗面
const MOUTH_IN = '#7a3328', TONGUE = '#f08b86', WATER = '#bfe3f7', HEART = '#f27b8c', SPARK = '#ffe08a', ANGER = '#e25b4f';

export function drawXiaobai(ctx, x, y, size, o = {}) {
  const k = size / UNIT_H;
  const a = o.yaw ?? 0, ca = Math.cos(a), sa = Math.sin(a);
  const proj = (X, Z) => ({ x: X * ca + Z * sa, d: -X * sa + Z * ca }); // 绕竖轴转身后的屏幕 x 和前后深度
  const sq = o.squash ?? 0;
  const linePx = o.line ?? Math.max(2.5, size * 0.016);
  const lw = linePx / k;
  const drop = o.bodyDrop ?? 0;
  const HY = HEAD.y + drop + (o.headDrop ?? 0), BY = BODY.y + drop;

  ctx.save();
  ctx.translate(x, y); ctx.rotate(o.tilt ?? 0); ctx.scale(k * (1 + sq * 0.12), k * (1 - sq * 0.12));
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // ---------- 各部位的路径（都接受偏移 dx, dy，用来做光影） ----------
  const hx = 2 * sa; // 侧身时头略往前
  const headTilt = o.headTilt ?? 0;
  const head = (p = new Path2D(), dx = 0, dy = 0) => { p.ellipse(hx + dx, HY + dy, HEAD.rx, HEAD.ry, headTilt, 0, Math.PI * 2); return p; };
  const brx = BODY.rx - 2.5 * Math.abs(sa);
  const body = (p = new Path2D(), dx = 0, dy = 0) => { p.ellipse(dx, BY + dy, brx, BODY.ry, 0, 0, Math.PI * 2); return p; };
  const ell = (cx, cy, rx, ry, rot = 0) => (p = new Path2D(), dx = 0, dy = 0) => { p.ellipse(cx + dx, cy + dy, rx, ry, rot, 0, Math.PI * 2); return p; };

  // 脚
  const lift = o.footLift ?? [0, 0], st = o.stride ?? 0;
  const feet = [-1, 1].map((side, i) => {
    // 坐下（o.sit 可以是 0～1 的进度）：脚从身体下面滑到身前，过半后画在身体前面
    const sit = o.sit === true ? 1 : Math.max(0, Math.min(1, o.sit || 0));
    // 迈步：右脚（side=+1）在前。前脚只伸出一点贴着身体前沿，后脚往后多伸，从身体后沿露出来
    const z = side * st > 0 ? side * st * 16 : side * st * 18;
    const X = side * (13 + 2 * sit), Z = (5 + z) * (1 - sit) + 18 * sit;
    const q = proj(X, Z);
    const fy = (-3 + q.d * 0.1) * (1 - sit) - lift[i];
    return { d: q.d, front: sit > 0.5, path: ell(q.x, fy, 10 + 2.5 * Math.abs(sa) + sit * 0.5, 7 + sit) };
  });

  // 手
  const armPath = (px, py, ang) => (p = new Path2D(), dx = 0, dy = 0) => {
    const m = new DOMMatrix().translate(px + dx, py + dy).rotate((ang * 180) / Math.PI);
    const e = new Path2D(); e.ellipse(0, 11, 8.5, 14, 0, 0, Math.PI * 2);
    p.addPath(e, m); return p;
  };
  let arms;
  if (o.hands) {
    arms = o.hands.map((h) => ({ d: h.front ? 99 : 0, path: armPath(h.x, h.y + drop, h.ang) }));
  } else {
    arms = [-1, 1].map((side) => {
      const q = proj(side * 28, 6); // 肩膀略靠前
      const open = (side < 0 ? o.armL : o.armR) ?? 0.6;
      const swing = (side < 0 ? o.swingL : o.swingR) ?? 0;
      // 外张方向跟着手在画面上的左右位置走：转到背面时左右手对调，手仍然朝外张开
      const out = Math.sign(q.x) || -side;
      const ang = -out * open * Math.abs(ca) - sa * 0.75 - swing * Math.sign(sa || 1);
      return { d: q.d, path: armPath(q.x, -42 + drop, ang) };
    });
  }
  const backArms = arms.filter((m) => m.d < -10);
  const frontArms = arms.filter((m) => m.d > 10);
  const sideArms = arms.filter((m) => Math.abs(m.d) <= 10);
  const backFeet = feet.filter((f) => !f.front), frontFeet = feet.filter((f) => f.front);

  // 上光：每个部位单独处理。先铺暗面，再在部位内部盖上往左上偏移的同形亮面，右下边缘留出一道暗面
  const lit = (f, kk = 1) => {
    const shape = f();
    ctx.fillStyle = PAL.bodyShade; ctx.fill(shape);
    ctx.save(); ctx.clip(shape);
    ctx.fillStyle = PAL.body; ctx.fill(f(new Path2D(), -LIGHT.x * kk, -LIGHT.y * kk));
    ctx.restore();
  };
  const outline = (f, w) => { ctx.lineWidth = w; ctx.strokeStyle = PAL.ink; ctx.stroke(f()); };
  // 单独成块的部位（身前的手和脚、身后的手）：细小部位亮面偏移要小，否则大半是暗面、看着像个洞
  const solid = (f) => { lit(f, 0.3); outline(f, lw); };
  // 身前的部位在身体上投一道影子，看起来是凸出来的
  const castShadow = (f) => {
    ctx.save(); ctx.clip(body());
    ctx.fillStyle = rgba(PAL.bodyDeep, 0.5); ctx.fill(f(new Path2D(), 4, 3.5));
    ctx.restore();
  };
  const footFill = (f) => { ctx.fillStyle = mix(PAL.body, PAL.bodyShade, 0.55); ctx.fill(f()); };

  if ((o.fx ?? []).includes('speed')) speedLines(ctx, sa, BY, lw);
  // 1. 身后的手
  backArms.forEach((m) => solid(m.path));
  // 2. 外轮廓：相连部位一起描粗线，再填色盖掉内侧，只留一圈外轮廓
  const merged = [...backFeet.map((f) => f.path), ...sideArms.map((m) => m.path), body, head];
  merged.forEach((f) => outline(f, lw * 2));
  // 3. 从后往前上光：脚、两侧的手、身体（后画的盖住先画的，接缝处没有内线）
  [...backFeet].sort((p, q) => p.d - q.d).forEach((f) => footFill(f.path));
  sideArms.forEach((m) => lit(m.path, 0.3));
  lit(body);
  // 4. 头在身体上的投影，让头和身体分得开
  ctx.save(); ctx.clip(body());
  const neck = new Path2D(); neck.ellipse(hx + 3, HY + 9, HEAD.rx * 0.94, HEAD.ry, headTilt, 0, Math.PI * 2);
  ctx.fillStyle = rgba(PAL.bodyDeep, 0.55); ctx.fill(neck);
  ctx.restore();
  // 5. 坐下时身前的脚
  frontFeet.forEach((f) => { castShadow(f.path); solid(f.path); });
  // 6. 头
  lit(head);
  // 7. 高光
  const hl = (cx, cy, r, al) => { const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); };
  ctx.save(); ctx.clip(head()); hl(hx - 13, HY - 13, 12, 0.9); ctx.restore();
  // 8. 脸和情绪符号
  drawFace(ctx, hx, HY, a, headTilt, o, lw);
  // 9. 身前的手
  frontArms.forEach((m) => { castShadow(m.path); solid(m.path); });

  ctx.restore();
}

function drawFace(ctx, hx, HY, a, headTilt, o, lw) {
  ctx.save();
  ctx.translate(hx, HY); ctx.rotate(headTilt); ctx.translate(-hx, -HY);
  const look = (o.look ?? 0) * 0.16;
  const ey = HY - 2 + (o.lookY ?? 0) * 3;
  // 脸上的点贴在球面上：经度 th 的点转身后落在 x = R·sin(th + 角度)，朝向观众的程度是 cos
  const at = (th) => { const t = th + a + look; return { x: hx + HEAD.rx * Math.sin(t), v: Math.cos(t) }; };
  const wf = (v) => Math.pow(Math.max(0.25, v), 0.8);
  const fx = new Set(o.fx ?? []);

  // 腮红：边缘柔和，浓度越高越大
  const bl = o.blush ?? 1;
  const blushA = Math.min(1, 0.75 * bl), br = 7.5 * (1 + 0.18 * Math.max(0, bl - 1));
  for (const th of [-0.66, 0.66]) {
    const p = at(th); if (p.v < 0.12 || blushA <= 0) continue;
    ctx.save(); ctx.translate(p.x, ey + 11); ctx.scale(wf(p.v), 0.62);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, br);
    g.addColorStop(0, rgba(PAL.blush, blushA)); g.addColorStop(0.65, rgba(PAL.blush, blushA * 0.8)); g.addColorStop(1, rgba(PAL.blush, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI * 2); ctx.fill();
    if (o.blushLines) {
      ctx.strokeStyle = rgba(PAL.ink, 0.55); ctx.lineWidth = lw * 0.35;
      for (const dx of [-3.2, 0, 3.2]) { ctx.beginPath(); ctx.moveTo(dx + 1.6, -3.2); ctx.lineTo(dx - 1.6, 3.2); ctx.stroke(); }
    }
    ctx.restore();
  }
  // 眼睛
  const eyePos = [];
  for (const [th, sgn] of [[-0.33, -1], [0.33, 1]]) {
    const p = at(th); if (p.v < 0.12) continue;
    const w = wf(p.v);
    eyePos.push({ x: p.x, sgn, w });
    ctx.save(); ctx.translate(p.x, ey); ctx.scale(w, 1);
    drawEye(ctx, o.eyes ?? 'open', o.lid ?? 0, sgn, lw, o.blink ?? 0);
    ctx.restore();
  }
  // 嘴
  const m = at(0);
  if (m.v > 0.3) { ctx.save(); ctx.translate(m.x, ey + 8); ctx.scale(wf(m.v), 1); drawMouth(ctx, o.mouth ?? 'smile', lw); ctx.restore(); }

  // 泪和汗：贴着脸
  const outer = eyePos.length ? eyePos.reduce((p, q) => (q.x > p.x ? q : p)) : null;
  ctx.save(); ctx.globalAlpha *= o.fxAlpha ?? 1;
  if (fx.has('tears')) for (const e of eyePos) tearStream(ctx, e.x + e.sgn * 1.5, ey + 4, e.sgn, lw);
  if (fx.has('tearDrop') && outer) drop(ctx, outer.x + 4.5, ey + 7, 2.6, WATER, lw);
  ctx.restore();
  ctx.restore();

  // 头顶周围的符号：不跟着歪头转，保持端正
  const R = HEAD.rx;
  ctx.save(); ctx.globalAlpha *= o.fxAlpha ?? 1;
  if (fx.has('sweat')) drop(ctx, hx + R * 0.86, HY - 16, 4.2, WATER, lw);
  if (fx.has('hearts')) { heart(ctx, hx + 36, HY - 30, 8, lw); heart(ctx, hx + 47, HY - 46, 5.5, lw); }
  if (fx.has('zzz')) [[30, -30, 15], [41, -44, 11.5], [50, -56, 8.5]].forEach(([dx, dy, s]) => zLetter(ctx, hx + dx, HY + dy, s, lw));
  if (fx.has('question')) mark(ctx, '?', hx + 38, HY - 30, 22, lw);
  if (fx.has('exclaim')) for (const [ang, len] of [[-2.2, 9], [-1.57, 10], [-0.94, 9]]) {
    const r0 = R + 6; ctx.beginPath(); ctx.moveTo(hx + Math.cos(ang) * r0, HY + Math.sin(ang) * r0 * 0.95);
    ctx.lineTo(hx + Math.cos(ang) * (r0 + len), HY + Math.sin(ang) * (r0 + len) * 0.95); ctx.lineWidth = lw * 0.7; ctx.strokeStyle = PAL.ink; ctx.stroke();
  }
  if (fx.has('anger')) angerMark(ctx, hx + 24, HY - 22, 9.5, lw);
  if (fx.has('dots')) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(hx + 30 + i * 6.5, HY - 34 - i * 2, 1.8, 0, Math.PI * 2); ctx.fillStyle = PAL.ink; ctx.fill(); }
  if (fx.has('sparkles')) [[-40, -24, 5.5], [41, -14, 4.5], [30, -42, 3.8]].forEach(([dx, dy, s]) => star(ctx, hx + dx, HY + dy, s, lw));
  ctx.restore();
}

// ---------- 眼睛 ----------
function drawEye(ctx, type, lid, sgn, lw, blink = 0) {
  const ink = (w) => { ctx.lineWidth = lw * w; ctx.strokeStyle = PAL.ink; ctx.stroke(); };
  const opened = !['closed', 'happy'].includes(type);
  if (opened && blink > 0.82) { ctx.beginPath(); ctx.moveTo(-4.6, 0.6); ctx.quadraticCurveTo(0, 2.2, 4.6, 0.6); ink(0.62); return; }
  if (opened && blink > 0) ctx.scale(1, 1 - blink * 0.85);
  if (type === 'closed') { ctx.beginPath(); ctx.arc(0, -2, 5, 0.25, Math.PI - 0.25); ink(0.62); return; }
  if (type === 'happy') { ctx.beginPath(); ctx.arc(0, 2.5, 5, Math.PI + 0.3, Math.PI * 2 - 0.3); ink(0.66); return; }

  const big = type === 'wide' ? 1.18 : type === 'blank' ? 0.88 : 1;
  const rx = 3.8 * big, ry = 5.2 * big;
  ctx.save();
  // 眼皮：困 = 上半盖住；lid 斜度 = 生气 / 担心
  const lidY = type === 'half' ? 1.4 : lid !== 0 ? -1.6 : null;
  const slope = -lid * sgn * 0.55; // 生气时内眼角压低：左眼内侧在右，右眼内侧在左
  if (lidY !== null) { const c = new Path2D(); c.moveTo(-9, lidY - 9 * slope); c.lineTo(9, lidY + 9 * slope); c.lineTo(9, 12); c.lineTo(-9, 12); c.closePath(); ctx.clip(c); }
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = PAL.eye; ctx.fill();
  if (type === 'teary') { // 眼底一汪水
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(150,200,240,0.6)'; ctx.beginPath(); ctx.ellipse(0, 3.6, 4.2, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#fff';
  if (type === 'sparkle') { starShape(ctx, 0.9, -1.6, 2.6); ctx.fill(); ctx.beginPath(); ctx.arc(-1.3, 2.2, 0.8, 0, Math.PI * 2); ctx.fill(); }
  else if (type !== 'blank') {
    const hs = type === 'teary' || type === 'wide' ? 1.3 : 1;
    ctx.beginPath(); ctx.arc(1.1, -1.9, 1.45 * hs, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-1.2, 2.1, 0.7 * hs, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (lidY !== null) { // 眼皮线
    ctx.beginPath(); ctx.moveTo(-rx - 1.2, lidY - (rx + 1.2) * slope); ctx.lineTo(rx + 1.2, lidY + (rx + 1.2) * slope); ink(0.55);
  }
}

// ---------- 嘴 ----------
function drawMouth(ctx, type, lw) {
  const ink = (w = 0.55) => { ctx.lineWidth = lw * w; ctx.strokeStyle = PAL.ink; ctx.stroke(); };
  switch (type) {
    case 'smile': ctx.beginPath(); ctx.arc(0, 0, 3.8, 0.35, Math.PI - 0.35); ink(); break;
    case 'small': ctx.beginPath(); ctx.moveTo(-2.2, 1.4); ctx.quadraticCurveTo(0, 2.2, 2.2, 1.4); ink(); break;
    case 'open': {
      const p = new Path2D(); p.moveTo(-4.4, 0); p.quadraticCurveTo(0, 0.6, 4.4, 0); p.arc(0, 0, 4.4, 0, Math.PI); p.closePath();
      ctx.fillStyle = MOUTH_IN; ctx.fill(p);
      ctx.save(); ctx.clip(p); ctx.fillStyle = TONGUE; ctx.beginPath(); ctx.ellipse(0, 4.2, 2.8, 1.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.lineWidth = lw * 0.5; ctx.strokeStyle = PAL.ink; ctx.stroke(p); break;
    }
    case 'o': ctx.beginPath(); ctx.ellipse(0, 1.8, 2.1, 2.7, 0, 0, Math.PI * 2); ctx.fillStyle = MOUTH_IN; ctx.fill(); ink(0.5); break;
    case 'frown': ctx.beginPath(); ctx.arc(0, 4.2, 3.4, Math.PI + 0.45, Math.PI * 2 - 0.45); ink(); break;
    case 'wavy': ctx.beginPath(); for (let i = 0; i <= 16; i++) { const t = i / 16, xx = -4.2 + t * 8.4, yy = 1.4 + Math.sin(t * Math.PI * 3) * 0.9; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ink(0.5); break;
    case 'pout': ctx.beginPath(); ctx.moveTo(-1.8, 0.4); ctx.quadraticCurveTo(0, -1.4, 0, 1.2); ctx.quadraticCurveTo(0, -1.4, 1.8, 0.4); ink(0.5); break;
    default: break;
  }
}

// ---------- 情绪小符号 ----------
function drop(ctx, x, y, r, col, lw) {
  ctx.beginPath(); ctx.moveTo(x, y - r * 2.1); ctx.bezierCurveTo(x + r * 0.4, y - r * 1.1, x + r, y - r * 0.4, x + r, y + r * 0.2);
  ctx.arc(x, y + r * 0.2, r, 0, Math.PI); ctx.bezierCurveTo(x - r, y - r * 0.4, x - r * 0.4, y - r * 1.1, x, y - r * 2.1);
  ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = lw * 0.45; ctx.strokeStyle = PAL.ink; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - r * 0.35, y, r * 0.28, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
}
function tearStream(ctx, x, y, sgn, lw) {
  const p = new Path2D(); p.moveTo(x - 1.6, y); p.quadraticCurveTo(x + sgn * 1.5, y + 9, x + sgn * 0.6, y + 19);
  p.arc(x + sgn * 0.6 - 1.6 * 0 + 0, y + 19, 2, 0, Math.PI); p.quadraticCurveTo(x - 3.2 + sgn * 1.4, y + 9, x - 1.6, y);
  ctx.fillStyle = 'rgba(170,215,245,0.95)'; ctx.fill(p); ctx.lineWidth = lw * 0.35; ctx.strokeStyle = rgba(PAL.ink, 0.7); ctx.stroke(p);
}
function heart(ctx, x, y, s, lw) {
  ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  ctx.fillStyle = HEART; ctx.fill(); ctx.lineWidth = lw * 0.5; ctx.strokeStyle = PAL.ink; ctx.stroke();
}
function zLetter(ctx, x, y, s, lw) {
  ctx.beginPath(); ctx.moveTo(x - s * 0.35, y - s * 0.4); ctx.lineTo(x + s * 0.35, y - s * 0.4); ctx.lineTo(x - s * 0.35, y + s * 0.4); ctx.lineTo(x + s * 0.35, y + s * 0.4);
  ctx.lineWidth = lw * 0.6; ctx.strokeStyle = PAL.ink; ctx.stroke();
}
function mark(ctx, ch, x, y, s, lw) {
  ctx.font = `bold ${s}px "Microsoft YaHei", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = lw * 0.5; ctx.strokeStyle = '#fff'; ctx.strokeText(ch, x, y); ctx.fillStyle = PAL.ink; ctx.fillText(ch, x, y);
}
function angerMark(ctx, x, y, s, lw) {
  ctx.lineWidth = lw * 0.6; ctx.strokeStyle = ANGER;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, cx = x + Math.cos(a) * s * 0.75, cy = y + Math.sin(a) * s * 0.75;
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.5, a + Math.PI * 0.75, a + Math.PI * 1.25); ctx.stroke();
  }
}
function starShape(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); }
  ctx.closePath();
}
function star(ctx, x, y, r, lw) { starShape(ctx, x, y, r); ctx.fillStyle = SPARK; ctx.fill(); ctx.lineWidth = lw * 0.4; ctx.strokeStyle = PAL.ink; ctx.stroke(); }
function speedLines(ctx, sa, BY, lw) {
  const back = sa >= 0 ? -1 : 1; // 朝右跑时线在左边
  ctx.lineWidth = lw * 0.6; ctx.strokeStyle = rgba(PAL.ink, 0.5);
  for (const [dy, len] of [[-58, 14], [-38, 20], [-18, 12]]) {
    const x0 = back * 40; ctx.beginPath(); ctx.moveTo(x0, BY + 30 + dy); ctx.lineTo(x0 + back * len, BY + 30 + dy); ctx.stroke();
  }
}

// 单独画 Zzz（例如躺着睡觉时身体是横的，符号要保持正着）。x, y 是第一个 Z 的位置，size 同小白的身高
export function drawZzz(ctx, x, y, size) {
  const k = size / UNIT_H, lw = Math.max(2.5, size * 0.016) / k;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  [[0, 0, 15], [11, -14, 11.5], [20, -26, 8.5]].forEach(([dx, dy, s]) => zLetter(ctx, dx, dy, s, lw));
  ctx.restore();
}
