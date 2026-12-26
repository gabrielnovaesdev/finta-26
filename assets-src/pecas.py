# Wardrobe of the athlete: 19 hairstyles, 21 hats, 4 frames of glasses, 4 beards, 5 more shirt cuts, bands and back pieces.
# Runs inside atleta.py (same shapes, weights and exporter). Every shape here is original.
E = math.e
def ring(q, R, r, flat=1.0):  # flat torus around y
    rad = np.sqrt(q[..., 0] ** 2 + q[..., 2] ** 2) - R
    return np.sqrt(rad ** 2 + (q[..., 1] * flat) ** 2) - r
def fib(n, phase=0.0):
    i = np.arange(n) + .5; y = 1 - 2 * i / n; a = i * 2.399963 + phase; r = np.sqrt(1 - y * y)
    return np.stack([np.cos(a) * r, y, np.sin(a) * r], 1).astype(F)
def tube(P, pts, prof, flat=1.0, axis=(0, 0, 1)):
    d = None; n = len(pts) - 1
    for i in range(n):
        s = limb(P, pts[i], pts[i + 1], [(0, prof(i / n)), (1, prof((i + 1) / n))], (axis, flat)); d = s if d is None else np.minimum(d, s)
    return d
SC, SR = V(0, .917, -.014), V(.0735, .0835, .0885)
on_skull = lambda n, grow=0.0: SC + n * (SR + grow)
HEADLINE = lambda P, y, tilt=.14: P[..., 1] - y + P[..., 2] * tilt

# ---- hair. Each returns a distance; the cap keeps the scalp covered.
def many(P, locks, k, d):
    tops = None
    for b, d0, d1, size, r, *f in locks:
        l = lock(P, b, d0, d1, size, r, *(f or [1.0])); tops = l if tops is None else smin(tops, l, k)
    return smin(d, tops, .012)
def h_franja(P):
    L = [((x, .992 - abs(x) * .22, .040), (x * 3, .35, 1), (x * 1.5 + .12, -1, .30), .094 - abs(x) * .15, .024, 1.25) for x in (-.052, -.034, -.016, .002, .020, .038, .054)]
    L += [((s * .062, .945, .010), (s * .8, .1, .3), (s * .15, -1, .10), .070, .022) for s in (1, -1)] + [((0, .985, -.050), (0, .3, -1), (0, -1, -.4), .090, .038), ((.036, .975, -.040), (.4, .3, -1), (.2, -1, -.4), .085, .034), ((-.036, .975, -.040), (-.4, .3, -1), (-.2, -1, -.4), .085, .034)]
    return many(P, L, .012, cap(P, .013, .938, .872, .838))
def h_quiff(P):
    L = [((x, .955 - abs(x) * .3, .058), (x * 4, 1, .75), (x * 3 + .1, .62, -1), .118 - abs(x) * .5, .036) for x in (-.040, -.014, .014, .040)] + [((0, .985, -.02), (0, 1, -.4), (0, .2, -1), .07, .040)]
    return many(P, L, .016, cap(P, .006, .944, .888, .846))
def h_navalha(P):
    d = cap(P, .0075, .945, .884, .846); S = mirror(P)
    for y, t in ((.922, .30), (.908, .30)): d = smax(d, .0030 - np.abs(S[..., 1] - y - (S[..., 2]) * t) - 9 * np.maximum(0, .052 - S[..., 0]), .002)
    return d
def h_samurai(P):
    d = cap(P, .010, .948, .892, .850); knot = V(0, 1.004, -.046)
    d = smin(d, limb(P, (0, .985, -.036), knot, [(0, .020), (1, .015)]), .012); d = smin(d, blob(P, knot + V(0, .018, -.004), (.026, .024, .026)), .006)
    return many(P, [(tuple(knot + V(0, .022, -.01)), (0, .6, -1), (0, -.7, -1), .075, .017, 1.3), (tuple(knot + V(.01, .02, -.01)), (.4, .5, -1), (.3, -.8, -.9), .060, .013), (tuple(knot + V(-.01, .02, -.01)), (-.4, .5, -1), (-.3, -.8, -.9), .060, .013)], .006, d)
def h_pompadour(P):
    d = cap(P, .009, .944, .872, .842); q = (P - V(.004, 1.000, .034)) @ turn('x', -14); a = np.arctan2(q[..., 1], q[..., 2])
    roll = blob(q, (0, 0, 0), (.070, .046, .056)) + .0030 * np.sin(a * 5 + q[..., 0] * 34) * step(.02, .05, norm(q)); back = blob(P, (0, .985, -.030), (.066, .040, .062))
    return smin(smin(d, back, .02), roll, .014)
def h_trancas(P):
    d = cap(P, .0055, .946, .884, .846); a = P[..., 0] + np.sign(P[..., 0]) * 0; row = np.abs(np.sin(a * 128)); d = d - .0052 * (1 - row) * step(.90, .93, P[..., 1]) - .0016 * np.abs(np.sin(P[..., 2] * 190 + P[..., 1] * 90)) * step(.90, .93, P[..., 1])
    for i, x in enumerate((-.050, -.030, -.010, .010, .030, .050)):
        pts = [V(x, .872, -.082 + abs(x) * .35), V(x * 1.12, .835, -.094 + abs(x) * .3), V(x * 1.2, .795, -.092 + abs(x) * .2), V(x * 1.2, .765 - .01 * (i % 2), -.086)]
        q = tube(P, pts, lambda t: .0088 - .003 * t); d = np.minimum(d, q - .0018 * np.abs(np.sin(P[..., 1] * 210 + i)))
    return d
