// The skeleton in motion. Pure maths: a body of clips.ts goes in, one model-space turn per bone comes out.
// Model space: Y up, the athlete faces +Z, its left is +X, one unit from sole to skull. Numbers match assets-src/real/corpo.py.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { ANK, I, lerp, smooth, SPLAY, type Body } from './clips.ts';

export type Side = 'L' | 'R';
export const SIDES: Side[] = ['L', 'R'];
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const RAD = Math.PI / 180, S45 = Math.SQRT1_2;
export const REST = {
  hips: V(0, .5594, .0035), spine: V(0, .6054, -.0141), chest: V(0, .6750, -.0133), neck: V(0, .8685, .0075), head: V(0, .9227, .0251),
  clav: V(.0128, .8271, .0153), shoulder: V(.1171, .8117, .0112), arm: V(S45, -S45, 0), hip: V(.0602, .5552, -.0023), knee: V(.0665, .3067, .0070), ankle: V(.0696, .0581, -.0137),
};
const THIGH = REST.knee.distanceTo(REST.hip), SHIN = REST.ankle.distanceTo(REST.knee), LEG = THIGH + SHIN - .0015;
export const UPPER = .1465, LOWER = .1512;
const TOEOUT = 8; // the feet of the model already point out this much
// Point of the boot that meets the ball, from the ankle: forward and down.
export const INSTEP = { fwd: .070, down: .012 };
const KICKTOE = [[0, 0], [2, 52], [3, 66], [4, 34], [5, 12], [6, -6], [7, -18], [9, -24], [13, 0], [17, 0]];
const toeAt = (f: number) => { let i = 1; while (i < KICKTOE.length - 1 && KICKTOE[i][0] < f) i++; const [a, v] = KICKTOE[i - 1], [b, w] = KICKTOE[i], t = Math.max(0, Math.min(1, (f - a) / (b - a))); return lerp(v, w, t * t * (3 - 2 * t)); };

export interface Foot { fwd: number; lat: number; up: number; toe: number }
export interface Motion {
  near: Side; body: Body; frame: number; w: number;       // w: weight of the kick
  feet: Record<Side, Foot>;                                // where the soles go, already locked to the ground
  contact?: (lat: number) => Vector3;                      // where the instep must be, given the sideways offset of the foot
  gaze: { yaw: number; pitch: number };                    // head, relative to the body, in degrees
}
export interface Pose { turn: Record<string, Quaternion>; hips: Vector3; instep: Vector3; joints: Record<string, Vector3>; reach: number }

const m4 = new Matrix4();
const basis = (dir: Vector3, side: Vector3) => { const y = dir.clone().normalize(), x = side.clone().addScaledVector(y, -side.dot(y)).normalize(); return new Quaternion().setFromRotationMatrix(m4.makeBasis(x, y, V().crossVectors(x, y))); };
const between = (d0: Vector3, s0: Vector3, d1: Vector3, s1: Vector3) => basis(d1, s1).multiply(basis(d0, s0).invert());
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export const turnBy = (x: number, y = 0, z = 0) => new Quaternion().setFromAxisAngle(Y, y * RAD).multiply(new Quaternion().setFromAxisAngle(X, x * RAD)).multiply(new Quaternion().setFromAxisAngle(Z, z * RAD));

