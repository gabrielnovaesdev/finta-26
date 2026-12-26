// One athlete: model, clothes, motion memory. It reads a character of the match and never writes to it.
import { Bone, CanvasTexture, Color, Group, Matrix4, Object3D, Quaternion, SkinnedMesh, Vector3, type Mesh } from 'three/webgpu';
import { uniform } from 'three/tsl';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';
import type { Bridge, Char, Look } from './jogo';
import { contour, inkFor, paint, type Paint } from './tinta';
import * as pano from './pano';
import { clamp, kickWeight, lerp, solve, STRIDE, type Motion, type Pose } from './pose';
import { cover, PX, tall, wx, wy, type Version } from './mundo';

const RAD = Math.PI / 180;
export interface Tick { now: number; dt: number; camera: Vector3; ball?: { x: number; y: number }; counting?: boolean; still?: boolean; since?: number }
export interface State { x: number; y: number; vx: number; vy: number; frame: number; grounded: boolean; facing: number; celebrate: number; scale: number; width: number; height: number }

export class Athlete {
  readonly root = new Group();
  readonly pose: { value: Pose | null } = { value: null };
  readonly instep = new Vector3();
  look!: Look; version!: Version; unit = 1; frame = 0;
  private rig: Object3D; private bones: Record<string, Bone> = {}; private rest: Record<string, Quaternion> = {}; private armature!: Object3D;
  private pieces: Record<string, SkinnedMesh> = {}; private lines: Record<string, SkinnedMesh> = {};
  private cloth: any; private short: any; private sockMap?: CanvasTexture; private bootMap?: CanvasTexture; private faceMap?: CanvasTexture; private faceKey = '';
  private hairSway = uniform(new Vector3()); private clothSway = uniform(new Vector3());
  private hairAt = new Vector3(); private hairV = new Vector3(); private clothAt = new Vector3(); private clothV = new Vector3();
  private yaw = 0; private gait = 0; private run = 0; private land = 0; private brake = 0; private wasAir = false; private lastX = 0; private lastVx = 0; private lastVy = 0; private seed: number; private gaze = { yaw: 0, pitch: 0 };
  private inv = new Matrix4();

  constructor(model: Object3D, private J: Bridge, seed = 0) {
    this.seed = seed; this.rig = cloneRig(model); this.root.add(this.rig); this.root.updateMatrixWorld(true);
    const skins: SkinnedMesh[] = [];
    this.rig.traverse(o => { if ((o as Bone).isBone) this.bones[o.name] = o as Bone; if ((o as SkinnedMesh).isSkinnedMesh) skins.push(o as SkinnedMesh); });
    for (const [n, b] of Object.entries(this.bones)) this.rest[n] = b.getWorldQuaternion(new Quaternion());
    this.armature = this.bones.hips.parent!; this.rest['*'] = this.armature.getWorldQuaternion(new Quaternion()); this.inv.copy(this.armature.matrixWorld).invert();
    for (const m of skins) {
      m.frustumCulled = false; m.castShadow = true; this.pieces[m.name] = m;
      const line = new SkinnedMesh(m.geometry); line.bind(m.skeleton, m.bindMatrix); line.position.copy(m.position); line.quaternion.copy(m.quaternion); line.scale.copy(m.scale);
      line.frustumCulled = false; line.name = m.name + '_linha'; m.parent!.add(line); this.lines[m.name] = line;
    }
  }
  setVersion(v: Version) { this.version = v; this.bones.head.scale.setScalar(v.head); const h = v.id === 'C' ? 1.10 : v.id === 'B' ? 1.04 : 1; this.bones.handL.scale.setScalar(h); this.bones.handR.scale.setScalar(h); }

