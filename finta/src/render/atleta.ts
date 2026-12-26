// One athlete: model, clothes, motion memory. It reads a character of the match and never writes to it.
import { Bone, CanvasTexture, Color, Group, Matrix4, Object3D, Quaternion, SkinnedMesh, Vector2, Vector3, type BufferGeometry, type Mesh } from 'three/webgpu';
import { uniform } from 'three/tsl';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import * as KIT from '../data/kit.ts';
import type { Look } from '../data/kit.ts';
import { foot as footAt } from '../sim/field.ts';
import { paint, type Paint } from './tinta';
import * as armario from './armario';
import { GLASSES, TATTOOS, backOf, gearOf, partyOf } from '../data/wardrobe.ts';
import * as pano from './pano';
import { finishOf } from '../data/acabamentos.ts';
import { bootRelief, shirtRelief, shortRelief, sockRelief } from './relevo.ts';
import { solve, type Motion, type Pose } from './pose';
import { clamp, type Mood } from './clips';
import { Animator, type State } from './animator';
import { cover, HANDS, HEAD, PX, tall, wx, wy } from './mundo';
export type { State } from './animator';

export interface Tick { now: number; dt: number; camera: Vector3; ball?: { x: number; y: number; vy?: number }; counting?: boolean; still?: boolean; since?: number; tired?: number; push?: number; force?: { id: string; t: number }; mood?: Mood; party?: string; ended?: 'win' | 'loss' | 'tie' | null }

// The colours of the wardrobe are flat paint; flesh and eyes need the values of the real thing.
const FLESH = ['#bd9076', '#c9a08a', '#ac7e64', '#8c614a', '#724b38', '#5e3e2f', '#4b3227', '#3a2921'], IRIS: Record<number, string> = { 0: '#2c1a10', 1: '#5a3a20', 2: '#5f8094', 3: '#7a3a1e', 4: '#4d7a4c', 5: '#a8712c' };
type Face = Record<string, number>;
const MOODS: Record<Mood, Face> = { foco: { raiva: .28 }, esforco: { raiva: .7, grita: .22 }, susto: { grita: .5, triste: .35 }, raiva: { raiva: .9, grita: .55 }, alegria: { sorri: 1, grita: .12 }, deboche: { sorri: .42, raiva: .32 }, tristeza: { triste: 1 }, dor: { triste: .6, raiva: .55, pisca: .55 }, confianca: { sorri: .3, raiva: .22 } };
const smile: Face = { sorri: .75 }, smirk: Face = { sorri: .38, raiva: .2 }, REST_MOUTH: (Face | undefined)[] = [undefined, smile, smirk, { grita: .35, triste: .2 }, undefined, { raiva: .55, grita: .1 }, { raiva: 0 }, smile, smirk, { triste: .45 }, { grita: .6, raiva: .4 }, smile, smile];

export class Athlete {
  readonly root = new Group();
  readonly pose: { value: Pose | null } = { value: null };
  readonly instep = new Vector3(); readonly waist = new Vector3();
  look!: Look; unit = 1; frame = 0;
  private rig: Object3D; private bones: Record<string, Bone> = {}; private rest: Record<string, Quaternion> = {}; private armature!: Object3D;
  private pieces: Record<string, SkinnedMesh> = {};
  private cloth: any; private short: any; private sockMap?: CanvasTexture; private bootMap?: CanvasTexture; private bootZones?: CanvasTexture; private faceMap?: CanvasTexture; private inkMap?: CanvasTexture; private base: Record<string, BufferGeometry> = {}; private wearing = new Set<string>();
  private trunk = uniform(0); private limbs = uniform(0); private sockets: Record<string, Vector3> = {}; private hairSway = uniform(new Vector3()); private clothSway = uniform(new Vector3());
  private hairAt = new Vector3(); private hairV = new Vector3(); private clothAt = new Vector3(); private clothV = new Vector3();
  readonly anim = new Animator(); private lastX = 0; private lastVx = 0; private seed: number; private gaze = { yaw: 0, pitch: 0 };
  private inv = new Matrix4();

