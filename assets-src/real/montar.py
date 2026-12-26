# Step 3: every piece of the athlete, with texture coordinates, occlusion, weights and faces, written as GLB.
#   blender -b --factory-startup -P montar.py -- <work> <atleta|roupas>
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
from mathutils.bvhtree import BVHTree
WHAT = sys.argv[sys.argv.index('--') + 2]; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'finta', '..', 'assets-src', 'real', 'pronto', WHAT + '.glb')
bpy.ops.wm.read_factory_settings(use_empty=True); B = Body(); J = B.J; START = time.time(); REPORT = []
SH, D45 = J['upperarm_l'], V(math.sqrt(.5), -math.sqrt(.5), 0); PALM = V(-math.sqrt(.5), -math.sqrt(.5), 0); mirror = lambda P: np.abs(P[..., :1]) * V(1, 0, 0) + P * V(0, 1, 1); arm_s = lambda P: (mirror(P) - SH) @ D45
load = lambda n: np.load(os.path.join(WORK, n + '.npz'))
tri = lambda q: (lambda t: t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])])(np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]))
RIGD = bpy.data.armatures.new('esqueleto'); RIG = bpy.data.objects.new('atleta', RIGD); bpy.context.collection.objects.link(RIG); bpy.context.view_layer.objects.active = RIG; bpy.ops.object.mode_set(mode='EDIT')
for n, (a, b, up) in skeleton(J).items():
    e = RIGD.edit_bones.new(n); e.head, e.tail = to_blender(a).tolist(), to_blender(b).tolist(); e.roll = 0
    if up: e.parent = RIGD.edit_bones[up]
bpy.ops.object.mode_set(mode='OBJECT')
SOLID = None
def shade(p, n, own=None):
    # How much sky each point sees, against body and clothes: armpits, collar and hem stay dark in any light.
    if SOLID is None: return np.ones(len(p), F)
    rng = np.random.default_rng(4); d = rng.normal(size=(24, 3)); d /= norm(d)[:, None]; out = np.zeros(len(p), F)
    for i in range(len(p)):
        o = p[i] + n[i] * .0035; hit = tot = 0
        for v in d:
            c = float(v @ n[i]); v = v if c > 0 else -v; c = abs(c); tot += c; r = SOLID.ray_cast(o.tolist(), v.tolist(), .16)
            if r[0] is not None: hit += c * (1 - r[3] / .16) ** .6
        out[i] = 1 - hit / tot
    return out
def piece(name, p, t, W, uv=None, uv2=None, ao=None, tip=None, n=None, morph=None, mat=None, b=None):
    # uv: per corner, one row per triangle corner. Flat arrays go straight into the mesh.
    me = bpy.data.meshes.new(name); me.from_pydata(to_blender(p).tolist(), [], t.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(t))
    for nm, u in (('UVMap', uv), ('UV2', uv2)):
        up = nm == 'UV2' or name.startswith(('camisa', 'gola', 'short', 'meia', 'chuteira', 'olho'))  # the game paints these with the top of the canvas up
        if u is not None: me.uv_layers.new(name=nm).data.foreach_set('uv', np.stack([u[..., 0], u[..., 1] if up else 1 - u[..., 1]], -1).astype(F).ravel())
    if n is not None: me.normals_split_custom_set_from_vertices(to_blender(n).tolist())
    ao = np.ones(len(p), F) if ao is None else ao; col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); col.data.foreach_set('color', np.stack([ao, np.zeros(len(p), F) if tip is None else tip, np.ones(len(p), F) if b is None else b, np.ones(len(p), F)], 1).astype(F).ravel())
    m = bpy.data.materials.get(mat or name) or bpy.data.materials.new(mat or name); me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for j, bone in enumerate(NAMES):
        used = np.nonzero(W[:, j] > .01)[0]
        if len(used):
            g = o.vertex_groups.new(name=bone)
            for i in used: g.add([int(i)], float(W[i, j]), 'REPLACE')
    if morph:
        o.shape_key_add(name='Basis')
        for k, d in morph.items(): key = o.shape_key_add(name=k); key.value = 0; key.data.foreach_set('co', to_blender(p + d).astype(F).ravel())
    o.parent = RIG; o.modifiers.new('rig', 'ARMATURE').object = RIG; REPORT.append((name, len(p), len(t))); return o
