# The crowd: people from the hips up, in three gestures, on one sheet. torcida.py -- <work> <out.png>
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); A = sys.argv[sys.argv.index('--') + 1:]; OUT_ = A[1]; sys.argv = sys.argv[:sys.argv.index('--') + 1] + [A[0], OUT_, 'cabelos']
src = open(os.path.join(HERE, 'luz.py'), encoding='utf8').read(); src = src.split("if zoom == 'cabelos':")[0]; exec(compile(src, 'luz', 'exec')); from mathutils import Matrix
import random; R = random.Random(3); RIG = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); N = 12; W, H = 150, 172
def lamp(loc, e, size, col, at=(0, 0, .8)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
lamp((-.8, -2.0, 2.2), 60, 1.0, (1, .96, .9)); lamp((1.2, 1.3, 2.0), 50, .6, (.85, .92, 1)); lamp((-1.2, 1.2, 1.6), 24, .6, (1, .9, .8)); sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.10, .11, .13, 1); sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 16; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.image_settings.color_mode = 'RGBA'
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = .92; cam.location = (0, -3, .885); cam.rotation_euler = (math.pi / 2, 0, 0)
hair = bring('cabelos', '*'); beard = bring('cabeca', '*')
for o in hair + beard: o.parent = RIG; o.modifiers.new('r', 'ARMATURE').object = RIG
P = RIG.pose.bones
def swing(n, deg, axis): b = P[n]; h = b.matrix.translation.copy(); b.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-h) @ b.matrix; bpy.context.view_layer.update()
def pose(k, r):
    for b in P: b.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    for s, g in (('L', 1), ('R', -1)):
        if k == 0: swing('arm' + s, g * -r.uniform(30, 42), 'Y') if False else swing('arm' + s, g * r.uniform(28, 40), 'Y'); swing('fore' + s, -r.uniform(40, 95), 'X'); swing('fore' + s, -g * r.uniform(0, 30), 'Z')
        elif k == 1: swing('arm' + s, -r.uniform(40, 60), 'X'); swing('fore' + s, -r.uniform(50, 75), 'X'); swing('fore' + s, -g * r.uniform(20, 45), 'Z')
        else: swing('clav' + s, -g * 18, 'Y'); swing('arm' + s, -g * r.uniform(88, 118), 'Y'); swing('fore' + s, -g * r.uniform(5, 32), 'Y')
    swing('head', r.uniform(-18, 18), 'Z'); swing('chest', r.uniform(-14, 14), 'Z')
SK = [(1.0, .92, .86), (.80, .66, .58), (.52, .40, .34), (.30, .22, .19), (.62, .48, .40)]; SH = [(.42, .02, .03), (.75, .74, .70), (.03, .05, .16), (.62, .42, .05), (.42, .02, .03), (.04, .16, .09), (.10, .10, .12), (.70, .70, .68), (.05, .22, .42), (.42, .02, .03), (.45, .20, .08), (.20, .05, .22)]
S = np.zeros((3 * H, N * W, 4), F); names = sorted(o.name for o in hair)
for i in range(N):
    r = random.Random(i * 7 + 1); t = SK[i % 5]; mat('pele', rough=.5, tex=AB + '/skins/young_caucasian_male/young_lightskinned_male_diffuse.png', tint=t); mat('camisa', SH[i], .8); mat('gola', SH[(i * 5 + 1) % 12], .8); hair_mat(R.choice([(.012, .008, .006), (.03, .016, .01), (.05, .028, .016), (.16, .09, .03)])); keep = names[(i * 5) % len(names)]; hat = [None, 'chapeu_bone', None, 'barba_cheia', None, 'chapeu_pescador', None, 'barba_cavanhaque', None, None, 'chapeu_boina', None][i]
    fm = bpy.data.materials.get('faixa')
    if fm: mat('faixa', SH[(i * 3 + 2) % 12], .8)
    for o in hair: o.hide_render = o.name != keep or bool(hat and hat.startswith('chapeu'))
    for o in beard: o.hide_render = o.name != hat
    ro = bpy.data.objects['rosto'].data.shape_keys.key_blocks
    for k in range(3):
        pose(k, r); ro['sorri'].value = .5 if k == 1 else 0; ro['grita'].value = .9 if k == 2 else 0; sc.render.filepath = OUT_ + '_t.png'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath); px = np.empty(W * H * 4, F); im.pixels.foreach_get(px); bpy.data.images.remove(im); S[(2 - k) * H:(3 - k) * H, i * W:(i + 1) * W] = px.reshape(H, W, 4)
os.remove(OUT_ + '_t.png'); im = bpy.data.images.new('s', N * W, 3 * H, alpha=True); im.pixels.foreach_set(S.ravel()); im.filepath_raw = OUT_; im.file_format = 'PNG'; im.save(); print('TORCIDA')
