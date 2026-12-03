// 场景预设：12 个整幅背景（不带角色、不带文字），按画面比例自动排版，竖屏 1080×1920 和横屏 1920×1080 都能直接用
// 每个都是 fn(ctx, t = 0)：t 只影响云、海浪、星星这类小动作，导出静态背景图时用 t = 0 即可
// 坐标写法：按竖屏设计稿的数值写，再用 px / py 换成当前画面的比例位置；大小（云宽、拼图块边长）不缩放
// 地平线 / 角色脚底的位置见每个函数的注释，往上面放角色时对齐它
import { PAL } from '../core/common.js';
import { W, H } from '../core/stage.js';
import { rgba, mix, rng, TAU } from '../core/util.js';
import { off } from '../core/canvas.js';
import { glow, stars, sparkles } from '../effects/paint.js';
import { burst } from '../effects/fireworks.js';
import { rippleFlipWall } from '../effects/ripple.js';
import { puzzleBoard } from '../effects/board.js';
import { pieceAt, pick, drawWall, piecePath, tabsAt, puzzlePiece, edge, GREY_WALL, COLOR_WALL } from '../props/puzzle.js';
import { bench, clock } from '../props/items.js';
import { sky, cloud, cloudV, cloudRow, sun, moon, hillsV, seaV, dayCity, nightCity, rainLines, INK } from './elements.js';

const px = (x) => x / 1080 * W, py = (y) => y / 1920 * H;
const wide = () => W > H;
// 往上面放角色时用：角色脚底的高度（和示例 MV 一致，在画面高度 76.5% 处）
export const groundY = () => py(1470);

// 1 拼图墙舞台：灰色调，上方一排云，中间错落的大拼图块，下方台面；一块米黄拼图在发光（角色从这里爬上来）
export function puzzleStage(ctx, t = 0) {
  sky(ctx, ['#bdb8af', '#c6c2ba', '#b9b4ab']);
  cloudRow(ctx, t, py(250), '#f4f1ea', wide() ? 7 : 5);
  const back = [[-130, 660, 330, [0, 1, 0, 0], '#d4d1ca'], [160, 740, 300, [1, -1, 0, 1], '#dcdad5'], [590, 690, 320, [-1, 1, 0, -1], '#d0d3d6'], [860, 780, 300, [1, 0, 0, 1], '#d8d4cc']];
  const mid = [[40, 930, 260, [1, -1, 0, 0], '#e3e0da'], [690, 900, 270, [-1, 0, 0, 1], '#e0dedb'], [300, 980, 220, [1, 1, 0, -1], '#d9d7d2']];
  for (const [x, y, s, tabs, c] of back) pieceAt(ctx, px(x), py(y), s, tabs, c, 3.5, 0.12);
  for (const [x, y, s, tabs, c] of mid) pieceAt(ctx, px(x), py(y), s, tabs, c, 3.5, 0.2);
  const top = py(1290);
  ctx.fillStyle = '#b3ada3'; ctx.fillRect(-20, top, W + 40, H); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.beginPath(); ctx.moveTo(-20, top); ctx.lineTo(W + 20, top); ctx.stroke();
  const n = Math.ceil(W / 200) + 1;
  for (let i = 0; i < n; i++) pieceAt(ctx, -40 + i * 200, py(1370) + (i % 2) * 30, 52, [1, -1, 1, -1], pick(GREY_WALL, i, 2, 7), 2.5, 0.15);
  const P = 170, X0 = W / 2 - 85, Y0 = py(1130);
  glow(ctx, X0 + P / 2, Y0 + P / 2, 280, '#ffe3a8', 0.9);
  pieceAt(ctx, X0, Y0, P, [-1, 1, 0, -1], '#f6e2b0', 3, 0.25);
  for (const [tx, ty, a] of [[X0 + 26, Y0 + 16, -0.6], [X0 + P - 28, Y0 + 18, 0.6]]) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(a); ctx.fillStyle = 'rgba(240,232,210,0.85)'; ctx.fillRect(-17, -7, 34, 14); ctx.restore(); }
}

