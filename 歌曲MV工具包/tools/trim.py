# 透明底 PNG 裁边：裁掉四周完全透明的空白（留一点边距），再按比例缩到长边不超过指定像素
#   node tools/py.mjs trim.py <长边像素> <图片…>
#   长边像素写 0：不裁不缩，只做无损压缩（场景背景用）。压缩是无损的，画质不变，文件约小 25%
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
from PIL import Image

size = int(sys.argv[1])
for f in sys.argv[2:]:
    if size == 0:
        im = Image.open(f)
        im.load()
        im.save(f, optimize=True)
        continue
    im = Image.open(f).convert('RGBA')
    a = im.getchannel('A').point(lambda v: 255 if v > 6 else 0)  # 很淡的光晕边缘不算
    box = a.getbbox()
    if not box:
        print('全透明，跳过：', f)
        continue
    pad = 16
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad))
    im = im.crop(box)
    k = size / max(im.size)
    if k < 1:
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(f, optimize=True)
    print(f'{im.width}×{im.height}  {f}')
