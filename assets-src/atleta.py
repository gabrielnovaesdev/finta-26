# Builds the Finta athlete and writes finta/public/assets/atleta.glb.
#   blender -b --factory-startup -P assets-src/atleta.py -- [--sheet preview.png] [--blend atleta.blend]
# Every piece is a distance field turned into a mesh, so normals, occlusion and skin weights come from the same maths.
# Space: Y up, the athlete faces +Z and its left is +X. One unit is the height from sole to skull.
import bpy, sys, os, math, time
import numpy as np
import openvdb as vdb

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'finta', 'public', 'assets', 'atleta.glb')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name: ARGS[ARGS.index(name) + 1] if name in ARGS else None
F = np.float32
V = lambda *p: np.array(p, F)

# ---------------------------------------------------------------- skeleton
D45 = V(math.sin(math.radians(45)), -math.cos(math.radians(45)), 0)
SHOULDER = V(.120, .740, -.008)
ELBOW = SHOULDER + D45 * .150
WRIST = ELBOW + D45 * .132
HIP, KNEE, ANKLE = V(.052, .478, .0), V(.056, .270, .006), V(.058, .062, -.012)
BONES = {  # name: (head, tail, parent)
    'hips': (V(0, .500, 0), V(0, .545, 0), None),
    'spine': (V(0, .545, 0), V(0, .625, -.004), 'hips'),
    'chest': (V(0, .625, -.004), V(0, .765, -.012), 'spine'),
    'neck': (V(0, .765, -.012), V(0, .822, -.002), 'chest'),
    'head': (V(0, .822, -.002), V(0, 1.0, -.002), 'neck'),
}
flip = lambda p: p * V(-1, 1, 1)
for side, m in (('L', lambda p: p), ('R', flip)):
    BONES['arm' + side] = (m(SHOULDER), m(ELBOW), 'chest')
    BONES['fore' + side] = (m(ELBOW), m(WRIST), 'arm' + side)
    BONES['hand' + side] = (m(WRIST), m(WRIST + D45 * .07), 'fore' + side)
    BONES['thigh' + side] = (m(HIP), m(KNEE), 'hips')
    BONES['shin' + side] = (m(KNEE), m(ANKLE), 'thigh' + side)
    BONES['foot' + side] = (m(ANKLE), m(ANKLE + V(0, -.04, .1)), 'shin' + side)
NAMES = list(BONES)

# ---------------------------------------------------------------- distance fields
norm = lambda q: np.sqrt((q * q).sum(-1))
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)
smax = lambda a, b, k: -smin(-a, -b, k)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def ball(P, c, r): return norm(P - V(*c)) - r
def blob(P, c, r, rot=None):
    q = P - V(*c)
    if rot is not None: q = q @ rot
    r = V(*r); k0 = norm(q / r); k1 = norm(q / (r * r))
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def turn(axis, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis], F)
def profile(t, keys):
    # Smooth curve through (t, value): cubic with finite slopes, flat at the ends.
    x, y = np.array([k[0] for k in keys], F), np.array([k[1] for k in keys], F)
    if len(x) == 2: return y[0] + (y[1] - y[0]) * np.clip((t - x[0]) / (x[1] - x[0]), 0, 1)
    m = np.zeros_like(y)
    if len(x) > 2: m[1:-1] = (y[2:] - y[:-2]) / (x[2:] - x[:-2])
    i = np.clip(np.searchsorted(x, t) - 1, 0, len(x) - 2)
    h = x[i + 1] - x[i]; u = np.clip((t - x[i]) / h, 0, 1)
    return ((1 + 2 * u) * (1 - u) ** 2 * y[i] + u * (1 - u) ** 2 * h * m[i] + u * u * (3 - 2 * u) * y[i + 1] + u * u * (u - 1) * h * m[i + 1])
def limb(P, a, b, keys, squash=None):
    a, b = np.asarray(a, F), np.asarray(b, F); ab = b - a
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    q = P - a - t[..., None] * ab
    if squash is not None:
        axis, k = squash; axis = V(*axis) / np.linalg.norm(axis); along = q @ axis
        q = q + (along * (k - 1))[..., None] * axis
    return norm(q) - (profile(t, keys) if len(keys) > 1 else keys[0][1])
along = lambda P, a, b: ((P - a) @ (b - a)) / ((b - a) @ (b - a))
mirror = lambda P: np.concatenate([np.abs(P[..., :1]), P[..., 1:]], -1)

# ---- body under the clothes
THIGH = [(0, .058), (.35, .057), (.75, .047), (1, .040)]
CALF = [(0, .0385), (.12, .0375), (.34, .0425), (.62, .034), (.88, .0245), (1, .0245)]
def leg(P, grow=0):
    a = limb(P, HIP, KNEE, THIGH)
    b = limb(P - V(0, 0, 1) * 0, KNEE, ANKLE, CALF)
    calf = blob(P, KNEE + V(.002, -.066, -.020), (.030, .060, .026))
    cap = blob(P, KNEE + V(0, .004, .027), (.022, .027, .017))
    return smin(smin(smin(a, b, .02), calf, .02), cap, .014) - grow
