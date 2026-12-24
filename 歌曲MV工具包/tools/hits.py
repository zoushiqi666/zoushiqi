# 节拍地图：从音频里找出真实的鼓点和重音（底鼓、军鼓 / 镲 / 扫弦、整体重音），分成大 / 中 / 小三档，卡点就照它卡
#   node tools/py.mjs hits.py <音频或视频> <输出.json> [--from 秒 --to 秒] [--offset 秒] [--grid beatgrid.json]
#     --from / --to   只分析原曲这一段（不给就整首）
#     --offset        成片 0 秒对应原曲第几秒（不给就等于 --from）；输出里的时刻都是成片时间
#     --grid          beatgrid.py 的结果（最好带 --offset 测的，里面有 film）。给了就额外算每一拍、每个半拍有多重，
#                     看出这首歌“重在第几拍”（流行 / 摇滚多半重在 2、4 拍的军鼓），以及哪几个小节在渐强
# 为什么要它：节拍网格只知道“哪里有拍”，不知道“哪一下最响”。这首歌真正的重音可能在反拍、在半拍上的切分底鼓、在加花里，
#   只照网格卡会卡得少、卡得平。代码里用 lib/rhythm/react.js 的 pulse / punch / bounce 读这份 json，让画面跟着真实鼓点动
# 输出：
#   hits：[{ t 成片时刻（已校正到起音）, s 强度 0～1, tier 1 大 / 2 中 / 3 小, kick 底鼓分, snare 高频分 }]（按时间排）
#   big / mid / small：三档各自的时刻列表（直接给 react.js 用）
#   另外写一份同名的 .js 模块（export const HITS），作品代码 import 它
#   beats（给了 --grid 时）：每一拍 { k, t, pos 小节里第几拍 0～3, s 强度, half 后半拍强度 }
#   profile：小节里 4 个位置的平均强度；barEnergy：每小节的能量；builds：能量明显上升的小节
# 时间精度：每 5.8 毫秒一格；30fps 下一帧是 33.3 毫秒，足够逐帧卡
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
import os, json, shutil, subprocess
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
        raise SystemExit('找不到 ffmpeg：请运行 node tools/setup.mjs 检查')


args, opts, i = sys.argv[1:], {}, 0
pos = []
while i < len(args):
    if args[i].startswith('--'):
        opts[args[i][2:]] = args[i + 1]; i += 2
    else:
        pos.append(args[i]); i += 1
if len(pos) < 2:
    print(open(__file__, encoding='utf-8').read().split('import sys')[0]); raise SystemExit(1)
SRC, OUT = pos[:2]
T0 = float(opts.get('from', 0))
T1 = float(opts['to']) if 'to' in opts else None
OFF = float(opts.get('offset', T0))
PAD = 0.5
SR, N, HOP = 22050, 1024, 128

# ---------- 读音频 ----------
start = max(0.0, T0 - PAD)
cmd = [ffmpeg_exe(), '-v', 'error', '-ss', str(start)] + (['-t', str(T1 - start + PAD)] if T1 else []) + ['-i', SRC, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-']
y = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32)
if y.size < N * 4:
    raise SystemExit('音频太短或读不出来')

# ---------- 分频段的起音强度（谱通量） ----------
nfr = 1 + (y.size - N) // HOP
freqs = np.fft.rfftfreq(N, 1 / SR)
BANDS = {'kick': (30, 150), 'body': (150, 1500), 'snare': (1500, 6000), 'full': (30, 8000)}
masks = {k: (freqs >= a) & (freqs < b) for k, (a, b) in BANDS.items()}
win = np.hanning(N).astype(np.float32)
prev = None
env = {k: np.zeros(nfr, np.float32) for k in BANDS}
rms = np.zeros(nfr, np.float32)
for s0 in range(0, nfr, 1024):
    idx = np.arange(s0, min(nfr, s0 + 1024))
    fr = np.stack([y[j * HOP:j * HOP + N] for j in idx]) * win
    mag = np.log1p(np.abs(np.fft.rfft(fr, axis=1)) * 40)
    rms[idx] = np.sqrt((fr ** 2).mean(1))
    m2 = np.vstack([prev[None, :] if prev is not None else mag[:1], mag])
    d = np.maximum(0, np.diff(m2, axis=0))
    for k, m in masks.items():
        env[k][idx] = d[:, m].sum(1)
    prev = mag[-1]
# 起音时刻：第 j 格的通量是第 j-1、j 两个窗之间的变化，对应窗中心之间
times = (np.arange(nfr) * HOP + N / 2 - HOP / 2) / SR + start - OFF
for k in env:
    e = env[k]; env[k] = np.clip(e / (np.percentile(e, 99) + 1e-9), 0, 1.5)


def local_mean(x, w):
    k = np.ones(w) / w
    return np.convolve(x, k, mode='same')


# ---------- 找重音：整体起音的局部峰，超过附近平均值 ----------
F = env['full']
base = local_mean(F, int(0.6 * SR / HOP))
GAP = int(0.09 * SR / HOP)  # 两个重音至少隔 90 毫秒
cand = [j for j in range(2, nfr - 2) if F[j] >= F[j - 1] and F[j] >= F[j + 1] and F[j] > base[j] * 1.35 + 0.06]
cand.sort(key=lambda j: -F[j])
taken = np.zeros(nfr, bool); peaks = []
for j in cand:
    if taken[max(0, j - GAP):j + GAP].any():
        continue
    taken[j] = True; peaks.append(j)
