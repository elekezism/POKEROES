# Lays out the frames from tools/art/sheet.mts as one contact sheet per character group.
# Usage: python tools/art/sheet.py <outdir> <png> [scale] [ids,comma,separated]
import json, sys
from PIL import Image
d, png = sys.argv[1], sys.argv[2]
k = int(sys.argv[3]) if len(sys.argv) > 3 else 3
only = sys.argv[4].split(',') if len(sys.argv) > 4 else None
idx = [e for e in json.load(open(f'{d}/index.json')) if not only or e['id'] in only]
rows = {}
for e in idx: rows.setdefault(e['id'], []).append(e)
cw = max(e['w'] for e in idx); ch = max(e['h'] for e in idx)
W = max(len(r) for r in rows.values()) * (cw + 2) * k; H = len(rows) * (ch + 2) * k
sheet = Image.new('RGBA', (W, H), (58, 50, 70, 255))
for y, (rid, r) in enumerate(rows.items()):
    for x, e in enumerate(r):
        im = Image.frombytes('RGBA', (e['w'], e['h']), open(f"{d}/{e['file']}", 'rb').read()).resize((e['w'] * k, e['h'] * k), Image.NEAREST)
        tile = Image.new('RGBA', (cw * k, ch * k), (40 + 12 * (x % 2), 34, 50, 255))
        tile.alpha_composite(im, (0, ch * k - e['h'] * k))
        sheet.paste(tile, (x * (cw + 2) * k, y * (ch + 2) * k))
sheet.save(png)
print(png, sheet.size)
