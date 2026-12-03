// 整幅背景：雨中城市、夜景楼顶、深海、日落海边（不带角色）
import { PAL } from '../core/common.js';
import { W, H } from '../core/stage.js';
import { rgba, rng, TAU } from '../core/util.js';
import { glow, stars, sparkles } from '../effects/paint.js';
import { puzzlePiece } from '../props/puzzle.js';
import { sky, sun, moon, cloudV, seaV, dayCity, nightCity, INK } from './elements.js';

export function rainCity(ctx, t) {
  sky(ctx, ['#a6adb6', '#bcc2c9', '#b2b8bf'], 0, 1400);
  dayCity(ctx, 1330, 17);
  ctx.fillStyle = '#979ea7'; ctx.fillRect(0, 1330, W, H); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.beginPath(); ctx.moveTo(0, 1330); ctx.lineTo(W, 1330); ctx.stroke();
  const r = rng(8);
  for (let i = 0; i < 12; i++) { const x = r() * W, y = 1400 + r() * 480, ph = r(), u = (t * 1.5 + ph) % 1; ctx.strokeStyle = `rgba(255,255,255,${(1 - u) * 0.7})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, 12 + u * 46, (12 + u * 46) * 0.3, 0, 0, TAU); ctx.stroke(); }
}
// 夜景楼顶：ground 楼顶矮墙的高度；pan 整体下移（上摇镜头时用）；moonY 月亮的高度
export function nightRoof(ctx, t, pan = 0, moonY = -760, ground = 1470) {
  sky(ctx, ['#232849', '#2f3458', '#3e3f5f']);
  stars(ctx, t, 90, 5, 1);
  ctx.save(); ctx.translate(0, pan);
  moon(ctx, 240, moonY, 56);
  nightCity(ctx, ground - 50, 41, 0.85, 0.18, 0.35);
  nightCity(ctx, ground + 10, 23, 1, 0.26, 0);
  ctx.fillStyle = '#383a55'; ctx.fillRect(-20, ground, W + 40, 1200); ctx.lineWidth = 5; ctx.strokeStyle = '#14152a'; ctx.beginPath(); ctx.moveTo(-20, ground); ctx.lineTo(W + 20, ground); ctx.stroke();
  ctx.restore();
}
export const FLOAT12 = Array.from({ length: 16 }, (_, i) => { const r = rng(70 + i); return { x: r() * W, y: r() * H, s: 60 + r() * 70, c: ['#e9a8b8', '#f5d58a', '#a8cfe6', '#c7e3b5', '#efe6d4'][i % 5], vr: (r() - 0.5) * 0.6, vy: -25 - r() * 30, ph: r() * 6 }; });
export function deepSea(ctx, t, bright = 0) {
  sky(ctx, ['#557592', '#445d78', '#2c4560']);
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 190 + Math.sin(t * 0.5 + i) * 30;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(225,242,255,${0.24 + bright * 0.5})`); g.addColorStop(1, 'rgba(225,242,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 40, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 170, H); ctx.lineTo(x - 70, H); ctx.closePath(); ctx.fill();
  }
  glow(ctx, 540, -60, 700, '#eef8ff', 0.5 + bright);
  for (const f of FLOAT12) puzzlePiece(ctx, f.x + Math.sin(t * 0.6 + f.ph) * 20, ((f.y + (t - 38) * f.vy) % H + H) % H, f.s, f.c, f.ph + t * f.vr, [1, -1, 1, -1], 3.5);
  const r = rng(13);
  for (let i = 0; i < 18; i++) { const x = r() * W, sp = 60 + r() * 80, y = H - ((t * sp + r() * H) % H); ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + i) * 8, y, 5 + r() * 8, 0, TAU); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(230,245,255,0.6)'; ctx.stroke(); }
}
export function sunset(ctx, t) {
  sky(ctx, ['#e3a0b8', '#efb9bd', '#f7d2bd'], 0, 1180);
  for (const [x, y, w] of [[170, 600, 280], [540, 560, 320], [920, 640, 260]]) cloudV(ctx, x + Math.sin(t * 0.3 + x) * 10, y, w, '#fbe4d8');
  sun(ctx, 790, 1185, 165, t, false);
  seaV(ctx, t, 1185, ['#a7d0c4', '#c3ddd2', '#9fcac2', '#b9dccf'], 10);
  sparkles(ctx, t, 790, 1270, 260, 10, 45, '#fffaf0');
  const g = new Path2D(); g.moveTo(-20, 1380); g.quadraticCurveTo(540, 1330, W + 20, 1390); g.lineTo(W + 20, H + 20); g.lineTo(-20, H + 20); g.closePath();
  const gg = ctx.createLinearGradient(0, 1350, 0, H); gg.addColorStop(0, '#bccf9d'); gg.addColorStop(1, '#9fb685');
  ctx.fillStyle = gg; ctx.fill(g); ctx.lineWidth = 4; ctx.strokeStyle = rgba(PAL.ink, INK); ctx.stroke(g);
}
