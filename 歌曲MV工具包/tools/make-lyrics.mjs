// 把逐字时刻写成作品用的歌词模块 lyrics.js（给 lib/lyrics/track.js 的 lyricsTrack 用）
//   node tools/make-lyrics.mjs <align.json> <作品文件夹/lyrics.js> [--keep-all]
// 输入可以是：
//   - align-lyrics.py 的输出（带 --offset 时用每句的 film，成片时间；没有 film 就用 ts）
//   - 自己写的 JSON：{ "lines": [{ "text": "…", "ts": [每个字的成片时刻], "breaks": [可选：第几个字开始是新乐句] }] }
// lyrics.js 里存的是“人声唱到这个字”的时刻；字卡提前多少（默认 0.3 秒）在 mv.js 的 lyricsTrack 里调，不改这里
// 截取范围前面那句（第一个字在成片 0 秒之前）会自动丢掉；想保留加 --keep-all
// breaks（歌词里空格的位置）会带进 lyrics.js，字卡按乐句自动分行
// 命中率低于 50% 的句子（rate < 0.5）会在注释里标“要人工核对”
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const keepAll = args.includes('--keep-all');
const [src, out] = args.filter((a) => !a.startsWith('--'));
if (!src || !out) { console.error('用法：node tools/make-lyrics.mjs <align.json> <作品文件夹/lyrics.js> [--keep-all]'); process.exit(1); }
const a = JSON.parse(fs.readFileSync(src, 'utf8'));
const all = (a.lines || a).map((l) => {
  const ts = l.film || l.ts;
  const n = [...l.text].length;
  if (!ts || ts.length !== n) throw new Error(`“${l.text}”有 ${n} 个字，但时刻有 ${ts ? ts.length : 0} 个`);
  return { text: l.text, ts: ts.map((x) => +(+x).toFixed(2)), breaks: l.breaks || [], rate: l.rate, film: !!l.film };
});
const dropped = keepAll ? [] : all.filter((l) => l.film && l.ts[0] < 0);
const lines = all.filter((l) => !dropped.includes(l));
const body = lines.map((l) => {
  const flag = l.rate != null && l.rate < 0.5 ? '  // 要人工核对：识别命中率 ' + Math.round(l.rate * 100) + '%' : '';
  const br = l.breaks.length ? `, breaks: [${l.breaks.join(', ')}]` : '';
  return `  { text: ${JSON.stringify(l.text)}, ts: [${l.ts.join(', ')}]${br} },${flag}`;
}).join('\n');
const head = `// 由 tools/make-lyrics.mjs 从 ${path.basename(src)} 生成：每个字的人声时刻（成片时间，秒）；breaks 是乐句断点（第几个字开始是新的一行）。重新对齐后再生成一次，不要手改\n`;
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, head + 'export const LINES = [\n' + body + '\n];\n');
for (const l of dropped) console.log(`丢掉（在成片 0 秒之前）：${l.text}  ${l.ts[0].toFixed(2)}`);
lines.forEach((l, i) => console.log(`L${i + 1}  ${l.ts[0].toFixed(2)}–${l.ts[l.ts.length - 1].toFixed(2)}  ${l.text}${l.breaks.length ? '  断点 ' + l.breaks.join(',') : ''}${l.rate != null && l.rate < 0.5 ? '  ← 要人工核对' : ''}`));
console.log('\n写好 ' + path.resolve(out));