def only(name): W = lambda p: (lambda w: (w.__setitem__((slice(None), NAMES.index(name)), 1), w)[1])(np.zeros((len(p), len(NAMES)), F)); return W
def rag(p, t): return p[t].reshape(-1, 3)

# ---- skin: the faces of the body itself, with its own layout
def skin(name, keep, uv2=None, morph=False):
    f = B.fb[keep[B.F[B.fb]].all(1)]; q, u = B.F[f], B.UV[f]; t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); uu = np.concatenate([u[:, [0, 1, 2]], u[:, [0, 2, 3]]]); ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); t, uu = t[ok], uu[ok]; used = np.unique(t); to = np.zeros(len(B.P), int); to[used] = np.arange(len(used)); N = ALLN[used]
    p = B.P[used]; tt = to[t]; return piece(name, p, tt, B.W[used], uv=uu.reshape(-1, 2) * [1, -1] + [0, 1], uv2=None if uv2 is None else uv2(rag(p, tt), np.repeat(p[tt].mean(1), 3, 0)), ao=shade(p, N), n=N, mat='pele', tip=SCALP[used] if name == 'rosto' else None, morph={k: d[used] for k, d in B.morph.items()} if morph else None)
ALLN = normals(B.P, tri(B.Fb)); SCALP = np.clip(relax((B.mask('scalp') > .5).astype(F)[:, None], tri(B.Fb), 2, k=.6)[:, 0] * 1.25 - .12, 0, 1) # where hair grows: the shader paints the roots there
def uv_arm(P, C): S = mirror(P); s = (S - SH) @ D45; o = S - SH - s[:, None] * D45; a = (np.arctan2(o[:, 2], o @ -PALM) / TAU + 1) % 1; return fix(np.stack([a, (s / 1.055 - .06) / .34], -1), 1)
def fix(u, wrap):  # a triangle never crosses the seam
    v = u.reshape(-1, 3, 2).copy()
    for k in (1, 2): v[:, k, 0] -= np.round((v[:, k, 0] - v[:, 0, 0]) / wrap) * wrap
    return v.reshape(-1, 2)
def uv_face(P, C): front = C[:, 2] > .030; return np.where(front[:, None], np.stack([.5 + P[:, 0] / .11, (P[:, 1] - .868) / .11], -1), .004)

# ---- cloth
def even(ring, k):  # a ring with k points at the same distance from each other
    q = np.concatenate([ring, ring[:1]]); d = np.concatenate([[0], np.cumsum(norm(np.diff(q[:, :3], axis=0)))]); x = np.linspace(0, d[-1], k, endpoint=False); return np.stack([np.interp(x, d, q[:, i]) for i in range(q.shape[1])], 1)
