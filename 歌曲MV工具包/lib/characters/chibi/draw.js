// 小白与朵 · Q 版角色绘制库（SVG，512 坐标系）
// 2026-12-04 由新年表情包「帽帽」的画法复制改来（原件在 表情包/新年表情/src/draw.mjs，不要动它）。
//   朵   = 帽帽（红毛衣 / 米白报童帽 / 黑长直 + 空气刘海），银星发夹换成小白花
//   小白 = 同一副脸和比例，白色毛线帽 + 浅绿毛衣（2026-12-04 定稿方向 3）
//   o.back = true 画背面
// character({ who: 'duo' | 'xiaobai', hair: 'black' | 'white', ...表情和手臂参数 })

export const C = {
  line: '#3B2A2A',
  skin: '#FFE7D8', skinSh: '#F6CDB9', blush: '#FF8C9C',
  hair: '#2A2330', hairHi: '#4B4258',
  cap: '#F4EBDC', capSh: '#E2D3BC', capDk: '#CDBB9F',
  red: '#D8312F', redSh: '#B01E24', redHi: '#EA5A4E',
  shirt: '#FFFBF4',
  star: '#E6EAF1', starSh: '#A9B2C2',
  gold: '#F7C548', goldSh: '#DC9A1F', goldHi: '#FFE69A',
  eye: '#2B1E26', mouth: '#A3283A', tongue: '#FF8A97',
  tear: '#8FD3FF', pink: '#FF7FA6',
  shoe: '#2B2228',
};
const L = C.line;
export const LOOKS = {
  duo: { sw: C.red, swSh: C.redSh, swHi: C.redHi, shirt: C.shirt, hair: C.hair, hairHi: C.hairHi, pendant: true },
  xiaobai: { sw: '#F6F1E6', swSh: '#D9CDB8', swHi: '#FFFFFF', shirt: '#D6E8F4', hair: C.hair, hairHi: C.hairHi, pendant: false },
};
// 小白的造型方案（试稿）：o.xb = 'fluffy' 蓬松圆发 | 'side' 侧分 | 'beanie' 白毛线帽 | 'blob' 原来的白团子
export const XB_STYLES = {
  zigzag: { sw: '#F6F1E6', swSh: '#D9CDB8', swHi: '#FFFFFF', shirt: '#D6E8F4' },
  fluffy: { sw: '#CFE2F3', swSh: '#9FBEDB', swHi: '#EAF3FB', shirt: '#FFFBF4' },
  side: { sw: '#F6F1E6', swSh: '#D9CDB8', swHi: '#FFFFFF', shirt: '#D6E8F4' },
  beanie: { sw: '#D3E6C9', swSh: '#A5C796', swHi: '#EEF7E8', shirt: '#FFFBF4' },
};
export const HAIRS = {
  black: { hair: C.hair, hairHi: C.hairHi },
  white: { hair: '#F3F0EA', hairHi: '#FFFFFF', hairSh: '#D8D1C6' },
};
let K = LOOKS.duo;
const SW = 5;          // 主线宽
const AW = 30;         // 手臂粗细

const n = v => Math.round(v * 10) / 10;
const P = (x, y) => `${n(x)} ${n(y)}`;
const rad = d => d * Math.PI / 180;
const pol = (x, y, r, deg) => [x + r * Math.cos(rad(deg)), y + r * Math.sin(rad(deg))];

export function seg(x1, y1, x2, y2, w, color) {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round"/>`;
}

// ---------------------------------------------------------------- 手
// dir = 手指朝向（度，0=右，-90=上）。返回 {o: 描边层, f: 填色层}
function hand(type, x, y, dir = -90) {
  const o = [], f = [];
  const finger = (deg, len, w = 11) => {
    const [ex, ey] = pol(x, y, len, deg);
    o.push(seg(x, y, ex, ey, w + SW * 2, L));
    f.push(seg(x, y, ex, ey, w, C.skin));
  };
  if (type === 'open') {
    [-36, -12, 12, 36].forEach((d, i) => finger(dir + d, i === 0 || i === 3 ? 25 : 29));
    finger(dir + 78, 19, 12);
  } else if (type === 'v') {
    finger(dir - 13, 33); finger(dir + 13, 33);
  } else if (type === 'flat') {
    const [cx, cy] = pol(x, y, 9, dir);
    o.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${24 + SW}" ry="${15 + SW}" fill="${L}" transform="rotate(${dir} ${n(cx)} ${n(cy)})"/>`);
    f.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="24" ry="15" fill="${C.skin}" transform="rotate(${dir} ${n(cx)} ${n(cy)})"/>`);
  }
  const r = type === 'flat' ? 0 : 16;
  if (r) {
    o.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${r + SW}" fill="${L}"/>`);
    f.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${C.skin}"/>`);
  }
  return { o: o.join(''), f: f.join('') };
}

