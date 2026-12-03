// 环境自检（只检查，不安装任何东西）：等同于 node tools/setup.mjs --check
//   node tools/doctor.mjs            加 --search 会在常见位置查找电脑上已经装好的 Remotion
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const setup = path.join(path.dirname(fileURLToPath(import.meta.url)), 'setup.mjs');
const r = spawnSync(process.execPath, [setup, '--check', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status ?? 1);