def dress(name, tris, uv, W=None, tip=None, deep=.0095, thick=.0013):
    # The cloth stops a little before its edge, and a sewn band finishes every opening: clean line, thickness and a seam that catches the light.
    z = load(name); p, t = z['p'].copy(), z['t']; p0 = z['p0']
    if 'sleeve' in z and not bool(z['bare']):  # sleeves close towards the end, as sports cuts do
        S = mirror(p); s = (S - SH) @ D45; o = S - SH - s[:, None] * D45; L = float(z['sleeve']); long = L > .15; S0 = mirror(p0); s0 = (S0 - SH) @ D45; on = (s0 > .03) & (norm(S0 - SH - s0[:, None] * D45) < .075) & (p0[:, 1] > .5) & (np.abs(p0[:, 0]) > .12); k = 1 - ((.50 if long else .12) * step(.05, L * .95, s0) * step(.03, .06, s0)) * on; S2 = SH + s[:, None] * D45 + o * k[:, None]; S2[:, 0] *= np.where(p[:, 0] < 0, -1, 1); q = np.where((k < 1)[:, None], S2, p).astype(F); bt = BVHTree.FromPolygons(B.P.tolist(), tri(B.Fb).tolist()); gap = .0042
        for _ in range(2):
            for i in np.nonzero(k < 1)[0]:
                at, nn, _, _ = bt.find_nearest(q[i].tolist()); at, nn = np.array(at[:], F), np.array(nn[:], F); d = (q[i] - at) @ nn
                if d < gap: q[i] = at + nn * gap
            q = np.where((k < 1)[:, None], relax(q, t, 3, k=.5), q)
        p = q
    tree = BVHTree.FromPolygons(p.tolist(), t.tolist()); n0 = normals(p, t); rings = [np.array(r) for r in loops(t)]; edge = np.zeros(len(p), bool); edge[np.concatenate(rings)] = True; q, tt = shrink(p, t[~edge[t].any(1)], tris); near = lambda x: tree.find_nearest(x)
    def lay(x):
        at, _, f, _ = near(x); a, b, c = p[t[f]]; v0, v1, v2 = b - a, c - a, np.array(at[:], F) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = max(d00 * d11 - d01 * d01, 1e-14); y = (d11 * d20 - d01 * d21) / k; w = (d00 * d21 - d01 * d20) / k; m = np.array([1 - y - w, y, w]); nn = n0[t[f]].T @ m; return np.array(at[:], F), nn / max(np.linalg.norm(nn), 1e-9), p0[t[f]].T @ m
    P, T, N, R, A = [q], [tt], [], [], []; got = [lay(x) for x in q.tolist()]; N.append(np.array([g[1] for g in got], F)); R.append(np.array([g[2] for g in got], F)); A.append(shade(q, N[0])); at = len(q); RR, RN = [], []
    for r in rings:
        L = norm(np.diff(p[r], axis=0)).sum(); k = max(48, int(L / .0045)); c = even(np.concatenate([p[r], n0[r]], 1), k); x, n = c[:, :3], c[:, 3:]
        for _ in range(14): x = x * .5 + .25 * (np.roll(x, 1, 0) + np.roll(x, -1, 0)); n = n * .5 + .25 * (np.roll(n, 1, 0) + np.roll(n, -1, 0))
        n /= norm(n)[:, None]; al = np.roll(x, -1, 0) - np.roll(x, 1, 0); al /= norm(al)[:, None]; into = np.cross(n, al); into /= norm(into)[:, None]; g = np.array([near((a + b * .012).tolist())[0][:] for a, b in zip(x, into)], F); h = np.array([near((a - b * .012).tolist())[0][:] for a, b in zip(x, into)], F)
        if norm(g - x - into * .012).sum() > norm(h - x + into * .012).sum(): into = -into
        def row(a, b):
            got = [lay(y) for y in (x + into * max(a, 0)).tolist()]; X = np.array([g[0] for g in got], F) if a > 0 else x + into * a; M = np.array([g[1] for g in got], F)
            for _ in range(3): X = X * .5 + .25 * (np.roll(X, 1, 0) + np.roll(X, -1, 0)); M = M * .5 + .25 * (np.roll(M, 1, 0) + np.roll(M, -1, 0))
            return X + M / norm(M)[:, None] * b, np.array([g[2] for g in got], F)
        rows = [row(a, b) for a, b in ((deep + .0016, -.0004), (deep, .0010), (deep * .82, .0011), (deep * .76, .0006), (deep * .70, .0011), (deep * .3, .0013), (.0004, .0011), (-.0006, 0), (.0004, -thick), (deep * .7, -thick * 1.2))]; X = np.concatenate([a for a, _ in rows]); i = np.arange(k); j = (i + 1) % k; U = np.concatenate([np.concatenate([np.stack([m * k + i, m * k + j, m * k + k + j], 1), np.stack([m * k + i, m * k + k + j, m * k + k + i], 1)]) for m in range(len(rows) - 1)])
        M = normals(X, U)
        if (M[5 * k:6 * k] * n).sum() < 0: U = U[:, ::-1]; M = -M
        P.append(X); T.append(U + at); N.append(M); R.append(np.concatenate([b for _, b in rows])); A.append(np.repeat(np.array([.8, .8, .95, .55, .95, 1, .9, .6, .35, .25], F), k) * np.clip(shade(X, M) + .25, 0, 1)); at += len(X); RR.append(x); RN.append(n)
    P, T, N, R, A = map(np.concatenate, (P, T, N, R, A)); w = weigh(B, P, T) if W is None else W(P); return dict(p=P, t=T, W=w, n=N, ao=A, tip=None if tip is None else tip(R).astype(F), uv=uv(rag(R, T), np.repeat(R[T].mean(1), 3, 0)), rings=RR, ringn=RN, ringw=[weigh(B, x, np.stack([np.arange(len(x)), np.roll(np.arange(len(x)), 1), np.roll(np.arange(len(x)), 2)], 1)) for x in RR])