UPPER = [(0, .041), (.4, .0385), (.75, .031), (1, .0275)]
FORE = [(0, .0275), (.25, .0315), (.6, .026), (1, .0195)]
def arm(P):
    d = smin(limb(P, SHOULDER, ELBOW, UPPER), limb(P, ELBOW, WRIST, FORE, ((0, 0, 1), 1.06)), .012)
    delt = blob(P, SHOULDER + D45 * .038 + V(.008, .008, 0), (.041, .046, .043))
    return smin(d, delt, .02)
PALM = V(-D45[1], D45[0], 0) * -1  # the palm looks at the thigh
def hand(P):
    at = lambda f, n, z: WRIST + D45 * f + PALM * n + V(0, 0, z)
    R = np.stack([D45, PALM, V(0, 0, 1)], 1)
    q = (P - at(.036, .002, .002)) @ R
    box = np.abs(q) - V(.021, .0055, .0185)
    d = norm(np.maximum(box, 0)) + np.minimum(box.max(-1), 0) - .0085
    d = smin(d, limb(P, WRIST - D45 * .01, at(.022, 0, 0), [(0, .0195), (1, .0175)], ((0, 0, 1), .95)), .012)
    fingers = None
    for i, (z, n) in enumerate([(.0215, .92), (.0075, 1), (-.0065, .96), (-.0195, .8)]):
        a, b, c, e = at(.054, .001, z), at(.054 + .025 * n, .009, z * .95), at(.054 + .038 * n, .026, z * .88), at(.054 + .035 * n, .043, z * .84)
        f = np.minimum(np.minimum(limb(P, a, b, [(0, .0092), (1, .0086)]), limb(P, b, c, [(0, .0086), (1, .008)])), limb(P, c, e, [(0, .008), (1, .0072)]))
        fingers = f if fingers is None else smin(fingers, f, .0035)
    d = smin(d, fingers, .006)
    a, b, c = at(.012, .004, .017), at(.036, .013, .032), at(.062, .023, .030)
    return smin(d, np.minimum(limb(P, a, b, [(0, .0105), (1, .009)]), limb(P, b, c, [(0, .009), (1, .0075)])), .007)

# ---- head
def skull(P):
    return smin(blob(P, (0, .917, -.014), (.0735, .0835, .0885)), blob(P, (0, .876, .018), (.0605, .074, .068)), .03)
def neck(P):
    return limb(P, (0, .725, -.018), (0, .845, -.004), [(0, .056), (.35, .0465), (1, .044)], ((1, 0, 0), .97))
def face(P):
    S = mirror(P)
    d = skull(P)
    d = smin(d, blob(P, (0, .836, .028), (.0465, .034, .050)), .024)                       # jaw
    d = smin(d, limb(S, (.043, .846, -.004), (.018, .809, .060), [(0, .013), (1, .0125)]), .022)  # jaw line
    d = smin(d, blob(P, (0, .811, .064), (.019, .014, .017)), .016)                        # chin
    d = smin(d, blob(S, (.040, .866, .048), (.021, .015, .022)), .020)                     # cheekbone
    d = smin(d, limb(S, (.010, .9015, .0765), (.047, .9030, .0560), [(0, .010), (1, .0095)]), .016)  # brow
    d = smax(d, -blob(S, (.0315, .8845, .0935), (.0205, .0125, .0145)), .014)              # eye socket
    d = smin(d, blob(S, (.0305, .8835, .0665), (.0165, .0125, .0125)), .006)               # eye
    d = smin(d, limb(P, (0, .894, .0795), (0, .8655, .0985), [(0, .0065), (.6, .0085), (1, .0100)], ((1, 0, 0), 1.0)), .013)  # nose
    d = smin(d, blob(S, (.0095, .8625, .0885), (.0072, .0062, .0085)), .007)               # nostrils
    d = smin(d, blob(P, (0, .8395, .0795), (.0195, .0052, .0085)), .008)                   # lips
    d = smin(d, blob(P, (0, .8325, .0785), (.0155, .0050, .0080)), .006)
    ear = blob(S, (.0755, .8775, -.008), (.0105, .0245, .0165), turn('y', 24))
    ear = smax(ear, -blob(S, (.0865, .8795, -.003), (.0070, .0150, .0095), turn('y', 24)), .005)
    d = smin(d, ear, .007)
    return d
def head(P): return smin(face(P), neck(P), .018)

# ---- clothes
def fold(P, amp):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    a = np.sin(y * 74 + np.abs(x) * 52 + z * 30 + .7 * np.sin(x * 40)) * step(.62, .50, y)
    b = np.sin(np.abs(x) * 96 - y * 60 + 1.3 + z * 44) * step(.60, .69, y) * step(.05, .11, np.abs(x)) * .8
    c = np.sin(x * 60 + y * 31 + 2) * np.sin(y * 47 - x * 21) * .6
    return amp * (a + b + c)
