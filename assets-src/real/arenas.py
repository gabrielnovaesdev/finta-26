# The places of the match, each one a set: arenas.py -- <out> <place> [width] [samples] [layers]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
A = sys.argv[sys.argv.index('--') + 1:]; OUT_, PLACE = A[:2]; WIDTH = int(A[2]) if len(A) > 2 else 700; SAMPLES = int(A[3]) if len(A) > 3 else 24; LAYERS = tuple(int(c) for c in A[4]) if len(A) > 4 else (0, 1, 2); S = {}
def place(f): S[f.__name__] = f; return f
def ground(tex, scale, z0=-6.4, z1=-60, col='#ffffff', wide=70, **k): m = surf(tex, scale, **k); quad(m, [(-wide, 0, z0), (wide, 0, z0), (wide, 0, z1), (-wide, 0, z1)], col)

@place
def terrao():
    sky([(.0, '#ffa060'), (.05, '#e0684a'), (.16, '#7a3f62'), (.34, '#2c2a56'), (.7, '#0c1130')], .55, '#ffb48a', .5, .55, 2.0, .48); sun('#ff9a58', 1.1, (-.75, .22, -.5), 6)
    far(); hill = lambda x, z: 1.2 + max(0, (-z - 22)) * .15 + 1.6 * math.sin(x * .11 + 1) + 1.4 * math.sin(x * .27)
    X, Z = np.meshgrid(np.linspace(-75, 75, 90), np.linspace(-20, -95, 50)); grid(surf('brown_mud_dry', 9, dirt=.4), X, np.vectorize(hill)(X, Z) - .4, Z, None)
    for row in range(13):
        z = -23 - row * 4.6; x = -44 - row * 2.2
        while x < 44 + row * 2.2: w = rnd(2.6, 4.8); fl = pick([1, 1, 2, 2, 3]); house(x + w / 2, hill(x, z) - .6, z + rnd(-1, 1), w, 2.5 * fl, 3.2, .62, fl); x += w + rnd(-.1, .7)
    for _ in range(26): x, z = rnd(-40, 40), rnd(-24, -75); y = hill(x, z) + 4.5; ball(lamp(30, 'rua'), x, y, z + 2, .13, '#ffb060', 8); halo(x, y, z + 2.2, 1.6, '#ff9a4a', .5); bulb((x, y, z + 2.6), '#ffa050', 420, .3)
    for _ in range(9): x, z = rnd(-40, 40), rnd(-30, -70); tree(x, z, rnd(4, 6), y=hill(x, z) - .5, n=700)
    fog(-30, -1, 13, '#c8724e', .20); fog(-62, 2, 30, '#a05a5c', .34)
    near(); BALCONY.clear(); ground('brown_mud_dry', 4, -6.4, -21, dirt=.5)
    for x, w, fl in ((-17.5, 4.6, 2), (-12.2, 4.2, 1), (-7.6, 3.6, 2), (-3.4, 3.4, 1), (.6, 3.4, 1), (4.9, 4.0, 2), (9.4, 3.8, 1), (13.6, 4.2, 2), (18.4, 4.6, 1)): house(x, 0, -15 + rnd(-.8, .8), w, 2.6 * fl, 3.4, .7, fl)
    b = surf('broken_brick_wall', 2.2, dirt=.4); box(b, 0, 0, -10.2, 46, 1.25, .2); box(surf('concrete_wall_008', 2), 0, 1.25, -10.2, 46, .09, .28, '#a09488')
    tree(-9.6, -11.5, 6.6, n=5200); tree(10.4, -11.8, 7.2, n=5200); tree(16.5, -12.6, 6, n=2600); tree(-16.2, -12.4, 6.2, n=2600)
    m = surf(None, rough=.8, name='fio'); [pole(x, -9.3, 6.9, watts=900) for x in (-6.2, 6.6)]
    for s in (-.7, -.25, .25, .7): wire(m, (-6.2 + s, 6.4, -9.3), (6.6 + s, 6.4, -9.3), .55); wire(m, (-22, 7.2, -9.8), (-6.2 + s, 6.4, -9.3), .5); wire(m, (6.6 + s, 6.4, -9.3), (22, 7.0, -9.8), .5)
    for x0, x1, y in ((-3.6, 1.6, 3.1), (1.8, 6.0, 2.9), (-11.4, -7.4, 3.5)):
        p = wire(m, (x0, y, -12.6), (x1, y, -12.6), .16, .01, n=11); [garment(q, rnd(.42, .55), rnd(.46, .60), pick(['#d8d0c0', '#b8402c', '#3a6a9a', '#d8a83a', '#4a8a5a', '#e8e0d8', '#7a4a8a'])) for q in p[1:-1]]
    for x, y, z, w in BALCONY:
        for _ in range(R.randrange(1, 3)): person(x + rnd(-.4, .4) * w, y, z, 0)
    line(-19, 19, 0, -7.7, .74, .16, .12); line(-19, 19, 0, -8.7, .66, .12, .15); [person(x, 1.34, -10.1, 0, 1, None) for x in (-5.2, -4.4, .4, 7.4, 8.3, 11.6)]
    for x, c in ((2.55, '#e8482a'),): box(surf(None, rough=.5, name='placa'), x, 2.02, -13.0, 1.9, .42, .08, '#1a1412'); box(lamp(3.2, 'letreiro'), x, 2.08, -12.94, 1.7, .30, .03, c)
    wash = '#8fa8e8'; area((-14, 9, -6), (-4, 2, -14), wash, 620, 6, 3); area((14, 9, -6), (4, 2, -14), wash, 560, 6, 3)
    [thing('old_tyre', x, 0, -9.4, .62, rnd(0, 180)) for x in (-2.6, -2.0, 8.6)]; thing('plastic_monobloc_chair_01', 3.0, 0, -9.3, .95, 20); thing('plastic_monobloc_chair_01', 4.1, 0, -9.4, .95, -30)
    area((-8, 7, 4), (0, 1, -14), '#ffeedd', 460, 5); area((9, 6, 2), (3, 2, -14), '#ffb080', 120, 4)

@place
def luzes():
    sky([(.0, '#3a4470'), (.08, '#232c56'), (.3, '#0e1534'), (.7, '#050918')], .6, '#5a628c', .7, .35, 2.4, .5)
    far(); ground('asphalt_02', 9, -24, -260, wide=200)
    for z, n, lo, hi, lit in ((-150, 30, 22, 46, .30), (-118, 26, 16, 40, .36), (-88, 24, 11, 26, .42)):
        span = 150 + (-z - 88) * 1.1
        for i in range(n): w = span / n; tower(-span / 2 + (i + .5) * w + rnd(-1, 1), z + rnd(-4, 4), w * rnd(.55, .95), rnd(lo, hi) * (.72 + .42 * math.sin(i * .7 + z)), 6, pick(['#59607c', '#48506c', '#6a6880', '#3c4664']), lit, (.85, .9), glow=2.6, crown=pick([None, None, None, '#4fd0c0', '#ff9a4a', '#6a9aff']))
    fog(-84, -4, 34, '#4a5a94', .34, 110); fog(-116, -4, 44, '#5a5a90', .30, 150)
    near(); steel, dark = surf('metal_plate', 2, rough=.45, tint='#aab4c8'), surf(None, rough=.6, metal=.4, name='treliça')
    # The roof of the stand: a curved beam with trusses, and four banks of lamps that burn the haze.
    arc = lambda a, r: (math.sin(a) * r * 1.12, -math.cos(a) * r + 7.5); A_ = np.linspace(-1.05, 1.05, 27)
    for a, b in zip(A_, A_[1:]):
        (x0, z0), (x1, z1) = arc(a, 27), arc(b, 27); (u0, v0), (u1, v1) = arc(a, 19.4), arc(b, 19.4); Y0, Y1 = 9.4, 7.7
        quad(steel, [(x0, Y0, z0), (x1, Y0, z1), (u1, Y1, v1), (u0, Y1, v0)], '#39435e'); quad(steel, [(u0, Y1, v0), (u1, Y1, v1), (u1, Y1 + .42, v1), (u0, Y1 + .42, v0)], '#8c98b8'); tube(dark, (x0, Y0 - .1, z0), (u0, Y1 - .2, v0), .07, n=6, col='#59637e'); tube(dark, (x0, 5.6, z0 + .4), (x0, Y0, z0), .13, n=8, col='#4c5670'); tube(dark, (u0, Y1 - .2, v0), (u1, Y1 - .2, v1), .06, n=6, col='#59637e'); quad(lamp(3.2, 'fita'), [(u0, Y1 + .02, v0 + .03), (u1, Y1 + .02, v1 + .03), (u1, Y1 + .08, v1 + .03), (u0, Y1 + .08, v0 + .03)], '#9fc8ff')
    conc = surf('concrete_wall_008', 3, dirt=.3); gate = lambda a: abs(abs(a) - .24) < .035
    stand(arc, 17.4, .55, 8, -1.02, 1.02, .33, .62, .95, '#1a2c54'); stand(arc, 23.0, 4.35, 5, -1.02, 1.02, .42, .66, .90, '#1a2c54')
    # Between the two tiers: glass boxes, the ribbon of light and banners over the rail.
    for a, b in zip(np.linspace(-1.02, 1.02, 47), np.linspace(-1.02, 1.02, 47)[1:]):
        c = (a + b) / 2; x, z = arc(c, 22.2); yaw = -math.degrees(c); wd = 22.2 * (b - a) * 1.08; box(conc, x, 3.0, z - .2, wd, .32, .5, '#4a5268', yaw); box(conc, x, 3.95, z - .1, wd, .30, .6, '#4a5268', yaw); lit = rnd() < .8; X, Z = arc(c, 22.5); box(lamp(.42, 'camarote') if lit else surf(None, rough=.06, name='vidro'), X, 3.32, Z, wd * .94, .62, .05, (lambda k, w: tuple(v * k for v in lin(w)))(rnd(.35, 1), pick(['#ffd49a', '#ffe0b4', '#ffc684'])) if lit else '#0c121c', yaw); [box(dark, X + (j - 1) * wd * .31 * math.cos(c), 3.32, Z + .04 + (j - 1) * wd * .31 * math.sin(c), .06, .62, .06, '#1c2232', yaw) for j in range(3)]; lit and box(lamp(3, 'forro'), X, 3.87, Z + .06, wd * .8, .035, .05, '#ffe2b8', yaw); lit and rnd() < .7 and person(*(lambda q: (q[0], 2.95, q[1]))(arc(c, 22.0)), yaw, .82); X, Z = arc(c, 21.86); box(lamp(5, 'faixa led'), X, 4.02, Z, wd, .14, .05, '#3ad0e0', yaw)
    for a, c, w in ((-.62, '#c8202c', 2.6), (-.38, '#e8e4d8', 1.8), (-.10, '#c8202c', 3.2), (.17, '#f0b030', 2.0), (.44, '#c8202c', 2.4), (.70, '#e8e4d8', 2.2)): [box(surf('cotton_jersey', .8, name=None), *(lambda q: (q[0], .46 - .05 * math.sin((j + .5) / 8 * math.pi), q[1]))(arc(a + (j - 3.5) * w / 8 / 16.86, 16.86 - .02 * (j % 2))), w / 8 * 1.03, .56, .03, c if j % 2 else '#1b2a52', -math.degrees(a)) for j in range(8)]
    for a in (-.80, -.32, .32, .80):
        x, z = arc(a, 19.0); y = 7.15
        for i in range(8):
            for k in range(3): X, Y = x + (i - 3.5) * .36, y + k * .34; ball(lamp(60, 'refletor'), X, Y, z + .1, .13, '#f0f6ff', 10); tube(dark, (X, Y, z - .2), (X, Y, z + .08), .17, n=10, col='#20242e')
        halo(x, y + .3, z + .6, 4.6, '#a8c4ff', 1.1); halo(x, y + .3, z + .7, 1.9, '#f0f6ff', 1.6); beam(x, y, z + .8, x * .55, 1.0, .9, 3.6, '#a8c4ff', .16); spot((x, y, z + 1), (x * .6, 0, -4), '#dfeaff', 5200, .8, 110); spot((x * .7, 9, -2), (x * .9, 2, -14), '#dfe8ff', 2600, .8, 90)
    fog(-16.2, 0, 7, '#6a86d0', .16, 30); fog(-21, 2, 9, '#7a94d8', .22, 40)
    area((0, 9, 6), (0, 1, -12), '#c8d8ff', 520, 14, 4)