// 2 拼图星球：夜空里一颗由拼图拼成的小星球，头顶一朵下雨的乌云（角色坐在星球顶上，脚底 = 星球顶）
export function puzzlePlanet(ctx, t = 0) {
  sky(ctx, ['#4b5462', '#3f4652', '#353b46']);
  stars(ctx, t, wide() ? 70 : 40, 8, 0.9);
  const cx = W / 2, cy = py(1180) + (wide() ? 80 : 0), R = 300, s = 100;
  const circ = new Path2D(); circ.arc(cx, cy, R, 0, TAU);
  glow(ctx, cx, cy, R * 1.6, '#9fb0c8', 0.25);
  ctx.save(); ctx.clip(circ);
  const g = ctx.createRadialGradient(cx - 90, cy - 110, 30, cx, cy, R); g.addColorStop(0, '#dfe4ea'); g.addColorStop(1, '#a9b3c1');
  ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  drawWall(ctx, cx - 3 * s, cy - 3 * s, s, 6, 6, (i, j) => (pick([0, 1, 2], i, j, 4) === 0 ? 'rgba(140,160,190,0.35)' : 'rgba(255,255,255,0.08)'), { seed: 8, ink: 0.55, line: 2.8 });
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = PAL.ink; ctx.stroke(circ);
  const gy = cy - R + 4;
  cloud(ctx, cx - 80 + Math.sin(t * 0.8) * 6, gy - 290, 260, '#7d8592', 4, INK);
  ctx.strokeStyle = 'rgba(200,220,240,0.8)'; ctx.lineWidth = 3;
  const r = rng(4);
  for (let i = 0; i < 11; i++) { const x = cx - 150 + r() * 180, ph = r(), y = gy - 260 + ((t * 1.6 + ph) % 1) * 170; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 18); ctx.stroke(); }
}

// 3 彩色拼图墙：灰色拼图墙中间翻出一团彩色和暖光，下方一道草坡（脚底 = groundY）
export function colorWall(ctx, t = 0) {
  const P = 200, x0 = -60, y0 = -80, cols = Math.ceil((W + 120) / P), rows = Math.ceil((H + 160) / P);
  const rc = [W / 2 + px(180) - px(0), py(1080)];
  ctx.fillStyle = '#efe3c8'; ctx.fillRect(0, 0, W, H);
  glow(ctx, rc[0], rc[1], 700, '#fff4d6', 0.9);
  rippleFlipWall(ctx, 99, { x0, y0, P, cols, rows, center: rc, start: 0, radius: 2.4, soft: 1.5, seed: 5, colorA: (i, j) => pick(GREY_WALL, i, j, 5), colorB: (i, j) => pick(COLOR_WALL, i, j, 6) });
  glow(ctx, rc[0], rc[1] + 120, 720, '#ffe6a8', 0.75);
  const gy = groundY(), g = new Path2D(); g.moveTo(-20, gy + 18); g.quadraticCurveTo(W / 2, gy - 40, W + 20, gy + 18); g.lineTo(W + 20, H + 20); g.lineTo(-20, H + 20); g.closePath();
  ctx.fillStyle = '#c9d1bf'; ctx.fill(g); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(g);
  sparkles(ctx, t, rc[0], rc[1] + 200, 280, 10, 9);
}

// 4 大海：晴空、一排白云、海平线上的太阳、层层海浪和波光（海平线在画面 52.6% 处）
export function sea(ctx, t = 0) {
  const hz = py(1010);
  sky(ctx, ['#a6cfe6', '#cfe5ee', '#f1f0e4'], 0, hz);
  cloudRow(ctx, t * 0.4, py(560), '#fbf7ef', wide() ? 6 : 4, 300);
  glow(ctx, W / 2, hz, 420, '#fff6d8', 0.8);
  sun(ctx, W / 2, hz, 120, t, false);
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4;
  for (const [x0, y0, s] of [[330, 880, 26], [400, 840, 20], [720, 910, 22]]) {
    const x = px(x0), y = py(y0);
    ctx.beginPath(); ctx.moveTo(x - s, y - s * 0.3); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.4, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.4, x + s, y - s * 0.3); ctx.stroke();
  }
  seaV(ctx, t, hz, ['#5fa8c9', '#86c3d2', '#a8d8d3', '#5d9fb8', '#8fcac6', '#b9e2da', '#6fb2c4']);
  sparkles(ctx, t, W / 2, py(1250), wide() ? 700 : 420, 16, 21, '#ffffff');
}

