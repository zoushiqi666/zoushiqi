// 新建一个作品文件夹：复制 templates/作品骨架（mv.js、shots.js、lyrics.js、index.jsx、数据/music.js 占位），把 import 路径指向本工具包的 lib
//   node tools/new-work.mjs <新作品文件夹>
// 建好后先渲染两帧确认能跑：node tools/render.mjs <新作品文件夹> look 1 5
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dst = process.argv[2];
if (!dst) { console.error('用法：node tools/new-work.mjs <新作品文件夹>'); process.exit(1); }
const D = path.resolve(dst);
fs.mkdirSync(D, { recursive: true });
let lib = path.relative(D, path.join(KIT, 'lib')).split(path.sep).join('/');
if (!lib.startsWith('.')) lib = './' + lib;
if (/^[A-Za-z]:/.test(lib)) { console.error('作品文件夹和工具包不在同一个磁盘上，请把作品放到和工具包同一个盘'); process.exit(1); }
fs.mkdirSync(path.join(D, '数据'), { recursive: true });
for (const f of ['mv.js', 'shots.js', 'lyrics.js', 'index.jsx', '数据/music.js']) {
  const out = path.join(D, f);
  if (fs.existsSync(out)) { console.log('已存在，跳过：' + out); continue; }
  fs.writeFileSync(out, fs.readFileSync(path.join(KIT, 'templates', '作品骨架', f), 'utf8').replaceAll('__LIB__', lib));
  console.log('写好 ' + out);
}
console.log(`\n下一步：node "${path.join(KIT, 'tools', 'render.mjs')}" "${D}" look 1 5`);