  dress(look: Look) {
    this.look = { ...look }; const J = this.J, god = look.clothes === 14;
    const skin = J.tones[look.skin] ?? J.tones[0], hairColor = look.hair === 19 ? '#3fe0cf' : look.hairColor;
    this.cloth = pano.shirt(look, J, this.cloth); this.short = pano.shorts(look, J, this.short);
    const sock = pano.sock(look, J, this.sockMap), boot = pano.boot(look, J, this.bootMap); this.sockMap = sock.map; this.bootMap = boot.map; this.faceKey = ''; this.mood('foco', false);
    const set = (names: string[], o: Paint, shown = true) => {
      const main = paint(o), line = contour(o);
      for (const n of names) { const m = this.pieces[n]; if (!m) continue; (m.material as any)?.dispose?.(); m.material = main; m.visible = shown; this.lines[n].material = line; this.lines[n].visible = shown; }
    };
    const sway = this.clothSway;
    set(['rosto'], { base: skin, decal: this.faceMap, gloss: 'skin', line: .85 }); set(['bracoL', 'bracoR', 'coxaL', 'coxaR'], { base: skin, gloss: 'skin' });
    set(['camisa'], { map: this.cloth.map, glow: god ? this.cloth.glow : undefined, ink: inkFor(this.cloth.main), sway }); set(['gola'], { base: this.cloth.trim, gloss: god ? 'metal' : 'cloth', line: .7, ink: '#0c142e' });
    set(['short'], { map: this.short.map, glow: look.shorts === 13 ? this.short.glow : undefined, ink: inkFor(this.short.base), sway });
    set(['meiaL', 'meiaR'], { map: sock.map, ink: inkFor(sock.base) }); set(['chuteiraL', 'chuteiraR'], { map: boot.map, gloss: 'boot', ink: inkFor(boot.base) });
    set(['solaL', 'solaR'], { base: boot.sole, gloss: 'boot', line: .8 }); set(['cadarcoL', 'cadarcoR'], { base: boot.lace, line: .4, emit: look.shoes === 15 ? .5 : 0 });
    const style = look.hair === 19 ? 'plasma' : look.hair === 1 ? 'raio' : look.hair ? 'classico' : '';
    for (const n of ['plasma', 'raio', 'classico']) set(['cabelo_' + n], { base: hairColor, gloss: 'hair', tip: n === 'plasma' ? '#ffe9a0' : undefined, shade: n === 'plasma' ? '#5aa0b8' : undefined, ink: n === 'plasma' ? '#0b3a4a' : inkFor(hairColor), sway: this.hairSway, emit: n === 'plasma' ? .16 : 0, line: 1.05, hot: n === 'plasma' ? .8 : .5 }, style === n);
    set(['faixa'], { base: J.Kit.palette[look.clothes]?.[1] ?? '#ffffff', line: .8 }, look.hat === 1); set(['coroa'], { base: '#f2c55c', gloss: 'metal', emit: 1.1, line: .55, ink: '#5b3410' }, look.hat === 13);
  }
  get god() { return this.look.hat === 13; }
  crown(alpha: number) { const on = this.god && alpha > .02; for (const m of [this.pieces.coroa, this.lines.coroa]) if (m) { m.visible = on; } }
  private mood(m: pano.Mood, blink: boolean) {
    const k = m + blink; if (k === this.faceKey) return; this.faceKey = k;
    const dark = this.look.hair === 19 ? '#1c8f86' : '#' + new Color(this.look.hairColor).multiplyScalar(.42).getHexString();
    this.faceMap = pano.face(this.look, this.J, m, blink, this.look.hair === 19 ? dark : '#1a1512', this.faceMap);
  }

  static read(J: Bridge, side: 'player' | 'bot'): State {
    const c = J.state[side] as Char, b = J.before[side], k = J.blend, frozen = J.Powers.state.freeze && c.impact;
    const far = Math.abs((b.x ?? c.x) - c.x) > 60 || Math.abs((b.y ?? c.y) - c.y) > 60, mixed = (p: 'x' | 'y') => far ? c[p] : lerp(b[p] ?? c[p], c[p], k);
    const f0 = b.frame ?? c.frame, frame = frozen ? c.impact!.frame : c.frame > f0 && c.frame - f0 < 2 ? lerp(f0, c.frame, k) : c.frame;
    return { x: mixed('x'), y: mixed('y'), vx: c.vx, vy: c.vy, frame, grounded: c.isGrounded, facing: c.facing, celebrate: c.celebrateTimer, scale: c.scale, width: c.width, height: c.height };
  }

