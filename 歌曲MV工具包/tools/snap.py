# 卡点检查：给一串时刻（动作、转场、字卡），看每个离最近的拍点 / 半拍差多少毫秒，并给出建议改成的时刻
#   node tools/py.mjs snap.py <beatgrid.json> <时刻…>           例：... snap.py beatgrid.json 4.38 7.99-8.21 10.98
#   node tools/py.mjs snap.py <beatgrid.json> --file 时刻.txt    每行一个时刻或区间，# 后面是备注
# 区间写成 起-止（比如转场 18.66-18.86），起点和终点分别检查：常见做法是转场从半拍起、终点落在拍上
# 差 40 毫秒以内（24fps 下一帧）算已卡上；小节强拍标 ★
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import json

g = json.load(open(sys.argv[1]))
bpm, beat0 = g['bpm'], g['beat0']
per = 60 / bpm
down0 = g.get('downFrom', 0)
items = []
if len(sys.argv) > 2 and sys.argv[2] == '--file':
    for line in open(sys.argv[3], encoding='utf-8'):
        s, _, note = line.partition('#')
        if s.strip():
            items.append((s.strip(), note.strip()))
else:
    items = [(x, '') for x in sys.argv[2:]]


def check(t):
    k = round((t - beat0) / per)
    kb = beat0 + k * per
    h = round((t - beat0) / per * 2)
    hb = beat0 + h * per / 2
    off_b, off_h = (t - kb) * 1000, (t - hb) * 1000
    star = '★' if (k - down0) % 4 == 0 else ' '
    ok = '拍上' if abs(off_b) <= 40 else ('半拍' if abs(off_h) <= 40 else f'没卡上，建议 {kb:.2f}（拍）或 {hb:.2f}（半拍）')
    return f'{t:7.3f}s 第{k:>3d}拍{star} 差{off_b:+5.0f}ms {ok}'


print(f'BPM {bpm}  每拍 {per:.4f}s  第 0 拍 {beat0}s')
for s, note in items:
    parts = [float(x) for x in s.replace('–', '-').split('-') if x]
    print('  →  '.join(check(t) for t in parts) + (f'   {note}' if note else ''))
