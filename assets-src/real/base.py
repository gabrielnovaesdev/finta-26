# Shared tools of the realistic athlete: the body as a distance field, cutting, sewing, weighing and saving.
import bpy, json, math, os, sys
import numpy as np
import openvdb as vdb
from mathutils import kdtree, Vector
F = np.float32; V = lambda *p: np.array(p, F); TAU = 2 * math.pi
norm = lambda q: np.sqrt((q * q).sum(-1))
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
smax = lambda a, b, k: -smin(-a, -b, k)
to_blender = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)
from_blender = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
WORK = sys.argv[sys.argv.index('--') + 1]
flip = lambda p: p * V(-1, 1, 1)

class Body:
    def __init__(s):
        z = np.load(os.path.join(WORK, 'corpo.npz')); j = json.load(open(os.path.join(WORK, 'corpo.json')))
        s.P, s.W0, s.M, s.F, s.UV = z['P'].astype(F), z['W'], z['M'], z['F'], z['UV']; s.morph = {k[2:]: z[k].astype(F) for k in z.files if k.startswith('m_')}
        s.bones, s.groups = j['bones'], j['groups']; s.J = {k: V(*v) for k, v in j['joints'].items()}
        s.skin = s.M[:, s.groups.index('body')] > .5; s.Fb = s.F[s.skin[s.F].all(1)]; s.fb = np.nonzero(s.skin[s.F].all(1))[0]
        s.W = merge(s.W0, s.bones); s.tree = kdtree.KDTree(int(s.skin.sum())); s.ids = np.nonzero(s.skin)[0]
        for i in s.ids: s.tree.insert(s.P[i].tolist(), int(i))
        s.tree.balance()
    def mask(s, g): return s.M[:, s.groups.index(g)]
# The skeleton of the game: 19 bones and two collarbones.
NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL', 'clavR', 'armR', 'foreR', 'handR', 'thighR', 'shinR', 'footR']
def merge(W0, bones):
    out = np.zeros((len(W0), len(NAMES)), F)
    for i, b in enumerate(bones):
        side = 'L' if b.endswith('_l') else 'R'; r = b[:-2]
        to = {'pelvis': 'hips', 'Root': 'hips', 'spine_01': 'hips', 'spine_02': 'spine', 'spine_03': 'chest', 'neck_01': 'neck', 'head': 'head'}.get(b) or {'clavicle': 'clav', 'upperarm': 'arm', 'lowerarm': 'fore', 'thigh': 'thigh', 'calf': 'shin', 'foot': 'foot', 'ball': 'foot'}.get(r, 'hand') + side
        out[:, NAMES.index(to)] += W0[:, i]
    return out / np.maximum(out.sum(1, keepdims=True), 1e-6)
def skeleton(J):
    m = lambda n: J[n]; mid = lambda a: a * V(0, 1, 1); D = V(math.sqrt(.5), -math.sqrt(.5), 0); B = {}
    B['hips'] = (mid(J['pelvis']), mid(J['spine_01']), None); B['spine'] = (mid(J['spine_01']), mid(J['spine_03']), 'hips'); B['chest'] = (mid(J['spine_03']), mid(J['neck_01']), 'spine'); B['neck'] = (mid(J['neck_01']), mid(J['head']), 'chest'); B['head'] = (mid(J['head']), mid(J['head']) + V(0, .1, 0), 'neck')
    for s, g in (('L', lambda p: p), ('R', flip)):
        B['clav' + s] = (g(m('clavicle_l')), g(m('upperarm_l')), 'chest'); B['arm' + s] = (g(m('upperarm_l')), g(m('lowerarm_l')), 'clav' + s); B['fore' + s] = (g(m('lowerarm_l')), g(m('hand_l')), 'arm' + s); B['hand' + s] = (g(m('hand_l')), g(m('hand_l') + D * .06), 'fore' + s)
        B['thigh' + s] = (g(m('thigh_l')), g(m('calf_l')), 'hips'); B['shin' + s] = (g(m('calf_l')), g(m('foot_l')), 'thigh' + s); B['foot' + s] = (g(m('foot_l')), g(m('foot_l') + V(0, -.035, .08)), 'shin' + s)
    return {n: B[n] for n in NAMES}

# ---- distance fields on a grid
class Grid:
    def __init__(s, lo, hi, h): s.lo, s.h = V(*lo), h; s.n = np.ceil((V(*hi) - s.lo) / h).astype(int) + 1; s.D = None
    def points(s): return np.stack(np.meshgrid(*[s.lo[i] + np.arange(s.n[i], dtype=F) * s.h for i in range(3)], indexing='ij'), -1)
    def __call__(s, P):
        q = np.clip((P - s.lo) / s.h, 0, s.n - 1.001); i = q.astype(int); f = q - i; D, r = s.D, 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): r = r + D[i[..., 0] + a, i[..., 1] + b, i[..., 2] + c] * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
        return r.astype(F)
