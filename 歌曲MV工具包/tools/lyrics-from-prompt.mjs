// 从 MV 提示词里取出逐句歌词，写成一个 JS 模块（export default [...]），给动画脚本 import
//   node tools/lyrics-from-prompt.mjs <提示词.txt> <输出.js>
// 提示词里每个镜头一行，格式是「S01｜0:00–0:03｜这一句的歌词」
import fs from 'node:fs';
import path from 'node:path';

const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('用法：node tools/lyrics-from-prompt.mjs <提示词.txt> <输出.js>'); process.exit(1); }
const res = [];
for (const line of fs.readFileSync(src, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^S(\d+)｜[^｜]*｜(.+?)\s*$/);
  if (m) res.push({ shot: Number(m[1]), text: m[2] });
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `// 由 tools/lyrics-from-prompt.mjs 生成，不要手改
export default ${JSON.stringify(res)};
`);
console.log(`取出 ${res.length} 句歌词 → ${out}`);
