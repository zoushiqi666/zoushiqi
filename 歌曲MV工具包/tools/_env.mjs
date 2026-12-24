// 环境检测公共模块：找 Python / uv / ffmpeg / Remotion / 渲染用浏览器 / 字体 / AI 工具，读写本机配置 local-env.json
// 本机配置只记录“这台电脑用哪个 Python、共用哪份 Remotion”，打包分享时会自动去掉
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const NPM_REG = 'https://registry.npmjs.org/';
export const PYPI = 'https://pypi.org/simple';
export const PY_PKGS = { numpy: 'numpy', PIL: 'pillow', imageio_ffmpeg: 'imageio-ffmpeg' }; // 模块名 → pip 包名
const WIN = process.platform === 'win32';
const CFG = path.join(KIT, 'local-env.json');

// ---------- 本机配置 ----------
export function readCfg() { try { return JSON.parse(fs.readFileSync(CFG, 'utf8')); } catch { return {}; } }
export function writeCfg(patch) { const c = { ...readCfg(), ...patch }; fs.writeFileSync(CFG, JSON.stringify(c, null, 2) + '\n'); return c; }

// ---------- 小工具 ----------
export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: opts.timeout ?? 60000, env: { ...process.env, PYTHONIOENCODING: 'utf-8', ...(opts.env || {}) }, cwd: opts.cwd });
  return { ok: r.status === 0 && !r.error, out: (r.stdout || '').trim(), err: (r.stderr || '').trim(), status: r.status };
}
export function which(cmd) {
  const r = WIN ? run('where', [cmd]) : run('sh', ['-c', `command -v ${cmd}`]);
  if (!r.ok) return null;
  const hit = r.out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  return hit.find((p) => !/WindowsApps/i.test(p)) || null; // Windows 应用商店的 python 占位程序不算
}
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// ---------- Node ----------
export const nodeMajor = () => Number(process.versions.node.split('.')[0]);

// ---------- Python ----------
const PY_PROBE = "import json,sys,importlib.util as u;print(json.dumps({'v':list(sys.version_info[:2]),'exe':sys.executable,'mods':{m:bool(u.find_spec(m)) for m in ['numpy','PIL','imageio_ffmpeg']}}))";
export function probePython(cmd, pre = []) {
  const r = run(cmd, [...pre, '-c', PY_PROBE], { timeout: 20000 });
  if (!r.ok) return null;
  try { const j = JSON.parse(r.out.split(/\r?\n/).pop()); return { exe: j.exe, version: j.v.join('.'), ok39: j.v[0] === 3 && j.v[1] >= 9, mods: j.mods }; } catch { return null; }
}
// 电脑上能找到的 Python（去重），按好用程度排序：依赖越全越靠前
export function findPythons() {
  const cands = [];
  const cfg = readCfg();
  if (cfg.python?.exe) cands.push([cfg.python.exe, []]);
  if (WIN) cands.push(['py', ['-3']]);
  cands.push(['python3', []], ['python', []]);
  const seen = new Set(), out = [];
  for (const [c, pre] of cands) {
    const p = probePython(c, pre);
    if (!p || seen.has(p.exe.toLowerCase())) continue;
    seen.add(p.exe.toLowerCase()); out.push(p);
  }
  const score = (p) => (p.ok39 ? 100 : 0) + Object.values(p.mods).filter(Boolean).length;
  return out.sort((a, b) => score(b) - score(a));
}
export function systemFfmpeg() { const p = which('ffmpeg'); if (!p) return null; const r = run(p, ['-hide_banner', '-version'], { timeout: 15000 }); return r.ok ? p : null; }
// 某个 Python 还缺哪些包（有系统 ffmpeg 时不强制要 imageio-ffmpeg）
export function missingPkgs(py, hasFfmpeg) {
  return Object.entries(PY_PKGS).filter(([m]) => !py.mods[m] && !(m === 'imageio_ffmpeg' && hasFfmpeg)).map(([, pkg]) => pkg);
}
export function uvVersion() { if (!which('uv')) return null; const r = run('uv', ['--version']); return r.ok ? r.out : null; }
export function uvDepsCached() {
  return run('uv', ['run', '--offline', '-q', '--with', 'imageio-ffmpeg', '--with', 'numpy', '--with', 'pillow', 'python', '-I', '-c', 'import imageio_ffmpeg, numpy, PIL'], { timeout: 60000 }).ok;
}
// 运行 Python 脚本用的命令：返回 [程序, 前置参数]；按本机配置，没有配置时自动选（有能用的 Python 就用，否则用 uv）
export function pythonCommand() {
  const cfg = readCfg();
  if (cfg.python?.mode === 'system' && cfg.python.exe && fs.existsSync(cfg.python.exe)) return [cfg.python.exe, ['-I']];
  if (cfg.python?.mode === 'uv' && which('uv')) return ['uv', ['run', '-q', '--default-index', PYPI, '--with', 'imageio-ffmpeg', '--with', 'numpy', '--with', 'pillow', 'python', '-I']];
  const ff = !!systemFfmpeg();
  const py = findPythons().find((p) => p.ok39 && missingPkgs(p, ff).length === 0);
  if (py) return [py.exe, ['-I']];
  if (which('uv')) return ['uv', ['run', '-q', '--default-index', PYPI, '--with', 'imageio-ffmpeg', '--with', 'numpy', '--with', 'pillow', 'python', '-I']];
  return null;
}

