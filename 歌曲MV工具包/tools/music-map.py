# 音乐地图：把歌拆成 鼓 / 贝斯 / 人声 / 其他 四轨（Demucs），再从每一轨提取“这件乐器在干什么”，让画面里不同的东西跟不同的乐器走
#   node tools/py.mjs music-map.py <音频或视频> <输出文件夹(一般是 作品/数据)> --from 原曲起 --to 原曲止 [--offset 秒] [--no-stems] [--model htdemucs]
#     --from / --to  只分析原曲这一段（前后各多拆 4 秒做上下文）
#     --offset       成片 0 秒对应原曲第几秒（不给就等于 --from）；输出时刻都是成片时间
#     --no-stems     不分轨（没装 Demucs 时自动这样）：用频段近似各件乐器，精度差一些，名字不变
# 输出（都在输出文件夹里）：
#   stems/          分好的四轨 wav（同一段只拆一次，之后读缓存）
#   music.json      { fps, duration, offset, stems: { drums kick snare hats bass vocals other: { env 每帧强度 0～1, hits { all big mid small } } },
#                     vocals.sustains 人声长音区间, energy 每帧段落能量 0～1, sections [{ t0, t1, level calm|lift|peak }] }
#   music.js        export const MUSIC_MAP = {...}（作品代码 import 它，配 lib/rhythm/music.js 的 musicMap 用）
#   hits.json/.js   旧格式的鼓点（兼容 lib/rhythm/react.js 的老用法）
# Demucs 装在哪：local-env.json 的 demucs.python（node tools/setup.mjs --install demucs 会写好）
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
import os, json, shutil, subprocess, wave
import numpy as np

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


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


def demucs_python():
    try:
        cfg = json.load(open(os.path.join(KIT, 'local-env.json'), encoding='utf-8'))
        p = (cfg.get('demucs') or {}).get('python')
        if p and os.path.exists(p):
            return p
    except Exception:
        pass
    return None


args, opts, flags, pos, i = sys.argv[1:], {}, set(), [], 0
while i < len(args):
    a = args[i]
    if a in ('--no-stems',):
        flags.add(a[2:]); i += 1
    elif a.startswith('--'):
        opts[a[2:]] = args[i + 1]; i += 2
    else:
        pos.append(a); i += 1
if len(pos) < 2:
    print(open(__file__, encoding='utf-8').read().split('import sys')[0]); raise SystemExit(1)
SRC, OUT = pos[:2]
T0 = float(opts.get('from', 0))
T1 = float(opts['to']) if 'to' in opts else None
OFF = float(opts.get('offset', T0))
CTX = 4.0
FPS = 30
os.makedirs(OUT, exist_ok=True)

start = max(0.0, T0 - CTX)
dur_arg = ['-t', str(T1 - start + CTX)] if T1 else []
SR = 44100


def read_wav(p):
    with wave.open(p, 'rb') as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        return a.reshape(-1, w.getnchannels()).mean(1), w.getframerate()


# ---------- 1. 分轨（带缓存） ----------
stem_dir = os.path.join(OUT, 'stems')
key = f'{os.path.abspath(SRC)}|{start:.3f}|{T1}|{opts.get("model", "htdemucs")}'
key_file = os.path.join(stem_dir, 'key.txt')
mix_wav = os.path.join(stem_dir, 'mix.wav')
os.makedirs(stem_dir, exist_ok=True)
subprocess.run([ffmpeg_exe(), '-v', 'error', '-y', '-ss', str(start)] + dur_arg + ['-i', SRC, '-vn', '-ac', '2', '-ar', str(SR), '-c:a', 'pcm_s16le', mix_wav], check=True)
use_stems = 'no-stems' not in flags
NAMES = ['drums', 'bass', 'vocals', 'other']
if use_stems:
    py = demucs_python()
    cached = os.path.exists(key_file) and open(key_file, encoding='utf-8').read() == key and all(os.path.exists(os.path.join(stem_dir, f'{n}.wav')) for n in NAMES)
    if cached:
        print('分轨：读缓存', stem_dir)
    elif not py:
        print('没找到 Demucs（local-env.json 里没有 demucs.python）。改用频段近似。要装：node tools/setup.mjs --install demucs')
        use_stems = False
    else:
        print('分轨中（Demucs，CPU 上一段一两分钟）…')
        r = subprocess.run([py, os.path.join(KIT, 'tools', '_demucs_run.py'), mix_wav, stem_dir, opts.get('model', 'htdemucs')])
        if r.returncode != 0:
            raise SystemExit('Demucs 分轨失败')
        open(key_file, 'w', encoding='utf-8').write(key)

mix, _ = read_wav(mix_wav)
if use_stems:
    ST = {n: read_wav(os.path.join(stem_dir, f'{n}.wav'))[0] for n in NAMES}
else:
    ST = {n: mix for n in NAMES}

# ---------- 2. 频谱工具 ----------
N, HOP = 2048, 256
freqs = np.fft.rfftfreq(N, 1 / SR)
win = np.hanning(N).astype(np.float32)


