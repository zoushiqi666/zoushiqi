// 歌曲MV工具包 · 检查与安装（跨平台；一键安装 安装.bat / 安装.sh 装好 Node 后会运行它）
// 先查电脑上已经有什么、能不能共用；缺的再说明“装什么、做什么用、从哪下（官方渠道）、多大”，问你同意后才装。
//
//   node tools/setup.mjs                    逐项检查，缺的会问你要不要装（需要在终端里运行）
//   node tools/setup.mjs --check            只检查，不装任何东西
//   node tools/setup.mjs --check --search   只检查，并在常见位置找电脑上已经装好的 Remotion
//   node tools/setup.mjs --json [--search]  只检查，输出 JSON（给 AI 助手读）
// 给 AI 助手用的单项操作（必须先问过用户、得到同意再运行）：
//   --use-python <python 路径 | uv>         记下用哪个 Python 运行脚本
//   --use-remotion <文件夹>                 共用这个文件夹里已经装好的 Remotion（版本必须一致）
//   --install python-deps | uv | remotion | browser | skills | whisper（可选：逐字对齐歌词，约 1.6GB，可加 --model small）| demucs（可选：音乐分轨，约 1.4GB，要先有 uv）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import * as E from './_env.mjs';

const WIN = process.platform === 'win32';
const argv = process.argv.slice(2);
const flag = (f) => argv.includes(f);
const opt = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };
const JSON_OUT = flag('--json'), CHECK = flag('--check') || JSON_OUT, SEARCH = flag('--search');
// 只用官方下载源：清掉本次运行里可能设置过的镜像地址（只影响这一次运行，不改电脑上的设置）
for (const v of ['UV_INDEX_URL', 'UV_DEFAULT_INDEX', 'UV_EXTRA_INDEX_URL', 'UV_PYTHON_INSTALL_MIRROR', 'NPM_CONFIG_REGISTRY', 'npm_config_registry', 'PIP_INDEX_URL', 'PIP_EXTRA_INDEX_URL']) delete process.env[v];
process.env.PATH = [path.join(os.homedir(), '.local', 'bin'), path.join(os.homedir(), '.cargo', 'bin'), process.env.PATH].join(path.delimiter);

const log = (...a) => { if (!JSON_OUT) console.log(...a); };
const C = { g: (s) => `\x1b[32m${s}\x1b[0m`, y: (s) => `\x1b[33m${s}\x1b[0m`, c: (s) => `\x1b[36m${s}\x1b[0m` };
const title = (s) => log('\n' + C.c(`== ${s} ==`));
const ok = (s) => log('  ' + C.g('[已有]') + ' ' + s);
const miss = (s) => log('  ' + C.y('[缺少]') + ' ' + s);
const info = (s) => log('         ' + s);
const skipped = [];
let rl = null;
async function ask(what) {
  if (CHECK) { info('（只检查，不安装）'); return false; }
  if (!process.stdin.isTTY) { info('（没有键盘输入，先跳过：请在终端里运行，或由 AI 助手问过你之后用 --install 安装）'); return false; }
  rl ??= readline.createInterface({ input: process.stdin, output: process.stdout });
  for (let i = 0; i < 10; i++) {
    const a = (await rl.question(`  ${what} 要安装吗？输入 Y 安装 / N 跳过：`)).trim();
    if (/^[Yy]/.test(a)) return true;
    if (/^[Nn]/.test(a)) return false;
  }
  return false;
}
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { stdio: 'inherit', shell: false, cwd: opts.cwd ?? E.KIT, env: process.env }).status === 0;
const NPM = WIN ? 'npm.cmd' : 'npm';

