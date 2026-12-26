# Step 4: hair made of strands. Every cut is a rule: how long, which way, how loose, on each point of the scalp.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv.insert(sys.argv.index('--') + 2, 'nada')
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'montar.py'), encoding='utf8').read().split('for r in REPORT: print')[0], 'montar.py', 'exec'))
C, R = V(0, .946, .030), V(.0405, .054, .0555); rng = np.random.default_rng(7); UP = V(0, 1, 0)
hull = lambda P: (norm((P - C) / R) - 1) * .048                       # rough distance to the skull
sc_v = B.mask('scalp') > .5; ff = tri(B.F[B.fb]); ST = ff[sc_v[ff].all(1)]; HN = normals(B.P, tri(B.Fb))
def scatter(n, keep=None, tris=ST, spread=6):
    a = B.P[tris]; w = norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])); i = rng.choice(len(tris), n * spread, p=w / w.sum()); u, v = rng.random(n * spread), rng.random(n * spread); s = u + v > 1; u[s], v[s] = 1 - u[s], 1 - v[s]; k = np.stack([1 - u - v, u, v], -1).astype(F); p = (B.P[tris[i]] * k[..., None]).sum(1); m = (HN[tris[i]] * k[..., None]).sum(1); m /= norm(m)[:, None]
    if keep is not None: q = keep(p); p, m = p[q], m[q]
    # Even spacing: drop points that fall too near to one already chosen.
    out = []; cell = math.sqrt(w.sum() / 2 * .75 / n) * .72; grid = {}
    for j, x in enumerate(p.tolist()):
        c = tuple(int(math.floor(y / cell)) for y in x)
        if any((abs(x[0] - o[0]) + abs(x[1] - o[1]) + abs(x[2] - o[2])) < cell for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) for o in grid.get((c[0] + dx, c[1] + dy, c[2] + dz), ())): continue
        grid.setdefault(c, []).append(x); out.append(j)
        if len(out) >= n: break
    return p[out], m[out]
class Mesh:
    def __init__(s): s.p, s.t, s.n, s.uv, s.g, s.a, s.k = [], [], [], [], [], [], 0
    def add(s, p, t, n, uv, g, a): s.p.append(p); s.t.append(np.asarray(t) + s.k); s.n.append(n); s.uv.append(uv); s.g.append(g); s.a.append(a); s.k += len(p)
    def out(s, name): p, t, n, uv, g, a = (np.concatenate(x).astype(F if i != 1 else int) for i, x in enumerate((s.p, s.t, s.n, s.uv, s.g, s.a))); n /= np.maximum(norm(n), 1e-6)[:, None]; piece(name, p, t, only('head')(p), uv=uv[t].reshape(-1, 2), ao=np.clip(a, .25, 1), tip=np.clip(g, 0, 1), n=n, mat='cabelo')
def paths(p, n, L, flow, lift, seg=4, grav=0.0, curl=0.0, turns=2.0, stay=.0025, follow=.35, stiff=0.0):
    # Walk each strand away from its root; it never goes back into the skull.
    m = len(p); L = np.broadcast_to(np.asarray(L, F), (m,)); lift = np.broadcast_to(np.asarray(lift, F), (m,)); d = n * lift[:, None] + flow * (1 - lift)[:, None]; d /= np.maximum(norm(d), 1e-6)[:, None]; x = p - n * .0008; out = [x]; side = np.cross(n, d); side /= np.maximum(norm(side), 1e-6)[:, None]; ph = rng.random(m) * TAU
    for i in range(seg):
        d = d + flow * follow * (1 - lift)[:, None] / seg * 2 + V(0, -grav, 0) / seg; d /= norm(d)[:, None]; x = x + d * (L / seg)[:, None]
        if curl: a = ph + turns * TAU * (i + 1) / seg; x = x + (side * np.cos(a)[:, None] + np.cross(d, side) * np.sin(a)[:, None]) * (curl * min(1, (i + 1) / 2))
        h = hull(x); o = (x - C) / (R * R); o /= norm(o)[:, None]; low = np.maximum(stay * (1 + rng.random(m) * 1.4) - h, 0); x = x + o * np.minimum(low, .01)[:, None]; out.append(x)
    return np.stack(out, 1)
