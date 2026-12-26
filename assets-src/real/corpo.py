# Step 1 of the realistic athlete: one human body from MPFB (CC0 output), posed for the skeleton of the game and saved as arrays.
#   blender -b -P corpo.py -- <work folder>
# Game space: X left, Y up, Z front, one unit from sole to skull. Blender: (x, -z, y).
import bpy, sys, json, math, os
import numpy as np
from mathutils import Matrix, Vector, Quaternion
W = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils; addon_utils.enable('bl_ext.blender_org.mpfb')
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
from bl_ext.blender_org.mpfb.services.locationservice import LocationService
T = LocationService.get_mpfb_data('targets')

macro = TargetService.get_default_macro_info_dict(); macro.update(gender=1.0, age=.50, muscle=.86, weight=.40, proportions=.85, height=.60); macro['race'] = dict(asian=.12, caucasian=.48, african=.40)
H = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=False, scale=.1, macro_detail_dict=macro)
# A face with bones in it: jaw, cheekbones and brow of an athlete, not the average of everybody.
FACE = {'chin/chin-width-incr': .35, 'chin/chin-jaw-drop-decr': .15, 'chin/chin-prominent-incr': .25, 'cheek/l-cheek-bones-incr': .55, 'cheek/r-cheek-bones-incr': .55, 'cheek/l-cheek-inner-decr': .35, 'cheek/r-cheek-inner-decr': .35, 'cheek/l-cheek-volume-decr': .45, 'cheek/r-cheek-volume-decr': .45,
        'eyebrows/eyebrows-trans-down': .25, 'forehead/forehead-nubian-decr': .2, 'neck/neck-scale-horiz-incr': .35, 'neck/neck-scale-depth-incr': .2, 'nose/nose-width1-decr': .15, 'head/head-square': .25, 'torso/torso-vshape-incr': .35, 'legs/l-upperleg-muscle-incr': .3, 'legs/r-upperleg-muscle-incr': .3, 'legs/l-lowerleg-muscle-incr': .3, 'legs/r-lowerleg-muscle-incr': .3}
missing = []
for name, k in FACE.items():
    path = next((p for p in (os.path.join(T, *(name + e).split('/')) for e in ('.target.gz', '.target', '.ptarget')) if os.path.exists(p)), None)
    if path: TargetService.load_target(H, path, weight=k)
    else: missing.append(name)
