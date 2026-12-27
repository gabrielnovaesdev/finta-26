# Fire, blast and smoke simulated in Blender and kept as small moving pictures (8 x 8 frames).
# blender -b --factory-startup -P fluido.py -- <fogo|explosao|fumaca> <output folder> [resolution]
# Two renders per frame: what burns alone, and the smoke alone under a lamp. The game mixes and colours them.
import bpy, sys, os, math, shutil, time
kind, out = sys.argv[sys.argv.index('--') + 1:][:2]; extra = sys.argv[sys.argv.index('--') + 3:]; RES = int(extra[0]) if extra else 72; FEW = int(extra[1]) if len(extra) > 1 else 0  # FEW: a quick look at that many frames
FRAMES, SIDE = 64, 128; cache = os.path.join(out, 'cache_' + kind); shutil.rmtree(cache, ignore_errors=True); os.makedirs(cache)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.fps = 30
LOOP = kind == 'fogo'; first = 30 if LOOP else 2; step = 1; last = first + (FRAMES + 14 if LOOP else FRAMES) * step; S.frame_start, S.frame_end = 1, last
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.0)); D = bpy.context.object; D.scale = (1.5, 1.5, 2.6) if LOOP else (3.2, 3.2, 3.2)
bpy.ops.object.transform_apply(scale=True); D.modifiers.new('f', 'FLUID').fluid_type = 'DOMAIN'; d = D.modifiers['f'].domain_settings
d.domain_type = 'GAS'; d.resolution_max = RES; d.use_adaptive_domain = False; d.cache_directory = cache; d.cache_type = 'ALL'; d.cache_frame_start, d.cache_frame_end = 1, last
for side in ('front', 'back', 'left', 'right', 'top', 'bottom'): setattr(d, f'use_collision_border_{side}', False)
d.vorticity = .25; d.use_noise = True; d.noise_scale = 2; d.noise_strength = 1.2
bpy.ops.mesh.primitive_uv_sphere_add(radius=.2 if LOOP else .24, location=(0, 0, .1 if LOOP else .9)); E = bpy.context.object; E.modifiers.new('f', 'FLUID').fluid_type = 'FLOW'; f = E.modifiers['f'].flow_settings
f.flow_type = {'fogo': 'FIRE', 'explosao': 'BOTH', 'fumaca': 'SMOKE'}[kind]; f.flow_behavior = 'INFLOW'; f.surface_distance = 1.0
tex = bpy.data.textures.new('n', 'CLOUDS'); tex.noise_scale = .16; f.use_texture = True; f.noise_texture = tex; f.texture_size = .5 if hasattr(f, 'texture_size') else None
f.texture_offset = 0; f.keyframe_insert('texture_offset', frame=1); f.texture_offset = 6; f.keyframe_insert('texture_offset', frame=last)
if LOOP: f.fuel_amount = 1.1; f.temperature = 1.6; d.burning_rate = .62; d.flame_vorticity = .9; d.flame_smoke = .2; d.alpha = 1; d.beta = 1.3
else:
    boom = kind == 'explosao'; d.time_scale = 1.0; d.use_adaptive_timesteps = True; d.cfl_condition = 3
    rough = E.modifiers.new('d', 'DISPLACE'); rough.texture = tex; rough.strength = .5; E.modifiers.move(1, 0)
    # The source itself blows up: what it pushes is what makes the ball of fire roll.
    for fr, s in ((1, .45), (3, 1.5), (6, 2.5 if boom else 2.0), (7, 2.6 if boom else 2.05)): E.scale = (s, s, s); E.keyframe_insert('scale', frame=fr)
    f.use_initial_velocity = True; f.velocity_factor = 1.0; f.velocity_normal = 2.6 if boom else 1.2; f.velocity_random = 1.4; f.fuel_amount = 1.5; f.density = 1.0; f.temperature = 1.4; d.burning_rate = .22; d.flame_vorticity = 1.0; d.flame_smoke = .9; d.beta = .4 if boom else .2; d.alpha = .5; d.vorticity = .45; d.use_dissolve_smoke = True; d.dissolve_speed = 58
    f.use_inflow = True; f.keyframe_insert('use_inflow', frame=1); f.keyframe_insert('use_inflow', frame=6); f.use_inflow = False; f.keyframe_insert('use_inflow', frame=7)
