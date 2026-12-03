---
name: song-mv-pipeline
description: 歌曲MV全流程（总控）。当用户要做一支歌词 MV / 歌曲动画 MV——照着参考视频复刻、换成自己的角色，或者只有歌曲和歌词要做原创 MV——并且需要从分析、写提示词、卡点、代码出片到对比审查、封面和发布文案一条龙完成时使用。按顺序调用 mv-storyboard、mv-review-sync、mv-remotion-render 三个 skill，每个阶段停下来给用户确认。
---

# 歌曲MV全流程（总控）

这个 skill 只负责“排顺序、定检查点”，每一步的具体做法在另外三个 skill 里：
- **mv-storyboard**（MV分镜与提示词）：拉片 / 从零设计分镜 → 角色改编 → 独立版提示词（可选：AI 视频逐镜提示词 + 剪映拼接表）
- **mv-review-sync**（MV对比审查与卡点）：节拍网格、逐字出字时刻、卡点检查、成片和参考片逐帧对比报告
- **mv-remotion-render**（MV代码出片）：用积木库写动画 → 检查帧 → 成片、封面、发布文案

## 第 0 步：找到工具包
工具包（歌曲MV工具包）里有脚本、积木库、模板。先确定它在哪：
1. Claude Code：读本 skill 文件夹里的 `kit-path.txt`（安装时写入的工具包路径）。
2. 其他 AI（Codex、Cursor、Trae、Gemini CLI 等）：工具包根目录就是 `AGENTS.md` 所在的文件夹。
3. 都找不到，就问用户工具包放在哪。
下文的 `<工具包>` 都指这个路径。

## 第 0.5 步：检查环境（先查电脑上已有的，再问，同意了才装）
1. 运行 `node <工具包>/tools/setup.mjs --json --search`。它**只检查、不安装**，会列出：
   - 已有的 Python（版本、缺哪些包）、uv、系统 ffmpeg；
   - 工具包自己的 Remotion，或电脑上别处已经装好、版本一致可以共用的 Remotion（`remotion.candidates`）；
   - 渲染用浏览器、中文字体、已装的 AI 工具、skill 状态。
   连 `node` 命令都没有时，先用 `node --version` 确认，告诉用户需要 Node.js 22+（https://nodejs.org/zh-cn/download ），问他同意后再装；或者请他自己双击 `<工具包>/安装.bat`（Windows）/ 运行 `bash <工具包>/安装.sh`（Mac / Linux）。
2. **已经有的、能共用的优先用**：
   - 电脑上已有能用的 Python（3.9+，装了 numpy、pillow），就直接用，不另装 uv。
   - 别处有版本一致的 Remotion，就共用，不重复下载约 1GB。
   - 共用前也要问用户一句，同意后运行 `--use-remotion` / `--use-python`。
3. **缺的项**，先告诉用户四件事，再问“要安装吗？”：
   - 缺哪一项；
   - 装来做什么；
   - 从哪里下载（只用官方来源，链接见下表）；
   - 大概多大。
   用户同意了，才运行下表里这一项的命令。用户不同意，就说明会影响哪些功能，然后跳过。
4. 一次只装一项，不要没问就装。装完再运行一次 `node <工具包>/tools/setup.mjs --check` 确认。
5. 所有软件的官网 / GitHub 汇总在 `<工具包>/软件与下载链接.md`。用户问“这是什么、安全吗、从哪下”时，用那里的链接回答。
6. 只用到一部分功能时，只检查要用的那几项：
   - 只写提示词：什么都不用装；
   - 拉片 / 对比 / 测节拍：需要 Python（或 uv）；
   - 出片：需要 Node 和 Remotion。

| 缺的项 | 装来做什么 | 官方链接 | 用户同意后运行 |
|---|---|---|---|
| 共用已有的 Remotion | 不重复下载 | — | `node <工具包>/tools/setup.mjs --use-remotion "<文件夹>"` |
| 用已有的 Python | 运行抽帧、对比、测节拍脚本 | https://www.python.org | `node <工具包>/tools/setup.mjs --use-python "<python 路径>"` |
| Python 依赖包（numpy、pillow、imageio-ffmpeg，约 40～80MB） | 同上 | PyPI 官方源 https://pypi.org | `node <工具包>/tools/setup.mjs --install python-deps`（用 pip 装进已有的 Python） |
| uv（约 20MB，电脑上没有能用的 Python 时） | 自动准备 Python 和依赖 | https://docs.astral.sh/uv/ ，GitHub https://github.com/astral-sh/uv | `node <工具包>/tools/setup.mjs --install uv` |
| Remotion + React（装好后约 1GB，放在工具包的 node_modules 里） | 动画引擎 | https://www.remotion.dev ，GitHub https://github.com/remotion-dev/remotion | `node <工具包>/tools/setup.mjs --install remotion`（npm 官方源） |
| 渲染用浏览器（下载约 130MB） | Remotion 逐帧渲染 | Google 官方 Chrome for Testing https://googlechromelabs.github.io/chrome-for-testing/ | `node <工具包>/tools/setup.mjs --install browser`（不装也行，第一次渲染时会自动下载） |
| Node.js 22+（约 30MB） | 渲染动画、运行所有 .mjs 脚本 | https://nodejs.org/zh-cn/download ，GitHub https://github.com/nodejs/node | Windows：`winget install -e --id OpenJS.NodeJS.LTS`；Mac（已有 Homebrew https://brew.sh/zh-cn/ ）：`brew install node@22`；或让用户到官网下载 LTS |
| 中文字体 | 字卡、毛笔字 | Noto CJK https://github.com/notofonts/noto-cjk | Windows / Mac 自带；Linux：`sudo apt-get install fonts-noto-cjk`（要输密码，让用户自己在终端运行） |
| skill 未安装 / 不是最新（只有 Claude Code 需要） | 让 Claude Code 认得这 4 个 skill | 工具包自带 | `node <工具包>/tools/setup.mjs --install skills` |