print('sem alvo:', missing)
TargetService.bake_targets(H)
def coords(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
base = coords(H)
# The faces of the game, each a mix of face units.
UNITS = {'pisca': {'eye-left-closure': 1, 'eye-right-closure': 1}, 'sorri': {'mouth-corner-puller': .85, 'mouth-part-later': .35, 'eye-left-slit': .25, 'eye-right-slit': .25, 'eyebrows-left-up': .2, 'eyebrows-right-up': .2},
         'grita': {'mouth-open': .85, 'mouth-corner-puller': .45, 'mouth-upward-retraction': .4, 'nose-left-elevation': .3, 'nose-right-elevation': .3, 'eye-left-slit': .3, 'eye-right-slit': .3, 'eyebrows-left-down': .25, 'eyebrows-right-down': .25},
         'raiva': {'eyebrows-left-down': 1, 'eyebrows-right-down': 1, 'nose-compression': .5, 'mouth-compression': .4, 'mouth-depression': .2, 'eye-left-slit': .45, 'eye-right-slit': .45, 'nose-left-dilatation': .5, 'nose-right-dilatation': .5},
         'triste': {'eyebrows-left-inner-up': 1, 'eyebrows-right-inner-up': 1, 'mouth-depression': .75, 'eye-left-slit': .3, 'eye-right-slit': .3}}
morph = {}
for m, parts in UNITS.items():
    d = np.zeros_like(base)
    for u, k in parts.items():
        p = os.path.join(T, 'expression', 'units', 'caucasian', u + '.target.gz'); TargetService.load_target(H, p, weight=0.0, name='x'); key = H.data.shape_keys.key_blocks[-1]; a = np.empty(len(base) * 3); key.data.foreach_get('co', a); d += (a.reshape(-1, 3) - base) * k; H.shape_key_remove(key)
    morph[m] = d
if H.data.shape_keys: H.shape_key_clear()
H.data.vertices.foreach_set('co', base.ravel())
R = HumanService.add_builtin_rig(H, 'game_engine'); bpy.context.view_layer.objects.active = R
for m in H.modifiers:
    if m.type == 'ARMATURE': m.use_deform_preserve_volume = True
    elif m.type == 'MASK': m.show_viewport = False
bpy.context.view_layer.update()
P = R.pose.bones; up = bpy.context.view_layer.update
def head(n): return P[n].matrix.translation.copy()
def spin(n, q):  # turn one bone about its own head, in armature space
    h = head(n); P[n].matrix = Matrix.Translation(h) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ P[n].matrix; up()
def aim(n, child, to): spin(n, (head(child) - head(n)).normalized().rotation_difference(Vector(to).normalized()))
S = math.sqrt(.5)
for s, k in (('l', 1), ('r', -1)):
    aim('upperarm_' + s, 'lowerarm_' + s, (k * S, 0, -S)); aim('lowerarm_' + s, 'hand_' + s, (k * S, 0, -S)); aim('hand_' + s, 'middle_01_' + s, (k * S, 0, -S))
    # The palm looks at the thigh and the fingers are half closed, as in somebody who runs.
    along = Vector((k * S, 0, -S)); across = (head('pinky_01_' + s) - head('index_01_' + s)); across = (across - along * across.dot(along)).normalized(); want = Vector((0, 1, 0)); a = math.atan2(across.cross(want).dot(along), across.dot(want)); spin('hand_' + s, Quaternion(along, a * .85))
    across = (head('pinky_01_' + s) - head('index_01_' + s)).normalized(); 
    for f, c in (('index', (22, 34, 24)), ('middle', (28, 40, 28)), ('ring', (34, 44, 30)), ('pinky', (38, 46, 30))):
        for j, deg in enumerate(c): spin('%s_0%d_%s' % (f, j + 1, s), Quaternion(across, math.radians(deg) * k))
    for j, deg in enumerate((10, 16, 22)): spin('thumb_0%d_%s' % (j + 1, s), Quaternion(across, math.radians(deg) * k))
    aim('thigh_' + s, 'calf_' + s, (k * .012, -.018, -.48)); aim('calf_' + s, 'foot_' + s, (k * .006, .040, -.48)); f = head('ball_' + s) - head('foot_' + s); aim('foot_' + s, 'ball_' + s, (k * .02, -math.hypot(f.x, f.y), f.z))
joints = {n: head(n) for n in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'middle_01_l', 'thigh_l', 'calf_l', 'foot_l', 'ball_l')}
dg = bpy.context.evaluated_depsgraph_get(); ev = H.evaluated_get(dg).to_mesh(); posed = np.empty(len(ev.vertices) * 3); ev.vertices.foreach_get('co', posed); posed = posed.reshape(-1, 3); assert len(posed) == len(base)
groups = {g.name: g.index for g in H.vertex_groups}; n = len(base); G = {}
wanted = [g for g in groups if g.startswith('helper-') or g in ('body', 'lips', 'ears', 'scalp', 'fingernails', 'joint-l-eye', 'joint-r-eye')]; bones = [b.name for b in R.data.bones if b.name in groups]; w = np.zeros((n, len(bones)), np.float32); mask = np.zeros((n, len(wanted)), np.float32); bi = {groups[b]: i for i, b in enumerate(bones)}; mi = {groups[b]: i for i, b in enumerate(wanted)}
for v in H.data.vertices:
    for g in v.groups:
        if g.group in bi: w[v.index, bi[g.group]] = g.weight
        elif g.group in mi: mask[v.index, mi[g.group]] = g.weight
body = mask[:, wanted.index('body')] > .5; lo, hi = posed[body, 2].min(), posed[body, 2].max(); SOLE = .014; k = (1 - SOLE) / (hi - lo)
game = lambda p: np.stack([p[..., 0] * k, (p[..., 2] - lo) * k + SOLE, -p[..., 1] * k], -1)
# A morph lives on the head: it turns with the head bone, which did not move here.
out = {'P': game(posed), 'W': w, 'M': mask}
for m, d in morph.items(): out['m_' + m] = np.stack([d[:, 0], d[:, 2], -d[:, 1]], 1) * k
faces = [list(f.vertices) for f in H.data.polygons]; uvs = H.data.uv_layers[0].data; F4 = np.array([f if len(f) == 4 else f + [f[-1]] for f in faces], np.int32); UV = np.array([[uvs[i].uv[:] for i in (list(f.loop_indices) + [f.loop_indices[-1]])[:4]] for f in H.data.polygons], np.float32)
out['F'] = F4; out['UV'] = UV; np.savez_compressed(os.path.join(W, 'corpo.npz'), **out)
c = np.array([0, 0, 0]); z = float(-game(np.array([joints['head'][:]]))[0, 2] * 0)
J = {a: [round(float(x), 5) for x in game(np.array([v[:]]))[0]] for a, v in joints.items()}
json.dump({'bones': bones, 'groups': wanted, 'joints': J, 'scale': k}, open(os.path.join(W, 'corpo.json'), 'w'), indent=1)
print('ALTURA real', round(hi - lo, 3)); print(json.dumps(J)); print('largura', out['P'][body].min(0), out['P'][body].max(0))
