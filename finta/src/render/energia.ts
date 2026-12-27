// What the powers are made of: fire and smoke filmed in a simulation, ribbons that turn to the lens, marks on the ground and solid pieces lit by the lamps.
// Each kind is one draw call. Everything is made once and used again.
import { BufferGeometry, Color, CustomBlending, CylinderGeometry, DataTexture, DoubleSide, DynamicDrawUsage, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InstancedMesh, InterleavedBuffer, InterleavedBufferAttribute, LatheGeometry, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Quaternion, RGBAFormat, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3, type Camera, type Material } from 'three/webgpu';
import { abs, atan, attribute, cameraPosition, cross, dot, float, floor, fract, length, max, min, mix, normalLocal, normalWorld, normalize, positionLocal, positionWorld, pow, saturate, sin, smoothstep, sqrt, step, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise } from './ruido';
import { light } from './tinta';

// ---- shared: the time of the effects (it slows down with the match), where the lens looks, and dice of their own
export const beat = uniform(0), right = uniform(new Vector3(1, 0, 0)), up = uniform(new Vector3(0, 1, 0)), look = uniform(new Vector3(0, 0, -1));
export const aim = (c: Camera) => { const e = c.matrixWorld.elements; (right.value as Vector3).set(e[0], e[1], e[2]); (up.value as Vector3).set(e[4], e[5], e[6]); (look.value as Vector3).set(-e[8], -e[9], -e[10]); };
let seed = 7; export const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, spread = (n: number) => (rnd() - .5) * 2 * n;
const inks = new Map<string, Color>(); export const ink = (c: string) => { let k = inks.get(c); if (!k) inks.set(c, k = new Color(c)); return k; };

// ---- the film of the simulation: 64 moments in a grid. Red burns, green is the light on the smoke, blue is how thick the smoke is, alpha is a flame that never ends.
const SIDE = 1024, film = new DataTexture(new Uint8Array(SIDE * SIDE * 4), SIDE, SIDE, RGBAFormat); film.minFilter = LinearMipmapLinearFilter; film.magFilter = LinearFilter; film.generateMipmaps = true; film.needsUpdate = true;
let asked: Promise<void> | null = null;
export const loadFilm = () => asked ??= Promise.all(['fogo', 'luz', 'fumaca', 'chama'].map(async (n, c) => {
  const i = new Image(); i.src = `texturas/fx_${n}.webp`; await i.decode(); const el = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }), g = el.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0, SIDE, SIDE);
  const from = g.getImageData(0, 0, SIDE, SIDE).data, to = film.image.data as Uint8Array; for (let k = 0; k < from.length; k += 4) to[k + c] = from[k];
})).then(() => { film.needsUpdate = true; }).catch(() => { asked = null; });

// Heat becomes colour: a dark edge, the colour of the power, its bright detail and a white heart that is brighter than the screen, so only it glows.
export const ramp = (h: any, tone: any, hot: any): any => mix(mix(mix(tone.mul(tone).mul(.45), tone.mul(1.45), smoothstep(.04, .40, h)), hot.mul(2.5), smoothstep(.36, .76, h)), vec3(4.4), smoothstep(.80, 1, h).mul(.8)).mul(smoothstep(0, .16, h));
// Light adds up and smoke covers, in the same picture.
export const lit = (o = {}) => new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, ...o });
const five = (b: InterleavedBuffer, g: BufferGeometry, names: string[]) => names.forEach((n, i) => g.setAttribute(n, new InterleavedBufferAttribute(b, 4, i * 4)));

