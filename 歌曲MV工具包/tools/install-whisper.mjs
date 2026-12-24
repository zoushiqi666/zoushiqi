// 安装逐字对齐用的语音识别（可选功能，只有 align-lyrics.py 用得到）：
//   node tools/install-whisper.mjs [--model large-v3-turbo | medium | small]   （也可以用 node tools/setup.mjs --install whisper）
// 会下载三样东西，都从官方来源：
//   1. npm 包 @remotion/install-whisper-cpp（npm 官方源，几百 KB，版本跟你的 Remotion 一致），装在 Remotion 所在文件夹
//   2. whisper.cpp 程序（GitHub ggerganov/whisper.cpp 官方发布；Windows 约 4MB，Mac / Linux 会用 git 拉源码再 make 编译）
//   3. 识别模型（Hugging Face ggerganov/whisper.cpp 官方仓库）：large-v3-turbo 约 1.6GB（中文歌声最好，默认）、medium 约 1.5GB、small 约 470MB
// 都放在 <Remotion 所在文件夹>/whisper-cpp/，位置记进 local-env.json 的 whisper 字段
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import * as E from './_env.mjs';

const argv = process.argv.slice(2);
const MODEL = argv.includes('--model') ? argv[argv.indexOf('--model') + 1] : 'large-v3-turbo';
const VERSION = '1.7.6'; // whisper.cpp 官方发布版本（这一版有 Windows 预编译包）
const WIN = process.platform === 'win32';

const home = E.readCfg().remotionHome || E.KIT;
const remotionPkg = path.join(home, 'node_modules', 'remotion', 'package.json');
if (!fs.existsSync(remotionPkg)) { console.error(`在 ${home} 里没找到 Remotion，先运行 node tools/setup.mjs`); process.exit(1); }
const rv = JSON.parse(fs.readFileSync(remotionPkg, 'utf8')).version;
const pkgDir = path.join(home, 'node_modules', '@remotion', 'install-whisper-cpp');
if (!fs.existsSync(pkgDir)) {
  console.log(`1/3 安装 @remotion/install-whisper-cpp@${rv}（npm 官方源）…`);
  const r = spawnSync(WIN ? 'cmd' : 'npm', [...(WIN ? ['/c', 'npm'] : []), 'install', `--registry=${E.NPM_REG}`, `@remotion/install-whisper-cpp@${rv}`], { cwd: home, stdio: 'inherit' });
  if (r.status !== 0) process.exit(1);
} else console.log('1/3 @remotion/install-whisper-cpp 已有');

const W = await import(pathToFileURL(path.join(pkgDir, 'dist', 'index.js')).href);
const TO = path.join(home, 'whisper-cpp');
// Windows 官方包解压后程序在 Release\ 下；Remotion 按 build\bin\ 判断是否已装，所以这里自己判断
const candidates = [path.join(TO, 'Release', 'whisper-cli.exe'), path.join(TO, 'build', 'bin', WIN ? 'whisper-cli.exe' : 'whisper-cli')];
let exe = candidates.find((p) => fs.existsSync(p));
if (!exe) {
  console.log(`2/3 安装 whisper.cpp ${VERSION}（GitHub 官方发布）→ ${TO}`);
  process.chdir(home);
  await W.installWhisperCpp({ version: VERSION, to: TO, printOutput: true });
  exe = candidates.find((p) => fs.existsSync(p));
  if (!exe) { console.error('whisper.cpp 装完了但没找到 whisper-cli，请检查 ' + TO); process.exit(1); }
} else console.log('2/3 whisper.cpp 已有：' + exe);

console.log(`3/3 下载模型 ${MODEL}（Hugging Face 官方仓库）…`);
let last = 0;
await W.downloadWhisperModel({ model: MODEL, folder: TO, printOutput: false, onProgress: (d, total) => { const p = Math.floor((d / total) * 10); if (p > last) { last = p; console.log(`   ${p * 10}%`); } } });
const model = path.join(TO, `ggml-${MODEL}.bin`);
if (!fs.existsSync(model)) { console.error('模型没有下载成功：' + model); process.exit(1); }
E.writeCfg({ whisper: { exe, model } });
console.log(`完成。程序：${exe}\n      模型：${model}\n用法：node tools/py.mjs align-lyrics.py <歌曲音频> <歌词.lrc> <输出.json>`);