@place
def porto():
    sky([(.0, '#ff7a4a'), (.05, '#c84a3c'), (.15, '#6a2c48'), (.34, '#2a1a3c'), (.7, '#0a0a1c')], .5, '#e07a58', .4, .5, 2.2, .5); sun('#ff7a48', .8, (.6, .16, -.8), 5)
    far(); quad(surf(None, rough=.10, name='mar'), [(-260, -.6, -24), (260, -.6, -24), (260, -.6, -420), (-260, -.6, -420)], '#0c1420')
    steel = surf(None, rough=.5, metal=.2, name='guindaste')
    for x, z, c in ((-46, -92, '#8a2f24'), (-16, -104, '#9a3a24'), (18, -96, '#7a2a28'), (50, -88, '#8a3424')):
        for s in (-1, 1):
            for d in (0, 9): tube(steel, (x + s * 5, -1, z - d), (x + s * 4, 26, z - d), .55, .45, 6, c)
            tube(steel, (x + s * 5, 12, z), (x + s * 5, 12, z - 9), .4, n=6, col=c)
        box(steel, x, 25, z - 4, 10, 1.4, 11, c); [tube(steel, (x + s, 27, z + 2), (x + s, 28.5 + 3, z + 34), .32, n=6, col=c) for s in (-2, 2)]; [tube(steel, (x - 2 + (i % 2) * 4, 27 + i * .45, z + 2 + i * 3.2), (x + 2 - (i % 2) * 4, 27.45 + i * .45, z + 5.2 + i * 3.2), .16, n=5, col=c) for i in range(10)]; tube(steel, (x, 26, z - 4), (x, 41, z - 4), .5, .3, 6, c); wire(steel, (x, 41, z - 4), (x, 31, z + 33), 0, .1, c); box(surf(None, rough=.4, name='porta'), x, 22.5, z + 6, 3, 2.5, 3, '#d8c8b0'); box(lamp(9, 'cabine'), x, 23, z + 7.6, 2.4, 1, .1, '#ffd9a0')
        for y in (41.4, 31.8): ball(lamp(40, 'aviso2'), x, y, z + (34 if y < 40 else -4), .42, '#ff2a1a', 8); halo(x, y, z + (35 if y < 40 else -3), 3, '#ff3a20', .7)
        [halo(x + s * 4, 24, z + 1, 3.4, '#ffc080', .8) for s in (-1, 1)]; spot((x, 24, z + 2), (x, 0, z + 6), '#ffc080', 30000, 1, 120)
    hull = surf('rusty_metal_02', 8, tint='#b8685a'); pile(hull).add([(-34, -1, -70), (22, -1, -70), (30, 6.5, -70), (-36, 6.5, -70), (-34, -1, -80), (22, -1, -80), (30, 6.5, -80), (-36, 6.5, -80)], [[0, 1, 2, 3], [1, 5, 6, 2], [4, 0, 3, 7], [3, 2, 6, 7]], '#6a2a28'); box(surf(None, rough=.5, name='casario'), -27, 6.5, -75, 9, 9, 8, '#c8bcae'); [box(lamp(5, 'cabine'), -30.6 + i * 1.1, 8 + k * 2.6, -70.9, .7, .8, .1, pick(WARM)) for i in range(8) for k in range(3) if rnd() < .8]
    cont = surf(None, rough=.55, dirt=.45, name='lata longe'); cols = ['#c84a34', '#3a6a94', '#d89a3a', '#5a7a5a', '#a83a34', '#7a7a80', '#c86a34']
    for i in range(9):
        for k in range(R.randrange(1, 4)): box(cont, -18 + i * 5.2, 6.5 + k * 2.2, -74, 5, 2.1, 4, pick(cols))
    for _ in range(40): x, z = rnd(-120, 120), rnd(-150, -190); ball(lamp(24, 'cidade'), x, rnd(.5, 5), z, .4, pick(WARM), 6)
    fog(-60, -3, 26, '#a84a40', .26, 120); fog(-130, -3, 40, '#c8583c', .42, 220)
    near(); ground('damaged_concrete_floor', 5, -6.4, -23.4, wet=1)
    rib = surf('container_side', 2.6, rough=.5, metal=0, bump=.5, grey=4.6); edge = surf(None, rough=.55, metal=.2, name='quina')
    def container(x, y, z, c, w=5.4, h=2.35, d=2.3, yaw=0):
        box(rib, x, y, z, w, h, d, c, yaw)
        for s in (-1, 1): box(edge, x + s * (w / 2 - .05), y, z + d / 2, .14, h, .10, c, yaw, (x, 0, z)); 
        for q in (0, h - .13): box(edge, x, y + q, z + d / 2, w, .13, .10, c, yaw, (x, 0, z))
        n = int(w / .27)
        for i in range(n): box(rib, x - w / 2 + (i + .5) * w / n, y + .13, z + d / 2, w / n * .46, h - .26, .09, c, yaw, (x, 0, z))
    for x, z, k in ((-17.5, -13, 4), (-11.8, -13.4, 3), (-6.1, -14, 2), (6.4, -14, 2), (12.1, -13.4, 4), (17.8, -13, 3)):
        for i in range(k): container(x + rnd(-.12, .12), i * 2.37, z, pick(cols))
    container(0, 0, -16.5, '#a83a34'); container(-.4, 2.37, -16.5, '#3a6a94')
    [thing('Barrel_01', x, 0, z, .92, rnd(0, 180)) for x, z in ((-3.4, -11), (-2.7, -11.3), (3.3, -11.1), (8.6, -10.8))]; thing('plastic_crate_02', 2.4, 0, -10.9, .4, 12)
    for x in (-9.0, 9.2): pole(x, -10.4, 7.6, light='#ffa040', watts=2600, wires=False)
    line(-18, 18, 0, -7.7, .8, .24, .12); line(-18, 18, 0, -8.8, .72, .2, .16); [person(x, 4.76, -13.4, 0) for x in (-6.8, -5.9, 5.8, 6.7)]; [person(x, 0 + y, -15.4, 0) for x, y in ((-.9, 4.74), (.1, 4.74))]
    for x, y, w, c in ((-6.1, 1.5, 1.6, '#e8e4dc'), (6.6, 3.8, 1.8, '#e8e4dc')): [box(surf(None, rough=.6, name='pintura'), x - w / 2 + k * w / 7, y, -12.76, w / 7 * .56, .30, .02, c) for k in range(7)]
    area((-10, 9, -4), (0, 2, -14), '#7a90e0', 260, 6, 3); area((0, 8, 2), (0, 1, -14), '#ffd0a8', 260, 9, 3); area((-12, 5, -3), (-12, 2, -14), '#ff8a50', 120, 3)

