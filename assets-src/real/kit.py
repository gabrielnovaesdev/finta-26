# The kit every place is built with: photographed materials, houses, towers, trees, mountains, lamps and haze. Game coordinates: x right, y up, z towards the camera.
import bpy, math, os, sys, random
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); PH = os.path.join(HERE, '..', '..', 'material-baixado', 'polyhaven'); F = np.float32; TAU = math.tau
R = random.Random(7); rnd = lambda a=0., b=1.: R.uniform(a, b); pick = lambda l: l[R.randrange(len(l))]
def lin(h):
    if not isinstance(h, str): return tuple(h)
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene
FAR, NEAR = bpy.data.collections.new('longe'), bpy.data.collections.new('perto')
for c in (FAR, NEAR): SC.collection.children.link(c)
WHERE = [NEAR]
def far(): WHERE[0] = FAR
def near(): WHERE[0] = NEAR
def put(o): WHERE[0].objects.link(o); return o
B3 = lambda p: (p[0], -p[2], p[1])

# ---- materials
def nodes(m): m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return t.nodes, t.links
def image(p, data): i = bpy.data.images.load(p, check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
MATS = {}
def surf(tex=None, scale=1., rough=None, metal=None, bump=.35, tint='#ffffff', wet=0., dirt=0., name=None, coat=0., grey=0.):
    # grey: the photo gives only light and dirt, times this; the colour comes from the paint
    k = name or f'{tex}{scale}{rough}{metal}{tint}{wet}{dirt}{grey}'
    if k in MATS: return MATS[k]
    m = MATS[k] = bpy.data.materials.new(k); N, L = nodes(m); o = N.new('ShaderNodeOutputMaterial'); s = N.new('ShaderNodeBsdfPrincipled'); L.new(s.outputs[0], o.inputs[0]); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'tom'; s.inputs['Coat Weight'].default_value = coat; s.inputs['Coat Roughness'].default_value = .1
    mul = lambda x, y: (lambda q: (setattr(q, 'data_type', 'RGBA'), setattr(q, 'blend_type', 'MULTIPLY'), q.inputs[0].__setattr__('default_value', 1), L.new(x, q.inputs[6]), L.new(y, q.inputs[7]) if hasattr(y, 'links') else q.inputs[7].__setattr__('default_value', (*y, 1)), q.outputs[2])[-1])(N.new('ShaderNodeMix'))
    base = mul(a.outputs[0], lin(tint)); s.inputs['Roughness'].default_value = .7 if rough is None else rough; s.inputs['Metallic'].default_value = metal or 0
    if tex:
        g = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / scale,) * 3; L.new(g.outputs['Object'], mp.inputs[0])
        def T(n, data):
            t = N.new('ShaderNodeTexImage'); t.image = image(os.path.join(PH, 'texturas', tex, n + '.jpg'), data); t.projection = 'BOX'; t.projection_blend = .15; L.new(mp.outputs[0], t.inputs[0]); return t.outputs[0]
        pic = T('cor', False)
        if grey: bw = N.new('ShaderNodeRGBToBW'); L.new(pic, bw.inputs[0]); up = N.new('ShaderNodeMath'); up.operation = 'MULTIPLY'; up.use_clamp = True; up.inputs[1].default_value = grey; L.new(bw.outputs[0], up.inputs[0]); pic = up.outputs[0]
        c = mul(pic, base); arm = N.new('ShaderNodeSeparateColor'); L.new(T('arm', True), arm.inputs[0])
        if rough is None: L.new(arm.outputs[1], s.inputs['Roughness'])
        if metal is None: L.new(arm.outputs[2], s.inputs['Metallic'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .03 * scale; L.new(T('alt', True), bp.inputs['Height']); L.new(bp.outputs[0], s.inputs['Normal'])
        base = c
    if dirt or wet:
        c = base; g = N.new('ShaderNodeTexCoord')
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .7; n.inputs['Detail'].default_value = 6; L.new(g.outputs['Object'], n.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .40; r.color_ramp.elements[1].position = .62; L.new(n.outputs[0], r.inputs[0])
        if dirt: x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = dirt; L.new(c, x.inputs[6]); L.new(r.outputs[0], x.inputs[7]); c = x.outputs[2]
        if wet: x = N.new('ShaderNodeMapRange'); x.inputs[3].default_value = .06; x.inputs[4].default_value = .75; L.new(r.outputs[0], x.inputs[0]); L.new(x.outputs[0], s.inputs['Roughness'])
        base = c
    L.new(base, s.inputs['Base Color']); return m
def lamp(gain=6., name=None):
    k = name or f'luz{gain}'
    if k in MATS: return MATS[k]
    m = MATS[k] = bpy.data.materials.new(k); N, L = nodes(m); o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); a = N.new('ShaderNodeAttribute'); a.attribute_name = 'tom'; e.inputs[1].default_value = gain; L.new(a.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0]); return m

# ---- geometry gathered by material, one object for each
class Pile:
    def __init__(s, m): s.m, s.v, s.f, s.c, s.k = m, [], [], [], 0
    def add(s, v, f, col): v = np.asarray(v, F); s.v.append(v); s.f += [[i + s.k for i in q] for q in f]; s.c += [lin(col)] * len(f); s.k += len(v)
    def done(s):
        if not s.k: return
        v = np.concatenate(s.v); me = bpy.data.meshes.new(s.m.name); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], s.f); at = me.color_attributes.new('tom', 'FLOAT_COLOR', 'CORNER'); n = np.array([len(q) for q in s.f]); at.data.foreach_set('color', np.repeat(np.array([(*c, 1) for c in s.c], F), n, 0).ravel()); me.materials.append(s.m); me.update(); return put(bpy.data.objects.new(s.m.name, me))
