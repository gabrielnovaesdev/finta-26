# Blender: turns FBX takes into .npz (where each joint is and how it is turned, frame 0 = the pose of rest).
# blender -b --factory-startup -P fbx.py -- <out folder> <file.fbx> ...
import bpy, sys, os, numpy as np
from mathutils import Matrix
out, *files = sys.argv[sys.argv.index('--') + 1:]; UP = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))  # Blender's Z up to Y up
for f in files:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.import_scene.fbx(filepath=f, automatic_bone_orientation=False)
    except AttributeError: bpy.ops.wm.fbx_import(filepath=f)
    A = max((o for o in bpy.data.objects if o.type == 'ARMATURE'), key=lambda o: len(o.data.bones)); act = A.animation_data.action; a, b = (round(v) for v in act.frame_range); S = bpy.context.scene; fps = S.render.fps / S.render.fps_base
    names = [q.name for q in A.data.bones]; P, Q = np.zeros((b - a + 2, len(names), 3)), np.zeros((b - a + 2, len(names), 3, 3)); W = A.matrix_world
    def put(i, k, m): m = W @ m; P[i, k] = UP @ m.translation; Q[i, k] = np.array(UP @ m.to_3x3().normalized())
    for k, q in enumerate(A.data.bones): put(0, k, q.matrix_local)
    for i, fr in enumerate(range(a, b + 1)):
        S.frame_set(fr); bpy.context.view_layer.update()
        for k, n in enumerate(names): put(i + 1, k, A.pose.bones[n].matrix)
    np.savez_compressed(os.path.join(out, os.path.basename(f)[:-4] + '.npz'), names=names, parent=[(q.parent.name if q.parent else '') for q in A.data.bones], P=P.astype('f4'), Q=Q.astype('f4'), fps=fps); print('TOMADA', os.path.basename(f), b - a + 1, fps, len(names), flush=True)
