// 镜头时间线：把一组镜头和转场串成“给定时刻画一帧”的函数
//   shots = [[开始时刻, 画这个镜头的函数(ctx, t)], ...]（按时间排好）
//   trans = [{ from, to, type, a, b, opts }, ...]
//     from / to  转场的起止时刻；type 转场名（见 index.js 的 TRANSITIONS，也可以直接传一个函数）
//     a / b      前 / 后一个镜头在 shots 里的序号；opts 转场参数
//   const frame = makeTimeline(shots, trans); 然后每帧 frame(ctx, t)
// 转场区间内画转场，其余时间画当前镜头；镜头函数要能在自己区间外的时刻也正常画（转场会用到）
import { clamp, ease } from '../core/util.js';
import { off } from '../core/canvas.js';
import { TRANSITIONS } from './index.js';
import './more.js'; // 注册转场 2.0（flyThrough、pageTurn、popUp…）

export function makeTimeline(shots, trans) {
  const render = (name, i, t) => { const [c, x] = off(name); shots[i][1](x, t); return c; };
  return function frame(ctx, t) {
    const tr = trans.find((r) => t >= r.from && t < r.to);
    if (tr) {
      const u = clamp((t - tr.from) / (tr.to - tr.from));
      const io = {
        ctx, t, u, e: ease(u), lt: t - tr.from, dur: tr.to - tr.from,
        drawA: (c) => shots[tr.a][1](c, t), drawB: (c) => shots[tr.b][1](c, t),
        imgA: () => render('A', tr.a, t),
        imgB: (prep) => { if (prep) prep(); return render('B', tr.b, t); },
      };
      const fn = typeof tr.type === 'function' ? tr.type : TRANSITIONS[tr.type];
      if (!fn) throw new Error('没有这种转场：' + tr.type);
      fn(io, tr.opts || {});
      return;
    }
    let i = 0; while (i + 1 < shots.length && t >= shots[i + 1][0]) i++;
    shots[i][1](ctx, t);
  };
}