def cards(M, X, n, width, taper=.55, face=None, col=None):
    m, k = X.shape[:2]; T = np.gradient(X, axis=1); T /= np.maximum(norm(T), 1e-9)[..., None]; o = (X - C) / (R * R); o /= norm(o)[..., None]; s = np.cross(T, o if face is None else face); s /= np.maximum(norm(s), 1e-6)[..., None]; w = np.broadcast_to(np.asarray(width, F), (m,))[:, None] * (1 - (1 - taper) * np.linspace(0, 1, k) ** 2)[None]; tw = (rng.random(m) - .5) * .9; s = s * np.cos(tw)[:, None, None] + np.cross(T, s) * np.sin(tw)[:, None, None]
    a, b = X - s * w[..., None] / 2, X + s * w[..., None] / 2; P = np.stack([a, b], 2).reshape(-1, 3); c = rng.integers(0, 8, m) if col is None else col; u0, u1 = (c + .06) * .75 / 8, (c + .94) * .75 / 8; flip_ = rng.random(m) < .5; u0, u1 = np.where(flip_, u1, u0), np.where(flip_, u0, u1); v = np.linspace(.01, .97, k); uv = np.stack([np.stack([np.repeat(u0[:, None], k, 1), np.repeat(v[None], m, 0)], -1), np.stack([np.repeat(u1[:, None], k, 1), np.repeat(v[None], m, 0)], -1)], 2).reshape(-1, 2)
    i = (np.arange(m)[:, None] * k + np.arange(k - 1)[None]).ravel() * 2; t = np.concatenate([np.stack([i, i + 1, i + 3], 1), np.stack([i, i + 3, i + 2], 1)]); N = o * .75 + np.cross(s, T) * np.sign((np.cross(s, T) * o).sum(-1, keepdims=True)) * .4; g = np.repeat(np.linspace(0, 1, k)[None], m, 0); h = hull(X); dep = np.clip(.42 + h * 26, .3, 1); M.add(P, t, np.repeat(N.reshape(-1, 3), 2, 0), uv, np.repeat(g.ravel(), 2), np.repeat(dep.ravel(), 2))
def tubes(M, X, rad, sides=6, bump=0.0, beat=0, reps=6.0, flat=1.0):
    # Braids, dreads and locks: cords with the rope texture running along.
    for x, r in zip(X, np.broadcast_to(np.asarray(rad, F), (len(X),))):
        k = len(x); T = np.gradient(x, axis=0); T /= np.maximum(norm(T), 1e-9)[:, None]; o = (x - C) / (R * R); o /= norm(o)[:, None]; s = np.cross(T, o); s /= np.maximum(norm(s), 1e-6)[:, None]; u = np.cross(s, T); a = np.linspace(0, TAU, sides + 1); tt = np.linspace(0, 1, k); rr = r * (1 - .45 * tt ** 5) * (1 + bump * np.sin(tt * beat * TAU)); rr[-1] *= .35
        ring = s[:, None] * np.cos(a)[None, :, None] + u[:, None] * np.sin(a)[None, :, None] * flat; P = x[:, None] + ring * rr[:, None, None]; uv = np.stack([np.repeat((.76 + .23 * a / TAU)[None], k, 0), np.repeat((((tt * reps) % 2) * .24 + .004)[:, None] if False else (.004 + .49 * tt)[:, None], sides + 1, 1)], -1); i = (np.arange(k - 1)[:, None] * (sides + 1) + np.arange(sides)[None]).ravel(); S = sides + 1; t = np.concatenate([np.stack([i, i + 1, i + S + 1], 1), np.stack([i, i + S + 1, i + S], 1)]); M.add(P.reshape(-1, 3), t[:, ::-1], ring.reshape(-1, 3), uv.reshape(-1, 2), np.repeat(tt, S), np.clip(.45 + hull(P.reshape(-1, 3)) * 22, .35, 1))
