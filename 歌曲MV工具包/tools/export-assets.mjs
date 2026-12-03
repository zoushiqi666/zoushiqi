// 导出示例图片素材（可选）：按 tools/asset-export/list.js 的清单，用代码积木把场景背景、道具、小白与朵角色组合渲染成 PNG
//   node tools/export-assets.mjs [--out 输出文件夹] [只导出 id 里含这段文字的，比如 scene 或 prop-jar]
// 默认输出到 assets/示例素材-小白与朵/（这些图片不会被打包进分享版）
// 场景背景按原尺寸保存；道具和角色组合是透明底，导出后自动裁掉四周空白、缩到长边 1024；全部做无损压缩
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { KIT, useDeps, pythonCommand, webpackOverride } from './_env.mjs';

const argv = process.argv.slice(2);
const oi = argv.indexOf('--out');
const OUT = path.resolve(oi >= 0 ? argv.splice(oi, 2)[1] : path.join(KIT, 'assets', '示例素材-小白与朵'));
const only = argv[0] || '';
const { ASSETS } = await import(new URL('./asset-export/list.js', import.meta.url).href);
const files = Object.fromEntries(ASSETS.map(([id, file]) => [id, file]));

const deps = useDeps();
const { bundle } = deps.require('@remotion/bundler');
const { getCompositions, renderStill } = deps.require('@remotion/renderer');
const serveUrl = await bundle({
  entryPoint: path.join(KIT, 'tools', 'asset-export', 'index.jsx'), rootDir: deps.home,
  webpackOverride: webpackOverride(deps),
});
const comps = (await getCompositions(serveUrl)).filter((c) => c.id.includes(only));
const toTrim = [], toPack = [];
for (const composition of comps) {
  const out = path.join(OUT, files[composition.id]);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await renderStill({ serveUrl, composition, frame: 0, output: out, imageFormat: 'png', onBrowserLog: (l) => { if (l.type === 'error') console.error('[页面]', l.text); } });
  (composition.id.startsWith('scene-') ? toPack : toTrim).push(out);
  console.log(files[composition.id]);
}
// 道具 / 角色：裁边 + 缩到长边 1024 + 无损压缩；场景背景：只做无损压缩
const py = pythonCommand();
for (const [size, list] of [['1024', toTrim], ['0', toPack]]) {
  if (!list.length) continue;
  if (!py) { console.error('没有能用的 Python，跳过裁边和压缩（运行 node tools/setup.mjs 检查）'); break; }
  const r = spawnSync(py[0], [...py[1], path.join(KIT, 'tools', 'trim.py'), size, ...list], { stdio: 'inherit', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  if (r.status !== 0) console.error('裁边 / 压缩失败，可以单独运行 node tools/py.mjs trim.py');
}
console.log(`共导出 ${comps.length} 张 → ${OUT}`);
