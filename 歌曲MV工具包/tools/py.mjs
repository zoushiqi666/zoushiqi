// 运行工具包里的 Python 脚本：自动用电脑上已有的 Python（装了 numpy、pillow 的），没有就用 uv
//   node tools/py.mjs <脚本名.py> [参数…]        例：node tools/py.mjs frames.py 参考.mp4 帧/ --every 0.5
// 用哪个 Python 记在 local-env.json（运行 node tools/setup.mjs 时确定）；没有记录时现场自动选
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT, pythonCommand } from './_env.mjs';

const [script, ...args] = process.argv.slice(2);
if (!script) { console.error('用法：node tools/py.mjs <脚本名.py> [参数…]'); process.exit(1); }
const file = fs.existsSync(path.join(KIT, 'tools', script)) ? path.join(KIT, 'tools', script) : path.resolve(script);
if (!fs.existsSync(file)) { console.error('找不到脚本：' + script); process.exit(1); }
const cmd = pythonCommand();
if (!cmd) {
  console.error('这台电脑上没有能用的 Python（需要 3.9 以上，并装有 numpy、pillow），也没有 uv。\n请运行 node tools/setup.mjs 检查并补装（会先问你）。');
  process.exit(1);
}
const r = spawnSync(cmd[0], [...cmd[1], file, ...args], { stdio: 'inherit', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
process.exit(r.status ?? 1);
