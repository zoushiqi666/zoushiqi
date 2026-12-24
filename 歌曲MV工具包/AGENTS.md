# 歌曲MV工具包 · 给 AI 助手的说明（AGENTS.md）

你是用户的 AI 助手（Claude Code、Codex、Cursor、Trae、Gemini CLI、通义灵码等任何能在用户电脑上执行命令的 AI 都适用）。这个文件夹是“歌曲MV工具包”：用来做歌词 MV（照着参考视频复刻，或者按歌曲和歌词原创），覆盖拉片、写分镜提示词、测节拍和逐字对时、用代码出动画成片、对比审查、封面和发布文案。

- **工具包位置** = 本文件所在的文件夹，下文写作 `<工具包>`。
- 用户的作品放在他自己的文件夹里，不要写进工具包。
- 全程用**简体中文**和用户交流。

## 一、必须遵守的规矩
1. **先查后装，同意了才装**：
   - 第一次用、或者命令报“找不到”时，先运行 `node <工具包>/tools/setup.mjs --json --search` 查环境。它只检查、不装任何东西。
   - 已经有的、能共用的，直接用。
   - 缺的先告诉用户：缺什么、做什么用、官方链接、大约多大。问用户要不要装，**得到明确同意后**才运行对应的安装命令（见第三节）。
   - 不要一次装一堆，不要擅自改系统设置。
2. **只从官方渠道下载**：
   - npm 用 https://registry.npmjs.org/ ，Python 包用 https://pypi.org 。
   - 官网 / GitHub 链接汇总在 `<工具包>/软件与下载链接.md`。
3. **素材由用户提供**：
   - 工具包不带图片素材。
   - 开始做之前，按 `<工具包>/assets/说明.md` 的清单，向用户要角色设定图、参考视频、歌曲音频、歌词等。
   - 缺了必须的素材就停下来问，不要自己编一个角色。
4. **不确定就问**：需求、角色、画幅、截取哪段歌，都先问清楚，一次问全，不要凭感觉做。
5. **版权**：
   - 参考视频、歌曲、成片只放在用户自己的项目文件夹里。
   - 发布文案里提醒注明歌名和原唱。
   - Remotion 个人免费，公司商用要看 https://www.remotion.dev/docs/license 。
6. **Python 脚本一律用** `node <工具包>/tools/py.mjs <脚本名.py> 参数` 运行。它会自动用电脑上已有的 Python，没有能用的就用 uv。

## 二、做 MV 的流程（详细做法在 skills/song-mv 里，是普通的 Markdown）
先读 `skills/song-mv/SKILL.md`：它有“用户说什么 → 读哪篇”的表、全流程（导演构思 → 分镜 → 卡点数据 → 提示词 → 出片 → 审查 → 修改，每个阶段做完停下来给用户看）和全程规矩。然后按阶段只读需要的那篇：

| 文档（`skills/song-mv/references/`） | 什么时候读 |
|---|---|
| `0-环境与素材.md` | 第一次用、缺软件、要素材清单 |
| `1-导演构思.md` | 导演方案：这首歌怎么拍、结构、声画关系、动效风格 |
| `2-调度与蒙太奇.md` | 角色行动、景别机位、运镜、镜头怎么接、可选特效元素 |
| `3-分镜与提示词.md` | 拉片、设计分镜、写独立版提示词 |
| `4-节拍与剪辑.md` | 测节拍、逐字对时、卡点、剪辑节奏、转场选择 |
| `5-代码出片.md` | 用代码积木（`lib/`）写动画、出成片 / 封面 / 发布文案、换角色 |
| `6-动作手感.md` | 动画僵、飘、廉价时：缓动、时长、错开 |
| `7-对比审查.md` | 和参考片并排对比、原创逐镜自查 |
| `8-AI视频版.md` | 给 AI 视频工具的逐镜提示词、剪映拼接表 |
| `经验.md` | 两支片子踩过的坑 |

- 这些文档里的 `<工具包>` 就是本文件夹。“本技能文件夹里的 kit-path.txt”是给 Claude Code 用的，其他 AI 忽略这一句即可。
- 模板在 `templates/`，代码积木说明在 `lib/说明.md`，完整示例在 `examples/`：`把回忆拼好给你/`（复刻路线）、`程艾影/`（原创路线，带导演方案）。小白与朵是示例角色，用户做自己的片子时要换成用户的角色。

