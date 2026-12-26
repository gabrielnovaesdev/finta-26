# Contact sheet of a pack over the body: folha.py -- <work> <out.png> <pack> <prefixes,comma> <hide,comma> <y> <size> [yaw]
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[sys.argv.index('--') + 1:]; W_, OUT_, PACK, PRE, HIDE, Y, SIZE = A[:7]; YAW = float(A[7]) if len(A) > 7 else 25
sys.argv = sys.argv[:sys.argv.index('--') + 1] + [W_, OUT_, 'cabelos']
src = open(os.path.join(HERE, 'luz.py'), encoding='utf8').read(); src = src.split("if zoom == 'cabelos':")[0] + "def lamp(loc" + src.split("def lamp(loc")[1].split("cam = bpy")[0]
exec(compile(src, 'luz', 'exec')); hair_mat()
new = [o for o in bring(PACK, '*') if o.name.startswith(tuple(PRE.split(',')))]; new.sort(key=lambda o: o.name)
base = [o for o in bpy.data.objects if o.type == 'MESH' and o not in new and o.users_collection and not o.name.startswith(tuple(HIDE.split(','))) and o.name in [x.name for x in bpy.context.collection.all_objects]]
allm = [o for o in bpy.data.objects if o.type == 'MESH']
for n in allm:
    if n not in new and n not in base: n.hide_render = True
for m in bpy.data.materials:
    if m.users and not m.use_nodes: m.use_nodes = True
def flat(name, col, r, me): 
    m = bpy.data.materials.get(name)
    if m: mat(name, col, r, metal=me)
flat('ouro', (.8, .5, .12), .3, 1); flat('faixa', (.5, .03, .04), .7, 0); flat('lente', (.02, .02, .03), .1, 0)
import collections; groups = collections.OrderedDict()
for o in new: groups.setdefault(o.name.split('_', 1)[1] if '_' in o.name else o.name, []).append(o)
n = len(groups); cols = min(8, max(4, math.ceil(math.sqrt(n * 2)))); rows = math.ceil(n / cols); cell = 250; sc.render.resolution_x, sc.render.resolution_y = cell, cell * 4 // 3 if float(SIZE) > .6 else cell; ch = sc.render.resolution_y; sc.eevee.taa_render_samples = 12
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 85; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36
s, y = float(SIZE), float(Y); r = math.radians(YAW); d = s * 1.06 * 85 / 36; cam.location = (math.sin(r) * d, -math.cos(r) * d - .02, y + s * .03); cam.rotation_euler = (Vector((0, -.02, y)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
S = np.zeros((rows * ch, cols * cell, 4), F); print('ORDEM', list(groups))
for i, (k, os_) in enumerate(groups.items()):
    for o in new: o.hide_render = o not in os_
    sc.render.filepath = OUT_ + '_t.png'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(OUT_ + '_t.png'); px = np.empty(cell * ch * 4, F); im.pixels.foreach_get(px); bpy.data.images.remove(im); c, q = i % cols, rows - 1 - i // cols; S[q * ch:(q + 1) * ch, c * cell:(c + 1) * cell] = px.reshape(ch, cell, 4)
os.remove(OUT_ + '_t.png'); im = bpy.data.images.new('s', cols * cell, rows * ch); im.pixels.foreach_set(S.ravel()); im.filepath_raw = OUT_; im.file_format = 'PNG'; im.save()
