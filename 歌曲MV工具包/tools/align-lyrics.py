# 音频 + 歌词自动对齐：给每个字算出它被唱出来的时刻（原创 MV 没有字卡可测时用）
#   node tools/py.mjs align-lyrics.py <歌曲音频> <歌词> <输出.json> [选项]
#     <歌词>  .lrc（每句带时间，最准）/ .txt（一行一句，不带时间）/ 带内嵌歌词的 .mp3（自动读出里面的 LRC）
#   选项：
#     --from 秒 --to 秒     只对齐这一段（原曲时间）；不给就整首
#     --offset 秒           成片 0 秒对应原曲第几秒；给了就额外输出成片时间，可以直接贴进 shots.js 的 L
#     --whisper 路径        whisper-cli.exe（不给就按 local-env.json 的 whisper.exe，再找 <Remotion>/whisper-cpp/Release/）
#     --model 路径          ggml 模型文件（不给就在 whisper-cli 同级、上一级目录里找 ggml-large-v3-turbo.bin 等）
#     --raw 路径            复用上次的识别结果（<输出>.whisper.json），不再重新识别，调参数时省时间
#     --lang zh             语言（默认 zh）
#   只读出 MP3 内嵌的歌词（不识别）：node tools/py.mjs align-lyrics.py <歌曲.mp3> --dump-lrc <输出.lrc>
# 原理：
#   1. 用 whisper.cpp 识别这段音频（把正确歌词作为提示词喂给它，认对的字更多），带 DTW 逐 token 时间戳；
#   2. 每句只在它自己的时间窗里找（LRC 的这句开始 - 0.4 秒 到 下一句开始），把识别出的字和正确歌词逐字做序列对齐；
#   3. 认对的字用识别出的时间；没认出来的字在前后两个认对的字之间按字数插值；句首没认出来就用 LRC 的时间。
# 输出：每句 { text, lrc, ts: [每个字的时刻], hit: [这个字是不是识别出来的], rate: 命中率, breaks: [乐句断点] }。
#   breaks 是歌词里空格的位置（第几个字开始是新乐句），make-lyrics.mjs 会带进 lyrics.js，字卡按它自动分行。
#   命中率低于 50% 的句子会标“要人工核对”；这些句子的时刻主要靠插值，建议听一遍再改。
# 唱歌比说话难认：拖音、和声、伴奏都会让识别漏字或认错，所以结果一定要抽查（用 render.mjs look 在几个字的时刻看字卡）。
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
import os, re, json, shutil, struct, subprocess, tempfile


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


KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
opts = {}
pos = []
i = 0
while i < len(args):
    if args[i].startswith('--'):
        opts[args[i][2:]] = args[i + 1]
        i += 2
    else:
        pos.append(args[i])
        i += 1
DUMP = opts.get('dump-lrc')
if len(pos) < (1 if DUMP else 3):
    print(open(__file__, encoding='utf-8').read().split('import sys')[0])
    raise SystemExit(1)
AUDIO, LYR, OUT = (pos + [None, None])[:3] if DUMP else pos[:3]
T_FROM = float(opts['from']) if 'from' in opts else None
T_TO = float(opts['to']) if 'to' in opts else None
OFFSET = float(opts['offset']) if 'offset' in opts else None
LANG = opts.get('lang', 'zh')


# ---------- 读歌词 ----------
def id3_lyrics(path):
    """从 MP3 的 ID3v2 标签里读 USLT（不同步歌词）帧；没有就返回 None"""
    with open(path, 'rb') as f:
        head = f.read(10)
        if head[:3] != b'ID3':
            return None
        ver = head[3]
        size = (head[6] << 21) | (head[7] << 14) | (head[8] << 7) | head[9]
        data = f.read(size)
    p = 0
    while p + 10 <= len(data):
        fid = data[p:p + 4]
        if fid == b'\0\0\0\0':
            break
        raw = data[p + 4:p + 8]
        fs = ((raw[0] << 21) | (raw[1] << 14) | (raw[2] << 7) | raw[3]) if ver == 4 else struct.unpack('>I', raw)[0]
        body = data[p + 10:p + 10 + fs]
        p += 10 + fs
        if fid != b'USLT' or len(body) < 5:
            continue
        enc, rest = body[0], body[4:]
        codec = {0: 'latin-1', 1: 'utf-16', 2: 'utf-16-be', 3: 'utf-8'}[enc]
        term = b'\0\0' if enc in (1, 2) else b'\0'
        k = 0
        while True:  # 跳过内容描述（以 term 结尾，UTF-16 要按 2 字节对齐）
            j = rest.find(term, k)
            if j < 0:
                return None
            if enc in (1, 2) and j % 2:
                k = j + 1
                continue
            break
        return rest[j + len(term):].decode(codec, errors='replace')
    return None


