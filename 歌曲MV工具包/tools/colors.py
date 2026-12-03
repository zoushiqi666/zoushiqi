# 取色：每一帧的平均色和几个主色，输出色值表（.json）和色卡图（写提示词描述配色、统一角色和背景的材质色调时用）
#   node tools/py.mjs colors.py <帧文件夹> [--prefix ref] [--n 5] [--out 色卡.jpg]
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import os, re, json, argparse
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('dir')
ap.add_argument('--prefix', default='')
ap.add_argument('--n', type=int, default=5)
ap.add_argument('--out')
o = ap.parse_args()
pat = re.compile((re.escape(o.prefix) + '-' if o.prefix else r'(?:.*-)?') + r'([0-9.]+)\.png$')
items = sorted(((float(m.group(1)), f) for f in os.listdir(o.dir) if (m := pat.match(f))), key=lambda x: x[0])
hexc = lambda c: '#%02x%02x%02x' % tuple(c[:3])
res = []
for t, f in items:
    im = Image.open(os.path.join(o.dir, f)).convert('RGB')
    im.thumbnail((200, 200))
    px = list(im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata())
    avg = [round(sum(c) / len(px)) for c in zip(*px)]
    q = im.quantize(o.n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[: o.n * 3]
    main = [(hexc(pal[i * 3:i * 3 + 3]), round(c / len(px), 3)) for c, i in sorted(q.getcolors(), reverse=True)]
    res.append({'t': t, 'avg': hexc(avg), 'main': main})
    print(f'{t:7g}s  平均 {hexc(avg)}  主色 ' + '  '.join(f'{h}({p:.0%})' for h, p in main))
out = o.out or os.path.join(o.dir, '色卡.jpg')
try:
    font = ImageFont.truetype('arial.ttf', 18)
except OSError:
    font = ImageFont.load_default()
sheet = Image.new('RGB', (170 + 70 * o.n, 40 * max(1, len(res))), 'white')
d = ImageDraw.Draw(sheet)
for r, it in enumerate(res):
    d.text((6, r * 40 + 10), f"{it['t']:g}s", fill='black', font=font)
    d.rectangle([90, r * 40, 150, r * 40 + 38], fill=it['avg'])
    for k, (h, _) in enumerate(it['main']):
        d.rectangle([160 + k * 70, r * 40, 220 + k * 70, r * 40 + 38], fill=h)
sheet.save(out, quality=90)
json.dump(res, open(os.path.splitext(out)[0] + '.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('色卡 →', out)