def closed(quads):
    # Triangles of the body with its eyes and mouth filled: a field needs an inside.
    tri = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]]) if quads.shape[1] == 4 else quads; tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]; fill = [(r[0], r[i + 1], r[i]) for r in loops(tri) for i in range(1, len(r) - 1)]; return np.concatenate([tri, np.array(fill, int)]) if fill else tri
def field_of(P, quads, lo, hi, h, band=.09):
    g = Grid(lo, hi, h); k = int(math.ceil(band / h)); tr = vdb.createLinearTransform(voxelSize=h); tri = closed(quads)
    f = vdb.FloatGrid.createLevelSetFromPolygons((P - g.lo).astype(np.float32), triangles=tri.astype(np.uint32), transform=tr, halfWidth=float(k)); a = np.full(tuple(int(x) for x in g.n), band, F); f.copyToArray(a, ijk=(0, 0, 0)); g.D = a; return g
def blur(D, r, times=2):
    for _ in range(times):
        for ax in range(3):
            c = np.cumsum(np.concatenate([np.repeat(np.take(D, [0], ax), r + 1, ax), D, np.repeat(np.take(D, [-1], ax), r, ax)], ax), ax, dtype=np.float64); n = D.shape[ax]; D = ((np.take(c, range(2 * r + 1, 2 * r + 1 + n), ax) - np.take(c, range(0, n), ax)) / (2 * r + 1)).astype(F)
    return D
def surface(D, lo, h):
    D = D.copy(); D[[0, -1]] = 3 * h; D[:, [0, -1]] = 3 * h; D[:, :, [0, -1]] = 3 * h; g = vdb.FloatGrid(3 * h); g.copyFromArray(np.clip(D, -3 * h, 3 * h).astype(F)); p, t, q = g.convertToPolygons(0.0, 0.0); return p.astype(F) * h + lo, np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]], t.reshape(-1, 3)]).astype(int)

# ---- triangles
def clip(p, t, f):
    # Keep the part of a triangle mesh where f < 0, cutting triangles exactly on the line.
    cut = {}; P = [p]; n = len(p); inside = f < 0; keep = [t[inside[t].all(1)]]; new, tris = [], []
    def edge(a, b):
        nonlocal n; k = (min(a, b), max(a, b))
        if k not in cut: u = f[a] / (f[a] - f[b]); new.append(p[a] + (p[b] - p[a]) * np.clip(u, .02, .98)); cut[k] = n; n += 1
        return cut[k]
    for a, b, c in t[inside[t].any(1) & ~inside[t].all(1)]:
        s = inside[[a, b, c]]
        while not (s[0] and not s[2]): a, b, c = b, c, a; s = np.roll(s, -1)
        if s[1]: x, y = edge(b, c), edge(a, c); tris += [(a, b, x), (a, x, y)]
        else: tris.append((a, edge(a, b), edge(a, c)))
    if new: P.append(np.array(new, F))
    return compact(np.concatenate(P), np.concatenate(keep + ([np.array(tris, int)] if tris else [])))
def compact(p, t, *more):
    used = np.zeros(len(p), bool); used[t] = True; to = np.cumsum(used) - 1; return (p[used], to[t], *[m[used] for m in more])
def biggest(p, t):
    par = np.arange(len(p))
    while True:
        m = np.minimum(np.minimum(par[t[:, 0]], par[t[:, 1]]), par[t[:, 2]]); old = par.copy()
        for k in range(3): np.minimum.at(par, t[:, k], m)
        par = par[par]
        if (par == old).all(): break
    ids, c = np.unique(par[t[:, 0]], return_counts=True); return compact(p, t[par[t[:, 0]] == ids[c.argmax()]])
def loops(t):
    # Open borders, each as an ordered ring of vertices.
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); s = set(map(tuple, e.tolist())); nxt = {a: b for a, b in s if (b, a) not in s}; out = []
    while nxt:
        a, b = next(iter(nxt.items())); ring = [a]; del nxt[a]
        while b != ring[0] and b in nxt: ring.append(b); b2 = nxt.pop(b); b = b2
        if len(ring) > 5: out.append(ring)
    return out
def normals(p, t):
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, t[:, k], f)
    return n / np.maximum(norm(n), 1e-12)[:, None]
def neighbours(t, n):
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = np.unique(np.sort(np.concatenate([e, e[:, ::-1]]), 1), axis=0); return e
def relax(x, t, times, hold=None, k=.6):
    e = neighbours(t, len(x)); c = np.bincount(e.ravel(), minlength=len(x)).astype(F)[:, None]; x = x.astype(F).copy()
    for _ in range(times):
        s = np.zeros_like(x); np.add.at(s, e[:, 0], x[e[:, 1]]); np.add.at(s, e[:, 1], x[e[:, 0]]); y = x + (s / np.maximum(c, 1) - x) * k
        x = y if hold is None else np.where(hold[:, None], x, y)
    return x