  update(s: State, t: Tick) {
    const { dt } = t, U = this.unit = s.height / PX / tall(this.version.head), time = t.now / 1000 + this.seed;
    const cx = s.x + s.width / 2, dx = cx - this.lastX, jumped = Math.abs(dx) > 60, moving = s.grounded && Math.abs(s.vx) > .1 && !t.counting;
    if (jumped) { this.yaw = s.facing * 62; this.run = 0; }
    this.run = clamp(this.run + (moving ? 1 : -1) * dt / .10);
    this.brake = clamp(this.brake + (!moving && this.run > .05 && s.grounded ? 1 : -1) * dt / .08) * this.run;
    this.land = this.wasAir && s.grounded ? clamp(this.lastVy / 7, .35, 1) : Math.max(0, this.land - dt / .20);
    this.wasAir = !s.grounded; if (!s.grounded) this.lastVy = s.vy;
    const w = kickWeight(s.frame), still = t.still, cheer = s.celebrate > 0 ? 1 : 0, sad = s.celebrate < 0 ? 1 : 0;
    // A turn passes through the front, so the player sees the face and not a mirror flip.
    const aim = cheer ? s.facing * 18 : sad ? s.facing * 30 : s.facing * lerp(62, 80, w);
    this.yaw += (aim - this.yaw) * (1 - Math.exp(-dt * (cheer || sad ? 9 : 19))); const yaw = this.yaw * RAD, sn = Math.sin(yaw), co = Math.cos(yaw);
    if (!jumped && moving) this.gait += dx * s.facing / PX / (STRIDE * U * Math.max(.6, Math.abs(sn)));
    const rx = wx(cx), ry = wy(s.y + s.height);
    this.root.position.set(rx, ry, 0); this.root.rotation.set(0, yaw, 0); this.root.scale.setScalar(U);

    let pitch = 0, turn = 0;
    if (t.ball && !cheer && !sad) {
      const by = wy(t.ball.y) - (ry + .88 * U), bx = (wx(t.ball.x) - rx) * s.facing;
      pitch = -clamp(Math.atan2(by, Math.max(.5, Math.abs(bx))) / RAD, -28, 34) * .8; turn = bx < 0 ? -26 : 0;
    }
    const ease = 1 - Math.exp(-dt * 9); this.gaze.pitch += (pitch - this.gaze.pitch) * ease; this.gaze.yaw += (s.facing * (-26 + turn) - this.gaze.yaw) * ease;
    const foot = s.frame ? this.J.foot({ x: s.x, y: s.y, width: s.width, height: s.height, facing: s.facing, scale: s.scale }, s.frame) : null;
    const m: Motion = {
      near: s.facing > 0 ? 'R' : 'L', frame: s.frame, run: this.run, gait: this.gait, air: s.grounded ? null : clamp(s.vy / 6.43, -1, 1), land: still ? 0 : this.land, brake: this.brake * .6,
      cheer, sad, since: t.since ?? 1, time: still ? 0 : time, ready: 1, gaze: { yaw: this.gaze.yaw, pitch: this.gaze.pitch },
      contact: foot ? lat => { const c = cover(wx(foot.x), wy(foot.y), lat, { x: rx, y: ry }, yaw, U, t.camera); return new Vector3(c.x, c.y, c.z); } : undefined,
    };
    this.apply(m); this.frame = s.frame;
    this.mood(cheer ? 'alegria' : sad ? 'tristeza' : s.frame > 0 && s.frame < 10 ? 'esforco' : 'foco', !still && (time * .97) % 3.4 < .11);
    this.crown(!s.frame || s.frame >= 13 ? 1 : s.frame <= 2 ? 1 - s.frame / 2 : s.frame >= 9 ? (s.frame - 8) / 5 : 0);
    this.swing(dt, still ? 0 : 1, jumped ? 0 : s.vx, s.grounded ? 0 : s.vy, sn, co, time);
    this.lastX = cx; this.lastVx = s.vx;
  }

  apply(m: Motion) {
    const p = this.pose.value = solve(m), q: Record<string, Quaternion> = {}, tmp = new Quaternion();
    for (const [name, b] of Object.entries(this.bones)) {
      const mine = q[name] = p.turn[name].clone().multiply(this.rest[name]), parent = b.parent as Bone, up = parent.isBone ? q[parent.name] : this.rest['*'];
      b.quaternion.copy(tmp.copy(up).invert().multiply(mine));
    }
    this.bones.hips.position.copy(p.hips).applyMatrix4(this.inv);
    this.root.updateMatrixWorld(true); this.instep.copy(p.instep).applyMatrix4(this.root.matrixWorld);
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