@place
def costa():
    sky([(.0, '#ffb878'), (.05, '#f07a5c'), (.14, '#a04a6c'), (.32, '#38386c'), (.7, '#0c1636')], .62, '#ffb090', .45, .6, 1.9, .47); sun('#ff9a6a', .9, (-.35, .10, -.95), 4)
    far(); quad(surf(None, rough=.14, name='mar'), [(-400, -.2, -20), (400, -.2, -20), (400, -.2, -900), (-400, -.2, -900)], '#123246'); w = surf(None, rough=.6, name='espuma')
    for i in range(7): z = -24 - i * 5.5 - i * i * .8; x = -70; 
    for i in range(6):
        z = -21.5 - i * i * 1.6; X = np.linspace(-60, 60, 160); quadz = z + np.sin(X * .35 + i) * .5 + np.sin(X * 1.1 + i * 2) * .2
        for a in range(159):
            if rnd() < .80: t = .16 + .05 * i; quad(w, [(X[a], -.17, quadz[a]), (X[a + 1], -.17, quadz[a + 1]), (X[a + 1], -.17, quadz[a + 1] - t), (X[a], -.17, quadz[a] - t)], '#d8d8dc')
    bump = lambda c, r, h: (lambda u: h * np.clip(1 - ((u - c) / r) ** 2, 0, 1) ** .62); f = [bump(.66, .045, 1), bump(.725, .03, .52), bump(.25, .16, .55), bump(.09, .12, .78), bump(.44, .10, .34), bump(.90, .15, .72)]
    ridge(-230, -190, 190, -3, 46, 46, '#4a4a4c', 4, None, surf('aerial_grass_rock', 40, rough=.9, tint='#c0b0b0'), lambda u: sum(g(u) for g in f) + .03)
    for _ in range(330): x = rnd(-150, 60) if rnd() < .7 else rnd(-150, 150); y = abs(R.gauss(0, 2.2)); ball(lamp(30, 'cidade'), x, y, -188 + rnd(-4, 4), rnd(.18, .42), pick(WARM), 5)
    for i in range(34): tower(-140 + i * 5.2 + rnd(-1, 1), -196, 3.6, rnd(5, 13), 3, '#5a5060', .5, (.9, 1), glow=4)
    fog(-180, -4, 26, '#e07a60', .42, 260); fog(-120, -3, 9, '#ff9a78', .22, 220)
    near(); ground('coast_sand_01', 3.4, -6.4, -20.5)
    wood, thatch = surf('brown_leather', 1.6, rough=.8, tint='#c8a078'), surf('dry_mud_field_001', 1.1, rough=.95, tint='#c8a468')
    for x, c in ((-11.4, '#2f7a88'), (11.8, '#c85a4a')):
        z = -12; box(wood, x, 0, z, 4.2, 1.05, 1.9, c); box(surf('concrete_wall_008', 2), x, 1.05, z + .1, 4.5, .08, 2.3, '#d8d0c4'); [tube(wood, (x + a * 2, 0, z + b), (x + a * 2, 2.75, z + b), .07, n=8) for a in (-1, 1) for b in (-.9, .9)]; pile(thatch).add([(x - 2.9, 2.6, z + 1.8), (x + 2.9, 2.6, z + 1.8), (x + 1.2, 3.9, z), (x - 1.2, 3.9, z), (x - 2.9, 2.6, z - 1.8), (x + 2.9, 2.6, z - 1.8)], [[0, 1, 2, 3], [5, 4, 3, 2], [1, 5, 2], [4, 0, 3]], '#d8b478'); box(surf(None, rough=.6, name='fundo'), x, 1.1, z - .9, 4, 1.5, .1, '#3a2a24'); [tube(surf(None, rough=.15, name='garrafa'), (x - 1.6 + i * .3, 1.75, z - .75), (x - 1.6 + i * .3, 2.1, z - .75), .05, .03, 8, pick(['#3a8a5a', '#c87a2a', '#d8d8d0', '#8a2a2a'])) for i in range(11)]; box(wood, x, 1.7, z - .76, 3.8, .05, .3)
        bulb((x, 2.4, z + .2), '#ffc070', 240, .2); [(ball(lamp(22, 'lampadinha'), x - 2.6 + i * .58, 2.52 - .1 * (i % 2), z + 1.85, .055, '#ffd08a', 8)) for i in range(10)]; halo(x, 2.1, z + 2, 3.2, '#ffb060', .4)
    for x, z, h, l in ((-8.3, -11, 6.8, -.9), (-15.8, -12, 7.6, .8), (8.0, -11.4, 7.4, .9), (15.6, -11.6, 6.6, -.7), (-4.8, -15.5, 6.2, .5), (4.6, -16, 6.4, -.6)): palm(x, z, h, l)
    for x, c in ((-2.6, '#e8d8c0'), (1.6, '#d8604a')): tube(wood, (x, 0, -13), (x + .1, 2.4, -13), .035, n=6); n = 10; pile(surf('cotton_jersey', 1, name=None)).add([(x + .1, 2.7, -13)] + [(x + .1 + 1.45 * math.cos(i / n * TAU), 2.1, -13 + 1.45 * math.sin(i / n * TAU)) for i in range(n)], [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)], c); thing('plastic_monobloc_chair_01', x - .8, 0, -12.4, .9, 160); thing('plastic_monobloc_chair_01', x + .9, 0, -12.6, .9, 200)
    line(-7.6, 7.8, -.02, -7.8, .8, .22, .14); line(-19, 19, -.02, -8.8, .78, .2, .18); [person(x, 0, z, 0) for x, z in ((-10.2, -10.5), (-12.0, -10.6), (10.6, -10.5), (12.6, -10.6), (-1.6, -11.8), (2.6, -11.9))]
    area((-10, 8, -4), (0, 1, -13), '#8a94e8', 200, 6, 3); area((-6, 6, 3), (0, 1, -13), '#ffd4b4', 300, 6, 3); area((8, 5, 0), (6, 2, -13), '#ff9a80', 240, 4)

@place
def laje():
    sky([(.0, '#5a4a7a'), (.07, '#34346a'), (.25, '#141a40'), (.7, '#060a1c')], .6, '#7a6a94', .6, .45, 2.4, .5)
    far(); hill = lambda x, z: -11 + max(0, (-z - 50)) * .20 + 2 * math.sin(x * .07); ground('asphalt_02', 9, -20, -300, wide=240)
    for i in range(34): tower(-120 + i * 7.2 + rnd(-2, 2), -165 + rnd(-12, 12), rnd(3.6, 6), rnd(12, 34) * (1.2 - abs(i - 17) / 26), 5, pick(['#4a5070', '#5a5470', '#3c4464']), .38, (1.1, 1.2), y=-6, glow=3, crown=pick([None, None, None, '#ff5a7a', '#4fd0ff']))
    for row in range(9):
        z = -26 - row * 7.5; x = -52 - row * 4
        while x < 52 + row * 4: w = rnd(3.2, 6); fl = pick([1, 2, 2, 3]); house(x + w / 2, hill(x, z) + 3.6 - 2.6 * fl + row * .5, z, w, 2.6 * fl, 4, .6, fl); x += w + rnd(0, 1.2)
    for _ in range(26): x, z = rnd(-46, 46), rnd(-28, -84); y = hill(x, z) + 9; ball(lamp(30, 'rua'), x, y, z + 2.6, .15, '#ffb060', 8); halo(x, y, z + 2.8, 2, '#ff9a4a', .5); bulb((x, y - .4, z + 3), '#ffa050', 520, .3)
    fog(-60, -10, 13, '#6a5a94', .28, 120); fog(-140, -6, 30, '#7a5a90', .40, 220)
    near(); conc = surf('damaged_concrete_floor', 4, dirt=.4); ground('damaged_concrete_floor', 4.5, -6.4, -15, wet=.8); wall = surf('damaged_plaster', 3, dirt=.5); brick = surf('broken_brick_wall', 2.4, dirt=.4)
    box(brick, 0, 0, -14.8, 44, 1.0, .22); box(conc, 0, 1.0, -14.8, 44, .09, .3)
    box(wall, -13.2, 0, -12.6, 6, 3.0, 3.6, '#b8a894'); box(conc, -13.2, 3.0, -12.6, 6.4, .16, 4, '#8a847c'); box(surf(None, rough=.5, name='porta'), -11.8, 0, -10.75, .9, 2.0, .08, '#3a5a72'); window(-14.0, 1.1, -10.76, 1.0, .95, True); bulb((-11.8, 2.5, -10.4), '#ffc070', 90); ball(lamp(40, 'lampadinha'), -11.8, 2.4, -10.65, .07, '#ffd08a', 8)
    tank = surf(None, rough=.42, name='caixa')
    def water(x, z, r=.95, y=0): [box(conc, x + a * r * .7, y, z + b * r * .7, .22, 1.2, .22) for a in (-1, 1) for b in (-1, 1)]; box(conc, x, y + 1.2, z, r * 2.3, .14, r * 2.3); tube(tank, (x, y + 1.34, z), (x, y + 1.34 + r * 1.35, z), r * .88, r, 26, '#2868a4'); tube(tank, (x, y + 1.34 + r * 1.35, z), (x, y + 1.34 + r * 1.62, z), r * 1.06, r * .35, 26, '#2868a4')
    water(8.8, -12.4); water(11.2, -12.8, 1.05); water(-14.4, -12.8, .8, 3.1)
    metal = surf(None, rough=.35, metal=.8, name='ferro2')
    for x, y, z, r in ((13.6, 0, -11.6, .8), (-11.6, 3.16, -11.6, .6)): tube(metal, (x, y, z), (x, y + 1.0, z), .04, n=8, col='#8a8c94'); a = np.linspace(0, TAU, 22, endpoint=False); pile(metal).add([(x, y + 1.05, z)] + [(x + r * math.cos(t), y + 1.25 + r * .8 * math.sin(t) + .15, z + .32 + r * .5 * math.sin(t)) for t in a], [[0, 1 + i, 1 + (i + 1) % 22] for i in range(22)], '#c8ccd4')
    for x in (-3, 3.4): tube(metal, (x, 0, -13.9), (x, 3.0, -13.9), .04, n=8, col='#7a7c84')
    thing('plastic_monobloc_chair_01', -5.4, 0, -12, .95, 30); thing('plastic_monobloc_chair_01', 5.4, 0, -12.3, .95, -20); thing('plastic_crate_02', -4.6, 0, -12.4, .36, 0); thing('trashbag', 6.6, 0, -13, .7, 0); thing('caged_hanging_light', -10.4, 2.0, -10.4, .5, 0)
    for z, c, y in ((-14.6, '#ff4a7a', 2.0),): [box(lamp(9, 'neon'), x, y, z, .06, .9, .05, c) for x in ()]
    line(-18, 18, 0, -7.8, .84, .26, .12); line(-18, 18, 0, -8.9, .8, .24, .16); [person(x, 3.16, -11.4, 0) for x in (-14.8, -13.6, -12.6)]
    for x0, x1, y in ((-9.6, -4.2, 3.3), (3.8, 8.0, 3.5)): p = wire(surf(None, rough=.8, name='fio'), (x0, y, -13.6), (x1, y, -13.6), .2, .01, n=11); [garment(q, rnd(.44, .56), rnd(.48, .62), pick(['#d8d0c0', '#b8402c', '#3a6a9a', '#d8a83a', '#4a8a5a', '#e8e0d8'])) for q in p[1:-1]]
    p = wire(surf(None, rough=.8, name='fio'), (-11, 4.6, -11), (11, 4.9, -11), .7, .012, n=27); [(ball(lamp(26, 'lampadinha'), *q, .06, '#ffc878', 8), halo(q[0], q[1], q[2] + .1, .42, '#ffb060', .5)) for q in p[1:-1]]; [bulb((x, 4.0, -10.6), '#ffb868', 120, .2) for x in (-7, -2.4, 2.4, 7)]
    area((-7, 6, 3), (0, 1, -13), '#c8c8ff', 300, 6, 3); area((10, 5, -2), (9, 2, -13), '#ffb070', 220, 3)

