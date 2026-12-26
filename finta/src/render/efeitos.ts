// Effects of the match. Each one starts from an event, says one thing and leaves fast. The ball stays the clearest thing on screen.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshPhysicalNodeMaterial, PlaneGeometry, Quaternion, SphereGeometry, SRGBColorSpace, Vector3 } from 'three/webgpu';
import { abs, atan, attribute, bumpMap, color, cos, dot, float, floor, fract, instanceIndex, length, max, mix, normalize, normalWorld, cameraPosition, positionWorld, positionLocal, pow, saturate, sin, smoothstep, step, texture, time, uniform, uv, vec2, vec3, vec4, sqrt, select } from 'three/tsl';
import { noise } from './ruido';
import { light } from './tinta';
import { clamp, smooth } from './clips';

const GOLD = '#f2c55c', HALO = '#45ffe1';
const glow = (o = {}) => new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, ...o });

// White ball with dark panels; gold seams while the DEUS comet burns.
export class BallView {
  readonly mesh: Mesh; readonly line: Mesh; private hot = uniform(0); private base = uniform(new Color('#ffffff')); private patch = uniform(new Color('#33426b')); private seam = uniform(new Color('#8c98b4')); private lit = uniform(0); private spin = new Quaternion();
  constructor() {
    const el = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), c = el.getContext('2d')!, img = c.createImageData(1024, 512), phi = (1 + Math.sqrt(5)) / 2;
    const five: Vector3[] = []; for (const a of [-1, 1]) for (const b of [-phi, phi]) five.push(new Vector3(0, a, b), new Vector3(a, b, 0), new Vector3(b, 0, a)); five.forEach(v => v.normalize());
    const six: Vector3[] = []; const q = 1 / phi; for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const d of [-1, 1]) six.push(new Vector3(a, b, d)); six.push(new Vector3(0, a * q, b * phi), new Vector3(a * q, b * phi, 0), new Vector3(b * phi, 0, a * q)); } six.forEach(v => v.normalize());
    const p = new Vector3();
    for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) {
      const th = y / 512 * Math.PI, ph = x / 1024 * Math.PI * 2; p.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
      let a = 9, b = 9, dark = false; // two nearest panels: the seam runs where they tie
      for (const v of five) { const d = Math.acos(clamp(p.dot(v), -1, 1)) + .125; if (d < a) { b = a; a = d; dark = true; } else if (d < b) b = d; }
      for (const v of six) { const d = Math.acos(clamp(p.dot(v), -1, 1)); if (d < a) { b = a; a = d; dark = false; } else if (d < b) b = d; }
      const gap = Math.min(1, (b - a) / .075), i = (y * 1024 + x) * 4; img.data[i] = dark ? 255 : 0; img.data[i + 1] = 255 * (1 - Math.sqrt(1 - (1 - gap) * (1 - gap))); img.data[i + 2] = 255 * (.5 + .5 * Math.sin(x * .9) * Math.sin(y * .9)); img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0); const t = new CanvasTexture(el); t.anisotropy = 8;
    // Stitched leather under a coat of varnish: the panels swell, the seams sink, and a little of its own light keeps it the clearest thing on the pitch.
    const k: any = texture(t), Vw: any = normalize(cameraPosition.sub(positionWorld)), edge: any = float(1).sub(saturate(dot(normalize(normalWorld), Vw))), cut: any = smoothstep(.55, .95, k.g), h: any = k.g.negate().mul(.030).add(k.b.mul(.0012));
    const m = new MeshPhysicalNodeMaterial({ roughness: .42, clearcoat: .55, clearcoatRoughness: .22 }), tone: any = mix(mix(this.base, this.patch, k.r), mix(this.seam.mul(.5), color(GOLD), this.hot), cut); m.colorNode = vec4(tone.mul(k.g.mul(.35).oneMinus()), 1); m.normalNode = bumpMap(h);
    m.emissiveNode = tone.mul(.16).add(color(HALO).mul(this.hot).mul(edge.pow(2)).mul(1.3)).add(color(GOLD).mul(this.hot).mul(cut).mul(2.4)).add(tone.mul(k.r.max(cut)).mul(this.lit).mul(1.4)); this.mesh = new Mesh(new SphereGeometry(1, 48, 32), m); this.mesh.castShadow = true;
    // A breath of shade around it, only seen over bright things.
    const l = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); l.colorNode = vec4(color('#04070d'), smoothstep(1, .70, length(uv().sub(.5).mul(2))).mul(.55)); this.line = new Mesh(new PlaneGeometry(2.9, 2.9), l);
  }
  dress(b: { base: string; patch: string; seam: string; emit?: number }) { (this.base.value as Color).set(b.base); (this.patch.value as Color).set(b.patch); (this.seam.value as Color).set(b.seam); this.lit.value = b.emit ?? 0; }
  update(x: number, y: number, r: number, turn: number, vy: number, comet: number, squash: number) {
    this.spin.setFromAxisAngle(new Vector3(clamp(vy * .02, -.3, .3), .12, 1).normalize(), -turn);
    this.line.position.set(x, y, -.13); this.line.scale.setScalar(r); this.mesh.position.set(x, y, 0); this.mesh.scale.set(r * (1 - squash * .13), r * (1 + squash * .13), r); this.mesh.quaternion.copy(this.spin); if (squash) this.mesh.quaternion.identity(); this.hot.value = comet;
  }
}

