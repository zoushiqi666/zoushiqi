# 人声能量曲线：每 0.25 秒一格，打印人声频段（300–3000Hz）相对强度的文本条形图
#   node tools/py.mjs vocal-profile.py <音频或视频> <输出.txt> [起始秒 0] [时长秒 整首] [--step 0.25] [--offset 成片0秒对应原曲第几秒]
# 什么时候用：逐字对齐（align-lyrics.py）命中率很低、或者没装语音识别时，看人声从哪开始、在哪停顿，
#   按能量曲线给歌词分组、定每句的起止（《程艾影》v1 就是这样定的字卡时间）
# 读法：一行一格，“全”是整体响度（0～1+），“人声”条越长人声越强；人声条突然变长 = 一句开始，持续变短 = 换气 / 间奏
#   比“人声/低频”的比值更可靠的是看连续几格的变化，不要只看单格
# 只用 numpy + ffmpeg（和 beatgrid.py 一样），不需要额外的包
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
import os, shutil, subprocess
import numpy as np


def ffmpeg_exe():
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


args = [a for a in sys.argv[1:]]
def opt(name, default):
    if name in args:
        i = args.index(name); v = float(args[i + 1]); del args[i:i + 2]; return v
    return default
STEP = opt('--step', 0.25)
FILM_OFF = opt('--offset', None)
if len(args) < 2:
    raise SystemExit('用法：node tools/py.mjs vocal-profile.py <音频或视频> <输出.txt> [起始秒] [时长秒] [--step 0.25] [--offset 秒]')
SRC, OUT = args[0], args[1]
OFF = float(args[2]) if len(args) > 2 else 0.0
DUR = float(args[3]) if len(args) > 3 else None

SR, NFFT, HOP = 22050, 2048, 512
cmd = [ffmpeg_exe(), '-v', 'error', '-ss', str(OFF)] + (['-t', str(DUR)] if DUR else []) + ['-i', SRC, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
y = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32)
if y.size < NFFT:
    raise SystemExit('音频太短或读不出来：' + SRC)

win = np.hanning(NFFT).astype(np.float32)
n = 1 + (y.size - NFFT) // HOP
f = np.fft.rfftfreq(NFFT, 1 / SR)
vb, lb = (f > 300) & (f < 3000), (f > 60) & (f < 250)
band = np.empty(n, np.float32); low = np.empty(n, np.float32); full = np.empty(n, np.float32)
for s in range(0, n, 512):  # 分块算，省内存
    idx = np.arange(s, min(n, s + 512))
    fr = np.stack([y[i * HOP:i * HOP + NFFT] for i in idx]) * win
    S = np.abs(np.fft.rfft(fr, axis=1))
    band[idx] = S[:, vb].sum(1); low[idx] = S[:, lb].sum(1); full[idx] = S.sum(1)
t = np.arange(n) * HOP / SR + OFF
v = band / (np.percentile(band, 95) + 1e-9)
vf = full / (np.percentile(full, 95) + 1e-9)
ratio = band / (low + 1e-6)
ratio = ratio / (np.percentile(ratio, 95) + 1e-9)

lines = []
end = OFF + (DUR if DUR else y.size / SR)
for a in np.arange(OFF, end, STEP):
    m = (t >= a) & (t < a + STEP)
    if not m.any():
        continue
    e, ef, r = float(v[m].mean()), float(vf[m].mean()), float(ratio[m].mean())
    film = f'  成片{a - FILM_OFF:7.2f}' if FILM_OFF is not None else ''
    lines.append(f'{a:7.2f}{film}  全{ef:4.2f}  人声/低频{r:4.2f}  人声' + '#' * int(min(e, 1.5) * 40))
open(OUT, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print(f'写好 {OUT}（{len(lines)} 格，每格 {STEP} 秒）')
