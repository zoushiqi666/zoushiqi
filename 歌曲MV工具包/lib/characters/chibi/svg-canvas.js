// 把 draw.js 生成的 SVG 字符串同步画到 Canvas 上（不走图片加载，逐帧渲染也不闪）
// 用浏览器自带的 DOMParser 解析一次，编译成「变换矩阵 + Path2D + 颜色」的列表并缓存；同一个字符串再画时直接用缓存
// 支持 draw.js 用到的这些：g / path / ellipse / circle / line / rect，transform（translate / rotate / scale / matrix），
//   fill、stroke、stroke-width、stroke-linecap、stroke-linejoin、opacity。text 不画（字卡另有 lyrics/）
const cache = new Map();
const MAX = 600;
const num = (v, d = 0) => (v == null || v === '' ? d : parseFloat(v));

function parseTransform(str, m) {
  const re = /(translate|rotate|scale|matrix)\s*\(([^)]*)\)/g;
  let r;
  while ((r = re.exec(str))) {
    const a = r[2].trim().split(/[\s,]+/).map(Number);
    if (r[1] === 'translate') m = m.translate(a[0], a[1] || 0);
    else if (r[1] === 'scale') m = m.scale(a[0], a[1] ?? a[0]);
    else if (r[1] === 'rotate') m = a.length >= 3 ? m.translate(a[1], a[2]).rotate(a[0]).translate(-a[1], -a[2]) : m.rotate(a[0]);
    else if (r[1] === 'matrix') m = m.multiply(new DOMMatrix(a));
  }
  return m;
}

function compile(svg) {
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${svg}</svg>`, 'image/svg+xml');
  const err = doc.querySelector('parsererror');
  if (err) throw new Error('chibi SVG 解析失败：' + err.textContent.slice(0, 200));
  const ops = [];
  const walk = (el, m, alpha) => {
    for (const c of el.children) {
      const tag = c.tagName;
      const tr = c.getAttribute('transform');
      const mm = tr ? parseTransform(tr, m) : m;
      const a = alpha * num(c.getAttribute('opacity'), 1);
      if (tag === 'g') { walk(c, mm, a); continue; }
      let p;
      const g = (k) => num(c.getAttribute(k));
      if (tag === 'path') p = new Path2D(c.getAttribute('d'));
      else if (tag === 'ellipse') { p = new Path2D(); p.ellipse(g('cx'), g('cy'), g('rx'), g('ry'), 0, 0, Math.PI * 2); }
      else if (tag === 'circle') { p = new Path2D(); p.arc(g('cx'), g('cy'), g('r'), 0, Math.PI * 2); }
      else if (tag === 'line') { p = new Path2D(); p.moveTo(g('x1'), g('y1')); p.lineTo(g('x2'), g('y2')); }
      else if (tag === 'rect') { p = new Path2D(); p.roundRect(g('x'), g('y'), g('width'), g('height'), g('rx')); }
      else continue;
      const fillA = c.getAttribute('fill'), strokeA = c.getAttribute('stroke');
      ops.push({
        m: mm, p, a,
        fill: fillA === 'none' ? null : fillA ?? (tag === 'line' ? null : '#000'),
        stroke: !strokeA || strokeA === 'none' ? null : strokeA,
        lw: num(c.getAttribute('stroke-width'), 1),
        cap: c.getAttribute('stroke-linecap') || 'butt',
        join: c.getAttribute('stroke-linejoin') || 'miter',
      });
    }
  };
  walk(doc.documentElement, new DOMMatrix(), 1);
  return ops;
}

function opsOf(svg) {
  let ops = cache.get(svg);
  if (!ops) {
    ops = compile(svg);
    if (cache.size >= MAX) cache.delete(cache.keys().next().value);
    cache.set(svg, ops);
  }
  return ops;
}

// 在 ctx 当前的变换下画一段 SVG（坐标就是 SVG 里的坐标）
export function drawSVG(ctx, svg) {
  const ops = opsOf(svg);
  const base = ctx.getTransform(), ga = ctx.globalAlpha;
  for (const o of ops) {
    ctx.setTransform(base.multiply(o.m));
    ctx.globalAlpha = ga * o.a;
    if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(o.p); }
    if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw; ctx.lineCap = o.cap; ctx.lineJoin = o.join; ctx.stroke(o.p); }
  }
  ctx.setTransform(base);
  ctx.globalAlpha = ga;
}

// 剪纸白边：把整个图形的外轮廓往外扩 w（SVG 单位）涂成 color，画在图形下面（先画这个，再 drawSVG）
//   做法：每个形状用同一种颜色填充 + 加粗描边，叠起来就是外扩的剪影；半透明的小装饰（腮红、高光）跳过
export function drawSVGEdge(ctx, svg, w = 10, color = '#FFFDF7') {
  const ops = opsOf(svg);
  const base = ctx.getTransform(), ga = ctx.globalAlpha;
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const o of ops) {
    if (o.a < 0.95) continue;
    ctx.setTransform(base.multiply(o.m));
    if (o.fill) ctx.fill(o.p);
    ctx.lineWidth = (o.stroke ? o.lw : 0) + w * 2; ctx.stroke(o.p);
  }
  ctx.setTransform(base);
  ctx.globalAlpha = ga;
}
