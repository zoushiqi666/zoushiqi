# 素材总览图：把一个文件夹（含子文件夹）里的图片排成带文件名的总览大图，透明图垫浅灰棋盘格
#   node tools/py.mjs overview.py <文件夹> <输出.jpg> [--cell 300] [--cols 6]
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import os, argparse
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('dir')
ap.add_argument('out')
ap.add_argument('--cell', type=int, default=300)
ap.add_argument('--cols', type=int, default=6)
o = ap.parse_args()
files = sorted(os.path.join(r, f) for r, _, fs in os.walk(o.dir) for f in fs if f.lower().endswith(('.png', '.jpg', '.jpeg')) and not f.startswith('_'))
if not files:
    raise SystemExit('没有图片')
font = None
for fn in ('msyh.ttc', 'simhei.ttf', 'PingFang.ttc', 'NotoSansCJK-Regular.ttc'):
    try:
        font = ImageFont.truetype(fn, 18)
        break
    except OSError:
        pass
font = font or ImageFont.load_default()
c, lab = o.cell, 30
rows = (len(files) + o.cols - 1) // o.cols
sheet = Image.new('RGB', (o.cols * c, rows * (c + lab)), (250, 248, 244))
chk = Image.new('RGB', (c, c), (236, 236, 236))
d0 = ImageDraw.Draw(chk)
for y in range(0, c, 20):
    for x in range(0, c, 20):
        if (x // 20 + y // 20) % 2:
            d0.rectangle([x, y, x + 19, y + 19], fill=(214, 214, 214))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGBA')
    im.thumbnail((c - 10, c - 10))
    x, y = (i % o.cols) * c, (i // o.cols) * (c + lab)
    sheet.paste(chk, (x, y))
    sheet.paste(im, (x + (c - im.width) // 2, y + (c - im.height) // 2), im)
    name = os.path.relpath(f, o.dir).replace('\\', '/')
    d.text((x + 6, y + c + 5), name[-22:], fill=(40, 40, 40), font=font)
sheet.save(o.out, quality=88)
print(o.out, len(files), '张')
