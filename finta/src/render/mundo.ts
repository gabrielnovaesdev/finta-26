// Match pixels to world units and the lens. The plane z = 0 is the match: it lands on the same pixels as the 2D drawing.
import { PerspectiveCamera } from 'three/webgpu';

export const PX = 100, WIDTH = 1120, HEIGHT = 630, GROUND = 540;
export const wx = (x: number) => (x - WIDTH / 2) / PX, wy = (y: number) => (GROUND - y) / PX;
// A real body, a little pushed: head and hands are larger so the face and the gesture read from the stand.
export const HEAD = 1.14, HANDS = 1.10;
// Where a foot must be, in model space, to cover a match point on the screen at its own depth.
// Root on the match plane, turned by yaw, scaled by size; lat is the sideways offset of that foot.
export function cover(X: number, Y: number, lat: number, root: { x: number; y: number }, yaw: number, size: number, eye: { x: number; y: number; z: number }) {
  const sn = Math.sin(yaw), co = Math.cos(yaw), k = (X - eye.x) / eye.z, z = ((X - root.x) / size - lat * co + k * lat * sn) / (sn + k * co), depth = size * (-lat * sn + z * co);
  return { x: lat, y: (eye.y + (Y - eye.y) * (eye.z - depth) / eye.z - root.y) / size, z };
}
export const tall = (head: number) => .9227 + .0773 * head; // model units from sole to skull

export const LENS = { distance: 17, height: 2.15 };
// Lens shift instead of tilt: verticals stay straight and the match plane never bends.
export class Lens extends PerspectiveCamera {
  view2 = { left: 0, right: 1, top: 1, bottom: 0 };
  constructor() { super(30, 16 / 9, 1, 260); this.position.set(0, LENS.height, LENS.distance); this.updateMatrixWorld(); }
  // The 16:9 view of the match always fits. A wider screen sees more of the sides, a taller one more of the sky.
  frame(zoom: number, leftPx: number, aspect: number, shakeX = 0, shakeY = 0) {
    const span = WIDTH / zoom; let x0 = wx(leftPx), x1 = wx(leftPx + span), top = wy(GROUND - GROUND / zoom); const bottom = wy(GROUND + (HEIGHT - GROUND) / zoom), high = top - bottom, wide = x1 - x0, k = aspect / (wide / high);
    if (k > 1) { const more = wide * (k - 1) / 2; x0 -= more; x1 += more; } else top = bottom + high / k;
    // The camera walks in instead of only magnifying: the athletes grow, the city stays in the frame.
    this.plane = 0; this.near = 1; this.position.set((x0 + x1) / 2 + shakeX, LENS.height + shakeY, LENS.distance / zoom);
    this.view2 = { left: x0 + shakeX, right: x1 + shakeX, top: top + shakeY, bottom: bottom + shakeY };
    this.updateMatrixWorld(); this.updateProjectionMatrix();
  }
  // Any rectangle of the match plane, for portraits.
  // The opening walks closer: far is how far the camera stands from that rectangle, plane is where the rectangle is, side moves the eye off its middle.
  private plane = 0;
  look(cx: number, cy: number, width: number, aspect: number, eye = cy, far = LENS.distance, plane = 0, side = 0) {
    const h = width / aspect; this.plane = plane; this.near = Math.min(1, far * .12); this.position.set(cx + side, eye, plane + far);
    this.view2 = { left: cx - width / 2, right: cx + width / 2, top: cy + h / 2, bottom: cy - h / 2 };
    this.updateMatrixWorld(); this.updateProjectionMatrix();
  }
  override updateProjectionMatrix() {
    if (!this.view2) return super.updateProjectionMatrix();
    const k = this.near / (this.position.z - this.plane), v = this.view2, p = this.position;
    this.projectionMatrix.makePerspective((v.left - p.x) * k, (v.right - p.x) * k, (v.top - p.y) * k, (v.bottom - p.y) * k, this.near, this.far, this.coordinateSystem, (this as any).reversedDepth);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}
