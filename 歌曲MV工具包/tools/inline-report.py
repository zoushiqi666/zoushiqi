# 把自己手写的 HTML 报告里 <img src="xxx.jpg/png"> 换成内嵌的 base64，得到一个单文件报告
#   node tools/py.mjs inline-report.py <源html> <输出html>
# （用 report.py 从 JSON 生成的报告已经是内嵌的，不需要再跑这个）
import sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # 中文输出不乱码
import sys, os, re, base64, io
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
base = os.path.dirname(os.path.abspath(src))
page = open(src, encoding='utf-8').read()


def rep(m):
    im = Image.open(os.path.join(base, m.group(1))).convert('RGB')
    if im.width > 1100:
        im = im.resize((1100, round(im.height * 1100 / im.width)))
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=82)
    return 'src="data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode() + '"'


page = re.sub(r'src="([^"]+\.(?:jpg|jpeg|png))"', rep, page)
open(dst, 'w', encoding='utf-8').write(page)
print(dst, round(len(page) / 1e6, 1), 'MB')
