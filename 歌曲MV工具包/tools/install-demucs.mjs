// 安装音乐分轨用的 Demucs（可选功能，只有 tools/music-map.py 用得到；没装时 music-map 用频段近似，名字不变、精度差一些）：
//   node tools/install-demucs.mjs        （也可以用 node tools/setup.mjs --install demucs）
// 会做的事，都从官方来源：
//   1. 用 uv 建一个独立的 Python 3.12 环境（PyTorch 还不支持太新的 Python，所以不用电脑上已有的 Python）
//   2. 从 PyPI 官方源装 PyTorch CPU 版 2.8 + torchaudio + demucs + numpy（装好后约 1.4GB）
//   3. 第一次分轨时 Demucs 会从它的官方地址下载 htdemucs 模型（约 80MB）
// 放在 <Remotion 所在文件夹（没有就是工具包）>/demucs-env/，位置记进 local-env.json 的 demucs 字段
// 需要先有 uv（没有就运行 node tools/setup.mjs --install uv）
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as E from './_env.mjs';

const WIN = process.platform === 'win32';
if (!E.uvVersion()) { console.error('需要先装 uv：node tools/setup.mjs --install uv'); process.exit(1); }
const home = E.readCfg().remotionHome || E.KIT;
const env = path.join(home, 'demucs-env');
const py = path.join(env, WIN ? 'Scripts/python.exe' : 'bin/python');
const run = (args) => { const r = spawnSync('uv', args, { stdio: 'inherit' }); if (r.status !== 0) process.exit(1); };
if (!fs.existsSync(py)) { console.log(`1/2 建 Python 3.12 环境 → ${env}`); run(['venv', env, '--python', '3.12']); }
else console.log('1/2 Python 环境已有：' + env);
console.log('2/2 从 PyPI 官方源安装 PyTorch（CPU）+ Demucs，约 1.4GB，需要几分钟…');
run(['pip', 'install', '--python', py, '--default-index', E.PYPI, 'torch==2.8.*', 'torchaudio==2.8.*', 'demucs', 'numpy']);
const ok = spawnSync(py, ['-c', 'import demucs, torch; print(demucs.__version__, torch.__version__)'], { encoding: 'utf8' });
if (ok.status !== 0) { console.error('装完了但导入失败：\n' + ok.stderr); process.exit(1); }
E.writeCfg({ demucs: { python: py.split(path.sep).join('/'), model: 'htdemucs' } });
console.log(`完成：Demucs ${ok.stdout.trim()}\n用法：node tools/py.mjs music-map.py <歌曲> <作品>/数据 --from 原曲起 --to 原曲止`);