TA = [(.415, .1255), (.46, .1245), (.52, .1165), (.575, .1120), (.635, .1220), (.69, .1350), (.725, .1320), (.752, .1010), (.785, .046)]
TB = [(.415, .0905), (.46, .0890), (.52, .0800), (.575, .0755), (.635, .0770), (.69, .0785), (.725, .0730), (.752, .0605), (.785, .041)]
TC = [(.415, .002), (.52, .002), (.60, .001), (.69, .000), (.75, -.012), (.785, -.014)]
def trunk(P):
    y = P[..., 1]; a, b, c = profile(y, TA), profile(y, TB), profile(y, TC)
    x, z = np.abs(P[..., 0]) / a, np.abs(P[..., 2] - c) / b
    r = (x ** 2.35 + z ** 2.35) ** (1 / 2.35)
    d = (r - 1) * np.minimum(a, b) * (.72 + .28 * np.minimum(r, 1.4))
    pec = blob(mirror(P), (.056, .706, .042), (.058, .030, .0320))
    d = smin(d, pec, .045)
    return np.maximum(d, y - .79)
SLEEVE = .118
def sleeve(S): return limb(S, SHOULDER - D45 * .03 + V(-.012, .002, 0), SHOULDER + D45 * .150, [(0, .050), (.35, .0535), (.7, .0505), (1, .0530)], ((0, 0, 1), .97))
def neckline(P):
    # Distance to the neck opening: negative inside. A round hole with a short V in front.
    y, x, z = P[..., 1], P[..., 0], P[..., 2]
    hole = limb(P, (0, .742, -.018), (0, .90, -.002), [(0, .050), (.4, .056), (1, .07)])
    vee = np.maximum((np.abs(x) - (y - .722) * .62) * .85, .02 - z)
    return smin(hole, vee, .012)
def shirt_solid(P, folds=True):
    S = mirror(P)
    d = smin(trunk(P), sleeve(S), .026)
    return d + fold(P, .0016) if folds else d
def shirt(P):
    S = mirror(P); s = (S - SHOULDER) @ D45; arm_tube = sleeve(S)
    d = smin(trunk(P), smax(arm_tube, s - SLEEVE, .0035), .026) + fold(P, .0016)
    d = np.maximum(d, -np.maximum(arm_tube + .0075, SLEEVE - .032 - s))  # hollow at the cuff
    hem = .4400 - .004 * np.cos(P[..., 0] * 22)
    d = smax(d, hem - P[..., 1], .004)
    d = np.maximum(d, -np.maximum(trunk(P) + .009, P[..., 1] - .466))    # hollow at the hem
    return smax(d, -neckline(P), .003)
def collar(P):
    n = neckline(P)
    return smax(np.abs(shirt_solid(P, False) - .0005) - .0052, np.abs(n - .0055) - .0060, .003)
def shorts_solid(P):
    S = mirror(P)
    legs = limb(S, HIP + V(.000, .01, 0), V(.066, .318, .004), [(0, .0560), (.35, .0610), (1, .0655)], ((0, 0, 1), .95))
    pelvis = blob(P, (0, .490, .000), (.103, .070, .0755))
    d = smin(legs, pelvis, .03)
    x, y, z = S[..., 0], S[..., 1], S[..., 2]
    waves = .0022 * np.sin(x * 70 + z * 58 + y * 40) * step(.46, .36, y) + .0015 * np.sin(y * 110 + x * 90) * step(.40, .46, y)
    return d + waves
def shorts(P):
    S = mirror(P); y = P[..., 1]
    d = shorts_solid(P)
    d = smax(d, (.327 + (S[..., 0] - .06) * .10) - y, .0035)
    d = np.maximum(d, y - .515)
    gap = .0035 - S[..., 0]                                              # the two legs never fuse
    d = np.where(y < .415, smax(d, gap, .006), d)
    inner = limb(S, HIP + V(.000, .01, 0), V(.066, .318, .004), [(0, .050), (.45, .0530), (1, .0575)])
    return np.maximum(d, -np.maximum(inner, y - .362))
def sock(P):
    y = P[..., 1]
    d = leg(P, .0028) - .0022 * step(.198, .203, y) * step(.216, .211, y)
    return smax(smax(d, y - .2175, .003), .050 - y, .003)
def boot_solid(P):
    q = P - V(ANKLE[0], 0, 0)
    toe = blob(q, (.001, .024, .074), (.0335, .0245, .0440))
    mid = blob(q, (-.001, .034, .026), (.0300, .0330, .0560))
    heel = blob(q, (0, .036, -.026), (.0275, .0370, .0300))
    top = limb(q, (0, .046, -.013), (0, .078, -.014), [(0, .0305), (1, .0290)])
    return smin(smin(smin(toe, mid, .024), heel, .022), top, .014)
def boot(P):
    y = P[..., 1]; rim = .0765 - (P[..., 2] + .012) * .22
    return smax(smax(boot_solid(P), .0155 - y, .003), y - rim, .004)