@place
def estacao():
    sky([(.0, '#1a3a3c'), (.3, '#0a1a20'), (.7, '#050c10')], .35)
    far(); iron, glass, tile = surf('rusty_metal_02', 3, rough=.6, tint='#5a8078'), lamp(.55, 'vidraca'), surf('damaged_plaster', 4, dirt=.6, tint='#9ab8ac')
    rad, zc = 17, None; a = np.linspace(0, math.pi, 25)
    for i, z in enumerate(range(-18, -76, -8)):
        p = [(math.cos(t) * rad, 3.6 + math.sin(t) * 9.4, z) for t in a]; [tube(iron, u, v, .22, n=6, col='#4a6a64') for u, v in zip(p, p[1:])]; q = [(math.cos(t) * (rad - 1.3), 3.0 + math.sin(t) * 8.6, z) for t in a]; [tube(iron, u, v, .10, n=6, col='#4a6a64') for u, v in zip(q, q[1:])]; [tube(iron, p[k], q[k + (1 if k % 2 else 0)], .06, n=5, col='#4a6a64') for k in range(24)]
        for s in (-1, 1): tube(iron, (s * rad, -1, z), (s * rad, 3.7, z), .3, .24, 10, '#4a6a64'); tube(iron, (s * 10.5, -1, z), (s * 10.5, 9.2, z), .2, .16, 10, '#4a6a64')
    for u, v in zip(a, a[1:]): p = lambda t, z: (math.cos(t) * (rad + .1), 3.7 + math.sin(t) * 9.5, z); quad(glass if .45 < u < 2.6 and rnd() < .85 else tile, [p(u, -18), p(v, -18), p(v, -76), p(u, -76)], tuple(k * rnd(.6, 1) for k in lin('#4a9a98')))
    ground('concrete_floor_worn_001', 5, -17, -80, wide=20, wet=.7); box(tile, 0, -1, -77, 40, 16, .5, '#7a9a90'); ball(lamp(3.2, 'relogio'), 0, 7.4, -76.4, 1.5, '#f0e8c8', 32, 1); tube(iron, (0, 7.4, -76.6), (0, 7.4, -75.2), 1.7, 1.7, 32, '#2a3a38', False); box(iron, 0, 7.4, -74.8, .10, 1.0, .06, '#101614'); box(iron, .35, 7.35, -74.8, .75, .10, .06, '#101614')
    for z in range(-20, -76, -8):
        for x in (-6, 6): tube(iron, (x, 9, z), (x, 7.4, z), .03, n=5); ball(lamp(16, 'globo'), x, 7.2, z, .28, '#ffdca0', 12); halo(x, 7.2, z + .5, 2.6, '#ffc880', .5); bulb((x, 7.0, z), '#ffcf90', 900, .3)
    [beam(x, 13, z, x - 5, 0, 1.0, 3.2, '#7ad8d0', .10) for x, z in ((-4, -40), (3, -50), (9, -34), (-10, -56))]; fog(-34, -1, 7, '#3a7a78', .34, 24); fog(-66, -1, 14, '#5aa8a0', .42, 30)
    near(); box(surf('concrete_wall_008', 3, dirt=.4), 0, 0, -9.6, 46, .55, 3.0, '#a8b0a8'); box(surf(None, rough=.7, name='amarelo'), 0, .55, -8.3, 46, .015, .22, '#c8982a'); ground('dry_mud_field_001', 3, -11.1, -17)
    for x in (-15.6, -9.2, -5.2, 5.2, 9.2, 15.6):
        z = -10.4; tube(iron, (x, .55, z), (x, .95, z), .30, .22, 14, '#46685f'); tube(iron, (x, .95, z), (x, 5.0, z), .15, .13, 14, '#46685f'); tube(iron, (x, 5.0, z), (x, 5.25, z), .16, .34, 14, '#46685f')
        for s in (-1, 1): p = [(x + s * (1.6 * t), 5.0 + .95 * math.sin(t * 1.5), z) for t in np.linspace(0, 1, 9)]; [tube(iron, u, v, .045, n=6, col='#46685f') for u, v in zip(p, p[1:])]
    box(iron, 0, 5.95, -10.4, 46, .34, .22, '#3c5a54'); quad(surf('corrugated_iron_02', 3, tint='#7a9a90'), [(-23, 6.3, -8.4), (23, 6.3, -8.4), (23, 6.9, -13), (-23, 6.9, -13)])
    for x in (-7.2, 0, 7.2): tube(iron, (x, 6.2, -9.6), (x, 4.9, -9.6), .02, n=5); tube(surf(None, rough=.4, name='abajur'), (x, 4.65, -9.6), (x, 4.95, -9.6), .42, .08, 18, '#1f3a36'); ball(lamp(34, 'globo2'), x, 4.62, -9.6, .13, '#ffe0b0', 10); halo(x, 4.6, -9.4, 2.2, '#ffcf90', .6); spot((x, 4.55, -9.6), (x, 0, -9.4), '#ffd8a0', 900, .2, 125)
    for x in (-3.2, 3.2, 12.4, -12.4): thing('painted_wooden_bench', x, .55, -9.9, .82, 0)
    for x, t in ((-12.6, 1), (12.6, 1)): box(surf(None, rough=.5, name='placa'), x, 3.2, -10.1, 2.8, .7, .08, '#0f3a3c'); box(surf(None, rough=.5, name='placa'), x, 3.45, -10.05, 2.3, .16, .04, '#d8e8dc')
    line(-19, 19, .55, -8.9, .8, .2, .12); line(-19, 19, .55, -9.7, .9, .3, .12)
    area((0, 6, 4), (0, 1, -10), '#c0e8e0', 330, 10, 3)

