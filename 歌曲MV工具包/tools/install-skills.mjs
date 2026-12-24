// 把 skills/ 下的技能（现在只有一个：song-mv）装进 Claude 的用户技能目录（~/.claude/skills），并写一份 kit-path.txt 记下工具包位置
//   node tools/install-skills.mjs            装到 ~/.claude/skills
//   node tools/install-skills.mjs <目录>     装到指定目录（比如某个项目的 .claude/skills）
// 已经装过会覆盖成最新版；工具包挪了位置后重新运行一次即可
// 旧版工具包装过的 4 个技能（song-mv-pipeline 等，已合并进 song-mv）：只删带 kit-path.txt 的（说明是本工具包装的），别的不动
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dst = path.resolve(process.argv[2] || path.join(os.homedir(), '.claude', 'skills'));
const src = path.join(KIT, 'skills');
const OLD_SKILLS = ['song-mv-pipeline', 'mv-storyboard', 'mv-review-sync', 'mv-remotion-render'];

fs.mkdirSync(dst, { recursive: true });
const names = [];
for (const name of fs.readdirSync(src)) {
  const from = path.join(src, name);
  if (!fs.statSync(from).isDirectory()) continue;
  const to = path.join(dst, name);
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
  fs.writeFileSync(path.join(to, 'kit-path.txt'), KIT + '\n');
  names.push(name);
  console.log('已安装 ' + to);
}
for (const name of OLD_SKILLS) {
  const old = path.join(dst, name);
  if (fs.existsSync(path.join(old, 'kit-path.txt'))) { fs.rmSync(old, { recursive: true, force: true }); console.log('已移除旧版技能 ' + old + '（内容已合并进 song-mv）'); }
}
console.log(`\n工具包位置：${KIT}\n重启 Claude Code 后，输入 / 能看到 ${names.join('、')} 就装好了`);
