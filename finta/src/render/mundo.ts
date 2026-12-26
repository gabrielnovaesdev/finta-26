// Match pixels to world units and the lens. The plane z = 0 is the match: it lands on the same pixels as the 2D drawing.
import { Euler, PerspectiveCamera, Vector3 } from 'three/webgpu';

export const PX = 100, WIDTH = 1120, HEIGHT = 630, GROUND = 540;
export const wx = (x: number) => (x - WIDTH / 2) / PX, wy = (y: number) => (GROUND - y) / PX;
// A real body, a little pushed: head and hands are larger so the face and the gesture read from the stand.
export const HEAD = 1.14, HANDS = 1.10;
// Where a foot must be, in model space, to cover a match point on the screen at its own depth.
// Root on the match plane, turned by yaw, scaled by size; lat is the sideways offset of that foot.
// A body that turns in the middle of a kick faces the lens for an instant, and then no depth would do: the leg stops where a leg ends.
const REACH = 1.25;
export function cover(X: number, Y: number, lat: number, root: { x: number; y: number }, yaw: number, size: number, eye: { x: number; y: number; z: number }) {
  const sn = Math.sin(yaw), co = Math.cos(yaw), k = (X - eye.x) / eye.z, side = sn + k * co, z = Math.max(-REACH, Math.min(REACH, ((X - root.x) / size - lat * co + k * lat * sn) / (Math.abs(side) < .4 ? side < 0 ? -.4 : .4 : side))), depth = size * (-lat * sn + z * co);
  return { x: lat, y: (eye.y + (Y - eye.y) * (eye.z - depth) / eye.z - root.y) / size, z };
}
export const tall = (head: number) => .9227 + .0773 * head; // model units from sole to skull

export const LENS = { distance: 17, height: 2.15 };
// Where the camera is: the rectangle of the match plane it frames (centre and height, 16:9), the height of the eye, how far it stands,
// and how much the whole set turns around the middle of that rectangle. With no turn this is the flat view of the match, so one becomes the other without a jump.
export interface Rig { x: number; y: number; high: number; eye: number; far: number; yaw: number; pitch: number; roll: number }
export const flat = (zoom: number, leftPx: number): Rig => ({ x: wx(leftPx + WIDTH / zoom / 2), y: 2.25 / zoom, high: HEIGHT / PX / zoom, eye: LENS.height, far: LENS.distance / zoom, yaw: 0, pitch: 0, roll: 0 });
export function between(a: Rig, b: Rig, w: number): Rig {
  const l = (p: number, q: number) => p + (q - p) * w, g = (p: number, q: number) => Math.exp(l(Math.log(p), Math.log(q)));
  return { x: l(a.x, b.x), y: l(a.y, b.y), high: g(a.high, b.high), eye: l(a.eye, b.eye), far: g(a.far, b.far), yaw: l(a.yaw, b.yaw), pitch: l(a.pitch, b.pitch), roll: l(a.roll, b.roll) };
}
// Lens shift instead of tilt: verticals stay straight and the match plane never bends.
export class Lens extends PerspectiveCamera {
  view2 = { left: 0, right: 1, top: 1, bottom: 0 };
  constructor() { super(30, 16 / 9, 1, 260); this.position.set(0, LENS.height, LENS.distance); this.updateMatrixWorld(); }
  // The 16:9 view of the match always fits. A wider screen sees more of the sides, a taller one more of the sky.
  // The camera walks in instead of only magnifying: the athletes grow, the city stays in the frame.
  frame(r: Rig, aspect: number, shakeX = 0, shakeY = 0) {
    // On an upright phone a cinema shot gives up its sides and comes closer, instead of filling the screen with sky.
    const k = aspect / (16 / 9), crop = k < 1 ? 1 - Math.min(.36, 1 - k) * Math.min(1, Math.abs(r.yaw) / .25) : 1, wide = r.high * 16 / 9 * Math.max(1, k) * crop, bottom = r.y - r.high / 2, top = bottom + r.high / Math.min(1, k) * crop;
    this.plane = 0; this.near = Math.min(1, r.far * .12); this.at.set(r.x + shakeX, r.eye + shakeY, r.far);
    this.view2 = { left: r.x - wide / 2 + shakeX, right: r.x + wide / 2 + shakeX, top: top + shakeY, bottom: bottom + shakeY }; this.turn(r);
  }
  // The eye of the flat view, and what the turn does to it.
  readonly at = new Vector3(0, LENS.height, LENS.distance); private spin = new Euler(0, 0, 0, 'YXZ');
  private turn(r?: Rig) {
    this.position.copy(this.at); this.quaternion.identity(); if (r && (r.yaw || r.pitch || r.roll)) { this.quaternion.setFromEuler(this.spin.set(r.pitch, r.yaw, r.roll)); this.position.x -= r.x; this.position.y -= r.y; this.position.applyQuaternion(this.quaternion); this.position.x += r.x; this.position.y = Math.max(.12, this.position.y + r.y); }
    this.updateMatrixWorld(); this.updateProjectionMatrix();
  }
  // Any rectangle of the match plane, for portraits.
  // The opening walks closer: far is how far the camera stands from that rectangle, plane is where the rectangle is, side moves the eye off its middle.
  private plane = 0;
  look(cx: number, cy: number, width: number, aspect: number, eye = cy, far = LENS.distance, plane = 0, side = 0) {
    const h = width / aspect; this.plane = plane; this.near = Math.min(1, far * .12); this.at.set(cx + side, eye, plane + far);
    this.view2 = { left: cx - width / 2, right: cx + width / 2, top: cy + h / 2, bottom: cy - h / 2 }; this.turn();
  }
  override updateProjectionMatrix() {
    if (!this.view2) return super.updateProjectionMatrix();
    const p = this.at, k = this.near / (p.z - this.plane), v = this.view2;
    this.projectionMatrix.makePerspective((v.left - p.x) * k, (v.right - p.x) * k, (v.top - p.y) * k, (v.bottom - p.y) * k, this.near, this.far, this.coordinateSystem, (this as any).reversedDepth);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}