def h_black(P):
    n = np.sin(P[..., 0] * 95) * np.sin(P[..., 1] * 95 + 1) * np.sin(P[..., 2] * 95 + 2); d = blob(P, (0, .958, -.022), (.116, .106, .112)) - .0048 * n
    return smax(d, .934 - .55 * np.clip(-P[..., 2] + .03, 0, .16) - P[..., 1], .016)
def h_cachos(P):
    d = cap(P, .012, .940, .876, .842)
    for i, n in enumerate(fib(120)):
        c = on_skull(n, .012)
        if c[1] < .895 - .30 * max(0, -c[2]) or (c[2] > .045 and c[1] < .958): continue
        d = smin(d, norm(P - c) - (.0205 + .004 * ((i * 7) % 3 - 1)), .005)
    return d
def h_moicano(P):
    L = [((0, 1.000 - 2.4 * z * z - abs(z) * .02, z), (0, 1, z * 4 + .2), (0, 1, z * 6 - .5), .098 + .02 * (i % 2) - abs(z) * .25, .027, 1.5, (1, 0, 0)) for i, z in enumerate((.062, .040, .016, -.010, -.036, -.062, -.082))]
    d = cap(P, .0035, .944, .890, .848); tops = None
    for b, d0, d1, size, r, f, ax in L:
        l = lock(P, b, d0, d1, size, r, f, ax); tops = l if tops is None else smin(tops, l, .010)
    return smin(d, tops, .010)
def h_box(P):
    d = cap(P, .009, .948, .884, .846)
    for i in range(19):
        a = math.radians(72 + i * 12); s, c = math.sin(a), math.cos(a); top = V(s * .050, .985, c * .052 - .012); out = V(s * .084, .915, c * .098 - .014); end = V(s * .092, .775 + .012 * (i % 3), c * .092 - .020)
        q = tube(P, [top, V(s * .074, .962, c * .082 - .014), out, V(s * .090, .845, c * .100 - .016), end], lambda t: .0098 - .002 * t); d = smin(d, q - .0016 * np.abs(np.sin(P[..., 1] * 230 + i * 1.7)), .003)
    return d
def h_coque(P):
    d = cap(P, .010, .944, .880, .842) - .0014 * np.sin(np.arctan2(P[..., 0], P[..., 2] + .01) * 22) * step(.93, .97, P[..., 1])
    b = blob(P, (0, 1.034, -.022), (.040, .036, .040)) - .0030 * np.sin(np.arctan2(P[..., 0], P[..., 2] + .022) * 5 + P[..., 1] * 120); return np.minimum(smin(d, b, .008), ring(P - V(0, 1.008, -.020), .026, .0062))
def h_mullet(P):
    L = [((x, .972 - abs(x) * .3, .050), (x * 3, 1, .8), (x * 5, .5, -.3), .052, .026) for x in (-.036, -.012, .012, .036)] + [((x, .880, -.080 + abs(x) * .5), (x * 5, -.4, -1), (x * 7, -1, .05), .120 - abs(x) * .4, .026, 1.3) for x in (-.050, -.030, -.010, .010, .030, .050)] + [((0, .985, -.03), (0, .6, -1), (0, -1, -.6), .09, .045)]
    return many(P, L, .010, cap(P, .010, .942, .880, .836))
def h_flattop(P):
    d = smax(blob(P, (0, .968, -.012), (.0850, .110, .0960)), P[..., 1] - 1.046, .008); d = smax(d, .940 - P[..., 1] + P[..., 2] * .10, .010); return smin(d - .0016 * np.sin(P[..., 0] * 170) * np.sin(P[..., 2] * 170), cap(P, .0035, .944, .890, .848), .008)
def h_dreads(P):
    d = cap(P, .012, .948, .884, .846)
    for i in range(22):
        a = math.radians(58 + i * 11.6 + (i % 2) * 3); s, c = math.sin(a), math.cos(a); r0 = .030 + .018 * (i % 3); w = .010 * math.sin(i * 2.3)
        pts = [V(s * r0, .998, c * r0 - .012), V(s * .078, .970, c * .086 - .014), V(s * (.092 + w), .905, c * (.104 + w) - .016), V(s * (.090 - w), .850, c * .106 - .018), V(s * (.094 + w), .800 + .016 * (i % 3), c * .102 - .020)]
        d = smin(d, tube(P, pts, lambda t: .0140 - .0030 * t) - .0013 * np.sin(P[..., 1] * 160 + i), .003)
    return d
def h_cristal(P):
    d = cap(P, .008, .944, .884, .844)
    for i, (x, z, lx, lz, size, r) in enumerate([(0, .046, .05, .5, .125, .026), (.034, .034, .5, .35, .100, .022), (-.034, .036, -.45, .4, .108, .022), (.016, .000, .25, -.1, .140, .026), (-.022, -.006, -.3, -.15, .122, .025), (.046, -.022, .8, -.4, .092, .021), (-.046, -.020, -.8, -.35, .096, .021), (.004, -.044, .05, -.7, .116, .025), (.030, -.062, .4, -1.1, .086, .020), (-.030, -.062, -.4, -1.1, .086, .020)]):
        v = V(lx, 1, lz); v /= np.linalg.norm(v); b = V(x, .985 - 5 * (x * x + z * z), z); q = P - b; t = q @ v; o = q - t[..., None] * v; e1 = np.cross(v, V(0, 0, 1)); e1 /= np.linalg.norm(e1); e2 = np.cross(v, e1)
        hexa = np.max(np.stack([np.abs(o @ (e1 * math.cos(k * math.pi / 3 + i) + e2 * math.sin(k * math.pi / 3 + i))) for k in range(3)]), 0); body = np.maximum(hexa - r * np.clip(1.0 - np.maximum(0, t / size - .62) / .38, .02, 1) * .86, np.maximum(-t - .02, t - size)); d = np.minimum(d, body * .8)
    return d
