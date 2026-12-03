---
name: mv-remotion-render
description: MV代码出片。按歌词 MV 的独立版提示词，用歌曲MV工具包的代码积木库（Remotion + Canvas：角色、场景、道具、特效、转场、字卡、节拍）逐镜写动画，渲染检查帧、修问题，导出带音乐的成片 MP4、封面和发布文案；也用来导出场景背景、道具、角色组合等图片素材。用户说“按提示词直接出成片”“做成视频”“改某一段动画 / 转场”“出封面”时使用。
---

# MV代码出片

`<工具包>` = 工具包所在的文件夹：Claude Code 读本 skill 文件夹里的 `kit-path.txt`；其他 AI 用 `AGENTS.md` 所在的文件夹；都找不到就问用户。积木库目录和函数见 `<工具包>/lib/说明.md`，**先读它**。

**环境**：第一次用、或者命令报“找不到”时，先运行 `node <工具包>/tools/setup.mjs --json --search`（只检查不安装，会找出电脑上已有、能共用的 Python 和 Remotion）。已有的优先用；缺软件时，先告诉用户缺什么、做什么用、官方链接、多大，问要不要装，同意后才装。做法和各项命令见 song-mv-pipeline 的“第 0.5 步”。

**素材**：工具包不带图片素材，角色设定图、歌曲、歌词、参考视频都由用户提供（清单见 `<工具包>/assets/说明.md`）；缺了必须的素材就问用户，不要自己编角色。
完整示例：`<工具包>/examples/把回忆拼好给你/`（shots.js 16 个镜头、mv.js 镜头表和转场表）。写新镜头前，先找示例里相近的镜头照着改。

## 一、新建作品
```
node <工具包>/tools/new-work.mjs <作品文件夹>      # 复制 mv.js / shots.js / index.jsx 骨架
node <工具包>/tools/render.mjs <作品文件夹> look 1 5   # 先渲染两帧，确认环境能跑
```
作品文件夹放在用户自己的项目里，并且要和工具包在同一个磁盘上。合成 id 分三个：`mv`（带音乐）、`mv-silent`（无声，检查用）、`mv-cover`（封面）。

## 二、写镜头（shots.js）
1. **常量**：
   - 节拍网格：`beatGrid(bpm, beat0)`，数值来自 mv-review-sync。
   - 歌词：`L = { l1: { text, ts: [每个字的时刻] } }`。
   - 角色大小：竖屏全景 420、中景 500；配角默认是主角的 0.45 倍。
2. **每镜一个函数** `sNN(ctx, t)`，按顺序画：
   1. 背景：`lib/scenes/presets.js`，或用 elements.js 的零件自己拼。
   2. 角色：画在 `cutout(ctx, c => …)` 里。
   3. 道具 / 特效。
   4. 字卡。
3. **时间写法**：
   - 所有动作都写成 `smooth(起, 止, t)`、`ease((t - 起) / 时长)` 这类，一律用提示词里的时刻（精确到 0.01 秒）。
   - 表情、姿势用 `exprTrack(t, [[时刻, 参数], …])`，切换处会自动过渡，不会跳变。
   - 跟拍的小动作（点头、摇摆）用 `M.beatNod`、`M.duoSway`，传入 BPM 和 beat0。
4. **镜头运动**：
   - `cam(ctx, 倍数, 焦点x, 焦点y, 屏幕x, 屏幕y, () => { … })`；推近再退回用 `pushK`。
   - 推拉都要缓入缓出，整个画面不随节拍晃。
5. **检查 import**：写完运行 `node <工具包>/tools/auto-import.cjs shots.js` 自动补 import，再运行 `node <工具包>/tools/check-imports.cjs shots.js mv.js`。

## 三、镜头表和转场（mv.js）
- `SHOTS = [[开始时刻, sNN], …]`，`TRANS = [{ from, to, type, a, b, opts }, …]`，用 `makeTimeline` 串起来。
- 10 种转场见 lib/transitions/index.js 的注释。起点放在半拍、终点落在拍上最顺，用 `node <工具包>/tools/py.mjs snap.py` 检查。
- **推近溶接（zoomMatch）**：
  - 传入 `from` / `to`（两边主体的位置）、`sizeA(t)` / `sizeB(t)`（两边主体这一刻的大小）。
  - 再传 `setB`：后一镜的 setter，让后一镜只缩放角色、背景照常铺满。
  - 照着示例里的 `S04_CAM` / `setS04Cam` 写。
- **拼图碎裂（shatter）**：`cols × cell` 要铺满画面；碎片在转场时长内落完。
- 镜头函数要能在自己区间外的时刻正常画，因为转场会用到。

