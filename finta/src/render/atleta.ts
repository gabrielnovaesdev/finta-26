// One athlete: model, clothes, motion memory. It reads a character of the match and never writes to it.
import { Bone, CanvasTexture, Color, Group, Matrix4, Object3D, Quaternion, SkinnedMesh, Vector3, type BufferGeometry, type Mesh } from 'three/webgpu';
import { uniform } from 'three/tsl';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import * as KIT from '../data/kit.ts';
import type { Look } from '../data/kit.ts';
import { foot as footAt } from '../sim/field.ts';
import { contour, INK, inkFor, paint, type Paint } from './tinta';
import * as armario from './armario';
import { GLASSES, TATTOOS, backOf, gearOf, partyOf } from '../data/wardrobe.ts';
import * as pano from './pano';
import { finishOf } from '../data/acabamentos.ts';
import { bootRelief, shirtRelief, shortRelief, sockRelief } from './relevo.ts';
import { solve, type Motion, type Pose } from './pose';
import { clamp, type Mood } from './clips';
import { Animator, type State } from './animator';
import { cover, HEAD, PX, tall, wx, wy } from './mundo';
export type { State } from './animator';

export interface Tick { now: number; dt: number; camera: Vector3; ball?: { x: number; y: number; vy?: number }; counting?: boolean; still?: boolean; since?: number; tired?: number; push?: number; force?: { id: string; t: number }; mood?: Mood; party?: string; ended?: 'win' | 'loss' | 'tie' | null }

export class Athlete {
  readonly root = new Group();
  readonly pose: { value: Pose | null } = { value: null };
  readonly instep = new Vector3(); readonly waist = new Vector3();
  look!: Look; unit = 1; frame = 0;
  private rig: Object3D; private bones: Record<string, Bone> = {}; private rest: Record<string, Quaternion> = {}; private armature!: Object3D;
  private pieces: Record<string, SkinnedMesh> = {}; private lines: Record<string, SkinnedMesh> = {};
  private cloth: any; private short: any; private sockMap?: CanvasTexture; private bootMap?: CanvasTexture; private bootZones?: CanvasTexture; private faceMap?: CanvasTexture; private faceKey = ''; private inkMap?: CanvasTexture; private base: Record<string, BufferGeometry> = {}; private wearing = new Set<string>();
  private trunk = uniform(0); private limbs = uniform(0); private sockets: Record<string, Vector3> = {}; private hairSway = uniform(new Vector3()); private clothSway = uniform(new Vector3());
  private hairAt = new Vector3(); private hairV = new Vector3(); private clothAt = new Vector3(); private clothV = new Vector3();
  readonly anim = new Animator(); private lastX = 0; private lastVx = 0; private seed: number; private gaze = { yaw: 0, pitch: 0 };
  private inv = new Matrix4();

  constructor(model: Object3D, seed = 0) {
    this.seed = seed; this.rig = cloneRig(model); this.root.add(this.rig); this.root.updateMatrixWorld(true);
    const skins: SkinnedMesh[] = [];
    this.rig.traverse(o => { if ((o as Bone).isBone) this.bones[o.name] = o as Bone; if ((o as SkinnedMesh).isSkinnedMesh) skins.push(o as SkinnedMesh); });
    for (const [n, b] of Object.entries(this.bones)) this.rest[n] = b.getWorldQuaternion(new Quaternion());
    this.armature = this.bones.hips.parent!; this.rest['*'] = this.armature.getWorldQuaternion(new Quaternion()); this.inv.copy(this.armature.matrixWorld).invert();
    for (const m of skins) {
      m.frustumCulled = false; m.castShadow = true; this.pieces[m.name] = m; this.base[m.name] = m.geometry;
      const line = new SkinnedMesh(m.geometry); line.bind(m.skeleton, m.bindMatrix); line.position.copy(m.position); line.quaternion.copy(m.quaternion); line.scale.copy(m.scale);
      line.frustumCulled = false; line.name = m.name + '_linha'; m.parent!.add(line); this.lines[m.name] = line;
    }
    this.proportion();
  }
  // Three builds, only for the eye: the box of the physics is one.
  private build(id: number) {
    const k = [-1, 0, 1][id] ?? 0; this.trunk.value = k < 0 ? -.0055 : k * .0085; this.limbs.value = k < 0 ? -.0042 : k * .0062;
    for (const [n, s] of [['armL', 1], ['armR', -1]] as const) { const b = this.bones[n]; if (!this.sockets[n]) this.sockets[n] = b.position.clone(); b.position.copy(this.sockets[n]); b.position.x += s * k * (k < 0 ? .005 : .009); }
  }
  private proportion() { this.bones.head.scale.setScalar(HEAD); this.bones.handL.scale.setScalar(1.04); this.bones.handR.scale.setScalar(1.04); }

