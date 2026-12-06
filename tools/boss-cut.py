# Round 31 boss sprites: cut the nine bosses out of the user's "9 more bosses" sheet (a 3 x 3 grid of
# painted figures on black, with a caption under each). Keep pixels brighter than the black
# background, drop the title and captions, find the blobs on the whole sheet and give each one to
# the cell that holds its centre (so a leg or a sound wave that crosses into the next cell stays
# with its own figure), fill holes, soften the edge, crop and save a 256-colour RGBA PNG per boss.
# Usage: python tools/boss-cut.py <sheet.jpg> <out-dir>
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out = sys.argv[1], sys.argv[2]
a = np.asarray(Image.open(src).convert('RGB')).astype(np.int16)
H, W = a.shape[:2]
# Grid columns and rows, read off the sheet: the title is above row 1, each caption below its row.
cols = [(0, 336), (336, 672), (672, W)]
rows = [(58, 343), (366, 678), (700, 1004)]
# The boss ids by cell, in reading order.
ids = ['matron', 'jester', 'abbess', 'pitboss', 'wyrm', 'drowned', 'warden', 'colossus', 'croupier']
T = int(os.environ.get('CUT_T', 26))
os.makedirs(out, exist_ok=True)

m = a.max(2) > T
m[:rows[0][0]] = False
for (_, ry1), nxt in zip(rows, [r[0] for r in rows[1:]] + [H]):
    lo = ry1 - 12
    yel = (a[lo:nxt, :, 0] > 190) & (a[lo:nxt, :, 1] > 160) & (a[lo:nxt, :, 2] < 110)
    txt = np.where(yel.sum(1) > 3)[0]
    if len(txt): m[lo + txt.min() - 6: lo + txt.max() + 6] = False  # the caption line
m = nd.binary_opening(m, iterations=1)
m = nd.binary_dilation(m, iterations=1)
lab, n = nd.label(m)
sizes = nd.sum(m, lab, range(1, n + 1))
cents = nd.center_of_mass(m, lab, range(1, n + 1))


def cell_of(cy, cx):
    ci = next(j for j, (x0, x1) in enumerate(cols) if x0 <= cx < x1)
    ri = next((j for j, (y0, y1) in enumerate(rows) if y0 - 20 <= cy < y1 + 20), None)
    return None if ri is None else ri * 3 + ci


def yellow(k):  # what is left of a caption letter
    px = a[lab == k + 1].mean(0)
    return px[0] > 140 and px[1] > 120 and px[2] < 90


owner = {k + 1: cell_of(*cents[k]) for k in range(n) if sizes[k] >= 40 and not yellow(k)}
info = []
for i, bid in enumerate(ids):
    keep = nd.binary_fill_holes(np.isin(lab, [k for k, c in owner.items() if c == i]))
    ys, xs = np.where(keep)
    by0, by1, bx0, bx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    alpha = nd.gaussian_filter(keep.astype(float), 0.7)
    rgba = np.dstack([a.clip(0, 255), (alpha * 255).clip(0, 255)]).astype(np.uint8)[by0:by1, bx0:bx1]
    img = Image.fromarray(rgba, 'RGBA')
    img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f'{out}/boss-{bid}.png', optimize=True)
    info.append((bid, img.size))
    print(bid, img.size, os.path.getsize(f'{out}/boss-{bid}.png') // 1024, 'KB')

# A preview on purple, to show the edges.
pw = max(s[0] for _, s in info); ph = max(s[1] for _, s in info)
sheet = Image.new('RGBA', (pw * 3, ph * 3), (90, 40, 120, 255))
for i, (bid, _) in enumerate(info):
    sheet.alpha_composite(Image.open(f'{out}/boss-{bid}.png').convert('RGBA'), ((i % 3) * pw, (i // 3) * ph))
sheet.save(f'{out}/preview.png')
