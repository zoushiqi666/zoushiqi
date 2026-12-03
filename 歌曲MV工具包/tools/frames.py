# 抽帧：按固定间隔，或按给定的时刻，从视频里取帧存成 PNG
# 文件名是 <前缀>-<秒>.png，后面的联系表、取色、并排对比都按这个时间配对
#   node tools/py.mjs frames.py <视频> <输出文件夹> [--every 0.5] [--from 0] [--to 结尾] [--times "1.2 3 4.5"] [--prefix ref] [--height 720]
# 不给 --times 时按 --every 间隔抽；--height 把帧缩到这个高度（宽度按比例），默认原尺寸
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import os, re, subprocess, argparse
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


ap = argparse.ArgumentParser()
ap.add_argument('video')
ap.add_argument('out')
ap.add_argument('--every', type=float, default=0.5)
ap.add_argument('--from', dest='a', type=float, default=0)
ap.add_argument('--to', dest='b', type=float)
ap.add_argument('--times')
ap.add_argument('--prefix', default='ref')
ap.add_argument('--height', type=int)
o = ap.parse_args()
FF = ffmpeg_exe()
os.makedirs(o.out, exist_ok=True)
if o.times:
    ts = [float(x) for x in o.times.replace(',', ' ').split()]
else:
    if o.b is None:
        info = subprocess.run([FF, '-i', o.video], capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr
        h, m, s = re.search(r'Duration: (\d+):(\d+):([\d.]+)', info).groups()
        o.b = int(h) * 3600 + int(m) * 60 + float(s) - 0.05
    ts, k = [], 0
    while o.a + k * o.every <= o.b + 1e-6:
        ts.append(round(o.a + k * o.every, 3))
        k += 1
vf = ['-vf', f'scale=-2:{o.height}'] if o.height else []
for t in ts:
    dst = os.path.join(o.out, f'{o.prefix}-{t:g}.png')
    subprocess.run([FF, '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', o.video, '-frames:v', '1', *vf, dst], check=True)
print(f'抽了 {len(ts)} 帧 → {o.out}')