@place
def serra():
    sky([(.0, '#8a9ac8'), (.08, '#5a6cac'), (.25, '#26366e'), (.7, '#0a1434')], .75, '#c8d4f0', 1.1, .5, 2.0, .50); sun('#dfe8ff', 1.7, (-.55, .42, .35), 2)
    far(); snowy = surf('aerial_grass_rock', 22, rough=.85, bump=.8)
    ridge(-300, -260, 260, -20, 92, 120, '#4c566e', 3, (6, 16), snowy, lambda u: .55 + .55 * np.exp(-((u - .34) / .12) ** 2) + .38 * np.exp(-((u - .72) / .16) ** 2), (150, 420)); ridge(-170, -190, 190, -20, 46, 80, '#3f4a58', 9, (2, 12), snowy, lambda u: .5 + .5 * np.abs(u - .5) * 2, (120, 360)); ridge(-92, -120, 120, -12, 17, 44, '#32443c', 14, (0, 8), snowy, lambda u: .45 + .9 * np.abs(u - .5) ** .8, (90, 300))
    fog(-86, -8, 10, '#a8bce8', .55, 150); fog(-160, -8, 26, '#9ab0e0', .50, 240); fog(-280, -8, 60, '#8a9cd8', .30, 320)
    near(); pine = ('#2a4a3c', '#234034', '#38584a')
    def fir(x, z, h, y=0):
        tube(surf('brown_leather', 1, rough=.9, tint='#5a4a40'), (x, y, z), (x, y + h * .9, z), h * .022, .02, 7); m = MATS.get('agulha') or surf(None, rough=.7, name='agulha'); P = pile(m)
        for i in range(int(h * 14)):
            t = i / (h * 14); yy, r = y + h * (.08 + .92 * t), h * .23 * (1 - t) ** .85 + .05
            for k in range(17): a = k / 17 * TAU + i * .7 + rnd(-.2, .2); q = r * rnd(.75, 1.15); e = np.array([x + math.cos(a) * q, yy - q * .42, z + math.sin(a) * q]); c = np.array([x, yy, z]); s = np.array([-math.sin(a), 0, math.cos(a)]) * q * .10; col = pick(pine); P.add([c, (c + e) / 2 + s, e, (c + e) / 2 - s], [[0, 1, 2, 3]], '#dfe8f4' if rnd() < .30 and t > .12 else col)
    for _ in range(46): s = pick((-1, 1)); x = s * rnd(6.5, 24); fir(x, -rnd(11, 21), rnd(3.4, 7.4), -.4)
    for x, h in ((-9.8, 7.4), (-13, 6.4), (10.2, 7.8), (13.8, 6.2), (-7.0, 4.4), (7.4, 4.8)): fir(x, -10.6, h)
    X, Z = np.meshgrid(np.linspace(-32, 32, 120), np.linspace(-6.4, -24, 40)); H = noise2(40, 120, 5, 5, 3) * .7 - np.clip(-Z - 13, 0, 99) * .25; c = np.where((noise2(40, 120, 5, 7, 8) > -.05)[..., None], np.array(lin('#dfe6f2')), np.array(lin('#4a5a4a'))); grid(surf('aerial_grass_rock', 5, rough=.9), X, H * np.clip((-Z - 7) / 3, 0, 1), Z, c)
    wood = surf('brown_leather', 1.4, rough=.85, tint='#8a6448'); snow = surf(None, rough=.7, name='neve'); x, z = -3.6, -17
    logw = surf('brown_leather', 1.1, rough=.8, bump=.7, tint='#a8764e'); stone = surf('concrete_block_wall', 1, dirt=.4, tint='#a8a4a0')
    box(logw, x, -.6, z, 4.8, 2.7, 3.5, '#8a5a3a'); [tube(logw, (x - 2.75, -.45 + i * .235, z + 1.8), (x + 2.75, -.45 + i * .235, z + 1.8), .125, n=10, col=pick(['#b8805a', '#a87048', '#c08a60'])) for i in range(11)]; [tube(logw, (x + s * 2.5, -.33 + i * .235, z - 1.8), (x + s * 2.5, -.33 + i * .235, z + 2.05), .125, n=10, col='#a87048') for s in (-1, 1) for i in range(11)]
    [tube(logw, (x - 2.5 + 2.5 * k / 8, 2.15 + 1.85 * k / 8, z + 1.8), (x + 2.5 - 2.5 * k / 8, 2.15 + 1.85 * k / 8, z + 1.8), .125, n=10, col=pick(['#b8805a', '#a87048'])) for k in range(8)]
    for s in (-1, 1):
        a_, b_ = (x, 4.22, 0), (x + s * 3.2, 1.86, 0); quad(logw, [(x, 4.12, z + 2.5), (x + s * 3.2, 1.76, z + 2.5), (x + s * 3.2, 1.76, z - 2.3), (x, 4.12, z - 2.3)], '#6a4a34')
        for k in range(12): u, v = k / 12, (k + 1) / 12; r_ = .19 + .05 * math.sin(k * 2.1); tube(snow, (x + s * 3.26 * u, 4.24 - 2.38 * u, z + 2.45 + rnd(0, .1)), (x + s * 3.26 * v, 4.24 - 2.38 * v, z + 2.45 + rnd(0, .1)), r_, r_, 10, '#eef3fa')
        quad(snow, [(x, 4.36, z + 2.5), (x + s * 3.3, 1.98, z + 2.5), (x + s * 3.3, 1.98, z - 2.3), (x, 4.36, z - 2.3)], '#e8eef8')
        for k in range(9): X_ = x + s * (.4 + k * .33); Y_ = 4.20 - 2.38 * (.4 + k * .33) / 3.26 - .16; tube(surf(None, rough=.08, name='gelo'), (X_, Y_, z + 2.55), (X_, Y_ - rnd(.12, .34), z + 2.55), .025, .002, 6, '#dfeeff')
    window(x - 1.45, .45, z + 1.96, .95, .85, True, glow=3.4); window(x + 1.45, .45, z + 1.96, .95, .85, True, glow=3.4); window(x, 2.7, z + 1.96, .5, .5, True, glow=3.0); box(surf(None, rough=.45, name='porta'), x, -.5, z + 1.96, .8, 1.75, .08, '#6a2a22'); ball(lamp(26, 'soleira'), x + .62, 1.42, z + 2.1, .06, '#ffd08a', 8); halo(x + .62, 1.42, z + 2.2, .9, '#ffb060', .6)
    box(stone, x + 1.4, 2.2, z - .5, .7, 2.5, .7); box(snow, x + 1.4, 4.7, z - .5, .8, .16, .8, '#eef3fa'); [halo(x + 1.5 + i * .16, 5.1 + i * .42, z - .4, .5 + i * .18, '#b8c4dc', .16) for i in range(9)]; halo(x, 1, z + 2.6, 3.8, '#ffb060', .30); [bulb((x + q, 1.0, z + 3), '#ffb870', 190) for q in (-1.4, 1.4)]
    for i in range(7): X_ = x + .2 + i * .9 * (1 if i % 2 else .6); tube(logw, (x - 1 + i * 1.6, 0, -11.2 - i * .5), (x - 1 + i * 1.6, .95, -11.2 - i * .5), .05, n=7); ball(lamp(18, 'lanterna'), x - 1 + i * 1.6, 1.04, -11.2 - i * .5, .09, '#ffc070', 10); halo(x - 1 + i * 1.6, 1.04, -11.0 - i * .5, .8, '#ffb060', .6); bulb((x - 1 + i * 1.6, 1.2, -10.9 - i * .5), '#ffb060', 40, .1)
    line(-19, 19, 0, -7.8, .84, .24, .12); line(-19, 19, 0, -8.7, .8, .22, .14)
    for i in range(22): X_ = -16 + i * 1.5; tube(wood, (X_, 0, -9.4), (X_, 1.0, -9.4), .06, n=7); i < 21 and [tube(wood, (X_, y, -9.4), (X_ + 1.5, y + rnd(-.05, .05), -9.4), .04, n=6) for y in (.45, .82)]
    for x0, x1 in ((-11, 11),):
        p = wire(surf(None, rough=.8, name='fio'), (x0, 5.6, -9.6), (x1, 5.6, -9.6), 1.1, .012, n=33); [quad(surf('cotton_jersey', 1, name=None), [(q[0] - .22, q[1] - .52, q[2]), (q[0] + .16, q[1] - .46, q[2] + .08), (q[0] + .18, q[1], q[2]), (q[0] - .18, q[1], q[2])], pick(['#b83a34', '#d8b03a', '#3a6ab0', '#e8e4dc', '#3a8a5c'])) for q in p[1:-1]]
    for x in (-11, 0, 11): x and tube(wood, (x, 0, -9.6), (x, 5.5, -9.6), .08, .06, 8)
    area((-6, 8, 5), (0, 1, -12), '#dfe8ff', 620, 8, 3)

@place
def templo():
    sky([(.0, '#5a2a7a'), (.08, '#3a1c60'), (.28, '#180c38'), (.7, '#070414')], .5, '#9a5ac8', .9, .5, 2.2, .48)
    far(); stone = surf('damaged_plaster', 9, dirt=.6, tint='#8a7aa8'); y0, z0 = 15.2, -120
    e = veil('halo', '#ffb8ff', 2.4); card(e, [(-34, y0 - 34, z0), (34, y0 - 34, z0), (34, y0 + 34, z0), (-34, y0 + 34, z0)]); halo(0, y0, z0 + .5, 17, '#fff0d8', 5.5); a = np.linspace(0, TAU, 96, endpoint=False); pile(lamp(0., 'negro')).add([(math.cos(t) * 8.2, y0 + math.sin(t) * 8.2, z0 + 1) for t in a], [list(range(96))], '#000000'); pts = [(math.cos(t) * 8.3, y0 + math.sin(t) * 8.3, z0 + 1) for t in a]; [tube(lamp(26, 'anel'), u, v, .17, n=6, col='#ffe8d0', caps=False) for u, v in zip(pts, pts[1:] + pts[:1])]
    spot((0, y0, z0 + 6), (0, 0, -10), '#d89aff', 260000, 6, 120)
    for s in (-1, 1):
        for i in range(6): x, z = s * (13 + i * 1.6), -32 - i * 12; tube(stone, (x, -1, z), (x, 15, z), 1.7, 1.4, 20, '#a090c0'); box(stone, x, 15, z, 4.6, 1.3, 4.6, '#9080b0'); box(stone, x, -1, z, 4.8, 1.4, 4.8, '#9080b0'); i < 5 and box(stone, x + s * .8, 16.3, z - 6, 3.6, 1.8, 16, '#8070a0')
    for i in range(9): box(stone, 0, -1 + i * .5, -44 - i * 2.4, 40 - i * 2.2, .5, 2.4, '#8a7ab0')
    ridge(-190, -210, 210, -8, 26, 40, '#3a2a58', 5, None, surf('aerial_grass_rock', 30, rough=.9, tint='#8a70b8')); fog(-40, -2, 11, '#7a3ab0', .30, 60); fog(-100, -2, 22, '#a85ad8', .34, 150)
    near(); st = surf('concrete_wall_008', 3.4, dirt=.6, tint='#9484b4'); [box(st, 0, 0, -11.4 - i * 1.1, 46, .4 + i * .42, 1.1, '#8a7cae') for i in range(4)]
    def column(x, z, h, r=.62, broken=False):
        box(st, x, 0, z, r * 3, .5, r * 3); tube(st, (x, .5, z), (x, .8, z), r * 1.35, r * 1.1, 22); n = 20; a = np.arange(n * 2) / (n * 2) * TAU; rr = np.where(np.arange(n * 2) % 2, r, r * .88); H = [(.8, 1), (h * .5, .97), (h, .86)]; v = [(x + math.cos(t) * q * k, y, z + math.sin(t) * q * k) for y, k in H for t, q in zip(a, rr)]; m = n * 2; pile(st).add(v, [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(2) for j in range(m)] + [[2 * m + j for j in range(m)]], '#b0a0cc')
        if not broken: tube(st, (x, h, z), (x, h + .4, z), r * .9, r * 1.4, 22); box(st, x, h + .4, z, r * 3.1, .34, r * 3.1)
    for x, h, b in ((-15, 6.2, 0), (-11.2, 6.2, 0), (-7.6, 3.9, 1), (7.6, 6.2, 0), (11.2, 6.2, 0), (15, 3.2, 1)): column(x, -10.2, h, broken=bool(b))
    box(st, -13.1, 6.94, -10.2, 6.6, .8, 1.9, '#9a8cb8'); box(st, 9.4, 6.94, -10.2, 6.6, .8, 1.9, '#9a8cb8')
    rune = lamp(9, 'runa'); [box(rune, x + dx, y, -9.55, .05, .34, .03, '#b878ff') for x in (-11.2, 7.6, 11.2) for y in (1.5, 2.3, 3.1, 3.9) for dx in (-.13, .1)]
    for x in (-5.6, 5.6): tube(st, (x, 0, -10), (x, 1.5, -10), .22, .34, 14); tube(surf(None, rough=.4, metal=.7, name='bronze'), (x, 1.5, -10), (x, 1.85, -10), .30, .62, 20, '#6a4a30'); halo(x, 2.2, -9.4, 2.6, '#b868ff', 1); bulb((x, 2.4, -9.2), '#c080ff', 900, .3)
    [thing('concrete_cat_statue', x, 0, -9.6, 2.0, yaw) for x, yaw in ((-3.4, 25), (3.4, -25))]
    line(-18, 18, 0, -7.9, .84, .24, .12); line(-18, 18, .4, -11.2, .9, .3, .1); line(-18, 18, 1.24, -13.4, 1.0, .34, .1)
    area((0, 7, 4), (0, 1, -11), '#d8c0ff', 360, 9, 3); area((-9, 6, -2), (0, 1, -12), '#ffb070', 90, 3, 3)