def sole(P):
    q = P - V(ANKLE[0], 0, 0); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    half = profile(z, [(-.058, .012), (-.044, .0245), (-.01, .0240), (.03, .0275), (.075, .0345), (.105, .0245), (.122, .008)])
    plate = np.maximum(np.maximum(np.abs(x) - half, np.maximum(-.0565 - z, z - .1195)), np.abs(y - .0125) - .0055) - .0008
    d = plate
    for sx, sz in ((.018, .088), (-.018, .088), (.022, .052), (-.022, .052), (.015, -.034), (-.015, -.034)):
        d = np.minimum(d, np.maximum(norm(q[..., [0, 2]] - V(sx, sz)) - (.0052 + y * .16), np.abs(y - .005) - .005))
    return d
def lace(P):
    # Four crossed bands that hug the instep.
    q = P - V(ANKLE[0], 0, 0); x, y, z = q[..., 0], q[..., 1], q[..., 2]; d = None
    for i in range(4):
        k = np.abs(z - .019 - i * .0125 + (x if i % 2 else -x) * .28) - .0030
        d = k if d is None else np.minimum(d, k)
    return smax(smax(np.maximum(d, np.abs(boot_solid(P) - .0008) - .0030), np.abs(x) - .0150, .002), np.maximum(.034 - y, y - .0800 + (z + .012) * .22), .002)

# ---- hair: a cap that follows the skull and locks that grow from it
def hairline(P, front, side, nape):
    # Height of the hair border around the head, by angle: forehead, temple, nape.
    a = np.abs(np.arctan2(P[..., 0], P[..., 2] + .012))
    return profile(a, [(0, front), (.62, front - .002), (.95, front - .020), (1.22, side), (1.72, side + .004), (2.05, nape + .022), (3.15, nape)])
def cap(P, thick, front, side, nape):
    return smax(skull(P) - thick, hairline(P, front, side, nape) - P[..., 1], .005)
def lock(P, base, d0, d1, size, r, flat=1.0, axis=(0, 0, 1)):
    # Curved spike: starts along d0, ends along d1.
    base, d0, d1 = V(*base), V(*d0), V(*d1); d0 /= np.linalg.norm(d0); d1 /= np.linalg.norm(d1)
    n, pts, d = 5, [base], None
    for i in range(n):
        k = (i + .5) / n; v = d0 * (1 - k) + d1 * k
        pts.append(pts[-1] + v / np.linalg.norm(v) * size / n)
    prof = lambda t: r * (1 - t ** 1.7) * (.86 + .5 * t * (1 - t)) + .0012
    for i in range(n):
        s = limb(P, pts[i], pts[i + 1], [(0, prof(i / n)), (1, prof((i + 1) / n))], (axis, flat))
        d = s if d is None else np.minimum(d, s)
    return d
def plasma_locks():
    L = []
    # Crown of flames: front row leans forward and up, the rest sweeps back.
    for x, z, lx, up, back, size, r in [
        (0, .052, .05, 1, .18, .128, .030), (.030, .044, .34, 1, .10, .108, .027), (-.030, .046, -.26, 1, .12, .114, .027),
        (.050, .020, .62, .92, -.12, .096, .025), (-.050, .022, -.60, .94, -.10, .098, .025),
        (.012, .012, .12, 1, -.26, .142, .032), (-.020, .010, -.18, 1, -.32, .128, .030),
        (.044, -.022, .60, .86, -.52, .100, .027), (-.044, -.020, -.58, .88, -.50, .102, .027),
        (.012, -.040, .10, .92, -.66, .124, .031), (-.016, -.056, -.12, .62, -.92, .112, .030),
        (.040, -.062, .44, .42, -.92, .092, .027), (-.042, -.060, -.46, .44, -.90, .094, .027),
        (0, -.086, 0, .08, -1, .076, .025), (.052, -.052, .72, .10, -.72, .070, .022), (-.052, -.052, -.72, .12, -.72, .070, .022)]:
        q = V(x, 0, z + .014) / V(.0735, 1, .0885); y = .917 + .0835 * math.sqrt(max(0, 1 - q[0] ** 2 - q[2] ** 2)) - .020
        L.append(((x, y, z), (lx, up, back), (lx * .55, 1, back * .5 + .10), size, r))
    for s in (1, -1):  # temples and sideburns point back
        L += [((s * .064, .905, .022), (s * .55, .25, -.55), (s * .30, .8, -.7), .062, .017), ((s * .066, .893, -.028), (s * .55, -.05, -.8), (s * .3, .45, -.9), .062, .019),
              ((s * .050, .868, -.062), (s * .5, -.25, -.9), (s * .25, .2, -1), .058, .019)]
    # A short fringe opens the forehead.
    L += [((.020, .962, .068), (.35, .75, .85), (.55, .7, -.1), .060, .017), ((-.018, .964, .068), (-.25, .8, .9), (-.5, .9, .0), .064, .018)]
    return L
def raio_locks():
    # The approved piece: three points on top, all to one side, each at its own height, over one swept mass.
    return [((-.034, .960, .026), (-.10, 1, .30), (.55, 1, .42), .092, .036), ((.002, .966, .034), (.06, 1, .42), (.62, 1, .40), .118, .038), ((.034, .955, .030), (.26, 1, .40), (.80, 1, .30), .146, .036),
            ((-.022, .968, -.022), (-.08, 1, -.10), (.50, 1, .20), .082, .040), ((.018, .970, -.024), (.10, 1, -.08), (.60, 1, .22), .100, .040), ((.0, .950, -.056), (0, .75, -.7), (.35, 1, -.10), .076, .040)]