// ---------- Remotion ----------
// 检查某个文件夹里的依赖版本是否和工具包要求的一致；返回不一致的项（空数组 = 可以用）
export function checkDeps(home) {
  const want = readJson(path.join(KIT, 'package.json'))?.dependencies || {};
  const bad = [];
  for (const [name, ver] of Object.entries(want)) {
    const have = readJson(path.join(home, 'node_modules', name, 'package.json'))?.version;
    if (have !== ver) bad.push(`${name} 需要 ${ver}，${have ? '这里是 ' + have : '这里没有'}`);
  }
  return bad;
}
// 现在用哪份 Remotion：工具包自己的 → 本机配置里共用的 → 都没有
export function findDeps() {
  if (!checkDeps(KIT).length) return { home: KIT, shared: false };
  const h = readCfg().remotionHome;
  if (h && !checkDeps(h).length) return { home: h, shared: true };
  return { home: null, shared: false, problem: h ? `本机配置里共用的 ${h} 已经不能用了：${checkDeps(h).join('；')}` : '还没有装 Remotion 依赖' };
}
export const hasBrowser = (home) => !!home && fs.existsSync(path.join(home, 'node_modules', '.remotion', 'chrome-headless-shell'));
// 在常见位置快速找电脑上已经装好的 Remotion（各磁盘根目录往下 3 层、用户文件夹往下 4 层、全局 npm），最多找 20 秒
export function searchRemotion({ seconds = 20 } = {}) {
  const t0 = Date.now(), found = new Map();
  const SKIP = new Set(['windows', 'program files', 'program files (x86)', 'programdata', '$recycle.bin', 'system volume information', 'appdata', 'library', 'applications', 'proc', 'sys', 'dev', 'usr', 'bin', 'etc', 'private', 'system']);
  const check = (dir) => {
    const f = path.join(dir, 'node_modules', 'remotion', 'package.json');
    if (fs.existsSync(f) && path.resolve(dir) !== KIT) found.set(path.resolve(dir), checkDeps(dir));
  };
  const walk = (dir, depth) => {
    if (Date.now() - t0 > seconds * 1000) return;
    check(dir);
    if (depth <= 0) return;
    let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (!e.isDirectory() || e.isSymbolicLink()) continue;
      const n = e.name.toLowerCase();
      if (n.startsWith('.') || n === 'node_modules' || SKIP.has(n)) continue;
      walk(path.join(dir, e.name), depth - 1);
    }
  };
  const g = run(WIN ? 'npm.cmd' : 'npm', ['root', '-g'], { timeout: 15000 });
  if (g.ok && g.out) check(path.dirname(g.out));
  walk(os.homedir(), 4);
  if (WIN) for (const L of 'CDEFGHIJKLMNOPQRSTUVWXYZ') { const r = `${L}:\\`; if (fs.existsSync(r)) walk(r, 3); }
  else for (const r of ['/opt', '/srv', '/Volumes']) if (fs.existsSync(r)) walk(r, 3);
  return { timedOut: Date.now() - t0 > seconds * 1000, list: [...found].map(([dir, bad]) => ({ dir, usable: !bad.length, bad, browser: hasBrowser(dir) })) };
}
// 渲染类脚本用：拿到依赖的 require 和给 webpack 的 node_modules 路径，并把当前目录切到依赖所在处
// （Remotion 按当前目录找渲染用的浏览器 node_modules/.remotion，共用时就能用上那边已经下载好的浏览器）
// 注意：调用之前先把命令行里的相对路径都换成绝对路径
export function useDeps() {
  const d = findDeps();
  if (!d.home) {
    console.error(d.problem + '\n请先运行一键安装（Windows 双击 安装.bat；Mac / Linux：bash 安装.sh），或运行 node tools/setup.mjs。');
    process.exit(1);
  }
  if (d.shared) console.log(`（共用 ${d.home} 里已经装好的 Remotion）`);
  process.chdir(d.home);
  return { ...d, require: createRequire(path.join(d.home, 'noop.js')), modules: path.join(d.home, 'node_modules') };
}