@place
def avenida():
    sky([(.0, '#4a2a6a'), (.1, '#2a1c54'), (.3, '#120f34'), (.7, '#06061a')], .5, '#6a4a94', .5, .35)
    far(); ground('asphalt_02', 6, -20, -160, wide=100, wet=.8); gold, paint = surf(None, rough=.25, metal=1, name='dourado'), surf(None, rough=.35, name='alegoria', coat=.6)
    p = [(math.sin(t) * 17, 21 * math.cos(t) ** .55 - 1, -118) for t in np.linspace(-1.55, 1.55, 40)]; conc = surf('concrete_wall_008', 6, rough=.5); [tube(conc, u, v, 1.0, n=10, col='#d8d0e0') for u, v in zip(p, p[1:])]; [box(conc, x, -1, -118, 1.6, 16, 1.8, '#d8d0e0') for x in (-2.2, 2.2)]; [spot((s * 24, 1, -100), (0, 14, -118), c, 90000, 1, 60) for s, c in ((-1, '#ff4a9a'), (1, '#4ad0ff'))]
    for i in range(30): tower(-90 + i * 6.2, -150 + rnd(-6, 6), 4.8, rnd(9, 24), 4, '#4a4468', .4, (1, 1.1), glow=3, crown=pick([None, None, '#ff5ab0', '#ffc84a']))
    # The float: a winged golden sun over tiers of light.
    x, z = 0, -46
    for i, (w, c) in enumerate(((26, '#c82a7a'), (20, '#e8a02a'), (14, '#2a9a94'), (9, '#7a3ac0'))): y = i * 1.9; box(paint, x, y, z - i, w, 1.6, 9 - i, c); box(gold, x, y + 1.6, z - i, w + .5, .3, 9.4 - i, '#f0c050'); [ball(lamp(28, 'camarim'), x - w / 2 + (k + .5) * w / (w * 1.5), y + 1.75, z - i + (9.6 - i) / 2, .15, pick(['#ffd070', '#ffe8b0']), 8) for k in range(int(w * 1.5))]
    ball(gold, 0, 11.4, z - 2, 2.5, '#ffc850', 40); ball(gold, -.85, 11.9, z + .2, .34, '#fff0c0', 14); ball(gold, .85, 11.9, z + .2, .34, '#fff0c0', 14)
    for i in range(24): t = i / 24 * TAU; L = 5.4 if i % 2 else 3.9; c, s = math.cos(t), math.sin(t); pile(gold).add([(c * 2.4 - s * .42, 11.4 + s * 2.4 + c * .42, z - 2), (c * 2.4 + s * .42, 11.4 + s * 2.4 - c * .42, z - 2), (c * L, 11.4 + s * L, z - 2.4)], [[0, 1, 2]], '#ffb838')
    for s in (-1, 1):
        for i in range(15): t = .15 + i * .105; L = 13.5 - i * .42; c, q = math.cos(t), math.sin(t); b = np.array([s * 3, 6.6, z - 3]); e = b + np.array([s * c * L, q * L, -.4 * i]); n = np.array([-s * q, c, 0]); m = (b + e) / 2; pile(paint).add([b, m + n * .85, e, m - n * .85], [[0, 1, 2, 3]], ['#ff3a8a', '#ff8a2a', '#ffd23a', '#3ad0a0', '#3a8aff', '#a04aff'][i % 6]); ball(lamp(24, 'camarim'), *e, .2, '#ffe0a0', 8)
    spot((0, 16, z + 26), (0, 8, z), '#fff0dc', 22000, 1, 60); [spot((s * 18, 1, z + 14), (s * 5, 10, z), c, 24000, 1, 60) for s, c in ((-1, '#ff5ab0'), (1, '#5ab8ff'))]; halo(0, 11.4, z + 2, 10, '#ffb850', .6)
    fog(-44, -1, 6, '#c84a94', .30, 60); fog(-110, -1, 26, '#8a3a94', .34, 110)
    near(); steel = surf(None, rough=.4, metal=.7, name='andaime'); trus = lambda a, b, r=.045: tube(steel, a, b, r, n=6, col='#8a8ca0')
    for s in (-1, 1):
        x = s * 11.8; z = -13
        for a in (-.5, .5):
            for b in (-.5, .5): trus((x + a, 0, z + b), (x + a, 9.4, z + b), .06)
        [(trus((x - .5, k, z + .5), (x + .5, k + 1, z + .5)), trus((x - .5, k, z + .5), (x + .5, k, z + .5))) for k in range(9)]
        for k in range(5): X = x + (k - 2) * .8; tube(steel, (X, 8.7, -12.3), (X, 8.4, -11.9), .16, .24, 14, '#20222c'); c = ['#ff4a9a', '#ffc84a', '#4ad0ff', '#a05aff', '#4affb0'][k]; ball(lamp(50, 'canhao'), X, 8.38, -11.86, .17, c, 12); beam(X, 8.3, -11.6, X - s * (4 + k), 1, .12, 1.8, c, .30); halo(X, 8.3, -11.5, 1.4, c, 1.1)
    trus((-11.8, 9.2, -13), (11.8, 9.2, -13), .07); trus((-11.8, 8.5, -13), (11.8, 8.5, -13), .07); [(trus((-11.8 + i * .98, 8.5 + (i % 2) * .7, -13), (-10.82 + i * .98, 9.2 - (i % 2) * .7, -13))) for i in range(24)]
    for i in range(17): x = -10.4 + i * 1.3; tube(steel, (x, 8.4, -12.9), (x, 8.05, -12.7), .12, .18, 12, '#20222c'); c = pick(['#ff4a9a', '#ffc84a', '#4ad0ff', '#fff0dc']); ball(lamp(40, 'canhao'), x, 8.03, -12.66, .12, c, 10); halo(x, 8, -12.4, .9, c, .7)
    arc = lambda a, r: (math.sin(a) * r * 1.12, -math.cos(a) * r + 7.5); mid = lambda a: abs(a) < .20
    stand(arc, 17.6, .55, 9, -1.02, 1.02, .36, .62, .96, '#7a2a6a', skip=mid)
    for s in (-1, 1): [(lambda x, z: (box(lamp(4, 'faixa led2'), x, 3.95, z, 22.8 * .05, .10, .05, pick(['#ff4a9a', '#ffc84a', '#4ad0ff']), -math.degrees(a)), box(surf('concrete_wall_008', 3), x, 3.4, z - .2, 22.8 * .055, .55, .3, '#4a3a5a', -math.degrees(a))))(*arc(a, 23.3)) for a in s * np.arange(.24, 1.02, .05)]
    line(-4.4, 4.4, 0, -8.0, .74, .2, .12); fog(-15, 0, 6, '#c84a94', .14, 24)
    [spot((s * 3, 9, -2), (s * 9, 2, -14), '#ffd8ec', 2400, .8, 90) for s in (-1, 1)]; area((0, 8, 4), (0, 1, -12), '#ffd8ee', 380, 12, 3)