def cap(M, thick=.0012, keep=None, shape=None):
    # Under the strands, a close layer of short hair, so the scalp never shows through.
    t = ST if keep is None else ST[keep(B.P[ST].mean(1))]; used = np.unique(t); to = np.zeros(len(B.P), int); to[used] = np.arange(len(used)); p, n = B.P[used], HN[used]; th = thick if shape is None else shape(p); th = np.broadcast_to(np.asarray(th, F), (len(p),)); q = p + n * th[:, None]; a = np.arctan2(p[:, 0], p[:, 2] - .02) / TAU + .5; uv = np.stack([.76 + .23 * np.abs(((a * 3) % 1) * 2 - 1), .52 + .46 * np.clip((p[:, 1] - .90) / .102, 0, 1)], -1); M.add(q, to[t], n, uv, np.zeros(len(q)), np.full(len(q), .5))
def ang(p): return np.arctan2(p[:, 0], p[:, 2] - .030)                # 0 in front, half a turn behind
def high(p): return np.clip((p[:, 1] - .905) / .095, 0, 1)
back = lambda p: step(.045, -.01, p[:, 2]); front = lambda p: step(.045, .072, p[:, 2]); top = lambda p: step(.972, .990, p[:, 1]); sidew = lambda p: step(.024, .037, np.abs(p[:, 0]))
def along(p, n, v): v = np.broadcast_to(np.asarray(v, F), p.shape); f = v - n * (v * n).sum(1, keepdims=True); return f / np.maximum(norm(f), 1e-6)[:, None]
down = lambda p, n: along(p, n, (0, -1, 0)); out_ = lambda p: np.stack([np.sign(p[:, 0]) * np.minimum(np.abs(p[:, 0]) / .02, 1), 0 * p[:, 0], 0 * p[:, 0]], 1)
def fade(M, y0, n=900, L=.004):  # shaved sides that grow towards the top
    p, m = scatter(n, lambda q: q[:, 1] < y0 + .006); X = paths(p, m, L * (.4 + .9 * step(.915, y0, p[:, 1])), down(p, m), .35, 2, stay=.0006); cards(M, X, m, .0052)
CUT = {}
def cut(f): CUT[f.__name__[2:]] = f; return f
@cut
def h_raio(M):
    p, n = scatter(1100); t = top(p); f = along(p, n, (0, .35, -.6) * np.ones_like(p) + out_(p) * .35 + np.stack([0 * t, 0 * t, 1.1 * front(p)], 1)); L = .012 + .020 * step(.95, .99, p[:, 1]) + .006 * front(p); X = paths(p, n, L * rng.uniform(.75, 1.2, len(p)), f, .42 + .42 * t, 4, grav=-.15); q = np.round(p / .009) * .009; X[:, -2:] += ((q - p) * np.array([1.0, 1, 1]))[:, None] * np.array([.35, .8])[None, :, None]; cards(M, X, n, .0056, .22)
@cut
def h_franja(M):
    p, n = scatter(1100); f = along(p, n, np.stack([p[:, 0] * 14 + .35, -.25 - 0 * p[:, 0], .9 - 1.8 * back(p)], 1)); X = paths(p, n, .020 + .014 * front(p) + .008 * back(p), f, .24, 5, grav=.75, stay=.0032); cards(M, X, n, .0060, .4)
@cut
def h_quiff(M):
    fade(M, .955); p, n = scatter(900, lambda q: q[:, 1] > .950); f = along(p, n, np.stack([p[:, 0] * 8, 0 * p[:, 0] + .4, -.9 + 0 * p[:, 0]], 1)); L = .013 + .010 * front(p); X = paths(p, n, L, f, .18 + .42 * front(p), 5, stay=.0024); cards(M, X, n, .0056, .35)
