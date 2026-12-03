# 逐像素对比两组帧（比如改代码前 / 后、旧版 / 用积木库重建的版本），找出哪些时刻画面变了
#   node tools/py.mjs diff.py <A 文件夹> <B 文件夹> <输出文件夹> [--th 2.0]
# 两边按文件名末尾的秒数配对。每对算：平均差（0～255）、差异超过 24 的像素占比；
# 平均差超过 --th 的记为“有差异”，并输出 A | B | 差异热图 三联图。最后写一份 结果.json
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import os, re, json, argparse
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('a')
ap.add_argument('b')
ap.add_argument('out')
ap.add_argument('--th', type=float, default=2.0)
o = ap.parse_args()
os.makedirs(o.out, exist_ok=True)
pat = re.compile(r'(?:.*-)?([0-9]+(?:\.[0-9]+)?)\.png$')
idx = lambda d: {round(float(m.group(1)), 3): f for f in os.listdir(d) if (m := pat.match(f))}
A, B = idx(o.a), idx(o.b)
times = sorted(t for t in A if t in B)
rows, bad = [], 0
for t in times:
    a = np.asarray(Image.open(os.path.join(o.a, A[t])).convert('RGB'), np.int16)
    b = np.asarray(Image.open(os.path.join(o.b, B[t])).convert('RGB'), np.int16)
    if a.shape != b.shape:
        rows.append({'t': t, 'mean': None, 'note': f'尺寸不同 {a.shape} / {b.shape}'})
        bad += 1
        continue
    d = np.abs(a - b).max(2)
    mean, big = float(d.mean()), float((d > 24).mean())
    flag = mean > o.th
    rows.append({'t': t, 'mean': round(mean, 3), 'big': round(big, 5), 'diff': flag})
    print(f'{t:8g}s  平均差 {mean:6.3f}  明显差异像素 {big:7.3%}  {"← 有差异" if flag else ""}')
    if flag:
        bad += 1
        heat = np.zeros_like(a, np.uint8)
        heat[..., 0] = np.clip(d * 4, 0, 255)
        tri = np.concatenate([a.astype(np.uint8), b.astype(np.uint8), heat], 1)
        im = Image.fromarray(tri)
        im.thumbnail((1800, 1800))
        im.save(os.path.join(o.out, f'差异-{t:g}.jpg'), quality=85)
json.dump({'pairs': len(times), 'different': bad, 'threshold': o.th, 'rows': rows}, open(os.path.join(o.out, '结果.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'共 {len(times)} 对，{bad} 对有差异（阈值 平均差 > {o.th}）')