def h_chama(P):
    L = [((x, .966 - abs(x) * .3, z), (x * 6, 1, .3), (-x * 5 + .10, 1, -.35), size, r) for x, z, size, r in [(0, .044, .17, .034), (.032, .030, .13, .030), (-.032, .030, .14, .030), (.018, -.012, .20, .036), (-.022, -.016, .18, .035), (.046, -.022, .11, .028), (-.046, -.020, .12, .028), (0, -.052, .15, .034)]]
    L += [((s * .064, .905, .010), (s * .7, .3, -.4), (s * .2, 1, -.5), .075, .020) for s in (1, -1)] + [((0, .905, -.092), (0, .1, -1), (0, 1, -.8), .080, .024)]
    return many(P, L, .010, cap(P, .008, .944, .888, .842))
def h_aurora(P):
    L = [((x, .975 - abs(x) * .3, .040 - i * .004), (x * 7, up, .25), (x * 6 + .15, -.25, -1), size, .030, 1.35) for i, (x, up, size) in enumerate(((-.046, .55, .15), (-.024, .85, .18), (0, 1.15, .21), (.024, .80, .19), (.046, .50, .15)))] + [((x, .925 - abs(x) * .3, -.070), (x * 3, .2, -1), (x * 5 + .1, -.65, -.8), .19 - abs(x), .034, 1.35) for x in (-.044, -.016, .014, .044)] + [((.020, .966, .060), (.4, .9, .9), (.95, -.35, .15), .092, .020, 1.2)]
    return many(P, L, .012, cap(P, .012, .942, .878, .838)) + .0012 * np.sin(P[..., 1] * 150 + P[..., 2] * 130)
def h_baixo(P): return cap(P, .006, .944, .886, .846)
CUTS = {'franja': h_franja, 'quiff': h_quiff, 'navalha': h_navalha, 'samurai': h_samurai, 'pompadour': h_pompadour, 'trancas': h_trancas, 'black': h_black, 'cachos': h_cachos, 'moicano': h_moicano, 'box': h_box, 'coque': h_coque, 'mullet': h_mullet, 'flattop': h_flattop, 'dreads': h_dreads, 'cristal': h_cristal, 'chama': h_chama, 'aurora': h_aurora, 'baixo': h_baixo}

# ---- hats
dome = lambda P, t, y, tilt=.10: smax(skull(P) - t, -HEADLINE(P, y, tilt), .004)
shell = lambda P, t, y, tilt=.10: np.maximum(dome(P, t, y, tilt), -(skull(P) - t + .007))
def brim(P, y, z, rx, rz, thick=.0040, droop=.0):
    q = P - V(0, y, z); r = np.sqrt((q[..., 0] / rx) ** 2 + (q[..., 2] / rz) ** 2); return np.maximum((r - 1) * min(rx, rz), np.abs(q[..., 1] + droop * r * r) - thick)
def bill(P, y=.948):  # curved peak: arched to the sides and dipping to the front, so it reads at eye level
    x, z = P[..., 0], P[..., 2]; r = np.sqrt((x / .068) ** 2 + ((z - .088) / .082) ** 2); mid = y - 5.2 * x * x - (z - .06) * .26; return np.maximum(np.maximum((r - 1) * .068, np.abs(P[..., 1] - mid) - .0048), .058 - z)
def t_bone(P):
    v = bill(P); d = smin(shell(P, .0165, .936), v, .006); return np.minimum(d, ball(P, (0, 1.018, -.016), .0075))
def t_gorro(P):
    d = shell(P, .0180, .928, .06) + .0012 * np.sin(np.arctan2(P[..., 0], P[..., 2] + .014) * 40); cuff = np.maximum(np.abs(skull(P) - .0215) - .0045, np.abs(HEADLINE(P, .944, .06)) - .0150); return np.minimum(smin(d, cuff - .001, .004), blob(P, (0, 1.034, -.016), (.021, .021, .021)) - .002 * np.sin(P[..., 0] * 300) * np.sin(P[..., 1] * 300))
def t_viseira(P):
    v = bill(P, .946); return np.minimum(smax(np.abs(skull(P) - .0110) - .0038, np.abs(HEADLINE(P, .938)) - .0120, .002), v)
def t_boina(P):
    R = turn('z', -17) @ turn('x', -6); q = (P - V(.016, .982, -.014)) @ R; d = np.minimum(blob(q, (0, 0, 0), (.104, .042, .100)), dome(P, .0135, .946, .14)) + .0016 * np.sin(np.arctan2(q[..., 0], q[..., 2]) * 8) * step(.05, .10, norm(q)); band = smax(np.abs(skull(P) - .0120) - .0045, np.abs(HEADLINE(P, .950)) - .0090, .002); return np.minimum(smin(np.maximum(d, -(skull(P) - .004)), band, .012), limb(q, (0, .038, 0), (.002, .053, 0), [(0, .0036), (1, .0030)]))
