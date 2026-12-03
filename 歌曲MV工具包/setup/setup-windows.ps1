# 歌曲MV工具包 · 一键安装（Windows），由“安装.bat”调用
# 第一步只负责 Node.js：先查电脑上有没有（需要 22 或更新），没有才问你要不要装；
# 有了 Node.js 之后，交给 tools\setup.mjs 逐项检查其余软件：先找电脑上已有、能共用的，缺的再问你装不装。
# 全部只从官方渠道下载，每一项的官网 / GitHub 见《软件与下载链接.md》。
# 只检查不安装：powershell -ExecutionPolicy Bypass -File setup\setup-windows.ps1 -CheckOnly
param([switch]$CheckOnly)
$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$KIT = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $KIT

function Has($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function NodeMajor { if (Has node) { try { return [int]((node -v).TrimStart('v').Split('.')[0]) } catch { return 0 } }; return 0 }
function RefreshPath { $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User') + ";$HOME\.local\bin" }

Write-Host '歌曲MV工具包 · 安装检查' -ForegroundColor White
Write-Host "工具包位置：$KIT"
Write-Host ''
Write-Host '== 先检查 Node.js（需要 22 或更新）==' -ForegroundColor Cyan
$nm = NodeMajor
if ($nm -ge 22) {
  Write-Host "  [已有] Node.js $(node -v)" -ForegroundColor Green
} else {
  if ($nm -gt 0) { Write-Host "  [缺少] Node.js $(node -v) 版本太旧" -ForegroundColor Yellow } else { Write-Host '  [缺少] Node.js' -ForegroundColor Yellow }
  Write-Host '         将安装：Node.js 长期支持版（LTS），约 30MB。官网 https://nodejs.org/zh-cn/download'
  Write-Host '         用 Windows 自带的 winget 安装，安装包来自 nodejs.org 官方（winget：https://github.com/microsoft/winget-cli ）'
  $yes = $false
  if ($CheckOnly) { Write-Host '         （只检查，不安装）' }
  elseif ([Console]::IsInputRedirected) { Write-Host '         （没有键盘输入，先跳过：请双击“安装.bat”运行）' }
  else { for ($i = 0; $i -lt 10; $i++) { $a = Read-Host '  Node.js 要安装吗？输入 Y 安装 / N 跳过'; if ($a -match '^\s*[Yy]') { $yes = $true; break }; if ($a -match '^\s*[Nn]') { break } } }
  if ($yes) {
    if (Has winget) { winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements; RefreshPath }
    else { Write-Host '         这台电脑没有 winget，已为你打开 Node.js 官网下载页：下载 LTS 版安装，装完重新双击“安装.bat”。'; Start-Process 'https://nodejs.org/zh-cn/download' }
  }
  if ((NodeMajor) -lt 22) {
    Write-Host ''
    Write-Host '没有 Node.js 22 以上，后面的检查先做不了。装好 Node.js 后，关掉这个窗口重新双击“安装.bat”。' -ForegroundColor Yellow
    Write-Host '（只想先写分镜和提示词、不出片的话，可以暂时不装。）'
    exit 1
  }
  Write-Host "  [已有] Node.js $(node -v)" -ForegroundColor Green
}

# 其余各项交给跨平台的 setup.mjs
if ($CheckOnly) { node tools\setup.mjs --check --search } else { node tools\setup.mjs }