// Ribbon behind the ball: a taper that remembers where the ball was.
export class Trail {
  readonly mesh: Mesh; private pts: { x: number; y: number; t: number }[] = []; private pos: Float32Array; private heat = uniform(0); private strength = uniform(0); private inner = uniform(new Color('#a9c4ee')); private outer = uniform(new Color('#a9c4ee')); private rich = uniform(0); private N = 34;
  constructor() {
    const g = new BufferGeometry(), n = this.N, uvs: number[] = [], idx: number[] = []; this.pos = new Float32Array(n * 2 * 3);
    for (let i = 0; i < n; i++) { uvs.push(i / (n - 1), 0, i / (n - 1), 1); if (i < n - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('uv', new Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
    const m = glow(), u: any = uv().x, v: any = abs(uv().y.sub(.5)).mul(2), flow: any = sin(u.mul(26).add(time.mul(30)).add(uv().y.mul(5))).mul(.5).add(.5);
    const core: any = smoothstep(.55, .0, v), body: any = smoothstep(1, .35, v), life: any = pow(float(1).sub(u), 1.5);
    const plain: any = mix(this.inner, this.outer, smoothstep(.1, .8, v.add(u.mul(.3)))).mul(body.mul(mix(float(.26), flow.mul(.45).add(1.0), this.rich))).add(vec3(1).mul(core).mul(this.rich).mul(.30)), god: any = mix(color(GOLD), color(HALO), smoothstep(.05, .55, v.add(u.mul(.35)))).mul(body.mul(flow.mul(.5).add(.75))).add(vec3(1).mul(core).mul(.65));
    m.colorNode = vec4(mix(plain, god, this.heat).mul(life).mul(this.strength), 1); this.mesh = new Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  clear() { this.pts = []; }
  dress(c?: [string, string]) { (this.inner.value as Color).set(c?.[0] ?? '#a9c4ee'); (this.outer.value as Color).set(c?.[1] ?? '#a9c4ee'); this.rich.value = c ? 1 : 0; }
  update(x: number, y: number, r: number, speed: number, comet: number, now: number, stay = 170) {
    const last = this.pts[0]; if (last && Math.hypot(last.x - x, last.y - y) > 1.2) this.pts = [];
    if (!last || Math.hypot(last.x - x, last.y - y) > .012) this.pts.unshift({ x, y, t: now });
    const span = comet > 0 ? 420 : stay; this.pts = this.pts.filter(p => now - p.t < span).slice(0, 90); this.heat.value = clamp(comet * 1.5); this.strength.value = comet > 0 ? 1 : smooth(3.5, 9, speed);
    const n = this.N, P = this.pts, at = (k: number) => { const f = k * (P.length - 1), i = Math.floor(f), a = P[i], b = P[Math.min(P.length - 1, i + 1)], t = f - i; return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]; };
    this.mesh.visible = P.length > 2; if (!this.mesh.visible) return;
    for (let i = 0; i < n; i++) { const k = i / (n - 1), [ax, ay] = at(k), [bx, by] = at(Math.min(1, k + .04)), [cx, cy] = at(Math.max(0, k - .04)); let nx = -(by - cy), ny = bx - cx; const l = Math.hypot(nx, ny) || 1, w = r * (comet > 0 ? 1.25 : .82) * (1 - k * .82); nx *= w / l; ny *= w / l; this.pos.set([ax + nx, ay + ny, -.06, ax - nx, ay - ny, -.06], i * 6); }
    (this.mesh.geometry.attributes.position as BufferAttribute).needsUpdate = true;
  }
}

// DEUS kick: ribbons leave the crown in the wind-up, two rings close on the body at the strike, a star opens behind the ball.
export class GodKick {
  readonly group = new Group(); private rings: { mesh: Mesh; grow: any; head: any; fade: any; tilt: number; dir: number }[] = []; private star: Mesh; private age = 9; private life = uniform(0); private wave: Mesh; private sparks: InstancedMesh; private dirs: Vector3[] = [];
  constructor() {
    for (const [i, col, w] of [[0, GOLD, .070], [1, HALO, .050], [2, '#fff1c2', .026]] as const) {
      const n = 96, pos: number[] = [], uvs: number[] = [], idx: number[] = [];
      for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2; for (const s of [-1, 1]) { pos.push(Math.cos(a), s * w * 1.1, Math.sin(a)); uvs.push(k / n, (s + 1) / 2); } if (k < n) { const b = k * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
      const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
      const grow = uniform(1), head = uniform(0), fade = uniform(0), m = glow(), u: any = fract(head.sub(uv().x)), v: any = abs(uv().y.sub(.5)).mul(2), tail: any = pow(float(1).sub(u), 1.9), width: any = tail.mul(.9).add(.10);
      m.colorNode = vec4(color(col).mul(smoothstep(width, width.mul(.35), v)).mul(tail).mul(1.35).add(vec3(1).mul(smoothstep(width.mul(.4), 0, v)).mul(tail).mul(.55)).mul(fade), 1);
      const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; this.group.add(mesh); this.rings.push({ mesh, grow, head, fade, tilt: [-.42, .40, -.08][i], dir: i % 2 ? -1 : 1 });
    }
    const quad = new PlaneGeometry(1, 1), p: any = uv().sub(.5).mul(2), a: any = atan(p.y, p.x), r: any = length(p), k: any = this.life; // k from 0 to 1
    const spike: any = pow(abs(cos(a.mul(4).add(.35))), 9).mul(.95).add(pow(abs(cos(a.mul(7).add(1.1))), 14).mul(.62)).add(.16), reach: any = spike.mul(smoothstep(0, .22, k)).mul(1.02);
    const shape: any = smoothstep(reach, reach.mul(.45), r).mul(smoothstep(.85, .40, k)), hollow: any = smoothstep(k.mul(1.2).sub(.42), k.mul(1.2).sub(.12), r);
    const sm = glow(); sm.colorNode = vec4(mix(vec3(1.5), mix(color(HALO), color(GOLD), step(.5, fract(a.mul(1.2732).add(.2)))).mul(1.5), smoothstep(.10, .42, r)).mul(shape).mul(hollow), 1); this.star = new Mesh(quad, sm); this.star.renderOrder = 1;
    const wm = glow(); const front: any = k.mul(.95), ring: any = smoothstep(.10, 0, abs(r.sub(front))).mul(smoothstep(1, .3, k)); wm.colorNode = vec4(color(HALO).mul(ring).mul(.75), 1); this.wave = new Mesh(quad, wm); this.wave.renderOrder = 1; this.wave.scale.set(2.2, .5, 1);
    const spm = glow(); spm.colorNode = vec4(mix(color(GOLD), color(HALO), step(.5, attribute('tone', 'float'))).mul(smoothstep(1, .2, length(uv().sub(.5).mul(vec2(2, 2))))).mul(1.7), 1);
    const sg = new PlaneGeometry(.16, .026); sg.setAttribute('tone', new InstancedBufferAttribute(new Float32Array(26).map((_, i) => i % 2), 1)); this.sparks = new InstancedMesh(sg, spm, 26); this.sparks.frustumCulled = false; this.sparks.renderOrder = 4;
    for (let i = 0; i < 26; i++) { const t = i / 26 * Math.PI * 2 + (i * 1.7 % .5), s = 1.6 + (i * 37 % 13) / 5; this.dirs.push(new Vector3(Math.cos(t) * s, Math.sin(t) * s * .8 + .8, (i % 3 - 1) * .5)); }
    this.group.add(this.star, this.wave, this.sparks);
  }
  strike(x: number, y: number) { this.age = 0; this.star.position.set(x, y, -.16); this.wave.position.set(x, .03, .1); }
  update(dt: number, on: boolean, frame: number, x: number, y: number, size: number, facing: number, now: number) {
    this.age += dt; const active = on && frame > 0 && frame < 15, open = smooth(0, 3, frame), close = smooth(3, 5, frame), gone = 1 - smooth(9, 14.5, frame);
    for (const [i, r] of this.rings.entries()) {
      r.mesh.visible = active && (i < 2 || frame < 7); if (!r.mesh.visible) continue;
      const rad = size * (.20 + .34 * open - .10 * close + .16 * smooth(8, 14, frame)), rise = .92 * (1 - open) + .56 * open - .05 * i;
      r.mesh.position.set(x + facing * .06 * size, y + rise * size, 0); r.mesh.scale.set(rad, size * .9, rad); r.mesh.rotation.set(.34 + .08 * i, 0, r.tilt * facing * (.4 + .6 * open)); r.head.value = (now * .0021 * r.dir * facing + i * .33) % 1; r.fade.value = open * gone * (i === 2 ? .7 : 1);
    }
    const k = this.age / .36; this.life.value = clamp(k); for (const m of [this.star, this.wave]) m.visible = k < 1; this.star.scale.setScalar(size * (1.05 + .35 * k)); this.star.rotation.z = .2 + k * .12;
    this.sparks.visible = this.age < .5; if (!this.sparks.visible) return; const m = new Matrix4(), q = new Quaternion(), t = this.age, z = new Vector3(0, 0, 1);
    this.dirs.forEach((d, i) => { const vy = d.y - 6 * t, s = Math.max(0, 1 - t / .5) * (.7 + (i % 4) * .2); m.compose(new Vector3(this.star.position.x + d.x * t, this.star.position.y + d.y * t - 3 * t * t, d.z * t), q.setFromAxisAngle(z, Math.atan2(vy, d.x)), new Vector3(s, s, s)); this.sparks.setMatrixAt(i, m); }); this.sparks.instanceMatrix.needsUpdate = true;
  }
}

// Dust kicked up by steps, jumps and hits: soft, torn by its own movement, lit from above.
export class Dust {
  readonly mesh: InstancedMesh; private list: { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number }[] = []; private n = 40; private pale = uniform(new Color('#e3f1ec')); private dark = uniform(new Color('#8fb7b4'));
  tint(c: string) { (this.pale.value as Color).set(c); (this.dark.value as Color).set(c).multiplyScalar(.62); }
  constructor() {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), p: any = uv().sub(.5).mul(2), age: any = attribute('age', 'float'), n: any = noise(vec3(p.mul(1.7), age.mul(1.3).add(float(instanceIndex).mul(3.7)))).mul(.5).add(noise(vec3(p.mul(4.2), age.mul(2).add(float(instanceIndex)))).mul(.25)), r: any = length(p);
    const body: any = smoothstep(1, .10, r.add(n.mul(.75))).mul(smoothstep(1, .92, r)); m.colorNode = vec4(mix(this.dark, this.pale, smoothstep(-.5, .7, p.y.add(n))).mul(.62).mul(light.dim), body.mul(.42).mul(smoothstep(1, .25, age)));
    const g = new PlaneGeometry(1, 1); g.setAttribute('age', new InstancedBufferAttribute(new Float32Array(this.n).fill(1), 1).setUsage(DynamicDrawUsage)); this.mesh = new InstancedMesh(g, m, this.n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  puff(x: number, y: number, count: number, power: number, dir = 0) { for (let i = 0; i < count; i++) { const s = count === 1 ? -dir : (i / (count - 1) - .5) * 2; this.list.push({ x: x + s * .06, y: y + .03, vx: s * power + Math.random() * .1, vy: (.22 + Math.random() * .3) * power, r: .032 + Math.random() * .030 * (1 + power * .3), t: 0, life: .26 + Math.random() * .16 }); } this.list = this.list.slice(-this.n); }
  update(dt: number) {
    const m = new Matrix4(), age = this.mesh.geometry.attributes.age as InstancedBufferAttribute; for (const p of this.list) { p.t += dt; p.vx *= Math.exp(-5 * dt); p.vy *= Math.exp(-4 * dt); p.x += p.vx * dt; p.y += p.vy * dt; } this.list = this.list.filter(p => p.t < p.life);
    for (let i = 0; i < this.n; i++) { const p = this.list[i]; if (!p) { m.makeScale(0, 0, 0); age.setX(i, 1); } else { const k = p.t / p.life, s = p.r * (2.2 + 3.4 * k); m.makeScale(s * 2, s * 2, 1).setPosition(p.x, p.y + s * .4, .12); age.setX(i, k); } this.mesh.setMatrixAt(i, m); } this.mesh.instanceMatrix.needsUpdate = true; age.needsUpdate = true;
  }
}

// Paper in the colours of who scored.
export class Confetti {
  readonly mesh: InstancedMesh; private n = 170; private tones: Color[] = []; private kind = uniform(0);
  constructor() { const m = new MeshBasicNodeMaterial({ side: DoubleSide }), q: any = uv().sub(.5).mul(2), ax: any = abs(q.x), ay: any = abs(q.y), len: any = q.length();
    // Five cuts of paper: strip, star, flake, leaf and ember.
    const strip: any = step(ay, .58), star: any = step(sqrt(ax).add(sqrt(ay)), 1), flake: any = step(len, .62), leaf: any = step(ay.add(q.x.mul(q.x).mul(.55)), .48), ember: any = step(len, .42), k: any = this.kind;
    m.opacityNode = select(k.lessThan(.5), strip, select(k.lessThan(1.5), star, select(k.lessThan(2.5), flake, select(k.lessThan(3.5), leaf, ember)))); m.alphaTest = .5; m.colorNode = vec4(attribute('tone', 'vec3').mul(abs(normalWorld.z).mul(.45).add(.6)), 1); const g = new PlaneGeometry(.1, .1); g.setAttribute('tone', new InstancedBufferAttribute(new Float32Array(this.n * 3), 3)); this.mesh = new InstancedMesh(g, m, this.n); this.mesh.frustumCulled = false; this.mesh.visible = false; }
  colours(list: string[], shape = 'papel') { this.kind.value = ['papel', 'estrela', 'floco', 'folha', 'brasa'].indexOf(shape); this.tones = list.map(c => new Color(c)); const a = this.mesh.geometry.attributes.tone as InstancedBufferAttribute; for (let i = 0; i < this.n; i++) { const c = this.tones[i % this.tones.length]; a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true; }
  // Two bursts from the sides of the picture, where they were when it started: the camera may walk away, the paper stays in the place.
  private from = [0, 0]; private was = 9;
  update(age: number, left: number, right: number) {
    this.mesh.visible = age >= 0 && age < 3.2; if (age < this.was) this.from = [left, right]; this.was = age < 0 ? 9 : age; if (!this.mesh.visible) return; const m = new Matrix4(), q = new Quaternion(), ax = new Vector3(), one = new Vector3(1, 1, 1);
    for (let i = 0; i < this.n; i++) { const s = i % 2 ? 1 : -1, a = i * 71 % 97 / 97, b = i * 37 % 89 / 89, own = Math.max(0, age - (i * 53 % 83) / 83 * .24), drag = (1 - Math.exp(-1.7 * own)) / 1.7, x = this.from[s > 0 ? 1 : 0] - s * ((1.2 + a * 6.5) * drag * 1.25 + b * .3), y = .2 + a * .3 + (5.5 + b * 7) * drag - 1.05 * own * own * (.7 + .5 * a); one.setScalar(own > 0 ? Math.min(1, own * 9) : 1e-4); q.setFromAxisAngle(ax.set(Math.sin(i), Math.cos(i * 1.7), Math.sin(i * .6)).normalize(), age * (5 + b * 7) + i); m.compose(new Vector3(x + Math.sin(age * 4 + i) * .1, Math.max(.01, y), -1.8 + (i % 7) * .42), q, one); this.mesh.setMatrixAt(i, m); }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// A black sun behind the scorer when all six DEUS pieces are on.
// Soft dark disc under whatever is near the ground: it says how high things are, in every quality.
export class Contact {
  readonly mesh: Mesh; private power = uniform(0);
  constructor(wide: number) {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), d: any = uv().sub(.5).length().mul(2); m.colorNode = vec4(color('#02060f'), smoothstep(1, .15, d).mul(this.power)); this.mesh = new Mesh(new PlaneGeometry(wide, wide * .62), m); this.mesh.rotation.x = -Math.PI / 2; this.mesh.renderOrder = -1;
  }
  set(x: number, ground: number, height: number, k = .5) { const near = clamp(1 - height / 2.2); this.mesh.visible = near > .02; this.mesh.position.set(x, ground + .012, 0); this.mesh.scale.setScalar(.55 + .45 * near); this.power.value = k * near * near; }
}
// Two ribbons of the DEUS kit: a short rope of points that trails the waist.
export class Ribbons {
  readonly mesh: Mesh; private rope: Vector3[][]; private old: Vector3[][]; private geo = new BufferGeometry(); private pos: Float32Array; private fresh = true;
  constructor(tone = '#f2c55c') {
    const N = 9, idx: number[] = []; this.rope = [0, 1].map(() => Array.from({ length: N }, () => new Vector3())); this.old = this.rope.map(r => r.map(p => p.clone())); this.pos = new Float32Array(2 * N * 2 * 3);
    for (let r = 0; r < 2; r++) for (let i = 0; i < N - 1; i++) { const a = (r * N + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3)); this.geo.setIndex(idx); const m = new MeshBasicNodeMaterial({ side: DoubleSide }); m.colorNode = vec4(color(tone).mul(1.25), 1); this.mesh = new Mesh(this.geo, m); this.mesh.frustumCulled = false;
  }
  hide() { this.mesh.visible = false; this.fresh = true; }
  update(on: boolean, at: Vector3, back: Vector3, dt: number, size: number, time: number) {
    this.mesh.visible = on; if (!on) { this.fresh = true; return; } const L = .058 * size, n = Math.max(1, Math.ceil(dt / .009)), h = dt / n;
    this.rope.forEach((rope, r) => {
      const old = this.old[r], root = at.clone().addScaledVector(back, .055 * size); root.y -= r * .016 * size; root.z += (r - .5) * .05 * size;
      if (this.fresh || rope[0].distanceTo(root) > .8) rope.forEach((p, i) => { p.copy(root).addScaledVector(back, i * L * .6); p.y -= i * L * .7; old[i].copy(p); });
      for (let s = 0; s < n; s++) {
        for (let i = 1; i < rope.length; i++) { const p = rope[i], v = p.clone().sub(old[i]).multiplyScalar(.955); old[i].copy(p); p.add(v); p.y -= 5.2 * h * h; p.x += (back.x * 1.7 + Math.sin(time * 5 + i * .8 + r * 2) * .9) * h * h; p.z += Math.cos(time * 4.1 + i + r) * .8 * h * h; if (p.y < .02) p.y = .02; }
        rope[0].copy(root); for (let k = 0; k < 3; k++) for (let i = 1; i < rope.length; i++) { const d = rope[i].clone().sub(rope[i - 1]), l = d.length() || 1e-6; if (i === 1) rope[i].copy(rope[0]).addScaledVector(d, L / l); else { const e = (l - L) / l / 2; rope[i].addScaledVector(d, -e); rope[i - 1].addScaledVector(d, e); } } rope[0].copy(root);
      }
      const N = rope.length; for (let i = 0; i < N; i++) { const p = rope[i], w = .013 * size * (1 - i / N * .55), o = (r * N + i) * 6; this.pos.set([p.x, p.y + w, p.z, p.x, p.y - w, p.z + w * .6], o); }
    });
    this.fresh = false; this.geo.attributes.position.needsUpdate = true;
  }
}
// Light that leaves the body of who wears a very rare piece. Thirty small cards, moved by the graphics card.
const AURA = { brasa: 0, po: 0, estrela: 1, bolha: 2, folha: 3, faisca: 4 };
export class AuraView {
  readonly mesh: InstancedMesh; private a = uniform(new Color()); private b = uniform(new Color()); private at = uniform(new Vector3()); private high = uniform(1); private kind = uniform(0); private power = uniform(0); private key = '';
  constructor(n = 34) {
    const m = glow(), id: any = float(instanceIndex), h = (k: number): any => fract(sin(id.mul(12.9898 + k)).mul(43758.5453)), t: any = fract(h(1).add(time.mul(h(2).mul(.22).add(.20)))), ang: any = h(3).mul(6.2832).add(t.mul(h(4).sub(.5).mul(5))), rad: any = h(5).mul(.20).add(.20).add(t.mul(.06)), K: any = this.kind;
    const size: any = h(6).mul(.6).add(.6).mul(select(K.equal(1), float(.075), select(K.equal(3), float(.05), select(K.equal(4), float(.07), float(.036))))), turn: any = select(K.equal(3), time.mul(3).add(id), float(0)), L: any = positionLocal, cx: any = L.x.mul(cos(turn)).sub(L.y.mul(sin(turn))), cy: any = L.x.mul(sin(turn)).add(L.y.mul(cos(turn)));
    m.positionNode = vec3((this.at as any).x.add(cos(ang).mul(rad).mul(this.high)).add(cx.mul(size)), (this.at as any).y.add(t.mul(1.12).mul(this.high)).add(cy.mul(size).mul(select(K.equal(4), float(2.2), float(1)))), (this.at as any).z.add(sin(ang).mul(rad).mul(this.high)));
    const q: any = uv().sub(.5).mul(2), r: any = length(q), soft: any = smoothstep(1, 0, r).pow(1.8).add(smoothstep(.35, 0, r)), star: any = smoothstep(.12, 0, abs(q.x).mul(abs(q.y)).mul(6).add(r.mul(.10))).add(smoothstep(.22, 0, r)), ring: any = smoothstep(.14, 0, abs(r.sub(.72))).mul(.8).add(smoothstep(.2, 0, length(q.sub(vec2(-.28, .3)))).mul(.8)), leaf: any = smoothstep(.10, 0, abs(q.x).sub(float(1).sub(q.y.mul(q.y)).mul(.42))), spark: any = smoothstep(.22, 0, abs(q.x)).mul(smoothstep(1, .1, abs(q.y)));
    const shape: any = (select as any)(K.equal(1), star, select(K.equal(2), ring, select(K.equal(3), leaf, select(K.equal(4), spark, soft)))), beat: any = sin(time.mul(7).add(id.mul(3.1))).mul(.3).add(.75); m.colorNode = vec4((mix as any)(this.a, this.b, h(7)).mul(1.5).mul(shape).mul(beat).mul(smoothstep(0, .16, t)).mul(smoothstep(1, .55, t)).mul(this.power), 1);
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1), m, n); const one = new Matrix4(); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, one); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }
  update(o: { kind: keyof typeof AURA; a: string; b: string } | null, x: number, y: number, high: number, power: number) {
    this.mesh.visible = !!o && power > 0; if (!o || !this.mesh.visible) return; const k = o.kind + o.a + o.b; if (k !== this.key) { this.key = k; (this.a.value as Color).set(o.a); (this.b.value as Color).set(o.b); this.kind.value = AURA[o.kind]; } (this.at.value as Vector3).set(x, y, 0); this.high.value = high; this.power.value = power;
  }
}
export class Eclipse {
  readonly mesh: Mesh; readonly power = uniform(0);
  constructor() {
    const p: any = uv().sub(.5).mul(2), r: any = length(p), a: any = atan(p.y, p.x), ray: any = sin(a.mul(11).add(time.mul(.7))).mul(.5).add(sin(a.mul(23).sub(time.mul(1.1))).mul(.5)).mul(.5).add(.5), R = .30;
    const corona: any = smoothstep(1, .28, r).pow(2.4).mul(ray.mul(.5).add(.6)), rim: any = smoothstep(.055, 0, abs(r.sub(R))), disc: any = smoothstep(R, R - .012, r);
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); m.colorNode = vec4(mix(mix(color(HALO), color('#ffd982'), smoothstep(.75, .32, r)).mul(corona).mul(1.2).add(vec3(1.7, 1.5, 1.05).mul(rim)), vec3(.004, .005, .012), disc), max(max(corona.mul(.9), rim), disc).mul(this.power));
    this.mesh = new Mesh(new PlaneGeometry(1, 1), m); this.mesh.scale.setScalar(6.4); this.mesh.renderOrder = 1;
  }
}
void floor; void positionLocal; void SRGBColorSpace;
