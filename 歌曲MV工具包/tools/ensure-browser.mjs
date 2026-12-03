// 预先下载渲染用的浏览器（Chrome Headless Shell，来自 Google 官方的 Chrome for Testing）
//   node tools/ensure-browser.mjs
// 不运行也行：第一次渲染时 Remotion 会自动下载。下载约 130MB，解压后约 300MB，放在所用 Remotion 的 node_modules/.remotion 里
// 已经有了就什么都不下载。说明：https://www.remotion.dev/docs/miscellaneous/chrome-headless-shell
import { useDeps } from './_env.mjs';

const { ensureBrowser } = useDeps().require('@remotion/renderer');
let last = -1;
const res = await ensureBrowser({
  onBrowserDownload: () => ({
    version: null,
    onProgress: ({ percent }) => { const p = Math.floor(percent * 10); if (p > last) { last = p; console.log(`下载浏览器 ${p * 10}%`); } },
  }),
});
console.log('渲染用浏览器已就绪', res?.type ? `（${res.type}）` : '');