PILES = {}
def pile(m): return PILES.setdefault((m.name, WHERE[0].name), (Pile(m), WHERE[0]))[0]
def flush():
    for p, w in PILES.values(): old = WHERE[0]; WHERE[0] = w; p.done(); WHERE[0] = old
    PILES.clear()
CUBE = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
def turn(v, c, yaw): a = math.radians(yaw); x, z = v[:, 0] - c[0], v[:, 2] - c[2]; v[:, 0], v[:, 2] = c[0] + x * math.cos(a) + z * math.sin(a), c[2] - x * math.sin(a) + z * math.cos(a); return v
def box(m, x, y, z, w, h, d, col='#ffffff', yaw=0, about=None): # x, z centre; y base
    v = np.array([[x + i * w / 2, y + j * h, z + k * d / 2] for i in (-1, 1) for j in (0, 1) for k in (-1, 1)], F); v = turn(v, about or (x, 0, z), yaw) if yaw else v; pile(m).add(v, CUBE, col)
def quad(m, p, col='#ffffff'): pile(m).add(p, [list(range(len(p)))], col)
def tube(m, a, b, r0, r1=None, n=10, col='#ffffff', caps=True):
    a, b = np.array(a, F), np.array(b, F); t = b - a; t /= np.linalg.norm(t); u = np.cross(t, (0, 0, 1) if abs(t[2]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(t, u); k = np.arange(n) / n * TAU; ring = np.cos(k)[:, None] * u + np.sin(k)[:, None] * w; r1 = r0 if r1 is None else r1
    pile(m).add(np.concatenate([a + ring * r0, b + ring * r1]), [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + ([list(range(n))[::-1], [n + i for i in range(n)]] if caps else []), col)
def ball(m, x, y, z, r, col='#ffffff', n=12, sy=1):
    a, b = np.linspace(0, math.pi, n // 2 + 1), np.arange(n) / n * TAU; v = [[x + r * math.sin(i) * math.cos(j), y + sy * r * math.cos(i), z + r * math.sin(i) * math.sin(j)] for i in a for j in b]; pile(m).add(v, [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(n // 2) for j in range(n)], col)
def wire(m, a, b, sag, r=.012, col='#101014', n=14):
    p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t) for t in np.linspace(0, 1, n)]
    for u, v in zip(p, p[1:]): tube(m, u, v, r, n=5, col=col, caps=False)
    return p
def grid(m, X, Y, Z, col=None):
    h, w = X.shape; v = np.stack([X, Y, Z], -1).reshape(-1, 3); f = [[i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j] for i in range(h - 1) for j in range(w - 1)]; p = pile(m); p.v.append(v.astype(F)); p.f += [[a + p.k for a in q] for q in f]; c = np.ones((h, w, 3), F) if col is None else col; p.c += [tuple(map(float, c[i, j])) for i in range(h - 1) for j in range(w - 1)]; p.k += len(v)

# ---- light, haze and halos
def sun(col, e, dir, size=2.): l = bpy.data.lights.new('sol', 'SUN'); l.color = lin(col); l.energy = e; l.angle = math.radians(size); o = bpy.data.objects.new('sol', l); o.rotation_euler = Vector(B3([-c for c in dir])).to_track_quat('-Z', 'Y').to_euler(); SC.collection.objects.link(o)
def spot(p, to, col, w, size=.4, cone=60, blend=.6): l = bpy.data.lights.new('foco', 'SPOT'); l.color = lin(col); l.energy = w; l.shadow_soft_size = size; l.spot_size = math.radians(cone); l.spot_blend = blend; o = bpy.data.objects.new('foco', l); o.location = B3(p); o.rotation_euler = (Vector(B3(to)) - o.location).to_track_quat('-Z', 'Y').to_euler(); SC.collection.objects.link(o)
def bulb(p, col, w, size=.12): l = bpy.data.lights.new('l', 'POINT'); l.color = lin(col); l.energy = w; l.shadow_soft_size = size; o = bpy.data.objects.new('l', l); o.location = B3(p); SC.collection.objects.link(o)
def area(p, to, col, w, sx, sy=None): l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.color = lin(col); l.energy = w * 6; l.size = sx; l.size_y = sy or sx; o = bpy.data.objects.new('a', l); o.location = B3(p); o.rotation_euler = (Vector(B3(to)) - o.location).to_track_quat('-Z', 'Y').to_euler(); SC.collection.objects.link(o)
def veil(kind, col, k, noise=0.):  # a card of light that hides nothing: halo, beam or fog
    m = bpy.data.materials.new('veu'); N, L = nodes(m); o = N.new('ShaderNodeOutputMaterial'); ad = N.new('ShaderNodeAddShader' if kind != 'fog' else 'ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*lin(col), 1); uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; sep = N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0], sep.inputs[0])
    def M(op, a, b=None): q = N.new('ShaderNodeMath'); q.operation = op; q.use_clamp = op in ('SUBTRACT',); [L.new(x, q.inputs[i]) if hasattr(x, 'links') else q.inputs[i].__setattr__('default_value', x) for i, x in enumerate((a, b)) if x is not None]; return q.outputs[0]
    if kind == 'halo': ln = N.new('ShaderNodeVectorMath'); ln.operation = 'DISTANCE'; L.new(uv.outputs[0], ln.inputs[0]); ln.inputs[1].default_value = (.5, .5, 0); f = M('POWER', M('SUBTRACT', 1, M('MULTIPLY', ln.outputs['Value'], 2)), 3.2)
    elif kind == 'beam': across = M('SUBTRACT', 1, M('MULTIPLY', M('ABSOLUTE', M('ADD', sep.outputs[0], -.5)), 2)); f = M('MULTIPLY', M('POWER', across, 1.6), M('POWER', sep.outputs[1], 1.4))
    else: up = M('SUBTRACT', 1, sep.outputs[1]); f = M('MULTIPLY', M('POWER', up, 1.5), M('POWER', M('MULTIPLY', M('SUBTRACT', 1, M('MULTIPLY', M('ABSOLUTE', M('ADD', sep.outputs[0], -.5)), 1.7)), 1.6), .5))
    if noise: n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 5; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3, 1, 1); mp.inputs['Location'].default_value = (rnd(0, 9), 0, 0); L.new(uv.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0]); f = M('MULTIPLY', f, M('ADD', M('MULTIPLY', n.outputs[0], noise * 2), 1 - noise))
    if kind == 'fog': e.inputs[1].default_value = 1; L.new(M('MULTIPLY', f, k), ad.inputs[0]); L.new(tr.outputs[0], ad.inputs[1]); L.new(e.outputs[0], ad.inputs[2])
    else: L.new(M('MULTIPLY', f, k), e.inputs[1]); L.new(tr.outputs[0], ad.inputs[0]); L.new(e.outputs[0], ad.inputs[1])
    L.new(ad.outputs[0], o.inputs[0]); return m
def card(m, p):
    me = bpy.data.meshes.new('v'); me.from_pydata([B3(q) for q in p], [], [[0, 1, 2, 3]]); u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(m); o = put(bpy.data.objects.new('v', me)); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o
def halo(x, y, z, r, col, k=.8): card(veil('halo', col, k), [(x - r, y - r, z), (x + r, y - r, z), (x + r, y + r, z), (x - r, y + r, z)])
def beam(x, y, z, x2, y2, w0, w1, col, k=.10): card(veil('beam', col, k), [(x2 - w1, y2, z), (x2 + w1, y2, z), (x + w0, y, z), (x - w0, y, z)])
def fog(z, y0, y1, col, k, wide=60, noise=.5): card(veil('fog', col, k, noise), [(-wide, y0, z), (wide, y0, z), (wide, y1, z), (-wide, y1, z)])
def sky(stops, strength=1., clouds=None, stars=0., cloudk=.5, scale=2.2, sharp=.5):
    w = SC.world = bpy.data.worlds.new('w'); w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputWorld'); bg = N.new('ShaderNodeBackground'); L.new(bg.outputs[0], o.inputs[0]); bg.inputs[1].default_value = strength; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0]); r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    for i, (p, c) in enumerate(stops): q = e[i] if i < 2 else e.new(p); q.position = p; q.color = (*lin(c), 1)
    L.new(sp.outputs[2], r.inputs[0]); c = r.outputs[0]
    if clouds:
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 4.2); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .58; n.inputs['Distortion'].default_value = .35; L.new(tc.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs[0]); q = N.new('ShaderNodeValToRGB'); q.color_ramp.elements[0].position = sharp; q.color_ramp.elements[1].position = sharp + .26; L.new(n.outputs[0], q.inputs[0]); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[7].default_value = (*lin(clouds), 1); k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = cloudk; L.new(q.outputs[0], k.inputs[0]); L.new(k.outputs[0], x.inputs[0]); L.new(c, x.inputs[6]); c = x.outputs[2]
    if stars:
        v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 150; L.new(tc.outputs['Generated'], v.inputs[0]); q = N.new('ShaderNodeValToRGB'); q.color_ramp.elements[0].position = .0; q.color_ramp.elements[0].color = (1, 1, 1, 1); q.color_ramp.elements[1].position = .07; q.color_ramp.elements[1].color = (0, 0, 0, 1); L.new(v.outputs['Distance'], q.inputs[0]); wn = N.new('ShaderNodeMath'); wn.operation = 'POWER'; wn.inputs[1].default_value = 7; sc = N.new('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], sc.inputs[0]); L.new(sc.outputs[0], wn.inputs[0]); m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; m2.inputs[1].default_value = stars; L.new(wn.outputs[0], m2.inputs[0]); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'ADD'; L.new(m2.outputs[0], x.inputs[0]); L.new(c, x.inputs[6]); L.new(q.outputs[0], x.inputs[7]); c = x.outputs[2]
    L.new(c, bg.inputs[0])

# ---- things
WARM = ['#ffb765', '#ffc98a', '#ffd9a0', '#ffe3b8', '#ffad55']; COLD = ['#9fd8ff', '#cfe8ff', '#8fb8ff']
def window(x, y, z, w, h, lit, frame=None, glow=1.7, cross=True, bars=None):
    f = frame or surf(None, rough=.5, name='esquadria'); wood = pick(['#d8d2c6', '#4a3a30', '#5a6a6a', '#e4e0d8', '#6a4a34']) if frame is None else '#2a2624'; g = lamp(glow, f'janela{glow}') if lit else surf(None, rough=.06, metal=0, name='vidro'); y += .05
    for a, b, p, q in ((x - w / 2 - .035, y - .05, .07, h + .10), (x + w / 2 + .035, y - .05, .07, h + .10), (x, y - .07, w + .14, .07), (x, y + h, w + .14, .07)): box(f, a, b, z, p, q, .10, wood)
    box(surf('concrete_wall_008', 2), x, y - .13, z + .05, w + .26, .06, .18, '#b8b0a4')
    if lit: # a room behind the glass: curtains in folds, darker above, a lamp somewhere
        c = np.array(lin(pick(WARM if rnd() < .86 else COLD))); n, m = 10, 5; gap = pick([0, .22, .36, .5]); lampx = rnd(.2, .8)
        for a in range(n):
            u = (a + .5) / n; drawn = u < gap or u > 1 - gap; fold = .62 + .30 * math.sin(a * 2.3 + x * 5) if drawn else .34
            for b in range(m): v = (b + .5) / m; k = fold * (1.05 - .55 * v) + (0 if drawn else .75 * math.exp(-((u - lampx) ** 2 * 14 + (v - .55) ** 2 * 7))); X0, X1, Y0, Y1 = x - w / 2 + a * w / n, x - w / 2 + (a + 1) * w / n, y + b * h / m, y + (b + 1) * h / m; quad(g, [(X0, Y0, z - .01), (X1, Y0, z - .01), (X1, Y1, z - .01), (X0, Y1, z - .01)], tuple(np.clip(c * k * (np.array([1, .9, .8]) if drawn else 1), 0, 1)))
    else: quad(g, [(x - w / 2, y, z - .01), (x + w / 2, y, z - .01), (x + w / 2, y + h, z - .01), (x - w / 2, y + h, z - .01)], '#0a0d12')
    if cross: box(f, x, y, z + .02, .04, h, .05, wood); box(f, x, y + h * .62, z + .02, w, .035, .05, wood)
    if bars if bars is not None else rnd() < .28: [box(surf(None, rough=.5, metal=.6, name='ferro'), x - w / 2 + (k + .5) * w / 6, y - .02, z + .10, .018, h + .04, .018, '#22242a') for k in range(6)]
def garment(q, w, h, col): # what hangs on a line has the shape of what it is
    m = surf('cotton_jersey', .7, name=None); x, y, z = q; k = pick(['camisa', 'camisa', 'calca', 'toalha', 'short']); s = rnd(-.05, .05); P = lambda l: quad(m, [(x + a * w, y - b * h, z + .03 + s * b + .015 * math.sin(a * 9)) for a, b in l], col)
    if k == 'camisa': P([(-.30, .02), (-.12, 0), (0, .06), (.12, 0), (.30, .02), (.55, .24), (.42, .36), (.29, .24), (.31, .92), (-.29, .95), (-.29, .24), (-.42, .36), (-.55, .24)][::-1])
    elif k == 'calca': P([(-.26, 0), (.26, 0), (.29, 1.2), (.05, 1.22), (0, .36), (-.05, 1.2), (-.29, 1.18)][::-1])
    elif k == 'short': P([(-.28, 0), (.28, 0), (.36, .52), (.04, .54), (0, .28), (-.04, .52), (-.36, .5)][::-1])
    else: P([(-.42, 0), (.42, 0), (.43, .98), (.1, 1.02), (-.41, .97)][::-1])
PAINT = ['#d8b06a', '#7fa8a4', '#c8745a', '#8f9ec0', '#d8d0bc', '#a8bc8a', '#c898a0', '#5f8aa8', '#e0c890', '#b8604a']
def house(x, y, z, w, h, d, lit=.5, floors=1, rich=False):
    raw = rnd() < .30; m = surf('broken_brick_wall', 2.6, dirt=.5) if raw else surf('damaged_plaster', 3.2, dirt=.42); tone = pick(['#ffffff', '#e8d8cc', '#d8c8bc']) if raw else pick(PAINT); slab = surf('concrete_wall_008', 3, dirt=.4); iron = surf(None, rough=.5, metal=.6, name='ferro'); box(m, x, y, z, w, h, d, tone); fh = h / floors; front = z + d / 2
    if not raw and rnd() < .6: box(m, x, y, z + .01, w + .02, .55, d + .02, pick(['#6a5a50', '#8a4a3a', '#4a5a5a']))
    for i in range(floors + 1): box(slab, x, y + i * fh - .07, z, w + .16, .14, d + .16, '#a89f96')
    for s in (-1, 1): box(slab, x + s * (w / 2 - .06), y, front - .02, .16, h, .10, '#9a928a')
    if rnd() < .6: X = x + pick((-1, 1)) * (w / 2 - .28); tube(iron, (X, y, front + .06), (X, y + h, front + .06), .045, n=7, col=pick(['#c8c4b8', '#5a5a60', '#8a5a40']))
    for i in range(floors):
        n = max(1, int(w / 1.25)); balcony = floors > 1 and i > 0 and rnd() < .42
        if balcony: box(slab, x, y + i * fh - .02, front + .38, w * .92, .10, .8, '#a89f96'); [box(iron, x - w * .45 + k * w * .9 / 14, y + i * fh + .06, front + .75, .02, .55, .02, '#2a2c32') for k in range(15)]; box(iron, x, y + i * fh + .60, front + .75, w * .92, .035, .035, '#2a2c32'); BALCONY.append((x, y + i * fh + .08, front + .42, w * .8))
        for k in range(n):
            wx = x - w / 2 + (k + .5) * w / n + rnd(-.1, .1)
            if i == 0 and k == n // 2 and rnd() < .7:
                c = pick(['#3a6a8a', '#8a3a2c', '#4a6a4a', '#b8903a', '#d8d0c0']); q = surf(None, rough=.45, name='porta'); hd = min(1.55, fh * .74); box(q, wx, y + .02, front + .02, .66, hd, .07, c); [box(q, wx, y + .12 + r_ * hd * .31, front + .065, .46, hd * .24, .02, tuple(v * .7 for v in lin(c))) for r_ in range(3)]; box(slab, wx, y, front + .2, .9, .10, .4, '#9a928a')
                if rnd() < .7: ball(lamp(22, 'soleira'), wx + .5, y + hd + .12, front + .14, .055, '#ffd08a', 8); bulb((wx + .5, y + hd + .1, front + .34), '#ffb868', 34, .08); halo(wx + .5, y + hd + .12, front + .2, .7, '#ffb060', .5)
            elif rnd() < .88:
                ww = rnd(.58, .86); window(wx, y + i * fh + fh * .34, front + .02, ww, fh * .42, rnd() < lit)
                if rnd() < .16: box(surf(None, rough=.5, name='ar'), wx + .1, y + i * fh + fh * .10, front + .20, .52, .36, .34, '#c8c8c4'); box(surf(None, rough=.5, name='ar'), wx + .1, y + i * fh + fh * .10 + .05, front + .38, .30, .26, .02, '#3a3c40')
                elif rnd() < .2: box(surf(None, rough=.7, name='vaso'), wx, y + i * fh + fh * .30, front + .14, ww * .8, .13, .16, '#8a4a34'); leaves(wx, y + i * fh + fh * .30 + .2, front + .16, .2, 50, ('#4a7a3a', '#6a9a4a', '#c85a6a'), .06)
    top = y + h + .07
    if rnd() < .5: t = surf(None, rough=.45, name='caixa'); r = min(w, d) * .15; X, Z = x + rnd(-.25, .25) * w, z + rnd(-.1, .25) * d; tube(t, (X, top, Z), (X, top + r * 1.9, Z), r, r * .92, 28, '#2b6fa8'); tube(t, (X, top + r * 1.9, Z), (X, top + r * 2.2, Z), r * 1.04, r * .4, 28, '#2b6fa8'); [tube(t, (X, top + r * g_, Z), (X, top + r * (g_ + .06), Z), r * 1.02, r * 1.02, 28, '#235c8c') for g_ in (.5, 1.1)]
    elif rnd() < .6: c = surf('corrugated_iron_02', 2.2); quad(c, [(x - w * .56, top + .25, z + d * .56), (x + w * .56, top + .25, z + d * .56), (x + w * .56, top + .8, z - d * .5), (x - w * .56, top + .8, z - d * .5)], pick(['#c8beb4', '#a86a50', '#8a9aa0'])); box(m, x, top, z, w * .96, .3, d * .9, tone)
    else: [box(slab, x + s * (w / 2 - .1), top - .1, z + d / 2 - .1, .1, .7, .1, '#8a827a') for s in (-1, 1)]
    if rnd() < .5: X = x + rnd(-.3, .3) * w; tube(iron, (X, top, z), (X, top + 1.1, z), .018, n=5, col='#3a3a40'); [box(iron, X, top + .75 + i * .12, z, .5 - i * .1, .016, .016, '#3a3a40') for i in range(3)]
    if rnd() < .34: X = x + rnd(-.35, .35) * w; r = .3; a = np.linspace(0, TAU, 20, endpoint=False); Y = top + .5; tube(iron, (X, top - .1, front - .2), (X, Y, front - .2), .025, n=6, col='#6a6c72'); pile(iron).add([(X, Y, front - .16)] + [(X + r * math.cos(t), Y + .1 + r * .85 * math.sin(t), front + .02 + r * .4 * math.sin(t)) for t in a], [[0, 1 + i, 1 + (i + 1) % 20] for i in range(20)], '#c4c8cc')
BALCONY = []

# ---- people: posed once (plateia.py), repeated by the hundred; the party of a goal swaps every one of them
FOLK, LIVE = [], []
def person(x, y, z, yaw=0, s=1., who=None):
    if not FOLK:
        with bpy.data.libraries.load(os.path.join(HERE, '..', '..', 'material-baixado', 'trabalho', 'plateia.blend')) as (a, b): b.meshes = [n for n in a.meshes if n.startswith('g') and '_' in n]
        d = {m.name.split('.')[0]: m for m in b.meshes}; FOLK.extend((d[f'g{i}_0'], d[f'g{i}_1']) for i in range(len(d) // 2))
    k = R.randrange(len(FOLK)) if who is None else who; o = bpy.data.objects.new(f'p{len(LIVE)}', FOLK[k][0]); o.location = B3((x, y, z)); o.rotation_euler = (0, 0, math.radians(yaw + rnd(-16, 16))); o.scale = (s,) * 3; put(o); LIVE.append((o, k, rnd() < .86)); return o
def party(on):
    for o, k, glad in LIVE: o.data = FOLK[k][1 if on and glad else 0]; on and glad and rnd() < .4 and setattr(o, 'location', o.location + Vector((0, 0, rnd(.02, .14))))
def line(x0, x1, y, z, step=.62, skip=.12, deep=0., s=1.02): # a loose row of people
    x = x0
    while x < x1:
        if rnd() > skip: person(x, y, z + rnd(-deep, deep), 0, s * rnd(.93, 1.06))
        x += step * rnd(.72, 1.35)
def stand(arc, r, y, rows, a0, a1, rise=.34, deep=.62, full=.9, seat='#24406a', aisle=.22, step=.56, skip=lambda a: False): # rows of seats on a curve, with stairs, rails and who came
    conc, plast, rail = surf('concrete_wall_008', 3, dirt=.35), surf(None, rough=.38, name='cadeira'), surf(None, rough=.35, metal=.7, name='guarda')
    for i in range(rows):
        q, Y = r + i * deep, y + i * rise; n = int((a1 - a0) * q / step); 
        for a, b in zip(np.linspace(a0, a1, 40), np.linspace(a0, a1, 40)[1:]):
            if skip((a + b) / 2): continue
            (x0, z0), (x1, z1), (u0, v0), (u1, v1) = arc(a, q - .30), arc(b, q - .30), arc(a, q + deep - .30), arc(b, q + deep - .30); quad(conc, [(x0, Y, z0), (x1, Y, z1), (u1, Y, v1), (u0, Y, v0)], '#6a6e78'); quad(conc, [(x0, Y - rise, z0), (x1, Y - rise, z1), (x1, Y, z1), (x0, Y, z0)], '#565a64')
        for k in range(n):
            a = a0 + (k + .5) * (a1 - a0) / n; x, z = arc(a, q); yaw = -math.degrees(a)
            if skip(a): continue
            if abs(((a - a0) / aisle) % 1 - .5) < .055: box(conc, x, Y, z + .12, step * .98, rise * .5, .3, '#8a8e98', yaw); (i % 2 == 0) and tube(rail, (x, Y, z), (x, Y + .62, z), .018, n=6, col='#c8ccd4'); continue
            box(plast, x, Y + .16, z + .02, .42, .05, .36, seat, yaw); xb, zb = arc(a, q + .17); box(plast, xb, Y + .18, zb, .42, .38, .05, seat, yaw)
            if rnd() < full: person(x, Y - .12, z + .06, yaw, rnd(.94, 1.05))
    q = r - .5; pts = [arc(a, q) for a in np.linspace(a0, a1, 60)]
    for (x0, z0), (x1, z1), a in zip(pts, pts[1:], np.linspace(a0, a1, 60)):
        if not skip(a): [tube(rail, (x0, y + h_, z0), (x1, y + h_, z1), .02, n=6, col='#c8ccd4', caps=False) for h_ in (.30, .52)]; tube(rail, (x0, y - .2, z0), (x0, y + .52, z0), .02, n=6, col='#c8ccd4', caps=False)
def tower(x, z, w, h, d, col='#8088a0', lit=.3, cell=(.8, .9), y=0, glow=2.4, crown=None):
    m = surf('concrete_wall_008', 6, rough=.5, dirt=.3); box(m, x, y, z, w, h, d, col); nx, ny = max(1, int(w / cell[0])), max(1, int(h / cell[1])); W, H = w / nx, h / ny; g, dark = lamp(glow, f'torre{glow}'), surf(None, rough=.12, name='vidro'); warm = rnd() < .7
    for i in range(nx):
        for k in range(ny):
            on = rnd() < lit; X, Y = x - w / 2 + (i + .5) * W, y + (k + .5) * H; a, b = W * .34, H * .32; c = lin(pick(WARM if (rnd() < .8) == warm else COLD)); q = rnd(.2, 1) ** 1.5; quad(g if on else dark, [(X - a, Y - b, z + d / 2 + .03), (X + a, Y - b, z + d / 2 + .03), (X + a, Y + b, z + d / 2 + .03), (X - a, Y + b, z + d / 2 + .03)], tuple(v * q for v in c) if on else '#0a0e18')
    if crown: box(lamp(5, 'coroa'), x, y + h, z + d / 2, w * 1.01, .22, .1, crown)
    if rnd() < .5: tube(surf(None, rough=.5, name='ferro'), (x, y + h, z), (x, y + h + h * .16, z), .09, .03, 6, '#30343c'); ball(lamp(14, 'aviso'), x, y + h * 1.16, z, .16, '#ff2a1a', 8)
def pole(x, z, h=7., arm=True, light='#ffb060', watts=0, wires=True):
    m = surf('concrete_wall_008', 2, name=None); tube(m, (x, 0, z), (x, h, z), .13, .09, 10, '#8c857e')
    if wires: box(m, x, h - .7, z, 1.7, .10, .10, '#6a625a'); [ball(surf(None, rough=.2, name='isolador'), x + s, h - .55, z, .06, '#d8d0c0', 8) for s in (-.7, -.25, .25, .7)]
    if arm: tube(surf(None, rough=.4, name='ferro'), (x, h - 1.4, z), (x + (.9 if x < 0 else -.9), h - 1.0, z + .3), .035, n=6, col='#50545c'); X = x + (1.0 if x < 0 else -1.0); box(surf(None, rough=.4, name='ferro'), X, h - 1.06, z + .3, .5, .10, .2, '#50545c'); box(lamp(26, 'poste'), X, h - 1.10, z + .3, .36, .03, .14, light); halo(X, h - 1.1, z + .45, 1.5, light, .55); watts and spot((X, h - 1.15, z + .3), (X, 0, z + .8), light, watts, .15, 130)
def leaves(x, y, z, r, n, tones, size=.13, sy=.8, name='folha'):
    m = MATS.get(name) or surf(None, rough=.55, name=name); p = pile(m)
    for _ in range(n):
        a, b, q = rnd(0, TAU), math.acos(rnd(-1, 1)), r * (rnd(.25, 1) ** .4); c = np.array([x + q * math.sin(b) * math.cos(a), y + sy * q * math.cos(b), z + q * math.sin(b) * math.sin(a)]); u = np.array([rnd(-1, 1), rnd(-.6, .4), rnd(-1, 1)]); u /= np.linalg.norm(u); v = np.cross(u, [rnd(-1, 1), 1, rnd(-1, 1)]); v /= np.linalg.norm(v); s = size * rnd(.6, 1.3); k = .55 + .45 * (math.cos(b) * .5 + .5); p.add([c - u * s, c + v * s * .38, c + u * s, c - v * s * .38], [[0, 1, 2, 3]], tuple(w * k for w in lin(pick(tones))))
def tree(x, z, h, tones=('#3f6a34', '#2f5628', '#567a3a'), spread=.42, n=2600, y=0):
    t = surf('brown_leather', 1.2, rough=.9, bump=.8, tint='#7a6250'); top = (x + rnd(-.2, .2), y + h * .52, z); tube(t, (x, y, z), top, h * .035, h * .022, 9)
    for i in range(7): a = i / 7 * TAU + rnd(0, .6); e = (x + math.cos(a) * h * spread * rnd(.4, .85), y + h * rnd(.62, .9), z + math.sin(a) * h * spread * .6); tube(t, top, e, h * .014, h * .006, 6); leaves(*e, h * .21, n // 7, tones, h * .026)
    leaves(x, y + h * .84, z, h * .26, n // 4, tones, h * .026)
def palm(x, z, h, lean=.6, y=0, tones=('#4a7a3a', '#39652f', '#6a8a42')):
    t = surf('brown_leather', .8, rough=.9, bump=1, tint='#8a705a'); p = [(x + lean * (i / 9) ** 2, y + h * i / 9, z) for i in range(10)]; [tube(t, a, b, .13 - .006 * i, .125 - .006 * i, 9, caps=False) for i, (a, b) in enumerate(zip(p, p[1:]))]; c = np.array(p[-1]); m = MATS.get('palma') or surf(None, rough=.45, name='palma'); P = pile(m)
    for i in range(17):
        a, up, L = i / 17 * TAU + rnd(-.15, .15), rnd(.1, 1.0), h * rnd(.30, .40); d = np.array([math.cos(a), 0, math.sin(a)]); q = [c + d * L * t * (1 - .12 * t) + np.array([0, L * (up * t - (.9 + up * .6) * t * t), 0]) for t in np.linspace(0, 1, 26)]; col = pick(tones)
        for k in range(1, 26):
            f = q[k] - q[k - 1]; f = f / np.linalg.norm(f); s = np.cross(f, [0, 1, 0]); s /= max(np.linalg.norm(s), 1e-6); l = L * .30 * math.sin(math.pi * min(1, k / 26 * .86 + .12)) 
            for g in (-1, 1): e = q[k] + s * g * l + f * l * .55 - np.array([0, l * .42, 0]); P.add([q[k] - f * .022, q[k] + f * .022, e], [[0, 1, 2]], col)
def noise2(n, m, octs=6, s=3, seed=1):
    g = np.random.default_rng(seed); out = np.zeros((n, m))
    for o in range(octs):
        k = s * 2 ** o; a = g.random((k + 2, k + 2)); y, x = np.linspace(0, k, n, endpoint=False), np.linspace(0, k, m, endpoint=False); i, j = y.astype(int), x.astype(int); u, v = (y - i)[:, None], (x - j)[None]; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); q = lambda di, dj: a[np.ix_(i + di, j + dj)]; out += (q(0, 0) * (1 - u) * (1 - v) + q(1, 0) * u * (1 - v) + q(0, 1) * (1 - u) * v + q(1, 1) * u * v - .5) * .5 ** o
    return out
def ridge(z, x0, x1, base, height, depth, col, seed=1, snow=None, mat=None, shape=None, n=(90, 320)):
    N_ = 1 - np.abs(noise2(*n, 7, 3, seed)) * 2.2; v = np.linspace(0, 1, n[0])[:, None]; u = np.linspace(0, 1, n[1])[None]; env = np.sin(np.clip(v * 1.25, 0, 1) * math.pi * .5) ** 1.1; H = base + height * env * np.clip(N_, 0, 2) * (shape(u) if shape else 1); X = np.repeat(x0 + (x1 - x0) * u, n[0], 0); Z = np.repeat(z - depth * v, n[1], 1); c = np.ones((*n, 3), F) * np.array(lin(col), F)
    if snow: gy = np.abs(np.gradient(H, axis=1)) / ((x1 - x0) / n[1]); k = np.clip((H - snow[0]) / snow[1], 0, 1) * np.clip(1.5 - gy * .75, 0, 1); c = c * (1 - k[..., None]) + np.array(lin('#e8f0fa'), F) * k[..., None]
    grid(mat or surf('aerial_grass_rock', 26, rough=.9, bump=.6), X, H, Z, c)
OBJS = {}
def thing(name, x, y, z, h, yaw=0): # a photographed object, scaled to a height
    if name not in OBJS:
        old = set(bpy.data.objects); d = os.path.join(PH, 'objetos', name); bpy.ops.import_scene.gltf(filepath=os.path.join(d, [f for f in os.listdir(d) if f.endswith('.gltf')][0])); new = [o for o in bpy.data.objects if o not in old]; OBJS[name] = [o for o in new if o.type == 'MESH']; bpy.context.view_layer.update()
        for o in OBJS[name]: o['mw'] = [c for r in o.matrix_world for c in r]
        for o in new: [c.objects.unlink(o) for c in list(o.users_collection)]
    from mathutils import Matrix
    ms = OBJS[name]; W_ = [Matrix([o['mw'][i * 4:i * 4 + 4] for i in range(4)]) for o in ms]; P = np.array([(w @ Vector(c))[:] for o, w in zip(ms, W_) for c in o.bound_box]); lo, hi = P.min(0), P.max(0); s = h / (hi[2] - lo[2]); base = Matrix.Translation(B3((x, y, z))) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Scale(s, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
    for o, w in zip(ms, W_): c = bpy.data.objects.new(name, o.data); c.matrix_world = base @ w; put(c)

# ---- camera of the match and the two pictures
EYE, SPAN, TOP, BOTTOM = (0, 2.15, 17), 7.7, 5.75, -.95
def frame(eye, span, top, bottom): global EYE, SPAN, TOP, BOTTOM; EYE, SPAN, TOP, BOTTOM = eye, span, top, bottom
def shoot(out, name, width=2048, samples=48, layers=(0, 1, 2), exposure=0., blur=0.):
    flush(); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); SC.collection.objects.link(cam); SC.camera = cam; cam.location = B3(EYE); cam.rotation_euler = (math.pi / 2, 0, 0); c = cam.data; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.lens = 36 * EYE[2] / (2 * SPAN); c.shift_y = ((TOP + BOTTOM) / 2 - EYE[1]) / (2 * SPAN); c.dof.use_dof = blur > 0; c.dof.focus_distance = 17; c.dof.aperture_fstop = blur or 1; c.clip_start = .5; c.clip_end = 600
    r = SC.render; r.resolution_x = width; r.resolution_y = round(width * (TOP - BOTTOM) / (2 * SPAN)); r.engine = 'CYCLES'; r.image_settings.file_format = 'PNG'; SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - Medium High Contrast'; SC.view_settings.exposure = exposure; k = SC.cycles; k.samples = samples; k.use_denoising = True; k.denoiser = 'OPENIMAGEDENOISE'; k.max_bounces = 5; k.diffuse_bounces = 2; k.glossy_bounces = 3; k.transparent_max_bounces = 24; k.sample_clamp_indirect = 3; k.use_adaptive_sampling = True; k.adaptive_threshold = .03; r.use_persistent_data = False; k.use_auto_tile = True; k.tile_size = 512
    pr = bpy.context.preferences.addons['cycles'].preferences
    for t in (() if os.environ.get('FOMINHA_CPU') else ('CUDA', 'OPTIX')):
        try: pr.compute_device_type = t; pr.get_devices(); [setattr(d, 'use', d.type == t) for d in pr.devices]; k.device = 'GPU'; k.denoising_use_gpu = True; break
        except Exception as e: print('sem', t, e)
    for i in layers:
        if i == 2:
            if not LIVE: continue
            party(True)
        for col, on in ((FAR, i == 0), (NEAR, i > 0)):
            for o in col.all_objects: o.visible_camera = on
        r.film_transparent = i > 0; r.image_settings.color_mode = 'RGBA' if i else 'RGB'; r.filepath = os.path.join(out, f'{name}_{i}.png'); bpy.ops.render.render(write_still=True); print('FOTO', name, i)
