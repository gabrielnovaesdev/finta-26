# People for the stands, as single meshes the places can repeat by the thousand: calm (_0) and in the party of a goal (_1).
# plateia.py -- <work> <out.blend> [picture.png]
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); A = sys.argv[sys.argv.index('--') + 1:]; OUT_ = A[1]; PIC = A[2] if len(A) > 2 else ''; sys.argv = sys.argv[:sys.argv.index('--') + 1] + [A[0], OUT_, 'cabelos']
src = open(os.path.join(HERE, 'luz.py'), encoding='utf8').read().split("if zoom == 'cabelos':")[0]; exec(compile(src, 'luz', 'exec')); from mathutils import Matrix
import random; RIG = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); P = RIG.pose.bones; N = 18
hair = bring('cabelos', '*'); beard = bring('cabeca', '*')
for o in hair + beard: o.parent = RIG; o.modifiers.new('r', 'ARMATURE').object = RIG
body = [o for o in bpy.data.objects if o.type == 'MESH' and o not in hair + beard and not o.name.startswith(('cilios', 'cadarco', 'sola'))]
def swing(n, deg, axis): b = P[n]; h = b.matrix.translation.copy(); b.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-h) @ b.matrix; bpy.context.view_layer.update()
CALM = ['solto', 'cruzado', 'cintura', 'celular', 'palma', 'solto', 'cabeca', 'palma', 'bolso']
def pose(party, i, r):
    for b in P: b.matrix_basis = Matrix()
    bpy.context.view_layer.update(); kind = CALM[i % len(CALM)]
    for s, g in (('L', 1), ('R', -1)):
        if party:
            if i % 5 == 3 and g < 0: swing('arm' + s, g * 34, 'Y'); swing('fore' + s, -70, 'X'); continue
            swing('clav' + s, -g * 18, 'Y'); swing('arm' + s, -g * r.uniform(84, 116), 'Y'); swing('arm' + s, -r.uniform(0, 26), 'X'); swing('fore' + s, -g * r.uniform(0, 36), 'Y')
        elif kind == 'solto' or kind == 'celular' and g > 0: swing('arm' + s, g * r.uniform(34, 40), 'Y'); swing('fore' + s, -r.uniform(8, 24), 'X')
        elif kind == 'cruzado': swing('arm' + s, g * 36, 'Y'); swing('arm' + s, -22, 'X'); swing('fore' + s, -72 - (4 if g > 0 else 0), 'X'); swing('fore' + s, -g * 78, 'Z')
        elif kind == 'cintura': swing('arm' + s, g * 10, 'Y'); swing('arm' + s, 14, 'X'); swing('fore' + s, g * 78, 'Y'); swing('fore' + s, -24, 'X')
        elif kind == 'celular': swing('arm' + s, g * 32, 'Y'); swing('arm' + s, -48, 'X'); swing('fore' + s, -78, 'X'); swing('fore' + s, -g * 28, 'Z')
        elif kind == 'palma': swing('arm' + s, g * 26, 'Y'); swing('arm' + s, -36, 'X'); swing('fore' + s, -66, 'X'); swing('fore' + s, -g * r.uniform(34, 44), 'Z')
        elif kind == 'cabeca': swing('arm' + s, -g * 52, 'Y'); swing('fore' + s, -g * 128, 'Y'); swing('fore' + s, -20, 'X')
        else: swing('arm' + s, g * 24, 'Y'); swing('arm' + s, 12, 'X'); swing('fore' + s, g * 34, 'Y'); swing('fore' + s, -18, 'X')
    swing('chest', r.uniform(-10, 10), 'Z'); swing('chest', r.uniform(-5, 7), 'X'); swing('head', r.uniform(-24, 24), 'Z'); swing('head', r.uniform(-8, 8) - (10 if party else 0), 'X')
