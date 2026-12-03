// 图片素材清单：每一项 = [合成 id（只能英文）, 输出文件（相对 assets/）, 宽, 高, 绘制函数(ctx)]
// 场景背景出竖屏 / 横屏两版；道具和角色组合画在 1400×1400 的透明画布上，导出后由 trim.py 裁到内容、缩到长边 1024
// 想加素材：在下面照样子加一行，再跑 node tools/export-assets.mjs
import { setStage } from '../../lib/core/stage.js';
import { off } from '../../lib/core/canvas.js';
import { TAU } from '../../lib/core/util.js';
import * as SC from '../../lib/scenes/presets.js';
import { cloudV, sun, moon } from '../../lib/scenes/elements.js';
import { burst } from '../../lib/effects/fireworks.js';
import { puzzlePiece, COLOR_WALL } from '../../lib/props/puzzle.js';
import { umbrella, bench, heart, lantern, clock, star, stone, jar, bow, pot, polaroid } from '../../lib/props/items.js';
import { freeRibbon } from '../../lib/props/ribbon.js';
import { xb, CUP, handR } from '../../lib/characters/pose.js';
import { cutout } from '../../lib/characters/layer.js';
import { neckRibbon } from '../../lib/characters/accessories.js';
import { potDuo } from '../../lib/characters/duo-pot.js';
import * as M from '../../lib/characters/motion.js';

const SCENE_IDS = {
  拼图墙舞台: 'stage', 拼图星球: 'planet', 彩色拼图墙: 'colorwall', 大海: 'sea', 雨中城市: 'rain', 晴天山丘: 'hills',
  夜景楼顶: 'roof', 深海: 'deepsea', 昼夜分屏: 'daynight', 黄昏山坡: 'dusk', 日落海边: 'sunset', 拼图片名卡: 'title',
};
const N = 1400, C = N / 2; // 透明画布边长和中心
const prep = (w, h) => (ctx) => { setStage(w, h); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; };
const item = (id, file, fn) => [id, file, N, N, (ctx) => { prep(N, N)(ctx); fn(ctx); }];
const ch = (fn) => (ctx) => cutout(ctx, fn); // 角色画在投影层里（和成片里一样带柔和投影）