// ---------- 单项安装（交互模式和 --install 共用） ----------
const INSTALL = {
  uv: () => WIN ? sh('powershell', ['-NoProfile', '-ExecutionPolicy', 'ByPass', '-c', 'irm https://astral.sh/uv/install.ps1 | iex']) : sh('sh', ['-c', 'curl -LsSf https://astral.sh/uv/install.sh | sh']),
  'python-deps': (py, pkgs) => {
    if (!py) { console.error('没有找到 Python'); return false; }
    const good = sh(py.exe, ['-m', 'pip', 'install', '--index-url', E.PYPI, ...pkgs]);
    if (!good) info('pip 安装失败（有的系统不允许往自带的 Python 里装包）。可以改用 uv：node tools/setup.mjs --install uv');
    return good;
  },
  remotion: () => sh(WIN ? 'cmd' : NPM, WIN ? ['/c', 'npm', 'install', `--registry=${E.NPM_REG}`] : ['install', `--registry=${E.NPM_REG}`]),
  browser: () => sh(process.execPath, [path.join(E.KIT, 'tools', 'ensure-browser.mjs')]),
  skills: () => sh(process.execPath, [path.join(E.KIT, 'tools', 'install-skills.mjs')]),
  // 可选：逐字对齐歌词用的语音识别（whisper.cpp + 模型，默认 large-v3-turbo 约 1.6GB）；--model small 可换小模型
  whisper: () => sh(process.execPath, [path.join(E.KIT, 'tools', 'install-whisper.mjs'), ...(opt('--model') ? ['--model', opt('--model')] : [])]),
  // 可选：音乐分轨（Demucs，PyTorch CPU 版，独立的 Python 3.12 环境，约 1.4GB）；music-map.py 用它把歌拆成鼓 / 贝斯 / 人声 / 其他
  demucs: () => sh(process.execPath, [path.join(E.KIT, 'tools', 'install-demucs.mjs')]),
};

// ---------- 单项操作模式（给 AI 助手） ----------
if (opt('--use-python')) {
  const v = opt('--use-python');
  if (v === 'uv') { if (!E.uvVersion()) { console.error('没有找到 uv'); process.exit(1); } E.writeCfg({ python: { mode: 'uv' } }); console.log('已设定：Python 脚本用 uv 运行'); process.exit(0); }
  const p = E.probePython(v);
  if (!p || !p.ok39) { console.error('这个 Python 不能用（需要 3.9 以上）：' + v); process.exit(1); }
  E.writeCfg({ python: { mode: 'system', exe: p.exe } });
  const lack = E.missingPkgs(p, !!E.systemFfmpeg());
  console.log(`已设定：Python 脚本用 ${p.exe}（${p.version}）运行` + (lack.length ? `；它还缺 ${lack.join('、')}，需要补装：node tools/setup.mjs --install python-deps` : ''));
  process.exit(0);
}
if (opt('--use-remotion')) {
  const dir = path.resolve(opt('--use-remotion'));
  const bad = E.checkDeps(dir);
  if (bad.length) { console.error(`${dir} 不能共用：${bad.join('；')}`); process.exit(1); }
  E.writeCfg({ remotionHome: dir });
  console.log(`已设定：共用 ${dir} 里的 Remotion` + (E.hasBrowser(dir) ? '（渲染用浏览器也在）' : '（那里还没有渲染用浏览器，第一次渲染时会自动下载）'));
  process.exit(0);
}
if (opt('--install')) {
  const item = opt('--install');
  if (!INSTALL[item]) { console.error('可安装的项：' + Object.keys(INSTALL).join(' / ')); process.exit(1); }
  let good;
  if (item === 'python-deps') {
    const cfg = E.readCfg(), ff = !!E.systemFfmpeg();
    const py = (cfg.python?.exe && E.probePython(cfg.python.exe)) || E.findPythons().find((p) => p.ok39);
    good = INSTALL[item](py, py ? E.missingPkgs(py, ff) : []);
    if (good && py) E.writeCfg({ python: { mode: 'system', exe: py.exe } });
  } else good = INSTALL[item]();
  if (good && item === 'uv' && !E.readCfg().python) E.writeCfg({ python: { mode: 'uv' } });
  console.log(good ? `完成：${item}` : `没有成功：${item}`);
  process.exit(good ? 0 : 1);
}