SK = [(1.0, .92, .86), (.80, .66, .58), (.52, .40, .34), (.30, .22, .19), (.62, .48, .40), (.92, .78, .68)]; HC = [(.012, .008, .006), (.03, .016, .01), (.05, .028, .016), (.16, .09, .03), (.35, .34, .33), (.012, .008, .006)]
PALE = ['#7a1218', '#8a8882', '#101a3a', '#a06a14', '#143a24', '#1c1c20', '#b8b4aa', '#184a78', '#7a3412', '#3a1440', '#a8a49a', '#5a0e14', '#24405a', '#c8c4ba', '#2a2a30', '#6a5a14']
def hexa(h): v = [int(h[k:k + 2], 16) / 255 for k in (1, 3, 5)]; return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)
def cloth(name, seed, colours, rough=.85):  # one colour for each person that uses the mesh
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); s = n.new('ShaderNodeBsdfPrincipled'); l.new(s.outputs[0], o.inputs[0]); s.inputs['Roughness'].default_value = rough; i = n.new('ShaderNodeObjectInfo'); q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = 7.31 + seed; q.inputs[2].default_value = seed * .37; f = n.new('ShaderNodeMath'); f.operation = 'FRACT'; c = n.new('ShaderNodeValToRGB'); c.color_ramp.interpolation = 'CONSTANT'; e = c.color_ramp.elements
    for k, h in enumerate(colours): w = e[k] if k < 2 else e.new(k / len(colours)); w.position = k / len(colours); w.color = (*hexa(h), 1)
    l.new(i.outputs['Random'], q.inputs[0]); l.new(q.outputs[0], f.inputs[0]); l.new(f.outputs[0], c.inputs[0]); l.new(c.outputs[0], s.inputs['Base Color']); return m
SHIRT, TRIM, LEG = cloth('pl_camisa', 0, PALE), cloth('pl_gola', 1, PALE[::-1]), cloth('pl_calca', 2, ['#1a2438', '#16161a', '#2c3a50', '#4a4238', '#22222a'])
names = sorted(o.name for o in hair); caps = [o.name for o in beard if o.name in ('chapeu_bone', 'chapeu_pescador', 'chapeu_boina', 'chapeu_touca', 'chapeu_aba')]; beards = [o.name for o in beard if o.name.startswith('barba')]; made = []
for i in range(N):
    r = random.Random(i * 11 + 2); mat('pele', rough=.55, tex=AB + '/skins/young_caucasian_male/young_lightskinned_male_diffuse.png', tint=SK[i % 6]); hair_mat(HC[(i * 5) % 6]); skin, hm = bpy.data.materials['pele'].copy(), bpy.data.materials['cabelo'].copy(); hat = caps[i // 3 % len(caps)] if i % 3 == 1 and caps else None; keep = names[(i * 7 + 3) % len(names)]; wear = [o for o in beard if o.name == hat or (i % 4 == 2 and beards and o.name == beards[i // 4 % len(beards)])] + ([] if hat else [o for o in hair if o.name == keep]); wide, tall = r.uniform(.94, 1.16), r.uniform(.93, 1.04)
    for k in (0, 1):
        pose(k, i, r); keys = bpy.data.objects['rosto'].data.shape_keys.key_blocks; keys['grita'].value = r.uniform(.5, 1) if k else 0; keys['sorri'].value = .5 if not k and i % 3 == 0 else 0; dg = bpy.context.evaluated_depsgraph_get(); parts = []
        for o in body + wear:
            e = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(e, depsgraph=dg); me.transform(e.matrix_world)
            for s, m in enumerate(me.materials):
                n = m.name.split('.')[0] if m else ''; me.materials[s] = {'pele': skin, 'cabelo': hm, 'camisa': SHIRT, 'gola': TRIM, 'faixa': TRIM, 'short': LEG, 'meia': LEG, 'chuteira': LEG}.get(n, m)
            q = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(q); parts.append(q)
        bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in parts]; bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); g = bpy.context.view_layer.objects.active; g.name = f'g{i}_{k}'; g.data.name = g.name; g.data.transform(Matrix.Diagonal((wide, wide, tall, 1))); made.append(g)
bpy.data.libraries.write(OUT_, set(made), fake_user=True); print('PLATEIA', len(made), sum(len(g.data.polygons) for g in made))
if PIC:
    for o in list(bpy.data.objects):
        if o not in made: o.hide_render = True
    def lamp(loc, e, size, col, at): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
    for j, g in enumerate(made): i, k = j // 2, j % 2; g.location = ((i % 9 - 4) * .62, 0, -(i // 9 * 2 + k) * 1.15)
    lamp((-3, -6, 3), 700, 3, (1, .96, .9), (0, 0, -1.5)); lamp((4, 4, 3), 500, 3, (.8, .9, 1), (0, 0, -1.5)); sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.10, .11, .13, 1); sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 16; sc.view_settings.view_transform = 'AgX'; sc.render.resolution_x, sc.render.resolution_y = 1500, 1240; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 5.7; cam.location = (0, -8, -1.1); cam.rotation_euler = (math.pi / 2, 0, 0); sc.render.filepath = PIC; bpy.ops.render.render(write_still=True)