@place
def coroa():
    sky([(.0, '#c87a2a'), (.05, '#6a3c22'), (.16, '#2a1f2c'), (.4, '#0d0e1c'), (.8, '#04050c')], .55, '#e0984a', 1.2, .45, 2.0, .5)
    far(); gold, black = surf(None, rough=.22, metal=1, name='ouro'), surf('concrete_wall_008', 8, rough=.18, metal=.2, tint='#2a2c38'); y0, z0 = 13.5, -130; halo(0, y0, z0, 60, '#ff9a3a', 1.6); halo(0, y0, z0 + .5, 24, '#ffe0a0', 5); a = np.linspace(0, TAU, 90, endpoint=False); pile(lamp(16, 'disco')).add([(math.cos(t) * 10, y0 + math.sin(t) * 10, z0 + 1) for t in a], [list(range(90))], '#ffd890')
    for i in range(32): t = i / 32 * TAU; L = 24 if i % 2 else 17; c, s = math.cos(t), math.sin(t); pile(gold).add([(c * 12 - s * .9, y0 + s * 12 + c * .9, z0 + 6), (c * 12 + s * .9, y0 + s * 12 - c * .9, z0 + 6), (c * L, y0 + s * L, z0 + 6)], [[0, 1, 2]], '#e8a840')
    for r in (12.4, 17): p = [(math.cos(t) * r, y0 + math.sin(t) * r, z0 + 6.5) for t in a]; [tube(gold, u, v, .4, n=8, col='#ffc860', caps=False) for u, v in zip(p, p[1:] + p[:1])]
    for s in (-1, 1):
        for i in range(7): x, z, h = s * (15 + i * 2.6), -30 - i * 13, 20 - i * .6; tube(black, (x, -14, z), (x, h, z), 1.6, 1.2, 8, '#3a3c4c'); tube(gold, (x, h, z), (x, h + 2.6, z), 1.3, .02, 8, '#ffc860'); [tube(gold, (x, q, z), (x, q + .3, z), 1.65, n=8, col='#ffc860') for q in (2, 8, 14)]
    X, Z = np.meshgrid(np.linspace(-220, 220, 200), np.linspace(-26, -240, 90)); H = -9 + noise2(90, 200, 6, 6, 4) * 11; grid(surf(None, rough=1, name='nuvem'), X, H, Z, np.ones((90, 200, 3)) * np.array(lin('#c8b0a0'))); sun('#ffb060', 3.2, (0, .16, -1), 3); fog(-60, -10, 9, '#d8843a', .30, 120); fog(-126, -10, 14, '#ffb060', .5, 220)
    near(); box(black, 0, -.4, -13, 46, .9, 4.4, '#3a3c4a'); box(gold, 0, .5, -10.82, 46, .07, .08, '#ffc860')
    for x in (-16.4, -12, -7.8, 7.8, 12, 16.4): z = -12; tube(black, (x, .5, z), (x, 6.0, z), .50, .42, 8, '#3c4050'); [tube(gold, (x, y, z), (x, y + h, z), r, r2, 8, '#ffc860') for y, h, r, r2 in ((.5, .35, .72, .56), (3.0, .12, .54, .54), (6.0, .3, .46, .68), (6.3, 1.4, .30, .02))]; box(lamp(7, 'veio'), x, .95, z + .47, .05, 1.9, .03, '#45ffe1'); box(lamp(7, 'veio'), x, 3.3, z + .45, .05, 2.4, .03, '#45ffe1')
    for x0, x1 in ((-12, -7.8), (7.8, 12)): p = [(x0 + (x1 - x0) * t, 7.2 + math.sin(t * math.pi) * 1.5, -12) for t in np.linspace(0, 1, 18)]; [tube(gold, u, v, .10, n=8, col='#ffc860', caps=False) for u, v in zip(p, p[1:])]
    for x in (-5, 5): tube(gold, (x, .5, -11.6), (x, 1.7, -11.6), .14, .20, 12, '#ffc860'); tube(gold, (x, 1.7, -11.6), (x, 2.0, -11.6), .24, .56, 20, '#ffc860'); halo(x, 2.4, -11, 2.4, '#ffb040', .9); bulb((x, 2.6, -10.8), '#ffb860', 800, .3)
    line(-19, -5.8, .5, -10.9, .8, .2, .1); line(5.8, 19, .5, -10.9, .8, .2, .1); line(-4.2, 4.2, .5, -10.9, .9, .3, .1)
    area((-5, 8, 5), (0, 1, -12), '#ffe4c0', 480, 8, 3)

@place
def abissal():
    sky([(.0, '#0a4a58'), (.2, '#0e6a78'), (.55, '#1c98a0'), (1, '#7ae0d8')], .55)
    far(); rock, sand = surf('damaged_plaster', 6, dirt=.7, tint='#4a7a80'), surf('coast_sand_01', 6, tint='#6ab0b0'); X, Z = np.meshgrid(np.linspace(-90, 90, 150), np.linspace(-17, -150, 80)); grid(sand, X, noise2(80, 150, 5, 5, 6) * 4 - 1.2 + np.clip(-Z - 40, 0, 99) * .02, Z)
    ridge(-120, -120, 120, -3, 26, 40, '#3a6a72', 11, None, rock); cor = surf(None, rough=.6, name='coral')
    def coral(x, y, z, h, c, d=4, a=0, t=0):
        if d == 0: ball(cor, x, y, z, h * .30, c, 8); return
        for _ in range(3 if d > 2 else 2): b, q = a + rnd(-.75, .75), t + rnd(-.5, .5); e = (x + math.sin(b) * h, y + math.cos(b) * h, z + q * h * .5); tube(cor, (x, y, z), e, h * .13, h * .09, 7, c); coral(*e, h * .72, c, d - 1, b, q)
    for _ in range(26): x, z = rnd(-46, 46), rnd(-22, -62); coral(x, -1, z, rnd(.9, 1.9), pick(['#d8604a', '#e8904a', '#c84a7a', '#8a5ac0', '#e0b050', '#4ab0a0']))
    for _ in range(60): x, z = rnd(-60, 60), rnd(-22, -80); h = rnd(3, 11); p = [(x + math.sin(i * .42 + x) * (.2 + i * .05), -1 + i * h / 17, z) for i in range(18)]; c = pick(['#2a7a5a', '#3a8a4a', '#1f6a60', '#6a8a3a']); [quad(surf(None, rough=.5, name='alga'), [(u[0] - .11, u[1], u[2]), (u[0] + .11, u[1], u[2]), (v[0] + .11, v[1], v[2]), (v[0] - .11, v[1], v[2])], c) for u, v in zip(p, p[1:])]; [quad(surf(None, rough=.5, name='alga'), [(u[0], u[1], u[2]), (u[0] + s * .5, u[1] + .28, u[2] + .1), (u[0] + s * .72, u[1] + .62, u[2]), (u[0] + s * .2, u[1] + .34, u[2])], c) for i, u in enumerate(p[1:]) for s in ((1,) if i % 2 else (-1,))]
    [beam(x, 34, z, x - 9, -2, 1.6, 6, '#a8fff0', .16) for x, z in ((-22, -50), (-6, -60), (8, -44), (24, -56), (38, -70), (-38, -66))]; fog(-46, -3, 24, '#1a8a90', .30, 80); fog(-100, -3, 44, '#2aa8a8', .55, 150); spot((0, 40, -40), (0, 0, -44), '#a8fff0', 160000, 5, 100)
    near(); gold, marble = surf(None, rough=.28, metal=1, name='ouro'), surf('concrete_wall_008', 5, rough=.25, tint='#c8e0dc'); box(marble, 0, 0, -9.8, 46, .5, 2.8, '#9ac0bc'); box(gold, 0, .5, -8.42, 46, .08, .08, '#e8b050')
    for x in (-16.8, -10.8, -4.8, 4.8, 10.8, 16.8):
        z = -10.6; tube(marble, (x, .5, z), (x, 5.2, z), .34, .28, 20, '#b8d8d4'); [tube(gold, (x, y, z), (x, y + h, z), a, b, 20, '#f0b850') for y, h, a, b in ((.5, .3, .56, .40), (5.0, .36, .32, .60), (2.8, .09, .35, .35))]
    for x0, x1 in ((-16.8, -10.8), (-10.8, -4.8), (-4.8, 4.8), (4.8, 10.8), (10.8, 16.8)): p = [(x0 + (x1 - x0) * t, 5.5 + math.sin(t * math.pi) * (x1 - x0) * .30, -10.6) for t in np.linspace(0, 1, 26)]; [tube(gold, u, v, .11, n=8, col='#e8b050', caps=False) for u, v in zip(p, p[1:])]; m = (x0 + x1) / 2; [tube(gold, (m, 5.5 + (x1 - x0) * .30, -10.6), (m + s * (x1 - x0) * .25, .5, -10.6), .04, n=6, col='#c8943a') for s in ()]
    for x in (-7.8, 7.8): tube(gold, (x, .5, -9.8), (x, 1.5, -9.8), .10, .16, 12, '#f0b850'); ball(lamp(10, 'perola'), x, 1.85, -9.8, .34, '#c8fff4', 24); halo(x, 1.85, -9.3, 2.0, '#8affea', .8); bulb((x, 1.9, -9.2), '#a8ffee', 500, .3)
    line(-19, 19, .5, -8.9, .84, .26, .1); line(-19, 19, .5, -9.6, 1.0, .36, .1)
    area((0, 8, 4), (0, 1, -10), '#d0fff8', 420, 11, 3)

@place
def vestiario(): # the room of the menus: where the match starts before the match
    sky([(.0, '#10141c'), (.5, '#0a0e16')], .6)
    far(); conc, wall = surf('concrete_wall_008', 3.2, dirt=.5), surf('concrete_block_wall', 2.6, dirt=.5, tint='#a8a49c'); floor = surf('concrete_floor_worn_001', 3.2, wet=1)
    quad(floor, [(-30, 0, 6), (30, 0, 6), (30, 0, -70), (-30, 0, -70)], '#8a8680')
    # A tunnel in the middle opens to the light of the pitch.
    for s in (-1, 1): box(wall, s * 9.0, 0, -7.2, 12.0, 6.4, .5); box(wall, s * 3.25, 0, -20, .5, 5, 26); box(conc, s * 3.1, 0, -7.0, .7, 4.0, .9, '#8c8680')
    box(conc, 0, 3.5, -7.0, 6.9, .6, .9, '#8c8680'); box(wall, 0, 4.1, -7.2, 7, 2.6, .5); box(conc, 0, 3.9, -20, 7, .5, 26, '#8a8680'); box(conc, 0, 6.3, -2, 60, .4, 12, '#6a6660')
    for i in range(5): z = -9 - i * 4.6; box(conc, 0, 3.55, z, 6.4, .35, .4, '#8a847c'); box(lamp(3.2, 'tubo'), 0, 3.42, z + 1.6, 1.5, .05, .12, '#d8ecff')
    box(lamp(1.0, 'saida'), 0, -.2, -46, 15, 9, .2, '#e8f2ff'); halo(0, 2.6, -34, 5.5, '#dceaff', .9); area((0, 2.4, -33), (0, 1, 0), '#dceaff', 210, 6, 4); beam(0, 5.6, -10, 0, 0, 2.2, 3.4, '#c8dcff', .10); fog(-28, -.4, 3.6, '#b8ccf0', .55, 5, .7); fog(-12, -.4, 2.2, '#8a9ab8', .28, 6, .7)
    # Lockers, bench, shirts on hooks.
    steel = surf(None, rough=.36, dirt=.6, name='armario'); wood = surf('brown_leather', 1.2, rough=.6, tint='#c89868')
    for s in (-1, 1):
        for i in range(7):
            x = s * (4.3 + i * 1.02); box(steel, x, .35, -6.55, .98, 2.3, .7, '#7a2024' if i % 7 == 2 else '#34455c'); [box(surf(None, rough=.3, metal=.8, name='puxador'), x + .3 * s, y, -6.18, .03, .2, .05, '#c8ccd0') for y in (1.0, 2.0)]; box(surf(None, rough=.9, name='fresta'), x, 1.49, -6.19, .94, .025, .02, '#08090c'); [box(surf(None, rough=.9, name='fresta'), x, 2.3 + k * .07, -6.19, .5, .022, .02, '#08090c') for k in range(4)]
        box(wood, s * 7.4, .46, -5.3, 7.2, .07, .5); [box(surf(None, rough=.4, metal=.6, name='ferro3'), s * (4.4 + k * 2), 0, -5.3, .06, .46, .4, '#2a2e36') for k in range(4)]
        for i in range(4):
            x = s * (4.9 + i * 1.55); y = 3.42; c = pick(['#7a1220', '#a8a49c', '#1c2c4a', '#7a1220']); m = surf('cotton_jersey', .6, name=None); pile(m).add([(x - .42, y - .30, -6.3), (x - .26, y, -6.3), (x + .26, y, -6.3), (x + .42, y - .30, -6.3), (x + .27, y - .36, -6.22), (x + .29, y - .92, -6.18), (x - .29, y - .92, -6.18), (x - .27, y - .36, -6.22)], [[0, 1, 2, 3, 4, 5, 6, 7]], c)
        for x in (s * 5.6, s * 10.2): thing('caged_hanging_light', x, 4.5, -4.6, 1.0, 0); ball(lamp(24, 'gaiola'), x, 4.72, -4.6, .09, '#ffcf90', 10); halo(x, 4.7, -4.2, 1.6, '#ffb060', .55); spot((x, 4.6, -4.4), (x, 0, -5.4), '#ffc080', 1700, .12, 140); area((0, 5.2, 5), (0, 1.4, -7), '#ffd0a0', 60, 8, 2); area((s * 8, 3.4, 2), (s * 7, 1.6, -7), '#90b0e8', 26, 5, 2)
    tube(surf('rusty_metal_02', 1), (-30, 5.5, -6.4), (30, 5.5, -6.4), .10, n=12); tube(surf('rusty_metal_02', 1), (-30, 5.15, -6.5), (30, 5.15, -6.5), .06, n=12)
    thing('dirty_football', -4.1, 0, -4.9, .30, 0); thing('football', 5.2, .53, -5.3, .30, 0); thing('plastic_crate_02', 10.6, 0, -4.8, .42, 10); thing('trashbag', -11, 0, -5.4, .6, 0)