def t_pescador(P):
    y = P[..., 1]; r = np.sqrt(P[..., 0] ** 2 + ((P[..., 2] + .012) * .90) ** 2); top = np.maximum(np.maximum(r - .083 + (y - .95) * .16, y - 1.018), .944 - y); skirt = np.maximum(np.abs(r - .086 - (.952 - y) * .92) * .72 - .0038, np.maximum(y - .956, .914 - y)); return smax(smin(top, skirt, .008), -(skull(P) - .002), .003)
def t_fones(P):
    S = mirror(P); q = P - V(0, .915, -.010); arch = np.sqrt((np.sqrt(q[..., 0] ** 2 + (q[..., 1] * .92) ** 2) - .104) ** 2 + (q[..., 2] * .55) ** 2) - .0072; arch = np.maximum(arch, .006 - q[..., 1]); cup = blob(S, (.090, .884, -.008), (.0145, .031, .029)); pad = blob(S, (.080, .884, -.008), (.010, .027, .025)); return np.minimum(np.minimum(arch, cup), np.minimum(pad, limb(S, (.100, .900, -.010), (.094, .884, -.008), [(0, .008), (1, .008)])))
def t_diadema(P):
    d = smax(np.abs(skull(P) - .0095) - .0032, np.abs(HEADLINE(P, .955, .30)) - .0062, .002); gem = blob(P, (0, .944, .0890), (.0105, .0150, .0065)); S = mirror(P); return np.minimum(np.minimum(d, gem), limb(S, (.010, .953, .086), (.030, .975, .074), [(0, .0040), (1, .0015)]))
def t_coroa(P):
    y = P[..., 1]; r = np.sqrt(P[..., 0] ** 2 + (P[..., 2] + .012) ** 2); a = np.arctan2(P[..., 0], P[..., 2] + .012); peak = 1.022 + .030 * np.abs(np.cos(a * 3.5)) ** 1.6; d = smax(np.abs(r - .0700 - (y - .985) * .22) - .0036, np.maximum(.974 - y, y - peak) * .75, .002)
    for i in range(7): b = i * TAU / 7; d = np.minimum(d, norm(P - V(math.sin(b) * .081, 1.056, math.cos(b) * .081 - .012)) - .0062)
    return np.minimum(d, ring(P - V(0, .980, -.012), .0705, .0050))
def t_orbita(P):
    q = P - V(0, .945, -.012); d = np.minimum(ring(q @ turn('x', 24) @ turn('z', 16), .122, .0032), ring(q @ turn('x', -30) @ turn('z', -20), .134, .0026))
    for a, R, t in ((.6, .122, turn('x', 24) @ turn('z', 16)), (3.4, .134, turn('x', -30) @ turn('z', -20))): d = np.minimum(d, norm(q @ t - V(math.cos(a) * R, 0, math.sin(a) * R)) - .0125)
    return d
def t_chifres(P):
    S = mirror(P); d = lock(S, (.044, .972, .028), (1, .55, .1), (.05, 1, .30), .120, .0175); return np.minimum(d + .0012 * np.sin(norm(S - V(.044, .972, .028)) * 260), smax(np.abs(skull(P) - .0095) - .0030, np.abs(HEADLINE(P, .958, .10)) - .0075, .002))
def t_halo(P):
    q = P - V(0, 1.092, -.012); d = ring(q @ turn('x', 14), .082, .0056)
    for i in range(6): a = i * TAU / 6; d = np.minimum(d, blob(q @ turn('x', 14), (math.cos(a) * .082, 0, math.sin(a) * .082), (.0125, .0125, .0125)))
    return d
def t_palha(P):
    y = P[..., 1]; r = np.sqrt(P[..., 0] ** 2 + (P[..., 2] + .012) ** 2); top = np.maximum(r - .080 + (y - .95) * .20, np.maximum(y - 1.024, .944 - y)); b = np.maximum(r - .152, np.abs(y - .948 - .020 * np.cos(np.arctan2(P[..., 0], P[..., 2]) * 2) * (r / .15) ** 2) - .0036) + .0011 * np.sin(r * 420); return smax(smin(top, b, .010), -(skull(P) - .002), .003)
def t_solda(P):
    q = (P - V(0, .994, .036)) @ turn('x', -52); s = blob(q, (0, 0, 0), (.074, .086, .060)); d = np.maximum(np.abs(s) - .0045, .004 - q[..., 2]); d = np.maximum(d, -np.maximum(np.abs(q[..., 0]) - .040, np.maximum(np.abs(q[..., 1] - .012) - .016, .02 - q[..., 2]))); win = np.maximum(np.abs(s + .002) - .003, np.maximum(np.abs(q[..., 0]) - .042, np.maximum(np.abs(q[..., 1] - .012) - .018, .02 - q[..., 2]))); return np.minimum(np.minimum(d, win), smax(np.abs(skull(P) - .0095) - .0032, np.abs(HEADLINE(P, .945)) - .0095, .002))
def t_quepe(P):
    y = P[..., 1]; r = np.sqrt(P[..., 0] ** 2 + (P[..., 2] + .008) ** 2); wall = np.maximum(r - .083 - (y - .945) * .32, np.maximum(.938 - y, y - .990)); top = np.maximum(r - .104 + np.abs(y - .994) * .6, np.abs(y - .996 - P[..., 2] * .10) - .010); v = np.maximum(brim(P, .940, .088, .060, .054, .0036, .016), .060 - P[..., 2]); return np.minimum(smax(smin(wall, top, .006), -(skull(P) - .002), .003), np.minimum(v, blob(P, (0, .968, .092), (.0115, .0125, .006))))