export const ASSETS = [
  // ---------- 场景背景 ----------
  ...Object.entries(SC.SCENES).flatMap(([name, fn], i) => [
    [`scene-${SCENE_IDS[name]}-v`, `场景背景/竖屏/${String(i + 1).padStart(2, '0')}-${name}.png`, 1080, 1920, (ctx) => { prep(1080, 1920)(ctx); fn(ctx, 0); }],
    [`scene-${SCENE_IDS[name]}-h`, `场景背景/横屏/${String(i + 1).padStart(2, '0')}-${name}.png`, 1920, 1080, (ctx) => { prep(1920, 1080)(ctx); fn(ctx, 0); }],
  ]),
  // ---------- 道具 ----------
  item('prop-pot', '道具/陶盆.png', (c) => pot(c, C, 1050, 520)),
  item('prop-bow', '道具/红蝴蝶结.png', (c) => bow(c, C, 560, 420)),
  item('prop-ribbon', '道具/红丝带.png', (c) => { const pts = []; for (let i = 0; i <= 12; i++) { const s = i / 12; pts.push([150 + s * 1100, C + Math.sin(s * TAU * 1.1) * 260 - s * 80]); } freeRibbon(c, pts, 70); }),
  item('prop-jar', '道具/玻璃罐-装满拼图.png', (c) => jar(c, C, 1250, 1050, 12, 0.6, 0)),
  item('prop-jar-empty', '道具/玻璃罐-空.png', (c) => jar(c, C, 1250, 1050, 0, 0, 0)),
  item('prop-umbrella', '道具/雨伞.png', (c) => umbrella(c, C + 40, 1250, 560, -Math.PI / 2 - 0.12)),
  item('prop-bench', '道具/长椅.png', (c) => bench(c, C, 1000, 1240)),
  item('prop-pieces', '道具/拼图块-一组.png', (c) => COLOR_WALL.forEach((col, i) => puzzlePiece(c, 300 + (i % 3) * 400, 450 + Math.floor(i / 3) * 480, 300, col, (i - 2.5) * 0.15, [1, -1, 1, -1], 7))),
  item('prop-piece-gold', '道具/拼图块-金色.png', (c) => puzzlePiece(c, C, C, 900, '#f7cf5a', 0, [1, -1, 1, -1], 16)),
  item('prop-heart', '道具/心形.png', (c) => heart(c, C, C + 60, 900, '#f7cf5a', 14)),
  item('prop-lantern', '道具/灯笼.png', (c) => lantern(c, C, C, 300, 0, 0)),
  item('prop-firework', '道具/烟花.png', (c) => { c.translate(C, C); c.scale(2.4, 2.4); burst(c, 0, 0, 0.5, 0, '#f4a3c4', 46, 230, false, 1.8, { col2: '#ffe08a', seed: 3 }); }),
  item('prop-firework-heart', '道具/烟花-心形.png', (c) => { c.translate(C, C); c.scale(2.4, 2.4); burst(c, 0, 0, 0.45, 0, '#f4a3c4', 56, 230, true, 1.6, { col2: '#fff1c8', seed: 1 }); }),
  item('prop-star', '道具/星星.png', (c) => star(c, C, C, 560, 1, false)),
  item('prop-star-glow', '道具/星星-发光.png', (c) => star(c, C, C, 110, 1)),
  item('prop-stone', '道具/石头.png', (c) => stone(c, C, C, 520, 0.3, 0)),
  item('prop-clock', '道具/钟.png', (c) => clock(c, C, C, 560, 2.1, 12.6)),
  item('prop-cloud', '道具/云.png', (c) => cloudV(c, C, C + 120, 1250)),
  item('prop-sun', '道具/太阳.png', (c) => sun(c, C, C, 200, 0, false)),
  item('prop-moon', '道具/月亮.png', (c) => moon(c, C, C, 220)),
  item('prop-polaroid', '道具/拍立得.png', (c) => { setStage(1080, 1920); const [cv, x] = off('asset-photo'); x.lineJoin = 'round'; x.lineCap = 'round'; SC.nightRoof(x, 0); setStage(N, N); polaroid(c, cv, [0, 320, 1080, 1215], C, C, 860, -0.05, 1); }),
  // ---------- 角色组合（小白与朵） ----------
  item('char-duo-pot', '角色/组合/朵在陶盆里.png', ch((c) => potDuo(c, C, 1300, 900, { open: 1 }, { bow: 1 }))),
  item('char-duo-reach', '角色/组合/朵伸叶子.png', ch((c) => potDuo(c, C - 120, 1300, 860, { open: 1, lean: 0.1, reach: { side: 1, ang: -1.0, len: 2.1, k: 1 } }))),
  item('char-duo-wilt', '角色/组合/朵枯萎.png', ch((c) => potDuo(c, C, 1300, 900, { open: 1, wilt: 0.9 }))),
  item('char-duo-stembow', '角色/组合/朵花茎系丝带.png', ch((c) => potDuo(c, C, 1300, 900, { open: 1 }, { stemBow: 1 }))),
  item('char-xb-ribbon', '角色/组合/小白系红丝带.png', ch((c) => { xb(c, C, 1330, 1150, { eyes: 'happy', mouth: 'smile', blush: 1.5 }); neckRibbon(c, C, 1330, 1150, 0, { wind: 0.6 }); })),
  item('char-xb-jar', '角色/组合/小白抱罐子.png', (c) => { const S = 1150, k = S / 104; cutout(c, (cc) => xb(cc, C, 1330, S, { hands: CUP, eyes: 'happy', mouth: 'open', blush: 1.6 })); jar(c, C + 4, 1330 - 16 * k, S * 0.42, 10, 0.7, 0); }),
  item('char-xb-wish', '角色/组合/小白闭眼许愿.png', ch((c) => xb(c, C, 1330, 1150, { eyes: 'closed', mouth: 'smile', blush: 1.5, hands: [{ x: -14, y: -50, ang: -1.05, front: true }, { x: 13, y: -49, ang: 1.0, front: true }], headTilt: 0.08 }))),
  item('char-xb-reach', '角色/组合/小白伸手够.png', ch((c) => xb(c, C - 80, 1330, 1050, { armR: 2.55, armL: 1.4, lookY: -1, look: 0.5, eyes: 'sparkle', mouth: 'o', blush: 1.2 }))),
  item('char-xb-wave', '角色/组合/小白挥手.png', ch((c) => xb(c, C - 60, 1330, 1100, M.combine(M.wave(0.2), { eyes: 'happy' })))),
  item('char-pair-happy', '角色/组合/小白与朵-并排开心.png', ch((c) => { xb(c, 520, 1250, 950, { yaw: 0.25, look: 0.8, eyes: 'happy', mouth: 'open', blush: 1.7 }); neckRibbon(c, 520, 1250, 950, 0, { wind: 0.5 }); potDuo(c, 1080, 1250, 950 * 0.5, { open: 1, lean: -0.1 }, { stemBow: 1 }); })),
  item('char-pair-back', '角色/组合/小白与朵-坐着背影.png', ch((c) => { xb(c, 560, 1250, 950, { yaw: Math.PI, sit: 1, bodyDrop: 4, headTilt: 0.1 }); neckRibbon(c, 560, 1250, 950, 0, { drop: 4, yaw: Math.PI, wind: 0.5 }); potDuo(c, 1000, 1250, 950 * 0.45, { open: 1, lean: -0.42 }); })),
  item('char-pair-bench', '角色/组合/小白与朵-雨中长椅.png', (c) => {
    const SM = 700, seat = bench(c, C, 1250, 1100), armR = 2.35, [hx, hy] = handR(C - 230, seat, SM, armR, 4);
    cutout(c, (cc) => { potDuo(cc, C + 300, seat, SM * 0.45, { open: 1, lean: -0.12 }); xb(cc, C - 230, seat, SM, { sit: 1, bodyDrop: 4, yaw: 0.25, armR, armL: 0.5, look: 0.7, lookY: 0.2, mouth: 'small', blush: 1.2 }); });
    umbrella(c, hx, hy, 410, -Math.PI / 2 + 0.2, '#7fc0b4');
  }),
];