@cut
def h_navalha(M): fade(M, 1.0, 1900, .0026)
@cut
def h_baixo(M): fade(M, 1.01, 2000, .0046)
@cut
def h_samurai(M):
    K = V(0, .996, -.006); p, n = scatter(1000); f = along(p, n, K - p); X = paths(p, n, np.minimum(norm(p - K) * 1.05, .085), f, .06, 5, stay=.0022, follow=.9); cards(M, X, n, .0058, .8); a = rng.random(110) * TAU; q = K + np.stack([np.cos(a) * .006, 0 * a + .002, np.sin(a) * .006], 1); m = np.stack([np.cos(a) * .5, 0 * a + .9, np.sin(a) * .5 - .3], 1); m /= norm(m)[:, None]; cards(M, paths(q, m, .026, along(q, m, (0, -.5, -1)), .55, 5, grav=1.5), m, .0058, .3); th = np.linspace(0, TAU, 26); tubes(M, (K + np.stack([np.cos(th) * .0085, 0 * th + .004, np.sin(th) * .0085], 1))[None], .0030)
@cut
def h_pompadour(M):
    fade(M, .950); p, n = scatter(1050, lambda q: q[:, 1] > .945); u = front(p) * step(.96, .98, p[:, 1]); f = along(p, n, np.stack([p[:, 0] * 5, .9 * u, -1 + 0 * u], 1)); X = paths(p, n, .018 + .013 * u + .005 * top(p), f, .12 + .48 * u, 6, grav=.12, stay=.0040); cards(M, X, n, .0060, .5)
def rows(M, n=11, loose=.030, rad=.0036):
    xs = np.linspace(-.036, .036, n); P = []
    for x0 in xs:
        e = np.linspace(0, 1, 26); a = (1 - e) * .62 + e * 3.45; y = np.sin(a); z = np.cos(a); w = np.sqrt(np.clip(1 - (x0 / .0425) ** 2, .02, 1)); q = np.stack([x0 * (1 + .1 * np.sin(e * 3.1)), C[1] + y * R[1] * w * 1.0, C[2] + z * R[2] * w], 1); q = q[(q[:, 1] > .908)]; o = (q - C) / (R * R); o /= norm(o)[:, None]; h = hull(q); q = q + o * (.0022 - h)[:, None]; P.append(q)
    return P
def lay(q, k): d = np.concatenate([[0], np.cumsum(norm(np.diff(q, axis=0)))]); x = np.linspace(0, d[-1], k); return np.stack([np.interp(x, d, q[:, i]) for i in range(3)], 1)
def fall(x, L, k=8, sw=0.0):  # continue a cord down from its last point
    out = [x]; d = V(0, -.6, -.5) if x[2] < .03 else V(0, -1, 0); o = (x - C) * V(1, 0, 1); o /= max(float(norm(o)), 1e-6); d = d * .6 + o * .5 + V(0, -.2, 0)
    for i in range(k): d = d + V(0, -.55, 0); d = d / norm(d); x = x + d * L / k + V(rng.normal() * sw, 0, rng.normal() * sw); h = float(hull(x[None])[0]); q = (x - C) / (R * R); x = x + q / norm(q) * max(0, .0045 - h); out.append(x)
    return np.array(out, F)
@cut
def h_trancas(M):
    for q in rows(M): q = np.concatenate([q, fall(q[-1], .055, 7)[1:]]); tubes(M, lay(q, 40)[None], .0036, bump=.16, beat=17, flat=.85)
def locks(M, n, rad, L, bump, beat, sw=.0008, hold=.35):
    p, m = scatter(n, lambda q: q[:, 1] > .925); P = []
    for a, b in zip(p, m):
        o = (a - C) * V(1, 0, 1); o = o / max(float(norm(o)), 1e-6); fr = float(step(.045, .068, np.float32(a[2]))); l = L * rng.uniform(.8, 1.12) * (1 - .45 * fr); x = a.copy(); q = [x]; d = b * hold + V(0, .25, -.12) + o * .5 * (1 - fr) + V((1 if a[0] + rng.normal() * .004 > 0 else -1) * 1.3 * fr, 0, -.5 * fr)
        for i in range(12): d = d * .74 + V(0, -.42, 0) + V(rng.normal(), 0, rng.normal()) * .05; e = d / norm(d); x = x + e * l / 12 + V(rng.normal(), 0, rng.normal()) * sw; h = float(hull(x[None])[0]); w = (x - C) / (R * R); x = x + w / norm(w) * max(0, .0055 + .004 * rng.random() - h); q.append(x)
        P.append(lay(np.array(q, F), 15))
    tubes(M, np.stack(P), rad * rng.uniform(.85, 1.15, len(P)), sides=5, bump=bump, beat=beat)