TIME_RE = re.compile(r'\[(\d+):(\d+(?:\.\d+)?)\]')
CREDIT_RE = re.compile(r'^\s*[^\s]{1,8}\s*[:：]')  # “作词 : 赵雷”这类


def parse_lyrics(text):
    lines = []
    for row in text.splitlines():
        tags = TIME_RE.findall(row)
        body = TIME_RE.sub('', row).strip()
        if not body or CREDIT_RE.match(body):
            continue
        if tags:
            for m, s in tags:
                lines.append([int(m) * 60 + float(s), body])
        else:
            lines.append([None, body])
    lines.sort(key=lambda x: (x[0] is None, x[0] or 0))
    return lines


if DUMP:
    txt = id3_lyrics(AUDIO)
    if not txt:
        raise SystemExit('这个 MP3 里没有内嵌歌词')
    open(DUMP, 'w', encoding='utf-8').write(txt)
    print(txt)
    print('→', DUMP)
    raise SystemExit(0)
if LYR.lower().endswith(('.mp3',)):
    txt = id3_lyrics(LYR)
    if not txt:
        raise SystemExit('这个 MP3 里没有内嵌歌词，请另外给一个 .lrc 或 .txt')
elif LYR.lower().endswith(('.lrc', '.txt')):
    txt = open(LYR, encoding='utf-8-sig').read()
else:
    raise SystemExit('歌词请给 .lrc / .txt，或带内嵌歌词的 .mp3')
LINES = parse_lyrics(txt)
timed = all(t is not None for t, _ in LINES)
if timed and (T_FROM is not None or T_TO is not None):
    lo, hi = T_FROM or 0, T_TO or 1e9
    LINES = [l for l in LINES if lo - 0.5 <= l[0] < hi]
if not LINES:
    raise SystemExit('这一段里没有歌词')

CH = lambda s: [c for c in s if not c.isspace() and c not in '，,。.！!？?、；;：:“”"\'（）()《》…—-']


# ---------- 找 whisper ----------
def find_whisper():
    cfg = {}
    try:
        cfg = json.load(open(os.path.join(KIT, 'local-env.json'), encoding='utf-8'))
    except Exception:
        pass
    exe = opts.get('whisper') or (cfg.get('whisper') or {}).get('exe')
    if not exe and cfg.get('remotionHome'):
        for sub in (('Release', 'whisper-cli.exe'), ('build', 'bin', 'whisper-cli.exe'), ('build', 'bin', 'whisper-cli'), ('main',)):
            c = os.path.join(cfg['remotionHome'], 'whisper-cpp', *sub)
            if os.path.exists(c):
                exe = c
                break
    if not exe or not os.path.exists(exe):
        raise SystemExit('找不到 whisper-cli。先运行 node tools/setup.mjs --install whisper（会先说明要下载什么、多大），或用 --whisper 指定')
    model = opts.get('model') or (cfg.get('whisper') or {}).get('model')
    if not model:
        d = os.path.dirname(exe)
        for name in ('ggml-large-v3-turbo.bin', 'ggml-large-v3.bin', 'ggml-medium.bin', 'ggml-small.bin', 'ggml-base.bin'):
            for folder in (d, os.path.dirname(d), os.path.dirname(os.path.dirname(d))):
                if os.path.exists(os.path.join(folder, name)):
                    model = os.path.join(folder, name)
                    break
            if model:
                break
    if not model or not os.path.exists(model):
        raise SystemExit('找不到识别模型（ggml-*.bin），用 --model 指定')
    return exe, model


def dtw_name(model):
    n = os.path.basename(model).replace('ggml-', '').replace('.bin', '')
    return n.replace('-', '.') if n in ('large-v3-turbo', 'large-v3', 'large-v2', 'large-v1', 'medium', 'small', 'base', 'tiny') else None


# ---------- 识别 ----------
# 有 LRC 时每句单独切一小段识别（提示词只给这一句）：整首一起识别时，whisper 会在纯伴奏里照着提示词“念”出后面的歌词，
# 还会陷进重复循环；分句识别就不会串段。没有时间的 .txt 只能整段识别。
def is_cjk(c):
    return '一' <= c <= '鿿' or '㐀' <= c <= '䶿'


def is_ok(c):
    return is_cjk(c) or c.isascii() or c in '，。！？、；：“”‘’（）《》…—　'