def t_touca(P):
    S = mirror(P); d = shell(P, .0165, .926, .02) + .0010 * np.sin(P[..., 1] * 210); flap = np.maximum(np.abs(skull(P) - .0145) - .0050, np.maximum(norm((S - V(.074, .892, -.006)) * V(0, 1, 1)) - .034, .012 - S[..., 0])); cord = tube(S, [V(.080, .864, -.004), V(.084, .815, .010), V(.078, .772, .030)], lambda t: .0042); return np.minimum(smin(d, flap, .008), np.minimum(np.minimum(cord, ball(S, (.077, .765, .032), .0105)), limb(P, (0, 1.012, -.014), (0, 1.056, -.018), [(0, .012), (1, .0025)])))
def t_plumas(P):
    d = smax(np.abs(skull(P) - .0095) - .0034, np.abs(HEADLINE(P, .952, .08)) - .0085, .002)
    for i in range(9): a = math.radians(-64 + i * 16); d = np.minimum(d, lock(P, (math.sin(a) * .060, .955 + math.cos(a) * .030, -.030), (math.sin(a), math.cos(a) + .1, -.10), (math.sin(a) * 1.1, math.cos(a), .10), .165 - abs(i - 4) * .010, .0205, 2.6))
    return np.minimum(d, blob(P, (0, .958, .084), (.012, .014, .007)))
def t_saci(P):
    d = shell(P, .0165, .934, .06); tail = tube(P, [V(0, .985, -.012), V(.012, 1.050, -.020), V(.040, 1.086, -.030), V(.078, 1.078, -.034), V(.100, 1.046, -.030)], lambda t: .058 * (1 - t) ** 1.15 + .010); cuff = np.maximum(np.abs(skull(P) - .0200) - .0050, np.abs(HEADLINE(P, .945, .06)) - .0100); return smin(smin(np.maximum(tail, -(skull(P) - .008)), d, .014), cuff, .003)
def t_lua(P):
    q = P - V(0, 1.072, -.004); a = np.sqrt(q[..., 0] ** 2 + q[..., 1] ** 2) - .058; b = np.sqrt(q[..., 0] ** 2 + (q[..., 1] - .022) ** 2) - .050; moon = smax(np.maximum(a, -b), np.abs(q[..., 2]) - .0085, .004); d = np.minimum(moon, smax(np.abs(skull(P) - .0095) - .0032, np.abs(HEADLINE(P, .958, .22)) - .0060, .002)); return np.minimum(d, ball(P, (0, 1.086, -.004), .0110))
def t_louros(P):
    d = smax(np.abs(skull(P) - .0095) - .0020, np.abs(HEADLINE(P, .948, .18)) - .0028, .002)
    for s in (1, -1):
        for i in range(8):
            a = math.radians(s * (22 + i * 19)); c = on_skull(V(math.sin(a) * .93, .36, math.cos(a) * .93), .012); f = V(math.cos(a) * -s, .45, math.sin(a) * s)
            for k in (.55, -.35): d = np.minimum(d, lock(P, tuple(c), tuple(f + V(0, k, 0)), tuple(f + V(math.sin(a) * .4, k * .4, math.cos(a) * .4)), .036, .0082, 2.0))
    return d
HATS = {'bone': t_bone, 'gorro': t_gorro, 'viseira': t_viseira, 'boina': t_boina, 'pescador': t_pescador, 'fones': t_fones, 'diadema': t_diadema, 'real': t_coroa, 'orbita': t_orbita, 'chifres': t_chifres, 'halo': t_halo, 'palha': t_palha, 'solda': t_solda, 'quepe': t_quepe, 'touca': t_touca, 'plumas': t_plumas, 'saci': t_saci, 'lua': t_lua, 'louros': t_louros}

# ---- glasses: frame and lens, on the eyes of the face
EYE = V(.0312, .8845, .0860)
def oval(S, rx, ry, c=EYE, tilt=16):
    q = (S - c) @ turn('y', tilt); r = np.sqrt((q[..., 0] / rx) ** 2 + (q[..., 1] / ry) ** 2); return (r - 1) * min(rx, ry), q[..., 2]
arms = lambda S, y=.892: np.minimum(limb(S, (.056, y, .070), (.0795, y - .001, .000), [(0, .0026), (1, .0026)]), limb(S, (.0795, y - .001, .000), (.0815, y - .014, -.026), [(0, .0026), (1, .0020)]))
def frame(S, rx, ry, thick, bridge, y=.892):
    o, z = oval(S, rx, ry); return np.minimum(np.minimum(np.sqrt(o ** 2 + z ** 2) - thick, arms(S, y)), limb(S, (0, .8900 + bridge, .0985), (.0120, .8890, .0945), [(0, thick), (1, thick)]))
def lens(S, rx, ry): o, z = oval(S, rx, ry); return np.maximum(o, np.abs(z) - .0016)
def visor(P, grow=0.0):
    q = P - V(0, .886, -.004); r = np.sqrt((q[..., 0] / .0840) ** 2 + (q[..., 2] / .1010) ** 2); return np.maximum(np.maximum((r - 1) * .084 - .0030 - grow, -((r - 1) * .084 + .0030 + grow)), np.maximum(np.abs(q[..., 1]) - .0175 - grow, .022 - q[..., 2]))