// ---- motes: flat pictures that always face the lens
export const M = { flame: 0, blast: 1, smoke: 2, spark: 3, glow: 4, glint: 5, shock: 6, bubble: 7 };
interface Mote { on: boolean; kind: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; drag: number; size: number; grow: number; t: number; life: number; spin: number; a: number; long: number; power: number; push: number; seed: number; rate: number; from: number; rise: number; tone: Color; hot: Color }
const MOTE = { vx: 0, vy: 0, vz: 0, g: 0, drag: 0, size: .1, grow: 1, life: .5, spin: 0, a: 0, long: 0, power: 1, push: 0, rate: 0, from: 0, rise: .12 };
export class Motes {
  readonly mesh: Mesh; private list: Mote[]; private next = 0; private data: InstancedInterleavedBuffer; private geo = new InstancedBufferGeometry();
  constructor(n = 170) {
    this.list = Array.from({ length: n }, () => ({ on: false, kind: 0, x: 0, y: 0, z: 0, t: 0, seed: 0, tone: new Color(), hot: new Color(), ...MOTE })); const q = new PlaneGeometry(1, 1); this.geo.setIndex(q.index); this.geo.setAttribute('position', q.attributes.position); this.geo.setAttribute('uv', q.attributes.uv);
    this.data = new InstancedInterleavedBuffer(new Float32Array(n * 20), 20, 1); this.data.setUsage(DynamicDrawUsage); five(this.data, this.geo, ['place', 'dir', 'tone', 'hot', 'info']); this.geo.instanceCount = 1;
    const place: any = attribute('place', 'vec4'), dir: any = attribute('dir', 'vec4'), tone: any = attribute('tone', 'vec4'), hot: any = attribute('hot', 'vec4'), info: any = attribute('info', 'vec4'), q0: any = positionLocal, L: any = look;
    // A streak lies along where it flies; the rest stand upright and turn.
    const fly: any = normalize(dir.xyz.sub(L.mul(dot(dir.xyz, L))).add(vec3(1e-4, 2e-4, 0))), far: any = step(.001, dir.w), sn: any = sin(info.w), co: any = sin(info.w.add(1.5708)), ax: any = mix((right as any).mul(co).add((up as any).mul(sn)), normalize(cross(L, fly).add(vec3(1e-5))), far), ay: any = mix((up as any).mul(co).sub((right as any).mul(sn)), fly, far);
    const m = lit(); m.positionNode = place.xyz.add(ax.mul(q0.x.mul(place.w))).add(ay.mul(q0.y.mul(place.w).mul(dir.w.add(far.oneMinus())))).add(L.mul(hot.w));
    const p: any = uv().sub(.5).mul(2), r: any = length(p), kind: any = info.x, is = (k: number): any => step(k - .5, kind).mul(step(kind, k + .5)), flip: any = step(.5, info.z), u: any = vec2(mix(uv().x, uv().x.oneMinus(), flip), uv().y.oneMinus()).mul(.96).add(.02), f0: any = floor(info.y), cell = (f: any): any => texture(film, u.add(vec2(f.mod(8), floor(f.div(8)))).div(8)), s: any = mix(cell(f0), cell(min(f0.add(1), 63)), fract(info.y));
    const x: any = abs(p.x), y: any = abs(p.y), rough: any = noise((vec3 as any)(p.mul(2.6), info.z.mul(37))), spark: any = pow(saturate(x.oneMinus()), 1.6).mul(smoothstep(-1, .7, p.y)).mul(smoothstep(1, .75, p.y)), glow: any = pow(saturate(r.oneMinus()), 2.4), glint: any = saturate(float(1).sub(sqrt(x.add(.0005))).sub(sqrt(y.add(.0005)))).mul(1.7).add(glow.mul(.35)), shock: any = smoothstep(1, .965, r).mul(pow(smoothstep(.62, .965, r), 5)).mul(saturate(rough.mul(1.5).add(.45))), bubble: any = smoothstep(1, .93, r).mul(pow(saturate(r), 5).mul(.8).add(smoothstep(.34, .0, length((p as any).sub(vec2(-.36, .40))))));
    const heat: any = saturate(s.a.mul(.86).mul(is(0)).add(pow(s.r.add(.0001), 2.1).mul(1.02).mul(is(1))).add(spark.mul(is(3))).add(glow.mul(is(4)).mul(.8)).add(glint.mul(is(5))).add(shock.mul(is(6)).mul(.6)).add(bubble.mul(is(7)).mul(.8)));
    const puff: any = s.b.mul(is(1).add(is(2))), ground: any = smoothstep(-.02, .16, positionWorld.y).mul(is(0).add(is(1)).add(is(2))).add(step(2.5, kind)), dirt: any = mix(vec3(.055, .05, .05).add(tone.rgb.mul(.05)), tone.rgb, is(2)).mul(s.g.mul(1.35).add(.06)).mul(light.dim);
    const cover: any = max(puff.mul(mix(float(.85), float(1), is(2))), heat.mul(is(0).mul(.55).add(is(1).mul(.7)).add(is(3).mul(.35)).add(is(5).mul(.3)).add(is(6).mul(.12)).add(is(7).mul(.2)))).mul(saturate(tone.w)).mul(ground);
    m.colorNode = vec4(ramp(heat, tone.rgb, hot.rgb).mul(tone.w).mul(ground).mul(is(2).oneMinus()).add(dirt.mul(cover).mul(is(1).add(is(2)))).add(hot.rgb.mul(puff.mul(puff)).mul(is(2)).mul(tone.w).mul(ground)), cover);
    this.mesh = new Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  add(kind: number, x: number, y: number, z: number, tone: string, hot: string, o: Partial<typeof MOTE> = {}) { const p = this.list[this.next = (this.next + 1) % this.list.length]; Object.assign(p, MOTE, o); p.on = true; p.kind = kind; p.x = x; p.y = y; p.z = z; p.t = 0; p.seed = rnd(); p.tone.copy(ink(tone)); p.hot.copy(ink(hot)); return p; }
  update(dt: number) {
    const a = this.data.array as Float32Array; let n = 0;
    for (const p of this.list) if (p.on) { p.t += dt; if (p.t >= p.life) { p.on = false; continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k - p.g * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.spin * dt; if (p.g > 0 && p.y < .02 && p.vy < 0) { p.y = .02; p.vy *= -.35; p.vx *= .6; } }
    // Smoke first, then what shines over it.
    for (const pass of [0, 1]) for (const p of this.list) if (p.on && (p.kind === M.smoke ? 0 : 1) === pass) {
      const k = p.t / p.life, i = n++ * 20, loop = p.kind === M.flame, book = loop || p.kind === M.blast || p.kind === M.smoke, frame = loop ? (p.seed * 64 + p.t * (p.rate || 46)) % 63 : p.from + (63 - p.from) * k, fade = Math.min(1, k / p.rise) * (book && !loop ? Math.min(1, (1 - k) / .35) : loop ? Math.min(1, (1 - k) / .55) : (1 - k) * (2 - (1 - k)));
      a[i] = p.x; a[i + 1] = p.y; a[i + 2] = p.z; a[i + 3] = p.size * (1 + (p.grow - 1) * (1 - (1 - k) * (1 - k))); a[i + 4] = p.vx; a[i + 5] = p.vy; a[i + 6] = p.vz; a[i + 7] = p.long; a[i + 8] = p.tone.r; a[i + 9] = p.tone.g; a[i + 10] = p.tone.b; a[i + 11] = p.power * fade; a[i + 12] = p.hot.r; a[i + 13] = p.hot.g; a[i + 14] = p.hot.b; a[i + 15] = p.push; a[i + 16] = p.kind; a[i + 17] = frame; a[i + 18] = p.seed; a[i + 19] = p.a;
    }
    this.geo.instanceCount = Math.max(1, n); this.mesh.visible = n > 0; if (n) this.data.needsUpdate = true;
  }
  clear() { for (const p of this.list) p.on = false; }
}

// ---- bands: ribbons in space that turn to the lens. Drawn again every frame by who asks.
export const B = { bolt: 0, flame: 1, silk: 2, wind: 3 };
const LONG = 36, BANDS = 20;
export class Bands {
  readonly mesh: Mesh; private data = new InterleavedBuffer(new Float32Array(LONG * 2 * BANDS * 20), 20); private n = 0; private pts = new Float32Array(LONG * 4); private out = [0, 0, 0, 0];
  constructor() {
    const g = new BufferGeometry(), idx: number[] = []; this.data.setUsage(DynamicDrawUsage); five(this.data, g, ['point', 'along', 'tone', 'hot', 'info']); g.setAttribute('position', new Float32BufferAttribute(new Float32Array(LONG * 2 * BANDS * 3), 3));
    for (let b = 0; b < BANDS; b++) for (let i = 0; i < LONG - 1; i++) { const k = (b * LONG + i) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } g.setIndex(idx);
    const pt: any = attribute('point', 'vec4'), al: any = attribute('along', 'vec4'), tone: any = attribute('tone', 'vec4'), hot: any = attribute('hot', 'vec4'), info: any = attribute('info', 'vec4'), m = lit();
    m.positionNode = pt.xyz.add(normalize((cross as any)(al.xyz, normalize((cameraPosition as any).sub(pt.xyz))).add(vec3(1e-5))).mul(pt.w).mul(al.w));
    const v: any = abs(info.y), u: any = info.x, kind: any = hot.w, is = (k: number): any => step(k - .5, kind).mul(step(kind, k + .5)), T: any = beat, sd: any = info.z, body: any = saturate(v.oneMinus());
    const flow: any = noise(vec3(u.mul(info.w).sub(T.mul(5.5)), info.y.mul(1.3).add(sd.mul(9)), T.mul(1.2).add(sd))), fine: any = noise(vec3(u.mul(info.w).mul(2.6).sub(T.mul(9)), info.y.mul(2.9).add(sd.mul(5)), T.mul(2)));
    const bolt: any = smoothstep(.26, 0, v).add(pow(body, 3).mul(.42)), flame: any = saturate(pow(body.add(.0001), .8).mul(u.oneMinus().mul(.95).add(.10)).add(flow.mul(.42).add(fine.mul(.22)).mul(u.mul(.8).add(.25))).sub(u.mul(.20))).mul(smoothstep(0, .22, body)).mul(smoothstep(0, .10, u.add(body.mul(.06)))), line = (w: number, o: number): any => pow(saturate(float(1).sub(abs(info.y.sub(sin(u.mul(info.w).add(sd.mul(6)).add(T.mul(4)).add(o)).mul(.55))).mul(w))), 2), silk: any = line(3.4, 0).add(line(4.6, 2.3).mul(.7)).add(line(6, 4.1).mul(.5)).add(pow(body, 2).mul(.16)).mul(smoothstep(1, .15, u)).mul(smoothstep(0, .3, body)), wind: any = pow(body.add(.0001), 1.6).mul(sin(u.mul(3.1416))).mul(flow.mul(.5).add(.6)).mul(.55);
    const h: any = saturate(bolt.mul(is(0)).add(flame.mul(is(1))).add(silk.mul(is(2)).mul(.85)).add(wind.mul(is(3)))); m.colorNode = vec4(ramp(h, tone.rgb, hot.rgb).mul(tone.w), h.mul(saturate(tone.w)).mul(is(1).mul(.55).add(is(0).mul(.35)).add(is(2).mul(.3)).add(is(3).mul(.15))));
    this.mesh = new Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  begin() { this.n = 0; }
  // at() writes x, y, z and half the width for each point, from the head (0) to the tail (1).
  band(kind: number, tone: string, hot: string, power: number, seed: number, at: (k: number, o: number[]) => void, waves = 6) {
    if (this.n >= BANDS || power < .01) return; const p = this.pts, a = this.data.array as Float32Array, t = ink(tone), h = ink(hot), o = this.out; let w = this.n++ * LONG * 40; for (let i = 0; i < LONG; i++) { at(i / (LONG - 1), o); p.set(o, i * 4); }
    for (let i = 0; i < LONG; i++) { const b = Math.max(0, i - 1) * 4, c = Math.min(LONG - 1, i + 1) * 4, q = i * 4, dx = p[c] - p[b], dy = p[c + 1] - p[b + 1], dz = p[c + 2] - p[b + 2], l = Math.hypot(dx, dy, dz) || 1; for (const s of [-1, 1]) { a[w] = p[q]; a[w + 1] = p[q + 1]; a[w + 2] = p[q + 2]; a[w + 3] = p[q + 3]; a[w + 4] = dx / l; a[w + 5] = dy / l; a[w + 6] = dz / l; a[w + 7] = s; a[w + 8] = t.r; a[w + 9] = t.g; a[w + 10] = t.b; a[w + 11] = power; a[w + 12] = h.r; a[w + 13] = h.g; a[w + 14] = h.b; a[w + 15] = kind; a[w + 16] = i / (LONG - 1); a[w + 17] = s; a[w + 18] = seed; a[w + 19] = waves; w += 20; } }
  }
  end() { this.mesh.visible = this.n > 0; if (this.n) { this.mesh.geometry.setDrawRange(0, this.n * (LONG - 1) * 6); this.data.needsUpdate = true; } }
}
const hash = (i: number, s: number) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; }, steps = (x: number, s: number) => { const i = Math.floor(x), f = x - i; return hash(i, s) + (hash(i + 1, s) - hash(i, s)) * f; };
// The broken path of a spark: three sizes of zigzag, still at both ends.
export const jag = (k: number, s: number) => (steps(k * 4, s) + steps(k * 9, s + 3) * .5 + steps(k * 21, s + 7) * .28) * Math.min(1, k * 6, (1 - k) * 6);

// ---- marks on the ground, seen from any angle
export const G = { light: 0, scorch: 1, cracks: 2, shock: 3, seal: 4 };
export class Marks {
  readonly mesh: Mesh; private geo = new InstancedBufferGeometry(); private data: InstancedInterleavedBuffer; private n = 0; private kept: { on: boolean; kind: number; x: number; y: number; z: number; size: number; t: number; life: number; power: number; seed: number; tone: string; hot: string }[]; private next = 0; private max = 22;
  constructor() {
    this.kept = Array.from({ length: 12 }, () => ({ on: false, kind: 0, x: 0, y: 0, z: 0, size: 1, t: 0, life: 1, power: 1, seed: 0, tone: '#fff', hot: '#fff' })); const q = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.geo.setIndex(q.index); this.geo.setAttribute('position', q.attributes.position); this.geo.setAttribute('uv', q.attributes.uv); this.data = new InstancedInterleavedBuffer(new Float32Array(this.max * 20), 20, 1); this.data.setUsage(DynamicDrawUsage); five(this.data, this.geo, ['place', 'dir', 'tone', 'hot', 'info']); this.geo.instanceCount = 1;
    const place: any = attribute('place', 'vec4'), tone: any = attribute('tone', 'vec4'), hot: any = attribute('hot', 'vec4'), info: any = attribute('info', 'vec4'), m = lit(); m.positionNode = positionLocal.mul(place.w).add(place.xyz);
    const p: any = uv().sub(.5).mul(2), r: any = length(p), a: any = atan(p.y, p.x), kind: any = info.x, k: any = info.y, sd: any = info.z, is = (i: number): any => step(i - .5, kind).mul(step(kind, i + .5)), n: any = noise(vec3(p.mul(3.2).add(sd.mul(17)), sd.mul(5))), n2: any = noise(vec3(p.mul(8.5).add(sd.mul(11)), sd)), T: any = beat;
    const pool: any = pow(saturate(r.oneMinus()), 2.0), burn: any = smoothstep(.95, .25, r.add(n.mul(.38))), veins: any = pow(saturate(float(1).sub(abs(n2).mul(3.2))), 3).mul(burn);
    // Cracks run out from the blow, thinner as they go, and each has a length of its own.
    const turn: any = a.mul(9 / 6.2832).add(n.mul(.9)).add(noise(vec3(r.mul(5), sd.mul(31), 0)).mul(.55)), lane: any = floor(turn), far: any = fract(sin(lane.mul(12.9).add(sd.mul(78))).mul(4375.5)).mul(.55).add(.42), split: any = smoothstep(.085, .012, abs(fract(turn).sub(.5)).mul(r.mul(.9).add(.10)).div(smoothstep(far, far.mul(.2), r).add(.02))).mul(smoothstep(far, far.mul(.86), r));
    const ring: any = smoothstep(1, .90, r).mul(pow(smoothstep(.45, .92, r), 2)).mul(saturate(n.mul(1.1).add(.7))), licks: any = noise(vec3(a.mul(2.2), r.mul(3).sub(T.mul(2.4)), T.mul(.7).add(sd))), seal: any = smoothstep(.13, .0, abs(r.sub(.76).add(licks.mul(.07)))).mul(saturate(licks.mul(.7).add(.75))).add(smoothstep(.035, .0, abs(r.sub(.60))).mul(step(.42, fract(a.mul(8 / 6.2832).add(T.mul(.35))))).mul(.6)).add(smoothstep(.8, .1, r).mul(.10));
    const cool: any = pow(saturate(k.oneMinus()), 2.5), heat: any = saturate(pool.mul(is(0)).mul(.7).add(veins.mul(cool).mul(is(1))).add(split.mul(cool).mul(.9).mul(is(2))).add(ring.mul(is(3)).mul(.75)).add(seal.mul(is(4)).mul(.85))), dark: any = max(burn.mul(is(1)).mul(.72), split.mul(is(2)).mul(.85)).mul(smoothstep(1, .6, k));
    m.colorNode = vec4(ramp(heat, tone.rgb, hot.rgb).mul(tone.w), max(dark, heat.mul(.25)).mul(saturate(tone.w))); this.mesh = new Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  begin() { this.n = 0; }
  put(kind: number, x: number, y: number, z: number, size: number, tone: string, hot: string, power: number, k = 0, seed = .3) { if (this.n >= this.max || power < .01) return; const a = this.data.array as Float32Array, i = this.n++ * 20, t = ink(tone), h = ink(hot); a[i] = x; a[i + 1] = y + .010 + kind * .002; a[i + 2] = z; a[i + 3] = size; a[i + 8] = t.r; a[i + 9] = t.g; a[i + 10] = t.b; a[i + 11] = power; a[i + 12] = h.r; a[i + 13] = h.g; a[i + 14] = h.b; a[i + 16] = kind; a[i + 17] = k; a[i + 18] = seed; }
  leave(kind: number, x: number, y: number, size: number, tone: string, hot: string, life: number, power = 1, z = 0) { Object.assign(this.kept[this.next = (this.next + 1) % this.kept.length], { on: true, kind, x, y, z, size, t: 0, life, power, seed: rnd(), tone, hot }); }
  end(dt: number) { for (const p of this.kept) if (p.on) { p.t += dt; const k = p.t / p.life; if (k >= 1) { p.on = false; continue; } const wave = p.kind === G.shock; this.put(p.kind, p.x, p.y, p.z, p.size * (wave ? .2 + .8 * (1 - (1 - k) * (1 - k) * (1 - k)) : Math.min(1, .55 + p.t * 7)), p.tone, p.hot, p.power * (wave ? 1 - k : Math.min(1, (1 - k) / .4)), k, p.seed); } this.geo.instanceCount = Math.max(1, this.n); this.mesh.visible = this.n > 0; if (this.n) this.data.needsUpdate = true; }
  clear() { for (const p of this.kept) p.on = false; }
}

// ---- solid pieces: stone, leaf, link and crystal. They fall, turn, bounce, and the lamps light them.
interface Piece { on: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; drag: number; size: number; t: number; life: number; spin: number; a: number; heat: number; flat: number; axis: Vector3; tone: Color; sway: number }
const PIECE = { vx: 0, vy: 0, vz: 0, g: 9, drag: .4, size: .05, life: 1, spin: 8, heat: 0, flat: 1, sway: 0 };
export class Solids {
  readonly mesh: InstancedMesh; private list: Piece[]; private next = 0; private tint: InstancedBufferAttribute; private n = 0; private max: number; private m = new Matrix4(); private q = new Quaternion(); private p = new Vector3(); private s = new Vector3();
  constructor(geo: BufferGeometry, mat: Material, loose: number, set: number) { this.max = loose + set; this.list = Array.from({ length: loose }, () => ({ on: false, x: 0, y: 0, z: 0, t: 0, a: 0, axis: new Vector3(0, 1, 0), tone: new Color(), ...PIECE })); this.tint = new InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute; geo.setAttribute('tint', this.tint); this.mesh = new InstancedMesh(geo, mat, this.max); this.mesh.instanceMatrix.setUsage(DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.count = 1; this.mesh.setMatrixAt(0, new Matrix4().makeScale(0, 0, 0)); }
  add(x: number, y: number, z: number, tone: string, o: Partial<typeof PIECE> = {}) { const p = this.list[this.next = (this.next + 1) % this.list.length]; Object.assign(p, PIECE, o); p.on = true; p.x = x; p.y = y; p.z = z; p.t = 0; p.a = rnd() * 6.3; p.axis.set(spread(1), spread(1), spread(1) + .01).normalize(); p.tone.copy(ink(tone)); }
  begin() { this.n = 0; }
  put(x: number, y: number, z: number, sx: number, sy: number, sz: number, q: Quaternion, tone: Color, heat: number) { if (this.n >= this.max) return; this.mesh.setMatrixAt(this.n, this.m.compose(this.p.set(x, y, z), q, this.s.set(sx, sy, sz))); this.tint.setXYZW(this.n++, tone.r, tone.g, tone.b, heat); }
  end(dt: number) {
    for (const p of this.list) if (p.on) {
      p.t += dt; if (p.t >= p.life) { p.on = false; continue; } const k = Math.exp(-p.drag * dt); p.vx = p.vx * k + (p.sway ? Math.sin(p.t * 7 + p.a) * p.sway * dt : 0); p.vy = p.vy * k - p.g * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.spin * dt; if (p.y < p.size * .5 && p.vy < 0) { p.y = p.size * .5; p.vy *= -.32; p.vx *= .55; p.vz *= .55; p.spin *= .5; }
      const e = p.size * Math.min(1, (1 - p.t / p.life) / .25, p.t * 30 + .2); this.put(p.x, p.y, p.z, e, e * p.flat, e, this.q.setFromAxisAngle(p.axis, p.a), p.tone, p.heat * Math.max(0, 1 - p.t / p.life * 1.3));
    }
    this.mesh.count = Math.max(1, this.n); this.mesh.visible = this.n > 0; if (this.n) this.mesh.instanceMatrix.needsUpdate = this.tint.needsUpdate = true;
  }
  clear() { for (const p of this.list) p.on = false; }
}
const facets = (g: BufferGeometry) => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
export const stone = () => { const g = new IcosahedronGeometry(.6, 1), p = g.attributes.position, v = new Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .22 * Math.sin(v.x * 9 + v.y * 5) * Math.cos(v.z * 7 - v.y * 4); p.setXYZ(i, v.x * k, v.y * k * .82, v.z * k * 1.12); } return facets(g); };
export const leaf = () => { const g = new PlaneGeometry(1, .6, 8, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 2, y = p.getY(i) / .3, w = Math.max(0, Math.pow(Math.max(0, 1 - x * x), .7)) * (1 - x * .25); p.setXYZ(i, x * .5, y * w * .27, Math.abs(y) * w * .10 + x * x * .10); } g.computeVertexNormals(); return g; };
export const crystal = () => facets(new LatheGeometry([new Vector2(.0001, 0), new Vector2(.15, 0), new Vector2(.19, .55), new Vector2(.0001, 1)], 6));
export const link = () => new TorusGeometry(.42, .13, 8, 16).scale(1.25, .78, 1);
export function anchor() {
  const arc = new TorusGeometry(.42, .075, 8, 18, Math.PI * .92).rotateZ(Math.PI * 1.04), shaft = new CylinderGeometry(.07, .085, 1.05, 10).translate(0, .08, 0), bar = new CylinderGeometry(.055, .055, .56, 8).rotateZ(Math.PI / 2).translate(0, .40, 0), eye = new TorusGeometry(.12, .04, 8, 14).translate(0, .70, 0);
  const s = new Shape(); s.moveTo(0, .20); s.lineTo(.13, -.10); s.lineTo(0, -.03); s.lineTo(-.13, -.10); const tip = (k: number) => new ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }).translate(0, 0, -.035).rotateZ(-k * .45).translate(k * .43, .04, 0);
  return mergeGeometries([arc, shaft, bar, eye, tip(1), tip(-1)].map(g => { const f = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(f.attributes)) if (!['position', 'normal', 'uv'].includes(n)) f.deleteAttribute(n); return f; }))!;
}
// Pieces take their colour from the tint; what is hot shines from the inside, more at the edges.
export function solid(o: { rough: number; metal?: number; rim?: number; grain?: number; clear?: number; two?: boolean }) {
  const m = new MeshStandardNodeMaterial({ side: o.two ? DoubleSide : 0 as any }), t: any = attribute('tint', 'vec4'), edge: any = float(1).sub(saturate(abs(dot(normalize(normalWorld), normalize((cameraPosition as any).sub(positionWorld)))))), g: any = noise(positionLocal.mul(6).add(vec3(0, 0, positionLocal.z.mul(4)))).mul(o.grain ?? .25);
  m.colorNode = vec4(t.rgb.mul(g.add(1)), 1); m.roughnessNode = float(o.rough); m.metalnessNode = float(o.metal ?? 0); m.emissiveNode = t.rgb.mul(pow(edge.add(.001), 2).mul(o.rim ?? 0)).add(ramp(saturate(t.w.mul(g.mul(1.6).add(.9))), t.rgb, mix(t.rgb, vec3(1), .5)).mul(step(.01, t.w)));
  if (o.clear) { m.transparent = true; m.opacityNode = saturate(edge.mul(.7).add(o.clear)); } return m;
}