  // Borrow a shape from a pack and give it a contour, once per athlete.
  private take(name: string, geometry = armario.shape(name)?.geometry) {
    if (!geometry) return false; const old = this.pieces[name]; if (old) { if (old.geometry !== geometry) { old.geometry = geometry; this.lines[name].geometry = geometry; } return true; }
    const m = this.pieces[name] = armario.bind(name, this.bones, geometry), l = this.lines[name] = armario.bind(name, this.bones, geometry); l.name = name + '_linha'; m.castShadow = true; this.armature.add(m, l); return true;
  }
  // Packs still to be loaded for this look. Empty means it can be worn now.
  needs(look: Look) { return armario.missing(armario.names(armario.wear(look), n => !!this.base[n])); }
  private painted = new Map<string, { o: Paint; main: any; line: any }>();
  dress(look: Look) {
    this.look = { ...look }; const w = armario.wear(look), hat = w.hat, plasma = w.hair === 'cabelo_plasma', silver = plasma && look.hair === 21;
    const skin = KIT.tones[look.skin] ?? KIT.tones[0], hairColor = plasma ? silver ? '#cfdcf5' : '#3fe0cf' : look.hairColor;
    this.cloth = pano.shirt(look, this.cloth); this.short = pano.shorts(look, this.short);
    const sock = pano.sock(look, this.sockMap), boot = pano.boot(look, this.bootMap, this.bootZones); this.sockMap = sock.map; this.bootMap = boot.map; this.bootZones = boot.zones; const fin = (cat: string) => finishOf(cat, Number(look[cat] ?? 0)), flesh = fin('skin'); this.faceKey = ''; this.mood('foco', false); const ink = TATTOOS[Number(look.tattoo ?? 0)]; if (ink) this.inkMap = pano.tattoo(ink, skin, this.inkMap);
    for (const n of Object.keys(this.pieces)) this.pieces[n].visible = this.lines[n].visible = false; this.wearing.clear();
    // A piece that did not change keeps its material: only what is new has to be learned by the graphics card.
    const same = (a: Paint, b: Paint) => { const A = a as any, B = b as any; return [...new Set([...Object.keys(A), ...Object.keys(B)])].every(k => A[k] === B[k]); };
    const set = (names: string[], o: Paint) => { const old = this.painted.get(names[0]); if (old && same(old.o, o) && names.every(n => !this.pieces[n] || this.pieces[n].material === old.main && this.lines[n].material === old.line) && names.some(n => this.pieces[n])) { for (const n of names) if (this.pieces[n]) { this.pieces[n].visible = this.lines[n].visible = true; this.wearing.add(n); } return; }
      const main = paint(o), line = contour(o); this.painted.set(names[0], { o, main, line }); for (const n of names) { if (!this.pieces[n] && !this.take(n)) continue; const m = this.pieces[n]; (m.material as any)?.dispose?.(); m.material = main; (this.lines[n].material as any)?.dispose?.(); this.lines[n].material = line; m.visible = this.lines[n].visible = true; this.wearing.add(n); } };
    const sway = this.clothSway, trunk = this.trunk as any, limbs = this.limbs as any, metal = !!this.cloth.god, shirt = w.cut ? 'camisa_' + w.cut : 'camisa', neck = w.cut ? 'gola_' + w.cut : 'gola'; this.build(Number(look.build ?? 1));
    set(['rosto'], { base: skin, decal: this.faceMap, gloss: 'skin', line: .85, fin: undefined }); set(['bracoL', 'bracoR'], { base: skin, decal: ink ? this.inkMap : undefined, gloss: 'skin', bulk: limbs, fin: flesh }); set(['coxaL', 'coxaR'], { base: skin, gloss: 'skin', bulk: limbs, fin: flesh }); if (w.cut === 'regata') set(['ombros'], { base: skin, gloss: 'skin', bulk: limbs, fin: flesh });
    set([shirt], { map: this.cloth.map, glow: this.cloth.lit ? this.cloth.glow : undefined, ink: inkFor(this.cloth.main), sway, bulk: trunk, relief: shirtRelief(), over: .06, fin: this.cloth.fin, zones: this.cloth.zones }); set([neck], { base: w.cut === 'capuz' ? this.cloth.main : this.cloth.trim, gloss: metal ? 'metal' : 'cloth', line: .7, ink: INK, bulk: trunk });
    set(['short'], { map: this.short.map, glow: this.short.lit ? this.short.glow : undefined, ink: inkFor(this.short.base), sway, bulk: trunk, relief: shortRelief(), fin: this.short.fin, zones: this.short.zones });
    set(['meiaL', 'meiaR'], { map: sock.map, ink: inkFor(sock.base), bulk: limbs, relief: sockRelief() }); set(['chuteiraL', 'chuteiraR'], { map: boot.map, gloss: 'boot', ink: inkFor(boot.base), relief: bootRelief(), fin: boot.fin, zones: boot.zones });
    set(['solaL', 'solaR'], { base: boot.sole, gloss: 'boot', line: .8 }); set(['cadarcoL', 'cadarcoR'], { base: boot.lace, line: .4, emit: boot.lit ? .5 : 0 });
    if (w.hair && (this.base[w.hair] || armario.shape(w.hair))) {
      const g = this.base[w.hair] ?? armario.shape(w.hair)!.geometry; this.take(w.hair, armario.press(w.hair, g, hat)); const tip = plasma ? silver ? '#8fa6ff' : '#ffe9a0' : look.hair2 ? String(look.hair2) : undefined;
      set([w.hair], { base: hairColor, gloss: 'hair', tip, shade: plasma ? silver ? '#8d9cd0' : '#5aa0b8' : undefined, ink: plasma ? '#0b3a4a' : inkFor(hairColor), sway: this.hairSway, emit: plasma ? .16 : look.hair === 16 ? .12 : 0, line: 1.05, hot: plasma ? .8 : .5, fin: fin('hair') });
    }
    if (w.beard) set([w.beard], { base: hairColor, gloss: 'hair', line: .7, ink: inkFor(hairColor), hot: .3 });
    if (hat) set([hat.model], look.hat === 1 ? { base: this.cloth.trim, line: .8 } : { base: hat.c[0], tip: hat.c[1] === hat.c[0] ? undefined : hat.c[1], gloss: hat.metal ? 'metal' : 'cloth', emit: hat.emit, line: hat.god === 'sol' ? .55 : .85, ink: hat.metal ? hat.c[0] === '#f2c55c' || hat.c[0] === '#c98a3c' ? '#5b3410' : '#2b3650' : inkFor(hat.c[0]), fin: fin('hat') });
    if (w.glass) { const g = GLASSES[look.eyes]; set(['oculos_' + w.glass], { base: g.frame, gloss: 'metal', line: .45 }); set(['lente_' + w.glass], { base: g.lens, gloss: 'boot', line: .3, emit: g.emit, hot: .3, fin: fin('eyes') }); }
    if (w.gear) { const c = gearOf(Number(look.gear))!.c; set(w.both ? [w.gear + 'L', w.gear + 'R'] : [w.gear + 'L'], { base: c, line: .65, ink: inkFor(c), bulk: limbs, fin: fin('gear') }); }
    if (w.back) { const b = backOf(Number(look.back))!; set(['costas_' + w.back], { base: b.c[0], emit: b.emit, ink: inkFor(b.c[0]), bulk: undefined, gloss: w.back === 'foguete' ? 'metal' : 'cloth', fin: fin('back') }); }
  }
  get god() { return this.look.hat === 13; }
  crown(alpha: number) { const on = this.god && alpha > .02; for (const m of [this.pieces.coroa, this.lines.coroa]) if (m) { m.visible = on; } }
  private mood(m: Mood, blink: boolean) {
    const k = m + blink; if (k === this.faceKey) return; this.faceKey = k;
    const plasma = this.look.hair === 19 || this.look.hair === 21, dark = plasma ? this.look.hair === 21 ? '#5a6aa8' : '#1c8f86' : '#' + new Color(this.look.hairColor).multiplyScalar(.42).getHexString();
    this.faceMap = pano.face(this.look, m, blink, plasma ? dark : '#1a1512', this.faceMap);
  }

