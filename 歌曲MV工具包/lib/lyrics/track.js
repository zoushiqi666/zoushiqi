// 歌词图层：所有句子在一个图层里统一画，和镜头代码分开（改字卡时间、样式都不用碰 shots.js）
//   import { LINES } from './lyrics.js';            // tools/make-lyrics.mjs 从 align.json 生成：[{ text, ts: [每个字的人声时刻] }]
//   lyricsTrack(ctx, t, LINES, { style: (i, ln) => ({ y: 260 }) });   // 在 mv.js 的 drawMV 里、画完镜头之后调用
// 默认规则（来自《程艾影》v2→v3 的反馈“字卡偏晚”）：
//   - 字卡比人声早 LEAD = 0.3 秒开始弹出（弹出动画约 0.22 秒，落定时正好唱到）
//   - 有 breaks（乐句断点）时按乐句分行，没有就一行最多 7 个字平均分
//   - 每句停到下一句开始前 0.1 秒，或最后一个字后 1.6 秒，取早的那个
//   - 离场：每个字依次往上飘、轻轻转、淡出（driftExit）
import { clamp, ease } from '../core/util.js';
import { lyricCards } from './cards.js';

export const LEAD = 0.3;

// 把每个字的时刻整体提前 lead 秒（不早于 0.05 秒）
export function leadLines(lines, lead = LEAD) {
  return lines.map((l) => ({ ...l, ts: l.ts.map((x) => Math.max(0.05, +(x - lead).toFixed(2))) }));
}

// 逐字飘散离场：end 是这一句收掉的时刻；返回 lyricCards 的 exit 选项
export function driftExit(end, { stagger = 0.035, dur = 0.5, rise = 46, early = 0.45 } = {}) {
  return (j, t) => {
    const k = clamp((t - (end - early) - j * stagger) / dur);
    if (k <= 0) return null;
    const e = ease(k);
    return { dy: -rise * e, rot: (j % 2 ? 0.12 : -0.1) * e, sc: 1 - 0.12 * e, a: 1 - e };
  };
}

// 默认排版：一行最多 7 个字，超过就平均分成几行，放在画面上部（避开抖音底部 18%、右侧 12%）
export function autoRows(n, max = 7) {
  const k = Math.ceil(n / max), rows = [];
  for (let i = 0; i < k; i++) rows.push(Math.floor((n * (i + 1)) / k) - Math.floor((n * i) / k));
  return rows;
}

// 按乐句分行：breaks 是“第几个字开始是新乐句”（make-lyrics.mjs 从歌词空格里得来）；一个乐句超过 max 个字再平均拆开
//   默认 max = 8：84 像素的字卡 8 个一行宽 728，居中时不进右侧 12% 遮挡区
export function phraseRows(n, breaks = [], max = 8) {
  const cuts = [0, ...breaks.filter((b) => b > 0 && b < n), n], rows = [];
  for (let i = 0; i + 1 < cuts.length; i++) rows.push(...autoRows(cuts[i + 1] - cuts[i], max));
  return rows;
}

// o: lead 提前量；hold 最后一个字后停多久；gap 和下一句的间隔；ends {句序号: 收掉的时刻} 单独指定（比如留白处提前收）；
//    style(i, ln) 返回这一句的 lyricCards 选项（y、rows、size、hi…，也可以返回 { skip: true } 不画）；draw 换成别的字卡画法
export function lyricsTrack(ctx, t, lines, o = {}) {
  const { lead = LEAD, hold = 1.6, gap = 0.1, ends = {}, style = () => ({}), draw = lyricCards } = o;
  const L = lead ? leadLines(lines, lead) : lines;
  L.forEach((ln, i) => {
    if (!ln.ts?.length) return;
    const t0 = ln.ts[0], last = ln.ts[ln.ts.length - 1];
    const next = L[i + 1]?.ts?.[0] ?? Infinity;
    const end = ends[i] ?? Math.min(next - gap, last + hold);
    if (t < t0 - 0.1 || t > end + 1.2) return;
    const s = style(i, ln) || {};
    if (s.skip) return;
    const n = [...ln.text].length, rows = ln.breaks?.length ? phraseRows(n, ln.breaks) : autoRows(n);
    draw(ctx, t, ln, { y: 260, rows, seed: i + 1, exit: driftExit(end), ...s });
  });
}
