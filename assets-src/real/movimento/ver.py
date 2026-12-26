# Stick figures of a take, to choose where a movement begins and ends: python ver.py <out.png> <every seconds> <file.bvh> ...
import sys, os, numpy as np
from PIL import Image, ImageDraw
from bvh import Take
BONES = [('Hips', 'Spine1'), ('Spine1', 'Head'), ('LeftArm', 'RightArm')] + [(s + a, s + b) for s in ('Left', 'Right') for a, b in (('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase'), ('Arm', 'ForeArm'), ('ForeArm', 'Hand'))]
out, every, files = sys.argv[1], float(sys.argv[2]), sys.argv[3:]; W, H, rows = 76, 104, []
for f in files:
    t = Take(f); step = max(1, round(every / t.dt)); ids = list(range(1, t.n, step)); im = Image.new('RGB', (W * min(24, len(ids)), (H + 12) * -(-len(ids) // 24)), 'white'); d = ImageDraw.Draw(im)
    hip = t.at['Hips'][1:]; run = hip[-1] - hip[0]; run[1] = 0; size = np.median(t.at['Head'][1:, 1] - np.minimum(t.at['LeftFoot'][1:, 1], t.at['RightFoot'][1:, 1])); far = np.linalg.norm(run) > size * .8
    side = run / np.linalg.norm(run) if far else (lambda a: a / np.linalg.norm(a))(np.cross(t.at['LeftUpLeg'][1] - t.at['RightUpLeg'][1], [0, 1, 0])); floor = min(t.at['LeftFoot'][1:, 1].min(), t.at['RightFoot'][1:, 1].min()); k = 78 / size
    for n, i in enumerate(ids):
        ox, oy = n % 24 * W + W / 2, n // 24 * (H + 12) + H - 8; d.line((ox - W / 2, oy + 5, ox + W / 2, oy + 5), '#bbb'); d.text((ox - 34, oy + 6), f'{i * t.dt:.2f}', '#888'); c = t.at['Hips'][i]
        for a, b in BONES: p, q = t.at[a][i], t.at[b][i]; col = '#d22' if a.startswith('Right') and b != 'RightArm' else '#22c' if a.startswith('Left') and b != 'RightArm' else '#222'; d.line((ox + (p - c) @ side * k, oy - (p[1] - floor) * k, ox + (q - c) @ side * k, oy - (q[1] - floor) * k), col, 3)
        h = t.at['Head'][i]; x, y = ox + (h - c) @ side * k, oy - (h[1] - floor) * k - 5; d.ellipse((x - 6, y - 6, x + 6, y + 6), outline='#222', width=2)
    speed = np.linalg.norm(np.diff(hip[:, [0, 2]], axis=0), axis=1).mean() / t.dt / size; d.text((3, 2), f'{os.path.basename(f)[:-4]}  {t.n * t.dt:.1f}s  {speed:.1f} alturas/s', '#080'); rows.append(im)
S = Image.new('RGB', (max(r.width for r in rows), sum(r.height for r in rows)), 'white'); y = 0
for r in rows: S.paste(r, (0, y)); y += r.height
S.save(out); print(S.size)
