// 跟拍反应：读 tools/hits.py 测出来的真实鼓点，让画面里的东西“被鼓点打一下”
//   import { HITS } from './数据/hits.js'（tools/hits.py 同时写出的 JS 模块；也可以把 big / mid / small 抄进代码）
//   const k = pulse(t, HITS.mid);                 // 0～1：每个中重音上一下子冲到 1，再按指数衰减
//   glow(ctx, x, y, r, col, 0.4 + 0.6 * k);       // 灯光跟着闪
//   const z = punch(t, HITS.big, 0.025);          // 大重音上整个画面往前冲 2.5% 再回来（乘到 cam 的倍数上）
//   const b = bounce(t, HITS.mid, 0.12);          // 弹簧式的弹一下（有一点回弹），适合字卡、道具、角色
// 三层卡点（建议，不是规定）：small 小重音给环境层（灯、光、树叶、路人步子），mid 给字卡 / 道具 / 角色的小动作，
//   big 给转场、大动作、镜头冲击；密度按片子的调性加减。时刻都是成片时间，已经校正到真实起音（比理论网格准）
// 都是纯函数：只由 t 决定，逐帧渲染不会闪
const sorted = (a) => (a && a.length > 1 && a.some((x, i) => i && x < a[i - 1]) ? [...a].sort((x, y) => x - y) : a || []);
// 离 t 最近、且不晚于 t + pre 的那个重音的序号（二分查找）
function lastIdx(times, t) {
  let lo = 0, hi = times.length - 1, ans = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (times[m] <= t) { ans = m; lo = m + 1; } else hi = m - 1; }
  return ans;
}

// 包络：每个重音前 attack 秒开始升，到重音时刻 = 1，之后按 decay（秒，降到约 37%）指数衰减；多个重音取最大
//   pre > 0 时整体提前（动作要“打在”重音上时，起势要早一点，比如 pre = 0.04）
export function pulse(t, times, { attack = 0.03, decay = 0.22, pre = 0 } = {}) {
  const ts = sorted(times); if (!ts.length) return 0;
  const tt = t + pre;
  let v = 0;
  const i = lastIdx(ts, tt + attack);
  for (let j = Math.max(0, i - 3); j <= i; j++) {
    const d = tt - ts[j];
    const e = d < 0 ? Math.max(0, 1 + d / attack) : Math.exp(-d / decay);
    if (e > v) v = e;
  }
  return v;
}
// 弹簧式的弹一下：重音时刻冲到 amt，之后带一点回弹地衰减回 0（返回 -0.3amt～amt）
export function bounce(t, times, amt = 0.1, { decay = 0.28, freq = 2.2, pre = 0 } = {}) {
  const ts = sorted(times); if (!ts.length) return 0;
  const i = lastIdx(ts, t + pre); if (i < 0) return 0;
  const d = t + pre - ts[i];
  return amt * Math.exp(-d / decay) * Math.cos(d * freq * Math.PI * 2 / 1) * (d < 1.5 ? 1 : 0);
}
// 镜头冲击：大重音上整个画面往前推 amt（比如 0.025 = 2.5%），快进慢回；返回乘到 cam 倍数上的系数（1 ～ 1 + amt）
export function punch(t, times, amt = 0.025, { decay = 0.18, pre = 0.02 } = {}) {
  return 1 + amt * pulse(t, times, { attack: 0.04, decay, pre });
}
// 闪光：在整个画面上叠一层颜色（加色），重音上最亮
export function flash(ctx, t, times, { color = '255,236,200', amt = 0.18, decay = 0.12, W = 1080, H = 1920 } = {}) {
  const a = amt * pulse(t, times, { attack: 0.02, decay });
  if (a <= 0.003) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${color},${a})`; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// 步子：让走路、点头、摇摆的相位跟着重音走（每个重音 = 一步）。返回 { i 第几步, k 这一步走了多少 0～1 }
//   路人每一步落在鼓点上：bob = Math.sin(step(t, HITS.small).k * Math.PI)
export function step(t, times) {
  const ts = sorted(times); const i = lastIdx(ts, t);
  if (i < 0) return { i: -1, k: 0 };
  const next = ts[i + 1] ?? ts[i] + 0.5;
  return { i, k: Math.min(1, (t - ts[i]) / Math.max(0.05, next - ts[i])) };
}
// 定格：重音之间画面停住、每个重音跳到下一个状态（像定格动画 / 卡点快切）。返回到 t 为止的重音个数
//   例：人流透明度一拍一拍地降，alpha = 1 - 0.25 * stutterCount(t, [12.7, 13.2, 13.7])
export function stutterCount(t, times) { return lastIdx(sorted(times), t) + 1; }
// 在 [t0, t1] 之间的重音（做某一段的局部卡点用）
export const hitsIn = (times, t0, t1) => sorted(times).filter((x) => x >= t0 && x <= t1);
