// 批量改时间：按一张替换表，把代码里的时刻成批改掉（比如整体卡到节拍网格上）。每一条都必须命中，否则报错、一个字都不改
//   node tools/retime.cjs <代码文件> <替换表.json> [--dry]
// 替换表：[["旧片段", "新片段", "备注（可选）"], ...]，按原样查找替换（不是正则），每条只替换第一处
//   例：[["const land = 8.8,", "const land = 8.64,", "S03 星星落地卡到强拍 8.64"],
//        ["{ from: 7.95, to: 8.2,", "{ from: 7.99, to: 8.21,", "下推转场卡拍"]]
// 片段要带上一点上下文（变量名、括号），保证只命中想改的那一处
// --dry 只检查、列出要改的，不写文件；改完会在同目录留一份 <文件>.bak
const fs = require('fs');
const [file, table, flag] = process.argv.slice(2);
if (!file || !table) { console.error('用法：node tools/retime.cjs <代码文件> <替换表.json> [--dry]'); process.exit(1); }
let s = fs.readFileSync(file, 'utf8');
const rows = JSON.parse(fs.readFileSync(table, 'utf8'));
const miss = [];
for (const [a, b, note] of rows) {
  const n = s.split(a).length - 1;
  if (n === 0) { miss.push(a); continue; }
  console.log(`${n > 1 ? '⚠ 命中 ' + n + ' 处，只改第一处  ' : ''}${note ? note + '：' : ''}${a.slice(0, 60)} → ${b.slice(0, 60)}`);
  s = s.replace(a, b);
}
if (miss.length) { console.error('\n没找到下面这些片段，文件没有改动：\n' + miss.map((m) => '  ' + m.slice(0, 100)).join('\n')); process.exit(1); }
if (flag === '--dry') { console.log(`\n检查通过，共 ${rows.length} 条（--dry 未写入）`); process.exit(0); }
fs.copyFileSync(file, file + '.bak');
fs.writeFileSync(file, s);
console.log(`\n已改 ${rows.length} 条，原文件备份为 ${file}.bak`);