def chars_from_json(raw, clip0):
    """中文一个字常被拆成几个 token（UTF-8 字节碎片），跨段按字节拼回去再切成字；每个字的时刻取它第一个 token 的时间"""
    J = json.loads(raw.decode('utf-8', 'surrogateescape'))
    rec, buf, t_first, ps = [], b'', None, []
    for seg in J.get('transcription', []):
        for tok in seg.get('tokens', []):
            tx = tok.get('text', '')
            if tx.startswith('[_') or tx.startswith('<|'):
                continue
            b = tx.encode('utf-8', 'surrogateescape')
            if not b:
                continue
            td = tok.get('t_dtw', -1)
            tt = td / 100.0 if td is not None and td >= 0 else tok['offsets']['from'] / 1000.0
            if not buf:
                t_first = tt
            buf += b
            ps.append(tok.get('p', 0))
            # 模型偶尔吐出 GBK 编码的汉字（2 字节）：按 UTF-8 读会变成“Ӱ”这类怪字或读不出来，这时改按 GBK 读
            s, waiting = None, False
            try:
                s = buf.decode('utf-8')
                if any(not is_ok(c) for c in s):
                    s = None
            except UnicodeDecodeError as e:
                waiting = e.reason == 'unexpected end of data'  # UTF-8 字还没拼完，先别按 GBK 读
            if s is None and not waiting:
                try:
                    g = buf.decode('gbk')
                    if g and all(is_cjk(c) for c in g):
                        s = g
                except UnicodeDecodeError:
                    pass
            if s is None:
                if len(buf) > 8:
                    buf, ps = b'', []  # 坏字节，丢掉
                continue
            for c in CH(s):
                rec.append((c, round(clip0 + t_first, 3), round(sum(ps) / len(ps), 3)))
            buf, ps = b'', []
    return rec