// ---------- 逐项检查 ----------
const R = { kit: E.KIT };
log('歌曲MV工具包 · 环境检查' + (CHECK ? '（只检查，不安装）' : ''));
log('工具包位置：' + E.KIT);
log('每一项都先查电脑上已经有什么；已经有的直接用，缺的' + (CHECK ? '列出来' : '先问你再装（只从官方渠道下载）') + '。');

// 1. AI 工具
title('1/7 AI 助手（用来驱动这个工具包）');
R.ai = E.aiTools();
const haveAI = Object.entries(R.ai).filter(([, v]) => v).map(([k]) => k);
if (haveAI.length) ok('检测到：' + haveAI.join('、'));
else {
  info('没有检测到常见的 AI 编程工具。工具包需要一个“能在电脑上执行命令”的 AI 助手，任选一个：');
  info('Claude Code https://claude.com/claude-code ｜ Codex https://github.com/openai/codex ｜ Gemini CLI https://github.com/google-gemini/gemini-cli');
  info('Cursor https://cursor.com ｜ Trae https://www.trae.cn ｜ 通义灵码 https://lingma.aliyun.com');
  info('（这一项不影响后面的安装，可以之后再装）');
}

// 2. Node
title('2/7 Node.js（渲染动画、运行脚本，需要 22 或更新）');
R.node = { version: process.versions.node, ok: E.nodeMajor() >= 22 };
if (R.node.ok) ok('Node.js v' + process.versions.node);
else { miss(`Node.js v${process.versions.node} 太旧`); info('请到官网 https://nodejs.org/zh-cn/download 装 LTS 版（或重新运行 安装.bat / 安装.sh，它会帮你装）'); skipped.push('Node.js 升级'); }

// 3. Python
title('3/7 Python（运行抽帧、对比、测节拍、测字卡的脚本）');
const ff = E.systemFfmpeg();
const pys = E.findPythons();
const uv = E.uvVersion();
const cfgPy = E.readCfg().python;
const usable = pys.find((p) => p.ok39 && E.missingPkgs(p, !!ff).length === 0);
R.python = { found: pys.map((p) => ({ exe: p.exe, version: p.version, missing: p.ok39 ? E.missingPkgs(p, !!ff) : ['需要 Python 3.9+'] })), uv, systemFfmpeg: ff, using: null };
if (ff) info('系统里有 ffmpeg：' + ff);
for (const p of pys) info(`找到 Python ${p.version}：${p.exe}` + (p.ok39 ? (E.missingPkgs(p, !!ff).length ? `（缺 ${E.missingPkgs(p, !!ff).join('、')}）` : '（依赖齐全）') : '（版本太旧）'));
if (uv) info('找到 ' + uv);
if (cfgPy?.mode === 'system' && usable && usable.exe === cfgPy.exe) { ok(`用已有的 Python ${usable.version}（${usable.exe}）`); R.python.using = usable.exe; }
else if (cfgPy?.mode === 'uv' && uv) { ok('用 uv 运行 Python 脚本'); R.python.using = 'uv'; }
else if (usable) {
  ok(`用已有的 Python ${usable.version}（${usable.exe}），依赖齐全，不用另装`);
  R.python.using = usable.exe; if (!CHECK) E.writeCfg({ python: { mode: 'system', exe: usable.exe } });
} else if (uv) {
  ok('用 uv 运行 Python 脚本（它会自动准备 Python 和依赖）'); R.python.using = 'uv';
  if (!CHECK) E.writeCfg({ python: { mode: 'uv' } });
} else {
  const py = pys.find((p) => p.ok39);
  let done = false;
  if (py) {
    const lack = E.missingPkgs(py, !!ff);
    miss(`Python ${py.version} 缺少依赖包：${lack.join('、')}`);
    info(`将用 pip 从 PyPI 官方源（https://pypi.org ）给 ${py.exe} 补装：${lack.join('、')}，约 40～80MB`);
    info('numpy https://numpy.org ｜ Pillow https://python-pillow.github.io ｜ imageio-ffmpeg https://github.com/imageio/imageio-ffmpeg（内含 FFmpeg）');
    if (await ask('Python 依赖包')) { done = INSTALL['python-deps'](py, lack); if (done) { E.writeCfg({ python: { mode: 'system', exe: py.exe } }); ok('依赖已补齐'); R.python.using = py.exe; } }
  } else miss('没有找到能用的 Python（需要 3.9 以上）');
  if (!done) {
    info('也可以装 uv（约 20MB，官方安装脚本，官网 https://docs.astral.sh/uv/ ，GitHub https://github.com/astral-sh/uv ）：它会自动准备 Python 和依赖，不影响电脑上已有的 Python');
    if (await ask('uv')) { if (INSTALL.uv() && E.uvVersion()) { E.writeCfg({ python: { mode: 'uv' } }); ok('uv 已安装'); R.python.using = 'uv'; done = true; } }
  }
  if (!done) skipped.push('Python（拉片、对比、测节拍会用不了）');
}
if (R.python.using === 'uv' && !CHECK && !E.uvDepsCached()) {
  info('uv 第一次运行脚本时会下载 Python 和依赖（PyPI 官方源，约 80MB）。现在先下载好吗？跳过也行');
  if (await ask('Python 依赖（预先下载）')) sh('uv', ['run', '-q', '--default-index', E.PYPI, '--with', 'imageio-ffmpeg', '--with', 'numpy', '--with', 'pillow', 'python', '-I', '-c', 'print("ok")']);
}