def uv_shirt(hem, sleeve, bare):
    def f(P, C):
        y = .436 + (P[:, 1] - hem) * (.74 - .436) / (.812 - hem); u = np.stack([.5 + np.arctan2(P[:, 0] / .128, (P[:, 2] - .010) / .080) / TAU, (y - .42) / .38 * .7], -1)
        if bare: return fix(u, 1)
        S = mirror(P); sg = np.where(C[:, 0] < 0, -1, 1); s = (S - SH) @ D45; o = S - SH - s[:, None] * D45; a = (np.arctan2(o[:, 2], o @ -PALM) / TAU + 1) % 1; on = (np.abs(C[:, 0]) > .112 + .05 * np.clip(.76 - C[:, 1], 0, 1)) & (C[:, 1] > .64) | ((mirror(C) - SH) @ D45 > .10) & (np.abs(C[:, 0]) > .15)
        arm = fix(np.stack([a, .72 + .28 * np.clip(s / sleeve, 0, 1)], -1), 1); arm[:, 0] = arm[:, 0] * .5 + np.where(sg > 0, .5, 0); return np.where(on[:, None], arm, fix(u, 1))
    return f
def collar(name, d, kind):
    i = max(range(len(d['rings'])), key=lambda i: d['rings'][i][:, 1].mean()); k = 96; R = even(np.concatenate([d['rings'][i], d['ringn'][i], d['ringw'][i]], 1), k); q, n, w = R[:, :3], R[:, 3:6], R[:, 6:]
    for _ in range(4): q = q * .5 + .25 * (np.roll(q, 1, 0) + np.roll(q, -1, 0)); n = n * .5 + .25 * (np.roll(n, 1, 0) + np.roll(n, -1, 0))
    n /= norm(n)[:, None]; along = np.roll(q, -1, 0) - np.roll(q, 1, 0); along /= norm(along)[:, None]; into = np.cross(n, along); into /= norm(into)[:, None]; c = V(0, q[:, 1].max(), .016)
    if (into * (c - q)).sum() < 0: into = -into
    front = step(.012, .055, q[:, 2]); H, TH = {'v': (.0105, .0021), 'careca': (.0125, .0021), 'polo': (.012, .0024), 'regata': (.0095, .0019), 'capuz': (.013, .0030)}[kind]
    prof = [(-.0045, .0006), (-.0040, .0022), (.002, .0028), (H * .6, .0030), (H, .0024), (H + .0007, .0004), (H * .92, -TH * .8), (.001, -TH)]; rows = [q + into * a + n * b for a, b in prof]
    if kind == 'polo':  # the leaf of the collar folds over and falls on the shirt, open in front
        gap = step(.0, .012, np.abs(q[:, 0]) - .001 * 0 + (q[:, 2] < .03) * .1); leaf = .024 + .010 * step(.045, .012, np.abs(q[:, 0])) * front; up = q + into * H
        rows = [q + into * -.002 + n * .0008, q + into * (H * .5) + n * .0030, up + n * .0050 + into * .002, up + n * .0078 - into * .002] + [up - into * (leaf * u)[:, None] * 1 + n * (.0078 + .0016 * math.sin(u * 3))for u in (.35, .7, 1.0)] + [up - into * (leaf * 1.0)[:, None] + n * .0056, up - into * (leaf * .4)[:, None] + n * .0050, q + into * H * .9 + n * -.0008, q - n * .0015]
    P = np.concatenate(rows); T = []; m = len(rows); a = np.arange(k); b = (a + 1) % k
    for r in range(m): s = (r + 1) % m; T += [np.stack([r * k + a, r * k + b, s * k + b], 1), np.stack([r * k + a, s * k + b, s * k + a], 1)]
    T = np.concatenate(T); N = normals(P, T)
    if (N[2 * k:3 * k] * n).sum() < 0: T = T[:, ::-1]; N = -N
    ww = np.concatenate([w] * m); s = np.concatenate([[0], np.cumsum(norm(np.diff(q, axis=0)))]); u = np.concatenate([s] * m) / .11; v = np.repeat(np.arange(m) / m, k); uv = fix(np.stack([u, v], -1)[T].reshape(-1, 2), (s[-1] + norm(q[0] - q[-1])) / .11)
    if kind == 'capuz':
        h = .0042; g = Grid((-.13, .76, -.15), (.13, .93, .08), h); X = g.points(); e = lambda c, r: (norm((X - V(*c)) / V(*r)) - 1) * min(r); shell = np.maximum(np.abs(e((0, .832, -.050), (.088, .066, .062))) - .0050, np.maximum(-e((0, .872, .010), (.062, .080, .066)), .784 - X[..., 1])); shell += .0022 * np.sin(X[..., 1] * 210 + X[..., 0] * 60) * step(-.02, -.08, X[..., 2]); hp, ht = surface(blur(shell, 1, 1), g.lo, h); hp, ht = shrink(hp, ht, 3200); hn = normals(hp, ht); hw = np.zeros((len(hp), len(NAMES)), F); hw[:, NAMES.index('chest')] = 1; k0 = len(P)
        huv = np.stack([hp[:, 0] / .11, hp[:, 1] / .11], -1)[ht].reshape(-1, 2); P, T, N, ww, uv = np.concatenate([P, hp]), np.concatenate([T, ht + k0]), np.concatenate([N, hn]), np.concatenate([ww, hw]), np.concatenate([uv, huv])
    piece(name, P, T, ww, uv=uv, ao=shade(P, N) * .6 + .4, n=N, mat='gola')