def transcribe(exe, model, tmp, a, b, prompt, tag, retry=False):
    wav = os.path.join(tmp, tag + '.wav')
    subprocess.run([ffmpeg_exe(), '-v', 'error', '-y', '-ss', str(a), '-t', str(b - a), '-i', AUDIO, '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav], check=True)
    base = os.path.join(tmp, tag)
    wc = [exe, '-m', model, '-f', wav, '-l', LANG, '-ojf', '-of', base, '-t', str(max(2, (os.cpu_count() or 4) - 1)), '-ml', '1']
    # 第一次：关掉温度回退（更稳、不容易乱编）；重试时打开回退、加大搜索宽度
    wc += ['-bs', '8', '-bo', '8'] if retry else ['-nf']
    # Windows 上命令行参数按系统代码页（中文系统是 GBK）传给 whisper-cli，中文提示词会变成乱码、把识别带偏，所以只在非 Windows 上用
    if prompt and (os.name != 'nt' or prompt.isascii()):
        wc += ['--prompt', prompt]
    dn = dtw_name(model)
    if dn:
        wc += ['-dtw', dn]
    r = subprocess.run(wc, capture_output=True)
    if r.returncode != 0 or not os.path.exists(base + '.json'):
        print(r.stderr.decode('utf-8', 'replace')[-2000:])
        raise SystemExit('whisper 识别失败')
    return chars_from_json(open(base + '.json', 'rb').read(), a)


RAW = opts.get('raw') or (OUT[:-5] if OUT.endswith('.json') else OUT) + '.whisper.json'
if 'raw' in opts and os.path.exists(RAW):
    PER = json.load(open(RAW, encoding='utf-8'))  # [[字, 秒, 概率], …] 每句一组
else:
    exe, model = find_whisper()
    tmp = tempfile.mkdtemp(prefix='align-')
    PER = []
    if timed:
        for k, (t0, text) in enumerate(LINES):
            t_next = LINES[k + 1][0] if k + 1 < len(LINES) else (T_TO if T_TO is not None else t0 + 12)
            a, b = max(0.0, t0 - 0.6), min(t_next + 0.3, t0 + 14)
            print(f'识别第 {k + 1}/{len(LINES)} 句：{text}', flush=True)
            rec = transcribe(exe, model, tmp, a, b, text, f'l{k}')
            want = set(CH(text))
            score = lambda r: len(want & {c for c, _, _ in r}) / max(1, len(want))
            if score(rec) < 0.4:  # 认出来的字太少（常见是在伴奏里“幻听”成别的话）：换参数、窗口稍挪再试一次，取好的
                rec2 = transcribe(exe, model, tmp, max(0.0, t0 - 0.3), min(t_next + 0.6, t0 + 14), text, f'l{k}b', retry=True)
                print(f'  命中太少（{score(rec) * 100:.0f}%），重试后 {score(rec2) * 100:.0f}%', flush=True)
                if score(rec2) > score(rec):
                    rec = rec2
            PER.append(rec)
    else:
        a = T_FROM or 0.0
        b = T_TO if T_TO is not None else a + 600
        print('识别中（整段音频）…', flush=True)
        PER.append(transcribe(exe, model, tmp, a, b, '，'.join(t for _, t in LINES)[:180], 'all'))
    shutil.rmtree(tmp, ignore_errors=True)
    json.dump(PER, open(RAW, 'w', encoding='utf-8'), ensure_ascii=False)
REC = sorted([tuple(r) for grp in PER for r in grp], key=lambda x: x[1])


# ---------- 对齐 ----------
def align(target, rec):
    """全局序列对齐：target 字串 vs 识别出的字（带时刻）。返回每个 target 字匹配到的 rec 下标或 None"""
    n, m = len(target), len(rec)
    GAP_T, GAP_R, MATCH, MIS = -1.0, -0.4, 3.0, -1.2
    S = [[0.0] * (m + 1) for _ in range(n + 1)]
    P = [[0] * (m + 1) for _ in range(n + 1)]
    for a in range(1, n + 1):
        S[a][0] = a * GAP_T
        P[a][0] = 1
    for b in range(1, m + 1):
        S[0][b] = 0.0  # 句首前多出来的识别字不扣分
        P[0][b] = 2
    for a in range(1, n + 1):
        for b in range(1, m + 1):
            d = S[a - 1][b - 1] + (MATCH if target[a - 1] == rec[b - 1][0] else MIS)
            u = S[a - 1][b] + GAP_T
            l = S[a][b - 1] + (0.0 if a == n else GAP_R)  # 句尾后多出来的也不扣分
            S[a][b], P[a][b] = max((d, 0), (u, 1), (l, 2))
    res = [None] * n
    a, b = n, m
    while a > 0 and b > 0:
        if P[a][b] == 0:
            if target[a - 1] == rec[b - 1][0]:
                res[a - 1] = b - 1
            a, b = a - 1, b - 1
        elif P[a][b] == 1:
            a -= 1
        else:
            b -= 1
    return res


out_lines = []
for k, (t0, text) in enumerate(LINES):
    chars = CH(text)
    t_next = LINES[k + 1][0] if k + 1 < len(LINES) and LINES[k + 1][0] is not None else (T_TO if T_TO is not None else 1e9)
    if t0 is not None and len(PER) == len(LINES):
        win = [tuple(r) for r in PER[k] if t0 - 0.6 <= r[1] < t_next + 0.2]
    elif t0 is not None:
        win = [r for r in REC if t0 - 0.4 <= r[1] < t_next - 0.05]
    else:
        win = REC
    idx = align(chars, win)
    ts = [win[j][1] if j is not None else None for j in idx]
    # 保证时间单调递增：和前一个命中字冲突的命中作废
    last = -1e9
    for q in range(len(ts)):
        if ts[q] is not None:
            if ts[q] <= last + 0.04:
                ts[q] = None
            else:
                last = ts[q]
    hit = [x is not None for x in ts]
    # 句首没认出来：用 LRC 的时间
    if ts and ts[0] is None and t0 is not None:
        ts[0] = t0
    # 插值 / 外推
    known = [q for q in range(len(ts)) if ts[q] is not None]
    if not known:
        ts = [None] * len(ts)
    else:
        for q in range(len(ts)):
            if ts[q] is not None:
                continue
            prev = max([p for p in known if p < q], default=None)
            nxt = min([p for p in known if p > q], default=None)
            if prev is not None and nxt is not None:
                ts[q] = ts[prev] + (ts[nxt] - ts[prev]) * (q - prev) / (nxt - prev)
            elif prev is not None:
                ts[q] = min(ts[prev] + 0.3 * (q - prev), t_next - 0.1 - 0.05 * (len(ts) - 1 - q))
            else:
                ts[q] = ts[nxt] - 0.3 * (nxt - q)
    rate = sum(hit) / max(1, len(hit))
    breaks, n = [], 0
    for part in text.split():
        if n:
            breaks.append(n)
        n += len(CH(part))
    out_lines.append({'text': ''.join(chars), 'lrc': t0, 'ts': [round(x, 2) for x in ts], 'hit': hit, 'rate': round(rate, 2), 'breaks': breaks})

result = {'audio': os.path.abspath(AUDIO), 'from': T_FROM, 'to': T_TO, 'offset': OFFSET, 'lines': out_lines,
          'recognized': ''.join(r[0] for r in REC)}
if OFFSET is not None:
    for l in out_lines:
        l['film'] = [round(x - OFFSET, 2) for x in l['ts']]
json.dump(result, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

print(f'识别出的字：{len(REC)} 个')
for l in out_lines:
    flag = '' if l['rate'] >= 0.5 else '  ← 要人工核对'
    marks = ''.join(c if h else '·' for c, h in zip(l['text'], l['hit']))
    print(f"{l['rate'] * 100:4.0f}%  {marks}{flag}")
    print('      ' + ' '.join(f'{x:.2f}' for x in (l['film'] if OFFSET is not None else l['ts'])))
print('（· 是没认出来、靠插值的字）')
print('→', OUT)
