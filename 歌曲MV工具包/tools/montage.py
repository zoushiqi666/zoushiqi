# 联系表：把一个文件夹里 <前缀>-<秒>.png 的帧按时间排好，拼成带时间标签的大图（拉片、检查节奏用）
#   node tools/py.mjs montage.py <帧文件夹> [--prefix ref] [--width 270] [--cols 8] [--per 32] [--out 输出文件夹]
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import os, re, argparse
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('dir')
ap.add_argument('--prefix', default='')
ap.add_argument('--width', type=int, default=270)
ap.add_argument('--cols', type=int, default=8)
ap.add_argument('--per', type=int, default=32)
ap.add_argument('--out')
o = ap.parse_args()
out = o.out or o.dir
os.makedirs(out, exist_ok=True)
pat = re.compile((re.escape(o.prefix) + '-' if o.prefix else r'(?:.*-)?') + r'([0-9.]+)\.png$')
items = sorted(((float(m.group(1)), f) for f in os.listdir(o.dir) if (m := pat.match(f))), key=lambda x: x[0])
if not items:
    raise SystemExit('没有找到帧')
try:
    font = ImageFont.truetype('arial.ttf', 22)
except OSError:
    font = ImageFont.load_default()
w = o.width
for s in range(0, len(items), o.per):
    chunk = items[s:s + o.per]
    first = Image.open(os.path.join(o.dir, chunk[0][1]))
    h = round(first.height * w / first.width)
    rows = (len(chunk) + o.cols - 1) // o.cols
    sheet = Image.new('RGB', (o.cols * w, rows * h), 'black')
    for i, (t, f) in enumerate(chunk):
        im = Image.open(os.path.join(o.dir, f)).convert('RGB').resize((w, h))
        d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 76, 28], fill='black')
        d.text((5, 3), f'{t:g}', fill='yellow', font=font)
        sheet.paste(im, ((i % o.cols) * w, (i // o.cols) * h))
    dst = os.path.join(out, f'联系表-{o.prefix or "帧"}-{s // o.per + 1:02d}.jpg')
    sheet.save(dst, quality=88)
    print(dst)
