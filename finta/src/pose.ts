// The skeleton in motion. Pure maths: a pose goes in, one model-space turn per bone comes out.
// Model space: Y up, the athlete faces +Z, its left is +X, one unit from sole to skull. Numbers match assets-src/atleta.py.
import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';

export type Side = 'L' | 'R';
export const SIDES: Side[] = ['L', 'R'];
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const RAD = Math.PI / 180, S45 = Math.SQRT1_2;
export const REST = {
  hips: V(0, .5, 0), spine: V(0, .545, 0), chest: V(0, .625, -.004), neck: V(0, .765, -.012), head: V(0, .822, -.002),
  shoulder: V(.12, .74, -.008), arm: V(S45, -S45, 0), hip: V(.052, .478, 0), knee: V(.056, .27, .006), ankle: V(.058, .062, -.012),
};
const THIGH = REST.knee.distanceTo(REST.hip), SHIN = REST.ankle.distanceTo(REST.knee);
// Point of the boot that meets the ball, from the ankle: forward and down.
export const INSTEP = { fwd: .072, down: .012 };
const KIT = 1 / 214; // the 2D rig measures the same body in 214 units

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
type Keys = [number, number][];
// Keyframes with soft tangents, so nothing changes speed in one frame.
export function key(k: Keys, f: number): number {
  let i = k.findIndex(([n]) => n >= f);
  if (i <= 0) return k[i < 0 ? k.length - 1 : 0][1];
  const slope = (j: number) => j <= 0 || j >= k.length - 1 ? 0 : (k[j + 1][1] - k[j - 1][1]) / (k[j + 1][0] - k[j - 1][0]);
  const [a, v] = k[i - 1], [b, w] = k[i], h = b - a, t = (f - a) / h, m = slope(i - 1) * h, n = slope(i) * h;
  return (1 + 2 * t) * (1 - t) ** 2 * v + t * (1 - t) ** 2 * m + t * t * (3 - 2 * t) * w + t * t * (t - 1) * n;
}

const KICK: Record<string, Keys> = {
  toe: [[0, 0], [2, 52], [3, 66], [4, 34], [5, 12], [6, -6], [7, -18], [9, -24], [13, 0], [17, 0]],
  drop: [[0, 0], [3, 7], [5, 9], [7, 4], [9, 1], [17, 0]],
  lean: [[0, 4], [2, -7], [3, -9], [5, 4], [7, -5], [9, -13], [13, 0], [17, 4]],
  hips: [[0, 0], [2, -26], [3, -34], [5, -2], [7, 20], [9, 27], [13, 10], [17, 0]],   // near side back, then through
  chest: [[0, 0], [2, 20], [3, 27], [5, 4], [7, -18], [9, -26], [13, -8], [17, 0]],
  roll: [[0, 0], [3, 5], [6, -7], [9, -10], [13, -3], [17, 0]],
  nearSwing: [[0, -16], [3, 34], [5, -8], [7, -46], [9, -58], [13, -26], [17, -16]],
  nearOut: [[0, 14], [3, 34], [6, 46], [9, 42], [17, 14]],
  farSwing: [[0, 20], [3, -52], [5, 6], [7, 58], [9, 70], [13, 34], [17, 20]],
  farOut: [[0, 14], [3, 62], [6, 40], [9, 24], [17, 14]],
};
export const kickWeight = (f: number) => !f ? 0 : f < 2 ? f / 2 : f > 13 ? Math.max(0, (17 - f) / 4) : 1;

// Run cycle. The foot is planted for DUTY of the cycle while the body travels over it.
export const DUTY = .24, HALF = .165;
export const STRIDE = 2 * HALF / DUTY; // model units travelled in one cycle
interface Foot { fwd: number; up: number; toe: number }
export function runFoot(u: number): Foot {
  u = ((u % 1) + 1) % 1;
  if (u < DUTY) {
    const t = u / DUTY, off = Math.max(0, (t - .55) / .45);
    return { fwd: HALF - 2 * HALF * t, up: .050 * off * off, toe: 46 * off * off - 12 * Math.max(0, 1 - t / .2) };
  }
  // The heel folds under the hip, then the knee drives forward.
  const t = (u - DUTY) / (1 - DUTY), w = Math.sin(Math.PI * t ** .82);
  return { fwd: -HALF * Math.cos(Math.PI * t) - .045 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t), up: .050 * (1 - t) ** 2 + .205 * w, toe: lerp(46, -12, smooth(0, .9, t)) + 26 * w * (1 - t) };
}
export type Arm = [swing: number, flex: number, out: number];
const mixArm = (a: Arm, b: Arm, t: number): Arm => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mixFoot = (a: Foot, b: Foot, t: number): Foot => ({ fwd: lerp(a.fwd, b.fwd, t), up: lerp(a.up, b.up, t), toe: lerp(a.toe, b.toe, t) });

