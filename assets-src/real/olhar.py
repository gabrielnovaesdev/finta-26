# Look at pieces: olhar.py -- <work> <out.png> <zoom> piece:colour ...
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
a = sys.argv[sys.argv.index('--') + 2:]; out, zoom = a[0], a[1]; bpy.ops.wm.read_factory_settings(use_empty=True); B = Body(); sc = bpy.context.scene
def add(n, p, t, c, rough=.75):
    me = bpy.data.meshes.new(n); me.from_pydata(to_blender(p).tolist(), [], t.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); m = bpy.data.materials.new(n); m.use_nodes = True; s = m.node_tree.nodes['Principled BSDF']; s.inputs['Base Color'].default_value = (*c, 1); s.inputs['Roughness'].default_value = rough; me.materials.append(m); return o
COL = {'verm': (.55, .03, .04), 'azul': (.03, .08, .38), 'cinza': (.5, .5, .5), 'pele': (.45, .25, .16), 'preto': (.02, .02, .025), 'branco': (.75, .75, .72)}
fq = B.Fb; add('corpo', B.P, np.concatenate([fq[:, [0, 1, 2]], fq[:, [0, 2, 3]]]), COL['pele'], .5)
for x in a[2:]: n, c = x.split(':'); z = np.load(os.path.join(WORK, n + '.npz')); add(n, z['p'], z['t'], COL[c])
def lamp(loc, e, size, col): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((0, 0, .6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
lamp((-1.4, -1.8, 2.0), 45, .8, (1, .95, .9)); lamp((1.8, 1.4, 1.6), 60, .5, (.7, .85, 1)); lamp((1.8, -1.2, .8), 8, 1.5, (1, .9, .8))
sc.world = bpy.data.worlds.new('w'); sc.world.color = (.03, .035, .05); sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 24; sc.view_settings.view_transform = 'AgX'; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'
VIEWS = {'corpo': [(0, .5, 1.08), (45, .5, 1.08), (90, .5, 1.08), (180, .5, 1.08)], 'tronco': [(0, .68, .50), (40, .68, .50), (90, .68, .50), (180, .68, .50)], 'rosto': [(0, .92, .24), (35, .92, .24), (90, .92, .24), (150, .92, .24)], 'mao': [(0, .58, .22), (60, .58, .22), (120, .58, .22), (180, .58, .22)], 'pe': [(0, .1, .3), (50, .1, .3), (90, .1, .3), (180, .1, .3)]}[zoom]
sc.render.resolution_x, sc.render.resolution_y = 520, 700; ims = []
for i, (yaw, y, size) in enumerate(VIEWS):
    r = math.radians(yaw); cx = .36 if zoom == 'mao' else 0; cam.location = (math.sin(r) * 3 + cx, -math.cos(r) * 3, y); cam.rotation_euler = (math.pi / 2, 0, r); cam.data.ortho_scale = size * 1.06; sc.render.filepath = out + str(i) + '.png'; bpy.ops.render.render(write_still=True); ims.append(sc.render.filepath)
W, H = 520, 700; S = np.zeros((H, W * 4, 4), F)
for i, f in enumerate(ims): im = bpy.data.images.load(f); px = np.empty(W * H * 4, F); im.pixels.foreach_get(px); S[:, i * W:(i + 1) * W] = px.reshape(H, W, 4); os.remove(f)
im = bpy.data.images.new('s', W * 4, H); im.pixels.foreach_set(S.ravel()); im.filepath_raw = out; im.file_format = 'PNG'; im.save()
