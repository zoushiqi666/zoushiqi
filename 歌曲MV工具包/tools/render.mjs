// 渲染一个作品文件夹（里面有 index.jsx 和 mv.js）：
//   node tools/render.mjs <作品文件夹> look <秒> [秒…] [--id 合成] [--out 文件夹]   导出单帧 PNG（默认 <作品>/_look/）
//   node tools/render.mjs <作品文件夹> render <输出.mp4> [--id 合成] [--music 原曲]  导出 MP4
//   node tools/render.mjs <作品文件夹> still <输出.png> [--id 合成] [--frame 帧]      导出一张图（比如封面）
//   --concurrency N          render 时同时渲染几帧（默认 4）
//   --gl angle|swangle|none  画布用显卡加速（默认 angle = 显卡；没有独立显卡或画面异常时用 swangle 软件模拟，none 用 Chrome 默认）
//   --range 起-止           render 只渲染成片这一段（秒），试速度、出局部草稿用
//   --props '{"k":"v"}'      额外传给作品的参数（作品 index.jsx 里 getInputProps() 读）
// 带音乐的合成会用到 <作品>/public/music.wav：按 mv.js 里的 MUSIC（或 --music）从原曲裁出来，头尾淡入淡出
// 依赖：工具包自己的 node_modules，或本机配置里共用的那份 Remotion（见 node tools/setup.mjs）
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { KIT, useDeps, webpackOverride } from './_env.mjs';

const die = (m) => { console.error(m); process.exit(1); };
const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv.splice(i, 2)[1] : undefined; };
const ID = opt('--id'), FRAME = opt('--frame');
const OUT = opt('--out'), MUSIC_ARG = opt('--music'), CONC = opt('--concurrency'), PROPS = opt('--props'), GL = opt('--gl') || 'angle', RANGE = opt('--range');
const [work, cmd, ...rest] = argv;
if (!work || !['look', 'render', 'still'].includes(cmd)) die('用法：node tools/render.mjs <作品文件夹> look <秒…> | render <输出.mp4> | still <输出.png>  [--id 合成] [--music 原曲] [--out 文件夹]');
// 先把所有路径换成绝对路径（下面 useDeps 会切换当前目录）
const WORK = path.resolve(work);
const OUT_DIR = OUT ? path.resolve(OUT) : path.join(WORK, '_look');
const OUT_FILE = rest[0] && cmd !== 'look' ? path.resolve(rest[0]) : null;
const MUSIC_FILE = MUSIC_ARG ? path.resolve(MUSIC_ARG) : null;
const entry = path.join(WORK, 'index.jsx');
if (!fs.existsSync(entry)) die('作品文件夹里没有 index.jsx：' + WORK);
const pub = path.join(WORK, 'public');
fs.mkdirSync(pub, { recursive: true });

const deps = useDeps();
const require = deps.require;

// 裁音乐（只在 render 时做）：用 Remotion 自带的 ffmpeg
const ffmpeg = () => {
  const pkg = { win32: '@remotion/compositor-win32-x64-msvc', darwin: process.arch === 'arm64' ? '@remotion/compositor-darwin-arm64' : '@remotion/compositor-darwin-x64', linux: process.arch === 'arm64' ? '@remotion/compositor-linux-arm64-gnu' : '@remotion/compositor-linux-x64-gnu' }[process.platform];
  const dir = path.dirname(require.resolve(pkg + '/package.json', { paths: [path.dirname(require.resolve('@remotion/renderer'))] }));
  return path.join(dir, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg');
};
if (cmd === 'render') {
  const { MUSIC = {}, DURATION } = await import(pathToFileURL(path.join(WORK, 'mv.js')).href);
  const file = MUSIC_FILE || (MUSIC.file ? path.resolve(WORK, MUSIC.file) : null);
  if (file) {
    if (!fs.existsSync(file)) die('找不到原曲：' + file);
    const vol = `volume='min(1,t/${MUSIC.fadeIn ?? 0.3})*max(0,min(1,(${DURATION}-t)/${MUSIC.fadeOut ?? 0.3}))':eval=frame`;
    const ff = spawnSync(ffmpeg(), ['-hide_banner', '-y', '-ss', String(MUSIC.start ?? 0), '-t', String(DURATION), '-i', file, '-vn', '-af', vol, '-ar', '48000', '-c:a', 'pcm_s16le', path.join(pub, 'music.wav')], { encoding: 'utf8' });
    if (ff.status !== 0) die(ff.stderr);
    console.log('已裁好音乐：public/music.wav');
  }
}

const { bundle } = require('@remotion/bundler');
const { selectComposition, renderStill, renderMedia, getCompositions } = require('@remotion/renderer');
const serveUrl = await bundle({
  entryPoint: entry, publicDir: pub, rootDir: deps.home,
  webpackOverride: webpackOverride(deps),
});
const onBrowserLog = (l) => { if (l.type === 'error') console.error('[页面]', l.text); };
const inputProps = PROPS ? JSON.parse(PROPS) : {};
const chromiumOptions = GL === 'none' ? {} : { gl: GL };
console.log('画布加速：' + (GL === 'none' ? 'Chrome 默认' : GL));
const comps = await getCompositions(serveUrl, { inputProps, chromiumOptions });
const pickId = (want) => ID || comps.find((c) => want(c.id))?.id || comps[0].id;

if (cmd === 'look') {
  const id = pickId((x) => x.endsWith('-silent'));
  const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const s of rest.map(Number)) {
    const frame = Math.min(composition.durationInFrames - 1, Math.max(0, Math.round(s * composition.fps)));
    const output = path.join(OUT_DIR, `${id}-${s}.png`);
    await renderStill({ serveUrl, composition, frame, output, onBrowserLog, inputProps, chromiumOptions });
    console.log(output);
  }
} else if (cmd === 'still') {
  const id = pickId((x) => x.endsWith('-cover'));
  const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions });
  const output = OUT_FILE || path.join(WORK, `${id}.png`);
  await renderStill({ serveUrl, composition, frame: Number(FRAME || 0), output, onBrowserLog, inputProps, chromiumOptions });
  console.log(output);
} else {
  const id = pickId((x) => !x.endsWith('-silent') && !x.endsWith('-cover'));
  const composition = await selectComposition({ serveUrl, id, inputProps, chromiumOptions });
  const out = OUT_FILE || path.join(WORK, `${id}.mp4`);
  let last = -1;
  const t0 = Date.now();
  await renderMedia({
    serveUrl, composition, inputProps, chromiumOptions, codec: 'h264',
    ...(RANGE ? { frameRange: RANGE.split('-').map((x, i) => Math.min(composition.durationInFrames - 1, Math.round(Number(x) * composition.fps) - i)) } : {}), outputLocation: out, concurrency: Number(CONC || 4), crf: 18, audioBitrate: '320k', onBrowserLog,
    onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p > last) { last = p; console.log(`${id} 渲染 ${p * 10}%`); } },
  });
  console.log(`完成：${out}（渲染本身用时 ${((Date.now() - t0) / 1000).toFixed(1)} 秒，不含打包）`);
}