def spec(y):
    nfr = 1 + (y.size - N) // HOP
    out = np.empty((nfr, freqs.size), np.float32)
    for s0 in range(0, nfr, 512):
        idx = np.arange(s0, min(nfr, s0 + 512))
        fr = np.stack([y[j * HOP:j * HOP + N] for j in idx]) * win
        out[idx] = np.abs(np.fft.rfft(fr, axis=1))
    return out


times = None


def band_flux(S, lo, hi):
    m = (freqs >= lo) & (freqs < hi)
    L = np.log1p(S[:, m] * 30)
    d = np.maximum(0, np.diff(np.vstack([L[:1], L]), axis=0)).sum(1)
    return d


def band_rms(S, lo, hi):
    m = (freqs >= lo) & (freqs < hi)
    return np.sqrt((S[:, m] ** 2).sum(1))


def local_mean(x, w):
    w = max(1, int(w))
    return np.convolve(x, np.ones(w) / w, mode='same')


def peaks_of(F, min_gap=0.07, k=1.4, add=0.04):
    F = F / (np.percentile(F, 99) + 1e-9)
    base = local_mean(F, 0.5 * SR / HOP)
    gap = int(min_gap * SR / HOP)
    cand = [j for j in range(2, len(F) - 2) if F[j] >= F[j - 1] and F[j] >= F[j + 1] and F[j] > base[j] * k + add]
    cand.sort(key=lambda j: -F[j])
    taken = np.zeros(len(F), bool); out = []
    for j in cand:
        if taken[max(0, j - gap):j + gap].any():
            continue
        taken[j] = True; out.append(j)
    out.sort()
    return out, F


def tiers(ts, ss):
    if not ts:
        return {'all': [], 'big': [], 'mid': [], 'small': []}
    S = np.array(ss); q85, q50 = np.quantile(S, 0.85), np.quantile(S, 0.5)
    big = [t for t, s in zip(ts, ss) if s >= q85]
    mid = [t for t, s in zip(ts, ss) if q50 <= s < q85]
    small = [t for t, s in zip(ts, ss) if s < q50]
    return {'all': ts, 'big': big, 'mid': mid, 'small': small}


# 数组覆盖成片时间 0 到片段结尾（--offset 和 --from 不同时，片段从 from - offset 开始，前面是空的）
DUR = (T1 - OFF) if T1 else (mix.size / SR + start - OFF)
NF = int(round(DUR * FPS)) + 1
ftimes = np.arange(NF) / FPS


def to_film(j):
    return (j * HOP + N / 2) / SR + start - OFF


def env_frames(x, attack=0.02, release=0.18):
    """逐帧包络：先按分析帧平滑（快起慢落），再按 30fps 取样，按这一段的 95 分位归一化"""
    a_up, a_dn = np.exp(-HOP / SR / attack), np.exp(-HOP / SR / release)
    y = np.empty_like(x); v = 0.0
    for j, s in enumerate(x):
        v = a_up * v + (1 - a_up) * s if s > v else a_dn * v + (1 - a_dn) * s
        y[j] = v
    t = (np.arange(len(y)) * HOP + N / 2) / SR + start - OFF
    e = np.interp(ftimes, t, y)
    db = 20 * np.log10(e + 1e-6)
    hi = np.percentile(db, 97); lo = hi - 30
    return np.clip((db - lo) / (hi - lo), 0, 1)


def collect(peaks, F):
    ts, ss = [], []
    for j in peaks:
        t = to_film(j)
        if -0.02 <= t <= DUR + 0.02:
            ts.append(round(float(t), 3)); ss.append(float(F[j]))
    return ts, ss


res = {'fps': FPS, 'duration': round(DUR, 3), 'offset': OFF, 'source': os.path.abspath(SRC), 'from': T0, 'to': T1,
       'separated': use_stems, 'stems': {}}
R = res['stems']

# ---------- 3. 鼓：整体 + 底鼓 / 军鼓 / 镲 ----------
SD = spec(ST['drums'])
for name, (lo, hi), gap, k, add in [('drums', (30, 10000), 0.08, 1.45, 0.06), ('kick', (30, 150), 0.15, 1.7, 0.12), ('snare', (180, 5000), 0.13, 1.7, 0.12), ('hats', (6000, 16000), 0.07, 1.5, 0.08)]:
    if not use_stems and name == 'snare':
        lo, hi = 1500, 6000
    F = band_flux(SD, lo, hi)
    pk, Fn = peaks_of(F, gap, k, add)
    ts, ss = collect(pk, Fn)
    R[name] = {'env': [round(float(v), 3) for v in env_frames(band_rms(SD, lo, hi), 0.005, 0.12)], 'hits': tiers(ts, ss)}
# 底鼓和军鼓在同一时刻时，按频段能量比只留更像的那一个（避免一下鼓被两边都算）
# ---------- 4. 贝斯、人声、其他 ----------
for name, (lo, hi), att, rel, gap in [('bass', (35, 300), 0.03, 0.3, 0.12), ('vocals', (150, 6000), 0.03, 0.2, 0.12), ('other', (150, 9000), 0.05, 0.4, 0.15)]:
    Sx = spec(ST[name])
    F = band_flux(Sx, lo, hi)
    pk, Fn = peaks_of(F, gap, 1.5, 0.08)
    ts, ss = collect(pk, Fn)
    R[name] = {'env': [round(float(v), 3) for v in env_frames(band_rms(Sx, lo, hi), att, rel)], 'hits': tiers(ts, ss)}