def classic_locks():
    # Short side part from the neutral athlete plate: low volume pushed up and to the side.
    L = [((-.034, .966, .046), (.1, 1, .75), (.8, .45, .5), .066, .027), ((-.006, .972, .052), (.2, 1, .75), (.85, .4, .35), .070, .029), ((.026, .966, .046), (.4, 1, .6), (.9, .25, .1), .058, .026),
         ((-.020, .984, .006), (.1, 1, .3), (.8, .5, -.2), .058, .030), ((.022, .980, .000), (.4, 1, .1), (.9, .3, -.3), .050, .028), ((0, .976, -.042), (0, .8, -.5), (.4, .2, -1), .050, .032)]
    return L
HAIR = {'plasma': (.0075, .944, .890, .842, plasma_locks(), .007), 'raio': (.0050, .946, .888, .846, raio_locks(), .016), 'classico': (.0055, .946, .880, .842, classic_locks(), .012)}
def hair(name):
    thick, front, side, nape, locks, k = HAIR[name]
    def f(P):
        d = cap(P, thick, front, side, nape)
        tops = None
        for b, d0, d1, size, r in locks:
            l = lock(P, b, d0, d1, size, r); tops = l if tops is None else smin(tops, l, k)
        return smin(d, tops, .012)
    return f
def band(P):
    d = np.abs(skull(P) - .0105) - .0032; tilt = P[..., 1] - .925 + P[..., 2] * .14
    return smax(d, np.abs(tilt) - .0105, .002)
CROWN = V(0, 1.150, -.006)
def crown(P):
    q = (P - CROWN) @ turn('x', 17); x, y, z = q[..., 0], q[..., 1], q[..., 2]; R = .100
    r = np.sqrt(x * x + z * z); d = np.sqrt(((r - R) * .8) ** 2 + (y * .62) ** 2) - .0042
    for i in range(1, 11):
        a = math.pi / 2 + i * 2 * math.pi / 11; big = .030 if i % 2 else .020
        b = (math.cos(a) * R, 0, math.sin(a) * R)
        d = np.minimum(d, limb(q, b, (b[0] * 1.10, big, b[2] * 1.10), [(0, .0052), (1, .0008)]))
    s = q - V(0, .006, R + .002); f = np.sqrt(s[..., 0] ** 2 + s[..., 1] ** 2)
    d = np.minimum(d, np.sqrt((f - .0165) ** 2 + s[..., 2] ** 2) - .0040)
    for i in range(8):
        a = i * math.pi / 4; e = V(math.cos(a), math.sin(a), 0); w = .040 if i % 2 == 0 else .031
        d = np.minimum(d, limb(s, e * .019, e * w, [(0, .0046), (1, .0008)]))
    return d

# ---------------------------------------------------------------- weights
def put(W, name, w): W[:, NAMES.index(name)] += w
def w_torso(P, W, total):
    y = P[:, 1]; a, b, c = step(.505, .575, y), step(.585, .665, y), step(.752, .785, y)
    put(W, 'hips', total * (1 - a)); put(W, 'spine', total * a * (1 - b)); put(W, 'chest', total * b * (1 - c)); put(W, 'neck', total * c)
def w_arm(P, W, total):
    for side, sg in (('L', 1), ('R', -1)):
        S = P * V(sg, 1, 1); mine = total * (S[:, 0] > 0); s = (S - SHOULDER) @ D45
        a, b = step(.150 - .022, .150 + .022, s), step(.282 - .012, .282 + .010, s)
        put(W, 'arm' + side, mine * (1 - a)); put(W, 'fore' + side, mine * a * (1 - b)); put(W, 'hand' + side, mine * b)
def w_leg(P, W, total):
    for side, sg in (('L', 1), ('R', -1)):
        S = P * V(sg, 1, 1); mine = total * step(-.012, .012, S[:, 0]); y = S[:, 1]
        a, b = step(.270 + .030, .270 - .030, y), step(.078, .060, y)
        put(W, 'thigh' + side, mine * (1 - a)); put(W, 'shin' + side, mine * a * (1 - b)); put(W, 'foot' + side, mine * b)
def W_shirt(P, W):
    S = mirror(P); s = (S - SHOULDER) @ D45
    k = step(-.022, .024, trunk(P) - sleeve(S)) * step(-.035, .03, s)
    w_torso(P, W, 1 - k); w_arm(P, W, k)
def W_head(P, W):
    a, b = step(.752, .785, P[:, 1]), step(.800, .838, P[:, 1] + P[:, 2] * .25)
    put(W, 'chest', 1 - a); put(W, 'neck', a * (1 - b)); put(W, 'head', a * b)
def W_shorts(P, W):
    k = step(.505, .435, P[:, 1]) * step(-.004, .020, np.abs(P[:, 0]) + (.42 - P[:, 1]) * .5)
    put(W, 'hips', 1 - k); w_leg(P, W, k)