## 四、检查 → 修改的循环
1. 每写完一两镜，在关键时刻渲染检查帧：
   ```
   node <工具包>/tools/render.mjs <作品> look 1.0 2.5 4.4 4.6 …
   ```
   （默认用 `-silent` 合成，输出到 `<作品>/_look/`）
   检查帧要包含每个动作的落点，以及每个转场的 20% / 50% / 80% 处。
2. 拼成联系表看全片：
   ```
   node <工具包>/tools/py.mjs montage.py <作品>/_look --prefix mv-silent
   ```
3. 用 Read 工具打开图片逐张看，对照提示词逐条检查：
   - 主体大小、位置；
   - 字卡时刻；
   - 转场有没有叠影、露边；
   - 有没有动作瞬间跳变。
4. 有参考片时，交给 mv-review-sync 做并排对比报告。
5. 重构或换积木实现之后，用 diff.py 逐像素确认画面没变。

## 五、出成片、封面、发布文案
- **成片**：
  ```
  node <工具包>/tools/render.mjs <作品> render <输出.mp4> --music <原曲音频或视频>
  ```
  - 会按 mv.js 里的 `MUSIC.start`，把音乐裁到 `public/music.wav`，头尾淡入淡出。
  - 原曲路径也可以写在 `MUSIC.file` 里。
- **封面**：
  ```
  node <工具包>/tools/render.mjs <作品> still <封面.png>
  ```
  - `drawCover`：挑最好看的一镜，用 `setLyricsOn(false)` 关掉歌词，再写歌名和账号名。
  - 竖屏标题放在 y 240–1680（抖音 3:4 安全区）。
- **发布文案**：按 `templates/发布文案-模板.md` 写，包含：
  - 文件说明；
  - 这一版改了什么；
  - 逐镜画面；
  - 3 条标题；
  - 话题；
  - 置顶评论；
  - 发布前确认（版权、关闭自动字幕）。
- **版本**：每一版另存（`-v2`、`-v3`…），不要覆盖旧版本。

## 六、换角色
示例角色小白与朵的画法在 lib/characters/。换成用户自己的角色：
1. 先按 `templates/角色设定卡-模板.md` 和用户确认角色的外形、配色、比例、能做和不能做的动作。
2. 写一个和 `xb` 同形式的函数：`drawMyChar(ctx, x, 脚底y, 身高, 参数)`。
   - 参数至少支持：眼睛 / 嘴型 / 腮红（或该角色的表情手段）、视线 `look` / `lookY`、转身 `yaw`、坐 `sit`、手臂 `armL` / `armR`、`squash` / `blink`（呼吸眨眼）。
   - 数值参数要能插值，`M.blendExpr` 才能做平滑过渡。
   - 参考 lib/characters/xiaobai.js 的结构：按身高缩放，所有尺寸写成身高的比例。
3. 先单独渲染一张设定图式的检查帧（多个表情、姿势排一排），和用户确认后再进镜头。
4. 描边颜色、粗细和背景统一（INK、PAL.ink）。

## 七、素材（用户提供）和示例素材导出
- 用户提供的角色设定图是写角色画法的依据：先照着设定图，用和 `xb` 同样的形式写一个角色函数（见第六节），渲染一张多表情、多姿势的检查图，和用户确认长得像，再进镜头。
- 用户给了场景 / 道具参考图的，照着参考图用 lib 的零件拼；没给的，用 `lib/scenes/presets.js` 的场景预设，或按提示词自己画。
- 想看示例角色“小白与朵”能画成什么样（可选）：
  ```
  node <工具包>/tools/export-assets.mjs [--out 输出文件夹] [只导出 id 含这段文字的]
  ```
  - 按 `tools/asset-export/list.js` 的清单导出场景背景（竖 / 横）、道具、角色组合（透明底、自动裁边、无损压缩）。
  - 默认放在 `assets/示例素材-小白与朵/`，不会被打包分享。
  - 总览图：`node <工具包>/tools/py.mjs overview.py <文件夹> <输出.jpg>`。

## 八、踩过的坑
- 长代码不要用 `node -e` 或 bash heredoc 写：反引号、`\n`、`$` 会被 shell 吃掉。用 Write / Edit 工具写文件，或写成 .cjs 脚本再运行。
- Remotion 自带的 ffmpeg 只有 scale 滤镜。抽帧、拼图、测节拍都用 Python 脚本，它们通过 imageio-ffmpeg 拿完整的 ffmpeg。
- ES 模块导出的 `let` 不能在别的文件里直接赋值，要导出一个 setter（`setS04Cam`、`setLyricsOn`）。
- 不用 `Math.random`，用 `rng(种子)`；不读系统时间。否则逐帧渲染会闪。
- 字卡写在画面上部，避开底部 18% 和右侧 12%（抖音界面遮挡）。
- 第一次渲染时，Remotion 会从 Google 官方的 Chrome for Testing 下载浏览器（约 130MB），等它下完即可；也可以提前运行 `node <工具包>/tools/ensure-browser.mjs`。