def tunel(deep=42., sides=True, lamps=1.): # under the stand, from the dressing room to the pitch. One unit is about a metre and a half.
    sky([(.0, '#2a3a5c'), (.12, '#141d38'), (.5, '#060a18')], .5)
    far(); wall, conc, floor = surf('concrete_block_wall', 1.5, dirt=.6, tint='#a8a49c'), surf('concrete_wall_008', 2.0, dirt=.6), surf('concrete_floor_worn_001', 2.0, wet=1); W, H = 1.62, 2.35; Z0 = -1.6 if sides else 7
    quad(floor, [(-12, 0, 8), (12, 0, 8), (12, 0, -deep), (-12, 0, -deep)], '#8a8680'); paint = surf(None, rough=.42, dirt=.55, name='faixa'); iron = surf('rusty_metal_02', .8, rough=.5); L = Z0 + deep; mid = (Z0 - deep) / 2
    for s in (-1, 1):
        box(wall, s * (W + .15), 0, mid, .3, H, L); box(paint, s * (W - .004), .0, mid, .02, .82, L, '#7a0f1c'); box(paint, s * (W - .006), .82, mid, .02, .05, L, '#d8cfb8')
        for k, r in ((0, .055), (1, .03), (2, .03)): tube(iron, (s * (W - .14), H - .20 - k * .14, Z0), (s * (W - .14), H - .20 - k * .14, -deep), r, n=10)
        for i in range(int(L / 3.4)): z = Z0 - .5 - i * 3.4; box(conc, s * (W - .07), 0, z, .16, H, .26, '#8c867e')
    box(conc, 0, H, mid, 2 * W + .6, .2, L, '#6a665f')
    for i in range(int(L / 3.4)):
        z = Z0 - .5 - i * 3.4; box(conc, 0, H - .14, z, 2 * W, .16, .26, '#7a746c')
        if i % 2 == 0: k = (1, .25, 1, .8, .1, 1, 1, .6)[(i // 2) % 8] * lamps; box(lamp(5 * k, f'tubo{i}'), 0, H - .20, z - 1.6, .09, .04, .95, '#ffe2b0'); area((0, H - .26, z - 1.6), (0, 0, z - 1.6), '#ffd8a0', 3.4 * k, .2, 1.0); halo(0, H - .22, z - 1.1, .55, '#ffc880', .30 * k)
    # The mouth: haze, two banks of floodlights and the stand beyond.
    z = -deep; grass = surf('leafy_grass', 2, rough=.8, tint='#7ab060'); quad(grass, [(-60, -.02, z), (60, -.02, z), (60, -.02, z - 90), (-60, -.02, z - 90)]); stand = surf(None, rough=.8, name='povo')
    for r in range(16):
        y, q = 1.0 + r * .75, z - 62 - r * 1.1; box(stand, 0, 0, q, 120, y, 1.1, '#1a2036')
        for i in range(150): x = -48 + i * .64 + rnd(-.1, .1); rnd() < .86 and ball(stand, x, y + .3, q + .4, .30, pick(['#6a2430', '#8a8a90', '#2a3a6a', '#8a6a3a', '#3a4a5a', '#b8a89a']), 6)
    for x in (-8.5, 8.5):
        for i in range(6):
            for k in range(3): ball(lamp(140, 'refletor'), x + (i - 2.5) * .95, 13.2 + k * .95, z - 58, .36, '#eef5ff', 8)
        halo(x, 14, z - 56, 9, '#cfe0ff', 1.6); halo(x, 14, z - 55, 3.6, '#ffffff', 2.4)
    for x, k in ((-.4, .9), (.5, .7)): halo(x, 1.35, z - 1 + k, 2.6, '#cfdcff', k)
    fog(z - .4, -.1, 2.5, '#c4d4f8', .62, 3, .6); fog(-26, 0, 2.3, '#9ab0dc', .20, 1.7, .8); fog(-13, 0, 2.2, '#7a90bc', .12, 1.7, .8); area((0, 1.5, z - .6), (0, .8, 0), '#dce8ff', 34, 2.8, 2.0); spot((0, 9, z - 34), (0, 0, z + 26), '#dce8ff', 90000, 1.2, 40)
    if not sides: return
    # The dressing room side: lockers, shirts on hooks, a caged lamp.
    steel = surf(None, rough=.34, dirt=.6, name='armario'); dark = surf(None, rough=.9, name='fresta'); pull = surf(None, rough=.3, metal=.8, name='puxador'); wood = surf('brown_leather', .8, rough=.6, tint='#b08058'); zf = Z0 + .16
    for s in (-1, 1):
        box(wall, s * (W + 5.3), 0, Z0, 10, 4.4, .3, '#8a867e'); box(conc, s * (W + .14), 0, Z0 + .10, .34, H + .32, .4, '#8c867e')
        for i in range(8):
            x = s * (2.42 + i * .56); box(steel, x, .16, Z0 + .42, .54, 1.42, .42, '#6a1620' if i % 5 == 2 else '#2c3a4c'); [box(pull, x + .17 * s, y, Z0 + .645, .02, .12, .03, '#b8bcc0') for y in (.55, 1.12)]; box(dark, x, .86, Z0 + .636, .52, .014, .01, '#050608'); [box(dark, x, 1.36 + k * .045, Z0 + .636, .28, .014, .01, '#050608') for k in range(4)]
        box(wood, s * 4.2, .30, Z0 + 1.0, 4.2, .045, .32); [box(pull, s * (2.4 + k * 1.2), 0, Z0 + 1.0, .04, .30, .26, '#22262c') for k in range(4)]
        for i in range(5):
            x, y = s * (2.55 + i * .86), 2.18; m = surf('cotton_jersey', .5, name=None); zz = Z0 + .30; pile(m).add([(x - .25, y - .18, zz), (x - .15, y, zz), (x - .05, y - .03, zz), (x + .05, y - .03, zz), (x + .15, y, zz), (x + .25, y - .18, zz), (x + .165, y - .215, zz + .03), (x + .175, y - .56, zz + .05), (x - .175, y - .56, zz + .05), (x - .165, y - .215, zz + .03)], [list(range(10))], pick(['#6a0f1a', '#6a0f1a', '#8a867c', '#18243c']))
        ball(lamp(22, 'gaiola'), s * 3.5, 2.62, Z0 + .7, .05, '#ffcf90', 10); halo(s * 3.5, 2.62, Z0 + .9, .7, '#ffb060', .45); spot((s * 3.5, 2.6, Z0 + .8), (s * 3.5, 0, Z0 + .7), '#ffc080', 260, .06, 130)
    box(conc, 0, H, Z0 + .10, 2 * W + .9, .34, .4, '#8c867e'); box(wall, 0, H + .3, Z0, 2 * W + 1, 2, .3, '#8a867e'); tube(iron, (-9, 2.86, Z0 + .3), (9, 2.86, Z0 + .3), .06, n=12); area((-4, 3.2, 5), (-2, .8, -2), '#ffdcb0', 5, 3, 1); area((5, 2.6, 4), (3, 1, -2), '#8aa8e0', 3, 3, 1)
    thing('dirty_football', -2.3, 0, Z0 + .75, .21, 0); thing('football', 3.1, .345, Z0 + 1.0, .21, 0)

if __name__ == '__main__':
    ROOM = PLACE == 'camarim'
    if ROOM: frame((0, 1.3, 17), 4.4, 2.75, -.55); tunel()
    else: S[PLACE]()
    shoot(OUT_, PLACE, WIDTH, SAMPLES, (0,) if ROOM else LAYERS, blur=.9)