one = lambda name: lambda P, W: put(W, name, 1.0)

# ---------------------------------------------------------------- texture coordinates
TAU = 2 * math.pi
def uv_shirt(P, C):
    S = mirror(C); on_arm = (trunk(C) - sleeve(S)) > .012
    y = P[..., 1]; a, b, c = profile(y, TA), profile(y, TB), profile(y, TC)
    u = .5 + np.arctan2(P[..., 0] / a, (P[..., 2] - c) / b) / TAU; v = (y - .42) / .38 * .7
    sg = np.where(C[..., 0] < 0, -1, 1); q = P * np.stack([sg, np.ones_like(sg), np.ones_like(sg)], -1).astype(F)
    s = (q - SHOULDER) @ D45; o = q - SHOULDER - s[..., None] * D45
    ua = np.arctan2(o[..., 2], o @ -PALM) / TAU; ua = (ua + 1) % 1           # 0 on the outside of the arm
    return np.where(on_arm, (ua * .5 + np.where(sg > 0, .5, 0)), u), np.where(on_arm, .72 + .28 * np.clip(s / SLEEVE, 0, 1), v), np.where(on_arm, .5, 1.0)
def uv_round(cx, y0, y1, mirrored=False):
    def f(P, C):
        x = P[..., 0] - (np.where(C[..., 0] < 0, -cx, cx) if mirrored else cx)
        return .5 + np.arctan2(x, P[..., 2]) / TAU, (P[..., 1] - y0) / (y1 - y0), np.ones(P.shape[:-1])
    return f
def uv_face(P, C):
    front = C[..., 2] > .012
    return np.where(front, .5 + P[..., 0] / .2, .01), np.where(front, (P[..., 1] - .78) / .24, .01), np.zeros(P.shape[:-1])
def uv_boot(P, C): return (P[..., 2] + .06) / .18, P[..., 1] / .09, np.zeros(P.shape[:-1])

# ---------------------------------------------------------------- meshing
def grad(f, P, e=.0009):
    g = np.stack([f(P + V(e, 0, 0)) - f(P - V(e, 0, 0)), f(P + V(0, e, 0)) - f(P - V(0, e, 0)), f(P + V(0, 0, e)) - f(P - V(0, 0, e))], -1)
    return g / (2 * e)
def polygonise(f, lo, hi, h):
    lo, hi = V(*lo), V(*hi); n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + np.arange(n[i], dtype=F) * h for i in range(3)]
    D = np.empty(n, F)
    for i0 in range(0, n[0], 24):
        X = np.stack(np.meshgrid(ax[0][i0:i0 + 24], ax[1], ax[2], indexing='ij'), -1)
        D[i0:i0 + 24] = f(X)
    D[[0, -1]] = D[:, [0, -1]] = D[:, :, [0, -1]] = 3 * h
    g = vdb.FloatGrid(3 * h); g.copyFromArray(np.clip(D, -3 * h, 3 * h))
    p, t, q = g.convertToPolygons(0.0, 0.0)
    q = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]], t.reshape(-1, 3)]).astype(int)
    return p.astype(F) * h + lo, q
