// 两级字卡（照参考片《红色高跟鞋》）：
//   小字：一字一块白色撕边小纸片，跟着唱一个一个蹦出来，从左往右排，放不下换行；收掉时歪着缩小、掉下去
//   关键词大字：立体厚字，紧跟在小字后面；默认“巨大半透明字从镜头前缩回来落位”，颜色、进场、特效跟词义走（见 wordfx.js 的 16 种）
//   关键词全自动：opts.kw 里这一句写了就用它（或句子对象上的 kw）；没写就查 FX_WORDS 词典；词典也没有就挑唱得最长的那个字（plain）
//
// 用法（mv.js 的字卡层，画完镜头之后调用）：
//   kineticLyrics(ctx, t, LINES, { mu, wind, lead: 0.3, style: (i, ln) => ({ x: 70, y: 300 }) })
// LINES 来自 make-lyrics 生成的 lyrics.js：{ text, ts: 每个字的人声时刻, breaks }（这个文件重新对齐会覆盖，关键词别写在里面）
// 做片的 AI 按歌词本意直接在 mv.js 的字卡选项里写 kw（不用问用户，用户定的）：
//   kw: { 3: [{ word: '香水味', fx: 'ribbonSweep', sweep: 18.5, from: [x, y] }], 5: [] }
//     键是句子序号；word 关键词（或 at 起始字序号 + len 字数）；fx 特效名；sweep 带转场特效盖满画面的时刻（默认这一句收掉的时刻）；
//     from 飘带从哪里飘出（比如角色手腕）；face / side 换颜色；[] = 这一句不要关键词（全是小纸片）
//
// style(i, ln) 每句可以返回：{ x, y 第一行左上角（默认 70, 300）, maxW 一行最宽（默认到右边留 150 给抖音按钮）, align 'left'（默认）| 'center',
//                             size 小字纸片边长（默认 60）, big 关键词字号（默认 150）, skip: true 不画 }
//   每个镜头可以把字放到画面空的地方（用户定的：字卡位置每个镜头自己定，默认上方左对齐）
// opts: { lead 提前量（0.3）, hold 最后一个字后停多久（1.4）, ends: { 句序号: 收掉的时刻 }, mu 音乐地图, wind 风场,
//         snap: { lines: [句子序号…], hits: 鼓点时刻表, within: 0.3 } 听不清的句子让每个字落在最近的鼓点上（用户定的）,
//         kw 见上, auto: false 关掉自动挑关键词, dict 自定义词典 }
import { W } from '../core/stage.js';
import { rng, clamp, lerp, easeOut, easeIn, backOut } from '../core/util.js';
import { lyricsOn, paperCard, handText, seal } from './cards.js';
import { WORD_FX, FX_WORDS, autoKeywords, blockText, drawSweep, BIG_FONT } from './wordfx.js';

export { WORD_FX, FX_WORDS, blockText };
export const FONTS = {
  hand: '"FZShuTi", "STXingkai", KaiTi, serif',
  kai: 'KaiTi, STKaiti, "Kaiti SC", serif',
  round: '"STHupo", "YouYuan", "Microsoft YaHei", sans-serif',
  song: 'SimSun, "Songti SC", serif',
  big: BIG_FONT,
};
export const LYRIC_COLORS = { ink: '#3B2A2A', cream: '#FFF8EC', warm: '#F2C14E', red: '#E0553F', blue: '#5B8FD1', pink: '#F08CA0' };
const TILE = '#FBF8F2';

// 把 kw 统一成 { at, len, fx, … }
function keywordsOf(ln, chars, ts, o, i) {
  const kw = o.kw?.[i] ?? ln.kw;
  if (Array.isArray(kw)) {
    const str = chars.join('');
    return kw.map((k) => {
      if (k.word) { const p = str.indexOf(k.word); if (p < 0) return null; return { ...k, at: [...str.slice(0, p)].length, len: [...k.word].length }; }
      return { len: 1, ...k };
    }).filter(Boolean);
  }
  return o.auto === false ? [] : autoKeywords(chars.join(''), ts, o.dict || FX_WORDS);
}

