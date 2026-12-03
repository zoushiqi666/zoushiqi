# 打包分享版：把工具包压成一个 zip，自动去掉 node_modules、渲染检查帧、裁好的音乐、安装记录等不该分享的东西
#   node tools/py.mjs pack.py [输出.zip]      默认输出到工具包旁边：歌曲MV工具包-分享版.zip
# 文件名用 UTF-8 编码（Windows、Mac 解压中文名都正常）；安装.sh 带可执行权限
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import os, zipfile

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(KIT), os.path.basename(KIT) + '-分享版.zip')
SKIP_DIRS = {'node_modules', '_look', 'public', '__pycache__', '.git'}
SKIP_FILES = {'kit-path.txt', 'local-env.json', '.DS_Store', 'Thumbs.db'}  # 本机安装记录不分享
SKIP_EXT = {'.mp4', '.mov', '.wav', '.mp3', '.m4a', '.bak'}
IMG_EXT = {'.png', '.jpg', '.jpeg', '.webp', '.gif'}  # assets 里只分享说明，不分享图片（素材由使用者自己提供）
root_name = os.path.basename(KIT)
n = size = 0
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for d, dirs, files in os.walk(KIT):
        dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS)
        in_assets = os.path.relpath(d, KIT).replace('\\', '/').split('/')[0] == 'assets'
        for f in sorted(files):
            ext = os.path.splitext(f)[1].lower()
            if f in SKIP_FILES or ext in SKIP_EXT or (in_assets and ext in IMG_EXT):
                continue
            p = os.path.join(d, f)
            arc = os.path.join(root_name, os.path.relpath(p, KIT)).replace('\\', '/')
            info = zipfile.ZipInfo.from_file(p, arc)
            info.compress_type = zipfile.ZIP_DEFLATED
            mode = 0o755 if f.endswith('.sh') else 0o644
            info.external_attr = (0o100000 | mode) << 16
            with open(p, 'rb') as fh:
                z.writestr(info, fh.read())
            n += 1
            size += os.path.getsize(p)
print(f'{n} 个文件，原始 {size / 1e6:.1f}MB → {out}（{os.path.getsize(out) / 1e6:.1f}MB）')