GLASSES = {'aviador': (lambda P: frame(mirror(P), .0225, .0180, .0021, .006), lambda P: lens(mirror(P), .0222, .0178)), 'redondo': (lambda P: frame(mirror(P), .0185, .0185, .0027, .002), lambda P: lens(mirror(P), .0183, .0183)), 'esportivo': (lambda P: frame(mirror(P), .0265, .0135, .0032, .004, .8925), lambda P: lens(mirror(P), .0262, .0133)), 'visor': (lambda P: np.minimum(np.maximum(visor(P, .0025), -visor(P, -.0045) if False else np.abs(np.abs(P[..., 1] - .886) - .0190) - .0032), arms(mirror(P))), lambda P: visor(P))}

# ---- beards
jawline = lambda P, t: skull_face(P) - t
def skull_face(P): return face(P)
def b_bigode(P):
    S = mirror(P); return lock(S, (.002, .8500, .0900), (1, -.05, .05), (1, .12, -.45), .040, .0082, 1.0)
def b_cavanhaque(P):
    return smin(blob(P, (0, .8160, .0730), (.0195, .0210, .0135)), smax(face(P) - .0055, np.maximum(np.abs(P[..., 0]) - .0165, np.maximum(P[..., 1] - .832, .045 - P[..., 2])), .004), .006) + .0010 * np.sin(P[..., 0] * 260 + P[..., 1] * 80)
def beard_area(P, low=.800):
    S = mirror(P); edge = profile(S[..., 2], [(-.02, .895), (.02, .872), (.05, .850), (.09, .8455)]); mouth = blob(P, (0, .8360, .088), (.0235, .0095, .030)); return smax(smax(face(P) - .0085, P[..., 1] - edge, .006), -mouth, .004), S
def b_cheia(P):
    d, S = beard_area(P); d = np.maximum(d, -.018 - P[..., 2]); d = smin(d, blob(P, (0, .806, .058), (.036, .022, .026)), .014); d = smin(d, b_bigode(P), .004); return np.maximum(d, .784 - P[..., 1]) + .0014 * np.sin(P[..., 0] * 210) * np.sin(P[..., 1] * 150 + P[..., 2] * 120)
def b_viking(P):
    d = b_cheia(P); braid = tube(P, [V(0, .800, .070), V(0, .762, .084), V(0, .722, .086)], lambda t: .0175 - .006 * t) - .0026 * np.abs(np.sin(P[..., 1] * 150)); return np.minimum(smin(d, braid, .010), ring(P - V(0, .730, .086), .0125, .0040))
BEARDS = {'bigode': b_bigode, 'cavanhaque': b_cavanhaque, 'cheia': b_cheia, 'viking': b_viking}

# ---- more shirt cuts. The same trunk, another neck, sleeve or hem.
def cut_shirt(P, neck='v', sleeve_to=SLEEVE, grow=0.0, hem=.4400, tight=False, bare=False):
    S = mirror(P); s = (S - SHOULDER) @ D45; body = trunk(P) - grow
    if bare:
        hole = blob(S, (.158, .728, -.004), (.062, .085, .085)); d = smax(body, -hole, .004) + fold(P, .0016)
    else:
        long = sleeve_to > .2; tb = limb(S, SHOULDER - D45 * .03 + V(-.012, .002, 0), SHOULDER + D45 * (sleeve_to + .02), [(0, .050), (.25, .0530), (.55, .0430), (1, .0300)] if long else [(0, .050), (.35, .0535), (.7, .0505 + grow * .5), (1, .0540 + grow)], ((0, 0, 1), .97)) - grow
        wave = (.0016 + .0008 * long) ; d = smin(body, smax(tb, s - sleeve_to, .0035), .026) + fold(P, .0016) + (.0014 * np.sin(s * 120 + P[..., 2] * 40) * step(.09, .13, s) if long else 0); d = np.maximum(d, -np.maximum(tb + .0065, sleeve_to - .028 - s))
    edge = hem - .004 * np.cos(P[..., 0] * 22); d = smax(d, edge - P[..., 1], .004); d = np.maximum(d, -np.maximum(body + .009, P[..., 1] - edge - .026)); return smax(d, -neck_of(P, neck), .003)
def neck_of(P, kind):
    if kind == 'v': return neckline(P)
    wide = {'careca': 0, 'polo': 0, 'capuz': .004, 'regata': .014}[kind]; hole = limb(P, (0, .742 - wide * .8, -.018 + wide * .5), (0, .90, -.002), [(0, .050 + wide), (.4, .056 + wide), (1, .07 + wide)]); x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    return smin(hole, np.maximum(x - .0045 - (y - .700) * .22, np.maximum(.02 - z, .700 - y)), .006) if kind == 'polo' else hole
def collar_of(P, kind, grow=0.0):
    n = neck_of(P, kind); solid = trunk(P) - grow if kind == 'regata' else smin(trunk(P) - grow, sleeve(mirror(P)) - grow, .026)
    if kind in ('careca', 'regata'): return smax(np.abs(solid - .0005) - .0048, np.abs(n - .0050) - .0055, .003)
    if kind == 'polo':
        flap = smax(np.abs(solid - .0060) - .0036, np.abs(n - .0170) - .0170, .003); stand = smax(np.abs(solid - .0005) - .0050, np.abs(n - .0040) - .0050, .003); slit = np.maximum(np.abs(P[..., 0]) - .010, np.maximum(.690 - P[..., 1], np.maximum(P[..., 1] - .752, np.abs(solid - .001) - .0034))); return np.minimum(np.minimum(smax(flap, .008 - np.abs(P[..., 0]) - np.maximum(0, -P[..., 2]) * 9, .002), stand), np.maximum(slit, .02 - P[..., 2]))
    hood = np.maximum(np.abs(blob(P, (0, .770, -.082), (.098, .060, .066))) - .0070, np.maximum(-(blob(P, (0, .800, -.030), (.066, .070, .075))), .716 - P[..., 1])); return np.minimum(hood, smax(np.abs(solid - .0010) - .0070, np.abs(n - .0070) - .0075, .003))