export interface Motion {
  near: Side;            // side of the camera: it owns the kick
  frame: number;         // kick frame, 0 when idle
  run: number; gait: number;
  air: number | null;    // -1 rising fast, 1 falling fast, null on the ground
  land: number; brake: number;
  cheer: number; sad: number; since: number; // seconds since the goal
  time: number;
  ready: number;         // 1 in the match, 0 in a portrait
  // Where the instep must be, in model space, given the sideways offset of the foot.
  contact?: (lat: number) => Vector3;
  gaze: { yaw: number; pitch: number }; // head, relative to the body, in degrees
}
export interface Pose { turn: Record<string, Quaternion>; hips: Vector3; instep: Vector3; knees: Record<Side, Vector3>; reach: number }

const m4 = new Matrix4();
const basis = (dir: Vector3, side: Vector3) => {
  const y = dir.clone().normalize(), x = side.clone().addScaledVector(y, -side.dot(y)).normalize();
  return new Quaternion().setFromRotationMatrix(m4.makeBasis(x, y, V().crossVectors(x, y)));
};
const between = (d0: Vector3, s0: Vector3, d1: Vector3, s1: Vector3) => basis(d1, s1).multiply(basis(d0, s0).invert());
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const turnBy = (x: number, y = 0, z = 0) => new Quaternion().setFromAxisAngle(Y, y * RAD).multiply(new Quaternion().setFromAxisAngle(X, x * RAD)).multiply(new Quaternion().setFromAxisAngle(Z, z * RAD));