// 可选组件（不影响基本功能，要用时 AI 助手先问你再装）
{
  const cfg = E.readCfg();
  R.optional = { whisper: !!(cfg.whisper?.exe && fs.existsSync(cfg.whisper.exe)), demucs: !!(cfg.demucs?.python && fs.existsSync(cfg.demucs.python)) };
  info('可选：逐字对齐歌词（whisper）' + (R.optional.whisper ? '已装' : '没装（要用时：node tools/setup.mjs --install whisper，约 1.6GB）'));
  info('可选：音乐分轨（Demucs）' + (R.optional.demucs ? '已装' : '没装（要用时：node tools/setup.mjs --install demucs，约 1.4GB；不装时 music-map.py 用频段近似）'));
}

// 4. Remotion
title('4/7 Remotion 动画引擎（代码出片用）');
let deps = E.findDeps();
R.remotion = { home: deps.home, shared: deps.shared, candidates: [] };
const want = JSON.parse(fs.readFileSync(path.join(E.KIT, 'package.json'), 'utf8')).dependencies;
if (deps.home) ok(deps.shared ? `共用 ${deps.home} 里已经装好的 Remotion ${want.remotion}` : `Remotion ${want.remotion}（工具包自己的 node_modules）`);
else {
  if (deps.problem) info(deps.problem);
  let found = [];
  if (!CHECK || SEARCH) {
    info('正在电脑的常见位置查找已经装好的 Remotion（各磁盘前 3 层、用户文件夹前 4 层，最多 20 秒）…');
    const s = E.searchRemotion();
    R.remotion.candidates = s.list; found = s.list;
    for (const c of found) info(`找到：${c.dir}  ` + (c.usable ? '版本一致，可以共用' + (c.browser ? '（渲染用浏览器也在）' : '') : '版本不同，不能共用：' + c.bad.join('；')));
    if (!found.length) info('没有找到' + (s.timedOut ? '（时间到了，没有搜完；装在别处的话可以手动指定：node tools/setup.mjs --use-remotion <文件夹>）' : ''));
  } else info('（加 --search 会在常见位置查找已经装好的 Remotion）');
  for (const c of found.filter((x) => x.usable)) {
    if (CHECK) { info(`可以共用 ${c.dir}，不用再下载：运行 node tools/setup.mjs 按提示选择，或 node tools/setup.mjs --use-remotion "${c.dir}"`); break; }
    info(`可以直接共用 ${c.dir} 里的依赖，不用再下载约 1GB`);
    if (await ask(`共用 ${c.dir}（不下载，只记下位置）`)) { E.writeCfg({ remotionHome: c.dir }); deps = E.findDeps(); ok('已共用 ' + c.dir); break; }
  }
  if (!deps.home) {
    miss(`Remotion ${want.remotion} + React ${want.react}`);
    info(`将从 npm 官方源 ${E.NPM_REG} 安装到工具包的 node_modules 文件夹，装好后约 1GB（随时可删）`);
    info('Remotion https://www.remotion.dev ｜ GitHub https://github.com/remotion-dev/remotion ｜ React https://react.dev');
    if (E.nodeMajor() < 22) info('（要先把 Node.js 升级到 22 以上）');
    else if (await ask('Remotion')) { if (INSTALL.remotion()) { deps = E.findDeps(); ok('Remotion 已安装'); } }
    if (!deps.home) skipped.push('Remotion（代码出片会用不了；只写提示词不受影响）');
  }
  R.remotion.home = deps.home; R.remotion.shared = deps.shared;
}

