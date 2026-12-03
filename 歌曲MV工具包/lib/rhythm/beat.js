// 节拍网格：用 tools/beatgrid.py 测出 BPM 和第 0 拍后，在这里建网格，动作和转场按拍子卡点
//   const grid = beatGrid(140.82, 0.115);
//   grid.at(30)      第 30 拍的时刻
//   grid.bar(8)      第 8 小节强拍的时刻
//   grid.nearest(t)  离 t 最近的拍点
//   grid.eighth(k)   第 k 个八分音符（半拍）的时刻
export function beatGrid(bpm, beat0 = 0, perBar = 4) {
  const beat = 60 / bpm;
  return {
    bpm, beat, beat0, perBar,
    at: (k) => beat0 + k * beat,
    eighth: (k) => beat0 + k * beat / 2,
    bar: (n) => beat0 + n * perBar * beat,
    index: (t) => (t - beat0) / beat,
    nearest: (t) => beat0 + Math.round((t - beat0) / beat) * beat,
    isDownbeat: (k) => ((k % perBar) + perBar) % perBar === 0,
    // 列出 [t0, t1] 之间的所有拍点：[{ k, t, down }]
    list(t0, t1) {
      const out = [];
      for (let k = Math.ceil((t0 - beat0) / beat); beat0 + k * beat <= t1; k++) out.push({ k, t: beat0 + k * beat, down: ((k % perBar) + perBar) % perBar === 0 });
      return out;
    },
  };
}