// ---------------------------------------------------------------- 手臂
// a = { to:[x,y], ctrl:[x,y], hand:'fist'|'open'|'v'|'flat'|'none', dir, prop:'svg(画在手下面)', over:'svg(画在手臂上面)' }
const SHOULDER = { L: [216, 354], R: [296, 354] };
function arm(a, side) {
  if (!a) return '';
  const s = SHOULDER[side];
  const [tx, ty] = a.to;
  const c = a.ctrl || [(s[0] + tx) / 2, (s[1] + ty) / 2];
  // 袖口停在手腕处
  const dx = tx - c[0], dy = ty - c[1], d = Math.hypot(dx, dy) || 1;
  const ex = tx - dx / d * 22, ey = ty - dy / d * 22;
  const path = `M${P(...s)} Q${P(...c)} ${P(ex, ey)}`;
  const h = a.hand === 'none' ? { o: '', f: '' } : hand(a.hand || 'fist', tx, ty, a.dir ?? -90);
  // 袖口罗纹：一小段深红
  const cx0 = ex - dx / d * 8, cy0 = ey - dy / d * 8;
  return [
    a.prop || '',
    h.o, h.f,
    `<path d="${path}" fill="none" stroke="${L}" stroke-width="${AW + SW * 2}" stroke-linecap="round"/>`,
    `<path d="${path}" fill="none" stroke="${K.sw}" stroke-width="${AW}" stroke-linecap="round"/>`,
    seg(cx0, cy0, ex, ey, AW - 4, K.swSh),
    // 肩部补色，盖住袖子起点的描边
    `<circle cx="${s[0]}" cy="${s[1]}" r="${AW / 2 - 1}" fill="${K.sw}"/>`,
    a.over || '',
  ].join('');
}

// ---------------------------------------------------------------- 腿
function legs(type = 'stand', step = 0, stride = 0) {
  // 正面走路（照参考片的纸片人）：step 左右脚交替抬起（-1～1，正值抬左脚）；stride 两脚张开（正）/ 并拢（负），-1～1
  if ((step || stride) && type === 'stand') {
    const lL = Math.max(0, step) * 14, lR = Math.max(0, -step) * 14;
    const sL = -stride * 12, sR = stride * 12;
    const legW = (x1, y1, x2, y2) => seg(x1, y1, x2, y2, 24 + SW * 2, L) + seg(x1, y1, x2, y2, 24, C.skin);
    const shoeW = (x, y, rot) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="23" ry="12" fill="${C.shoe}" stroke="${L}" stroke-width="${SW}" transform="rotate(${n(rot)} ${n(x)} ${n(y)})"/>`;
    return legW(234, 436, 232 + sL, 474 - lL) + legW(278, 436, 280 + sR, 474 - lR) + shoeW(226 + sL, 483 - lL, -lL * 0.6) + shoeW(286 + sR, 483 - lR, lR * 0.6);
  }
  const leg = (x1, y1, x2, y2) => seg(x1, y1, x2, y2, 24 + SW * 2, L) + seg(x1, y1, x2, y2, 24, C.skin);
  const shoe = (x, y, rot) =>
    `<ellipse cx="${x}" cy="${y}" rx="23" ry="12" fill="${C.shoe}" stroke="${L}" stroke-width="${SW}" transform="rotate(${rot} ${x} ${y})"/>` +
    `<ellipse cx="${x - 6}" cy="${y - 4}" rx="7" ry="3" fill="#5A4B55" transform="rotate(${rot} ${x} ${y})"/>`;
  if (type === 'jump') {
    return leg(234, 436, 214, 462) + leg(278, 436, 298, 462) + shoe(206, 470, -25) + shoe(306, 470, 25);
  }
  if (type === 'sit') {
    return leg(232, 440, 214, 462) + leg(280, 440, 298, 462) + shoe(206, 468, -70) + shoe(306, 468, 70);
  }
  return leg(234, 436, 232, 474) + leg(278, 436, 280, 474) + shoe(226, 483, 0) + shoe(286, 483, 0);
}

// ---------------------------------------------------------------- 身体（毛衣）
function body(o = {}) {
  const belly = o.belly;
  const torso = belly
    ? `M210 336 Q256 328 302 336 C340 352 356 410 344 440 Q256 458 168 440 C156 410 172 352 210 336 Z`
    : `M210 336 Q256 328 302 336 C322 348 334 392 340 438 Q256 452 172 438 C178 392 190 348 210 336 Z`;
  const cable = x0 => {
    let d = '';
    for (let y = 366; y < 428; y += 15) d += `M${x0 - 7} ${y} L${x0} ${y + 7} L${x0 + 7} ${y} `;
    return `<path d="${d}" fill="none" stroke="${K.swSh}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  return [
    // 衬衫下摆
    `<path d="M178 430 Q256 446 334 430 L336 448 Q256 464 176 448 Z" fill="${K.shirt}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`,
    `<path d="${torso}" fill="${K.sw}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`,
    '<g>',
    belly ? '' : cable(222) + cable(290),
    belly ? `<path d="M206 404 Q214 380 232 372" fill="none" stroke="${K.swHi}" stroke-width="6" stroke-linecap="round"/>` : '',
    // 下摆罗纹
    belly ? '' : `<path d="M180 424 Q256 438 332 424" fill="none" stroke="${K.swSh}" stroke-width="3.2"/>`,
    '</g><g>',
    // V 领 + 衬衫领
    `<path d="M234 338 L256 376 L278 338 Z" fill="${K.shirt}" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>`,
    `<path d="M256 352 L234 336 L230 358 Z" fill="${K.shirt}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>`,
    `<path d="M256 352 L278 336 L282 358 Z" fill="${K.shirt}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>`,
    // 金色小吊坠
    K.pendant ? `<circle cx="256" cy="366" r="4.5" fill="${C.gold}" stroke="${L}" stroke-width="2"/>` : '',
    '</g>',
  ].join('');
}

