# The picture of the loading screen: capa.py -- <work> <out.png> [width] [samples] [x eye] ...
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); A = sys.argv[sys.argv.index('--') + 1:]; WORK, OUTP = A[:2]; WIDE = int(A[2]) if len(A) > 2 else 800; N = int(A[3]) if len(A) > 3 else 24
sys.argv = sys.argv[:sys.argv.index('--') + 1] + [WORK, 'camarim']; from arenas import *; import arenas
X = .40; arenas.tunel(deep=20., sides=False, lamps=2.2); flush()
with bpy.data.libraries.load(WORK + '/capa_atleta.blend') as (a, b): b.objects = [n for n in a.objects]
rig = next(o for o in b.objects if o and o.type == 'ARMATURE')
for o in b.objects:
    if o and o.type in ('MESH', 'ARMATURE'): SC.collection.objects.link(o); o.name = 'a_' + o.name
rig.rotation_euler = (0, 0, math.pi); rig.location = (X, -.10, -rig.get('chao', 0)); bpy.context.view_layer.update()
for o in b.objects:
    if o and o.type == 'MESH' and o.parent is None: o.parent = rig
# The name and the number on the back, laid over the cloth.
shirt = next(o for o in b.objects if o and o.type == 'MESH' and o.name.startswith('a_camisa')); ink = surf(None, rough=.75, name='estampa'); ink.node_tree.nodes
for text, size, y in (('10', .215, .700), ('FOMINHA', .050, .822)):
    c = bpy.data.curves.new('t', 'FONT'); c.font = bpy.data.fonts.load(WORK + '/letreiro.ttf', check_existing=True); c.body = text; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = 1.04; t = bpy.data.objects.new('t', c); SC.collection.objects.link(t); t.rotation_euler = (math.pi / 2, 0, 0); t.location = (X, .4, y); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); [bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .012], cuts=2, use_grid_fill=False) for _ in range(3)]; bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me)
    o = bpy.data.objects.new('estampa', me); SC.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (X, -.6, y); m = o.modifiers.new('s', 'SHRINKWRAP'); m.target = shirt; m.wrap_method = 'PROJECT'; m.use_project_z = True; m.use_negative_direction = True; m.use_positive_direction = True; m.offset = .0022; e = bpy.data.materials.new('tinta'); e.use_nodes = True; q = e.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (.72, .68, .58, 1); q.inputs['Roughness'].default_value = .7; me.materials.clear(); me.materials.append(e)
near(); thing('dirty_football', .10, 0, -.62, .205, 40)
# Light on the back of the athlete: a warm lamp of the tunnel behind the camera, cold edges from the pitch.
area((-.5, 2.2, 1.5), (X, .8, 0), '#ffcf98', 2.0, .5, .5); spot((1.3, 1.9, -2.4), (X, .72, 0), '#cfe0ff', 420, .18, 34); spot((-1.0, 1.9, -2.6), (X, .72, 0), '#cfe0ff', 340, .18, 34)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); SC.collection.objects.link(cam); SC.camera = cam; cam.location = B3((.62, .46, 2.05)); cam.rotation_euler = (Vector(B3((-.86, .74, -3))) - Vector(B3((.62, .46, 2.05)))).to_track_quat('-Z', 'Y').to_euler(); c = cam.data; c.lens = 27; c.dof.use_dof = True; c.dof.focus_distance = 2.05; c.dof.aperture_fstop = .6; c.clip_start = .05; c.clip_end = 600
r = SC.render; r.resolution_x, r.resolution_y = WIDE, round(WIDE * 9 / 16); r.engine = 'CYCLES'; k = SC.cycles; k.device = 'CPU'; k.samples = N; k.use_denoising = True; k.denoiser = 'OPENIMAGEDENOISE'; k.max_bounces = 6; k.transparent_max_bounces = 32; k.sample_clamp_indirect = 3; k.use_adaptive_sampling = True; k.adaptive_threshold = .02; SC.view_settings.view_transform = 'AgX'; SC.view_settings.look = 'AgX - High Contrast'; SC.view_settings.exposure = .45; r.filepath = OUTP; bpy.ops.render.render(write_still=True); print('FEITO capa')
