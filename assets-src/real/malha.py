# The weave of a sports jersey: columns of stitches with small breathing holes. python malha.py <out.webp>
import sys; import numpy as np; from PIL import Image
n = 256; y, x = np.mgrid[0:n, 0:n] / n; c = 8; T = 2 * np.pi
row = np.floor(y * c); u = (x * c + .5 * (row % 2)) % 1 - .5; v = (y * c) % 1 - .5
hole = -np.exp(-((u / .20) ** 2 + (v / .26) ** 2)); rib = .28 * np.cos(T * x * c * 2) + .10 * np.cos(T * (x * c * 2 + y * c * 4))
h = hole + rib; k = 3.2; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; L = np.sqrt(gx ** 2 + gy ** 2 + 1)
Image.fromarray((np.stack([-gx / L, -gy / L, 1 / L], -1) * 127.5 + 127.5).astype('uint8')).save(sys.argv[1], quality=82)