// 5 雨中城市：灰色楼群、湿地面上的雨圈、一张长椅、斜雨（长椅座面高度 = 返回值）
export function rainStreet(ctx, t = 0) {
  sky(ctx, ['#a6adb6', '#bcc2c9', '#b2b8bf'], 0, py(1400));
  dayCity(ctx, py(1330), 17);
  const gtop = py(1330);
  ctx.fillStyle = '#979ea7'; ctx.fillRect(0, gtop, W, H); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.beginPath(); ctx.moveTo(0, gtop); ctx.lineTo(W, gtop); ctx.stroke();
  const r = rng(8);
  for (let i = 0; i < (wide() ? 18 : 12); i++) { const x = r() * W, y = gtop + 70 + r() * (H - gtop - 90), ph = r(), u = (t * 1.5 + ph) % 1; ctx.strokeStyle = `rgba(255,255,255,${(1 - u) * 0.7})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, 12 + u * 46, (12 + u * 46) * 0.3, 0, 0, TAU); ctx.stroke(); }
  const seat = bench(ctx, W / 2, groundY(), 700);
  rainLines(ctx, t, 1, 3, wide() ? 130 : 90);
  return seat;
}

// 6 晴天山丘：蓝天、带光芒的太阳、白云、三层绿色山丘（脚底 = groundY）
export function sunnyHills(ctx, t = 0) {
  sky(ctx, ['#a8d8f2', '#d6edf6', '#f4f1dc'], 0, py(1400));
  sun(ctx, W / 2, py(600), 115, t, true);
  const cl = wide() ? [[190, 840, 280], [890, 790, 250], [-120, 700, 220], [1220, 720, 230]] : [[190, 840, 280], [890, 790, 250]];
  for (const [x, y, w] of cl) cloudV(ctx, (W - 1080) / 2 + x + Math.sin(t * 0.4 + x) * 12, py(y), w);
  hillsV(ctx, [[py(1200), '#a9d68c', 40, 0.006, 1], [py(1300), '#8cc874', 30, 0.009, 3], [py(1400), '#79bb66', 18, 0.012, 5]]);
}

// 7 夜景楼顶：深蓝夜空、月亮、两层亮着零星窗户的楼群、楼顶矮墙；fireworks 为真时天上开几朵烟花（脚底 = groundY）
export function nightRoof(ctx, t = 0, { fireworks = true } = {}) {
  sky(ctx, ['#232849', '#2f3458', '#3e3f5f']);
  stars(ctx, t, wide() ? 120 : 90, 5, 1);
  const ground = groundY();
  moon(ctx, px(240), py(300), 56);
  if (fireworks) {
    const fw = [[0.22, 0.17, '#f4a3c4', '#ffe08a', 260], [0.72, 0.13, '#ffd86a', '#f4a3c4', 240], [0.5, 0.3, '#c9a6f0', '#fff1c8', 290], [0.88, 0.33, '#f6b6d8', '#ffd86a', 200]];
    fw.forEach(([fx, fy, c, c2, R], i) => burst(ctx, W * fx, H * fy, 0.62, 0, c, 46, R, false, 1.8, { col2: c2, seed: 40 + i }));
  }
  const k = wide() ? 0.5 : 1; // 横屏画面矮，楼也矮一些，给烟花和月亮留天空
  nightCity(ctx, ground - 50 * k, 41, 0.85 * k, 0.18, 0.35);
  nightCity(ctx, ground + 10, 23, k, 0.26, 0);
  ctx.fillStyle = '#383a55'; ctx.fillRect(-20, ground, W + 40, H); ctx.lineWidth = 5; ctx.strokeStyle = '#14152a'; ctx.beginPath(); ctx.moveTo(-20, ground); ctx.lineTo(W + 20, ground); ctx.stroke();
}

// 8 深海：蓝色水下、从上方斜射下来的光柱、漂浮的彩色拼图和气泡（角色漂在画面下部）
export function deepSea(ctx, t = 0, bright = 0) {
  sky(ctx, ['#557592', '#445d78', '#2c4560']);
  const n = Math.ceil(W / 190);
  for (let i = 0; i < n; i++) {
    const x = 60 + i * 190 + Math.sin(t * 0.5 + i) * 30;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(225,242,255,${0.24 + bright * 0.5})`); g.addColorStop(1, 'rgba(225,242,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 40, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 170, H); ctx.lineTo(x - 70, H); ctx.closePath(); ctx.fill();
  }
  glow(ctx, W / 2, -60, 700, '#eef8ff', 0.5 + bright);
  for (let i = 0; i < 16; i++) {
    const r = rng(70 + i), x = r() * W, y = r() * H, s = 60 + r() * 70, c = ['#e9a8b8', '#f5d58a', '#a8cfe6', '#c7e3b5', '#efe6d4'][i % 5], vr = (r() - 0.5) * 0.6, vy = -25 - r() * 30, ph = r() * 6;
    puzzlePiece(ctx, x + Math.sin(t * 0.6 + ph) * 20, ((y + t * vy) % H + H) % H, s, c, ph + t * vr, [1, -1, 1, -1], 3.5);
  }
  const r = rng(13);
  for (let i = 0; i < 18; i++) { const x = r() * W, sp = 60 + r() * 80, y = H - ((t * sp + r() * H) % H); ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + i) * 8, y, 5 + r() * 8, 0, TAU); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(230,245,255,0.6)'; ctx.stroke(); }
}

