# Texture of the strands. python fios.py <out dir>. Left three quarters: eight locks of thin strands, root at the top. Right quarter: rope of a braid above, dense short hair below.
import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFilter
N = 2048; rng = np.random.default_rng(11); L = Image.new('L', (N, N), 90); A = Image.new('L', (N, N), 0); dl, da = ImageDraw.Draw(L), ImageDraw.Draw(A); W = N * 3 // 4 // 8
for c in range(8):
    x0 = c * W; n = [34, 26, 40, 20, 30, 16, 36, 24][c]
    for k in range(n):
        x = x0 + W * (.10 + .80 * (k + rng.random()) / n); end = N * (1 - abs((x - x0) / W - .5) ** 1.6 * .9 - rng.random() * .30); bend = (rng.random() - .5) * W * .22; lum = int(np.clip(rng.normal(150, 42), 45, 255)); w0 = rng.uniform(5, 11); y = 0; last = None
        pts = [(np.clip(x + bend * (t ** 2) + np.sin(t * 5 + k) * 3 + (x0 + W / 2 - x) * .35 * t ** 2, x0 + 4, x0 + W - 4), t * end) for t in np.linspace(0, 1, 26)]
        for (a, b), (e, f) in zip(pts, pts[1:]): w = max(1, int(round(w0 * (1 - (b / end) ** 3 * .85)))); da.line((a, b, e, f), fill=255, width=w); dl.line((a, b, e, f), fill=lum, width=w)
X0 = N * 3 // 4; Q = N - X0; yy, xx = np.mgrid[0:N // 2, 0:Q].astype(np.float32); per = 256; t = yy / per; s = (xx / Q) * 2
def plait(ph):  # three strands crossing, seen as leaning bumps
    u = (s + ph) % 1; v = (t * 2 + (u - .5) ** 2 * 1.6 + ph * .5) % 1; return np.clip(np.sin(v * np.pi) ** .6 * (1 - (2 * u - 1) ** 4), 0, 1) * (.72 + .28 * np.sin((u * 9 + v * 5) * 6.28))
b = np.maximum(plait(0), plait(.5) * .9); a = np.asarray(L).copy(); a[:N // 2, X0:] = np.clip(30 + b * 190, 0, 255); al = np.asarray(A).copy(); al[:N // 2, X0:] = 255
g = rng.random((N // 2, Q)); g = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), np.float32); g = (g - g.mean()) / g.std(); g2 = np.asarray(Image.fromarray((np.repeat(rng.random((N // 16, Q)), 8, 0) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.4)), np.float32); g2 = (g2 - g2.mean()) / g2.std()
a[N // 2:, X0:] = np.clip(110 + g * 14 + g2 * 26, 0, 255); al[N // 2:, X0:] = 255
im = Image.fromarray(np.stack([a, a, a, al], -1).astype(np.uint8), 'RGBA').resize((1024, 1024), Image.LANCZOS); im.save(os.path.join(sys.argv[1], 'fios.webp'), quality=82, method=6); print(os.path.getsize(os.path.join(sys.argv[1], 'fios.webp')) // 1024, 'KB')