def wear_shirt(name, cut, tris):
    z = load('camisa_' + cut); hem, sleeve, bare = float(z['hem']), float(z['sleeve']), bool(z['bare']); d = dress('camisa_' + cut, tris, uv_shirt(hem, sleeve, bare), tip=lambda r: np.maximum(step(hem + .13, hem, r[:, 1]), 0 if bare else .7 * step(.05, sleeve, arm_s(r)) * (np.abs(r[:, 0]) > .13)))
    piece(name, d['p'], d['t'], d['W'], uv=d['uv'], ao=d['ao'], tip=d['tip'], n=d['n'], mat='camisa'); collar('gola' + ('' if cut == 'v' else '_' + cut), d, str(z['kind']))

FIELD = {}
def field(lo, hi, h, r=1, times=1):
    g = field_of(B.P, B.Fb, lo, hi, h, band=.03); g.D = blur(g.D, r, times) if r else g.D; return g
def both(name, p, t, W, uv=None, **k):
    # A piece of the left side and its mirror.
    n = normals(p, t); ao = shade(p, n); u = None if uv is None else uv(rag(p, t), np.repeat(p[t].mean(1), 3, 0)); piece(name + 'L', p, t, W(p, t), uv=u, ao=ao, n=n, mat=name, **k); sw = [NAMES.index(x[:-1] + ('R' if x[-1] == 'L' else 'L')) if x[-1] in 'LR' and x not in ('hips',) else i for i, x in enumerate(NAMES)]; w = W(p, t)[:, sw]; u2 = None if u is None else u.reshape(-1, 3, 2)[:, ::-1].reshape(-1, 2); piece(name + 'R', flip(p), t[:, ::-1], w, uv=u2, ao=ao, n=flip(n), mat=name, **k)