## 三、环境命令速查
| 要做什么 | 命令 |
|---|---|
| 查环境（只看不装，输出 JSON） | `node <工具包>/tools/setup.mjs --json --search` |
| 查环境（给人看） | `node <工具包>/tools/setup.mjs --check --search` |
| 用户同意共用电脑上已有的 Remotion | `node <工具包>/tools/setup.mjs --use-remotion "<那个文件夹>"`（版本必须和 package.json 一致，JSON 里 `remotion.candidates[].usable` 为 true 的才行） |
| 用户同意用某个已有的 Python | `node <工具包>/tools/setup.mjs --use-python "<python 路径>"` 或 `--use-python uv` |
| 用户同意补装 Python 依赖（pip，PyPI 官方源） | `node <工具包>/tools/setup.mjs --install python-deps` |
| 用户同意装 uv（官方脚本） | `node <工具包>/tools/setup.mjs --install uv` |
| 用户同意装 Remotion（npm 官方源，约 1GB，装在工具包的 node_modules） | `node <工具包>/tools/setup.mjs --install remotion` |
| 用户同意下载渲染用浏览器（Google 官方 Chrome for Testing，约 130MB） | `node <工具包>/tools/setup.mjs --install browser` |
| 用户用 Claude Code、同意装技能（song-mv） | `node <工具包>/tools/setup.mjs --install skills` |
| 用户同意装可选的语音识别（原创 MV 逐字对齐歌词用；whisper.cpp + 模型约 1.6GB，`--model small` 约 470MB） | `node <工具包>/tools/setup.mjs --install whisper` |
| 用户同意装可选的音乐分轨（Demucs + PyTorch CPU 版，约 1.4GB，要先有 uv） | `node <工具包>/tools/setup.mjs --install demucs` |
| 原创 MV：从歌曲音频逐字对齐歌词 | `node <工具包>/tools/py.mjs align-lyrics.py <音频> <歌词.lrc/.txt/带内嵌歌词的.mp3> <输出.json> --from 秒 --to 秒 --offset 秒` |
| 只读出 MP3 里内嵌的歌词 | `node <工具包>/tools/py.mjs align-lyrics.py <歌曲.mp3> --dump-lrc <歌词.lrc>` |
| 截取片段的节拍网格（同时给出成片时间） | `node <工具包>/tools/py.mjs beatgrid.py <音频> [最低BPM] [最高BPM] <输出.json> --offset 秒` |
| 音乐地图（分轨：鼓 / 贝斯 / 人声 / 其他，画面各跟各的乐器） | `node <工具包>/tools/py.mjs music-map.py <歌曲> <作品>/数据 --from 秒 --to 秒` |
| 成片体检（平不平：分轨卡点、整屏反应、死角、前 3 秒） | `node <工具包>/tools/py.mjs vibe-check.py <成片.mp4> <作品>/数据/music.json <体检.html> [--compare 旧版.mp4]` |
| 新建作品文件夹 | `node <工具包>/tools/new-work.mjs <作品文件夹>` |
| 渲染检查帧 / 封面 / 成片 | `node <工具包>/tools/render.mjs <作品文件夹> look <秒…>`；`still <封面.png>`；`render <成片.mp4> --music <原曲>`（默认显卡加速；没有显卡加 `--gl swangle`） |
| 运行 Python 脚本 | `node <工具包>/tools/py.mjs <脚本名.py> 参数`（脚本列表见 `tools/说明.md`） |

- 电脑上连 Node.js 都没有时，`setup.mjs` 跑不起来。
- 这时先用系统命令检查：`node --version`、`python --version` / `python3 --version`、`uv --version`。然后告诉用户需要装 Node.js 22 以上（https://nodejs.org/zh-cn/download ），问他同意后再装：
  - Windows：`winget install -e --id OpenJS.NodeJS.LTS`
  - Mac（已有 Homebrew）：`brew install node@22`
  - 也可以让用户自己从官网下载安装。
- 也可以请用户自己双击 `安装.bat`（Windows），或在终端运行 `bash 安装.sh`（Mac / Linux）。它们会逐项询问。

## 四、产出要求（摘要，细节见 skills/song-mv）
- **默认画面**（用户定的，SKILL.md“不平淡”那一条）：平面场景 + 人物叠加（剪纸白边、脚下影子，不虚化、不加纹理，低配电脑也能跑）、分轨驱动不整屏闪、两级字卡 + 关键词词义特效（AI 直接定关键词）、道具扫屏 / 撕纸 / 白雾转场、正面踩步走路（不画侧面）、不铺飘的粒子、开场 3 秒要猛、角色每句有小动作、30fps。作品骨架已经接好。
- 时间一律写成成片时间，精确到 0.01 秒；颜色给色值；大小给像素。
- 每一版另存（v1、v2…），不覆盖旧版；每一版的发布文案写“这一版改了什么”。
- 渲染后用读图工具逐张看检查帧，对照提示词自查，不要没看就说做好了。