  update(s: State, t: Tick) {
    const { dt } = t, U = this.unit = s.height / PX / tall(HEAD), time = t.now / 1000 + this.seed, still = t.still, A = this.anim, cx = s.x + s.width / 2, jumped = Math.abs(cx - this.lastX) > 60;
    const rx = wx(cx), ry = wy(s.y + s.height), cheer = s.celebrate > 0, sad = s.celebrate < 0;
    A.update(s, { dt, time, unit: U, still, counting: t.counting, since: t.since, tired: t.tired, push: t.push, force: t.force, party: t.party ?? partyOf(this.look), ended: t.ended, ball: t.ball ? { dx: (t.ball.x - cx) * s.facing, dy: s.y - t.ball.y + 13, vy: t.ball.vy ?? 0 } : undefined });
    const yaw = A.yaw * Math.PI / 180, sn = Math.sin(yaw), co = Math.cos(yaw); this.root.position.set(rx, ry, 0); this.root.rotation.set(0, yaw, 0); this.root.scale.setScalar(U);
    // The eyes follow the ball and the head stays turned to the camera.
    let pitch = 0, turn = 0; if (t.ball && !cheer && !sad && !t.force) { const by = wy(t.ball.y) - (ry + .88 * U), bx = (wx(t.ball.x) - rx) * s.facing; pitch = -clamp(Math.atan2(by, Math.max(.5, Math.abs(bx))) * 180 / Math.PI, -28, 34) * .8; turn = bx < 0 ? -26 : 0; }
    const ease = 1 - Math.exp(-dt * 9), side = t.force ? 0 : -26 - 12 * A.run + turn; this.gaze.pitch += (pitch - this.gaze.pitch) * ease; this.gaze.yaw += (s.facing * side - this.gaze.yaw) * ease;
    const foot = s.frame ? footAt({ x: s.x, y: s.y, width: s.width, height: s.height, facing: s.facing, scale: s.scale }, s.frame) : null;
    this.apply({ near: A.near, body: A.body, frame: s.frame, w: A.w, feet: A.feet, gaze: this.gaze, contact: foot ? lat => { const c = cover(wx(foot.x), wy(foot.y), lat, { x: rx, y: ry }, yaw, U, t.camera); return new Vector3(c.x, c.y, c.z); } : undefined });
    this.frame = s.frame; this.mood(t.mood ?? A.mood, !still && (time * .97) % 3.4 < .11);
    this.crown(!s.frame || s.frame >= 13 ? 1 : s.frame <= 2 ? 1 - s.frame / 2 : s.frame >= 9 ? (s.frame - 8) / 5 : 0);
    this.swing(dt, still ? 0 : 1, jumped ? 0 : s.vx, s.grounded ? 0 : s.vy, sn, co, time); this.lastX = cx; this.lastVx = s.vx;
  }

