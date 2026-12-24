// 音乐地图占位：运行 node <工具包>/tools/py.mjs music-map.py <歌曲> <作品>/数据 --from 原曲起 --to 原曲止 后会被覆盖
// 没测之前所有包络都是 0，画面照样能跑，只是不会跟着音乐动
export const MUSIC_MAP = { fps: 30, duration: 0, stems: {}, energy: [], sections: [] };