// 给 Remotion 打包用的 webpack 设置：从所用依赖里找包
// （打包时 rootDir 要传 deps.home：Remotion 把打包缓存放在 rootDir 的 node_modules/.cache 里，这样不会弄脏工具包）
export function webpackOverride(deps) {
  return (c) => ({ ...c, resolve: { ...c.resolve, modules: [deps.modules, 'node_modules'] } });
}

// ---------- 字体 ----------
export function fonts() {
  const dirs = WIN ? ['C:/Windows/Fonts', path.join(os.homedir(), 'AppData/Local/Microsoft/Windows/Fonts')] : process.platform === 'darwin' ? ['/System/Library/Fonts', '/Library/Fonts', path.join(os.homedir(), 'Library/Fonts')] : ['/usr/share/fonts', '/usr/local/share/fonts', path.join(os.homedir(), '.fonts'), path.join(os.homedir(), '.local/share/fonts')];
  const names = dirs.flatMap((d) => { try { return fs.readdirSync(d, { recursive: true }).map(String); } catch { return []; } }).join('\n').toLowerCase();
  const mac = process.platform === 'darwin';
  return { song: mac || /simsun|songti|notoserifcjk|noto serif cjk|notosanscjk|sourcehanserif|source-han-serif/.test(names), kai: mac || /simkai|kaiti|stkaiti|lxgw/.test(names) };
}

// ---------- AI 工具 ----------
export function aiTools() {
  const home = os.homedir();
  const has = (cmd, dir) => !!which(cmd) || (dir && fs.existsSync(path.join(home, dir)));
  return { 'Claude Code': has('claude', '.claude'), Codex: has('codex', '.codex'), 'Gemini CLI': has('gemini', '.gemini'), Cursor: has('cursor', '.cursor'), Trae: has('trae', '.trae') };
}
export const SKILLS = ['song-mv'];
export const OLD_SKILLS = ['song-mv-pipeline', 'mv-storyboard', 'mv-review-sync', 'mv-remotion-render'];
// 技能文件夹里所有文件（相对路径 → 内容），用来判断装的是不是最新版（SKILL.md 和 references 都要一致）
function skillFiles(dir) {
  const out = {};
  const walk = (d, rel) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n), r = rel ? rel + '/' + n : n; if (fs.statSync(p).isDirectory()) walk(p, r); else if (n !== 'kit-path.txt') out[r] = fs.readFileSync(p, 'utf8'); } };
  walk(dir, '');
  return out;
}
export function skillsState() {
  const dst = path.join(os.homedir(), '.claude', 'skills');
  const res = SKILLS.map((s) => {
    const d = path.join(dst, s);
    if (!fs.existsSync(path.join(d, 'SKILL.md'))) return [s, '未安装'];
    const a = skillFiles(d), b = skillFiles(path.join(KIT, 'skills', s));
    const same = Object.keys(a).length === Object.keys(b).length && Object.keys(b).every((k) => a[k] === b[k]);
    if (!same) return [s, '不是最新版'];
    let p = ''; try { p = fs.readFileSync(path.join(d, 'kit-path.txt'), 'utf8').trim(); } catch {}
    return p === KIT ? [s, 'ok'] : [s, '记录的工具包位置不对'];
  });
  // 旧版工具包装的 4 个技能（已合并进 song-mv）还在的话，提示重新安装时顺手移除
  for (const s of OLD_SKILLS) if (fs.existsSync(path.join(dst, s, 'kit-path.txt'))) res.push([s, '旧版技能，已合并进 song-mv，重新安装时会移除']);
  return res;
}