// 5. 渲染用浏览器
title('5/7 渲染用浏览器（Remotion 用它一帧帧画动画）');
R.browser = E.hasBrowser(deps.home);
if (R.browser) ok('Chrome Headless Shell' + (deps.shared ? `（在 ${deps.home}）` : ''));
else if (!deps.home) { miss('（要先有 Remotion）'); }
else {
  miss('Chrome Headless Shell');
  info('将从 Google 官方的 Chrome for Testing 下载（https://googlechromelabs.github.io/chrome-for-testing/ ），约 130MB，解压后约 300MB');
  info('跳过也行：第一次渲染时会自动下载');
  if (await ask('渲染用浏览器')) { if (INSTALL.browser()) { R.browser = true; ok('渲染用浏览器已就绪'); } }
  if (!R.browser) skipped.push('渲染用浏览器（第一次渲染时会自动下载）');
}

// 6. 字体
title('6/7 中文字体（字卡用宋体，毛笔字 / 手写字用楷体）');
R.fonts = E.fonts();
if (R.fonts.song) ok('宋体类字体'); else { miss('宋体类字体'); info('装一款中文宋体，比如 Noto CJK https://github.com/notofonts/noto-cjk 或思源宋体 https://github.com/adobe-fonts/source-han-serif'); skipped.push('宋体'); }
if (R.fonts.kai) ok('楷体类字体'); else { miss('楷体类字体'); info('装一款中文楷体，比如霞鹜文楷 https://github.com/lxgw/LxgwWenKai'); skipped.push('楷体'); }

// 7. skill / 其他 AI
title('7/7 让 AI 认得这个工具包');
if (R.ai['Claude Code']) {
  R.skills = E.skillsState();
  const bad = R.skills.filter(([, s]) => s !== 'ok');
  if (!bad.length) ok('song-mv 技能已装进 Claude Code');
  else {
    for (const [n, s] of bad) miss(`${n}（${s}）`);
    info('将把 skills 文件夹里的 song-mv 技能复制到 ' + path.join(os.homedir(), '.claude', 'skills') + '，并记下工具包位置');
    if (await ask('Claude Code 的 skill')) { if (INSTALL.skills()) ok('skill 已安装'); else skipped.push('skill'); } else skipped.push('Claude Code 的 skill');
  }
}
info('其他 AI 助手（Codex、Cursor、Trae、Gemini CLI 等）：让它先读工具包根目录的 AGENTS.md 即可，不用另外安装。');
info('第一次部署可以把《部署提示词.md》的内容发给 AI 助手。');

// ---------- 结果 ----------
if (JSON_OUT) { console.log(JSON.stringify(R, null, 2)); process.exit(0); }
log('');
if (skipped.length) { log(C.y('下面这些还没就绪：')); for (const s of skipped) log('  - ' + s); log('需要时重新运行一键安装（安装.bat / 安装.sh）或 node tools/setup.mjs 即可。'); }
else log(C.g('全部就绪！'));
log('\n下一步：在 AI 助手里打开你的作品文件夹，直接说需求。使用说明见《快速上手.md》，软件和官方链接见《软件与下载链接.md》。');
rl?.close();