  apply(m: Motion) {
    const p = this.pose.value = solve(m), q: Record<string, Quaternion> = {}, tmp = new Quaternion();
    for (const [name, b] of Object.entries(this.bones)) {
      const mine = q[name] = p.turn[name].clone().multiply(this.rest[name]), parent = b.parent as Bone, up = parent.isBone ? q[parent.name] : this.rest['*'];
      b.quaternion.copy(tmp.copy(up).invert().multiply(mine));
    }
    this.bones.hips.position.copy(p.hips).applyMatrix4(this.inv);
    this.root.updateMatrixWorld(true); this.instep.copy(p.instep).applyMatrix4(this.root.matrixWorld); this.waist.copy(p.hips).applyMatrix4(this.root.matrixWorld);
  }
  // Springs for hair and loose cloth. They only bend the drawing.
  private swing(dt: number, on: number, vx: number, vy: number, sn: number, co: number, time: number) {
    const ax = clamp(-vx * .012 - (vx - this.lastVx) * .02, -.10, .10), ay = clamp(vy * .010, -.07, .08), flutter = Math.abs(vx) * .0022 * Math.sin(time * 23);
    const pull = (at: Vector3, v: Vector3, k: number, c: number, gx: number, gy: number, out: Vector3) => {
      const wind = new Vector3(gx * sn, gy, gx * co); // world to model
      const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
      for (let i = 0; i < n; i++) { v.addScaledVector(wind.clone().sub(at), k * h).multiplyScalar(Math.exp(-c * h)); at.addScaledVector(v, h); }
      out.copy(at).multiplyScalar(on);
    };
    pull(this.hairAt, this.hairV, 260, 11, ax * .75, ay * .7, this.hairSway.value as Vector3);
    pull(this.clothAt, this.clothV, 210, 13, ax * .34 + flutter * .5, ay * .55, this.clothSway.value as Vector3);
  }
  setShadow(on: boolean) { for (const m of Object.values(this.pieces)) (m as Mesh).castShadow = on; }
}