body_w = lambda p, t: weigh(B, p, t, soft=3)
def socks():
    h = .0024; g = field((.02, .035, -.075), (.12, .29, .07), h, 1, 1); X = g.points(); y = X[..., 1]; roll = .0022 * np.exp(-((y - .254) / .006) ** 2) + .0012 * np.exp(-((y - .076) / .004) ** 2) + .0010 * np.exp(-((y - .088) / .004) ** 2); guard = .0030 * step(.10, .13, y) * step(.235, .205, y) * step(.0, .02, X[..., 2] - .004)
    p, t = surface(g.D - .0028 - roll - guard, g.lo, h); p, t = clip(p, t, p[:, 1] - .262); p, t = clip(p, t, .042 - p[:, 1]); p, t = biggest(p, t); p, t = shrink(p, t, 3000); m = len(p); R = loops(t); P, T = fold_in(p, t, R, .0012, .004); src = np.concatenate([np.arange(m)] + [np.concatenate([np.array(r)] * 2) for r in R]).astype(int); w = weigh(B, p, t, soft=3)[src]
    both('meia', P, T, lambda *_: w, uv=lambda q, c: fix(np.stack([.5 + np.arctan2(q[:, 0] - .069, q[:, 2] + .012) / TAU, (q[:, 1] - .05) / .212], -1), 1))
def boots():
    h = .0019; g = field((.030, -.004, -.075), (.130, .100, .125), h, 2, 2); X = g.points(); x, y, z = X[..., 0], X[..., 1], X[..., 2]; foot = np.zeros((1, len(NAMES)), F); foot[0, NAMES.index('footL')] = 1; W = lambda p, t: np.repeat(foot, len(p), 0)
    # Toes disappear inside one rounded cap, the way a boot closes them.
    q = X - V(.0790, .0245, .062); cap = (norm(q / V(.0270, .0165, .0420)) - 1) * .0165; D = smin(g.D - .0074 + .0042 * step(.03, .06, z), cap, .010); D = np.maximum(D, .0105 - y)
    top = .0570 + .012 * step(-.030, -.052, z) + .024 * step(-.012, .014, z); upper = smax(D, y - top, .003); mouth = np.maximum(g.D - .0024, .030 - y); upper = np.maximum(upper, -mouth)
    p, t = surface(upper, g.lo, h); p, t = biggest(p, t); p, t = shrink(p, t, 5200); both('chuteira', p, t, W, uv=lambda q, c: np.stack([(q[:, 2] + .062) / .176, q[:, 1] / .088], -1))
    # Sole plate that follows the outline, with a heel counter and moulded studs.
    base = X.copy(); base[..., 1] = .019; high = base.copy(); high[..., 1] = .030; edge = np.minimum(np.minimum(g(base), g(high) + .0010) - .0042, (norm((base - V(.0790, .0245, .062)) / V(.0275, .0185, .0425)) - 1) * .018); lift = .0035 * step(.06, .105, z) + .0012 * np.cos((z + .01) * 40); plate = smax(edge, np.abs(y - .0115 - lift) - .0030, .0018); wall = smax(edge - .0006, np.maximum(np.abs(edge) - .0026, np.maximum(y - .0225 - .004 * step(-.02, -.05, z), .010 - y)), .001) + 0
    studs = [(.066, .078, .0040), (.092, .078, .0040), (.060, .052, .0044), (.100, .050, .0044), (.061, .026, .0042), (.099, .024, .0042), (.063, -.026, .0046), (.084, -.026, .0046), (.066, -.044, .0042), (.082, -.044, .0042), (.079, .062, .0032)]; s = plate
    s = np.minimum(s, wall)
    for sx, sz, r in studs: d = np.sqrt((x - sx) ** 2 + (z - sz) ** 2) - (r - .0014 * step(.010, .0, y)); s = smin(s, np.maximum(d, np.maximum(-y + .0002, y - .012)), .0012)
    p, t = surface(s, g.lo, h); p, t = shrink(p, t, 4200); both('sola', p, t, W)
    # Laces sit on the leather: each one is a cord between two eyelets.
    tree = None; d = np.full(X.shape[:-1], 1.0, F); up = field((.030, -.004, -.075), (.130, .100, .125), h, 2, 2); up.D = D; ty = lambda xx, zz: next((yy for yy in np.arange(.075, .015, -.0006) if up(V(xx, yy, zz)[None])[0] < 0), .04)
    def cord(a, b, r=.00165, bow=.0016): 
        nonlocal d
        for u in np.linspace(0, 1, 9): c = V(a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u); c[1] = ty(c[0], c[2]) + .0006 + bow * math.sin(u * math.pi) * .5; pts.append(c); 
    for (a, b) in [((.070, .054), (.088, .050)), ((.069, .046), (.089, .042)), ((.068, .038), (.090, .034)), ((.067, .030), (.090, .026)), ((.066, .022), (.090, .018))]:
        pts = []; cord(a, b)
        for u, v in zip(pts, pts[1:]): e = v - u; k = np.clip(((X - u) @ e) / (e @ e), 0, 1); d = np.minimum(d, norm(X - u - k[..., None] * e) - .00165)
    for sg in (-1, 1):  # the bow
        c = V(.078, ty(.078, .016) + .003, .015); q = X - c - V(sg * .0085, .0002, .001); r = np.sqrt((np.sqrt((q[..., 0] / 1.0) ** 2 + (q[..., 2] / .55) ** 2) - .0072) ** 2 + (q[..., 1] + .010 * (np.abs(q[..., 0]) / .01) ** 2 * .2) ** 2) - .0015; d = np.minimum(d, r)
    d = np.minimum(d, norm(X - V(.078, ty(.078, .016) + .003, .015)) - .0030); p, t = surface(d, g.lo, h); p, t = shrink(p, t, 1500); both('cadarco', p, t, W)