def shrink(p, t, tris):
    me = bpy.data.meshes.new('raw'); me.from_pydata(p.tolist(), [], t.tolist()); ob = bpy.data.objects.new('raw', me); bpy.context.collection.objects.link(ob)
    if len(t) > tris: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(t); m.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles(); P = np.empty(len(ev.vertices) * 3, F); ev.vertices.foreach_get('co', P); T = np.empty(len(ev.loop_triangles) * 3, np.int32); ev.loop_triangles.foreach_get('vertices', T); P, T = P.reshape(-1, 3).copy(), T.reshape(-1, 3).astype(int).copy(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return P, T
def fold_in(p, t, rings, thick, deep, inner=None):
    # The hem turns to the inside, so an opening shows the thickness of the cloth and its lining.
    n = normals(p, t); P, T = [p], [t]; at = len(p); c = p[t].mean(1); near = np.zeros_like(p); cnt = np.zeros(len(p), F)
    for k in range(3): np.add.at(near, t[:, k], c); np.add.at(cnt, t[:, k], 1)
    near /= np.maximum(cnt, 1)[:, None]
    for r in rings:
        r = np.array(r); q = p[r]; m = len(r); tan = np.roll(q, -1, 0) - np.roll(q, 1, 0); tan /= np.maximum(norm(tan), 1e-9)[:, None]; nr = n[r]; into = np.cross(nr, tan); into *= np.sign((into * (near[r] - q)).sum()) or 1
        for _ in range(4): into = into * .5 + .25 * (np.roll(into, 1, 0) + np.roll(into, -1, 0))
        into /= np.maximum(norm(into), 1e-9)[:, None]; a = q - nr * thick - into * thick * .3; b = q - nr * thick * 1.5 + into * deep; P += [a, b]; i = np.arange(m); j = np.roll(i, -1)
        for u0, u1 in ((r, at + i), (at + i, at + m + i)): T.append(np.stack([u0[j], u0[i], u1[i]], 1)); T.append(np.stack([u0[j], u1[i], u1[j]], 1))
        at += 2 * m
    return np.concatenate(P), np.concatenate(T)

def simulate(body, p, t, pin, frames=45, scale=1.89, grow=.0, stiff=8, bend=.25, mass=.18, quality=8, gap=.0035, bodyfaces=None, press=0.0, over=None):
    # Cloth under gravity on the still body, in real metres.
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames; sc.gravity = (0, 0, -9.81)
    def mesh(name, P, f): me = bpy.data.meshes.new(name); me.from_pydata((to_blender(P) * scale).tolist(), [], f.tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
    q, fq = compact(body.P, body.Fb if bodyfaces is None else bodyfaces); fq = np.concatenate([fq[:, [0, 1, 2]], fq[:, [0, 2, 3]]]); fq = fq[(fq[:, 0] != fq[:, 1]) & (fq[:, 1] != fq[:, 2]) & (fq[:, 0] != fq[:, 2])]; b = mesh('corpo', q, fq); b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = gap; b.collision.thickness_inner = .02; b.collision.cloth_friction = 6
    if over is not None: o = mesh('baixo', *over); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = gap; o.collision.thickness_inner = .012; o.collision.cloth_friction = 3
    c = mesh('pano', p, t); g = c.vertex_groups.new(name='pin')
    for i in np.nonzero(pin > 0)[0]: g.add([int(i)], float(pin[i]), 'REPLACE')
    m = c.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = quality; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 6; s.bending_damping = .6; s.air_damping = 1.2; s.vertex_group_mass = 'pin'; s.shrink_min = -grow; s.use_pressure = press != 0; s.uniform_pressure_force = press
    k = m.collision_settings; k.collision_quality = 3; k.distance_min = gap; k.use_self_collision = True; k.self_distance_min = .002; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    ev = c.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); out = np.empty(len(ev.vertices) * 3, F); ev.vertices.foreach_get('co', out); out = from_blender(out.reshape(-1, 3) / scale).astype(F)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    return out
def calm_edges(p, t, rings, times=26):
    # A sewn hem is stiffer than the cloth: its line runs smooth and the cloth next to it follows.
    q = p.copy()
    for r in rings:
        x = q[r]
        for _ in range(times):
            u, v = np.roll(x, 1, 0), np.roll(x, -1, 0); tan = v - u; tan /= np.maximum(norm(tan), 1e-9)[:, None]; d = (u + v) / 2 - x; x = x + .6 * (d - tan * (d * tan).sum(1, keepdims=True)) # never along the hem: points that slide turn triangles over
        q[r] = x
    ring = np.zeros(len(p), bool); ring[np.concatenate(rings)] = True; near = ring.copy(); near[t[ring[t].any(1)]] = True; near[t[near[t].any(1)]] = True; near[t[near[t].any(1)]] = True; return relax(q, t, 8, hold=near & ~ring, k=.5)
def weigh(body, p, t, k=10, soft=6):
    W = np.zeros((len(p), len(NAMES)), F)
    for i, q in enumerate(p.tolist()):
        for _, j, d in body.tree.find_n(q, k): W[i] += body.W[j] / (d * d + 2e-5)
    W /= W.sum(1, keepdims=True); W = relax(W, t, soft); return W / W.sum(1, keepdims=True)
def save(name, **a): np.savez_compressed(os.path.join(WORK, name + '.npz'), **a)
