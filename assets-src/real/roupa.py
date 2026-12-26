# Step 2: the kit, cut from the body as a distance field and let fall on it as real cloth.
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
ONLY = sys.argv[sys.argv.index('--') + 2:]; bpy.ops.wm.read_factory_settings(use_empty=True); B = Body(); J = B.J
SH, D45 = J['upperarm_l'], V(math.sqrt(.5), -math.sqrt(.5), 0); mirror = lambda P: np.abs(P[..., :1]) * V(1, 0, 0) + P * V(0, 1, 1)
arm_s = lambda P: (mirror(P) - SH) @ D45
def short_solid(P, D):
    y = P[..., 1]; m = mirror(P); r = np.sqrt((m[..., 0] - .0665) ** 2 + ((P[..., 2] + .002) * .98) ** 2)
    leg = np.maximum(r - (.0505 + .0085 * step(.53, .40, y)), y - .56); D = smin(D - (.0055 + .004 * step(.62, .55, y)), leg, .014); return np.maximum(D, -(np.abs(P[..., 0]) - .0035) - np.maximum(y - .500, 0) * 3)
def shirt(name, sleeve=.098, hem=.498, loose=.8, neck='v', grow=.015, bare=False):
    t0 = time.time(); h = .0056; g = field_of(B.P, B.Fb, (-.36, .44, -.17), (.36, .93, .19), h); D = blur(g.D, 2, 2); P = g.points(); low = np.where(P[..., 1] < .66, short_solid(P, D) - .0045 - .003 * loose, .1); y = P[..., 1]; s = arm_s(P); ax = np.abs(P[..., 0])
    out = norm(mirror(P) - SH - np.clip(s, .012, None)[..., None] * D45); tube = out - (.029 + .0085 * step(-.01, .05, s) + .005 * loose + .003 * step(.0, sleeve, s) * (sleeve < .2) - .013 * step(.08, .25, s))  # the sleeve is a tube wider than the arm
    room = .0050 + .0075 * loose * step(.80, .62, y) + .003 * loose * step(.62, .50, y); D = smin(D - room, low, .012)
    if not bare: D = smin(D, smax(tube, s - (sleeve + .03), .01), .020)
    else: D = np.maximum(D, -(norm((mirror(P) - V(.150, .800, .005)) / V(.052, .098, .11)) - 1) * .05)
    p, t = surface(D, g.lo, h); p, t = clip(p, t, hem - .004 * np.cos(p[:, 0] * 18) - p[:, 1])
    if not bare: p, t = clip(p, t, np.where(norm(mirror(p) - SH - arm_s(p)[:, None] * D45) < .082, arm_s(p) - sleeve, -1))
    x, yy, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; r = norm((p - V(0, .868, .016)) * V(1, 0, 1.12)); NECK = {'v': .0465, 'careca': .0475, 'polo': .0460, 'regata': .0600, 'capuz': .0500}[neck]
    drop = {'v': .054, 'careca': .022, 'polo': .044, 'regata': .056, 'capuz': .024}[neck]; front = step(.0, .04, z)
    edge = .862 - drop * front * np.clip(1 - (x / (NECK * 1.02)) ** (.8 if neck == 'v' else 2.2 if neck != 'polo' else 1.0), 0, 1)
    f = np.where(yy > .76, np.where(yy > .874, 1, np.minimum(yy - edge, NECK - r)), -1); p, t = clip(p, t, f); p, t = biggest(p, t)
    p = calm_edges(p, t, loops(t), 3 if neck == 'v' else 8); pin = np.zeros(len(p), F); R = sorted(loops(t), key=lambda r: -p[r][:, 1].mean()); ring = R[0]; pin[ring] = 1; near = np.zeros(len(p), bool); near[ring] = True
    for a, w in ((1, .6), (2, .25)): nb = np.zeros(len(p), bool); nb[t[near[t].any(1)]] = True; pin[nb & ~near] = w; near = nb
    z = np.load(os.path.join(WORK, 'short.npz')); q = simulate(B, p, t, pin, frames=40, grow=grow, bend=.35 if loose > 1.3 else .2, stiff=10, over=(z['p'], z['t'])); q = calm_edges(relax(q, t, 2, k=.35), t, R)
    save('camisa_' + name, p0=p, p=q, t=t, neck=np.array(ring), sleeve=sleeve, hem=hem, bare=bare, kind=neck); print('CAMISA', name, len(q), len(t), 'aberturas', len(R), round(time.time() - t0, 1), 's', q.min(0), q.max(0))
def shorts():
    t0 = time.time(); h = .0052; g = field_of(B.P, B.Fb, (-.20, .30, -.17), (.20, .70, .17), h); D = short_solid(g.points(), blur(g.D, 2, 2))
    p, t = surface(D, g.lo, h); p, t = clip(p, t, p[:, 1] - .632); p, t = clip(p, t, .398 + .12 * (np.abs(p[:, 0]) - .066) - p[:, 1]); p, t = biggest(p, t); pin = step(.610, .626, p[:, 1])
    q = simulate(B, p, t, pin, frames=46, grow=.02, bend=.35, stiff=10); q = calm_edges(relax(q, t, 2, k=.35), t, loops(t)); save('short', p0=p, p=q, t=t); print('SHORT', len(q), len(t), len(loops(t)), round(time.time() - t0, 1), 's', q.min(0), q.max(0))
CUTS = {'v': {}, 'careca': dict(neck='careca'), 'polo': dict(neck='polo'), 'regata': dict(neck='regata', bare=True), 'longa': dict(neck='careca', sleeve=.262, loose=.9), 'capuz': dict(neck='capuz', sleeve=.258, loose=1.9, hem=.478, grow=.015)}
for n in ONLY: shorts() if n == 'short' else shirt(n, **CUTS[n])
