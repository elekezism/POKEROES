# Renders chosen frames large, side by side, for close inspection.
# Usage: python tools/art/zoom.py <framesdir> <png> <scale> id:anim:frame ...
import json, sys
from PIL import Image
d, png, k = sys.argv[1], sys.argv[2], int(sys.argv[3])
idx = {f"{e['id']}:{e['anim']}:{e['f']}": e for e in json.load(open(f'{d}/index.json'))}
ims = []
for key in sys.argv[4:]:
    e = idx[key]
    im = Image.frombytes('RGBA', (e['w'], e['h']), open(f"{d}/{e['file']}", 'rb').read())
    im = im.crop(im.getbbox() or (0, 0, 1, 1))
    ims.append(im.resize((im.width * k, im.height * k), Image.NEAREST))
W = sum(i.width for i in ims) + 8 * len(ims); H = max(i.height for i in ims)
out = Image.new('RGBA', (W, H), (60, 56, 80, 255)); x = 0
for i in ims: out.alpha_composite(i, (x, H - i.height)); x += i.width + 8
out.save(png); print(out.size)