// 9 昼夜分屏：上半白天（太阳、云、草地、钟），下半黑夜（星星、月亮、山丘、钟），中缝是一道大拼图凸起
//   竖屏上下分；横屏左右分（左白天、右黑夜）
export function dayNight(ctx, t = 0) {
  const vert = !wide(), S = vert ? py(1000) : W / 2;
  const half = (side) => {
    const p = new Path2D();
    if (vert) {
      if (side < 0) { p.moveTo(W + 20, -20); p.lineTo(-20, -20); } else { p.moveTo(W + 20, H + 20); p.lineTo(-20, H + 20); }
      p.lineTo(-20, S); edge(p, -20, S, W / 2, S, 1); edge(p, W / 2, S, W + 20, S, -1);
    } else {
      if (side < 0) { p.moveTo(-20, H + 20); p.lineTo(-20, -20); } else { p.moveTo(W + 20, H + 20); p.lineTo(W + 20, -20); }
      p.lineTo(S, -20); edge(p, S, -20, S, H / 2, -1); edge(p, S, H / 2, S, H + 20, 1);
    }
    p.closePath(); return p;
  };
  // 白天
  ctx.save(); ctx.clip(half(-1));
  if (vert) {
    sky(ctx, ['#bfe2f5', '#e6f2ef'], 0, S); sun(ctx, 150, 430, 64, t, false); cloudV(ctx, 300, 560, 250); cloudV(ctx, 930, 420, 190); clock(ctx, 860, 640, 120, t * 2.1, t * 12.6);
    const gr = new Path2D(); gr.moveTo(-20, 880); gr.quadraticCurveTo(540, 840, W + 20, 885); gr.lineTo(W + 20, S + 200); gr.lineTo(-20, S + 200); gr.closePath();
    ctx.fillStyle = '#a9d38a'; ctx.fill(gr); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(gr);
  } else {
    sky(ctx, ['#bfe2f5', '#e6f2ef'], 0, H); sun(ctx, 160, 170, 64, t, false); cloudV(ctx, 420, 260, 250); cloudV(ctx, 760, 150, 170); clock(ctx, 760, 470, 110, t * 2.1, t * 12.6);
    const gr = new Path2D(); gr.moveTo(-20, 800); gr.quadraticCurveTo(S / 2, 760, S + 40, 805); gr.lineTo(S + 40, H + 20); gr.lineTo(-20, H + 20); gr.closePath();
    ctx.fillStyle = '#a9d38a'; ctx.fill(gr); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(gr);
  }
  ctx.restore();
  // 黑夜
  ctx.save(); ctx.clip(half(1));
  if (vert) {
    sky(ctx, ['#26304f', '#1f2744', '#2a2f52'], S, H); stars(ctx, t, 80, 14, 1); moon(ctx, 190, 1210, 52); clock(ctx, 870, 1330, 120, -t * 1.3 + 2, t * 7.7 + 1);
    hillsV(ctx, [[1520, '#4f4268', 25, 0.008, 2], [1560, '#3f3657', 18, 0.011, 4]]);
  } else {
    sky(ctx, ['#26304f', '#1f2744', '#2a2f52'], 0, H); stars(ctx, t, 90, 14, 0.75); moon(ctx, S + 200, 190, 52); clock(ctx, W - 230, 430, 110, -t * 1.3 + 2, t * 7.7 + 1);
    hillsV(ctx, [[820, '#4f4268', 25, 0.008, 2], [870, '#3f3657', 18, 0.011, 4]]);
  }
  ctx.restore();
  // 中缝
  const sm = new Path2D();
  if (vert) { sm.moveTo(-20, S); edge(sm, -20, S, W / 2, S, 1); edge(sm, W / 2, S, W + 20, S, -1); }
  else { sm.moveTo(S, -20); edge(sm, S, -20, S, H / 2, -1); edge(sm, S, H / 2, S, H + 20, 1); }
  ctx.lineWidth = 14; ctx.strokeStyle = '#f7f3ea'; ctx.stroke(sm); ctx.lineWidth = 4; ctx.strokeStyle = PAL.ink; ctx.stroke(sm);
}

