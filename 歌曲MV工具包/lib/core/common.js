// 小白与朵：公共配色和小工具（设定图、素材包、动画共用）

// 配色（改这里会同步到所有素材）
export const PAL = {
  ink: '#3a2a22',        // 描边：暖深棕
  body: '#fbf8f1',       // 小白身体：暖白
  bodyShade: '#e6ddcd',  // 小白暗面
  bodyDeep: '#d8ccb8',   // 小白最暗处（头下方的投影）
  blush: '#f4a49c',      // 腮红
  eye: '#2c1f19',        // 眼睛
  petal: '#fffdf6',      // 朵的花瓣
  petalShade: '#efe6d2', // 花瓣根部的暗色
  core: '#ffd54a',       // 花心
  coreDot: '#d98a1c',    // 花心颗粒
  stem: '#2f6b3a',       // 花茎
  leafA: '#3f8a45',      // 叶子深
  leafB: '#5fa84d',      // 叶子浅
  leafVein: '#24502c',   // 叶脉
  wiltPetal: '#e6d9bb',  // 枯萎的花瓣
  wiltStem: '#7c7a3e',   // 枯萎的茎叶
  wiltCore: '#c9973a',   // 枯萎的花心
};

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (e0, e1, x) => { const k = clamp((x - e0) / (e1 - e0)); return k * k * (3 - 2 * k); };
function hex(c) { c = c.replace('#', ''); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)); }
export function rgba(c, a) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }
export function mix(a, b, k) { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], clamp(k))).toString(16).padStart(2, '0')).join(''); }

// 固定随机数（画面只能由参数决定）
export function rng(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
