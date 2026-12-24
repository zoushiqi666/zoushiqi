# 由 stems.py 调用，在 Demucs 自己的 Python 环境里运行（不要直接用）：
#   <demucs 的 python> _demucs_run.py <输入.wav 44.1kHz 立体声 16bit> <输出文件夹> [模型名=htdemucs]
# 只用 numpy + wave 读写，不依赖 torchaudio 的音频后端
import sys, wave, os
import numpy as np
import torch
from demucs.pretrained import get_model
from demucs.apply import apply_model

src, out = sys.argv[1], sys.argv[2]
name = sys.argv[3] if len(sys.argv) > 3 else 'htdemucs'
with wave.open(src, 'rb') as w:
    sr, ch, n = w.getframerate(), w.getnchannels(), w.getnframes()
    a = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
a = a.reshape(-1, ch).T
if ch == 1: a = np.vstack([a, a])
model = get_model(name)
model.eval()
if sr != model.samplerate:
    raise SystemExit(f'采样率要 {model.samplerate}，现在是 {sr}')
wav = torch.from_numpy(a.copy())
ref = wav.mean(0)
wav = (wav - ref.mean()) / (ref.std() + 1e-8)
torch.set_num_threads(max(1, os.cpu_count() or 4))
with torch.no_grad():
    res = apply_model(model, wav[None], device='cpu', shifts=1, split=True, overlap=0.25, progress=False)[0]
res = res * (ref.std() + 1e-8) + ref.mean()
os.makedirs(out, exist_ok=True)
for i, s in enumerate(model.sources):
    x = res[i].numpy().T
    x = np.clip(x, -1, 1)
    with wave.open(os.path.join(out, f'{s}.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print('写好', s)