@cut
def h_box(M): locks(M, 84, .0028, .084, .13, 9)
@cut
def h_dreads(M): locks(M, 66, .0040, .060, .09, 4, .0016, .5)
@cut
def h_black(M):
    cap(M, shape=lambda p: .003 + .012 * high(p)); p, n = scatter(2100); d = n + rng.normal(size=n.shape) * .28; d /= norm(d)[:, None]; L = (.008 + .015 * step(.0, .45, high(p))) * rng.uniform(.86, 1.06, len(p)); X = paths(p, d.astype(F), L, d.astype(F), .97, 3, curl=.0018, turns=1.3); cards(M, X, n, .0062, .9, face=None)
@cut
def h_cachos(M):
    cap(M, shape=lambda p: .0015 + .003 * high(p)); p, n = scatter(520); X = paths(p, n, (.018 + .012 * top(p)) * rng.uniform(.8, 1.2, len(p)), along(p, n, np.stack([p[:, 0] * 18, 0 * p[:, 0] - .3, (p[:, 2] - .03) * 16], 1)), .55, 9, grav=1.0, curl=.0030, turns=2.1, stay=.003); cards(M, X, n, .0050, .6)
@cut
def h_moicano(M):
    fade(M, 1.0, 1100, .0024); p, n = scatter(620, lambda q: np.abs(q[:, 0]) < .0095, spread=40); X = paths(p, n, .022 + .010 * step(-.02, .05, p[:, 2]), along(p, n, (0, .5, -.5)), .88, 4, grav=-.2, stay=.002); cards(M, X, n, .0062, .35, face=np.broadcast_to(V(1, 0, 0), X.shape))
@cut
def h_coque(M):
    K = V(0, .985, -.024); p, n = scatter(1000); f = along(p, n, K - p); cards(M, paths(p, n, np.minimum(norm(p - K) * 1.02, .085), f, .05, 5, stay=.0020, follow=.9), n, .0058, .85); th = np.linspace(0, TAU * 2.6, 60); r = np.linspace(.0135, .004, 60); ax = V(0, .55, -.83); e1 = V(1, 0, 0); e2 = np.cross(ax, e1); q = K + ax * .003 + (e1 * np.cos(th)[:, None] + e2 * np.sin(th)[:, None]) * r[:, None] + ax * np.linspace(0, .012, 60)[:, None]; tubes(M, q[None], .0062, sides=8, bump=.05, beat=9)
@cut
def h_mullet(M):
    p, n = scatter(1100); b = back(p) * step(.965, .92, p[:, 1]); f = along(p, n, np.stack([p[:, 0] * 10, -.5 - 0 * b, -.5 - .4 * b + .5 * front(p)], 1)); X = paths(p, n, .013 + .036 * b + .007 * top(p), f, .28, 5, grav=.5, stay=.0026); cards(M, X, n, .0060, .4)
@cut
def h_flattop(M):
    cap(M, shape=lambda p: .001 + .006 * top(p)); fade(M, .960); p, n = scatter(1500, lambda q: q[:, 1] > .955); f = along(p, n, (0, 1, 0)); d = n * .35 + UP; d /= norm(d)[:, None]; L = np.clip((1.013 - p[:, 1]) / np.maximum(d[:, 1], .4), .004, .036); X = paths(p, d, L, d, .95, 3, stay=.001); cards(M, X, n, .0056, .95)
def wild(M, dirs, L, n=560, w=.0064, lift=.7, grav=-.4, sharp=.2):
    p, m = scatter(int(n * 1.6)); X = paths(p, m, .64 * L(p) * rng.uniform(.75, 1.2, len(p)), along(p, m, dirs(p)), lift, 6, grav=grav, stay=.003, curl=.0014, turns=1.2); cards(M, X, m, w, sharp)