def shell(name, s0, s1, grow, tris, h=.0022):
    g = field((.17, .50, -.05), (.44, .78, .075), h, 1, 1); X = g.points(); s = (X - SH) @ D45; d = smax(np.abs(g.D - grow) - .0030, np.maximum(s0 - s, s - s1), .0022); p, t = surface(d, g.lo, h); p, t = biggest(p, t); p, t = shrink(p, t, tris); both(name, p, t, body_w)
def glove():
    h = .0021; g = field((.27, .44, -.06), (.44, .68, .11), h, 1, 1); X = g.points(); s = (X - SH) @ D45; p, t = surface(g.D - .0030, g.lo, h); p, t = clip(p, t, .272 - ((p - SH) @ D45)); p, t = biggest(p, t); p, t = shrink(p, t, 5200); both('luva', p, t, body_w)
def eyes():
    for s, sg in (('L', 1), ('R', -1)):
        c = B.P[B.mask('joint-l-eye') > .5].mean(0) * V(sg, 1, 1); q = B.P[B.mask('helper-l-eye') > .5]; r = float((q[:, 0].max() - q[:, 0].min()) / 2) * 1.0; a = np.linspace(0, math.pi, 19)[1:-1]; b = np.linspace(0, TAU, 32, endpoint=False); P = [c + V(0, 0, r)] + [c + V(math.sin(i) * math.cos(j), math.sin(i) * math.sin(j), math.cos(i)) * r for i in a for j in b] + [c - V(0, 0, r)]; P = np.array(P, F); P[:, 2] += .0010 * np.exp(-((norm((P - c)[:, :2]) / (r * .42)) ** 2)) * (P[:, 2] > c[2]); T = []; k = 32
        for j in range(k): T.append((0, 1 + j, 1 + (j + 1) % k)); [T.extend([(1 + i * k + j, 1 + (i + 1) * k + j, 1 + (i + 1) * k + (j + 1) % k), (1 + i * k + j, 1 + (i + 1) * k + (j + 1) % k, 1 + i * k + (j + 1) % k)]) for i in range(len(a) - 1)]; e = 1 + (len(a) - 1) * k; T.append((e + j, len(P) - 1, e + (j + 1) % k))
        T = np.array(T); keep = P[:, 2] > c[2] - r * .4; T = T[keep[T].all(1)]; P, T = compact(P, T); n = (P - c) / norm(P - c)[:, None]; uv = np.stack([.5 + (P[:, 0] - c[0]) / (2 * r), .5 - (P[:, 1] - c[1]) / (2 * r)], -1)[T].reshape(-1, 2); lid = step(.95, .25, (P[:, 1] - c[1]) / r); piece('olho' + s, P, T, only('head')(P), uv=uv, ao=lid, n=n, mat='olho'); print('olho', s, c, r)
