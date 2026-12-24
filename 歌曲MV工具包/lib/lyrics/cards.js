// 歌词字卡：纸片字卡（逐字弹出、竖排吊牌、飞走 / 吹走）、毛笔大字、发光字、手写字
import { PAL } from '../core/common.js';
import { rgba, mix, rng, clamp, lerp, backOut, easeOut, withAlpha } from '../core/util.js';

export const SONG = 'SimSun, "Songti SC", STSong, serif';
export const KAI = 'KaiTi, STKaiti, "Kaiti SC", serif';
export const CARD = { cream: '#f6efe0', pink: '#f2a391', yellow: '#f6d98a' };
export const charT = (ln, j) => { if (ln.ts) return ln.ts[Math.min(j, ln.ts.length - 1)]; const n = [...ln.text].length; return ln.t0 + (n > 1 ? j * (ln.t1 - ln.t0) / (n - 1) : 0); };
export let LYR_ON = true;
// 歌词开关：做封面、拍立得截图这类“不要字”的画面时先关掉，画完再打开
export function setLyricsOn(on) { LYR_ON = on; }
export function lyricsOn() { return LYR_ON; }
// 字卡：米白厚纸片（底下一层深一点的纸边 = 厚度），字号放大到 84px
//   fg 字的颜色（默认深棕；红纸片用米白）
export function paperCard(ctx, cx, cy, s, ch, bg, rot, sc, seed, fg = '#2b2420') {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc);
  const r = rng(seed), h = s / 2, p = new Path2D();
  const jit = () => (r() - 0.5) * Math.max(1.5, s * 0.03);
  const pts = [];
  for (let i = 0; i < 4; i++) pts.push([-h + (i / 4) * s, -h + jit()]);
  for (let i = 0; i < 4; i++) pts.push([h + jit(), -h + (i / 4) * s]);
  for (let i = 0; i < 4; i++) pts.push([h - (i / 4) * s, h + jit()]);
  for (let i = 0; i < 4; i++) pts.push([-h + jit(), h - (i / 4) * s]);
  pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath();
  ctx.save(); ctx.translate(s * 0.07, s * 0.1); ctx.fillStyle = 'rgba(40,25,15,0.3)'; ctx.fill(p); ctx.restore();
  ctx.save(); ctx.translate(s * 0.025, s * 0.045); ctx.fillStyle = mix(bg, '#8a7258', 0.35); ctx.fill(p); ctx.restore();
  ctx.fillStyle = bg; ctx.fill(p); ctx.lineWidth = Math.max(1.2, s * 0.02); ctx.strokeStyle = rgba(PAL.ink, 0.4); ctx.stroke(p);
  ctx.font = `bold ${Math.round(s * 0.62)}px ${SONG}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = fg; ctx.fillText(ch, 0, s * 0.04);
  ctx.restore();
}
// o: x,y 第一行顶部中心；size；rows 每行字数；sizes {序号: 倍数}；hi 黄底序号；drop 砸入序号；cols 竖排 [[x, y顶, 字数]]；
//    place(j) 单独指定位置；exit(j, t, [x,y]) 离场；bob 漂浮；thread 吊线顶部 y；alpha
export function lyricCards(ctx, t, ln, o = {}) {
  if (!LYR_ON) return;
  const chars = [...ln.text], n = chars.length;
  const size = o.size ?? 84, gap = o.gap ?? 8;
  const sz = (j) => size * (o.sizes?.[j] ?? 1);
  const pos = [];
  if (o.cols) {
    let j = 0;
    for (const [cx, y0, cnt] of o.cols) { let y = y0; for (let q = 0; q < cnt; q++, j++) { const s = sz(j); pos.push([cx, y + s / 2]); y += s + gap; } }
  } else {
    let j = 0, y = o.y ?? 300;
    for (const cnt of o.rows ?? [n]) {
      const ws = []; for (let q = 0; q < cnt; q++) ws.push(sz(j + q));
      const tot = ws.reduce((a, b) => a + b, 0) + gap * (cnt - 1), rowH = Math.max(...ws);
      let x = (o.x ?? 540) - tot / 2;
      for (let q = 0; q < cnt; q++, j++) { pos.push([x + ws[q] / 2, y + rowH - ws[q] / 2]); x += ws[q] + gap; }
      y += rowH + (o.rowGap ?? 18);
    }
  }
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 1;
  chars.forEach((ch, j) => {
    const tj = charT(ln, j), k = (t - tj) / 0.22;
    if (k <= 0) return;
    const r = rng((o.seed ?? 1) * 97 + j * 13 + 5);
    let [cx, cy] = o.place?.(j) ?? pos[j];
    let rot = (r() - 0.5) * 0.12, sc = k < 1 ? backOut(k, 1.9) : 1, a = Math.min(1, k * 3);
    if (o.drop?.includes(j)) { sc = lerp(2.3, 1, easeOut(Math.min(1, k))); a = Math.min(1, k * 2.5); }
    if (o.bob) { cy += Math.sin(t * 2.1 + j * 0.9) * o.bob; rot += Math.sin(t * 1.4 + j) * 0.035; }
    if (o.thread != null) {
      rot = Math.sin(t * 1.6 + j * 0.7) * 0.05;
      withAlpha(ctx, a, () => { ctx.strokeStyle = rgba(PAL.ink, 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy - sz(j) / 2); ctx.lineTo(cx, j === 0 || (o.cols && pos[j - 1][0] !== cx) ? o.thread : pos[j - 1][1] + sz(j - 1) / 2); ctx.stroke(); });
    }
    if (o.exit) { const e = o.exit(j, t, [cx, cy]); if (e) { cx += e.dx ?? 0; cy += e.dy ?? 0; rot += e.rot ?? 0; sc *= e.sc ?? 1; a *= e.a ?? 1; } }
    if (a <= 0.01 || sc <= 0.01) return;
    const bg = ch === '你' ? CARD.pink : o.hi?.includes(j) ? CARD.yellow : o.grey?.includes(j) ? '#cfcac2' : CARD.cream;
    withAlpha(ctx, a, () => paperCard(ctx, cx, cy, sz(j), ch, bg, rot, sc, j * 7 + (o.seed ?? 1) * 31));
  });
  ctx.restore();
  return pos;
}
export function brushText(ctx, t, ln, { x = 540, y = 430, size = 120, col = '#3d6f9c', halo = '#fffaf0', gap = 2, a = 1 } = {}) {
  if (!LYR_ON || a <= 0) return;
  const chars = [...ln.text], n = chars.length;
  let cx = x - (n * size + (n - 1) * gap) / 2 + size / 2;
  ctx.save(); ctx.font = `bold ${size}px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  chars.forEach((ch, j) => {
    const k = clamp((t - charT(ln, j)) / 0.35);
    if (k > 0) {
      ctx.save(); ctx.globalAlpha *= k * a; ctx.translate(cx, y + (1 - easeOut(k)) * 16); const s = lerp(1.25, 1, easeOut(k)); ctx.scale(s, s);
      ctx.fillStyle = 'rgba(40,30,30,0.25)'; ctx.fillText(ch, 5, 7);
      ctx.lineWidth = size * 0.12; ctx.strokeStyle = halo; ctx.strokeText(ch, 0, 0);
      ctx.fillStyle = col; ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
    cx += size + gap;
  });
  ctx.restore();
}
export function glowText(ctx, t, ln, { x = 540, y = 1250, size = 84, gap = 6, a = 1 } = {}) {
  if (!LYR_ON || a <= 0) return;
  const chars = [...ln.text], n = chars.length;
  let cx = x - (n * size + (n - 1) * gap) / 2 + size / 2;
  ctx.save(); ctx.font = `bold ${size}px ${SONG}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  chars.forEach((ch, j) => {
    const k = clamp((t - charT(ln, j)) / 0.3);
    if (k > 0) {
      ctx.save(); ctx.globalAlpha *= k * a; ctx.translate(cx, y + (1 - easeOut(k)) * 10);
      ctx.shadowColor = 'rgba(255,225,170,0.95)'; ctx.shadowBlur = 24; ctx.fillStyle = '#fffaf0'; ctx.fillText(ch, 0, 0);
      ctx.shadowBlur = 6; ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
    cx += size + gap;
  });
  ctx.restore();
}
export function handText(ctx, s, x, y, size, k, col = PAL.ink, rot = 0, bold = false) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${bold ? 'bold ' : ''}${size}px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(s).width;
  ctx.beginPath(); ctx.rect(-w / 2 - 10, -size, (w + 20) * clamp(k), size * 2); ctx.clip();
  ctx.fillStyle = col; ctx.fillText(s, 0, 0);
  ctx.restore();
  return w;
}
// 印章：方形红印，盖下去时带一点回弹。k 是盖章进度 0～1（比如 clamp((t - 55.08) / 0.2)）
//   chars 印文（1～2 个字竖排；1 个字居中）；size 边长；alpha 印泥浓度；rot 微微歪一点更像手盖的
export function seal(ctx, x, y, k, { chars = ['白', '朵'], size = 68, color = '#c8343c', paper = '#fbf3e6', alpha = 0.55, rot = -0.06 } = {}) {
  if (k <= 0) return;
  const h = size / 2, fs = Math.round(size * 29 / 68);
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(rot); const sc = backOut(k, 2); ctx.scale(sc, sc);
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-h, -h, size, size, size * 7 / 68); ctx.fill();
  ctx.font = `bold ${fs}px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = paper;
  if (chars.length === 1) ctx.fillText(chars[0], -1, 1);
  else { ctx.fillText(chars[0], -1, -size * 14 / 68); ctx.fillText(chars[1], -1, size * 16 / 68); }
  ctx.restore();
}
