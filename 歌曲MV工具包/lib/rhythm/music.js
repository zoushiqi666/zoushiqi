// 音乐地图（tools/music-map.py 生成的 数据/music.js）在动画里怎么用
//   import { MUSIC_MAP } from './数据/music.js';
//   const mu = musicMap(MUSIC_MAP);
//   mu.env('vocals', t)            这一刻人声有多响（0～1，已经平滑、按这首歌归一化）
//   mu.hits('snare', 'mid')         军鼓的中重音时刻表（成片时间）；tier 省略 = 全部
//   mu.pulse('kick', t)             底鼓包络：每下底鼓冲到 1 再衰减（选项同 react.js 的 pulse）
//   mu.bounce('snare', t, 0.1)      军鼓上弹一下
//   mu.energy(t)                    段落能量 0～1（慢变化，安静段低、副歌高）
//   mu.level(t)                     'calm' | 'lift' | 'peak'
//   mu.sustain(t)                   人声长音里 → { k: 0～1 长音进行到哪, t0, t1 }，不在长音里 → null
//   mu.vibe(base, t, lo, hi)        强度旋钮：base × 按能量在 lo～hi 之间插值（默认 0.6～1.25）
// 分轨名：drums kick snare hats bass vocals other（other = 吉他、钢琴、弦乐等）；没分轨时 music-map 会用频段近似，名字不变
// 默认的“乐器 → 画面”映射（只是建议，导演方案里可以改）：
//   kick 底鼓 → 地上的小东西轻跳、近景层微沉、挂件被顶     snare 军鼓 → 字被顶起、道具弹、小生命反应、快切切点
//   hats 镲   → 粒子闪、光点、水面高光                    bass 贝斯 → 摇摆幅度（植物、布、挂件）、各层视差呼吸
//   vocals 人声 → 字的大小亮度、长音拉长、角色呼吸表情      other 其他 → 风力、光束强度、色温、云速
//   energy 段落能量 → 全局强度（抽帧、线条微颤、粒子密度、剪辑密度、字效花样）
import { pulse, bounce } from './react.js';

const lerp = (a, b, k) => a + (b - a) * k;
function sample(arr, fps, t) {
  if (!arr || !arr.length) return 0;
  const f = t * fps, i = Math.floor(f);
  if (i < 0) return arr[0];
  if (i >= arr.length - 1) return arr[arr.length - 1];
  return lerp(arr[i], arr[i + 1], f - i);
}

export function musicMap(M) {
  const fps = M?.fps || 30, S = M?.stems || {};
  const cum = {}; // 包络的累计积分（风场等“越吹越远”的东西用）
  const integral = (name) => {
    if (cum[name]) return cum[name];
    const e = S[name]?.env || []; const out = new Float32Array(e.length + 1);
    for (let i = 0; i < e.length; i++) out[i + 1] = out[i] + e[i] / fps;
    return (cum[name] = out);
  };
  const api = {
    raw: M,
    duration: M?.duration || 0,
    env: (name, t) => sample(S[name]?.env, fps, t),
    // 累计量：∫ env dt（单位：秒 × 强度）。风场用它算“这片花瓣到现在被吹了多远”，保证只由 t 决定
    acc: (name, t) => { const c = integral(name); return sample(c, fps, t); },
    hits: (name, tier) => { const h = S[name]?.hits; if (!h) return []; if (!tier) return h.all || [...(h.big || []), ...(h.mid || []), ...(h.small || [])].sort((a, b) => a - b); if (Array.isArray(tier)) return tier.flatMap((x) => h[x] || []).sort((a, b) => a - b); return h[tier] || []; },
    pulse: (name, t, opts = {}) => pulse(t, api.hits(name, opts.tier), opts),
    bounce: (name, t, amt = 0.1, opts = {}) => bounce(t, api.hits(name, opts.tier), amt, opts),
    energy: (t) => sample(M?.energy, fps, t),
    level: (t) => { for (const s of M?.sections || []) if (t >= s.t0 && t < s.t1) return s.level; return 'calm'; },
    sustain: (t) => { for (const [a, b] of S.vocals?.sustains || []) if (t >= a && t <= b) return { k: (t - a) / Math.max(0.01, b - a), t0: a, t1: b }; return null; },
    vibe: (base, t, lo = 0.6, hi = 1.25) => base * lerp(lo, hi, api.energy(t)),
  };
  return api;
}
// 没有音乐地图时的占位（所有包络为 0），让骨架在测音乐之前也能跑
export const SILENT_MAP = musicMap({ fps: 30, duration: 0, stems: {}, energy: [], sections: [] });
