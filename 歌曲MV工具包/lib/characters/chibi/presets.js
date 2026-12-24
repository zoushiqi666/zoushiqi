// 新画风的表情和姿势预设：素材包按它出图，动画里也直接用
//   xiaobai(ctx, x, gy, S, EXPR['害羞'])；duo(ctx, x, gy, S, chibiMix(POSES['挥手打招呼'].o, chibiIdle(t)))
// 情绪小符号 FX.xxx 是 512 坐标的 SVG（头的中心约在 256,250），放进参数 faceFx，会跟着歪头一起转
import { C, sparkle, heart, drop, tears, zzz, seg } from './draw.js';

const L = C.line;
export const FX = {
  dots: [370, 392, 414].map((x, i) => `<circle cx="${x}" cy="${178 - i * 10}" r="6" fill="${L}"/>`).join(''),
  question: `<path d="M386 160 Q386 132 410 132 Q434 132 434 154 Q434 170 414 178 L414 192" fill="none" stroke="${L}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="414" cy="212" r="6" fill="${L}"/>`,
  exclaim: [[136, 200, 108, 186], [134, 236, 104, 236], [376, 200, 404, 186], [378, 236, 408, 236]].map(([a, b, c, d]) => seg(a, b, c, d, 6, L)).join(''),
  sweat: drop(382, 232, 1.15),
  hearts: heart(398, 176, 0.85, C.pink, 12) + heart(424, 132, 0.55, C.pink, -10),
  sparkles: sparkle(112, 206, 14) + sparkle(404, 176, 12) + sparkle(424, 250, 8),
  anger: `<path d="M378 214 Q392 228 378 242 M410 214 Q396 228 410 242" fill="none" stroke="#E0453A" stroke-width="7" stroke-linecap="round"/>`,
  zzz: zzz(372, 168),
  tears: tears(),
  tearDrop: drop(318, 322, 0.75, C.tear),
};

// 16 个表情（名字和旧素材包一一对应）
export const EXPR = {
  '平静': { eyes: 'open', mouth: 'flat' },
  '微笑': { eyes: 'open', mouth: 'smile' },
  '发呆': { eyes: 'dot', mouth: 'flat', tilt: 6, faceFx: FX.dots },
  '困倦': { eyes: 'closed', mouth: 'o', brows: 'sad', tilt: 9 },
  '开心': { eyes: 'happy', mouth: 'open', arms: 'cheer', legs: 'jump', hop: 10 },
  '害羞': { eyes: 'closed', mouth: 'cat', blush: 'hot', arms: 'shy', tilt: -8 },
  '安心': { eyes: 'closed', mouth: 'smile', tilt: 6 },
  '心动': { eyes: 'heart', mouth: 'grin', blush: 'hot', arms: 'heart', faceFx: FX.hearts },
  '好奇': { eyes: 'side', mouth: 'o', tilt: 10, faceFx: FX.question },
  '惊讶': { eyes: 'open', mouth: 'o', brows: 'up', faceFx: FX.exclaim },
  '担心': { eyes: 'open', mouth: 'wobble', brows: 'sad', arms: 'shy', faceFx: FX.sweat },
  '委屈': { eyes: 'teary', mouth: 'wobble', brows: 'sad', faceFx: FX.tearDrop },
  '难过': { eyes: 'closed', mouth: 'frown', brows: 'sad', faceFx: FX.tears },
  '感动': { eyes: 'teary', mouth: 'smile', arms: 'heart', faceFx: FX.sparkles },
  '小生气': { eyes: 'open', mouth: 'frown', brows: 'firm', blush: 'hot', arms: 'hips', faceFx: FX.anger },
  '睡着': { eyes: 'closed', mouth: 'o', legs: 'sit', tilt: 12, faceFx: FX.zzz },
};

// 12 个姿势。lie = 躺下（整个人往左转 90 度、贴地，用 lieSVG 包一层）；fx = 不跟着身体转的符号
export const lieSVG = (inner) => `<g transform="translate(0 95) rotate(-90 256 275)">${inner}</g>`;
export const POSES = {
  '站立': { o: { eyes: 'open', mouth: 'smile' } },
  '坐着': { o: { eyes: 'open', mouth: 'smile', legs: 'sit', arms: 'hold' } },
  '挥手打招呼': { o: { eyes: 'happy', mouth: 'open', arms: 'wave' } },
  '走路': { o: { eyes: 'open', mouth: 'smile', step: 1, armL: { to: [186, 410], ctrl: [194, 386] }, armR: { to: [308, 418], ctrl: [322, 390] }, lean: 0.03 } },
  '小跑': { o: { eyes: 'happy', mouth: 'open', step: -1, hop: 14, armL: { to: [176, 384], ctrl: [184, 380] }, armR: { to: [336, 384], ctrl: [328, 380] }, lean: -0.06 } },
  '双手举高': { o: { eyes: 'happy', mouth: 'big', arms: 'cheer', legs: 'jump', hop: 14 } },
  '双手捧着': { o: { eyes: 'open', mouth: 'smile', arms: 'hold' } },
  '躺着睡觉': { o: { eyes: 'closed', mouth: 'o' }, lie: true, fx: zzz(250, 160) }, // fx 不跟着身体转
  '伸手接东西': { o: { eyes: 'open', mouth: 'o', arms: 'reach' } },
  '比耶': { o: { eyes: 'happy', mouth: 'cat', arms: 'v', tilt: 6 } },
  '敬礼': { o: { eyes: 'open', mouth: 'smile', arms: 'salute', brows: 'firm' } },
  '抱抱': { o: { eyes: 'happy', mouth: 'open', arms: 'hug', blush: 'hot' } },
};