def helper(name, groups, mat):
    m = np.zeros(len(B.P), bool)
    for g in groups: m |= B.mask(g) > .5
    fi = np.nonzero(m[B.F].all(1))[0]; q, u = B.F[fi], B.UV[fi]; t = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); uu = np.concatenate([u[:, [0, 1, 2]], u[:, [0, 2, 3]]]); ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); t, uu = t[ok], uu[ok]; used = np.unique(t); to = np.zeros(len(B.P), int); to[used] = np.arange(len(used)); p = B.P[used]; piece(name, p, to[t], only('head')(p), uv=uu.reshape(-1, 2) * [1, -1] + [0, 1], n=normals(p, to[t]), mat=mat, morph={k: d[used] for k, d in B.morph.items()}, tip=(B.mask('helper-tongue')[used] > .5).astype(F) if name == 'dentes' else None)
s_all = arm_s(B.P); far = norm(mirror(B.P) - SH - np.clip(s_all, 0, None)[:, None] * D45); x, y, z = np.abs(B.P[:, 0]), B.P[:, 1], B.P[:, 2]
arm = (far < .075) & (s_all > .035) & (B.W[:, [NAMES.index(a + s) for a in ('arm', 'fore', 'hand') for s in 'LR']].sum(1) > .5); head = (y > .838) & (x < .070) | (y > .770) & (x < .062) & (z > .0)
if WHAT == 'atleta':
    sh, st = load('camisa_v'), load('short'); SOLID = BVHTree.FromPolygons(np.concatenate([B.P, sh['p'], st['p']]).tolist(), np.concatenate([tri(B.Fb), sh['t'] + len(B.P), st['t'] + len(B.P) + len(sh['p'])]).tolist())
    skin('rosto', head, uv2=uv_face, morph=True); L = B.P[:, 0] > 0
    for s, m in (('L', L), ('R', ~L)): skin('braco' + s, arm & m, uv2=uv_arm); skin('coxa' + s, (y > .235) & (y < .50) & m)
    eyes(); helper('dentes', ('helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue'), 'dentes'); helper('cilios', [g for g in B.groups if 'eyelash' in g], 'cilios')
    wear_shirt('camisa', 'v', 9500); d = dress('short', 6500, lambda P, C: fix(np.stack([.5 + np.arctan2(P[:, 0], P[:, 2] - .008) / TAU, (P[:, 1] - .388) / .244], -1), 1), tip=lambda r: .8 * step(.53, .40, r[:, 1]), W=None); piece('short', d['p'], d['t'], d['W'], uv=d['uv'], ao=d['ao'], tip=d['tip'], n=d['n']); socks(); boots()
if WHAT == 'roupas':
    sh, st = load('camisa_careca'), load('short'); SOLID = BVHTree.FromPolygons(np.concatenate([B.P, st['p']]).tolist(), np.concatenate([tri(B.Fb), st['t'] + len(B.P)]).tolist())
    skin('ombros', (y > .66) & ~((y > .846) & (x < .070)) & ((s_all < .050) | (far > .06)))
    for c, n in (('careca', 9500), ('polo', 9500), ('regata', 8500), ('longa', 12500), ('capuz', 12500)): wear_shirt('camisa_' + c, c, n)
    shell('munhequeira', .240, .276, .0032, 1500); shell('faixa_braco', .100, .136, .0030, 1500, .0024); glove()
for r in REPORT: print('PECA %-18s %6d %6d' % r)
print('TOTAL', sum(r[2] for r in REPORT), 'tri', round(time.time() - START, 1), 's')
os.makedirs(os.path.dirname(OUT), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, WHAT + '.blend'))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_skins=True, export_animations=False, export_apply=False, export_influence_nb=4, export_all_influences=False, export_morph=True, export_morph_normal=False, export_materials='PLACEHOLDER', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=14, export_draco_normal_quantization=10, export_draco_texcoord_quantization=12, export_draco_color_quantization=8, export_draco_generic_quantization=12)
print('GLB', WHAT, round(os.path.getsize(OUT) / 1024), 'KB')