def tidy(p, t, tris):
    # Collapse to the budget and drop crumbs.
    me = bpy.data.meshes.new('raw'); me.from_pydata(p.tolist(), [], t.tolist()); ob = bpy.data.objects.new('raw', me); bpy.context.collection.objects.link(ob)
    if len(t) > tris:
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(t); m.use_collapse_triangulate = True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); ev.calc_loop_triangles()
    P = np.empty(len(ev.vertices) * 3, F); ev.vertices.foreach_get('co', P)
    T = np.empty(len(ev.loop_triangles) * 3, np.int32); ev.loop_triangles.foreach_get('vertices', T)
    P, T = P.reshape(-1, 3).copy(), T.reshape(-1, 3).copy(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return P, T

SOLIDS = [lambda P: head(P), lambda P: shirt_solid(P, False), lambda P: shorts_solid(P), lambda P: leg(mirror(P)), lambda P: boot_solid(mirror(P))]
def occlusion(P, N):
    ao = np.zeros(len(P), F); total = 0
    for h, w in ((.012, 1.0), (.026, .8), (.05, .6)):
        q = P + N * h; d = np.full(len(P), 1.0, F)
        for f in SOLIDS: d = np.minimum(d, f(q))
        ao += w * np.clip(d / h, 0, 1); total += w
    return ao / total

def to_blender(p): return np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
MATS = {}
def material(name):
    if name not in MATS:
        MATS[name] = m = bpy.data.materials.new(name); m.use_nodes = True
        c = {'pele': (.8, .42, .22), 'camisa': (.95, .75, .06), 'gola': (.0, .3, .15), 'short': (.03, .1, .5), 'meia': (.9, .9, .9), 'chuteira': (.95, .6, .05), 'sola': (.8, .8, .85), 'cabelo': (.05, .05, .08), 'ouro': (.9, .6, .15)}.get(name, (.5, .5, .5))
        m.diffuse_color = (*c, 1)
    return MATS[name]
REPORT = []
def piece(name, mat, f, lo, hi, h, tris, weigh, uv=None, sides=False, tip=None, soft=None, line=1.0):
    t0 = time.time(); p, t = polygonise(f, lo, hi, h); p, t = tidy(p, t, tris)
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; t = t[np.unique(np.sort(t, 1), axis=0, return_index=True)[1]]
    for _ in range(3):
        g = grad(f, p); d = f(p); L = np.maximum((g * g).sum(-1), .05)
        p = p - g * np.clip(d / L, -h * .6, h * .6)[:, None]
    g = grad(f, p); n = g / np.maximum(norm(g), 1e-5)[:, None]
    face_n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    if (face_n * n[t[:, 0]]).sum() < 0: t = t[:, ::-1]
    if soft is not None: n = soft(p, n)
    ao = occlusion(p, n); shine = tip(p) if tip else np.zeros(len(p), F)
    jobs = [('', 1)] if not sides else [('L', 1), ('R', -1)]
    for tag, sg in jobs:
        P, N, T = (p, n, t) if sg == 1 else (flip(p), flip(n), t[:, ::-1])
        full = name + tag
        me = bpy.data.meshes.new(full); me.from_pydata(to_blender(P).tolist(), [], T.tolist())
        if uv:
            C = P[T].mean(1, keepdims=True).repeat(3, 1); U, Vv, wrap = uv(P[T], C)
            for k in (1, 2): U[:, k] -= np.round((U[:, k] - U[:, 0]) / np.maximum(wrap[:, k], 1e-6)) * wrap[:, k] * (wrap[:, k] > 0)
            layer = me.uv_layers.new(name='UVMap'); layer.data.foreach_set('uv', np.stack([U, Vv], -1).astype(F).ravel())
        me.polygons.foreach_set('use_smooth', [True] * len(T)); me.normals_split_custom_set_from_vertices(to_blender(N).tolist())
        col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); col.data.foreach_set('color', np.stack([ao, shine, np.full(len(P), line, F), np.ones(len(P), F)], 1).astype(F).ravel())
        me.materials.append(material(mat)); ob = bpy.data.objects.new(full, me); bpy.context.collection.objects.link(ob)
        W = np.zeros((len(P), len(NAMES)), F); weigh(P, W); W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
        for j, bone in enumerate(NAMES):
            used = np.nonzero(W[:, j] > .004)[0]
            if len(used):
                vg = ob.vertex_groups.new(name=bone)
                for i in used: vg.add([int(i)], float(W[i, j]), 'REPLACE')
        ob.parent = RIG; ob.modifiers.new('rig', 'ARMATURE').object = RIG
    REPORT.append((name, len(p) * len(jobs), len(t) * len(jobs), round(time.time() - t0, 1)))

# ---------------------------------------------------------------- build
START = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
arm_data = bpy.data.armatures.new('esqueleto'); RIG = bpy.data.objects.new('atleta', arm_data); bpy.context.collection.objects.link(RIG)
bpy.context.view_layer.objects.active = RIG; bpy.ops.object.mode_set(mode='EDIT')
for name, (a, b, parent) in BONES.items():
    e = arm_data.edit_bones.new(name); e.head, e.tail = to_blender(a[None])[0].tolist(), to_blender(b[None])[0].tolist(); e.roll = 0
    if parent: e.parent = arm_data.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')

def soft_face(p, n):
    # Toon bands need calm normals on a face: lean on a plain egg, keep the ears, nose and neck.
    egg = grad(lambda P: blob(P, (0, .884, -.004), (.076, .100, .092)), p); egg /= np.maximum(norm(egg), 1e-5)[:, None]
    k = (.72 * step(.018, .045, p[:, 2]) * step(.800, .822, p[:, 1]))[:, None]
    m = n * (1 - k) + egg * k; return m / norm(m)[:, None]
def tips(name):
    L = HAIR[name][4]
    def f(p):
        # 0 at the scalp, 1 at the end of a lock.
        d = skull(p); far = max(s for *_, s, r in L)
        return np.clip((d - .012) / (far * .72), 0, 1).astype(F)
    return f

SET = opt('--set') or 'atleta'
exec(compile(open(os.path.join(HERE, 'pecas.py'), encoding='utf8').read(), 'pecas.py', 'exec'))
OUT = os.path.join(HERE, '..', 'finta', 'public', 'assets', SET + '.glb')
def uv_arm(P, C):
    s = (P - SHOULDER) @ D45; o = P - SHOULDER - s[..., None] * D45; return (np.arctan2(o[..., 2], o @ -PALM) / TAU + 1) % 1, (s - .06) / .34, np.ones(P.shape[:-1])
