# 并排对比：参考片和成片同一时刻左右并排（尺寸、横竖不同也行，统一到同一高度），再拼成几张对比大图
#   node tools/py.mjs compare.py <参考帧文件夹> <成片帧文件夹> <输出文件夹> [--per 4] [--cols 1] [--height 640] [--labels "参考,成片"]
# 两个文件夹里的帧都按文件名末尾的秒数配对（ref-10.5.png 和 huiyi-silent-10.5.png 会配成一对），秒数四舍五入到 0.01
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import os, re, argparse
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('ref')
ap.add_argument('ours')
ap.add_argument('out')
ap.add_argument('--per', type=int, default=4)
ap.add_argument('--cols', type=int, default=1)
ap.add_argument('--height', type=int, default=640)
ap.add_argument('--labels', default='REF,OURS')
o = ap.parse_args()
la, lb = o.labels.split(',')
os.makedirs(o.out, exist_ok=True)
pat = re.compile(r'(?:.*-)?([0-9]+(?:\.[0-9]+)?)\.png$')


def index(d):
    return {round(float(m.group(1)), 2): f for f in os.listdir(d) if (m := pat.match(f))}


A, B = index(o.ref), index(o.ours)
times = sorted(t for t in A if t in B)
if not times:
    raise SystemExit('两个文件夹里没有同一时刻的帧')
for fn in ('msyh.ttc', 'simhei.ttf', 'arial.ttf'):
    try:
        font = ImageFont.truetype(fn, 22)
        break
    except OSError:
        font = ImageFont.load_default()
fit = lambda im: im.resize((round(im.width * o.height / im.height), o.height))
pairs = []
for t in times:
    r = fit(Image.open(os.path.join(o.ref, A[t])).convert('RGB'))
    s = fit(Image.open(os.path.join(o.ours, B[t])).convert('RGB'))
    gap = 8
    im = Image.new('RGB', (r.width + s.width + gap, o.height), (30, 30, 30))
    im.paste(r, (0, 0))
    im.paste(s, (r.width + gap, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 190, 30], fill='black')
    d.text((5, 3), f'{t:g}s {la}', fill='yellow', font=font)
    d.rectangle([r.width + gap, 0, r.width + gap + 110, 30], fill='black')
    d.text((r.width + gap + 5, 3), lb, fill='#7cf', font=font)
    pairs.append(im)
    im.save(os.path.join(o.out, f'pair-{t:g}.jpg'), quality=86)
for s in range(0, len(pairs), o.per):
    chunk = pairs[s:s + o.per]
    w0 = max(p.width for p in chunk)
    rows = (len(chunk) + o.cols - 1) // o.cols
    sheet = Image.new('RGB', (o.cols * (w0 + 10), rows * (o.height + 8)), (15, 15, 15))
    for i, im in enumerate(chunk):
        sheet.paste(im, ((i % o.cols) * (w0 + 10), (i // o.cols) * (o.height + 8)))
    dst = os.path.join(o.out, f'对比-{s // o.per + 1:02d}.jpg')
    sheet.save(dst, quality=86)
    print(dst)
print(f'{len(pairs)} 对')