peaks.sort()
lo_t = (T0 - OFF) if 'from' in opts else times[0]
hi_t = (T1 - OFF) if T1 else times[-1]
peaks = [j for j in peaks if lo_t - 0.02 <= times[j] <= hi_t + 0.02]
if not peaks:
    raise SystemExit('这一段没找到重音')
S = np.array([F[j] for j in peaks])
q88, q60 = np.quantile(S, 0.88), np.quantile(S, 0.6)
hits = []
for j, s in zip(peaks, S):
    tier = 1 if s >= q88 else 2 if s >= q60 else 3
    w = slice(max(0, j - 3), j + 4)
    hits.append({'t': round(float(times[j]), 3), 's': round(float(min(1, s)), 3), 'tier': tier,
                 'kick': round(float(env['kick'][w].max()), 3), 'snare': round(float(env['snare'][w].max()), 3)})

res = {'source': os.path.abspath(SRC), 'from': T0, 'to': T1, 'offset': OFF, 'hits': hits,
       'big': [h['t'] for h in hits if h['tier'] == 1], 'mid': [h['t'] for h in hits if h['tier'] == 2],
       'small': [h['t'] for h in hits if h['tier'] == 3]}

# ---------- 按网格看每一拍 ----------
bars_txt = []
if 'grid' in opts:
    g = json.load(open(opts['grid'], encoding='utf-8'))
    bpm = g['bpm']; per = 60 / bpm
    if 'film' in g and abs(g.get('offset', OFF) - OFF) < 1e-6:
        b0 = g['film']['beat0']  # 成片里第一个小节强拍
    else:
        b0 = g.get('down0', g['beat0']) - OFF
    b0 -= np.ceil((b0 - lo_t) / (4 * per)) * 4 * per  # 往前推到片段开头之前的那个强拍
    def strength(t):
        m = (times >= t - 0.05) & (times <= t + 0.05)
        return float(F[m].max()) if m.any() else 0.0
    beats = []
    k = 0
    while b0 + k * per <= hi_t + 0.01:
        t = b0 + k * per
        if t >= lo_t - 0.01:
            beats.append({'k': k, 't': round(t, 3), 'pos': k % 4, 's': round(strength(t), 3), 'half': round(strength(t + per / 2), 3)})
        k += 1
    res['beats'] = beats
    prof = [float(np.mean([b['s'] for b in beats if b['pos'] == p] or [0])) for p in range(4)]
    res['profile'] = [round(x, 3) for x in prof]
    nb = int(np.ceil((hi_t - b0) / (4 * per)))
    be = []
    for n in range(nb):
        a, b = b0 + n * 4 * per, b0 + (n + 1) * 4 * per
        m = (times >= max(a, lo_t)) & (times < min(b, hi_t))
        be.append(round(float(rms[m].mean()) if m.any() else 0.0, 4))
    mx = max(be) or 1
    res['barEnergy'] = [round(x / mx, 3) for x in be]
    res['builds'] = [round(b0 + n * 4 * per, 3) for n in range(1, nb) if be[n - 1] > 0 and be[n] > be[n - 1] * 1.12]
    # 每小节 8 个半拍格子的文字时间线
    def mark(t):
        near = [h for h in hits if abs(h['t'] - t) <= per / 4]
        if not near:
            return '·'
        return {1: '█', 2: '▓', 3: '░'}[min(h['tier'] for h in near)]
    for n in range(nb):
        a = b0 + n * 4 * per
        if a + 4 * per < lo_t:
            continue
        cells = ''.join(mark(a + q * per / 2) + (' ' if q % 2 else '') for q in range(8))
        bars_txt.append(f'  小节 {n + 1:>2}  {a:7.2f}s  {cells}  能量 {"#" * int(res["barEnergy"][n] * 20)}')

json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# 同时写一份 JS 模块（作品代码直接 import；Node 读 mv.js 时不能直接 import .json）
JS = os.path.splitext(OUT)[0] + '.js'
HEAD = "// 由 tools/hits.py 生成，不要手改。用法：import { HITS } from './数据/hits.js'\n"
open(JS, 'w', encoding='utf-8').write(HEAD + 'export const HITS = ' + json.dumps({k: res[k] for k in ('offset', 'big', 'mid', 'small', 'hits')}, ensure_ascii=False) + ';\n')
print(f'重音 {len(hits)} 个：大 {len(res["big"])} / 中 {len(res["mid"])} / 小 {len(res["small"])}（成片时间，原曲 {OFF} = 成片 0）')
print('大重音：', ' '.join(f'{t:.2f}' for t in res['big']))
if 'profile' in res:
    p = res['profile']; top = int(np.argmax(p))
    print('小节里 4 拍的平均强度：', '  '.join(f'第{i + 1}拍 {v:.2f}' for i, v in enumerate(p)), f' → 这首歌重在第 {top + 1} 拍')
    if res['builds']:
        print('能量明显上升的小节从：', ' '.join(f'{t:.2f}' for t in res['builds']))
    print('时间线（每格半拍：█ 大重音 ▓ 中 ░ 小 · 没有）')
    print('\n'.join(bars_txt))
print('→', OUT, '和', os.path.basename(JS))