if SET != 'atleta': build_set(SET)
else:
    piece('rosto', 'pele', lambda P: np.maximum(head(P), .738 - P[..., 1]), (-.10, .725, -.115), (.10, 1.012, .122), .0032, 3300, W_head, uv_face, soft=soft_face)
    piece('braco', 'pele', lambda P: smax(smin(arm(P), hand(P), .010), .072 - (P - SHOULDER) @ D45, .003), (.10, .40, -.065), (.41, .735, .065), .0033, 1700, lambda P, W: w_arm(P, W, 1.0), uv_arm, sides=True)
    piece('coxa', 'pele', lambda P: smax(smax(leg(P), P[..., 1] - .347, .003), .196 - P[..., 1], .003), (-.02, .185, -.085), (.13, .385, .085), .0042, 900, lambda P, W: w_leg(P, W, 1.0), sides=True)
    piece('camisa', 'camisa', shirt, (-.245, .41, -.115), (.245, .815, .125), .0044, 3100, W_shirt, uv_shirt, tip=lambda p: np.maximum(step(.56, .43, p[:, 1]), .7 * step(.05, SLEEVE, (mirror(p) - SHOULDER) @ D45) * (trunk(p) > .012)).astype(F))
    piece('gola', 'gola', collar, (-.085, .69, -.09), (.085, .815, .09), .0028, 900, lambda P, W: w_torso(P, W, 1.0))
    piece('short', 'short', shorts, (-.165, .305, -.10), (.165, .560, .10), .0044, 1900, W_shorts, uv_round(0, .31, .56), tip=lambda p: .8 * step(.44, .33, p[:, 1]).astype(F))
    piece('meia', 'meia', sock, (.0, .042, -.085), (.12, .226, .065), .0038, 700, lambda P, W: w_leg(P, W, 1.0), uv_round(ANKLE[0], .05, .22, True), sides=True)
    for nm, mat, f, h, n, uv in (('chuteira', 'chuteira', boot, .0033, 860, uv_boot), ('sola', 'sola', sole, .0027, 460, None), ('cadarco', 'cadarco', lace, .0021, 300, None)):
        def w_foot(P, W):
            put(W, 'footL', (P[:, 0] > 0) * 1.0); put(W, 'footR', (P[:, 0] <= 0) * 1.0)
        piece(nm, mat, f, (.008, -.004, -.075), (.108, .092, .130), h, n, w_foot, uv, sides=True)
    for nm in ('raio', 'plasma'): piece('cabelo_' + nm, 'cabelo', hair(nm), (-.16, .83, -.20), (.18, 1.16, .16), .0042, 2300, one('head'), tip=tips(nm))
    piece('faixa', 'faixa', band, (-.10, .86, -.13), (.10, .98, .12), .0030, 1100, one('head'))
    piece('coroa', 'ouro', crown, (-.15, 1.09, -.16), (.15, 1.23, .16), .0026, 1200, one('head'))

for r in REPORT: print('PIECE %-18s verts %6d tris %6d %5.1fs' % r)
total = sum(r[2] for r in REPORT); print('TOTAL tris', total, 'dressed ~', total - sum(r[2] for r in REPORT if r[0] in ('cabelo_raio', 'cabelo_classico', 'faixa')))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_skins=True, export_animations=False, export_apply=False, export_influence_nb=4)
print('GLB', round(os.path.getsize(OUT) / 1024), 'KB', 'in', round(time.time() - START, 1), 's')
if opt('--blend'): bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opt('--blend')))

if opt('--sheet'):
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading
    sh.light, sh.color_type, sh.show_cavity, sh.show_object_outline = 'STUDIO', 'MATERIAL', True, True
    show = opt('--hair') or 'raio'
    for o in bpy.data.objects:
        if o.name.startswith('cabelo_'): o.hide_render = o.name != 'cabelo_' + show
        if o.name == 'faixa' or (o.name == 'coroa' and show != 'plasma'): o.hide_render = True
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); cam.data.type = 'ORTHO'; sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = 620, 900; sc.view_settings.view_transform = 'Standard'; sc.world = bpy.data.worlds.new('w'); sh.background_type = 'VIEWPORT'; sh.background_color = (.30, .33, .40)
    shots = []
    for tag, yaw, target, scale in (('a', 0, .56, 1.24), ('b', 38, .56, 1.24), ('c', 90, .56, 1.24), ('d', 180, .56, 1.24), ('e', 0, .90, .30), ('f', 40, .90, .30), ('g', 90, .90, .30), ('h', 30, .10, .30)):
        a = math.radians(yaw); cam.location = (math.sin(a) * 4, -math.cos(a) * 4, target); cam.rotation_euler = (math.pi / 2, 0, a); cam.data.ortho_scale = scale
        path = opt('--sheet').replace('.png', '_' + tag + '.png'); sc.render.filepath = path; bpy.ops.render.render(write_still=True); shots.append(path)
    W, H = 620, 900; sheet = np.zeros((H * 2, W * 4, 4), F)
    for i, path in enumerate(shots):
        im = bpy.data.images.load(path); px = np.empty(W * H * 4, F); im.pixels.foreach_get(px); r, c = divmod(i, 4); sheet[(1 - r) * H:(2 - r) * H, c * W:(c + 1) * W] = px.reshape(H, W, 4); os.remove(path)
    im = bpy.data.images.new('sheet', W * 4, H * 2); im.pixels.foreach_set(sheet.ravel()); im.filepath_raw = opt('--sheet'); im.file_format = 'PNG'; im.save()