export function solve(m: Motion): Pose {
  const near = m.near, far: Side = near === 'L' ? 'R' : 'L', sg = (s: Side) => s === 'L' ? 1 : -1, n = sg(near), b = m.body, w = m.w;
  const lean = b[I.lean], hipYaw = n * b[I.hip], chestYaw = n * b[I.chest], roll = n * b[I.roll], head = b[I.head];
  const turn: Record<string, Quaternion> = {}, qh = turn.hips = turnBy(lean * .35 + b[I.tuck], hipYaw, roll);
  const hips = REST.hips.clone(); hips.y -= b[I.drop]; hips.z += b[I.fwd]; hips.x += n * b[I.side];
  const target = {} as Record<Side, Vector3>, toe = {} as Record<Side, number>; let instep = V();
  for (const side of SIDES) {
    const k = m.feet[side]; toe[side] = k.toe; target[side] = V(k.lat, ANK + k.up, k.fwd + REST.ankle.z);
    if (side === near && w && m.contact) {
      const a = lerp(k.toe, toeAt(m.frame), w), c = Math.cos(a * RAD), s = Math.sin(a * RAD), p = m.contact(k.lat); toe[side] = a;
      target[side].lerp(V(p.x, p.y + INSTEP.fwd * s + INSTEP.down * c, p.z - INSTEP.fwd * c + INSTEP.down * s), w);
    }
  }
  // The hips step towards a foot that would be out of reach.
  const socket = (side: Side) => V(sg(side) * REST.hip.x, REST.hip.y - REST.hips.y, REST.hip.z).applyQuaternion(qh).add(hips);
  // First the knee gives way a little: a straight leg would drag the whole body after the foot.
  for (const side of SIDES) { if (w && side === near) continue; const h = socket(side), a = target[side], far0 = Math.hypot(a.x - h.x, a.z - h.z), low = h.y - a.y - Math.sqrt(Math.max(0, LEG * LEG - far0 * far0)); if (low > 0) hips.y -= Math.min(.035, low) * (1 - smooth(.012, .15, m.feet[side].up)); }
  for (const side of w ? [far, near] : SIDES) {
    // Only a foot that bears weight, or the kick, pulls the body. It pulls straight towards itself, so the body never lurches. Once the ball is gone, the kick lets go of the hips little by little.
    const pull = w && side === near ? w * (1 - .5 * smooth(9, 13, m.frame)) : 1 - smooth(.012, .15, m.feet[side].up), h = socket(side), a = target[side], dy = h.y - a.y, dx = a.x - h.x, dz = a.z - h.z, far0 = Math.hypot(dx, dz), span = Math.sqrt(Math.max(0, LEG * LEG - dy * dy));
    if (far0 > span) { const k = pull * (1 - span / far0); hips.x += dx * k; hips.z += dz * k; }
    const d = socket(side).distanceTo(a); if (d > LEG + .0005) hips.y -= Math.min(.09, d - LEG) * .9 * pull;
  }
  const joints: Record<string, Vector3> = {}; let reach = 0;
  for (const side of SIDES) {
    const h = socket(side), a = target[side], line = a.clone().sub(h), d = Math.min(LEG, line.length()); line.normalize();
    const along = (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * d), out = Math.sqrt(Math.max(0, THIGH * THIGH - along * along));
    const open = V(1, 0, 0).applyAxisAngle(Y, sg(side) * (7 + b[side === near ? I.kn : I.kf]) * RAD), bend = V().crossVectors(line, open).normalize();
    const knee = h.clone().addScaledVector(line, along).addScaledVector(bend, out), ankle = h.clone().addScaledVector(line, d);
    joints['hip' + side] = h; joints['knee' + side] = knee; joints['ankle' + side] = ankle; if (side === near) reach = ankle.distanceTo(a);
    const hinge = V().crossVectors(bend, line).normalize(), r0 = V(sg(side) * REST.hip.x, REST.hip.y, REST.hip.z), r1 = V(sg(side) * REST.knee.x, REST.knee.y, REST.knee.z), r2 = V(sg(side) * REST.ankle.x, REST.ankle.y, REST.ankle.z);
    turn['thigh' + side] = between(r1.clone().sub(r0), X, knee.clone().sub(h), hinge);
    turn['shin' + side] = between(r2.clone().sub(r1), X, ankle.clone().sub(knee), hinge);
    turn['foot' + side] = turnBy(toe[side], sg(side) * (w && side === near ? 0 : SPLAY)).multiply(turnBy(0, -sg(side) * TOEOUT));
    if (side === near) instep = ankle.clone().add(V(0, -INSTEP.down, INSTEP.fwd).applyQuaternion(turnBy(toe[side])));
  }
  turn.spine = turnBy(lean * .72 + b[I.tuck] * .4, hipYaw + chestYaw * .45, roll * .3 + n * b[I.bend] * .5);
  const qc = turn.chest = turnBy(lean, hipYaw + chestYaw, -roll * .4 + n * b[I.bend]);
  turn.neck = turnBy(lean * .5 + head * .4 + m.gaze.pitch * .3, (hipYaw + chestYaw) * .5 + m.gaze.yaw * .4, b[I.tilt] * .4);
  turn.head = turnBy(head + m.gaze.pitch, (hipYaw + chestYaw) * .15 + m.gaze.yaw + b[I.turn], b[I.tilt]);
  const chest = hips.clone().add(REST.spine.clone().sub(REST.hips).applyQuaternion(qh)).add(REST.chest.clone().sub(REST.spine).applyQuaternion(turn.spine)); joints.chest = chest;
  joints.neck = chest.clone().add(REST.neck.clone().sub(REST.chest).applyQuaternion(qc)); joints.head = joints.neck.clone().add(REST.head.clone().sub(REST.neck).applyQuaternion(turn.neck)).add(V(0, .030, .006).applyQuaternion(turn.head));
  for (const side of SIDES) {
    const k = sg(side), at = side === near ? I.an : I.af, o = b[at + 2] * RAD, a = b[at] * RAD, c = a + b[at + 1] * RAD, tuck = Math.max(-.2, o * .35 - b[at + 1] * RAD * .12) - b[at + 3];
    const up = V(k * Math.sin(o), -Math.cos(a) * Math.cos(o), Math.sin(a) * Math.cos(o)).applyQuaternion(qc), fore = V(k * Math.sin(tuck), -Math.cos(c) * Math.cos(tuck), Math.sin(c) * Math.cos(tuck)).applyQuaternion(qc);
    const r = V(k * S45, -S45, 0), hinge0 = V().crossVectors(r, Z).normalize(), natural = V(-Math.cos(o), -k * Math.sin(o) * Math.cos(a), k * Math.sin(o) * Math.sin(a)).applyQuaternion(qc), fold = V().crossVectors(up, fore), hinge = fold.addScaledVector(natural, .4 - Math.min(0, fold.dot(natural))).normalize(); // a straight arm keeps its natural elbow, and no blend of two poses can turn it inside out
    turn['arm' + side] = between(r, hinge0, up, hinge); turn['fore' + side] = between(r, hinge0, fore, hinge); turn['hand' + side] = turn['fore' + side].clone();
    // The collar bone goes up with a raised arm and forward with one that reaches.
    const high = Math.acos(Math.max(-1, Math.min(1, Math.cos(a) * Math.cos(o)))) / RAD, cl = turn['clav' + side] = qc.clone().multiply(turnBy(0, -k * 13 * Math.sin(a) * Math.cos(o), k * 26 * smooth(55, 165, high)));
    const sh = joints['shoulder' + side] = chest.clone().add(V(k * REST.clav.x, REST.clav.y - REST.chest.y, REST.clav.z - REST.chest.z).applyQuaternion(qc)).add(V(k * (REST.shoulder.x - REST.clav.x), REST.shoulder.y - REST.clav.y, REST.shoulder.z - REST.clav.z).applyQuaternion(cl)), el = joints['elbow' + side] = sh.clone().addScaledVector(up, UPPER); joints['wrist' + side] = el.clone().addScaledVector(fore, LOWER);
  }
  // Dives and somersaults turn the finished figure over its hips.
  if (Math.abs(b[I.dive]) > .01 || b[I.lift]) {
    const q = turnBy(b[I.dive]), pivot = V(0, .5, 0), move = (p: Vector3) => { p.sub(pivot).applyQuaternion(q).add(pivot); p.y += b[I.lift]; };
    for (const k of Object.keys(turn)) turn[k].premultiply(q); move(hips); move(instep); for (const k of Object.keys(joints)) move(joints[k]);
  }
  return { turn, hips, instep, joints, reach };
}