## 第 1 步：问清楚需求和素材（一次问全，不要边做边猜）
用一轮多个问题问清楚下面几项，缺哪项问哪项：
- **类型**：照着参考视频复刻，还是原创（只有歌曲和歌词）？
- **素材**：工具包不带图片素材，素材都由用户提供。按 `<工具包>/assets/说明.md` 的清单要：
  - 必须的：每个角色的**设定图**（正面全身、背景干净）、歌曲音频、歌词（截取哪一段，从哪句到哪句）。
  - 按需的：参考视频（复刻时）、角色的文字设定、表情 / 姿势参考、场景 / 道具参考、账号名。
  - 必须的素材没有，就停下来问，不要自己编一个角色。示例角色“小白与朵”只用来演示，用户没说要用就不要拿来当主角。
- **角色**：
  - 拿到设定图后，用 `<工具包>/templates/角色设定卡-模板.md` 和用户一起把角色写成文字设定，包括外形、色值、比例、能做 / 不能做的动作。
  - 填好的范例见 `角色设定卡-小白与朵.md`。
- **画幅**：竖屏 9:16（抖音、视频号）还是横屏 16:9，还是两版都要？
- **产出**：
  - 只要提示词（自己拿去 AI 视频工具做），还是要代码直接出成片？
  - 要不要 AI 视频逐镜提示词和剪映拼接表？
- **发布平台**：决定安全区和封面规格。抖音：底部 18%、右侧 12% 不放字卡；封面标题放在 3:4 安全区 y 240–1680。

## 第 2 步：按顺序做，每个阶段停下来确认
| 阶段 | 用哪个 skill | 产出 | 停下来给用户看什么 |
|---|---|---|---|
| A 分析 / 设计 | mv-storyboard | 切点表、联系表、色卡（复刻）或情绪曲线和镜头表（原创） | 镜头表和故事一句话 |
| B 卡点数据 | mv-review-sync | 节拍网格 beatgrid.json、逐字时刻表 | BPM、第 0 拍、哪几句的字数需要人工核对 |
| C 提示词 | mv-storyboard | 独立版提示词（+ 可选 AI 分镜版） | 提示词全文 |
| D 出片 | mv-remotion-render | 检查帧联系表 → 成片 MP4、封面、发布文案 | 联系表、成片 |
| E 对比审查 | mv-review-sync | 参考片 × 成片并排对比报告（HTML，图片内嵌） | 报告，按高 / 中 / 低列出要改的地方 |
| F 修改 | mv-remotion-render + mv-review-sync | 新一版成片 + 改动说明 | 改了什么 |

- 只要提示词的用户：做完 A、B、C 就交付。
- 原创 MV 没有参考片：E 改成“按提示词逐镜自查”（逐条对照提示词第九～十三节）。
- 用户说“不用给我看，直接做完”时，可以连续做，但每个阶段的产出仍要保存好，最后一次性汇报。

## 全程要守的规矩
- 时间一律写成成片时间、精确到 0.01 秒；颜色给色值；大小给像素。
- 改动按版本保存（v1、v2…），旧版本不要覆盖；每一版的发布文案里写“这一版改了什么”。
- 参考视频、原曲音频、成片都有版权：只在用户自己的项目文件夹里用，不要放进要分享的东西里；发布文案里提醒注明歌名和原唱。
- 不确定的需求先问，不要凭感觉做。

## 经验（来自《把回忆拼好给你》这次的完整制作）
- 第一版最常见的问题依次是：主体太小、地面空太多 → 字卡时间平均分配没对上人声 → 转场硬切或叠影 → 表情瞬间跳变 → 节拍网格相位偏了 0.3 秒。按这个顺序先自查。
- 和参考片对比时，先 0.5 秒间隔全片抽帧，再在每个转场前后补 0.25 秒间隔；“小到大”这类连续变化最容易被做快，要数清参考片分了几段。
- 卡点只动字卡、道具、拼图、光效和转场，整个画面永远不跟着节拍晃。
- 完整示例：`<工具包>/examples/把回忆拼好给你/`（提示词、AI 分镜提示词、代码、节拍和逐字数据）。