export function kineticLyrics(ctx, t, lines, o = {}) {
  if (!lyricsOn()) return;
  const { lead = 0.3, hold = 1.4, ends = {}, mu = null, wind = null, snap = null } = o;
  const sweeps = [];
  lines.forEach((ln, i) => {
    const chars = [...ln.text.replace(/\s/g, '')], n = chars.length;
    if (!n) return;
    const st = (o.style ? o.style(i, ln) : null) || {};
    if (st.skip) return;
    let ts = ln.ts || chars.map((_, j) => (ln.t0 ?? 0) + j * 0.3);
    if (snap && snap.lines.includes(i)) ts = ts.map((x) => { let best = x, bd = snap.within ?? 0.3; for (const h of snap.hits) { const d = Math.abs(h - x); if (d < bd) { bd = d; best = h; } } return best; });
    const show = ts.map((x) => x - lead);
    const endT = ends[i] ?? Math.min((lines[i + 1]?.ts?.[0] ?? Infinity) - lead - 0.12, ts[n - 1] + hold);
    const kws = keywordsOf(ln, chars, ts, o, i);
    for (const k of kws) { const fx = WORD_FX[k.fx] || WORD_FX.plain; if (fx.sweep) sweeps.push({ at: k.sweep ?? endT, object: fx.sweep, dir: k.dir ?? 1 }); }
    if (t < show[0] - 0.05 || t > endT + 1.0) return;

    // ---- 排版：小字纸片和关键词组按顺序排成行，放不下换行（关键词不拆开）
    const size = st.size ?? 60, big = st.big ?? 150, gap = size * 0.12;
    const x0 = st.x ?? 70, y0 = st.y ?? 300, maxW = st.maxW ?? (W - x0 - 150);
    const groupAt = new Map(kws.map((k) => [k.at, k]));
    ctx.save(); ctx.font = `bold ${big}px ${BIG_FONT}`;
    const tokens = [];
    for (let j = 0; j < n;) {
      const k = groupAt.get(j);
      if (k) { const cw = chars.slice(j, j + k.len).map((c) => ctx.measureText(c).width * 1.02 + big * 0.06); tokens.push({ big: true, j0: j, j1: j + k.len, k, cw, w: cw.reduce((a, b) => a + b, 0) + big * 0.12, h: big * 1.15 }); j += k.len; }
      else { tokens.push({ big: false, j0: j, j1: j + 1, w: size + gap, h: size }); j++; }
    }
    ctx.restore();
    const rows = [[]]; let rw = 0;
    for (const tk of tokens) { if (rw + tk.w > maxW && rows[rows.length - 1].length) { rows.push([]); rw = 0; } rows[rows.length - 1].push(tk); rw += tk.w; }
    const pos = new Array(n); const groups = [];
    let y = y0;
    for (const row of rows) {
      const rh = Math.max(...row.map((tk) => tk.h)), tot = row.reduce((a, tk) => a + tk.w, 0);
      let x = st.align === 'center' ? (W - tot) / 2 : x0;
      const cy = y + rh / 2;
      for (const tk of row) {
        if (tk.big) {
          let cx = x + big * 0.06; const g = { k: tk.k, js: [] };
          tk.cw.forEach((w, q) => { pos[tk.j0 + q] = { x: cx + w / 2, y: cy, big: true, g }; g.js.push(tk.j0 + q); cx += w; });
          g.x = x + tk.w / 2; g.y = cy; g.w = tk.w; g.h = big; groups.push(g);
        } else pos[tk.j0] = { x: x + size / 2, y: cy, big: false };
        x += tk.w;
      }
      y += rh + size * 0.25;
    }

    // ---- 小字纸片
    for (let j = 0; j < n; j++) {
      const p = pos[j]; if (p.big) continue;
      const age = t - show[j]; if (age < 0) continue;
      const R = rng(i * 131 + j * 17 + 7);
      const k = clamp(age / 0.2, 0, 1);
      let sc = backOut(k, 1.8), a = Math.min(1, k * 3), dy = -(1 - easeOut(k)) * size * 0.4, rot = (R() - 0.5) * 0.12;
      const ue = clamp((t - endT - j * 0.03) / 0.45, 0, 1);
      if (ue >= 1) continue;
      if (ue > 0) { rot += ue * 0.6 * (j % 2 ? 1 : -1); dy += ue * ue * size * 2.2; sc *= 1 - 0.4 * ue; a *= 1 - ue; }
      ctx.save(); ctx.globalAlpha *= a;
      paperCard(ctx, p.x, p.y + dy, size, chars[j], TILE, rot, sc, i * 31 + j * 7, '#2b2420');
      ctx.restore();
    }

    // ---- 关键词大字 + 词义特效
    for (const g of groups) {
      const fx = WORD_FX[g.k.fx] || WORD_FX.plain;
      const t0 = show[g.js[0]], out = clamp((t - endT) / 0.45, 0, 1);
      if (t < t0) continue;
      const I = { t, t0, age: t - t0, end: endT, out, x: g.x, y: g.y, w: g.w, h: g.h, size: big, mu, wind, seed: i * 53 + g.js[0], from: g.k.from,
        chars: g.js.map((j) => ({ x: pos[j].x, y: pos[j].y, ch: chars[j], t0: show[j] })) };
      const col = { face: g.k.face ?? fx.face, side: g.k.side ?? fx.side, edge: g.k.edge ?? fx.edge };
      if (fx.screen) fx.screen(ctx, I);
      if (fx.back) fx.back(ctx, I);
      g.js.forEach((j, q) => {
        const age = t - show[j]; if (age < 0) return;
        let { x, y } = pos[j], sc = 1, rot = 0, a = 1;
        const u = clamp(age / (fx.enter === 'stamp' ? 0.16 : 0.32), 0, 1);
        let ghost = 0;
        if (fx.enter === 'stamp') { sc = lerp(1.9, 1, easeIn(u)); a = clamp(u * 4, 0, 1); rot = (1 - u) * -0.2; }
        else if (fx.enter === 'blown') { x -= (1 - easeOut(u)) * big * 2.2; rot = (1 - easeOut(u)) * -0.35; a = clamp(u * 2.5, 0, 1); }
        else if (fx.enter === 'drop') { y -= (1 - backOut(u, 1.6)) * big * 1.2; a = clamp(u * 3, 0, 1); }
        else { ghost = 1 - u; sc = lerp(3.2, 1, easeOut(u)); a = clamp(u * 1.6 - 0.25, 0, 1); }
        const d = fx.char ? fx.char(q, I) : null;
        if (d) { x += d.dx ?? 0; y += d.dy ?? 0; rot += d.rot ?? 0; sc *= d.sc ?? 1; }
        // 离场：缩小、往上飘一点、淡出
        if (out > 0) { sc *= 1 - 0.3 * easeIn(out); y -= out * big * 0.3; a *= 1 - out; }
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
        if (ghost > 0.02) { // 大虚影：灰白色半透明，还没缩回来
          ctx.save(); ctx.globalAlpha *= ghost * 0.45; ctx.font = `bold ${big}px ${BIG_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#E9E4EE'; ctx.fillText(chars[j], 0, 0); ctx.restore();
        }
        if (a > 0.01) { if (fx.drawChar) { ctx.globalAlpha *= a; fx.drawChar(ctx, chars[j], 0, 0, big, I); } else blockText(ctx, chars[j], 0, 0, big, { ...col, alpha: a }); }
        ctx.restore();
      });
      if (fx.front) fx.front(ctx, I);
    }
  });
  // 带转场的扫屏最后画，盖在所有东西上面
  for (const s of sweeps) drawSweep(ctx, t, s.at, s.object, { dir: s.dir });
}

// 画一个“贴纸字”：奶油色厚描边 + 深色细描边 + 填色（封面账号名这类小字用）
export function stickerChar(ctx, ch, x, y, size, { font = FONTS.hand, color = LYRIC_COLORS.cream, ink = LYRIC_COLORS.ink, edge = LYRIC_COLORS.cream, alpha = 1, outline = true } = {}) {
  const fs = font === FONTS.hand ? size * 1.28 : size;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.font = `${Math.round(fs)}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  if (outline) { ctx.lineWidth = size * 0.2; ctx.strokeStyle = edge; ctx.strokeText(ch, x, y); ctx.lineWidth = size * 0.065; ctx.strokeStyle = ink; ctx.strokeText(ch, x, y); }
  ctx.fillStyle = color; ctx.fillText(ch, x, y);
  ctx.restore();
}

// 片名（默认，用户 2026-12 定的）：旧版那种粗楷体，从左往右“写”出来，写完右边盖一个红色“白朵”小印章
//   titleSeal(ctx, t, '鼓楼', { x, y, size, at 开始写的时刻, dur 写多久, sealAt 盖章时刻（默认写完 0.15 秒后）, color, seal: { chars, size, alpha } })
//   封面这类静态画面：t 传一个很大的数（比如 99）就是写完、盖好章的样子
export function titleSeal(ctx, t, text, { x = W / 2, y = 420, size = 120, at = 0, dur = 0.6, sealAt = null, color = '#3B2A2A', seal: so = {} } = {}) {
  if (!lyricsOn() && t < 90) return;
  const k = clamp((t - at) / dur, 0, 1);
  const w = handText(ctx, text, x, y, size, k, color, 0, true) ?? 0;
  const sa = sealAt ?? at + dur + 0.15, sk = clamp((t - sa) / 0.2, 0, 1);
  const ss = so.size ?? Math.round(size * 0.68);
  seal(ctx, x + w / 2 + ss * 0.85, y + size * 0.04, sk, { size: ss, alpha: 0.75, ...so });
}

// 片名大字（另一种）：立体厚字一个一个从镜头前缩回来落位（参考片结尾“红色高跟鞋”那样）
//   titleStamp(ctx, t, '鼓楼', { x, y, size, at 第一个字落下的时刻, gap 字间隔, face, side })
export function titleStamp(ctx, t, text, { x = W / 2, y = 420, size = 200, at = 0, gap = 0.18, face = '#FFF1D2', side = '#B9783E', edge = '#FFFFFF' } = {}) {
  const chars = [...text], n = chars.length, w = size * 1.08;
  chars.forEach((ch, j) => {
    const u = clamp((t - at - j * gap) / 0.32, 0, 1); if (u <= 0) return;
    const px = x + (j - (n - 1) / 2) * w, s = lerp(3.2, 1, easeOut(u));
    ctx.save(); ctx.translate(px, y); ctx.scale(s, s);
    if (u < 1) { ctx.save(); ctx.globalAlpha *= (1 - u) * 0.45; ctx.font = `bold ${size}px ${BIG_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#E9E4EE'; ctx.fillText(ch, 0, 0); ctx.restore(); }
    blockText(ctx, ch, 0, 0, size, { face, side, edge, alpha: clamp(u * 1.6 - 0.25, 0, 1) });
    ctx.restore();
  });
}