// 10 黄昏山坡：紫粉渐变的晚霞、粉色的云、三层山坡（脚底 = py(1480)）
export function duskHill(ctx, t = 0) {
  sky(ctx, ['#7a6898', '#a57fa8', '#d99ab0', '#efb7a8'], 0, py(1380));
  const cl = wide() ? [[210, 620, 300], [830, 500, 260], [620, 840, 220], [-180, 760, 240], [1260, 700, 260]] : [[210, 620, 300], [830, 500, 260], [620, 840, 220]];
  for (const [x, y, w] of cl) cloudV(ctx, (W - 1080) / 2 + x + Math.sin(t * 0.4 + x) * 12, py(y), w, '#e7a9c0');
  hillsV(ctx, [[py(1270), '#6a5a8c', 45, 0.005, 2], [py(1360), '#58497a', 35, 0.008, 4], [py(1450), '#4c5a4c', 18, 0.011, 1]]);
}

// 11 日落海边：粉色天空、海平线上半个落日、薄荷色海面和波光、前景草坡（脚底 = groundY）
export function sunsetShore(ctx, t = 0) {
  const hz = py(1185);
  sky(ctx, ['#e3a0b8', '#efb9bd', '#f7d2bd'], 0, py(1180));
  const cl = wide() ? [[170, 600, 280], [540, 560, 320], [920, 640, 260], [-150, 560, 240], [1250, 600, 260]] : [[170, 600, 280], [540, 560, 320], [920, 640, 260]];
  for (const [x, y, w] of cl) cloudV(ctx, (W - 1080) / 2 + x + Math.sin(t * 0.3 + x) * 10, py(y), w, '#fbe4d8');
  sun(ctx, W / 2 + px(250), hz, 165, t, false);
  seaV(ctx, t, hz, ['#a7d0c4', '#c3ddd2', '#9fcac2', '#b9dccf'], 10);
  sparkles(ctx, t, W / 2 + px(250), py(1270), 260, 10, 45, '#fffaf0');
  const g = new Path2D(); g.moveTo(-20, py(1380)); g.quadraticCurveTo(W / 2, py(1330), W + 20, py(1390)); g.lineTo(W + 20, H + 20); g.lineTo(-20, H + 20); g.closePath();
  const gg = ctx.createLinearGradient(0, py(1350), 0, H); gg.addColorStop(0, '#bccf9d'); gg.addColorStop(1, '#9fb685');
  ctx.fillStyle = gg; ctx.fill(g); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(g);
}

// 12 拼图片名卡：米白纸面上放一幅拼好的拼图（里面是日落海边），下方留白写片名
export function titleCard(ctx, t = 0) {
  sky(ctx, ['#f1e9db', '#ece2d1', '#e6dac6']);
  const [cv, x] = off('preset-board'); x.lineJoin = 'round'; x.lineCap = 'round'; sunsetShore(x, t);
  if (wide()) puzzleBoard(ctx, cv, 1, { w1: 1100, y1: 90, cols: 8 });
  else puzzleBoard(ctx, cv, 1, { w1: 640, y1: 150, cols: 5 });
}

export const SCENES = {
  拼图墙舞台: puzzleStage, 拼图星球: puzzlePlanet, 彩色拼图墙: colorWall, 大海: sea, 雨中城市: rainStreet, 晴天山丘: sunnyHills,
  夜景楼顶: nightRoof, 深海: deepSea, 昼夜分屏: dayNight, 黄昏山坡: duskHill, 日落海边: sunsetShore, 拼图片名卡: titleCard,
};