SHIRTCUTS = {'careca': dict(neck='careca'), 'polo': dict(neck='polo'), 'regata': dict(neck='regata', bare=True, grow=.0015), 'longa': dict(neck='careca', sleeve_to=.262, grow=.0010), 'capuz': dict(neck='capuz', sleeve_to=.258, grow=.0065, hem=.4240)}
def shoulders(P):  # skin under a tank top
    S = mirror(P); s = (S - SHOULDER) @ D45; return smax(smax(smin(arm(S), smax(trunk(P) + .0055, np.abs(P[..., 0]) * -1 + .030, .004), .018), s - .080, .003), .655 - P[..., 1], .004)

# ---- bands and gloves over the arm, back pieces over the chest
AT = lambda S, s: SHOULDER + D45 * s
def cuff_on(P, s0, s1, grow):
    s = (P - SHOULDER) @ D45; return smax(np.abs(arm(P) - grow) - .0036, np.maximum(s0 - s, s - s1), .003)
def glove(P): s = (P - SHOULDER) @ D45; return smax(smin(arm(P), hand(P), .010) - .0042, .248 - s, .004)
BACK = V(0, .660, -.100)
def k_mochila(P):
    q = P - V(0, .640, -.128); b = np.abs(q) - V(.062, .088, .034); d = norm(np.maximum(b, 0)) + np.minimum(b.max(-1), 0) - .022; pocket = np.abs(q - V(0, -.034, -.052)) - V(.044, .034, .010); d = np.minimum(d, norm(np.maximum(pocket, 0)) + np.minimum(pocket.max(-1), 0) - .010); S = mirror(P); strap = smax(np.abs(trunk(P) - .0085) - .0040, np.abs(S[..., 0] - .066 - np.maximum(0, .70 - P[..., 1]) * .12) - .0110, .003); return np.minimum(smin(d, ring((P - V(0, .752, -.128)) @ turn('x', 90), .014, .0045), .004), np.maximum(strap, .580 - P[..., 1]))
def k_asas(P):
    S = mirror(P); d = blob(P, (0, .690, -.098), (.040, .050, .018))
    for i in range(7): a = math.radians(66 - i * 19); L = .255 - i * .018; d = np.minimum(d, lock(S, (.030, .705 - i * .010, -.104 - i * .003), (math.cos(a) + .3, math.sin(a) + .5, -.25), (math.cos(a) + .25, math.sin(a) - .28, -.35), L, .0195, 2.4))
    return d
def k_violao(P):
    q = (P - V(.010, .610, -.122)) @ turn('z', 32); x, y, z = q[..., 0], q[..., 1], q[..., 2]; r = np.minimum(np.sqrt(x * x + (y + .058) ** 2) - .074, np.sqrt(x * x + (y - .048) ** 2) - .054); body = smax(smin(r, np.maximum(np.abs(x) - .040, np.abs(y) - .05), .02), np.abs(z) - .022, .006); neck_ = np.maximum(np.maximum(np.abs(x) - .0115, np.abs(z + .012) - .008), np.maximum(.08 - y, y - .320)); headp = np.maximum(np.maximum(np.abs(x) - .019, np.abs(z + .008) - .007), np.maximum(.312 - y, y - .368)); hole = np.maximum(np.sqrt(x * x + (y - .008) ** 2) - .021, -.016 - z * -1); d = np.minimum(np.minimum(body, neck_), headp); return np.minimum(np.maximum(d, -np.maximum(np.sqrt(x * x + (y - .008) ** 2) - .021, z + .016)), np.maximum(np.maximum(np.abs(x) - .026, np.abs(y + .062) - .006), np.abs(z + .024) - .006))
def k_pipa(P):
    q = (P - V(0, .720, -.120)) @ turn('z', -10); x, y, z = q[..., 0], q[..., 1], q[..., 2]; d = np.maximum(np.abs(x) / .120 + np.abs(y - .01) / np.where(y > .01, .100, .160) - 1, -9) * .070; d = np.maximum(d, np.abs(z - x * x * 1.6) - .0036); rod = np.minimum(limb(q, (0, .110, .006), (0, -.150, .006), [(0, .0032), (1, .0032)]), limb(q, (-.118, .010, .020), (.118, .010, .020), [(0, .0030), (1, .0030)])); d = np.minimum(d, rod)
    for i in range(5): d = np.minimum(d, blob(q, (.012 * math.sin(i * 2), -.185 - i * .036, .004), (.017, .0072, .0045)))
    return np.minimum(d, limb(q, (0, -.150, .004), (.008, -.340, .004), [(0, .0016), (1, .0016)]))
def k_prancha(P):
    q = (P - V(0, .640, -.122)) @ turn('z', 24); x, y, z = q[..., 0], q[..., 1], q[..., 2]; half = .062 * np.sqrt(np.clip(1 - (np.abs(y) / .290) ** 2.4, 0, 1)); d = np.maximum((np.abs(x) - half) * .8, np.maximum(np.abs(y) - .290, np.abs(z - y * y * .22) - .0088)) - .003; fin = np.maximum(np.maximum(np.abs(x) - .0035, np.abs(y + .225) - .026), np.maximum(-.050 - z, z)); return np.minimum(d, np.maximum(fin, -(y + .275) - (z + .010) * -.5))
