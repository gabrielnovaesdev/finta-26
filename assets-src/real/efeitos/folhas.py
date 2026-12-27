# Lays the 64 moments of each simulation in a grid, one grey picture per channel. python folhas.py <folder of fluido.py> <finta/public/texturas>
import sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
src, out = sys.argv[1:3]; N, S = 64, 128
def load(kind, name, i, box): return np.asarray(Image.open(f'{src}/{kind}/{name}_{i:03d}.png').convert('RGBA').crop(box).resize((S, S), Image.LANCZOS), np.float32) / 255
y, x = np.mgrid[0:S, 0:S] / (S - 1) * 2 - 1; soft = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
frame = soft(1 - np.abs(x), .0, .16) * soft(1 - np.abs(y), .0, .16); sides = soft(1 - np.abs(x), 0, .16) * soft(1 + y, 0, .16) * soft(1 - y, .0, .42)
sheets = {k: np.zeros((S * 8, S * 8), np.float32) for k in ('fogo', 'luz', 'fumaca', 'chama')}; put = lambda k, i, v: sheets[k].__setitem__((slice(i // 8 * S, i // 8 * S + S), slice(i % 8 * S, i % 8 * S + S)), v)
B, F = (6, 2, 118, 114), (8, 16, 120, 128)
flame = [load('fogo', 'fogo', i, F)[..., 0] for i in range(N + 14)]
for i in range(N):
    f, s = load('explosao', 'fogo', i, B)[..., 0], load('explosao', 'fumaca', i, B); a = s[..., 3]; g = .5 + 1.3 * max(0, i - 14) / 49  # thin smoke is grainy: the later, the softer
    w = np.maximum(a, 1e-4); l = np.where(blur(w, g + .6) > .004, blur(s[..., 0] * w, g) / np.maximum(blur(w, g), 1e-4), .6); a = blur(a, g * .8)
    # The folds of the smoke show in the fire too: hot on the outside of each fold, dark inside.
    lo, hi = np.percentile(l[a > .3], (4, 97)) if (a > .3).sum() > 50 else (.3, .8); fold = np.clip((l - lo) / max(.05, hi - lo), 0, 1)
    put('fogo', i, np.clip(f * (.42 + .86 * fold), 0, 1) * frame); put('luz', i, np.clip(l, 0, 1)); put('fumaca', i, a * frame)
    k = min(1, i / 14); v = flame[N + i] * (1 - k) + flame[i] * k if i < 14 else flame[i]; put('chama', i, np.clip(v * 1.12, 0, 1) ** 1.15 * sides)
for k, v in sheets.items(): p = f'{out}/fx_{k}.webp'; Image.fromarray((v * 255).astype(np.uint8)).convert('RGB').save(p, quality=62, method=6); print(k, os.path.getsize(p) // 1024, 'KB')
