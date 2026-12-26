// The room of the menus: the mouth of the tunnel under the stand, shot in Blender (assets-src/real/arenas.py, "camarim").
// The athlete stands on real wet concrete, with the light of the pitch at the back.
import { AdditiveBlending, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry } from 'three/webgpu';
import { abs, dot, float, fract, instanceIndex, length, max, mix, normalMap, positionLocal, positionWorld, sin, smoothstep, texture, time, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { noise } from './ruido';
import { photo } from './arena';
import { light } from './tinta';
import { unfilm, type Mood3 } from './luz';

export const CALM = '#d9cbb4'; // the colour of the room when no screen asks for one
export const ROOM_MOOD: Mood3 = { key: '#ffdcb4', power: 3.3, dir: [-.80, .58, .46], rim: '#dfeaff', rim2: '#c8dcff', back: 4.6, sky: '#0a0c12', glow: '#5a4a3c', floor: '#2a241e', fill: .34 };
const EYE = { y: 1.3, z: 17, wide: 4.4, top: 2.75, low: -.55 }, DEEP = -9;

export class Sala {
  readonly group = new Group(); readonly tint = uniform(new Color(CALM)); readonly glow = uniform(1); private aim = new Color(CALM); private back: Mesh; private to = 0; private at = 0;
  constructor() {
    const k = (EYE.z - DEEP) / EYE.z, x = EYE.wide * k, top = EYE.y + (EYE.top - EYE.y) * k, low = EYE.y + (EYE.low - EYE.y) * k, t: any = texture(photo('camarim_0', false), vec2(uv().x, uv().y.oneMinus())), lum: any = dot(t.rgb, vec3(.2, .7, .1));
    // The light at the end of the tunnel breathes and takes the colour of the screen.
    const breath: any = sin(time.mul(.7)).mul(.03).add(noise(vec3(uv().mul(3), time.mul(.12))).mul(.10)).add(1), m = new MeshBasicNodeMaterial(); m.colorNode = vec4(unfilm(t.rgb).mul(mix(vec3(1), (this.tint as any).mul(1.55), smoothstep(.04, .5, lum).mul(.75).add(.10))).mul(mix(float(.80), float(.42), smoothstep(.55, 1, lum))).mul(breath).mul(this.glow).mul(light.dim), 1);
    this.back = new Mesh(new PlaneGeometry(x * 2, top - low), m); this.back.position.set(0, (top + low) / 2, DEEP); this.back.renderOrder = -90; this.group.add(this.back);
    // Concrete with puddles, worn by boots. It fades into the floor of the picture.
    const p: any = positionWorld, c: any = texture(photo('chao_piso', false)), n: any = texture(photo('chao_piso_n')), pool: any = smoothstep(.02, .30, noise(vec3(p.x.mul(.9), p.z.mul(.55), 4)).add(noise(vec3(p.x.mul(4), p.z.mul(3), 9)).mul(.14))), f = new MeshStandardNodeMaterial({ transparent: true });
    const glare: any = smoothstep(1.9, .0, abs(p.x)).mul(smoothstep(1.2, -4.2, p.z)); f.colorNode = vec4(c.rgb.mul(vec3(.30, .27, .24)).mul(float(1).sub(pool.mul(.6))), smoothstep(-4.6, -2.2, p.z).mul(smoothstep(6.4, 3.6, abs(p.x)))); f.roughnessNode = mix(n.b.mul(.8), float(.07), pool); f.normalNode = normalMap(vec3(n.rg.sub(.5).mul(float(1).sub(pool.mul(.92))).add(.5), 1)); f.emissiveNode = (this.tint as any).mul(glare).mul(pool.mul(.34).add(.03)).mul(this.glow);
    const geo = new PlaneGeometry(13, 8), q = geo.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * 13 / 3, q.getY(i) * 8 / 3); const floor = new Mesh(geo, f); floor.rotation.x = -Math.PI / 2; floor.position.z = -.6; floor.receiveShadow = true; floor.renderOrder = -80; this.group.add(floor);
    // Shafts of light through the haze, and the dust that crosses them.
    for (const [x0, w, lean, a] of [[-.9, 1.5, .5, .10], [.5, 1.1, -.35, .08], [1.5, 1.8, -.6, .07]] as const) { const u: any = uv(), s = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }); s.colorNode = vec4((this.tint as any).mul(smoothstep(.5, .05, abs(u.x.sub(.5)))).mul(smoothstep(0, .4, u.y)).mul(smoothstep(1, .55, u.y)).mul(noise(vec3(u.x.mul(2), u.y.mul(1.5).sub(time.mul(.05)), time.mul(.09).add(x0 * 5))).mul(.5).add(.6)).mul(a), 1); const b = new Mesh(new PlaneGeometry(w, 5), s); b.position.set(x0, 1.6, -3.4); b.rotation.z = lean; b.renderOrder = -10; this.group.add(b); }
    const N = 90, dust = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending }), id: any = float(instanceIndex), r = (s: number): any => fract(sin(id.mul(12.9898 + s)).mul(43758.5453)), P: any = positionLocal, size: any = r(6).pow(3).mul(.022).add(.004), near: any = r(3).mul(5).sub(3.2);
    dust.positionNode = vec3(fract(r(1).add(time.mul(r(5).sub(.4)).mul(.012))).mul(9).sub(4.5).add(P.x.mul(size)), fract(r(2).add(time.mul(r(4).add(.3)).mul(-.008))).mul(3.4).sub(.1).add(P.y.mul(size)), near); dust.colorNode = vec4((this.tint as any).mul(smoothstep(.5, .1, length(uv().sub(.5)))).mul(sin(time.mul(r(7).add(.4)).add(id)).mul(.4).add(.6)).mul(max(float(.9).sub(size.mul(26)), .10)), 1);
    const motes = new InstancedMesh(new PlaneGeometry(1, 1), dust, N); for (let i = 0; i < N; i++) motes.setMatrixAt(i, new Matrix4()); motes.frustumCulled = false; motes.renderOrder = 5; this.group.add(motes);
  }
  // Each screen stands a step to the side in the same room; the camera slides there. A wide frame moves the wall back so that it always covers.
  update(dt: number, cx: number, tint: string, wall: number, still: boolean, half = 1.5, middle = .8) {
    this.aim.set(tint); (this.tint.value as Color).lerp(this.aim, still ? 1 : 1 - Math.exp(-dt * 6)); this.to = Math.sin(wall * 2.1) * .55; this.at = still ? this.to : this.at + (this.to - this.at) * (1 - Math.exp(-dt * 6));
    const k = Math.max(1, (half + Math.abs(cx) * .35 + .5) / 4.1); this.back.scale.setScalar(k); this.back.position.x = this.at + cx * .35 * k; void middle;
  }
}