export function solve(m: Motion): Pose {
  const near = m.near, far: Side = near === 'L' ? 'R' : 'L', sg = (s: Side) => s === 'L' ? 1 : -1, n = sg(near);
  const w = kickWeight(m.frame), f = m.frame, breathe = Math.sin(m.time * 2.6), ANK = REST.ankle.y;

  const feet: Record<Side, Foot> = { L: { fwd: 0, up: 0, toe: 0 }, R: { fwd: 0, up: 0, toe: 0 } };
  const arms: Record<Side, Arm> = { L: [4, 14, 11], R: [4, 14, 11] };
  let drop = 0, lean = 0, hipYaw = 0, chestYaw = 0, roll = 0, headPitch = 0, spread = 0, sorrow = 0;
  if (m.ready) {
    feet[near].fwd = -.052; feet[far].fwd = .060; spread = .020;
    drop = .030 + .004 * breathe; lean = 9; hipYaw = n * -6; chestYaw = n * 8; headPitch = -6;
    arms[near] = [-22 + breathe * 1.5, 62, 20]; arms[far] = [20 - breathe * 1.5, 66, 20];
  }
  if (m.run) {
    const r = m.run, g = m.gait, s = Math.sin(2 * Math.PI * g + .75);
    feet[near] = mixFoot(feet[near], runFoot(g), r); feet[far] = mixFoot(feet[far], runFoot(g + .5), r);
    drop = lerp(drop, .030 - .030 * Math.abs(Math.sin(2 * Math.PI * g + .5)), r);
    lean = lerp(lean, 15, r); spread = lerp(spread, -.012, r);
    hipYaw = lerp(hipYaw, n * 11 * s, r); chestYaw = lerp(chestYaw, n * -20 * s, r); roll = lerp(roll, 4 * Math.cos(2 * Math.PI * g) * n, r);
    headPitch = lerp(headPitch, -11, r);
    arms[near] = mixArm(arms[near], [-58 * s - 6, 88 + 14 * s, 14], r); arms[far] = mixArm(arms[far], [58 * s - 6, 88 - 14 * s, 14], r);
  }
  if (m.brake) { lean = lerp(lean, -10, m.brake); drop += .02 * m.brake; }
  if (m.air !== null) {
    const a = (clamp(m.air, -1, 1) + 1) / 2;
    feet[near] = mixFoot({ fwd: .075, up: .225, toe: 34 }, { fwd: .055, up: .070, toe: 6 }, a);
    feet[far] = mixFoot({ fwd: -.110, up: .075, toe: 62 }, { fwd: -.060, up: .045, toe: 24 }, a);
    drop = 0; lean = lerp(10, -2, a); hipYaw = n * -8; chestYaw = n * 10; roll = 0; headPitch = lerp(-16, 4, a);
    arms[near] = mixArm([-36, 58, 34], [-28, 30, 66], a); arms[far] = mixArm([88, 60, 30], [38, 30, 70], a);
  }
  drop += .062 * m.land; lean += 7 * m.land;
  if (m.sad) {
    // Hands on the head, chest open, looking away.
    const s = m.sad * smooth(.05, .45, m.since), sway = Math.sin(m.time * 1.7);
    drop = lerp(drop, .018, s); lean = lerp(lean, -5 + sway, s); headPitch = lerp(headPitch, 17, s); hipYaw = lerp(hipYaw, 0, s); chestYaw = lerp(chestYaw, 0, s);
    for (const side of SIDES) arms[side] = mixArm(arms[side], [146, 104, 44], s);
    sorrow = s;
  }
  if (m.cheer) {
    // Crouch, leap with both fists up, then short hops.
    const c = m.cheer, t = m.since, beat = Math.max(0, t - .16) * 7.4, hop = Math.abs(Math.sin(beat / 2)), up = smooth(.06, .24, t);
    drop = lerp(drop, .05 * (1 - up) - .070 * hop * up, c); lean = lerp(lean, lerp(16, -9, up), c); headPitch = lerp(headPitch, lerp(8, -15, up), c);
    hipYaw = lerp(hipYaw, 0, c); chestYaw = lerp(chestYaw, 9 * Math.sin(beat / 2) * n, c); spread = lerp(spread, .028, c);
    for (const side of SIDES) {
      const lift = hop * up, me = side === near ? 1 : -1;
      arms[side] = mixArm(arms[side], [lerp(-30, 158 + 10 * me * Math.sin(beat), up), lerp(70, 34, up), lerp(16, 26, up)], c);
      feet[side] = mixFoot(feet[side], { fwd: me * -.04, up: .075 * lift + (me > 0 ? .06 * lift : 0), toe: 40 * lift }, c);
    }
  }
  if (w) {
    drop = lerp(drop, key(KICK.drop, f) * KIT * (m.air === null ? 1 : 0), w); lean = lerp(lean, key(KICK.lean, f), w);
    hipYaw = lerp(hipYaw, -n * key(KICK.hips, f), w); chestYaw = lerp(chestYaw, -n * key(KICK.chest, f), w); roll = lerp(roll, n * key(KICK.roll, f), w);
    headPitch = lerp(headPitch, 13, w * smooth(9, 5, f)); spread = lerp(spread, .010, w);
    arms[near] = mixArm(arms[near], [key(KICK.nearSwing, f), 40, key(KICK.nearOut, f)], w); arms[far] = mixArm(arms[far], [key(KICK.farSwing, f), 48, key(KICK.farOut, f)], w);
    if (m.air === null) feet[far] = mixFoot(feet[far], { fwd: .020, up: 0, toe: 0 }, w);
  }

  const turn: Record<string, Quaternion> = {};
  const qh = turn.hips = turnBy(lean * .35, hipYaw, roll);
  const hips = REST.hips.clone(); hips.y -= drop;
  // Ankle targets in model space.
  const target = {} as Record<Side, Vector3>, toe = {} as Record<Side, number>;
  let instep = V();
  for (const side of SIDES) {
    const lat = sg(side) * (REST.ankle.x + spread), k = feet[side];
    toe[side] = k.toe; target[side] = V(lat, ANK + k.up, k.fwd + REST.ankle.z);
    if (side === near && w && m.contact) {
      const a = lerp(k.toe, key(KICK.toe, f), w), c = Math.cos(a * RAD), s = Math.sin(a * RAD), p = m.contact(lat);
      toe[side] = a;
      target[side].lerp(V(p.x, p.y + INSTEP.fwd * s + INSTEP.down * c, p.z - INSTEP.fwd * c + INSTEP.down * s), w);
    }
  }
  // The hips step towards a foot that would be out of reach.
  const socket = (side: Side) => V(sg(side) * REST.hip.x, REST.hip.y - REST.hips.y, REST.hip.z).applyQuaternion(qh).add(hips);
  const LEG = THIGH + SHIN - .0015;
  for (const side of w ? [far, near] : SIDES) {
    const h = socket(side), a = target[side], dy = h.y - a.y, dx = h.x - a.x, span = Math.sqrt(Math.max(0, LEG * LEG - dy * dy - dx * dx)), dz = a.z - h.z;
    if (Math.abs(dz) > span) hips.z += dz - Math.sign(dz) * span;
    const d = socket(side).distanceTo(a);
    if (d > LEG + .0005) hips.y -= Math.min(.09, d - LEG) * .9;
  }
  const knees = {} as Record<Side, Vector3>; let reach = 0;
  for (const side of SIDES) {
    const h = socket(side), a = target[side], line = a.clone().sub(h), d = Math.min(LEG, line.length()); line.normalize();
    const along = (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * d), out = Math.sqrt(Math.max(0, THIGH * THIGH - along * along));
    const open = V(1, 0, 0).applyAxisAngle(Y, sg(side) * 7 * RAD), bend = V().crossVectors(line, open).normalize();
    const knee = h.clone().addScaledVector(line, along).addScaledVector(bend, out), ankle = h.clone().addScaledVector(line, d);
    knees[side] = knee; if (side === near) reach = ankle.distanceTo(a);
    const hinge = V().crossVectors(bend, line).normalize(), r0 = V(sg(side) * REST.hip.x, REST.hip.y, REST.hip.z), r1 = V(sg(side) * REST.knee.x, REST.knee.y, REST.knee.z), r2 = V(sg(side) * REST.ankle.x, REST.ankle.y, REST.ankle.z);
    turn['thigh' + side] = between(r1.clone().sub(r0), X, knee.clone().sub(h), hinge);
    turn['shin' + side] = between(r2.clone().sub(r1), X, ankle.clone().sub(knee), hinge);
    turn['foot' + side] = turnBy(toe[side], sg(side) * (w && side === near ? 0 : 7));
    if (side === near) instep = ankle.add(V(0, -INSTEP.down, INSTEP.fwd).applyQuaternion(turnBy(toe[side])));
  }
  turn.spine = turnBy(lean * .72, hipYaw + chestYaw * .45, roll * .3);
  const qc = turn.chest = turnBy(lean, hipYaw + chestYaw, -roll * .4);
  turn.neck = turnBy(lean * .5 + headPitch * .4 + m.gaze.pitch * .3, (hipYaw + chestYaw) * .5 + m.gaze.yaw * .4);
  turn.head = turnBy(headPitch + m.gaze.pitch, (hipYaw + chestYaw) * .15 + m.gaze.yaw, 0);
  for (const side of SIDES) {
    const k = sg(side), [swing, flex, out] = arms[side], o = out * RAD, a = swing * RAD, b = a + flex * RAD, tuck = Math.max(-.2, o * .35 - flex * RAD * .12) - .62 * sorrow;
    const up = V(k * Math.sin(o), -Math.cos(a) * Math.cos(o), Math.sin(a) * Math.cos(o)).applyQuaternion(qc);
    const fore = V(k * Math.sin(tuck), -Math.cos(b) * Math.cos(tuck), Math.sin(b) * Math.cos(tuck)).applyQuaternion(qc);
    const r = V(k * S45, -S45, 0), hinge0 = V().crossVectors(r, Z).normalize(), hinge = V().crossVectors(up, fore).normalize();
    turn['arm' + side] = between(r, hinge0, up, hinge);
    turn['fore' + side] = between(r, hinge0, fore, hinge);
    turn['hand' + side] = turn['fore' + side].clone();
  }
  return { turn, hips, instep, knees, reach };
}
