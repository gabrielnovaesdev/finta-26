// Match pixels to world units and the lens. The plane z = 0 is the match: it lands on the same pixels as the 2D drawing.
import { PerspectiveCamera } from 'three/webgpu';

export const PX = 100, WIDTH = 1120, HEIGHT = 630, GROUND = 540;
export const wx = (x: number) => (x - WIDTH / 2) / PX, wy = (y: number) => (GROUND - y) / PX;
export interface Version { id: 'A' | 'B' | 'C'; name: string; height: number; head: number; body: Record<string, number> }
// Head size keeps the promised count: 5.5, 4.8 and 4.2 heads. The physics box follows the drawn body.
const version = (id: Version['id'], name: string, height: number, head: number, headR: number): Version => {
  const scale = .397 * height / 85;
  return { id, name, height, head, body: { height, scale, k: scale / .397, headY: height * (id === 'A' ? .11 : headR * .93), headR: height * (id === 'A' ? .12 : headR), torsoHalf: height * .11, torsoTop: height * (id === 'A' ? .24 : headR * 1.95) } };
};
export const VERSIONS = { A: version('A', '92 px · 5,5 cabeças', 92, .862, .12), B: version('B', '110 px · 4,8 cabeças', 110, 1.02, .127), C: version('C', '124 px · 4,2 cabeças', 124, 1.212, .140) };
// Where a foot must be, in model space, to cover a match point on the screen at its own depth.
// Root on the match plane, turned by yaw, scaled by size; lat is the sideways offset of that foot.
export function cover(X: number, Y: number, lat: number, root: { x: number; y: number }, yaw: number, size: number, eye: { x: number; y: number; z: number }) {
  const sn = Math.sin(yaw), co = Math.cos(yaw), k = (X - eye.x) / eye.z, z = ((X - root.x) / size - lat * co + k * lat * sn) / (sn + k * co), depth = size * (-lat * sn + z * co);
  return { x: lat, y: (eye.y + (Y - eye.y) * (eye.z - depth) / eye.z - root.y) / size, z };
}
export const tall = (head: number) => .795 + .205 * head; // model units from sole to skull

export const LENS = { distance: 17, height: 2.15 };
// Lens shift instead of tilt: verticals stay straight and the match plane never bends.
export class Lens extends PerspectiveCamera {
  view2 = { left: 0, right: 1, top: 1, bottom: 0 };
  constructor() { super(30, 16 / 9, 1, 260); this.position.set(0, LENS.height, LENS.distance); this.updateMatrixWorld(); }
  frame(zoom: number, leftPx: number, shakeX = 0, shakeY = 0) {
    const span = WIDTH / zoom, x0 = wx(leftPx), x1 = wx(leftPx + span), top = wy(GROUND - GROUND / zoom), bottom = wy(GROUND + (HEIGHT - GROUND) / zoom);
    // The camera walks in instead of only magnifying: the athletes grow, the city stays in the frame.
    this.position.set((x0 + x1) / 2 + shakeX, LENS.height + shakeY, LENS.distance / zoom);
    this.view2 = { left: x0 + shakeX, right: x1 + shakeX, top: top + shakeY, bottom: bottom + shakeY };
    this.updateMatrixWorld(); this.updateProjectionMatrix();
  }
  // Any rectangle of the match plane, for portraits.
  look(cx: number, cy: number, width: number, aspect: number, eye = cy) {
    const h = width / aspect; this.position.set(cx, eye, LENS.distance);
    this.view2 = { left: cx - width / 2, right: cx + width / 2, top: cy + h / 2, bottom: cy - h / 2 };
    this.updateMatrixWorld(); this.updateProjectionMatrix();
  }
  override updateProjectionMatrix() {
    if (!this.view2) return super.updateProjectionMatrix();
    const k = this.near / this.position.z, v = this.view2, p = this.position;
    this.projectionMatrix.makePerspective((v.left - p.x) * k, (v.right - p.x) * k, (v.top - p.y) * k, (v.bottom - p.y) * k, this.near, this.far, this.coordinateSystem, (this as any).reversedDepth);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}
