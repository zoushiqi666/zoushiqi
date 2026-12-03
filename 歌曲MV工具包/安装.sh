#!/usr/bin/env bash
# 歌曲MV工具包 · 一键安装（Mac / Linux）
# 用法：在终端里运行  bash 安装.sh        只检查不安装：bash 安装.sh --check
# 第一步只负责 Node.js：先查电脑上有没有（需要 22 或更新），没有才问你要不要装；
# 有了 Node.js 之后，交给 tools/setup.mjs 逐项检查其余软件：先找电脑上已有、能共用的，缺的再问你装不装。
# 全部只从官方渠道下载，每一项的官网 / GitHub 见《软件与下载链接.md》。
KIT="$(cd "$(dirname "$0")" && pwd)"
cd "$KIT" || exit 1
CHECK=0; [ "$1" = "--check" ] && CHECK=1
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
has() { command -v "$1" >/dev/null 2>&1; }
node_major() { if has node; then node -v | sed 's/^v//; s/\..*//'; else echo 0; fi; }

echo '歌曲MV工具包 · 安装检查'
echo "工具包位置：$KIT"
echo
printf '\033[36m== 先检查 Node.js（需要 22 或更新）==\033[0m\n'
if [ "$(node_major)" -ge 22 ]; then
  printf '  \033[32m[已有]\033[0m Node.js %s\n' "$(node -v)"
else
  if has node; then printf '  \033[33m[缺少]\033[0m Node.js %s 版本太旧\n' "$(node -v)"; else printf '  \033[33m[缺少]\033[0m Node.js\n'; fi
  echo '         需要 Node.js 22 长期支持版，约 30MB。官网 https://nodejs.org/zh-cn/download'
  YES=0
  if has brew; then
    echo '         可以用 Homebrew 安装（brew install node@22，Homebrew：https://brew.sh/zh-cn/ ）'
    if [ "$CHECK" = 1 ]; then echo '         （只检查，不安装）'
    elif [ ! -t 0 ]; then echo '         （没有键盘输入，先跳过：请在终端里运行 bash 安装.sh）'
    else
      for i in 1 2 3 4 5 6 7 8 9 10; do
        read -r -p '  Node.js 要安装吗？输入 y 安装 / n 跳过：' a
        case "$a" in [Yy]*) YES=1; break ;; [Nn]*) break ;; esac
      done
    fi
    [ "$YES" = 1 ] && brew install node@22 && brew link --overwrite --force node@22
  else
    echo '         请到官网下载 LTS 版安装（Linux 也可以用官网列出的包管理器方式），装完重新运行 bash 安装.sh'
    [ "$CHECK" = 0 ] && [ "$(uname -s)" = Darwin ] && open 'https://nodejs.org/zh-cn/download' 2>/dev/null
  fi
  if [ "$(node_major)" -lt 22 ]; then
    echo
    printf '\033[33m没有 Node.js 22 以上，后面的检查先做不了。装好 Node.js 后重新运行 bash 安装.sh。\033[0m\n'
    echo '（只想先写分镜和提示词、不出片的话，可以暂时不装。）'
    exit 1
  fi
  printf '  \033[32m[已有]\033[0m Node.js %s\n' "$(node -v)"
fi

# 其余各项交给跨平台的 setup.mjs
if [ "$CHECK" = 1 ]; then node tools/setup.mjs --check --search; else node tools/setup.mjs; fi