@cut
def h_chama(M): wild(M, lambda p: np.stack([p[:, 0] * -6, 1 + 0 * p[:, 0], -.7 + 0 * p[:, 0]], 1), lambda p: .026 + .046 * step(.94, .995, p[:, 1]), 640)
@cut
def h_aurora(M): wild(M, lambda p: np.stack([.25 + p[:, 0] * 6, .25 + 0 * p[:, 0], -1 + 0 * p[:, 0]], 1), lambda p: .040 + .060 * step(.93, .99, p[:, 1]), 640, lift=.42, grav=.35)
@cut
def h_plasma(M): wild(M, lambda p: np.stack([p[:, 0] * 10, 1.1 + 0 * p[:, 0], -.35 + 0 * p[:, 0]], 1), lambda p: .030 + .036 * step(.94, .995, p[:, 1]), 620, lift=.62, grav=-.7, sharp=.12)
# Beards grow on the jaw: the same strands, shorter, and only where a beard grows.
FT = ff[~sc_v[ff].any(1) & (B.P[ff][:, :, 1] > .862).all(1) & (B.P[ff][:, :, 1] < .945).all(1) & (B.P[ff][:, :, 2] > .012).all(1)]; lips = B.P[B.mask('lips') > .5]; LIP = lips.mean(0); lipd = lambda p: norm((p - LIP) / V(.0175, .0088, .03)) - 1
chinline = lambda p: .898 + .030 * step(.018, .036, np.abs(p[:, 0]))                                                # upper edge of a full beard
def whiskers(name, n, keep, L, w=.0042, grav=.2, lift=.35, curl=0.0):
    M = Mesh(); p, m = scatter(n, keep, FT, 30); X = paths(p, m, L(p) * rng.uniform(.7, 1.15, len(p)), along(p, m, np.stack([p[:, 0] * 10, -1 + 0 * p[:, 0], .25 + 0 * p[:, 0]], 1)), lift, 4, grav=grav, stay=-1, curl=curl); cards(M, X, m, w, .35, face=np.repeat(m[:, None], 5, 1)); M.out('barba_' + name)
tache = lambda p: (np.abs(p[:, 0]) < .0165) & (p[:, 1] > .9108 - np.abs(p[:, 0]) * .28) & (p[:, 1] < .9185 - np.abs(p[:, 0]) * .30) & (p[:, 2] > .062); goatee = lambda p: (np.abs(p[:, 0]) < .0130) & (p[:, 1] < .8965) & (p[:, 1] > .868) & (p[:, 2] > .058); full = lambda p: (p[:, 1] < chinline(p)) & (p[:, 1] > .872 - .0) & (lipd(p) > .02) & (p[:, 2] > .020)
def beards():
    whiskers('bigode', 210, tache, lambda p: .0062 + 0 * p[:, 0], .0040); whiskers('cavanhaque', 260, lambda p: goatee(p) | tache(p), lambda p: .0070 + .004 * (p[:, 1] < .885)); whiskers('cheia', 900, lambda p: full(p) | tache(p), lambda p: .0070 + .0040 * step(.900, .880, p[:, 1])); whiskers('viking', 900, lambda p: full(p) | tache(p), lambda p: .012 + .040 * step(.900, .878, p[:, 1]) * step(.03, .008, np.abs(p[:, 0])), .0052, .35, .4, .0010)
which = sys.argv[sys.argv.index('--') + 3]
if which == 'cabelos':
    for nm, f in CUT.items(): M = Mesh(); f(M); M.out('cabelo_' + nm)
else: beards()
for r in REPORT: print('PECA %-18s %6d %6d' % r)
OUT = os.path.join(HERE, '..', '..', 'finta', '..', 'assets-src', 'real', 'pronto', which + '.glb')
def ship(OUT, name): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, name + '.blend')); bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_skins=True, export_animations=False, export_apply=False, export_influence_nb=4, export_all_influences=False, export_materials='PLACEHOLDER', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=13, export_draco_normal_quantization=8, export_draco_texcoord_quantization=11, export_draco_color_quantization=8, export_draco_generic_quantization=8); print('GLB', name, round(os.path.getsize(OUT) / 1024), 'KB')
if which == 'cabelos': ship(OUT, which)
