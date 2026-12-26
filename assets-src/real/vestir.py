# The athlete dressed and posed for the picture of the loading screen: vestir.py -- <work> <out.blend>
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); A = sys.argv[sys.argv.index('--') + 1:]; sys.argv = sys.argv[:sys.argv.index('--') + 1] + [A[0], A[1], 'cabelos']
src = open(os.path.join(HERE, 'luz.py'), encoding='utf8').read().split("if zoom == 'cabelos':")[0]; exec(compile(src, 'luz', 'exec')); from mathutils import Matrix
RIG = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); P = RIG.pose.bones; print('OSSOS', [b.name for b in P]); print('PECAS', [o.name for o in bpy.data.objects if o.type == 'MESH'], [tuple(round(x, 2) for x in o.dimensions) for o in bpy.data.objects if o.type == 'MESH'][:3])
hs = bring('cabelos', '*'); names = sorted(o.name for o in hs); print('CABELOS', names); keep = next((n for n in names if n == 'cabelo_quiff'), names[2])
for h in hs:
    if h.name == keep: h.parent = RIG; h.modifiers.new('r', 'ARMATURE').object = RIG
    else: bpy.data.objects.remove(h)
hair_mat((.012, .008, .006)); mat('pele', rough=.40, tex=AB + '/skins/young_caucasian_male/young_lightskinned_male_diffuse.png', sss=.2, tint=(.42, .30, .24))
def swing(n, deg, axis): b = P[n]; h = b.matrix.translation.copy(); b.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-h) @ b.matrix; bpy.context.view_layer.update()
# A slow walk: weight on the left foot, the right one leaving the ground, the arms loose.
bpy.context.view_layer.update()
for n, d, ax in (('thighL', -20, 'X'), ('shinL', 8, 'X'), ('thighR', 17, 'X'), ('shinR', 26, 'X'), ('footR', 20, 'X'), ('chest', 5, 'Z'), ('head', -10, 'Z'), ('armL', 34, 'Y'), ('armR', -34, 'Y'), ('armL', 16, 'X'), ('armR', -14, 'X'), ('foreL', -14, 'X'), ('foreR', -30, 'X')):
    if n in P: swing(n, d, ax)
    else: print('sem osso', n)
dg = bpy.context.evaluated_depsgraph_get(); low = min((o.evaluated_get(dg).matrix_world @ Vector(c)).z for o in bpy.data.objects if o.type == 'MESH' for c in o.evaluated_get(dg).bound_box); print('CHAO', low); RIG['chao'] = low
bpy.ops.file.make_paths_absolute(); bpy.ops.wm.save_as_mainfile(filepath=A[1]); print('SALVO')