  constructor(model: Object3D, seed = 0) {
    this.seed = seed; this.rig = cloneRig(model); this.root.add(this.rig); this.root.updateMatrixWorld(true);
    const skins: SkinnedMesh[] = [];
    this.rig.traverse(o => { if ((o as Bone).isBone) this.bones[o.name] = o as Bone; if ((o as SkinnedMesh).isSkinnedMesh) { armario.flatUv((o as SkinnedMesh).geometry); skins.push(o as SkinnedMesh); } });
    for (const [n, b] of Object.entries(this.bones)) this.rest[n] = b.getWorldQuaternion(new Quaternion());
    this.armature = this.bones.hips.parent!; this.rest['*'] = this.armature.getWorldQuaternion(new Quaternion()); this.inv.copy(this.armature.matrixWorld).invert();
    for (const m of skins) {
      m.frustumCulled = false; m.castShadow = m.receiveShadow = !/^(olho|cilios|dentes)/.test(m.name); m.receiveShadow = true; this.pieces[m.name] = m; this.base[m.name] = m.geometry; if (m.morphTargetDictionary) this.masks.push(m);
    }
    this.proportion();
  }
  // Three builds, only for the eye: the box of the physics is one.
  private build(id: number) {
    const k = [-1, 0, 1][id] ?? 0; this.trunk.value = k < 0 ? -.0010 : k * .0085; this.limbs.value = k < 0 ? -.0042 : k * .0062;
    for (const [n, s] of [['armL', 1], ['armR', -1]] as const) { const b = this.bones[n]; if (!this.sockets[n]) this.sockets[n] = b.position.clone(); b.position.copy(this.sockets[n]); b.position.x += s * k * (k < 0 ? .005 : .009); }
  }
  private proportion() { this.bones.head.scale.setScalar(HEAD); this.bones.handL.scale.setScalar(HANDS); this.bones.handR.scale.setScalar(HANDS); }

