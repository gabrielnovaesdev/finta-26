// The showroom of the menus: one athlete, one light, one mirror floor. The colour of the room follows what is being shown.
import { AdditiveBlending, CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, PlaneGeometry, RingGeometry, SRGBColorSpace } from 'three/webgpu';
import { abs, atan, color, cos, float, floor, fract, instanceIndex, length, mix, mx_noise_float, positionLocal, positionWorld, pow, reflector, saturate, sin, smoothstep, step, texture, time, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { motion } from './acabamento';
const add = (o = {}) => new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, ...o });
const T: any = time.mul(motion);
export class Vitrine {
  readonly group = new Group(); readonly tint = uniform(new Color('#3a5bff')); readonly second = uniform(new Color('#ccfa39')); private aim = new Color('#3a5bff'); private mid = uniform(0); private rings: Mesh[] = []; private beams: Mesh[] = []; private floor!: Mesh; private word!: Mesh; private mirror: any = null; private gloss = uniform(1);
  constructor(mirror = true) {
    // Back wall: a pool of light behind the athlete, slanted panels from the mark of the game and a halftone that dies in the corners.
    const P: any = positionWorld, x: any = P.x.sub(this.mid), y: any = P.y, d: any = length(vec2(x.mul(.150), y.sub(1.25).mul(.255))), pool: any = pow(saturate(float(1).sub(d)), 1.6), heart: any = pow(saturate(float(1).sub(d.mul(1.9))), 2);
    const sl: any = x.add(y.mul(.46)), panel = (at: number, w: number, k: number): any => smoothstep(0, .03, sl.sub(at)).mul(smoothstep(at + w, at + w - .03, sl)).mul(k), slow: any = sin(T.mul(.35)).mul(.12);
    const bars: any = panel(-6.9, 1.5, .7).add(panel(-4.9, .32, 1)).add(panel(3.6, .45, 1)).add(panel(4.5, 2.1, .6)).add(panel(-10.2, 2.2, .4)).add(panel(8.2, 2.6, .4));
    const q: any = vec2(P.x.mul(.86).add(y.mul(.5)), y.mul(.86).sub(P.x.mul(.5))).mul(3.1), dots: any = smoothstep(.02, -.02, length(fract(q).sub(.5)).sub(saturate(d.mul(.62).sub(.22)).mul(.40)));
    const fog: any = mx_noise_float(vec3(x.mul(.28).add(T.mul(.05)), y.mul(.4), T.mul(.04))).mul(.5).add(.5);
    let wall: any = mix(vec3(.0035, .0052, .018), this.tint.mul(.10), pool).add(this.tint.mul(heart.mul(.30))).add(this.tint.mul(bars.mul(.060).mul(pool.add(.25)).mul(slow.add(1)))).add(this.tint.mul(fog.mul(pool).mul(.05))); wall = wall.sub(this.tint.mul(dots.mul(.028)).mul(pool)).max(0); wall = mix(vec3(.0035, .0052, .018), wall, smoothstep(-.1, 2.1, y));
    const back = new Mesh(new PlaneGeometry(70, 30), new MeshBasicNodeMaterial()); (back.material as any).colorNode = vec4(wall, 1); back.position.set(0, 6, -8); back.renderOrder = -90;
    // The name of the game, as large as the wall, only in outline.
    const el = Object.assign(document.createElement('canvas'), { width: 2048, height: 512 }), c = el.getContext('2d')!, write = () => { c.clearRect(0, 0, 2048, 512); c.font = 'italic 800 470px "Barlow Condensed", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText('FINTA 26', 1024, 278); t.needsUpdate = true; }, t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; write(); void document.fonts?.load('italic 800 90px "Barlow Condensed"').then(write);
    const w = add(); w.colorNode = vec4(this.tint.mul(1.1).add(.05).mul(texture(t).a).mul(.20), 1); this.word = new Mesh(new PlaneGeometry(12.4, 3.1), w); this.word.position.set(0, 2.05, -6.6); this.word.renderOrder = -80;
    // Floor: dark varnish. It mirrors the athlete and fades with the distance.
    const f = new MeshBasicNodeMaterial(), r: any = length(vec2(x, P.z.mul(1.15))), spot: any = pow(saturate(float(1).sub(r.div(3.3))), 2.2), grain: any = mx_noise_float(vec3(P.x.mul(1.2), P.z.mul(9), 2)).mul(.12).add(1);
    let base: any = vec3(.0030, .0046, .015).add(this.tint.mul(spot.mul(.20)).mul(grain)); const line = (rad: number, wide: number): any => smoothstep(wide, wide * .35, abs(length(vec2(P.x.sub(this.mid), P.z)).sub(rad))); base = base.add(this.tint.mul(line(2.35, .02)).mul(.5));
    if (mirror) { const m: any = this.mirror = reflector({ resolutionScale: .5, bounces: false }); m.uvNode = m.uvNode.add(vec2(mx_noise_float(vec3(P.x.mul(5), P.z.mul(14), 0)).mul(.004), 0)); const fade: any = smoothstep(4.6, .2, r); base = base.add(m.rgb.mul(fade).mul(.34).mul(this.gloss)); }
    // Far away the floor becomes the wall, so there is no hard horizon.
    const far: any = smoothstep(-1.6, -7.2, P.z); base = mix(base, vec3(.0035, .0052, .018), far);
    f.colorNode = vec4(base, 1); this.floor = new Mesh(new PlaneGeometry(40, 18), f); this.floor.rotation.x = -Math.PI / 2; this.floor.position.set(0, -.004, 1); this.floor.renderOrder = -70; if (this.mirror) this.floor.add(this.mirror.target);
    // A ring of light at the feet, in the colour of the room. It turns.
    for (let i = 0; i < 2; i++) { const m = add(), a: any = atan(positionLocal.y, positionLocal.x).div(6.2832).add(.5), v: any = uv().sub(.5).length().mul(2), run: any = pow(fract(a.add(T.mul(.16))), 3), seg: any = step(.18, fract(a.mul(36))); m.colorNode = vec4(this.tint.mul(1.25).add(.10).mul(smoothstep(1, .985, v).mul(smoothstep(.93, .945, v)).mul(run.mul(1.5).add(.55)).add(smoothstep(.885, .875, v).mul(smoothstep(.855, .865, v)).mul(seg).mul(.42)).add(smoothstep(1, .2, v).mul(.10))), 1); const g = new Mesh(new RingGeometry(.001, .78, 72, 1), m); const uvs = g.geometry.attributes.uv, pos = g.geometry.attributes.position; for (let k = 0; k < uvs.count; k++) uvs.setXY(k, pos.getX(k) / 1.56 + .5, pos.getY(k) / 1.56 + .5); g.rotation.x = -Math.PI / 2; g.position.y = .006; g.renderOrder = -60; this.rings.push(g); }
    // Lamps from above.
    for (let i = 0; i < 5; i++) { const m = add(), u: any = uv(), wide: any = float(1).sub(u.y).mul(.42).add(.05), k: any = smoothstep(wide, 0, abs(u.x.sub(.5))).mul(pow(u.y, 1.1)).mul(smoothstep(.20, .62, u.y)); m.colorNode = vec4(mix(this.tint, vec3(1), .35).mul(k).mul(i % 2 ? .13 : .20), 1); const b = new Mesh(new PlaneGeometry(2.6, 6.4).translate(0, -3.2, 0), m); b.position.set((i - 2) * 1.75, 5.2, -4.6 + (i % 2) * .8); b.renderOrder = -75; this.beams.push(b); }
    const n = 70, bits = new InstancedMesh(new PlaneGeometry(1, 1), undefined as any, n), one = new Matrix4(); for (let i = 0; i < n; i++) bits.setMatrixAt(i, one); const id: any = float(instanceIndex), h = (k: number): any => fract(sin(id.mul(12.9898 + k)).mul(43758.5453)), m = add(), s: any = h(6).mul(.018).add(.006), px: any = h(1).mul(9).sub(4.5).add(sin(T.mul(.3).add(id)).mul(.12)).add(this.mid), py: any = fract(h(2).add(T.mul(h(3).mul(.018).add(.008)))).mul(3.6), pz: any = h(4).mul(5).sub(4); m.positionNode = vec3(px.add(positionLocal.x.mul(s)), py.add(positionLocal.y.mul(s)), pz); m.colorNode = vec4(mix(this.tint, vec3(1), .5).mul(smoothstep(.5, .05, length(uv().sub(.5)))).mul(sin(T.mul(1.4).add(id.mul(2.1))).mul(.35).add(.6)).mul(smoothstep(0, .5, py)).mul(smoothstep(3.6, 2.8, py)), 1); bits.material = m; bits.frustumCulled = false; bits.renderOrder = 4;
    this.group.add(back, this.word, this.floor, ...this.rings, ...this.beams, bits); this.group.visible = false; void cos; void floor; void color;
  }
  // cx: middle of what is shown. xs: where the athletes stand.
  update(dt: number, now: number, cx: number, xs: number[], tint: string, still: boolean) {
    this.aim.set(tint); (this.tint.value as Color).lerp(this.aim, 1 - Math.exp(-dt * 6)); this.mid.value = cx; this.word.position.x = cx + (still ? 0 : Math.sin(now * .00012) * .5);
    this.rings.forEach((r, i) => { r.visible = xs[i] !== undefined; if (r.visible) r.position.x = xs[i]; }); this.beams.forEach((b, i) => { b.rotation.z = (i - 2) * -.085 + (still ? 0 : Math.sin(now * .0004 + i * 1.7) * .07); b.position.x = cx + (i - 2) * 1.75; });
  }
  // The picture the floor reads, so that materials can be prepared for it too.
  glass(camera: any) { const r = this.mirror?.reflector; return r ? r.getRenderTarget(r.getVirtualCamera(camera)) : null; }
  snap() { (this.tint.value as Color).copy(this.aim); }
}