// ---- the hull around the ball: thin over the ball, thick at its edge, drawn out behind it by the speed
export interface HullLook { size: number; tail: number; rough: number; rim: number; veins: number; flame: number; power: number }
export class Hull {
  readonly meshes: Mesh[]; private tone = uniform(new Color()); private hot = uniform(new Color()); private back = uniform(new Vector3(0, 1, 0)); private tail = uniform(0); private rough = uniform(0); private rim = uniform(1); private veins = uniform(0); private flame = uniform(0); private power = uniform(0); private squash = uniform(0);
  constructor(count: number) {
    const m = lit({ side: 0 }), n: any = normalize(normalLocal), T: any = beat, along: any = dot(n, this.back), drift: any = (this.back as any).mul(T.mul(3.2)), wave: any = noise(vec3(n.xy.mul(2.1).sub(drift.xy), n.z.mul(1.7).add(T.mul(.8)))), pull: any = pow(saturate(along), 2.2);
    m.positionNode = positionLocal.mul(wave.mul(this.rough).add(1)).add((this.back as any).mul(pull.mul(this.tail).mul(wave.mul(.45).add(1)))).add((this.back as any).mul(along.mul(this.squash)));
    const edge: any = float(1).sub(saturate(dot(normalize(normalWorld), normalize((cameraPosition as any).sub(positionWorld))))), net: any = pow(saturate(float(1).sub(abs(noise(vec3(n.xy.mul(3.4).add(T.mul(1.7)), n.z.mul(3.1).sub(T.mul(2.3))))).mul(4.6))), 3), tongue: any = saturate(wave.mul(.8).add(noise(vec3(n.xy.mul(4.6).sub(drift.xy.mul(1.7)), n.z.mul(3))).mul(.5)).add(.45)).mul(smoothstep(-.55, .5, along));
    const h: any = saturate(pow(edge.add(.001), 2.6).mul(this.rim).add(net.mul(this.veins).mul(edge.mul(.7).add(.3))).add(tongue.mul(this.flame).mul(edge.mul(.75).add(.12)))).mul(smoothstep(1, .82, edge)); m.colorNode = vec4(ramp(h, this.tone, this.hot).mul(this.power), h.mul(.4).mul(this.power));
    const g = new SphereGeometry(1, 40, 28); this.meshes = Array.from({ length: count }, () => { const x = new Mesh(g, m); x.renderOrder = 4; x.frustumCulled = false; x.visible = false; return x; });
  }
  set(o: HullLook, tone: string, hot: string, bx: number, by: number, squash = 0, power = 1) { (this.tone.value as Color).copy(ink(tone)); (this.hot.value as Color).copy(ink(hot)); (this.back.value as Vector3).set(bx, by, 0); this.tail.value = o.tail; this.rough.value = o.rough; this.rim.value = o.rim; this.veins.value = o.veins; this.flame.value = o.flame; this.power.value = o.power * power; this.squash.value = squash; }
  show(i: number, x: number, y: number, size: number) { const m = this.meshes[i]; m.visible = true; m.position.set(x, y, 0); m.scale.setScalar(size); }
  hide() { for (const m of this.meshes) m.visible = false; }
}

// ---- where something has been: the newest point first
export class Path {
  private d = new Float32Array(72 * 3); n = 0; private t = 0;
  add(x: number, y: number, dt: number) { const d = this.d; this.t += dt; if (this.n && Math.hypot(d[0] - x, d[1] - y) > 1.1) this.n = 0; if (!this.n || this.t - d[5] > .011 || this.n < 2) { d.copyWithin(3, 0, 71 * 3); this.n = Math.min(72, this.n + 1); } d[0] = x; d[1] = y; d[2] = this.t; if (this.n === 1) { d[3] = x; d[4] = y; d[5] = this.t; this.n = 2; } }
  // The place it was in, that many seconds ago.
  at(ago: number, o: number[]) { const d = this.d, want = this.t - ago; let i = 1; while (i < this.n - 1 && d[i * 3 + 2] > want) i++; const a = (i - 1) * 3, b = i * 3, span = d[a + 2] - d[b + 2], k = span > 1e-5 ? Math.max(0, Math.min(1, (d[a + 2] - want) / span)) : 0; o[0] = d[a] + (d[b] - d[a]) * k; o[1] = d[a + 1] + (d[b + 1] - d[a + 1]) * k; }
  clear() { this.n = 0; }
}