  // Borrow a shape from a pack, once per athlete.
  private take(name: string, geometry = armario.shape(name)?.geometry) {
    if (!geometry) return false; const old = this.pieces[name]; if (old) { if (old.geometry !== geometry) old.geometry = geometry; return true; }
    this.armature.add(this.pieces[name] = armario.bind(name, this.bones, geometry)); return true;
  }
  // Packs still to be loaded for this look. Empty means it can be worn now.
  needs(look: Look) { return armario.missing(armario.names(armario.wear(look), n => !!this.base[n])); }
  private painted = new Map<string, { o: Paint; main: any }>();
  dress(look: Look) {
    this.look = { ...look }; const w = armario.wear(look), hat = w.hat, plasma = w.hair === 'cabelo_plasma', silver = plasma && look.hair === 21;
    const skin = FLESH[look.skin] ?? KIT.tones[look.skin] ?? FLESH[0], natural = '#' + new Color(look.hairColor).multiplyScalar(.52).getHexString(), hairColor = plasma ? silver ? '#cfdcf5' : '#3fe0cf' : natural;
    this.cloth = pano.shirt(look, this.cloth); this.short = pano.shorts(look, this.short);
    const sock = pano.sock(look, this.sockMap), boot = pano.boot(look, this.bootMap, this.bootZones); this.sockMap = sock.map; this.bootMap = boot.map; this.bootZones = boot.zones; const fin = (cat: string) => finishOf(cat, Number(look[cat] ?? 0)), flesh = fin('skin'); this.faceMap = pano.face(look, plasma ? silver ? '#5a6aa8' : '#1c8f86' : '#' + new Color(look.hairColor).multiplyScalar(.30).lerp(new Color('#17100c'), .45).getHexString(), this.faceMap); const ink = TATTOOS[Number(look.tattoo ?? 0)]; if (ink) this.inkMap = pano.tattoo(ink, skin, this.inkMap);
    for (const n of Object.keys(this.pieces)) this.pieces[n].visible = false; this.wearing.clear();
    // A piece that did not change keeps its material: only what is new has to be learned by the graphics card.
    const same = (a: Paint, b: Paint) => { const A = a as any, B = b as any; return [...new Set([...Object.keys(A), ...Object.keys(B)])].every(k => A[k] === B[k]); };
    const set = (names: string[], o: Paint) => { const old = this.painted.get(names[0]); if (old && same(old.o, o) && names.every(n => !this.pieces[n] || this.pieces[n].material === old.main) && names.some(n => this.pieces[n])) { for (const n of names) if (this.pieces[n]) { this.pieces[n].visible = true; this.wearing.add(n); } return; }
      const main = paint(o); this.painted.set(names[0], { o, main }); for (const n of names) { if (!this.pieces[n] && !this.take(n)) continue; const m = this.pieces[n]; (m.material as any)?.dispose?.(); m.material = main; m.visible = true; this.wearing.add(n); } };
    const sway = this.clothSway, trunk = this.trunk as any, limbs = this.limbs as any, metal = !!this.cloth.god, shirt = w.cut ? 'camisa_' + w.cut : 'camisa', neck = w.cut ? 'gola_' + w.cut : 'gola'; this.build(Number(look.build ?? 1));
    const cut = w.hair && !plasma ? hairColor : undefined, iris = look.gaze === 13 ? '#f2c55c' : IRIS[look.gaze] ?? KIT.irisTone(look.gaze), grill = look.mouth === 12; set(['rosto'], { base: skin, decal: this.faceMap, gloss: 'skin', roots: cut, dense: /navalha|baixo|moicano/.test(w.hair) ? .92 : .8 });
    for (const s of ['L', 'R']) { const c = look.gaze === 6 && s === 'L' ? '#65e5ff' : iris; set(['olho' + s], { base: c, second: '#' + new Color(c).multiplyScalar(.45).getHexString(), gloss: 'eye', gaze: this.eyes as any, emit: look.gaze > 6 ? .55 : 0 }); } set(['dentes'], { base: grill ? '#d9a441' : '#c9bfae', gloss: grill ? 'metal' : 'teeth' }); set(['cilios'], { gloss: 'lash' });
    set(['bracoL', 'bracoR'], { base: skin, decal: ink ? this.inkMap : undefined, gloss: 'skin', bulk: limbs, fin: flesh }); set(['coxaL', 'coxaR'], { base: skin, leg: true, gloss: 'skin', bulk: limbs, fin: flesh }); if (w.cut === 'regata') set(['ombros'], { base: skin, gloss: 'skin', bulk: limbs, fin: flesh });
    set([shirt], { map: this.cloth.map, glow: this.cloth.lit ? this.cloth.glow : undefined, sway, bulk: trunk, relief: shirtRelief(), over: .03, fin: this.cloth.fin, zones: this.cloth.zones }); set([neck], { base: w.cut === 'capuz' ? this.cloth.main : this.cloth.trim, gloss: metal ? 'metal' : 'cloth', knit: 6, bulk: trunk });
    set(['short'], { map: this.short.map, glow: this.short.lit ? this.short.glow : undefined, sway, bulk: trunk, relief: shortRelief(), knit: 34, fin: this.short.fin, zones: this.short.zones });
    set(['meiaL', 'meiaR'], { map: sock.map, bulk: limbs, relief: sockRelief(), knit: 14 }); set(['chuteiraL', 'chuteiraR'], { map: boot.map, gloss: 'boot', relief: bootRelief(), fin: boot.fin, zones: boot.zones });
    set(['solaL', 'solaR'], { base: boot.sole, gloss: 'boot' }); set(['cadarcoL', 'cadarcoR'], { base: boot.lace, emit: boot.lit ? .5 : 0 });
    if (w.hair && (this.base[w.hair] || armario.shape(w.hair))) {
      const g = this.base[w.hair] ?? armario.shape(w.hair)!.geometry; this.take(w.hair, armario.press(w.hair, g, hat)); const tip = plasma ? silver ? '#8fa6ff' : '#ffe9a0' : look.hair2 ? '#' + new Color(String(look.hair2)).multiplyScalar(.7).getHexString() : undefined;
      set([w.hair], { base: hairColor, gloss: look.hair === 16 ? 'lens' : 'hair', tip, sway: this.hairSway, emit: plasma ? .5 : look.hair === 16 ? .12 : 0, hot: plasma ? .8 : .5, fin: fin('hair') });
    }
    if (w.beard) set([w.beard], { base: hairColor, gloss: 'hair', hot: .3 });
    if (hat) set([hat.model], look.hat === 1 ? { base: this.cloth.trim, knit: 10 } : { base: hat.c[0], tip: hat.c[1] === hat.c[0] ? undefined : hat.c[1], gloss: hat.metal ? 'metal' : 'cloth', emit: hat.emit, knit: 10, fin: fin('hat') });
    if (w.glass) { const g = GLASSES[look.eyes]; set(['oculos_' + w.glass], { base: g.frame, gloss: 'metal' }); set(['lente_' + w.glass], { base: g.lens, gloss: 'lens', emit: g.emit, fin: fin('eyes') }); }
    if (w.gear) { const c = gearOf(Number(look.gear))!.c; set(w.both ? [w.gear + 'L', w.gear + 'R'] : [w.gear + 'L'], { base: c, knit: 8, bulk: limbs, fin: fin('gear') }); }
    if (w.back) { const b = backOf(Number(look.back))!; set(['costas_' + w.back], { base: b.c[0], emit: b.emit, gloss: w.back === 'foguete' ? 'metal' : w.back === 'prancha' || w.back === 'violao' ? 'boot' : 'cloth', knit: 14, fin: fin('back') }); }
  }
  get god() { return this.look.hat === 13; }
  crown(alpha: number) { const on = this.god && alpha > .02; const m = this.pieces.coroa; if (m) m.visible = on; }
  // The face: real flesh that moves. Every mood is a mixture of five shapes, and the lids close by themselves.
  private masks: SkinnedMesh[] = []; private feel: Record<string, number> = { pisca: 0, sorri: 0, grita: 0, raiva: 0, triste: 0 }; private eyes = uniform(new Vector2()); private dart = { x: 0, y: 0, at: 0 };
  private mood(m: Mood, blink: boolean, dt: number, time: number, yaw: number, pitch: number) {
    const to = m === 'foco' ? REST_MOUTH[this.look?.mouth] ?? MOODS.foco : MOODS[m], k = 1 - Math.exp(-dt * 13); for (const n of Object.keys(this.feel)) this.feel[n] += ((n === 'pisca' && blink ? 1 : to[n] ?? 0) - this.feel[n]) * (n === 'pisca' ? 1 - Math.exp(-dt * 34) : k);
    for (const f of this.masks) for (const [n, i] of Object.entries(f.morphTargetDictionary!)) f.morphTargetInfluences![i] = this.feel[n] ?? 0;
    if (time > this.dart.at) { this.dart = { x: (Math.random() - .5) * .3, y: (Math.random() - .5) * .2, at: time + .5 + Math.random() * 1.6 }; } const e = this.eyes.value as Vector2, q = 1 - Math.exp(-dt * 26); e.x += (clamp(yaw / 30 + this.dart.x, -1, 1) - e.x) * q; e.y += (clamp(-pitch / 30 + this.dart.y, -.7, .7) - e.y) * q;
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
    this.frame = s.frame; this.mood(t.mood ?? A.mood, !still && (time * .97) % 3.4 < .11, still ? 9 : dt, still ? 0 : time, s.facing * side - this.gaze.yaw, pitch - this.gaze.pitch);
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
