# 半身像打包：db/raw/art/charpor/<char_id>_{1|2}.png → public/art/bust/<char_id>.webp
# 优先 _1（精一/默认），没有才用 _2。原图 180×360，转 webp 只为减小体积。
#   python db/art-pack.py
import re
from pathlib import Path
from PIL import Image

here = Path(__file__).resolve().parent
src = here / 'raw/art/charpor'
dst = here.parent / 'public/art/bust'
dst.mkdir(parents=True, exist_ok=True)

best = {}
for f in sorted(src.glob('char_*.png')):
    m = re.match(r'(char_.+?)_(1|2)\.png$', f.name)
    if not m:
        continue
    cid, pose = m.group(1), m.group(2)
    if cid not in best or pose == '1':
        best[cid] = f

total = 0
for cid, f in best.items():
    out = dst / f'{cid}.webp'
    Image.open(f).convert('RGBA').save(out, 'WEBP', quality=88, method=6)
    total += out.stat().st_size
print(f'OK {len(best)} 张 → {dst}，合计 {total / 1e6:.1f} MB')
