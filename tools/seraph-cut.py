# The Seraph of Eyes boss sprite (round 31): cut the figure out of each frame of the user's GIF: keep pixels brighter or more saturated than the smoky
# background, grow the mask a little to take in the dark outline, keep only the part joined to
# the figure's centre, and fill holes. Writes cut/fNN.png (RGBA) and a preview sheet.
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src)
frames = []
for i in range(im.n_frames):
    im.seek(i); frames.append(np.asarray(im.convert('RGB')).astype(np.int16))
T = int(sys.argv[3]) if len(sys.argv) > 3 else 70
masks = []
for f in frames:
    mx, mn = f.max(2), f.min(2)
    m = (mx > T) | ((mx - mn) > 45) & (mx > 40)
    m[300:, :] = False          # the BOSSES caption and below
    m[:6, :] = False            # other monsters' feet at the top edge
    m = nd.binary_opening(m, iterations=1)
    m = nd.binary_dilation(m, iterations=2)
    lab, n = nd.label(m)
    keep = np.zeros_like(m)
    big = None
    # every blob that is large, or touches the middle third of the frame
    sizes = nd.sum(m, lab, range(1, n + 1))
    for k, s in enumerate(sizes, 1):
        ys, xs = np.where(lab == k)
        if s > 400: keep |= lab == k; continue
        px = f[lab == k]; sat = (px.max(1) - px.min(1)).mean()
        if s > 30 and 150 < xs.mean() < 490 and ys.mean() < 290 and sat > 60 and px.max(1).mean() > 110:
            keep |= lab == k
    keep = nd.binary_fill_holes(keep)
    masks.append(keep)
# One crop box for all frames, so the figure does not jump.
ys, xs = np.where(np.any(masks, axis=0))
y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
print('box', x0, y0, x1, y1, 'size', x1 - x0, y1 - y0)
import os
os.makedirs(out, exist_ok=True)
for i, (f, m) in enumerate(zip(frames, masks)):
    a = nd.gaussian_filter(m.astype(float), 0.6)
    rgba = np.dstack([f.clip(0, 255), (a * 255).clip(0, 255)]).astype(np.uint8)[y0:y1, x0:x1]
    Image.fromarray(rgba, 'RGBA').save(f'{out}/f{i:02d}.png')
w, h = x1 - x0, y1 - y0
sheet = Image.new('RGBA', (w * 6, h * 5), (90, 40, 120, 255))
for i in range(len(frames)):
    fr = Image.open(f'{out}/f{i:02d}.png'); sheet.alpha_composite(fr, ((i % 6) * w, (i // 6) * h))
sheet.save(f'{out}/preview.png')
