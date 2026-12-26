# The lettering of the game, drawn here from nothing: the flat brush of a Brazilian sign painter ("abridor de letras").
# Every letter is a skeleton walked by a brush that is wide on the way down and thin across, with ends that open.
# Two hands per letter: capitals and small letters are the same shapes painted twice, and neighbours alternate.
# python tools/letreiro.py   ->  public/fontes/fominha-letreiro.woff2
import math, random, sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
CAP, V, H, L = 720, 78, 53, 84   # height, half width of a downstroke, half width of a cross stroke, first stem
TOP, LOW, MID = CAP - H, H, 372
def trail(nodes, closed=False):
    pts, n = [], len(nodes)
    for i, node in enumerate(nodes):
        x, y, r = (*node, 0)[:3]
        if not closed and i in (0, n - 1) or not r: pts.append((x, y)); continue
        a, b = nodes[i - 1], nodes[(i + 1) % n]; u, v = (a[0] - x, a[1] - y), (b[0] - x, b[1] - y); lu, lv = math.hypot(*u), math.hypot(*v); d = min(r, lu * .5 if len(a) > 2 and a[2] else lu, lv * .5 if len(b) > 2 and b[2] else lv)
        p, q = (x + u[0] / lu * d, y + u[1] / lu * d), (x + v[0] / lv * d, y + v[1] / lv * d); k = .60  # rounder than a circle would be: a sign painter's corner
        c1, c2 = (p[0] + (x - p[0]) * k, p[1] + (y - p[1]) * k), (q[0] + (x - q[0]) * k, q[1] + (y - q[1]) * k)
        for t in [j / 8 for j in range(9)]: s = 1 - t; pts.append((s**3 * p[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t**3 * q[0], s**3 * p[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t**3 * q[1]))
    out = [pts[0]]
    for p in pts[1:]:
        if math.dist(p, out[-1]) > .5: out.append(p)
    if closed and math.dist(out[0], out[-1]) < .5: out.pop()
    fine = []  # long straights get points of their own, so the ends can open and the hand can shake
    for i, p in enumerate(out):
        q = out[(i + 1) % len(out)]; fine.append(p)
        if not closed and i == len(out) - 1: break
        m = int(math.dist(p, q) // 62)
        for j in range(1, m + 1): fine.append((p[0] + (q[0] - p[0]) * j / (m + 1), p[1] + (q[1] - p[1]) * j / (m + 1)))
    return fine
def brush(nodes, closed=False, flare=(.17, .17), v=V, h=H, cut=('', '')):
    p = trail(nodes, closed); n = len(p); s = [0.0]
    for i in range(1, n): s.append(s[-1] + math.dist(p[i], p[i - 1]))
    left, right, total = [], [], s[-1]
    for i, (x, y) in enumerate(p):
        a, b = (p[i - 1], p[(i + 1) % n]) if closed else (p[max(0, i - 1)], p[min(n - 1, i + 1)]); tx, ty = b[0] - a[0], b[1] - a[1]; k = math.hypot(tx, ty) or 1; nx, ny = -ty / k, tx / k; w = math.hypot(v * nx, h * ny)
        if not closed:
            reach = min(190, total * .5); w *= 1 + flare[0] * max(0, 1 - s[i] / reach) ** 2 + flare[1] * max(0, 1 - (total - s[i]) / reach) ** 2
            e = cut[0] if i == 0 else cut[1] if i == n - 1 else ''
            if e == 'h' and abs(nx) > .2: q = w / abs(nx) * (1 if nx > 0 else -1); left.append((x + q, y)); right.append((x - q, y)); continue
        left.append((x + nx * w, y + ny * w)); right.append((x - nx * w, y - ny * w))
    return [left, right[::-1]] if closed else [left + right[::-1]]
def ring(x0, x1, y0, y1, r, **o): return brush([(x0, (y0 + y1) / 2), (x0, y1, r), (x1, y1, r), (x1, y0, r), (x0, y0, r)], True, **o)
def dot(x, y, a=84, b=78): return [[(x - a, y - b * .8), (x - a * .9, y + b), (x + a, y + b * .86), (x + a * .92, y - b)]]
stem = lambda x, y0=0, y1=CAP, **o: brush([(x, y0), (x, y1)], cut=('h', 'h'), **o)
bar = lambda x0, x1, y, **o: brush([(x0, y), (x1, y)], flare=(0, .34), **o)
slope = lambda x0, y0, x1, y1, **o: brush([(x0, y0), (x1, y1)], cut=('h', 'h'), **o)
def shapes():
    G = {}; w = 268; R = L + w
    def put(c, adv, *parts): G[c] = (adv, [k for q in parts for k in q])
    put('A', R + L, brush([(L, 0), (L, TOP, 150), (R, TOP, 150), (R, 0)], cut=('h', 'h')), brush([(L, 262), (R, 262)], flare=(0, 0)))
    put('B', R + L - 6, stem(L), brush([(L, TOP), (R - 20, TOP, 128), (R - 20, MID + 14, 118), (L, MID + 14)], flare=(0, 0)), brush([(L, MID + 14), (R, MID + 14, 128), (R, LOW, 140), (L, LOW)], flare=(0, 0)))
    put('C', R + L - 14, brush([(R, 468), (R, TOP, 140), (L, TOP, 160), (L, LOW, 160), (R, LOW, 140), (R, 252)], cut=('h', 'h')))
    put('D', R + L, stem(L), brush([(L, TOP), (R, TOP, 186), (R, LOW, 186), (L, LOW)], flare=(0, 0)))
    put('E', R + 44, stem(L), bar(L, R + 16, TOP), bar(L, R - 26, MID), bar(L, R + 22, LOW))
    put('F', R + 30, stem(L), bar(L, R + 16, TOP), bar(L, R - 22, MID - 12))
    put('G', R + L, brush([(R, 486), (R, TOP, 140), (L, TOP, 160), (L, LOW, 160), (R, LOW, 150), (R, 384)], cut=('h', '')), brush([(R + 40, 334), (R - 116, 334)], flare=(0, .2)))
    put('H', R + L + 6, stem(L), stem(R + 6), brush([(L, MID), (R + 6, MID)], flare=(0, 0)))
    put('I', L * 2, stem(L))
    put('J', R + L - 60, brush([(L - 6, 214), (L - 6, LOW, 140), (R - 60, LOW, 150), (R - 60, CAP)], cut=('h', 'h')))
    put('K', R + 82, stem(L), slope(L + 34, 300, R - 4, CAP, flare=(0, .14)), slope(L + 108, 420, R + 12, 0, flare=(0, .14)))
    put('L', R + 14, stem(L), bar(L, R + 4, LOW))
    put('M', L * 2 + 392, stem(L), stem(L + 392), slope(L - 4, CAP, L + 200, 190, flare=(0, 0), v=70), slope(L + 396, CAP, L + 192, 190, flare=(0, 0), v=70))
    put('N', R + L + 22, stem(L), stem(R + 22), slope(L - 6, CAP, R + 28, 0, flare=(0, 0), v=72))
    put('O', R + L, ring(L, R, LOW, TOP, 168))
    put('P', R + L - 22, stem(L), brush([(L, TOP), (R, TOP, 150), (R, 306, 150), (L, 306)], flare=(0, 0)))
    put('Q', R + L, ring(L, R, LOW, TOP, 168), slope(R - 96, 196, R + 42, -74, flare=(0, .3), v=66))
    put('R', R + L - 2, stem(L), brush([(L, TOP), (R - 4, TOP, 150), (R - 4, 330, 150), (L, 330)], flare=(0, 0)), slope(L + 128, 340, R + 14, 0, flare=(0, .16)))
    put('S', R + L - 12, brush([(R - 8, 512), (R - 8, TOP, 136), (L, TOP, 146), (L, MID + 6, 140), (R, MID + 6, 140), (R, LOW, 146), (L - 4, LOW, 136), (L - 4, 212)], cut=('h', 'h')))
    put('T', 420, stem(210), brush([(14, TOP), (406, TOP)], flare=(.34, .34)))
    put('U', R + L + 4, brush([(L, CAP), (L, LOW, 166), (R + 4, LOW, 166), (R + 4, CAP)], cut=('h', 'h')))
    put('V', 456, slope(76, CAP, 228, 0, flare=(.14, 0)), slope(380, CAP, 228, 0, flare=(.14, 0)))
    put('W', 664, slope(74, CAP, 190, 0, flare=(.14, 0), v=70), slope(332, 640, 190, 0, flare=(0, 0), v=62), slope(332, 640, 474, 0, flare=(0, 0), v=62), slope(590, CAP, 474, 0, flare=(.14, 0), v=70))
    put('X', 456, slope(78, CAP, 378, 0), slope(378, CAP, 78, 0))
    put('Y', 446, slope(74, CAP, 223, 300, flare=(.14, 0)), slope(372, CAP, 223, 300, flare=(.14, 0)), stem(223, 0, 380))
    put('Z', 420, brush([(36, TOP), (384, TOP)], flare=(.26, 0)), brush([(30, LOW), (398, LOW)], flare=(0, .26)), slope(322, CAP - 24, 96, 24, flare=(0, 0)))
    n = 246; N = L + n; D = N + L  # figures share one width, so the clock does not dance
    put('0', D, ring(L, N, LOW, TOP, 158)); put('1', D, stem(L + 142), slope(L + 128, CAP - 6, L + 8, 520, flare=(0, .2), v=66), brush([(L + 12, LOW), (N + 26, LOW)], flare=(.2, .2)))
    put('2', D, brush([(L - 2, 516), (L - 2, TOP, 136), (N, TOP, 146), (N, 398, 170), (L + 6, 128, 40), (L + 6, 60)], flare=(.17, 0), cut=('h', '')), bar(L - 66, N + 60, LOW))
    put('3', D, brush([(L - 2, 540), (L - 2, TOP, 134), (N - 8, TOP, 140), (N - 8, MID + 14, 116), (L + 62, MID + 14)], flare=(.17, .1), cut=('h', '')), brush([(L + 62, MID + 14), (N, MID + 14, 122), (N, LOW, 146), (L - 4, LOW, 136), (L - 4, 196)], flare=(0, .17), cut=('', 'h')))
    put('4', D, stem(N - 14, 0, 540, flare=(.17, .05)), slope(L + 62, CAP, L - 10, 212, flare=(.17, 0)), brush([(L - 60, 206), (N + 68, 206)], flare=(0, .2)))
    put('5', D, bar(L - 40, N + 30, TOP), stem(L - 2, 368, CAP, flare=(0, 0)), brush([(L - 2, 424), (N, 424, 150), (N, LOW, 152), (L - 6, LOW, 136), (L - 6, 200)], flare=(0, .17), cut=('', 'h')))
    put('6', D, brush([(N - 4, 540), (N - 4, TOP, 134), (L, TOP, 156), (L, LOW, 156), (N, LOW, 146), (N, 420, 146), (L, 420)], flare=(.17, 0), cut=('h', '')))
    put('7', D, brush([(L - 58, TOP), (N + 40, TOP)], flare=(.3, 0)), slope(N + 6, CAP - 20, L + 74, 0, flare=(0, .1)))
    put('8', D, ring(L + 8, N - 8, MID + 8, TOP, 124), ring(L, N, LOW, MID + 8, 134))
    put('9', D, brush([(L + 4, 180), (L + 4, LOW, 134), (N, LOW, 156), (N, TOP, 156), (L, TOP, 146), (L, 300, 146), (N, 300)], flare=(.17, 0), cut=('h', '')))
    put('.', 190, dot(95, 78)); put(',', 190, dot(95, 78), slope(122, 60, 60, -116, flare=(0, 0), v=44)); put(':', 190, dot(95, 128), dot(95, 470)); put(';', 190, dot(95, 470), dot(95, 128), slope(122, 110, 60, -66, flare=(0, 0), v=44))
    put('!', 200, brush([(100, 226), (100, CAP)], flare=(-.2, .3), cut=('h', 'h')), dot(100, 78)); put('¡', 200, brush([(100, 494), (100, 0)], flare=(-.2, .3), cut=('h', 'h')), dot(100, 642))
    put('?', 400, brush([(76, 516), (76, TOP, 130), (316, TOP, 140), (316, 386, 130), (196, 386, 60), (196, 220)], cut=('h', 'h')), dot(196, 78)); put('¿', 400, brush([(324, 204), (324, LOW, 130), (84, LOW, 140), (84, 334, 130), (204, 334, 60), (204, 500)], cut=('h', 'h')), dot(204, 642))
    put('-', 300, brush([(40, 330), (260, 330)], flare=(.2, .2))); put('–', 380, brush([(40, 330), (340, 330)], flare=(.2, .2))); put('+', 420, brush([(40, 350), (380, 350)], flare=(.1, .1)), stem(210, 170, 530, v=62)); put('/', 360, slope(300, CAP + 30, 60, -30, v=56, flare=(0, 0)))
    put("'", 160, slope(92, CAP, 66, 500, v=48, flare=(.3, 0))); put('’', 160, slope(100, CAP, 58, 500, v=48, flare=(.3, 0))); put('‘', 160, slope(100, CAP, 58, 500, v=48, flare=(0, .3))); put('"', 290, slope(92, CAP, 66, 500, v=48, flare=(.3, 0)), slope(222, CAP, 196, 500, v=48, flare=(.3, 0))); put('”', 290, slope(100, CAP, 58, 500, v=48, flare=(.3, 0)), slope(230, CAP, 188, 500, v=48, flare=(.3, 0))); put('“', 290, slope(100, CAP, 58, 500, v=48, flare=(0, .3)), slope(230, CAP, 188, 500, v=48, flare=(0, .3)))
    put('(', 250, brush([(214, CAP + 30), (84, TOP, 190), (84, LOW, 190), (214, -30)], v=60, flare=(0, 0))); put(')', 250, brush([(36, CAP + 30), (166, TOP, 190), (166, LOW, 190), (36, -30)], v=60, flare=(0, 0)))
    put('×', 400, brush([(76, 180), (324, 500)], v=58), brush([(76, 500), (324, 180)], v=58)); put('·', 190, dot(95, 330)); put('%', 640, ring(70, 210, 420, TOP, 90, v=52, h=44), ring(430, 570, LOW, 300, 90, v=52, h=44), slope(500, CAP, 140, 0, v=46, flare=(0, 0)))
    put('º', 300, ring(74, 226, 430, TOP, 84, v=50, h=42)); put('ª', 300, ring(74, 226, 430, TOP, 84, v=50, h=42), brush([(226, 400), (226, CAP)], v=46, flare=(0, 0)))
    star = [(330 + math.sin(i * math.pi / 5) * (340 if i % 2 == 0 else 150), 350 + math.cos(i * math.pi / 5) * (340 if i % 2 == 0 else 150)) for i in range(10)]; put('★', 660, [star])
    put('✓', 520, brush([(70, 330), (200, 120)], v=64, h=60), brush([(180, 120), (460, 640)], v=66, h=60)); put(' ', 190)
    return G
MARK = {'acute': lambda x: slope(x + 66, 950, x - 46, 772, v=54, flare=(.2, 0)), 'grave': lambda x: slope(x - 66, 950, x + 46, 772, v=54, flare=(.2, 0)), 'circ': lambda x: slope(x, 946, x - 112, 772, v=46, flare=(0, 0)) + slope(x, 946, x + 112, 772, v=46, flare=(0, 0)), 'tilde': lambda x: brush([(x - 138, 794), (x - 96, 902, 60), (x, 850, 60), (x + 96, 800, 60), (x + 138, 916)], v=44, h=44, flare=(0, 0)), 'uml': lambda x: dot(x - 92, 860, 62, 62) + dot(x + 92, 860, 62, 62)}
JOIN = {'Á': 'A acute', 'À': 'A grave', 'Â': 'A circ', 'Ã': 'A tilde', 'Ä': 'A uml', 'É': 'E acute', 'È': 'E grave', 'Ê': 'E circ', 'Ë': 'E uml', 'Í': 'I acute', 'Ì': 'I grave', 'Î': 'I circ', 'Ï': 'I uml', 'Ó': 'O acute', 'Ò': 'O grave', 'Ô': 'O circ', 'Õ': 'O tilde', 'Ö': 'O uml', 'Ú': 'U acute', 'Ù': 'U grave', 'Û': 'U circ', 'Ü': 'U uml', 'Ñ': 'N tilde'}
def main(out):
    G = shapes()
    for c, how in JOIN.items(): b, m = how.split(); adv, parts = G[b]; mid = adv / 2 + (8 if b == 'E' else 0); G[c] = (adv, parts + MARK[m](mid))
    adv, parts = G['C']; G['Ç'] = (adv, parts + brush([(adv / 2 + 6, 40), (adv / 2 + 6, -60, 20), (adv / 2 + 74, -96, 50), (adv / 2 + 30, -196, 50), (adv / 2 - 66, -186)], v=40, h=36, flare=(0, 0)))
    area = lambda k: sum(k[i - 1][0] * k[i][1] - k[i][0] * k[i - 1][1] for i in range(len(k)))
    order, cmap, glyf, metric = ['.notdef'], {}, {}, {}
    def draw(name, adv, parts, seed, shake):
        r = random.Random(seed); lean, lift, a, b = r.uniform(-.011, .011) * shake, r.uniform(-7, 7) * shake, r.uniform(0, 9), r.uniform(0, 9); pen = TTGlyphPen(None)
        for k in parts:
            if len(k) == 0: continue
            pts = [(x + lean * y + 3.4 * shake * math.sin(y * .011 + a + x * .004), y + lift + 3.2 * shake * math.sin(x * .013 + b)) for x, y in k]; pts = [(round(x + 22), round(y)) for x, y in pts]; pen.moveTo(pts[0]); [pen.lineTo(q) for q in pts[1:]]; pen.closePath()
        glyf[name] = pen.glyph(); metric[name] = (round(adv + 44), 0); order.append(name)
    # Outer lines run one way and holes the other. Plain strokes must all run like the outer ones, or two crossing strokes would cut each other.
    def tidy(parts):
        out, skip = [], False
        for i, k in enumerate(parts):
            if skip: skip = False; continue
            nxt = parts[i + 1] if i + 1 < len(parts) else None
            if getattr(k, 'pair', False): pass
            out.append(k if area(k) < 0 else k[::-1])
        return out
    low, up = [], []
    for i, (c, (adv, parts)) in enumerate(G.items()):
        rings = [k for k in parts]; fixed = []; j = 0
        while j < len(rings):
            k = rings[j]; hole = rings[j + 1] if j + 1 < len(rings) else None
            if hole and holds(k, hole): big, small = (k, hole) if abs(area(k)) > abs(area(hole)) else (hole, k); fixed += [big if area(big) < 0 else big[::-1], small if area(small) > 0 else small[::-1]]; j += 2; continue
            fixed.append(k if area(k) < 0 else k[::-1]); j += 1
        name = 'u%04X' % ord(c); draw(name, adv, fixed, i * 7 + 1, .8); cmap[ord(c)] = name
        if c.lower() != c and len(c.lower()) == 1: name2 = 'u%04X' % ord(c.lower()); draw(name2, adv, fixed, i * 7 + 4, 1.15); cmap[ord(c.lower())] = name2; up.append(name); low.append(name2)
    cmap[0xA0] = cmap[32]; pen = TTGlyphPen(None); glyf['.notdef'] = pen.glyph(); metric['.notdef'] = (300, 0)
    f = FontBuilder(1000, isTTF=True); f.setupGlyphOrder(order); f.setupCharacterMap(cmap); f.setupGlyf(glyf); f.setupHorizontalMetrics({k: (a, f.font['glyf'][k].xMin if hasattr(f.font['glyf'][k], 'xMin') else 0) for k, (a, _) in metric.items()}); f.setupHorizontalHeader(ascent=900, descent=-160)
    f.setupNameTable({'familyName': 'Fominha Letreiro', 'styleName': 'Regular', 'copyright': 'Desenhada para o jogo Fominha por Gabriel Novaes'}); f.setupOS2(sTypoAscender=900, sTypoDescender=-160, sTypoLineGap=0, usWinAscent=980, usWinDescent=210, sCapHeight=CAP, sxHeight=CAP); f.setupPost()
    kern = {('A', 'V'): -34, ('V', 'A'): -34, ('A', 'T'): -26, ('T', 'A'): -44, ('L', 'T'): -58, ('L', 'V'): -50, ('L', 'Y'): -56, ('P', 'A'): -30, ('F', 'A'): -30, ('R', 'T'): -14, ('T', 'O'): -14, ('Y', 'A'): -36, ('A', 'Y'): -30, ('L', 'O'): -16, ('K', 'O'): -14, ('R', 'V'): -14}
    g = lambda c: 'u%04X' % ord(c); same = lambda c: [c, c.lower()]
    fea = 'feature kern {' + ''.join(f'pos {g(x)} {g(y)} {k};' for (a, b), k in kern.items() for x in same(a) for y in same(b)) + '} kern;\n@low = [' + ' '.join(low) + ']; @up = [' + ' '.join(up) + "];\nfeature calt { sub @low @low' by @up; } calt;"
    addOpenTypeFeaturesFromString(f.font, fea); f.font.flavor = 'woff2'; f.save(out)
def holds(a, b):
    f = lambda k: (min(x for x, _ in k), max(x for x, _ in k), min(y for _, y in k), max(y for _, y in k)); p, q = f(a), f(b); big, small = (p, q) if p[1] - p[0] > q[1] - q[0] else (q, p)
    return len(a) == len(b) and big[0] < small[0] and big[1] > small[1] and big[2] < small[2] and big[3] > small[3]
if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else 'public/fontes/fominha-letreiro.woff2')