E.hide_render = True
m = bpy.data.materials.new('v'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); D.data.materials.append(m)
flame = n.new('ShaderNodeAttribute'); flame.attribute_name = 'flame'; dens = n.new('ShaderNodeAttribute'); dens.attribute_name = 'density'
glow = n.new('ShaderNodeEmission'); glow.inputs['Color'].default_value = (1, 1, 1, 1); k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 2.0 if LOOP else 3.4; l.new(flame.outputs['Fac'], k.inputs[0]); l.new(k.outputs[0], glow.inputs['Strength'])
smoke = n.new('ShaderNodeVolumePrincipled'); smoke.inputs['Color'].default_value = (.82, .82, .82, 1); smoke.inputs['Anisotropy'].default_value = .2; q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = 16; l.new(dens.outputs['Fac'], q.inputs[0]); l.new(q.outputs[0], smoke.inputs['Density'])
# Dark veins of smoke run through what burns: without them a blast is a white cloud.
veil = n.new('ShaderNodeVolumeAbsorption'); veil.inputs['Color'].default_value = (0, 0, 0, 1); vq = n.new('ShaderNodeMath'); vq.operation = 'MULTIPLY'; vq.inputs[1].default_value = 7; l.new(dens.outputs['Fac'], vq.inputs[0]); l.new(vq.outputs[0], veil.inputs['Density']); both = n.new('ShaderNodeAddShader'); l.new(glow.outputs[0], both.inputs[0]); l.new(veil.outputs[0], both.inputs[1])
S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.cycles.use_denoising = True; S.cycles.volume_bounces = 2; S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = SIDE; S.view_settings.view_transform = 'Raw' if 'Raw' in [v.name for v in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
S.cycles.device = 'CPU'  # the card gives up on dense smoke
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(c); c.data.type = 'ORTHO'; c.data.ortho_scale = 2.0 if LOOP else 3.1; c.location = (0, -6, .95 if LOOP else 1.15); c.rotation_euler = (math.pi / 2, 0, 0); S.camera = c
sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); S.collection.objects.link(sun); sun.data.energy = 7.5; sun.rotation_euler = (math.radians(35), math.radians(-30), 0)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.35, .35, .35, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
t0 = time.time(); bpy.context.view_layer.objects.active = D; D.select_set(True)
with bpy.context.temp_override(object=D, active_object=D, scene=S): bpy.ops.fluid.bake_all()
print('SIMULOU', round(time.time() - t0), 's', len(os.listdir(cache)), 'pastas'); count = (last - first) // step
pick = lambda i: first + i * step if LOOP else first + round((last - 1 - first) * (i / (FRAMES - 1)) ** 1.15)
total = FRAMES + 14 if LOOP else FRAMES
for name, node in (('fogo', both), ('fumaca', smoke)):
    if (name == 'fumaca' and LOOP) or (name == 'fogo' and kind == 'fumaca'): continue
    for x in list(o.inputs['Volume'].links): l.remove(x)
    l.new(node.outputs[0], o.inputs['Volume']); sun.hide_render = name == 'fogo'; S.render.film_transparent = name != 'fogo'; w.node_tree.nodes['Background'].inputs[1].default_value = 0 if name == 'fogo' else .45
    for i in (range(0, total, max(1, total // FEW)) if FEW else range(total)): S.frame_set(pick(i)); S.render.filepath = os.path.join(out, kind, f'{name}_{i:03d}.png'); bpy.ops.render.render(write_still=True)
print('PRONTO', kind, round(time.time() - t0), 's')
