# Step 5: hats, glasses and things for the back. The shapes of the wardrobe, drawn again at the size of the new head and back, finer, with room for seams.
import sys, os; HEREX = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HEREX); WHICH = sys.argv[sys.argv.index('--') + 2]; sys.argv.insert(sys.argv.index('--') + 2, WHICH + '_')
import types
old = types.ModuleType('old'); src = open(os.path.join(HEREX, '..', 'atleta.py'), encoding='utf8').read().split('# ---------------------------------------------------------------- build\n')[0]; old.__file__ = os.path.join(HEREX, '..', 'atleta.py'); exec(compile(src, 'atleta.py', 'exec'), old.__dict__); old.HAIR = getattr(old, 'HAIR', {}); exec(compile(open(os.path.join(HEREX, '..', 'pecas.py'), encoding='utf8').read(), 'pecas.py', 'exec'), old.__dict__)
if WHICH == 'cabeca': sys.argv.insert(sys.argv.index('--') + 3, 'barbas')
exec(compile(open(os.path.join(HEREX, 'cabelo.py' if WHICH == 'cabeca' else 'montar.py'), encoding='utf8').read().split("\nfor r in REPORT: print")[0], 'x', 'exec'))
F = np.float32
def remake(name, f, lo, hi, h, tris, to_old, scale, bone, tip=None, mat='faixa'):
    # f lives in the old space; the grid lives in the new one.
    g = Grid(lo, hi, h); D = np.empty(g.n, F); X = g.points()
    for i in range(0, g.n[0], 16): D[i:i + 16] = f(to_old(X[i:i + 16])) * scale
    p, t = surface(D, g.lo, h); p, t = shrink(p, t, tris); n = normals(p, t); q = to_old(p); piece(name, p, t, only(bone)(p), uv=(np.stack([np.arctan2(p[:, 0], p[:, 2] - .03) / TAU * 4, p[:, 1] * 12], -1))[t].reshape(-1, 2), ao=np.clip(.55 + .45 * ambient(D, g, p, n), .3, 1), tip=None if tip is None else np.clip(tip(q), 0, 1).astype(F), n=n, mat=mat)
def ambient(D, g, p, n):
    g.D = D; a = 0
    for h, w in ((.004, .4), (.010, .35), (.020, .25)): a = a + w * np.clip(g(p + n * h) / h, 0, 1)
    return a
if WHICH == 'cabeca':
    Cn, Rn, Co, Ro = V(0, .946, .030), V(.0420, .0560, .0575), V(0, .917, -.014), V(.0735, .0835, .0885); head_ = lambda P: ((P - Cn) / Rn * Ro + Co).astype(F); S = float((Rn / Ro).mean()); lo, hi = (-.125, .80, -.10), (.125, 1.125, .165)
    for nm, f in old.HATS.items(): remake('chapeu_' + nm, f, lo, hi, .0021, 6500 if nm in ('plumas', 'louros', 'real', 'orbita') else 4800, head_, S, 'head', tip=lambda q: old.step(.93, .99, q[:, 1]))
    # Glasses rest on the nose and in front of the eyes, so they follow the eyes and not the skull.
    eye = V(.0161, .9444, .0800); k = V(.0161 / .0312, .56, .62); def_ = lambda P: ((P - V(0, eye[1], eye[2])) / k + V(0, .8845, .0860)).astype(F)
    for nm, (a, b) in old.GLASSES.items(): remake('oculos_' + nm, a, (-.060, .915, -.005), (.060, .975, .108), .0009, 2600, def_, .56, 'head', mat='ouro'); remake('lente_' + nm, b, (-.060, .915, .010), (.060, .975, .108), .0011, 700, def_, .56, 'head', mat='lente')
    remake('faixa', old.band, lo, hi, .0019, 2400, head_, S, 'head'); remake('coroa', old.crown, lo, (.125, 1.16, .165), .0019, 5200, head_, S, 'head', mat='ouro')
    remake('cabelo_cristal', old.CUTS['cristal'], lo, hi, .0021, 4200, head_, S, 'head', tip=lambda q: old.far_tip(None)(q), mat='cabelo') # the beards were already made by cabelo.py
else:
    # The back moved from .74 to .81 at the shoulder and the body is slimmer.
    back_ = lambda P: ((P - V(0, .812, -.040)) / V(.97, .97, .97) + V(0, .735, -.080)).astype(F)
    for nm, f in old.BACKS.items(): remake('costas_' + nm, f, (-.36, .36, -.21), (.36, 1.10, .10), .0036, 6500, back_, .97, 'chest')
for r in REPORT: print('PECA %-18s %6d %6d' % r)
OUT = os.path.join(HEREX, '..', '..', 'finta', '..', 'assets-src', 'real', 'pronto', WHICH + '.glb'); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, WHICH + '.blend'))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_skins=True, export_animations=False, export_apply=False, export_influence_nb=4, export_materials='PLACEHOLDER', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=13, export_draco_normal_quantization=9, export_draco_texcoord_quantization=11, export_draco_color_quantization=8, export_draco_generic_quantization=8); print('GLB', WHICH, round(os.path.getsize(OUT) / 1024), 'KB')
