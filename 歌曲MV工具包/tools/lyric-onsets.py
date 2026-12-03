# 逐字测时：从参考视频里测出每句歌词每个字（字卡）弹出的时刻，做成片时字卡按这个时间一个个弹
#   node tools/py.mjs lyric-onsets.py <视频> <配置.json> <输出.json>
# 配置（参见 templates/逐字测时配置-示例.json）：
#   {
#     "size": [640, 360],                     抽帧缩放到的尺寸（宽, 高），下面的区域都按这个尺寸
#     "fps": 24,
#     "color": { "minR": 205, "minG": 190, "minB": 160, "rbMin": 4, "rbMax": 70 },   字卡颜色：亮、偏暖的米白（按需改）
#     "extra": [{ "minR": 200, "gMin": 120, "gMax": 185, "bMin": 110, "bMax": 170, "rgMin": 35 }],  其他算字卡的颜色（比如粉色高亮字）
#     "lines": [ ["l1", 10, 1.0, 4.35, "x", [270, 360, 0, 640]], ... ]
#         每句：名字、字数、时间窗起止（秒，盖住这句从第一个字出现到最后一个字出现）、
#              方向（x 横排从左到右 / y 竖排从上到下，只用于说明）、只看画面哪一块 [y0, y1, x0, x1]
#   }
# 思路：时间窗里找出“从不是字卡色变成字卡色、并一直保持到窗口末尾”的像素，统计每个像素最早变色的帧；
#       变色帧数的直方图上，每个字弹出时会有一个峰，取最高的 N 个峰（N = 字数），再往前找起跳帧
# 测完要抽几帧肉眼核对：字卡有缩放弹跳时，峰会提前 / 推后一两帧；两个字同一帧弹出时会少一个峰
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import sys, json, subprocess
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


VID, CFG, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
cfg = json.load(open(CFG, encoding='utf-8'))
W, H = cfg.get('size', [640, 360])
FPS = cfg.get('fps', 24)
FF = ffmpeg_exe()


def frames(a, b):
    cmd = [FF, '-v', 'error', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', VID, '-vf', f'fps={FPS},scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.int16)


c0 = cfg.get('color', {'minR': 205, 'minG': 190, 'minB': 160, 'rbMin': 4, 'rbMax': 70})


def is_card(f):
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    m = (r > c0['minR']) & (g > c0['minG']) & (b > c0['minB']) & (r - b > c0['rbMin']) & (r - b < c0['rbMax'])
    for e in cfg.get('extra', []):
        m |= (r > e['minR']) & (g > e['gMin']) & (g < e['gMax']) & (b > e['bMin']) & (b < e['bMax']) & (r - g > e['rgMin'])
    return m


def peaks(onset, region, n, a):
    k = onset[region]
    k = k[k < 10 ** 5].astype(int)
    if k.size == 0:
        return [], []
    h = np.bincount(k, minlength=int(k.max()) + 3).astype(float)
    hs = np.convolve(h, [0.25, 0.5, 0.25], 'same')
    cand = [i for i in range(1, len(hs) - 1) if hs[i] >= hs[i - 1] and hs[i] > hs[i + 1] and hs[i] > 0]
    cand.sort(key=lambda i: -hs[i])
    pick = []
    for i in cand:
        if all(abs(i - j) >= 3 for j in pick):
            pick.append(i)
        if len(pick) == n:
            break
    pick.sort()
    out = []
    for i in pick:
        j = i
        while j > 0 and hs[j - 1] > hs[i] * 0.3 and i - j < 3:
            j -= 1
        out.append(round(a + j / FPS, 3))
    return out, [round(float(hs[i]), 1) for i in pick]


res = {}
for name, n, a, b, axis, (y0, y1, x0, x1) in cfg['lines']:
    F = frames(a, b)[:, y0:y1, x0:x1]
    C = np.stack([is_card(f) for f in F])
    region = C[-3:].all(0) & ~C[:2].any(0)
    stay = np.flip(np.logical_and.accumulate(np.flip(C, 0), 0), 0)
    onset = np.where(stay.any(0), np.argmax(stay, 0), 10 ** 6)
    ts, mass = peaks(onset, region, n, a)
    res[name] = {'n': n, 'times': ts, 'mass': mass}
    print(f'{name}: {n} 字，测到 {len(ts)} 个  {ts}' + ('' if len(ts) == n else '  ← 数量不对，需要核对'))
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('→', OUT)
