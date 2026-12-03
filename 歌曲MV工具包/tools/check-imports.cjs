// 检查积木库 lib 和你的作品文件：每个文件里用到的、别的模块导出的名字，有没有 import 或本地声明
//   node tools/check-imports.cjs [你的镜头文件…]    （不带参数只查 lib 自己）
// 函数内部只有一个字母的局部变量（a、b、s…）偶尔会被误报，看一眼对应代码即可
const fs = require('fs');
const path = require('path');
const KIT = path.join(__dirname, '..');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(js|jsx)$/.test(f)) files.push(p); } })(path.join(KIT, 'lib'));
files.push(...process.argv.slice(2).map((p) => path.resolve(p)));

// 一行里 “const a = 1, b = 2” 这种：只认等号右边是简单值（没有括号、逗号）的情况
const flat = (h) => { h = h.replace(/'[^'\n]*'|`[^`]*`/g, "''"); let p; do { p = h; h = h.replace(/\([^()]*\)|\[[^\[\]]*\]|\{[^{}]*\}/g, '0'); } while (h !== p); return h; };
const multiNames = (line) => {
  const out = [];
  const m = line.match(/^(?:export )?(?:const|let|var) (.*)$/);
  if (!m) return out;
  for (const part of flat(m[1]).split(/,\s*(?=[A-Za-z0-9_]+\s*=)/)) {
    const n = part.match(/^([A-Za-z0-9_]+)\s*=/);
    if (n) out.push(n[1]);
  }
  return out;
};
const exportsOf = {};
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  const names = new Set();
  for (const line of s.split('\n')) {
    let m;
    if ((m = line.match(/^export function ([A-Za-z0-9_]+)/))) names.add(m[1]);
    else if (/^export (const|let) /.test(line)) multiNames(line).forEach((n) => names.add(n));
    else if ((m = line.match(/^export \{([^}]+)\} from/))) m[1].split(',').forEach((x) => names.add(x.trim().split(' as ').pop()));
  }
  exportsOf[f] = names;
}
let bad = 0;
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  const code = s.split('\n').filter((l) => !/^(import|export \{)/.test(l)).join('\n')
    .replace(/\/\/.*$/gm, '').replace(/'[^'\n]*'/g, "''").replace(/`[^`]*`/g, '``');
  const local = new Set();
  for (const line of s.split('\n')) {
    let m;
    if ((m = line.match(/^(?:export )?function ([A-Za-z0-9_]+)/))) local.add(m[1]);
    if (/^(?:export )?(const|let|var) /.test(line)) multiNames(line).forEach((n) => local.add(n));
    if ((m = line.match(/^import \{([^}]+)\} from/))) m[1].split(',').forEach((x) => local.add(x.trim().split(' as ').pop()));
    if ((m = line.match(/^import \* as ([A-Za-z0-9_]+)/))) local.add(m[1]);
  }
  // 局部变量 / 参数也算声明过（函数内部的同名变量不会报）
  for (const m of code.matchAll(/(?:const|let|var)\s+([A-Za-z0-9_]+)/g)) local.add(m[1]);
  for (const m of code.matchAll(/(?:const|let|var)\s*[{[]([^}\]]*)[}\]]/g)) m[1].split(/[,\s]+/).forEach((x) => { const n = x.split(':').pop().split('=')[0].trim(); if (n) local.add(n); });
  for (const m of code.matchAll(/function\s*[A-Za-z0-9_]*\s*\(([^)]*)\)/g)) m[1].split(/[,={}\[\]\s.]+/).forEach((x) => x && local.add(x));
  for (const m of code.matchAll(/\(([^()]*)\)\s*=>/g)) m[1].split(/[,={}\[\]\s.]+/).forEach((x) => x && local.add(x));
  for (const m of code.matchAll(/(?<![\w.])([A-Za-z0-9_]+)\s*=>/g)) local.add(m[1]);
  for (const m of code.matchAll(/,\s*([A-Za-z0-9_]+)\s*=(?![=>])/g)) local.add(m[1]); // const a = 1, b = 2 里的 b
  // 对象的键（{ bow: 1 }）不算用到
  const used = new Set(code.replace(/([{,]\s*)[A-Za-z_$][\w$]*\s*:(?!:)/g, '$1').match(/(?<![.\w])[A-Za-z_][A-Za-z0-9_]*/g) || []);
  const missing = [];
  for (const [g, names] of Object.entries(exportsOf)) {
    if (g === f) continue;
    for (const n of names) if (used.has(n) && !local.has(n)) missing.push(`${n}（在 ${path.relative(KIT, g)}）`);
  }
  if (missing.length) { bad++; console.log(path.relative(KIT, f) + ' 缺少：\n   ' + [...new Set(missing)].join('\n   ')); }
}
console.log(bad ? `共 ${bad} 个文件有缺失` : '全部导入齐全');
