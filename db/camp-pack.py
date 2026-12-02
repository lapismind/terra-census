# 势力徽标打包：db/raw/art/camplogo/logo_<势力id>.png（510×510，白色带透明）→ public/art/camp/<卡包id>.webp（192×192）
# 卡包 id = 游戏势力表 id = 徽标文件名（大小写不敏感）。卡包清单取自 db/classify.mjs 的 PACK_DEFS。
#   PYTHONIOENCODING=utf-8 python -I db/camp-pack.py
import re
from pathlib import Path
from PIL import Image

here = Path(__file__).resolve().parent
src = here / 'raw/art/camplogo'
dst = here.parent / 'public/art/camp'
dst.mkdir(parents=True, exist_ok=True)

text = (here / 'classify.mjs').read_text(encoding='utf-8')
block = text.split('export const PACK_DEFS = [')[1].split('\n]')[0]
ids = re.findall(r"\['(\w+)', '", block)
files = {f.name.lower(): f for f in src.glob('logo_*.png')}
MAP = {i: files[f'logo_{i}.png'.lower()] for i in ids if f'logo_{i}.png'.lower() in files}
missing = [i for i in ids if i not in MAP]
if missing:
    print('无徽标：', missing)

total = 0
for pid, f in MAP.items():
    im = Image.open(f).convert('RGBA')
    bbox = im.getchannel('A').getbbox()
    im = im.crop(bbox) if bbox else im  # 去掉透明边，按内容缩放
    side = max(im.size)
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    canvas = canvas.resize((192, 192), Image.LANCZOS)
    out = dst / f'{pid}.webp'
    canvas.save(out, 'WEBP', quality=90, method=6)
    total += out.stat().st_size
print(f'OK {len(MAP)} 个，合计 {total / 1e3:.0f} KB')

# 预览：深色底拼图
rows = (len(MAP) + 7) // 8
sheet = Image.new('RGBA', (192 * 8, 192 * rows), (30, 28, 36, 255))
for i, pid in enumerate(MAP):
    sheet.alpha_composite(Image.open(dst / f'{pid}.webp'), ((i % 8) * 192, (i // 8) * 192))
sheet.convert('RGB').save(here / 'raw/art/camp-preview.png')
