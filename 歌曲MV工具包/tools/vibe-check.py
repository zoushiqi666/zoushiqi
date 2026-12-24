# 成片体检：量一支片子“平不平”，出一页带图的 HTML 报告（可以两版对比）
#   node tools/py.mjs vibe-check.py <成片.mp4> <music.json> <报告.html> [--compare 旧版.mp4] [--labels "v2,v3"] [--json 结果.json]
# 量四件事：
#   1. 分轨卡点率：每一轨（底鼓 / 军鼓 / 镲 / 贝斯 / 人声 / 其他）的重音上，画面里有没有“局部”被打一下。
#      只认局部变化（画面切成 9×16 格，2～70% 的格子明显变化才算）；整屏一起亮 / 一起跳会单独记成“整屏反应”标红
#   2. 活动度热图：每一格有多少时间在动；“死角”= 连续 3 秒以上几乎不动的格子
#   3. 前 3 秒：开头 3 秒里有几个“事件”（画面变化突然变大的峰，或运动突然刹住 / 急变）
#   4. 段落对比：副歌（peak）和安静段（calm）的画面活动、卡点响应密度（music.json 的 sections）
# 参考：大重音局部卡点率 ≥ 85%、整屏反应 ≤ 10%、死角 ≤ 15%、前 3 秒事件 ≥ 3 个
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
import os, json, shutil, subprocess, base64, io
import numpy as np
from PIL import Image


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
        raise SystemExit('找不到 ffmpeg')


args, opts, pos, i = sys.argv[1:], {}, [], 0
while i < len(args):
    if args[i].startswith('--'):
        opts[args[i][2:]] = args[i + 1]; i += 2
    else:
        pos.append(args[i]); i += 1
if len(pos) < 3:
    print(open(__file__, encoding='utf-8').read().split('import sys')[0]); raise SystemExit(1)
VID, MJ, OUT = pos[:3]
M = json.load(open(MJ, encoding='utf-8'))
FPS = 30
GW, GH = 9, 16
SW, SH = 108, 192


