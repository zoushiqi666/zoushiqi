# 节拍网格：测出歌曲的 BPM、第 0 拍的时刻、小节强拍从哪一拍起
#   node tools/py.mjs beatgrid.py <音频或视频> [最低BPM 60] [最高BPM 200] [输出.json]
# 原理：算起音包络（整体 + 低频鼓点加权），在 BPM 范围内以 0.02 BPM、5 毫秒的步长扫速度和相位，取拍点上起音最强的一组；
#       再看 4 拍一组里哪一个相位的低频最重，定为小节强拍
# 范围给窄一点更快更准（先粗测一次，看结果再在 ±5 BPM 内精测）。注意半速 / 倍速：70 和 140 都可能“对得上”，按听感选
# 结果写进代码：import { beatGrid } from 'lib/rhythm/beat.js'; const GRID = beatGrid(bpm, beat0);
# 截取了片段时加 --offset 秒（成片 0 秒对应原曲第几秒）：json 里多一个 film，是成片时间的网格
#   film.beat0 = 成片里第一个小节强拍（0 ≤ beat0 < 一小节），直接写进代码 beatGrid(bpm, film.beat0)，GRID.bar(n) 就是强拍；
#   snap.py 读到 film 会自动按成片时间检查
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


OFFSET = None
if '--offset' in sys.argv:
    i = sys.argv.index('--offset'); OFFSET = float(sys.argv[i + 1]); del sys.argv[i:i + 2]
src = sys.argv[1]
lo = float(sys.argv[2]) if len(sys.argv) > 2 else 60
hi = float(sys.argv[3]) if len(sys.argv) > 3 else 200
out = sys.argv[4] if len(sys.argv) > 4 else 'beatgrid.json'
SR, HOP = 22050, 256
raw = subprocess.run([ffmpeg_exe(), '-v', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
n = len(x) // HOP
fr = x[: n * HOP].reshape(n, HOP)
spec = np.abs(np.fft.rfft(fr * np.hanning(HOP), axis=1))
freqs = np.fft.rfftfreq(HOP, 1 / SR)


def flux(band):
    m = (freqs >= band[0]) & (freqs < band[1])
    e = np.log1p(spec[:, m].sum(1) * 10)
    d = np.maximum(0, np.diff(e, prepend=e[0]))
    return d / (d.max() + 1e-9)


env = flux((0, 11025)) + 1.5 * flux((30, 200))
low = flux((30, 160))
dur = (n - 1) * HOP / SR


def score(bpm, ph):
    bt = np.arange(ph, dur, 60 / bpm)
    idx = np.clip((bt * SR / HOP).round().astype(int), 0, n - 1)
    return env[idx].mean() + 0.5 * np.maximum(env[np.clip(idx - 1, 0, n - 1)], env[np.clip(idx + 1, 0, n - 1)]).mean()


# 范围不超过 30 BPM：整段细扫（0.02 BPM、5 毫秒），最准；范围更宽：先粗扫（0.25 BPM、10 毫秒）找到大概，再在附近细扫
best = (0, 0, 0)
if hi - lo <= 30:
    a, b = lo, hi
else:
    for bpm in np.arange(lo, hi, 0.25):
        for ph in np.arange(0, 60 / bpm, 0.01):
            s = score(bpm, ph)
            if s > best[0]:
                best = (s, bpm, ph)
    a, b = max(lo, best[1] - 0.5), min(hi, best[1] + 0.5)
    print(f'粗测 {best[1]:.2f} BPM，在 {a:.2f}～{b:.2f} 里细测（范围给窄到 30 BPM 以内会整段细扫，更准）')
for bpm in np.arange(a, b, 0.02):
    for ph in np.arange(0, 60 / bpm, 0.005):
        s = score(bpm, ph)
        if s > best[0]:
            best = (s, bpm, ph)
_, bpm, ph = best
per = 60 / bpm
beats = np.arange(ph, dur, per)
lowv = [low[np.clip((beats * SR / HOP).round().astype(int), 0, n - 1)][k::4].mean() for k in range(4)]
down = int(np.argmax(lowv))
print(f'BPM {bpm:.2f}  每拍 {per:.4f}s  第0拍 {ph:.3f}s  小节强拍从第 {down} 拍起（{beats[down]:.3f}s）')
print('强拍：', ' '.join(f'{b:.2f}' for b in beats[down::4]))
res = {'bpm': round(float(bpm), 3), 'beat': round(per, 5), 'beat0': round(float(ph), 4), 'downFrom': down, 'down0': round(float(beats[down]), 4)}
if OFFSET is not None:
    bar = per * 4
    fd = (float(beats[down]) - OFFSET) % bar
    fb = (float(ph) - OFFSET) % per
    res['offset'] = OFFSET
    res['film'] = {'beat0': round(fd, 4), 'downFrom': 0, 'firstBeat': round(fb, 4)}
    print(f'成片时间（原曲 {OFFSET} = 成片 0）：第一拍 {fb:.3f}s，第一个小节强拍 {fd:.3f}s → 代码里写 beatGrid({bpm:.2f}, {fd:.3f})')
    print('成片强拍：', ' '.join(f'{fd + k * bar:.2f}' for k in range(12)))
json.dump(res, open(out, 'w', encoding='utf-8'))
print('→', out)