# 人声长音：人声包络持续偏高、且 0.45 秒内没有新的起音
ve = np.array(R['vocals']['env']); vh = R['vocals']['hits']['all']
sus = []
on = ve > 0.55
j = 0
while j < NF:
    if on[j]:
        k = j
        while k < NF and on[k]:
            k += 1
        t0, t1 = j / FPS, k / FPS
        # 区间里按起音切开，找出最长的那段“没有新起音”的
        cuts = [t0] + [h for h in vh if t0 < h < t1] + [t1]
        for a, b in zip(cuts[:-1], cuts[1:]):
            if b - a >= 0.6:
                sus.append([round(a + 0.05, 3), round(b, 3)])
        j = k
    else:
        j += 1
R['vocals']['sustains'] = sus

# ---------- 5. 段落能量（慢变化）和段落 ----------
mixS = spec(mix)
loud = env_frames(band_rms(mixS, 30, 12000), 0.1, 0.6)
dens = np.zeros(NF)
for t in R['drums']['hits']['all']:
    f = int(round(t * FPS))
    if 0 <= f < NF:
        dens[f] += 1
dens = local_mean(dens, FPS * 2) * FPS
dens = dens / (dens.max() + 1e-9)
voc = local_mean(np.array(R['vocals']['env']), FPS)
raw = 0.55 * local_mean(loud, FPS * 2) + 0.3 * dens + 0.15 * voc
lo, hi = np.percentile(raw, 5), np.percentile(raw, 95)
energy = np.clip((raw - lo) / (hi - lo + 1e-9), 0, 1) if hi - lo > 0.06 else np.full(NF, 0.6)
energy = local_mean(energy, FPS)
res['energy'] = [round(float(v), 3) for v in energy]
lv = np.where(energy > 0.68, 2, np.where(energy > 0.38, 1, 0))
names = ['calm', 'lift', 'peak']
secs = []
j = 0
while j < NF:
    k = j
    while k < NF and lv[k] == lv[j]:
        k += 1
    secs.append([j / FPS, k / FPS, int(lv[j])]); j = k
# 合并太短的段落（< 1.5 秒）进前一段
merged = []
for s in secs:
    if merged and (s[1] - s[0] < 1.5):
        merged[-1][1] = s[1]
    else:
        merged.append(s)
res['sections'] = [{'t0': round(a, 3), 't1': round(b, 3), 'level': names[l]} for a, b, l in merged]

# ---------- 6. 写文件 ----------
json.dump(res, open(os.path.join(OUT, 'music.json'), 'w', encoding='utf-8'), ensure_ascii=False)
open(os.path.join(OUT, 'music.js'), 'w', encoding='utf-8').write('// tools/music-map.py 生成，不要手改\nexport const MUSIC_MAP = ' + json.dumps(res, ensure_ascii=False) + ';\n')
# 兼容旧格式（react.js 的 HITS）
d = R['drums']['hits']
old = {'source': res['source'], 'from': T0, 'to': T1, 'offset': OFF, 'big': d['big'], 'mid': d['mid'], 'small': d['small'],
       'hits': [{'t': t, 'tier': 1 if t in d['big'] else 2 if t in d['mid'] else 3} for t in d['all']]}
json.dump(old, open(os.path.join(OUT, 'hits.json'), 'w', encoding='utf-8'), ensure_ascii=False)
open(os.path.join(OUT, 'hits.js'), 'w', encoding='utf-8').write('// 由 tools/music-map.py 生成\nexport const HITS = ' + json.dumps(old, ensure_ascii=False) + ';\n')

# ---------- 7. 打印摘要 ----------
print(f'\n成片 {DUR:.2f} 秒，{"已分轨（Demucs）" if use_stems else "未分轨（频段近似）"}')
for n in ['kick', 'snare', 'hats', 'bass', 'vocals', 'other']:
    h = R[n]['hits']
    print(f'  {n:7s} 起音 {len(h["all"]):3d}（大 {len(h["big"])} / 中 {len(h["mid"])} / 小 {len(h["small"])}）  平均强度 {np.mean(R[n]["env"]):.2f}')
print('  人声长音：' + '，'.join(f'{a:.2f}–{b:.2f}' for a, b in sus) if sus else '  人声长音：无')
print('  段落：' + '  '.join(f'{s["t0"]:.1f}–{s["t1"]:.1f} {s["level"]}' for s in res['sections']))
# 能量曲线（每 0.5 秒一格）
row = ''.join(' ▁▂▃▄▅▆▇█'[min(8, int(energy[int(k * FPS / 2)] * 8.99))] for k in range(int(DUR * 2)))
print('  能量：' + row)
print('写好：' + os.path.join(OUT, 'music.json') + ' / music.js / hits.json / hits.js')
