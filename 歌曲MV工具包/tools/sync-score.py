# 卡点率：成片里每个重音上，画面有没有“被打一下”
#   node tools/py.mjs sync-score.py <成片.mp4> <hits.json> [--fps 30] [--scale 2] [--out 报告.json]
#   --scale：分析用的缩略图是 108×192 的几倍（默认 2 = 216×384；越大越能测出细小的动作，也越慢）
#   hits.json 是 tools/hits.py 的结果（成片时间）。两版对比：分别跑一次，看数字
# 做法：把成片缩成 108×192 的灰度图，算每一帧和上一帧的变化量（画面动了多少）；
#   一个重音算“卡上了”：重音前后 1 帧里的变化量，明显高于它前后 0.5 秒的平常水平（≥ 1.6 倍）
#   连续运镜、溶接这类一直在动的画面，平常水平本来就高，只有真的在重音上多动一下才算
# 输出：大 / 中 / 小三档各卡上了百分之多少；漏掉的大重音列表；整小节都没反应的地方（给了 --bpm 和 --beat0 时按小节统计）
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


args, opts, pos, i = sys.argv[1:], {}, [], 0
while i < len(args):
    if args[i].startswith('--'):
        opts[args[i][2:]] = args[i + 1]; i += 2
    else:
        pos.append(args[i]); i += 1
if len(pos) < 2:
    print(open(__file__, encoding='utf-8').read().split('import sys')[0]); raise SystemExit(1)
VID, HJ = pos[:2]
FPS = float(opts.get('fps', 30))
SC = float(opts.get('scale', 2))
w, h = int(108 * SC), int(192 * SC)
raw = subprocess.run([ffmpeg_exe(), '-v', 'error', '-i', VID, '-vf', f'fps={FPS},scale={w}:{h},format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)
chg = np.zeros(len(fr), np.float32)
chg[1:] = np.abs(np.diff(fr, axis=0)).mean((1, 2))
H = json.load(open(HJ, encoding='utf-8'))
WIN = int(round(0.5 * FPS))
# “平常水平”只取重音之间的空档（离任何重音都超过 1 帧的帧），不然鼓点很密、每下都有反应时，基准被反应本身抬高，反而显得没卡上
near_hit = np.zeros(len(chg), bool)
for x in H['hits']:
    f0 = int(round(x['t'] * FPS))
    near_hit[max(0, f0 - 1):f0 + 2] = True


def reacted(t):
    f = int(round(t * FPS))
    if f < 1 or f >= len(chg):
        return None, 0
    peak = chg[max(1, f - 1):f + 2].max()
    idx = np.r_[max(1, f - WIN):max(1, f - 1), f + 2:min(len(chg), f + WIN)]
    gap = idx[~near_hit[idx]] if idx.size else idx
    around = chg[gap] if gap.size >= 3 else chg[idx]
    base = float(np.median(around)) if around.size else 0
    ratio = peak / (base + 0.15)
    return ratio >= 1.6 and peak > 0.35, round(float(ratio), 2)


rep = {'video': os.path.abspath(VID), 'tiers': {}, 'missedBig': []}
names = {1: '大', 2: '中', 3: '小'}
lines = []
for tier in (1, 2, 3):
    hs = [x for x in H['hits'] if x['tier'] == tier]
    res = [(x['t'],) + reacted(x['t']) for x in hs]
    res = [r for r in res if r[1] is not None]
    ok = sum(1 for r in res if r[1])
    pct = 100 * ok / max(1, len(res))
    rep['tiers'][names[tier]] = {'total': len(res), 'hit': ok, 'pct': round(pct, 1)}
    lines.append(f'{names[tier]}重音 {len(res):>3} 个，画面跟上 {ok:>3} 个  {pct:5.1f}%  ' + '█' * int(pct / 5))
    rep.setdefault('missed', {})[names[tier]] = [r[0] for r in res if not r[1]]
    if tier == 1:
        rep['missedBig'] = rep['missed']['大']
allh = [x for x in H['hits']]
tot = [(x['tier'],) + reacted(x['t']) for x in allh]
tot = [r for r in tot if r[1] is not None]
wsum = sum({1: 3, 2: 2, 3: 1}[r[0]] for r in tot) or 1
score = 100 * sum({1: 3, 2: 2, 3: 1}[r[0]] for r in tot if r[1]) / wsum
rep['score'] = round(score, 1)
# 按小节看哪里整段没反应
if 'beats' in H:
    bars = {}
    for b in H['beats']:
        bars.setdefault(b['k'] // 4, []).append(b['t'])
    silent = []
    for n, ts in sorted(bars.items()):
        a, b = ts[0], ts[-1] + 0.5
        inbar = [r for x, r in zip(allh, [reacted(x['t']) for x in allh]) if a <= x['t'] < b and r[0] is not None]
        if inbar and not any(r[0] for r in inbar):
            silent.append(round(a, 2))
    rep['silentBars'] = silent
json.dump(rep, open(opts.get('out', os.path.splitext(VID)[0] + '-卡点率.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(os.path.basename(VID))
print('\n'.join('  ' + l for l in lines))
print(f'  综合卡点率（大 ×3、中 ×2、小 ×1 加权）：{score:.1f}%')
for nm in ('大', '中'):
    if rep['missed'].get(nm):
        print(f'  漏掉的{nm}重音：', ' '.join(f'{t:.2f}' for t in rep['missed'][nm]))
if rep.get('silentBars'):
    print('  整小节画面都没跟上的小节从：', ' '.join(f'{t:.2f}' for t in rep['silentBars']))