def k_foguete(P):
    S = mirror(P); d = limb(S, (.040, .580, -.120), (.040, .720, -.120), [(0, .0300), (.8, .0300), (1, .0200)]); d = np.minimum(d, lock(S, (.040, .715, -.120), (0, 1, 0), (0, 1, 0), .050, .0290)); d = np.minimum(d, np.maximum(np.abs(norm((S - V(.040, 0, -.120)) * V(1, 0, 1)) - .026 + (S[..., 1] - .55) * .35) - .0045, np.maximum(.532 - S[..., 1], S[..., 1] - .575))); fin = np.maximum(np.maximum(np.abs(S[..., 2] + .120) - .0040, S[..., 0] - .105 + (S[..., 1] - .57) * .7), np.maximum(.555 - S[..., 1], S[..., 1] - .650)); return np.minimum(np.minimum(d, np.maximum(fin, .05 - S[..., 0])), smax(np.abs(trunk(P) - .0080) - .0040, np.abs(P[..., 1] - .650) - .012, .003))
BACKS = {'mochila': k_mochila, 'asas': k_asas, 'violao': k_violao, 'pipa': k_pipa, 'prancha': k_prancha, 'foguete': k_foguete}

HBOX = ((-.19, .74, -.21), (.19, 1.22, .18))
def far_tip(f0): return lambda p: np.clip((skull(p) - .010) / .10, 0, 1).astype(F)
def build_set(which):
    if which == 'cabelos':
        for nm, f in CUTS.items(): piece('cabelo_' + nm, 'cabelo', f, *HBOX, .0046, 1100 if nm in ('navalha', 'baixo') else 2500 if nm in ('box', 'dreads', 'cachos', 'trancas') else 1900, one('head'), tip=far_tip(f))
    if which == 'cabeca':
        flat_top = lambda p: step(.93, .99, p[:, 1]).astype(F)
        for nm, f in HATS.items(): piece('chapeu_' + nm, 'faixa', f, (-.22, .72, -.22), (.22, 1.20, .20), .0040 if nm not in ('plumas', 'louros', 'orbita', 'halo') else .0034, 1500, one('head'), tip=flat_top, line=.85)
        for nm, (a, b) in GLASSES.items():
            piece('oculos_' + nm, 'ouro', a, (-.105, .84, -.05), (.105, .93, .125), .0017, 1000, one('head'), line=.45); piece('lente_' + nm, 'ouro', b, (-.105, .84, -.02), (.105, .93, .125), .0021, 300, one('head'), line=.3)
        for nm, f in BEARDS.items(): piece('barba_' + nm, 'cabelo', f, (-.10, .69, -.05), (.10, .915, .13), .0030, 1000, one('head'), line=.7)
    if which == 'roupas':
        for nm, o in SHIRTCUTS.items():
            fn = lambda P, o=o: cut_shirt(P, **o); long = o.get('sleeve_to', SLEEVE); lo = .52 if long < .2 else .43
            uv = uv_shirt if long < .2 and not o.get('bare') else uv_shirt_for(long, o.get('bare', False)); wide = .245 if long < .2 else .345
            piece('camisa_' + nm, 'camisa', fn, (-wide, .395, -.125), (wide, .815, .135), .0046, 3100, W_shirt, uv, tip=lambda p, h=o.get('hem', .44): step(h + .12, h - .01, p[:, 1]).astype(F))
            piece('gola_' + nm, 'gola', lambda P, o=o: collar_of(P, o['neck'], o.get('grow', 0.0)), (-.125, .66, -.165), (.125, .865, .12), .0030, 800, lambda P, W: w_torso(P, W, 1.0))
        piece('ombros', 'pele', shoulders, (-.215, .645, -.075), (.215, .785, .075), .0036, 1000, W_shirt)
        piece('munhequeira', 'faixa', lambda P: cuff_on(P, .226, .262, .0040), (.24, .47, -.05), (.36, .60, .05), .0022, 360, lambda P, W: w_arm(P, W, 1.0), sides=True, line=.6)
        piece('faixa_braco', 'faixa', lambda P: cuff_on(P, .150, .186, .0040), (.18, .54, -.06), (.31, .67, .06), .0024, 360, lambda P, W: w_arm(P, W, 1.0), sides=True, line=.6)
        piece('luva', 'faixa', glove, (.25, .40, -.065), (.41, .58, .065), .0030, 700, lambda P, W: w_arm(P, W, 1.0), sides=True)
    if which == 'costas':
        for nm, f in BACKS.items(): piece('costas_' + nm, 'faixa', f, (-.36, .30, -.24), (.36, 1.02, .10), .0044, 1500, one('chest'))
def uv_shirt_for(length, bare):
    def f(P, C):
        U, Vv, w = uv_shirt(P, C)
        if bare: y = P[..., 1]; a, b, c = profile(y, TA), profile(y, TB), profile(y, TC); return .5 + np.arctan2(P[..., 0] / a, (P[..., 2] - c) / b) / TAU, (y - .42) / .38 * .7, np.ones(P.shape[:-1])
        sg = np.where(C[..., 0] < 0, -1, 1); q = P * np.stack([sg, np.ones_like(sg), np.ones_like(sg)], -1).astype(F); s = (q - SHOULDER) @ D45; on = w < .75
        return U, np.where(on, .72 + .28 * np.clip(s / length, 0, 1), Vv), w
    return f
