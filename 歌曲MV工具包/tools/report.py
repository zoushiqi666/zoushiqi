# 对比报告：按一份 JSON 写好的内容，生成一个单文件 HTML 报告（图片全部内嵌，发给别人直接打开就能看）
#   node tools/py.mjs report.py <报告.json> <输出.html>
# 报告.json 的格式（参见 templates/对比报告-示例.json）：
#   { "title": "标题", "intro": "开头一段话",
#     "sections": [ { "title": "小节标题", "level": "高 / 中 / 低（可选，优先级标签）", "text": "说明，可多行",
#                     "items": ["要点 1", "要点 2"], "images": ["对比/pair-10.5.jpg", ...] } ] }
# 图片路径相对报告.json 所在文件夹；宽于 1100 像素的图会缩小，统一转成 JPEG 内嵌
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import sys, os, json, html, base64, io
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
base = os.path.dirname(os.path.abspath(src))
R = json.load(open(src, encoding='utf-8'))
esc = lambda s: html.escape(str(s)).replace('\n', '<br>')


def img(p):
    im = Image.open(os.path.join(base, p)).convert('RGB')
    if im.width > 1100:
        im = im.resize((1100, round(im.height * 1100 / im.width)))
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=82)
    return f'<figure><img src="data:image/jpeg;base64,{base64.b64encode(b.getvalue()).decode()}"><figcaption>{esc(os.path.basename(p))}</figcaption></figure>'


COL = {'高': '#d9534f', '中': '#f0ad4e', '低': '#5bc0de'}
parts = [f'<h1>{esc(R.get("title", "对比报告"))}</h1>']
if R.get('intro'):
    parts.append(f'<p class="intro">{esc(R["intro"])}</p>')
for i, s in enumerate(R.get('sections', []), 1):
    tag = f'<span class="tag" style="background:{COL.get(s["level"], "#888")}">{esc(s["level"])}</span>' if s.get('level') else ''
    parts.append(f'<section><h2>{i}. {esc(s.get("title", ""))} {tag}</h2>')
    if s.get('text'):
        parts.append(f'<p>{esc(s["text"])}</p>')
    if s.get('items'):
        parts.append('<ul>' + ''.join(f'<li>{esc(x)}</li>' for x in s['items']) + '</ul>')
    for p in s.get('images', []):
        parts.append(img(p))
    parts.append('</section>')
page = f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(R.get("title", "对比报告"))}</title><style>
body{{font-family:"Microsoft YaHei","PingFang SC",sans-serif;max-width:1160px;margin:24px auto;padding:0 20px;color:#222;background:#faf8f4;line-height:1.7}}
h1{{font-size:28px}} h2{{font-size:21px;margin-top:36px;border-left:5px solid #c8343c;padding-left:10px}}
.intro{{background:#fff;border:1px solid #e5e0d6;padding:12px 16px;border-radius:8px}}
.tag{{color:#fff;font-size:13px;padding:2px 8px;border-radius:10px;vertical-align:middle}}
figure{{margin:14px 0}} img{{max-width:100%;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.15)}} figcaption{{font-size:12px;color:#888}}
</style></head><body>{"".join(parts)}</body></html>'''
open(dst, 'w', encoding='utf-8').write(page)
print(dst, round(len(page) / 1e6, 1), 'MB')