def load(path):
    cmd = [ffmpeg_exe(), '-v', 'error', '-i', path, '-vf', f'fps={FPS},scale={SW}:{SH}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, SH, SW, 3).astype(np.float32)
    lum = fr @ np.array([0.299, 0.587, 0.114], np.float32)
    return fr, lum


def analyze(path):
    rgb, L = load(path)
    n = len(L)
    d = np.zeros_like(L)
    d[1:] = L[1:] - L[:-1]
    ad = np.abs(d)
    cw, ch = SW // GW, SH // GH
    cells = ad[:, :GH * ch, :GW * cw].reshape(n, GH, ch, GW, cw).mean(axis=(2, 4))       # 每格平均变化
    signed = d[:, :GH * ch, :GW * cw].reshape(n, GH, ch, GW, cw).mean(axis=(2, 4))
    tot = cells.mean(axis=(1, 2))
    # 切点：整屏变化特别大的帧（不算“反应”）
    cut = tot > np.median(tot) * 6 + 8
    res = {'frames': n, 'path': os.path.abspath(path)}

    def response(f):
        """f 帧附近（f..f+2）的局部反应：返回 (局部格子比例, 是否整屏)"""
        if f < 3 or f + 3 >= n or cut[max(0, f - 1):f + 3].any():
            return None
        base = np.median(cells[max(1, f - 8):f - 1], axis=0)
        peak = cells[f:f + 3].max(axis=0)
        hit = peak > base * 1.8 + 1.2
        frac = hit.mean()
        # 整屏：大多数格子同时、同方向变亮或变暗
        sg = signed[f:f + 3].sum(axis=0)
        same = max((sg > 0.8).mean(), (sg < -0.8).mean())
        glob = frac > 0.7 or (same > 0.75 and abs(sg.mean()) > 2.5)
        return frac, glob

    sync = {}
    for name in ['kick', 'snare', 'hats', 'bass', 'vocals', 'other']:
        st = M['stems'].get(name)
        if not st:
            continue
        for tier in ['big', 'mid']:
            ts = st['hits'].get(tier, [])
            loc = glob = tot_n = 0
            miss = []
            for t in ts:
                r = response(int(round(t * FPS)))
                if r is None:
                    continue
                tot_n += 1
                frac, g = r
                if g:
                    glob += 1
                elif frac >= 0.02:
                    loc += 1
                else:
                    miss.append(round(t, 2))
            sync[f'{name}.{tier}'] = {'n': tot_n, 'local': loc / tot_n if tot_n else 0, 'global': glob / tot_n if tot_n else 0, 'miss': miss[:12]}
    res['sync'] = sync
    # 活动度：每格“在动”的帧比例；死角：最长不动的连续时长
    thr = 1.0
    moving = cells > thr
    moving[cut] = True
    act = moving.mean(axis=0)
    longest = np.zeros((GH, GW))
    for y in range(GH):
        for x in range(GW):
            run = best = 0
            for v in moving[:, y, x]:
                run = 0 if v else run + 1
                best = max(best, run)
            longest[y, x] = best / FPS
    dead = longest >= 3.0
    res['activity'] = float(act.mean())
    res['dead'] = float(dead.mean())
    res['dead_cells'] = int(dead.sum())
    # 前 3 秒的事件：总变化曲线的局部峰
    sm = np.convolve(tot, np.ones(3) / 3, mode='same')
    med = np.median(sm)
    # 事件 = 比前后 1 秒的平均水平明显突出的变化峰（相对本地基线，镜头一直在动的片子也能数出来）
    loc = np.array([np.median(sm[max(0, f - 12):f + 13]) for f in range(n)])
    peaks = [f for f in range(2, min(n - 1, 3 * FPS)) if sm[f] >= sm[f - 1] and sm[f] >= sm[f + 1] and sm[f] > loc[f] * 1.3 + 0.25]
    # 急停 / 急变也算事件：运动量在两三帧里突然大变（比如俯冲后刹住、一下子静止）
    dv = np.abs(np.r_[0, sm[2:] - sm[:-2], 0])
    dloc = np.array([np.median(dv[max(0, f - 12):f + 13]) for f in range(n)])
    peaks += [f for f in range(2, min(n - 1, 3 * FPS)) if dv[f] >= dv[f - 1] and dv[f] >= dv[f + 1] and dv[f] > dloc[f] * 2.2 + 0.5]
    peaks.sort()
    ev = []
    for f in peaks:
        if not ev or f - ev[-1] >= 5:
            ev.append(f)
    res['hook_events'] = len(ev)
    res['hook_times'] = [round(f / FPS, 2) for f in ev]
    # 段落：calm vs peak
    sec = {}
    for s in M.get('sections', []):
        a, b = int(s['t0'] * FPS), min(n, int(s['t1'] * FPS))
        if b - a < 12:
            continue
        lv = s['level']
        sec.setdefault(lv, []).append(float(moving[a:b].mean()))
    res['sections'] = {k: float(np.mean(v)) for k, v in sec.items()}
    # 每秒的整屏亮度跳动（越多越“整屏闪”）
    res['global_flash_per_sec'] = float(((np.abs(signed.mean(axis=(1, 2))) > 2.5) & ~cut).sum() / (n / FPS))
    # 热图：中间一帧 + 活动度 / 死角叠加
    mid = rgb[n // 2].astype(np.uint8)
    img = Image.fromarray(mid).resize((SW * 3, SH * 3), Image.NEAREST).convert('RGBA')
    over = Image.new('RGBA', img.size)
    px = over.load()
    cw3, ch3 = img.size[0] // GW, img.size[1] // GH
    for y in range(GH):
        for x in range(GW):
            a = act[y, x]
            col = (60, 110, 255, 150) if dead[y, x] else (255, int(220 * (1 - min(1, a * 1.6))), 40, int(60 + 120 * min(1, a * 1.6)))
            for yy in range(y * ch3, (y + 1) * ch3):
                for xx in range(x * cw3, (x + 1) * cw3):
                    px[xx, yy] = col
    heat = Image.alpha_composite(img, over).convert('RGB')
    buf = io.BytesIO(); heat.save(buf, 'JPEG', quality=85)
    res['_heat'] = base64.b64encode(buf.getvalue()).decode()
    # 活动曲线（每 0.5 秒一格）
    res['curve'] = [round(float(moving[k:k + 12].mean()), 3) for k in range(0, n, 12)]
    return res


runs = [(opts.get('labels', 'A,B').split(',')[0] if 'compare' in opts else '本片', analyze(VID))]
if 'compare' in opts:
    labels = opts.get('labels', '旧版,新版').split(',')
    runs = [(labels[0], analyze(opts['compare'])), (labels[1], runs[0][1])]


def pct(x):
    return f'{x * 100:.0f}%'


def grade(ok):
    return '<b style="color:#2a8a4a">达标</b>' if ok else '<b style="color:#c0392b">不足</b>'


rows = []
NAMES = {'kick': '底鼓', 'snare': '军鼓', 'hats': '镲', 'bass': '贝斯', 'vocals': '人声', 'other': '其他'}
keys = [k for k in runs[-1][1]['sync']]
html = ['<html><head><meta charset="utf-8"><title>成片体检</title><style>body{font-family:"Microsoft YaHei",sans-serif;background:#faf6ef;color:#3b2a2a;max-width:1100px;margin:auto;padding:24px}table{border-collapse:collapse;margin:12px 0}td,th{border:1px solid #d9cbb8;padding:6px 10px;text-align:center}th{background:#efe3d0}.bar{display:inline-block;height:10px;background:#e8a85a;vertical-align:middle}.g{background:#c0392b}img{border-radius:8px}</style></head><body>']
html.append(f'<h1>成片体检报告</h1><p>音乐地图：{os.path.abspath(MJ)}</p>')
# 汇总
html.append('<h2>一、总览</h2><table><tr><th>指标</th>' + ''.join(f'<th>{l}</th>' for l, _ in runs) + '<th>参考</th></tr>')
def big_local(r):
    v = [r['sync'][k]['local'] for k in r['sync'] if k.endswith('.big') and r['sync'][k]['n']]
    return float(np.mean(v)) if v else 0
def big_global(r):
    v = [r['sync'][k]['global'] for k in r['sync'] if k.endswith('.big') and r['sync'][k]['n']]
    return float(np.mean(v)) if v else 0
summary = [
    ('大重音局部卡点率（各轨平均）', lambda r: pct(big_local(r)), '≥ 85%'),
    ('大重音整屏反应', lambda r: pct(big_global(r)), '≤ 10%'),
    ('整屏亮度跳动（次 / 秒）', lambda r: f"{r['global_flash_per_sec']:.2f}", '≤ 0.3'),
    ('画面活动度（格子在动的时间比例）', lambda r: pct(r['activity']), '越高越“活”，40% 以上'),
    ('死角（≥3 秒不动的格子）', lambda r: f"{pct(r['dead'])}（{r['dead_cells']} 格）", '≤ 15%'),
    ('前 3 秒事件数', lambda r: f"{r['hook_events']}（{', '.join(map(str, r['hook_times']))}）", '≥ 3'),
]
for name, fn, ref in summary:
    html.append(f'<tr><td>{name}</td>' + ''.join(f'<td>{fn(r)}</td>' for _, r in runs) + f'<td>{ref}</td></tr>')
if any(r['sections'] for _, r in runs):
    for lv in ['calm', 'lift', 'peak']:
        if any(lv in r['sections'] for _, r in runs):
            html.append(f'<tr><td>段落活动度：{ {"calm": "安静段", "lift": "推进段", "peak": "副歌 / 高潮"}[lv]}</td>' + ''.join(f'<td>{pct(r["sections"].get(lv, 0))}</td>' for _, r in runs) + '<td>副歌明显高于安静段</td></tr>')
html.append('</table>')
# 分轨
html.append('<h2>二、分轨卡点率（局部反应 / 整屏反应）</h2><table><tr><th>分轨 · 档</th><th>个数</th>' + ''.join(f'<th>{l}</th>' for l, _ in runs) + '</tr>')
for k in keys:
    nm, tier = k.split('.')
    html.append(f'<tr><td>{NAMES.get(nm, nm)} · {"大" if tier == "big" else "中"}</td><td>{runs[-1][1]["sync"][k]["n"]}</td>')
    for _, r in runs:
        s = r['sync'].get(k, {'local': 0, 'global': 0})
        html.append(f'<td><span class="bar" style="width:{int(s["local"] * 120)}px"></span> {pct(s["local"])}' + (f' <span class="bar g" style="width:{int(s["global"] * 120)}px"></span> <span style="color:#c0392b">{pct(s["global"])}</span>' if s['global'] > 0 else '') + '</td>')
    html.append('</tr>')
html.append('</table><p>漏掉的大重音（最后一版）：' + '；'.join(f'{NAMES.get(k.split(".")[0])} {v["miss"]}' for k, v in runs[-1][1]['sync'].items() if k.endswith('.big') and v['miss']) + '</p>')
# 热图
html.append('<h2>三、活动度热图</h2><p>橙红 = 常在动，越深越活；蓝 = 死角（连续 3 秒以上不动）。底图是片子中间一帧。</p><div style="display:flex;gap:24px">')
for l, r in runs:
    html.append(f'<div><h3>{l}</h3><img src="data:image/jpeg;base64,{r["_heat"]}"></div>')
html.append('</div>')
# 活动曲线
html.append('<h2>四、活动曲线（每 0.5 秒）</h2>')
for l, r in runs:
    bars = ''.join(f'<span title="{k * 0.5:.1f}s" style="display:inline-block;width:8px;margin-right:1px;height:{int(v * 120)}px;background:#e8a85a;vertical-align:bottom"></span>' for k, v in enumerate(r['curve']))
    html.append(f'<p><b>{l}</b><br><span style="display:inline-block;height:124px">{bars}</span></p>')
html.append('</body></html>')
open(OUT, 'w', encoding='utf-8').write(''.join(html))
if 'json' in opts:
    json.dump([{k: v for k, v in r.items() if not k.startswith('_')} | {'label': l} for l, r in runs], open(opts['json'], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for l, r in runs:
    print(f'【{l}】大重音局部卡点 {pct(big_local(r))}，整屏反应 {pct(big_global(r))}，活动度 {pct(r["activity"])}，死角 {pct(r["dead"])}，前 3 秒事件 {r["hook_events"]}，整屏跳动 {r["global_flash_per_sec"]:.2f}/秒')
print('报告：' + os.path.abspath(OUT))
