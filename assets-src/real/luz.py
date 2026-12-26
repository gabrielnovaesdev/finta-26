# Studio look of the assembled athlete: luz.py -- <work> <out.png> <views> [res]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
a = sys.argv[sys.argv.index('--') + 2:]; out, zoom = a[0], a[1]; AB = os.path.join(WORK, '..', 'aberto'); PH = os.path.join(WORK, '..', 'polyhaven')
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, 'atleta.blend')); sc = bpy.context.scene
def img(p, data=False): i = bpy.data.images.load(p, check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
def mat(name, col=None, rough=.6, tex=None, nor=None, alpha=False, sss=0, metal=0, coat=0, scale=None, nk=1, tint=None):
    m = bpy.data.materials.get(name)
    if not m: return
    m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); s = N.new('ShaderNodeBsdfPrincipled'); L.new(s.outputs[0], o.inputs[0]); s.inputs['Roughness'].default_value = rough; s.inputs['Metallic'].default_value = metal; s.inputs['Coat Weight'].default_value = coat
    if col: s.inputs['Base Color'].default_value = (*col, 1)
    def tx(p, data): t = N.new('ShaderNodeTexImage'); t.image = img(p, data); u = N.new('ShaderNodeUVMap'); u.uv_map = 'UVMap'; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale or 1,) * 3; L.new(u.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], t.inputs[0]); return t
    if tex:
        t = tx(tex, False); c = t.outputs[0]
        if tint: x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L.new(c, x.inputs[6]); x.inputs[7].default_value = (*tint, 1); c = x.outputs[2]
        L.new(c, s.inputs['Base Color']);
        if alpha: L.new(t.outputs[1], s.inputs['Alpha'])
    if nor: t = tx(nor, True); n = N.new('ShaderNodeNormalMap'); n.uv_map = 'UVMap'; n.inputs[0].default_value = nk; L.new(t.outputs[0], n.inputs['Color']); L.new(n.outputs[0], s.inputs['Normal'])
    if sss: s.inputs['Subsurface Weight'].default_value = sss; s.inputs['Subsurface Radius'].default_value = (.012, .004, .002); s.inputs['Subsurface Scale'].default_value = .6
J = PH + '/texturas/cotton_jersey/'
mat('pele', rough=.46, tex=AB + '/skins/young_caucasian_male/young_lightskinned_male_diffuse.png', sss=.25, tint=(.86, .72, .62)); mat('camisa', (.50, .015, .03), .72, nor=J + 'nor.jpg', scale=9, nk=.7); mat('gola', (.75, .75, .72), .8, nor=J + 'nor.jpg', scale=3); mat('short', (.012, .05, .30), .6, nor=J + 'nor.jpg', scale=6, nk=.6); mat('meia', (.75, .75, .73), .85, nor=J + 'nor.jpg', scale=5); mat('chuteira', (.02, .02, .025), .32, coat=.4); mat('sola', (.7, .55, .1), .35); mat('cadarco', (.8, .8, .78), .8); mat('olho', tex=AB + '/eyes/materials/brown_eye.png', rough=.1, coat=1); mat('cilios', tex=AB + '/eyelashes/eyelashes01/eyelashes01.png', alpha=True); mat('dentes', (.7, .66, .58), .3)
HAIR = (.05, .028, .016)
def hair_mat(col=HAIR):
    m = bpy.data.materials.get('cabelo') or bpy.data.materials.new('cabelo'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o = N.new('ShaderNodeOutputMaterial'); s = N.new('ShaderNodeBsdfPrincipled'); L.new(s.outputs[0], o.inputs[0]); t = N.new('ShaderNodeTexImage'); t.image = img(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets-src', 'real', 'pronto', 'fios.webp'), True); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*[c * 1.9 for c in col], 1); L.new(t.outputs[0], x.inputs[6]); L.new(x.outputs[2], s.inputs['Base Color']); s.inputs['Roughness'].default_value = .42; s.inputs['Anisotropic'].default_value = .6; g = N.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .35; L.new(t.outputs[1], g.inputs[0]); L.new(g.outputs[0], s.inputs['Alpha'])
def bring(blend, names):
    with bpy.data.libraries.load(os.path.join(WORK, blend + '.blend')) as (a, b): b.objects = [n for n in a.objects if n in names or names == '*']
    for o in b.objects:
        if o and o.type == 'MESH': bpy.context.collection.objects.link(o); o.modifiers.clear(); o.parent = None
    return [o for o in b.objects if o and o.type == 'MESH']
if zoom == 'cabelos':
    hs = sorted(bring('cabelos', '*'), key=lambda o: o.name); hair_mat(); face = [bpy.data.objects[n] for n in ('rosto', 'olhoL', 'olhoR')]
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o not in hs and o not in face: o.hide_render = True
    for i, h in enumerate(hs):
        c, r = i % 7, i // 7
        for o in [h] + face:
            d = o if o is h else o.copy()
            if d is not h: bpy.context.collection.objects.link(d)
            for m in list(d.modifiers): d.modifiers.remove(m)
            d.parent = None; d.location = ((c - 3) * .17, 0, -r * .22); d.rotation_euler = (0, 0, 0)
    for f in face: f.hide_render = True
    for o in bpy.data.objects:
        if o.name.startswith(('rosto.', 'olhoL.', 'olhoR.')): o.hide_render = False
elif len(a) > 2: bring('cabelos', a[2]); hair_mat()
def lamp(loc, e, size, col, at=(0, 0, .6)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
lamp((-1.3, -1.7, 1.9), 42, .7, (1, .93, .85)); lamp((1.6, 1.3, 1.5), 85, .4, (.62, .80, 1)); lamp((-1.7, 1.2, 1.2), 40, .4, (1, .62, .35)); lamp((1.6, -1.4, .6), 5, 1.5, (1, .9, .8))
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.012, .015, .022, 1); sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 48; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 85
VIEWS = {'cabelos': [(28, .73, .70, 0)], 'corpo': [(20, .5, 1.12, 0), (-50, .5, 1.12, 0), (180, .5, 1.12, 0)], 'rosto': [(18, .92, .26, 0), (60, .92, .26, 0), (-25, .84, .42, 0)], 'pe': [(35, .07, .24, .079), (90, .07, .24, .079), (10, .07, .24, .079)]}[zoom]; W, H = (2100, 1180) if zoom == 'cabelos' else (600, 800)
sc.render.resolution_x, sc.render.resolution_y = W, H; ims = []
for i, (yaw, y, size, x) in enumerate(VIEWS): r = math.radians(yaw); d = size * 1.06 * 85 / 36; cam.location = (x + math.sin(r) * d, -math.cos(r) * d - .02, y + size * .03); cam.rotation_euler = (Vector((x, -.02, y)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; sc.render.filepath = out + str(i) + '.png'; bpy.ops.render.render(write_still=True); ims.append(sc.render.filepath)
S = np.zeros((H, W * len(ims), 4), F)
for i, f in enumerate(ims): im = bpy.data.images.load(f); px = np.empty(W * H * 4, F); im.pixels.foreach_get(px); S[:, i * W:(i + 1) * W] = px.reshape(H, W, 4); os.remove(f)
im = bpy.data.images.new('s', W * len(ims), H); im.pixels.foreach_set(S.ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save()
