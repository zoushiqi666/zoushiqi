// 画布尺寸：所有积木都按这里的 W、H 画。默认竖屏 1080×1920；横屏在入口处调用 setStage(1920, 1080)
// 用 export let 导出，别的模块 import 进去的是“活的”绑定：setStage 之后立刻生效
export let W = 1080, H = 1920;
export function setStage(w, h) { W = w; H = h; }
