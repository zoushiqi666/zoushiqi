// 把 skills/ 下的 4 个 skill 装进 Claude 的用户 skill 目录（~/.claude/skills），并在每个 skill 里写一份 kit-path.txt 记下工具包位置
//   node tools/install-skills.mjs            装到 ~/.claude/skills
//   node tools/install-skills.mjs <目录>     装到指定目录（比如某个项目的 .claude/skills）
// 已经装过会覆盖成最新版；工具包挪了位置后重新运行一次即可
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dst = path.resolve(process.argv[2] || path.join(os.homedir(), '.claude', 'skills'));
const src = path.join(KIT, 'skills');
for (const name of fs.readdirSync(src)) {
  const from = path.join(src, name);
  if (!fs.statSync(from).isDirectory()) continue;
  const to = path.join(dst, name);
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true });
  fs.writeFileSync(path.join(to, 'kit-path.txt'), KIT + '\n');
  console.log('已安装 ' + to);
}
console.log(`\n工具包位置：${KIT}\n重启 Claude Code 后，输入 / 能看到 song-mv-pipeline 等 4 个 skill 就装好了`);