// ---------------------------------------------------------------- 头
const EYE = { L: [212, 284], R: [300, 284] };
export function sparkle(x, y, r, color = C.gold, stroke = true) {
  const d = `M${P(x, y - r)} Q${P(x, y)} ${P(x + r, y)} Q${P(x, y)} ${P(x, y + r)} Q${P(x, y)} ${P(x - r, y)} Q${P(x, y)} ${P(x, y - r)} Z`;
  return `<path d="${d}" fill="${color}" ${stroke ? `stroke="${L}" stroke-width="2.5" stroke-linejoin="round"` : ''}/>`;
}
export function heartPath(x, y, s = 1) {
  // 以 (x,y) 为中心，宽约 32s
  const k = v => n(v * s);
  return `M${n(x)} ${n(y + 12 * s)} C${n(x - k(22))} ${n(y - k(2))} ${n(x - k(14))} ${n(y - k(20))} ${n(x)} ${n(y - k(8))} C${n(x + k(14))} ${n(y - k(20))} ${n(x + k(22))} ${n(y - k(2))} ${n(x)} ${n(y + 12 * s)} Z`;
}
export function heart(x, y, s = 1, color = C.red, rot = 0) {
  return `<g transform="rotate(${rot} ${x} ${y})"><path d="${heartPath(x, y, s)}" fill="${color}" stroke="${L}" stroke-width="${Math.max(2.5, 3 * s)}" stroke-linejoin="round"/>` +
    `<ellipse cx="${n(x - 8 * s)}" cy="${n(y - 6 * s)}" rx="${n(4 * s)}" ry="${n(2.6 * s)}" fill="#fff" opacity=".75" transform="rotate(-35 ${n(x - 8 * s)} ${n(y - 6 * s)})"/></g>`;
}

