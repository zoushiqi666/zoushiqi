// 自动补 import：扫描你写的镜头文件，用到了积木库（lib）里哪些函数 / 常量，就自动生成对应的 import 行
//   node tools/auto-import.cjs <镜头文件.js> [--print]
// 生成的 import 放在文件开头两行标记之间（没有标记就加到最前面），重复运行会整段替换：
//   // ---- 自动 import 开始（tools/auto-import.cjs 生成，不要手改）----
//   ...
//   // ---- 自动 import 结束 ----
// 文件里自己声明的同名函数 / 常量优先（不会再从库里导入）；motion.js 固定以 M 导入（M.walk、M.idle…）
// --print 只打印不写文件。另外请用 tools/check-imports.cjs 再查一遍
const fs = require('fs');
const path = require('path');
const LIB = path.join(__dirname, '..', 'lib');
const [file, flag] = process.argv.slice(2);
if (!file) { console.error('用法：node tools/auto-import.cjs <镜头文件.js> [--print]'); process.exit(1); }
const BEGIN = '// ---- 自动 import 开始（tools/auto-import.cjs 生成，不要手改）----', END = '// ---- 自动 import 结束 ----';
let src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const bi = src.indexOf(BEGIN), ei = src.indexOf(END);
let body = bi >= 0 && ei > bi ? src.slice(0, bi) + src.slice(ei + END.length + 1) : src;

// 把括号里的内容（参数默认值、函数体等）抹掉，只留顶层的 “名字 = …”
const flat = (h) => { h = h.replace(/'[^'\n]*'|`[^`]*`/g, "''"); let p; do { p = h; h = h.replace(/\([^()]*\)|\[[^\[\]]*\]|\{[^{}]*\}/g, '0'); } while (h !== p); return h; };
const topNames = (text) => {
  const out = [];
  for (const m of text.matchAll(/^(?:export )?(?:async )?function\*? ([A-Za-z0-9_$]+)/gm)) out.push(m[1]);
  for (const m of text.matchAll(/^(?:export )?(?:const|let|var) (.*)$/gm)) for (const n of flat(m[1]).matchAll(/(?:^|,\s*)([A-Za-z0-9_$]+)\s*=/g)) out.push(n[1]);
  for (const m of text.matchAll(/^import \{([^}]+)\} from/gm)) m[1].split(',').forEach((x) => out.push(x.trim().split(' as ').pop()));
  for (const m of text.matchAll(/^import \* as ([A-Za-z0-9_$]+)/gm)) out.push(m[1]);
  return out;
};
// 库里每个模块的导出，按这个顺序优先（同名时先到先得）
const ORDER = ['core/stage.js', 'core/util.js', 'core/common.js', 'core/canvas.js', 'rhythm/beat.js', 'transitions/timeline.js', 'transitions/index.js',
  'effects/paint.js', 'effects/fireworks.js', 'effects/ripple.js', 'effects/tear.js',
  'props/puzzle.js', 'props/items.js', 'props/ribbon.js', 'scenes/elements.js', 'scenes/backdrops.js',
  'characters/pose.js', 'characters/layer.js', 'characters/accessories.js', 'characters/duo-pot.js', 'characters/xiaobai.js', 'characters/duo.js', 'characters/parts.js', 'lyrics/cards.js'];
// 不自动导入的：motion.js 固定用 M；chibi 的画法本体和画布层（名字太泛，镜头里用 chibi.js / presets.js）
const SKIP = ['characters/motion.js', 'characters/chibi/draw.js', 'characters/chibi/svg-canvas.js'];
// 上面没列到的模块（比如 scenes/presets.js、scenes/oldtown.js、lyrics/track.js、以后新加的）自动接在后面，不会漏
(function walk(d, rel) { for (const n of fs.readdirSync(d).sort()) { const p = path.join(d, n), r = rel ? rel + '/' + n : n; if (fs.statSync(p).isDirectory()) walk(p, r); else if (/.js$/.test(n) && !SKIP.includes(r) && !ORDER.includes(r)) ORDER.push(r); } })(LIB, '');
const exportsOf = (rel) => {
  const s = fs.readFileSync(path.join(LIB, rel), 'utf8');
  const names = [];
  for (const m of s.matchAll(/^export (?:async )?function\*? ([A-Za-z0-9_$]+)/gm)) names.push(m[1]);
  for (const m of s.matchAll(/^export (?:const|let) (.*)$/gm)) for (const n of flat(m[1]).matchAll(/(?:^|,\s*)([A-Za-z0-9_$]+)\s*=/g)) names.push(n[1]);
  for (const m of s.matchAll(/^export \{([^}]+)\} from/gm)) m[1].split(',').forEach((x) => names.push(x.trim().split(' as ').pop()));
  return [...new Set(names)];
};
const code = body.replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'/g, "''").replace(/^import .*$/gm, '');
// 对象的键（{ bow: 1 }）不算用到
const used = new Set(code.replace(/([{,]\s*)[A-Za-z_$][\w$]*\s*:(?!:)/g, '$1').match(/(?<![\w.$])[A-Za-z_$][\w$]*/g) || []);
const taken = new Set(topNames(body.replace(/^import .*$/gm, '')));
// 文件里已有的手写 import 也算已经有了
for (const m of body.matchAll(/^import \{([^}]+)\} from/gm)) m[1].split(',').forEach((x) => taken.add(x.trim().split(' as ').pop()));
const rel = path.relative(path.dirname(path.resolve(file)), LIB).split(path.sep).join('/');
const lines = [];
for (const r of ORDER) {
  const pick = exportsOf(r).filter((n) => used.has(n) && !taken.has(n));
  pick.forEach((n) => taken.add(n));
  if (pick.length) lines.push(`import { ${pick.join(', ')} } from '${rel}/${r}';`);
}
if (/\bM\./.test(code) && !/import \* as M\b/.test(body)) lines.push(`import * as M from '${rel}/characters/motion.js';`);
const block = [BEGIN, ...lines, END].join('\n') + '\n';
if (flag === '--print') { console.log(block); process.exit(0); }
// 放在文件开头的注释之后
const head = body.match(/^(\/\/.*\n)*/)[0];
fs.writeFileSync(file, head + block + body.slice(head.length));
console.log(`已写入 ${lines.length} 行 import → ${file}`);
