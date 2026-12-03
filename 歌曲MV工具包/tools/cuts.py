# 切点检测：找出视频里所有硬切和渐变转场的时刻
#   node tools/py.mjs cuts.py <视频> [输出.json] [灵敏度 默认 1.0]
# 原理：逐帧缩小成 96×54 的灰度图 + 颜色直方图，算相邻帧差异；
#   硬切 = 差异突然冲到很高的单帧尖峰；渐变 = 差异连续几帧都偏高的一段（白闪、溶接、推移、缩放）
# 输出：每个切点的时刻、类型（硬切 / 渐变）、强度；渐变给出起止时刻。灵敏度调大会找到更多弱切点
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import sys, re, json, subprocess
import numpy as np
def ffmpeg_exe():
    # 优先用环境变量 FFMPEG_EXE，其次 imageio-ffmpeg 自带的，最后用系统里的 ffmpeg
    import os, shutil
    if os.environ.get('FFMPEG_EXE'):
        return os.environ['FFMPEG_EXE']
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        p = shutil.which('ffmpeg')
        if p:
            return p
        raise SystemExit('找不到 ffmpeg：请运行 node tools/setup.mjs 检查（会问你要不要补装 imageio-ffmpeg）')


src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else 'cuts.json'
sens = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
FF = ffmpeg_exe()
info = subprocess.run([FF, '-i', src], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
m = re.search(r'(\d+(?:\.\d+)?) fps', info)
fps = float(m.group(1)) if m else 25.0
W, H = 96, 54
raw = subprocess.run([FF, '-v', 'error', '-i', src, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
n = len(F)
gray = F.mean(3)


def hist(f):
    q = (f // 64).astype(int)
    idx = q[..., 0] * 16 + q[..., 1] * 4 + q[..., 2]
    return np.bincount(idx.ravel(), minlength=64) / idx.size


Hs = np.stack([hist(f) for f in F])
d_pix = np.r_[0, np.abs(np.diff(gray, axis=0)).mean((1, 2)) / 255]
d_hist = np.r_[0, np.abs(np.diff(Hs, axis=0)).sum(1) / 2]
d = 0.5 * d_pix + 0.5 * d_hist
base = float(np.median(d)) + 1e-4
hard_th, soft_th = 0.18 / sens, max(3 * base, 0.035 / sens)
res = []
i = 1
while i < n:
    lo, hi = max(1, i - 3), min(n, i + 4)
    if d[i] > hard_th and d[i] == d[lo:hi].max() and d[i] > 3 * np.median(d[lo:hi]):
        res.append({'t': round(i / fps, 3), 'type': '硬切', 'strength': round(float(d[i]), 3)})
        i += 2
        continue
    if d[i] > soft_th:
        j = i
        while j + 1 < n and d[j + 1] > soft_th * 0.7:
            j += 1
        if j - i >= 2 and d[i:j + 1].sum() > 0.25 / sens:
            k = i + int(np.argmax(d[i:j + 1]))
            res.append({'t': round(k / fps, 3), 'type': '渐变', 'from': round(i / fps, 3), 'to': round((j + 1) / fps, 3), 'strength': round(float(d[i:j + 1].sum()), 3)})
            i = j + 1
            continue
    i += 1
for r in res:
    extra = f"  {r['from']}–{r['to']}" if r['type'] == '渐变' else ''
    print(f"{r['t']:7.3f}s  {r['type']}  强度 {r['strength']}{extra}")
json.dump({'fps': fps, 'frames': n, 'cuts': res}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'共 {len(res)} 个切点 → {out}')