function eye(type, side) {
  const [x, y] = EYE[side];
  const sgn = side === 'L' ? -1 : 1;
  switch (type) {
    case 'happy':
      return `<path d="M${x - 15} ${y + 5} Q${x} ${y - 14} ${x + 15} ${y + 5}" fill="none" stroke="${L}" stroke-width="6" stroke-linecap="round"/>`;
    case 'closed':
      return `<path d="M${x - 15} ${y - 1} Q${x} ${y + 11} ${x + 15} ${y - 1}" fill="none" stroke="${L}" stroke-width="6" stroke-linecap="round"/>`;
    case 'squeeze': {
      const d = side === 'L' ? `M${x - 12} ${y - 11} L${x + 10} ${y} L${x - 12} ${y + 11}` : `M${x + 12} ${y - 11} L${x - 10} ${y} L${x + 12} ${y + 11}`;
      return `<path d="${d}" fill="none" stroke="${L}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    case 'heart':
      return heart(x, y + 2, 1.05, C.red);
    case 'star':
      return `<ellipse cx="${x}" cy="${y}" rx="16" ry="20" fill="${C.eye}"/>` +
        sparkle(x + 4, y - 6, 10, C.goldHi, false) + `<circle cx="${x - 6}" cy="${y + 9}" r="3" fill="#fff"/>`;
    case 'teary':
      return `<ellipse cx="${x}" cy="${y}" rx="16" ry="19" fill="${C.eye}"/>` +
        `<ellipse cx="${x}" cy="${y + 10}" rx="13" ry="7" fill="${C.tear}" opacity=".85"/>` +
        `<circle cx="${x + 5}" cy="${y - 7}" r="7" fill="#fff"/><circle cx="${x - 6}" cy="${y + 3}" r="3.5" fill="#fff"/>`;
    case 'side': {
      const ox = -5;
      return `<ellipse cx="${x + ox}" cy="${y}" rx="14" ry="17" fill="${C.eye}"/><circle cx="${x + ox + 3}" cy="${y - 7}" r="5.5" fill="#fff"/>`;
    }
    case 'dot':
      return `<circle cx="${x}" cy="${y}" r="7" fill="${C.eye}"/>`;
    default: // open
      return `<ellipse cx="${x}" cy="${y}" rx="15" ry="18" fill="${C.eye}"/>` +
        `<circle cx="${x + 5}" cy="${y - 7}" r="6" fill="#fff"/><circle cx="${x - 5}" cy="${y + 7}" r="2.8" fill="#fff"/>`;
  }
}

function brows(type) {
  if (!type) return '';
  const st = `fill="none" stroke="${L}" stroke-width="5" stroke-linecap="round"`;
  if (type === 'sad') return `<path d="M196 258 Q208 254 224 247" ${st}/><path d="M316 258 Q304 254 288 247" ${st}/>`;
  if (type === 'firm') return `<path d="M196 250 Q210 252 224 259" ${st}/><path d="M316 250 Q302 252 288 259" ${st}/>`;
  if (type === 'up') return `<path d="M198 252 Q211 243 225 249" ${st}/><path d="M314 252 Q301 243 287 249" ${st}/>`;
  return '';
}

function mouth(type = 'smile') {
  const x = 256, y = 320;
  const st = `fill="none" stroke="${L}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
  switch (type) {
    case 'open':
    case 'big': {
      const s = type === 'big' ? 1.3 : 1;
      const k = v => n(v * s);
      return `<g transform="translate(${x} ${y - 2})"><path d="M${-k(18)} ${-k(4)} Q0 ${-k(2)} ${k(18)} ${-k(4)} Q${k(16)} ${k(20)} 0 ${k(22)} Q${-k(16)} ${k(20)} ${-k(18)} ${-k(4)} Z" fill="${C.mouth}" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>` +
        `<path d="M${-k(10)} ${k(14)} Q0 ${k(6)} ${k(10)} ${k(14)} Q${k(6)} ${k(20)} 0 ${k(20.5)} Q${-k(6)} ${k(20)} ${-k(10)} ${k(14)} Z" fill="${C.tongue}"/></g>`;
    }
    case 'cat':
      return `<path d="M${x - 15} ${y - 2} Q${x - 8} ${y + 8} ${x} ${y} Q${x + 8} ${y + 8} ${x + 15} ${y - 2}" ${st}/>`;
    case 'o':
      return `<ellipse cx="${x}" cy="${y + 2}" rx="7" ry="9" fill="${C.mouth}" stroke="${L}" stroke-width="4"/>`;
    case 'wobble':
      return `<path d="M${x - 16} ${y + 6} Q${x - 11} ${y - 1} ${x - 5} ${y + 4} Q${x} ${y + 9} ${x + 5} ${y + 4} Q${x + 11} ${y - 1} ${x + 16} ${y + 6}" ${st}/>`;
    case 'frown':
      return `<path d="M${x - 12} ${y + 6} Q${x} ${y - 4} ${x + 12} ${y + 6}" ${st}/>`;
    case 'flat':
      return `<path d="M${x - 9} ${y + 2} L${x + 9} ${y + 2}" ${st}/>`;
    case 'grin':
      return `<path d="M${x - 20} ${y - 4} Q${x} ${y - 1} ${x + 20} ${y - 4} Q${x + 16} ${y + 18} ${x} ${y + 19} Q${x - 16} ${y + 18} ${x - 20} ${y - 4} Z" fill="#fff" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>` +
        `<path d="M${x - 17} ${y + 6} Q${x} ${y + 9} ${x + 17} ${y + 6}" fill="none" stroke="${L}" stroke-width="2.5"/>`;
    default:
      return `<path d="M${x - 12} ${y - 2} Q${x} ${y + 10} ${x + 12} ${y - 2}" ${st}/>`;
  }
}

function blush(type = 'normal') {
  if (type === 'none') return '';
  const b = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="19" ry="10" fill="${C.blush}" opacity="${type === 'hot' ? .8 : .55}"/>`;
  let s = b(196, 310) + b(316, 310);
  if (type === 'hot') {
    const h = x => [0, 9, 18].map(o => seg(x - 10 + o, 314, x - 4 + o, 304, 2.8, '#E2566F')).join('');
    s += h(196) + h(316);
  }
  return s;
}

const HAIR_BACK = () => K.who === 'xiaobai' ? xbHairBack() : `<path d="M152 196 C128 262 124 350 136 424 L152 414 L166 428 L180 414 L332 414 L346 428 L360 414 L376 424 C388 350 384 262 360 196 Z" fill="${K.hair}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`;

// 小白的头发（后脑一片，画在脸后面）
function xbHairBack() {
  if (K.style === 'beanie') return `<path d="M150 250 C140 200 170 170 200 166 L312 166 C342 170 372 200 362 250 C356 270 344 272 340 258 L172 258 C168 272 156 270 150 250 Z" fill="${K.hair}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  return `<path d="M146 262 C132 170 196 124 256 124 C316 124 380 170 366 262 C360 280 346 286 340 270 L172 270 C166 286 152 280 146 262 Z" fill="${K.hair}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`;
}
const hairPath = (d) => `<path d="${d}" fill="${K.hair}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`;
const hairLine = (d, w = 3) => `<path d="${d}" fill="none" stroke="${K.hairHi}" stroke-width="${w}" stroke-linecap="round"/>`;
// 小白的头发（头顶 + 刘海，画在脸前面）
function xbHairFront() {
  const st = K.style;
  if (st === 'fluffy') {
    // 头顶一圈圆鼓包（云朵状），刘海是往下垂的圆弧小缕
    let d = 'M150 262';
    const top = [];
    for (let i = 0; i <= 8; i++) { const t = Math.PI + Math.PI * i / 8; top.push([256 + 112 * Math.cos(t), 212 + 84 * Math.sin(t)]); }
    top[0] = [148, 250]; top[8] = [364, 250];
    d += ` L${top[0][0]} ${top[0][1]}`;
    for (let i = 1; i <= 8; i++) {
      const [x0, y0] = top[i - 1], [x1, y1] = top[i], mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      const ox = mx - 256, oy = my - 212, k = 1.12; d += ` Q${256 + ox * k} ${212 + oy * k} ${x1} ${y1}`;
    }
    d += ' L362 262';
    const fr = [[362, 262], [334, 236], [306, 244], [278, 234], [250, 244], [222, 234], [194, 244], [168, 238], [150, 262]];
    for (let i = 1; i < fr.length; i++) { const [x0, y0] = fr[i - 1], [x1, y1] = fr[i]; d += ` Q${(x0 + x1) / 2} ${Math.max(y0, y1) + 15} ${x1} ${y1}`; }
    d += ' Z';
    return hairPath(d) + hairLine('M188 176 Q222 152 262 150', 7) + hairLine('M236 204 Q232 220 228 230 M292 204 Q296 218 298 228');
  }
  if (st === 'side') {
    // 侧分：发旋在右上，刘海整片往左扫，右边额头露出来
    const d = 'M150 264 C140 178 196 134 256 134 C316 134 372 178 362 262 L356 270 C352 238 338 214 306 204 C286 232 236 250 186 252 C176 256 166 262 160 272 Z';
    return hairPath(d) + hairLine('M300 146 Q304 172 306 202', 3.5) + hairLine('M290 196 Q248 226 200 244 M276 178 Q236 210 186 228') + hairLine('M190 172 Q220 152 256 150', 7);
  }
  if (st === 'beanie') {
    // 白色毛线帽：帽身竖罗纹 + 翻边 + 毛球；帽檐下露出一点碎刘海
    // 帽檐下只在耳朵两边露出两撮头发
    const fringe = hairPath('M150 228 Q146 262 166 276 Q170 258 186 266 Q182 244 190 232 Z') + hairPath('M362 228 Q366 262 346 276 Q342 258 326 266 Q330 244 322 232 Z');
    return fringe + beanieHat();
  }
  // zigzag：上一版的锯齿刘海
  const tips = [[352, 252], [342, 226], [330, 244], [316, 218], [300, 242], [282, 216], [264, 240], [246, 214], [228, 240], [210, 216], [194, 244], [180, 224], [168, 250], [158, 262]];
  let d = `M150 258 C140 178 196 136 256 136 C316 136 372 178 362 258 L358 268`;
  let prev = [358, 268];
  for (const [x, y] of tips) { d += ` Q${(prev[0] + x) / 2} ${Math.min(prev[1], y) - 4} ${x} ${y}`; prev = [x, y]; }
  return hairPath(d + ' Z') + hairLine('M196 170 Q226 150 262 150', 7);
}

// 小白的白色毛线帽：帽身竖罗纹 + 翻边 + 毛球（back = 背面，少了左上的高光）
export const HAT = { W0: '#FBF8F1', WS: '#E4DCCB' };
function beanieHat(back = false) {
  const { W0, WS } = HAT;
  const dome = `<path d="M142 214 C136 120 200 82 256 82 C312 82 376 120 370 214 Z" fill="${W0}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  let ribs = ''; for (let x = 176; x <= 336; x += 20) ribs += `M${x} ${x < 256 ? 110 + (256 - x) * 0.35 : 110 + (x - 256) * 0.35} Q${x + (x - 256) * 0.06} 160 ${x + (x - 256) * 0.08} 206 `;
  const band = `<path d="M134 204 Q256 186 378 204 L376 240 Q256 222 136 240 Z" fill="${W0}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  let bribs = ''; for (let x = 148; x <= 364; x += 12) bribs += `M${x} ${200 + Math.abs(x - 256) * 0.04} L${x} ${232 + Math.abs(x - 256) * 0.04} `;
  const pom = `<circle cx="256" cy="80" r="24" fill="${W0}" stroke="${L}" stroke-width="${SW}"/><path d="M244 70 Q250 62 260 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
  return pom + dome + `<path d="${ribs}" fill="none" stroke="${WS}" stroke-width="3" stroke-linecap="round"/>` +
    (back ? '' : `<path d="M168 130 Q196 104 232 98" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`) +
    band + `<path d="${bribs}" fill="none" stroke="${WS}" stroke-width="2.6" stroke-linecap="round"/>`;
}

// 朵的报童帽背面：看不到帽舌
function capBack() {
  return `<g transform="rotate(6 256 170)">` +
    `<ellipse cx="256" cy="152" rx="126" ry="62" fill="${C.cap}" stroke="${L}" stroke-width="${SW}"/>` +
    `<path d="M256 92 Q206 120 178 192 M256 92 Q256 140 256 204 M256 92 Q306 120 334 192" fill="none" stroke="${C.capSh}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path d="M138 180 Q256 208 374 180 L372 194 Q256 222 140 194 Z" fill="${C.capSh}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<circle cx="256" cy="91" r="8" fill="${C.cap}" stroke="${L}" stroke-width="4"/></g>`;
}

// 背面：腿、毛衣背面、两只手、后脑头发、帽子；朵的小白花在背面看在左边
function backView(o) {
  const torso = `M210 336 Q256 328 302 336 C322 348 334 392 340 438 Q256 452 172 438 C178 392 190 348 210 336 Z`;
  const bodyBack = `<path d="M178 430 Q256 446 334 430 L336 448 Q256 464 176 448 Z" fill="${K.shirt}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<path d="${torso}" fill="${K.sw}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<path d="M180 424 Q256 438 332 424" fill="none" stroke="${K.swSh}" stroke-width="3.2"/>`;
  const arms = arm(o.armL || { to: [198, 424], ctrl: [192, 392] }, 'L') + arm(o.armR || { to: [314, 424], ctrl: [320, 392] }, 'R');
  const skull = `<ellipse cx="256" cy="250" rx="108" ry="93" fill="${K.hair}" stroke="${L}" stroke-width="${SW}"/>`;
  let head;
  if (K.who === 'xiaobai') {
    head = skull + `<path d="M214 290 Q218 312 222 326 M256 296 L256 334 M298 290 Q294 312 290 326" fill="none" stroke="${K.hairHi}" stroke-width="3" stroke-linecap="round"/>` + beanieHat(true);
  } else {
    const strands = `<path d="M196 290 Q194 350 200 404 M236 300 Q236 356 238 410 M276 300 Q276 356 274 410 M316 290 Q318 350 312 404" fill="none" stroke="${K.hairHi}" stroke-width="3" stroke-linecap="round"/>`;
    head = skull + HAIR_BACK() + strands + capBack() + `<g transform="translate(-164 0)">${flowerClip()}</g>`;
  }
  return legs(o.legs, o.step) + bodyBack + arms + head;
}


// 原来的白团子小白，换成帽帽的眼睛、腮红和线条
function blobXiaobai(o) {
  const W0 = '#FFFDF8', WS = '#ECE4D4';
  const ball = (cx, cy, rx, ry, rot = 0) => `<g transform="rotate(${rot} ${cx} ${cy})"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${WS}" stroke="${L}" stroke-width="${SW}"/>` +
    `<ellipse cx="${cx - rx * 0.07}" cy="${cy - ry * 0.08}" rx="${rx * 0.9}" ry="${ry * 0.88}" fill="${W0}"/></g>`;
  const wave = o.armR?.hand === 'open';
  return ball(216, 484, 30, 17) + ball(296, 484, 30, 17) +
    ball(168, 400, 24, 38, 28) + (wave ? '' : ball(344, 400, 24, 38, -28)) +
    ball(256, 404, 92, 82) +
    `<ellipse cx="262" cy="336" rx="84" ry="22" fill="${WS}" opacity=".7"/>` +
    ball(256, 248, 114, 102) +
    `<ellipse cx="200" cy="196" rx="26" ry="16" fill="#fff" opacity=".9" transform="rotate(-25 200 196)"/>` +
    (wave ? ball(372, 318, 24, 40, -150) : '') + blush(o.blush) + eye(o.eyeL || o.eyes || 'open', 'L') + eye(o.eyeR || o.eyes || 'open', 'R') + brows(o.brows) + mouth(o.mouth) + (o.faceFx || '');
}

// 朵的小白花发卡（替换帽帽的银星发夹）
function flowerClip() {
  let petals = '';
  for (let i = 0; i < 6; i++) petals += `<ellipse cx="0" cy="-11" rx="7.5" ry="10.5" transform="rotate(${i * 60})" fill="${C.shirt}" stroke="${L}" stroke-width="3.2"/>`;
  return `<g transform="translate(338 236) rotate(14)">${petals}` +
    `<circle cx="0" cy="0" r="7" fill="#FFD54A" stroke="${L}" stroke-width="3"/>` +
    `<circle cx="-2" cy="-2" r="1.6" fill="#D98A1C"/><circle cx="2.5" cy="1" r="1.6" fill="#D98A1C"/><circle cx="-1" cy="2.8" r="1.4" fill="#D98A1C"/></g>`;
}

function headFront(o) {
  const face = `<ellipse cx="256" cy="250" rx="108" ry="93" fill="${C.skin}" stroke="${L}" stroke-width="${SW}"/>`;
  const sideHair = [
    `<path d="M158 200 C138 252 140 322 162 384 C172 392 186 390 192 380 C176 330 174 270 184 214 Z" fill="${K.hair}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`,
    `<path d="M354 200 C374 252 372 322 350 384 C340 392 326 390 320 380 C336 330 338 270 328 214 Z" fill="${K.hair}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>`,
    `<path d="M166 260 C164 300 168 336 178 364" fill="none" stroke="${K.hairHi}" stroke-width="3" stroke-linecap="round"/>`,
    `<path d="M346 260 C348 300 344 336 334 364" fill="none" stroke="${K.hairHi}" stroke-width="3" stroke-linecap="round"/>`,
  ].join('');
  // 空气刘海
  const bangs = `<path d="M156 196 C154 232 160 252 170 266 Q180 244 192 258 Q200 236 214 254 Q226 232 240 252 Q252 234 262 252 Q276 232 288 254 Q302 236 312 256 Q324 240 334 262 Q344 252 346 264 C356 248 360 228 356 196 Z" fill="${K.hair}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<path d="M214 214 Q212 232 206 246 M262 214 Q264 232 260 246 M306 214 Q310 232 312 248" fill="none" stroke="${K.hairHi}" stroke-width="3" stroke-linecap="round"/>`;
  // 米白报童帽
  const cap = `<g transform="rotate(-6 256 170)">` +
    `<ellipse cx="256" cy="152" rx="126" ry="62" fill="${C.cap}" stroke="${L}" stroke-width="${SW}"/>` +
    `<path d="M256 92 Q206 120 178 192 M256 92 Q256 140 256 204 M256 92 Q306 120 334 192" fill="none" stroke="${C.capSh}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path d="M162 124 Q178 104 208 96" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>` +
    `<path d="M138 180 Q256 208 374 180 L372 194 Q256 222 140 194 Z" fill="${C.capSh}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<path d="M172 198 Q256 224 340 198 Q330 224 256 230 Q182 224 172 198 Z" fill="${C.capDk}" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<circle cx="256" cy="91" r="8" fill="${C.cap}" stroke="${L}" stroke-width="4"/>` +
    `</g>`;
  // 银色星星发夹
  const starPts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 7.5 : 18;
    starPts.push(P(...pol(0, 0, r, -90 + i * 36)));
  }
  const star = `<g transform="translate(340 238) rotate(14)"><path d="M${starPts.join(' L')} Z" fill="${C.star}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>` +
    `<path d="M-3 -9 L-1 -2 L-8 -1" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></g>`;
  // look：-1～1 眼珠往左 / 右瞟（走路时看向走的方向）
  const lk = Math.max(-1, Math.min(1, o.look || 0));
  const eyes = eye(o.eyeL || o.eyes || 'open', 'L') + eye(o.eyeR || o.eyes || 'open', 'R');
  return [
    face,
    blush(o.blush),
    lk ? `<g transform="translate(${n(lk * 14)} 0)">${eyes}</g>` : eyes,
    brows(o.brows) + mouth(o.mouth),
    ...(K.who === 'xiaobai' ? [xbHairFront()] : [sideHair, bangs, cap, o.noStar ? '' : o.starClip ? star : flowerClip()]),
    o.faceFx || '',
  ].join('');
}

// ---------------------------------------------------------------- 角色总装
// o: { eyes, eyeL, eyeR, look, mouth, brows, blush, tilt, rock, legs, step, stride, belly, armL, armR, behind, front, faceFx, dy }
//   rock：上半身（头、身体、手）绕胯部左右摇的角度（度），腿不动——走路时纸片人那种一摇一摆
export function character(o = {}) {
  const who = o.who || 'duo';
  const style = o.xb || (who === 'xiaobai' ? 'beanie' : 'zigzag');
  K = { ...LOOKS[who], ...(who === 'xiaobai' ? XB_STYLES[style] || {} : {}), ...(o.hair ? HAIRS[o.hair] : {}), who, style };
  if (o.back) return `<g transform="translate(0 ${o.dy || 0})">${backView(o)}</g>`;
  if (who === 'xiaobai' && style === 'blob') return `<g transform="translate(0 ${o.dy || 0})">${blobXiaobai(o)}${o.front || ''}</g>`;
  const tilt = o.tilt || 0;
  const head = `rotate(${tilt} 256 330)`;
  const backArms = [o.armL?.back ? arm(o.armL, 'L') : '', o.armR?.back ? arm(o.armR, 'R') : ''].join('');
  const frontArms = [!o.armL?.back ? arm(o.armL, 'L') : '', !o.armR?.back ? arm(o.armR, 'R') : ''].join('');
  const rock = o.rock ? `<g transform="rotate(${n(o.rock)} 256 440)">` : '<g>';
  return `<g transform="translate(0 ${o.dy || 0})">` +
    (o.behind || '') +
    legs(o.legs, o.step, o.stride) +
    rock +
    `<g transform="${head}">${HAIR_BACK()}</g>` +
    backArms +
    body(o) +
    `<g transform="${head}">${headFront(o)}</g>` +
    frontArms +
    '</g>' +
    (o.front || '') +
    `</g>`;
}

// ---------------------------------------------------------------- 道具 / 特效
export function lollipop(hx, hy, tipX, tipY, s = 1.25) {
  return seg(hx, hy, tipX, tipY, 7 + 6, L) + seg(hx, hy, tipX, tipY, 7, '#fff') + heart(tipX, tipY, s * 1.6, C.red, 0);
}
export function envelope(x, y, s = 1, rot = 0, open = false) {
  const w = 46 * s, h = 62 * s;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${rot})">` +
    `<rect x="${n(-w / 2)}" y="${n(-h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(6 * s)}" fill="${C.red}" stroke="${L}" stroke-width="${Math.max(3, 3.5 * s)}"/>` +
    (open
      ? `<path d="M${n(-w / 2)} ${n(-h / 2 + 2)} L0 ${n(-h / 2 - 22 * s)} L${n(w / 2)} ${n(-h / 2 + 2)} Z" fill="${C.redSh}" stroke="${L}" stroke-width="${Math.max(3, 3.5 * s)}" stroke-linejoin="round"/>`
      : `<path d="M${n(-w / 2)} ${n(-h / 2 + 14 * s)} Q0 ${n(-h / 2 + 32 * s)} ${n(w / 2)} ${n(-h / 2 + 14 * s)}" fill="none" stroke="${C.redSh}" stroke-width="${n(3 * s)}"/>` +
        `<circle cx="0" cy="${n(-h / 2 + 30 * s)}" r="${n(8 * s)}" fill="${C.gold}" stroke="${L}" stroke-width="${n(2.5 * s)}"/>`) +
    `</g>`;
}
export function coin(x, y, r = 14) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.gold}" stroke="${L}" stroke-width="3"/>` +
    `<rect x="${n(x - r * .28)}" y="${n(y - r * .28)}" width="${n(r * .56)}" height="${n(r * .56)}" fill="${C.goldSh}" stroke="${L}" stroke-width="2"/>`;
}
export function ingot(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">` +
    `<ellipse cx="0" cy="-14" rx="24" ry="20" fill="${C.gold}" stroke="${L}" stroke-width="4"/>` +
    `<path d="M-46 -6 Q-50 -22 -34 -20 L34 -20 Q50 -22 46 -6 Q34 26 0 26 Q-34 26 -46 -6 Z" fill="${C.gold}" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="M-34 -10 Q0 4 34 -10" fill="none" stroke="${C.goldSh}" stroke-width="3.5"/>` +
    `<path d="M-26 6 Q-14 16 0 17" fill="none" stroke="${C.goldHi}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M-12 -24 Q-6 -30 2 -30" fill="none" stroke="${C.goldHi}" stroke-width="5" stroke-linecap="round"/>` +
    `</g>`;
}
export function firework(x, y, r, colors = [C.gold, C.pink, '#FF5A4F']) {
  let s = '';
  const N = 14;
  for (let i = 0; i < N; i++) {
    const a = i * 360 / N;
    const col = colors[i % colors.length];
    const [x1, y1] = pol(x, y, r * .35, a), [x2, y2] = pol(x, y, r * .85, a), [x3, y3] = pol(x, y, r, a);
    s += seg(x1, y1, x2, y2, Math.max(3, r * .07), col) + `<circle cx="${n(x3)}" cy="${n(y3)}" r="${n(Math.max(2.5, r * .06))}" fill="${col}"/>`;
  }
  return s + `<circle cx="${x}" cy="${y}" r="${n(r * .12)}" fill="${C.goldHi}"/>`;
}
export function drop(x, y, s = 1, color = C.tear) {
  return `<path d="M${x} ${n(y - 16 * s)} Q${n(x + 11 * s)} ${n(y)} ${x} ${n(y + 7 * s)} Q${n(x - 11 * s)} ${n(y)} ${x} ${n(y - 16 * s)} Z" fill="${color}" stroke="${L}" stroke-width="3"/>`;
}
export function tears() {
  const t = x => `<path d="M${x - 5} 300 Q${x - 9} 326 ${x - 4} 346 Q${x} 354 ${x + 4} 346 Q${x + 9} 326 ${x + 5} 300 Z" fill="${C.tear}" stroke="${L}" stroke-width="2.5" opacity=".8"/>` + drop(x + (x < 256 ? -16 : 16), 362, .6);
  return t(212) + t(300);
}
export function lantern(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">` +
    seg(0, -60, 0, -38, 3, L) +
    `<rect x="-14" y="-42" width="28" height="10" rx="3" fill="${C.gold}" stroke="${L}" stroke-width="3"/>` +
    `<ellipse cx="0" cy="0" rx="40" ry="34" fill="${C.red}" stroke="${L}" stroke-width="4"/>` +
    `<path d="M0 -34 Q-24 0 0 34 M0 -34 Q24 0 0 34" fill="none" stroke="${C.redSh}" stroke-width="3"/>` +
    `<rect x="-14" y="32" width="28" height="10" rx="3" fill="${C.gold}" stroke="${L}" stroke-width="3"/>` +
    `<path d="M-6 42 L-8 66 M0 42 L0 70 M6 42 L8 66" stroke="${C.gold}" stroke-width="4" stroke-linecap="round"/>` +
    `<ellipse cx="-16" cy="-12" rx="7" ry="11" fill="#fff" opacity=".35"/>` +
    `</g>`;
}
export function zzz(x, y) {
  const z = (zx, zy, s) => `<path d="M${zx} ${zy} l${s} 0 l${-s} ${s} l${s} 0" fill="none" stroke="#7C8BD6" stroke-width="${n(s / 5 + 2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return z(x, y, 18) + z(x + 26, y - 30, 24) + z(x + 58, y - 70, 30);
}
export function motionLines(lines) {
  return lines.map(([x1, y1, x2, y2]) => seg(x1, y1, x2, y2, 5, L)).join('');
}
export function steam(x, y) {
  const w = dx => `<path d="M${x + dx} ${y} q-10 -14 0 -28 q10 -14 0 -28" fill="none" stroke="#C9C1C1" stroke-width="5" stroke-linecap="round"/>`;
  return w(-22) + w(0) + w(22);
}
export function bowl(x, y) {
  const dumpling = (dx, dy, rot) => `<g transform="translate(${x + dx} ${y + dy}) rotate(${rot})"><path d="M-20 6 Q-22 -16 0 -18 Q22 -16 20 6 Q0 12 -20 6 Z" fill="#FFF8EC" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>` +
    `<path d="M-12 -8 q4 -5 8 0 q4 -5 8 0" fill="none" stroke="${C.capDk}" stroke-width="2.5"/></g>`;
  return dumpling(-22, -6, -10) + dumpling(20, -6, 12) + dumpling(0, -16, 0) +
    `<path d="M${x - 52} ${y} L${x + 52} ${y} Q${x + 48} ${y + 46} ${x} ${y + 48} Q${x - 48} ${y + 46} ${x - 52} ${y} Z" fill="#fff" stroke="${L}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<path d="M${x - 46} ${y + 14} Q${x} ${y + 22} ${x + 46} ${y + 14}" fill="none" stroke="#3C7BD6" stroke-width="4"/>` +
    `<path d="M${x - 30} ${y + 30} q6 -6 12 0 q6 -6 12 0 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#3C7BD6" stroke-width="3"/>`;
}
export function sparklerStick(hx, hy, tx, ty) {
  let s = seg(hx, hy, tx, ty, 6 + 6, L) + seg(hx, hy, tx, ty, 6, '#8A8F99');
  for (let i = 0; i < 16; i++) {
    const a = i * 22.5 + 7;
    const r1 = 10, r2 = i % 2 ? 34 : 46;
    const [x1, y1] = pol(tx, ty, r1, a), [x2, y2] = pol(tx, ty, r2, a);
    s += seg(x1, y1, x2, y2, 3.5, i % 3 ? C.gold : '#FF7A4F');
  }
  return s + `<circle cx="${tx}" cy="${ty}" r="11" fill="#FFF3B0"/>` + sparkle(tx - 40, ty - 30, 7, C.goldHi, false) + sparkle(tx + 38, ty + 26, 6, C.goldHi, false);
}

// ---------------------------------------------------------------- 字
// 华文琥珀，白色外圈 + 彩色字身
export function label(text, x, y, size = 64, color = C.red, rot = 0) {
  const common = `x="${x}" y="${y}" font-family="STHupo" font-size="${size}" text-anchor="middle" transform="rotate(${rot} ${x} ${y})"`;
  return `<text ${common} fill="#fff" stroke="#fff" stroke-width="${n(size * .26)}" stroke-linejoin="round">${text}</text>` +
    `<text ${common} fill="${color}" stroke="${L}" stroke-width="${n(size * .045)}" stroke-linejoin="round">${text}</text>`;
}

export const svg = (inner, w = 512, h = 512) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
