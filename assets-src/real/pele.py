# Skin maps: colour relative to its own average (so any tone can be put on), pores and shine. python pele.py <work> <out dir>
import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
W, OUT = sys.argv[1:3]; AB = os.path.join(W, '..', 'aberto', 'skins'); z = np.load(os.path.join(W, 'corpo.npz')); import json; j = json.load(open(os.path.join(W, 'corpo.json'))); body = z['M'][:, j['groups'].index('body')] > .5; keep = body[z['F']].all(1); uv = z['UV'][keep]; N = 2048
im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); [d.polygon([(u * N, (1 - v) * N) for u, v in q], fill=255) for q in uv]; mask = nd.binary_erosion(np.array(im) > 0, iterations=3)
def fill(a): i = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True); return a[tuple(i)]
def read(p): return np.asarray(Image.open(os.path.join(AB, p)).convert('RGB').resize((N, N)), np.float32) / 255
light, dark = read('young_caucasian_male/young_lightskinned_male_diffuse.png') ** 2.2, read('young_african_male/young_darkskinned_male_diffuse.png') ** 2.2
def ratio(a): m = a[mask].mean(0); return fill(a) / m
R, D = ratio(light), ratio(dark); r = np.clip(R * .72 + D * .28, 0, 2.4); r = np.clip(r / 2, 0, 1) ** (1 / 2.2)
Image.fromarray((r * 255).astype(np.uint8)).save(os.path.join(OUT, 'pele.webp'), quality=86, method=6)
# Relief: pores and fine lines come from the photograph itself; the big forms are already in the mesh.
g = fill(light).mean(2) ** .45; hi = g - nd.gaussian_filter(g, 5); mid = nd.gaussian_filter(g, 3) - nd.gaussian_filter(g, 22); h = hi * 1.0 + mid * .5; h = nd.gaussian_filter(h, .7)
rng = np.random.default_rng(3); pores = nd.gaussian_filter(rng.random((N, N)), 1.1) - nd.gaussian_filter(rng.random((N, N)), 3); h += pores * .10; dx, dy = nd.sobel(h, 1) * 3.2, nd.sobel(h, 0) * 3.2; n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.sqrt((n * n).sum(-1, keepdims=True)); spec = np.clip(.5 + (nd.gaussian_filter(g, 12) - nd.gaussian_filter(g, 60)) * 2.2 + pores * .8, 0, 1)
Image.fromarray((np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, spec], -1) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, 'pele_rel.webp'), quality=84, method=6)
for f in ('pele.webp', 'pele_rel.webp'): print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
