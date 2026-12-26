// The stage of every place: goals, floors, crowd, boards and cut-outs. Dark and calm behind the ball, as the art bible asks.
// What each place builds with these pieces is in lugares.ts.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4,
  Mesh, MeshBasicNodeMaterial, MeshLambertNodeMaterial, Object3D, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Vector2, Vector3 } from 'three/webgpu';
import { abs, attribute, cameraPosition, color, cos, dot, float, floor, fract, fwidth, instanceIndex, length, max, min, mix, mod, mx_noise_float, normalWorld, positionLocal, positionWorld, sin, smoothstep, step, texture, time, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { light } from './tinta';
import { T } from '../ui/text.ts';
import { SCENES } from './lugares';

export const flat = (node: any, o: Record<string, unknown> = {}) => { const m = new MeshBasicNodeMaterial(o); m.colorNode = node; return m; };
// The white ball needs 7:1 over anything behind it: light above the knee is squeezed under the ceiling and keeps its hue.
// Only real lamps (userData.lamp) stay bright, because they are points.
export const calm = uniform(1); // 1 in the match, 0 in the menus, where the place shows all its colour
// The place may be bright and rich, but around the ball it lowers its voice: there the white of the ball keeps seven times the light of what is behind it.
export const ballAt = uniform(new Vector2(0, 1));
const eye: any = positionWorld.sub(cameraPosition), seen: any = cameraPosition.add(eye.mul(cameraPosition.z.div(max(cameraPosition.z.sub(positionWorld.z), .001)))).xy, near: any = smoothstep(2.6, .7, length(seen.sub(ballAt)));
const KNEE: any = mix(float(.085), float(.05), near), CEIL: any = mix(float(.165), float(.088), near), quiet = (n: any): any => { const l: any = dot(n.rgb, vec3(.2126, .7152, .0722)), over: any = max(l.sub(KNEE), 0), to: any = min(l, KNEE).add(float(1).sub(over.div(CEIL.sub(KNEE)).negate().exp()).mul(CEIL.sub(KNEE))), soft: any = n.rgb.mul(to.div(max(l, .0001))); return vec4(mix(n.rgb, soft, calm), n.a); };
const hash = (p: any): any => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
let seed = 4127; export const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);

export interface Quality { crowd: number; shadow: number }
export class Arena {
  readonly group = new Group();
  readonly party = uniform(0);      // 0 calm, 1 goal
  readonly partyColor = uniform(new Color('#ffda27'));
  readonly eclipse = uniform(0); readonly sign = uniform(1); // boards: 1 in the match, dim behind a menu
  readonly eclipseAt = uniform(new Vector3());
  readonly goals: Record<'player' | 'bot', { set(bar: number, tape: string, hot: string | null): void; hit(y: number, power: number): void; step(dt: number): void }>;
  readonly sun = new DirectionalLight('#ffffff', 2.2);
  private decks = new Group(); private deckKey = '-';

  // The place itself, rebuilt when the match moves. Wave: 0 calm, up to 1; alarm: the warning before it.
  private set = new Group(); private now = ''; readonly wave = uniform(0); readonly alarm = uniform(0); readonly gale = uniform(0); readonly knock = uniform(0); readonly accent = uniform(new Color('#4fb7ab')); rim = '#bcd9ff'; deckTone: [string, string, string] = ['#dff3ff', '#1a2747', '#33497c']; moving: ((dt: number, now: number) => void)[] = []; private drift = 0; private q: Quality; readonly travel = uniform(0);

  constructor(q: Quality) {
    this.q = q; this.goals = { player: this.goal(-1), bot: this.goal(1) }; this.group.add(this.decks);
    this.sun.position.set(-3.5, 11, 6.5); this.sun.castShadow = q.shadow > 0; this.sun.shadow.mapSize.set(q.shadow || 256, q.shadow || 256); this.sun.shadow.radius = 2.2; this.sun.shadow.bias = -.0012;
    Object.assign(this.sun.shadow.camera, { left: -6.4, right: 6.4, top: 5.5, bottom: -3.5, near: 2, far: 24 }); this.sun.target.position.set(0, 0, 0); this.group.add(this.sun, this.sun.target);
  }
  get id() { return this.now; }
  place(id: string) {
    if (id === this.now) return; this.now = id; this.group.remove(this.set); const seen = new Set<any>();
    this.set.traverse(o => { const m = o as Mesh; if (!m.isMesh) return; m.geometry.dispose(); const k = m.material as any; if (!seen.has(k)) { seen.add(k); for (const x of k.userData?.maps ?? []) x.dispose(); k.dispose(); } if ((o as InstancedMesh).isInstancedMesh) (o as InstancedMesh).dispose(); });
    this.set = new Group(); this.group.add(this.set); this.moving = []; this.deckKey = '-'; this.wave.value = this.alarm.value = this.gale.value = 0; seed = 4127; this.dust = '#e3f1ec'; this.calmGale = 0; (SCENES[id] ?? SCENES.luzes)(this);
    const done = new Set<any>(); this.set.traverse(o => { const m = (o as Mesh).material as any; if (!m?.isMeshBasicNodeMaterial || done.has(m)) return; done.add(m); if (!m.userData.lamp && m.blending !== AdditiveBlending) m.colorNode = quiet(m.colorNode); });
  }
  // Wave of the place, read from the match. In menus it is calm.
  live(phase: 'calma' | 'aviso' | 'onda', t: number, dir: number, dt: number, now: number) {
    const ease = 1 - Math.exp(-dt * 7), to = (u: { value: number }, v: number) => { u.value += (v - u.value) * ease; }; to(this.wave, phase === 'onda' ? 1 : 0); to(this.alarm, phase === 'aviso' ? 1 : 0); to(this.gale, phase === 'onda' ? dir : this.calmGale); this.drift += dt * (this.gale.value * 7 + .35); this.travel.value = this.drift; this.knock.value *= Math.exp(-dt * 2.4); this.train = { phase, t, dir }; for (const f of this.moving) f(dt, now);
  }
  dust = '#e3f1ec'; readonly hype = uniform(0); setQuality(q: Quality) { this.q = q; this.sun.castShadow = q.shadow > 0; if (q.shadow) this.sun.shadow.mapSize.set(q.shadow, q.shadow); const id = this.now; if (id) { this.now = ''; this.place(id); } }
  calmGale = 0; train = { phase: 'calma', t: 0, dir: 1 }; get dense() { return this.q.crowd; }

  // ---- pieces the places are made of
  add(...o: Object3D[]) { this.set.add(...o); }
  sky(c: [string, string, string, string], o: { stars?: number; cloud?: string; amount?: number; aurora?: boolean } = {}) {
    const h: any = positionWorld.y.div(44), stars: any = step(.9972, hash(floor(positionWorld.xy.mul(2.6)))).mul(smoothstep(.42, .9, h)).mul(o.stars ?? .55);
    let sky: any = mix(color(c[0]), color(c[1]), smoothstep(-.02, .22, h)); sky = mix(sky, color(c[2]), smoothstep(.18, .52, h)); sky = mix(sky, color(c[3]), smoothstep(.5, 1, h));
    const cloud: any = mx_noise_float(vec3(positionWorld.x.mul(.022).add(time.mul(.006)), positionWorld.y.mul(.11), 3)); sky = sky.add(color(o.cloud ?? '#7f8cc0').mul(smoothstep(.12, .7, cloud).mul(o.amount ?? .09)));
    if (o.aurora) { const a: any = mx_noise_float(vec3(positionWorld.x.mul(.045).add(time.mul(.03)), time.mul(.02), 9)), y: any = positionWorld.y.sub(24).sub(a.mul(9)), veil: any = smoothstep(-4, 0, y).mul(smoothstep(16, 1, y)); sky = sky.add(mix(color('#2fae8f'), color('#5a5ad0'), smoothstep(0, 13, y)).mul(veil).mul(.20).mul(mx_noise_float(vec3(positionWorld.x.mul(.5), 1, time.mul(.1))).mul(.3).add(.7))); }
    const back = new Mesh(new PlaneGeometry(300, 90), flat(vec4(sky.add(stars).mul(light.dim), 1))); back.position.set(0, 34, -118); back.renderOrder = -90; this.add(back);
  }
  ground(near: string, far: string, z1 = -90) { const k: any = smoothstep(-6, z1 * .6, positionWorld.z), m = new Mesh(new PlaneGeometry(240, Math.abs(z1) - 6), flat(vec4(mix(color(near), color(far), k).mul(light.dim), 1))); m.rotation.x = -Math.PI / 2; m.position.set(0, -.03, (z1 - 6) / 2); this.add(m); }
  // A cut-out drawn with the 2D pen, standing at some depth. Cheap, sharp, and it moves with the camera like the real thing.
  layer(z: number, w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, o: { y?: number; px?: number; sway?: number; glow?: number; order?: number } = {}) {
    const px = o.px ?? 2048, el = Object.assign(document.createElement('canvas'), { width: px, height: Math.round(px * h / w) }), c = el.getContext('2d')!; c.lineJoin = c.lineCap = 'round'; draw(c, el.width, el.height);
    const t = new CanvasTexture(el); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; const s: any = texture(t), m = flat(vec4(s.rgb.mul(light.dim).mul(o.glow ?? 1), s.a), { transparent: true, depthWrite: false }); m.userData.maps = [t];
    if (o.sway) m.positionNode = positionLocal.add(vec3(sin(time.mul(1.1).add(positionLocal.x.mul(.35))).mul(uv().y.pow(2)).mul(o.sway), 0, 0)); const mesh = new Mesh(new PlaneGeometry(w, h, o.sway ? 24 : 1, o.sway ? 6 : 1), m); mesh.position.set(0, (o.y ?? 0) + h / 2, z); mesh.renderOrder = o.order ?? Math.round(z) - 1; this.add(mesh); return mesh;
  }
  // Boxes in one draw: [x, y of the base, z, width, height, depth, colour]. Ribs give the look of a container.
  boxes(list: [number, number, number, number, number, number, string][], ribs = 0) {
    const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), undefined as any, list.length), m = new Matrix4(), tone: number[] = []; list.forEach(([x, y, z, w, h, d, c], i) => { mesh.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y + h / 2, z)); const k = new Color(c); tone.push(k.r, k.g, k.b); });
    mesh.geometry.setAttribute('tone', new InstancedBufferAttribute(new Float32Array(tone), 3)); const N: any = normalWorld, side: any = mix(float(.62), float(1), step(.5, N.z)).add(step(.5, N.y).mul(.35)), rib: any = ribs ? smoothstep(.30, .42, abs(fract(positionWorld.x.mul(ribs)).sub(.5))).mul(step(.5, N.z)).mul(-.24).add(1) : float(1);
    mesh.material = flat(vec4((attribute('tone', 'vec3') as any).mul(side).mul(rib).mul(light.dim), 1)); mesh.frustumCulled = false; this.add(mesh); return mesh;
  }
  // Rows of people. Each row: x from, x to, height of the floor, depth, how many per metre.
  folk(rows: [number, number, number, number, number][], tones: string[], o: { phones?: number; light?: number } = {}) {
    const people: Matrix4[] = [], shirts: Color[] = [], c = tones.map(t => new Color(t)); for (const [x0, x1, y, z, per] of rows) for (let x = x0; x < x1; x += 1 / (per * Math.max(.6, this.q.crowd)) * rnd(.7, 1.5)) { const s = rnd(.92, 1.12); people.push(new Matrix4().compose(new Vector3(x, y, z + rnd(-.12, .12)), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rnd(-.4, .4)), new Vector3(s, s * rnd(.92, 1.08), s))); shirts.push(c[Math.floor(rnd(0, c.length))].clone().multiplyScalar(rnd(.82, 1.12))); }
    if (people.length) this.crowd(people, shirts, o);
  }
  bowl(o: { tones: string[]; stand: [string, string]; led?: [string, string]; phones?: number; light?: number }) {
    const people: Matrix4[] = [], shirts: Color[] = [], tones = o.tones.map(c => new Color(c)); [[15.5, .62, 5], [19.0, 2.28, 5]].forEach(([r, y, rows], tier) => this.tier(r, y, rows, tier, people, shirts, tones, this.q.crowd, o.stand, o.led ?? ['#16315a', '#2d7f8c'])); this.crowd(people, shirts, o);
  }
  // Points of light on a sagging wire.
  bulbs(x0: number, x1: number, y: number, sag: number, z: number, n: number, tones: string[], size = .05) {
    const mesh = new InstancedMesh(new IcosahedronGeometry(size, 1), undefined as any, n), m = new Matrix4(), c: number[] = []; for (let i = 0; i < n; i++) { const t = i / (n - 1); mesh.setMatrixAt(i, m.makeTranslation(x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z)); const k = new Color(tones[i % tones.length]); c.push(k.r, k.g, k.b); }
    mesh.geometry.setAttribute('tone', new InstancedBufferAttribute(new Float32Array(c), 3)); mesh.material = flat(vec4((attribute('tone', 'vec3') as any).mul(1.5).mul(sin(time.mul(1.7).add(float(instanceIndex).mul(2.1))).mul(.12).add(.88)).mul(light.dim), 1)); (mesh.material as any).userData.lamp = true; mesh.frustumCulled = false; this.add(mesh);
    const wire = new BufferGeometry(), p: number[] = [], ix: number[] = []; for (let i = 0; i <= 40; i++) { const t = i / 40, yy = y - sag * 4 * t * (1 - t), x = x0 + (x1 - x0) * t; p.push(x, yy + .02, z, x, yy + .034, z); if (i < 40) { const k = i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } wire.setAttribute('position', new Float32BufferAttribute(p, 3)); wire.setIndex(ix); const w = new Mesh(wire, flat(vec4(color('#0a0d18'), 1), { side: DoubleSide })); w.frustumCulled = false; this.add(w);
  }
  // Drifting bits in the air: dust, snow, embers, paper. They follow the wind of the place.
  bits(kind: 'poeira' | 'neve' | 'brasa' | 'papel', tones: string[], n = 90) {
    n = Math.round(n * (this.q.crowd < 1 ? .5 : 1)); const mesh = new InstancedMesh(new PlaneGeometry(1, 1), undefined as any, n), m = new Matrix4(), c: number[] = []; for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, m.identity()); const k = new Color(tones[i % tones.length]); c.push(k.r, k.g, k.b); } mesh.geometry.setAttribute('tone', new InstancedBufferAttribute(new Float32Array(c), 3));
    const id: any = float(instanceIndex), r = (k: number): any => fract(sin(id.mul(12.9898 + k)).mul(43758.5453)), fall = { poeira: .05, neve: -.55, brasa: .42, papel: -.38 }[kind], size = { poeira: .022, neve: .034, brasa: .026, papel: .05 }[kind], q = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: kind === 'brasa' ? AdditiveBlending : 1 });
    const y: any = fract(r(1).add(time.mul(fall / 7).mul(r(4).mul(.7).add(.6)))).mul(7), x: any = fract(r(2).add(this.travel.mul(.03).mul(r(5).mul(.8).add(.5))).add(sin(time.mul(.5).add(id)).mul(.012))).mul(22).sub(11), z: any = r(3).mul(9).sub(6.4), s: any = r(6).mul(.8).add(.6).mul(size), spin: any = time.mul(r(7).mul(3).add(1)).add(id), P: any = positionLocal;
    q.positionNode = vec3(x.add(P.x.mul(s).mul(kind === 'papel' ? cos(spin) : 1)).add(P.x.mul(abs(this.gale)).mul(.10)), y.add(P.y.mul(s)), z); const round: any = kind === 'papel' ? float(1) : smoothstep(.5, .25, length(uv().sub(.5))); q.colorNode = vec4((attribute('tone', 'vec3') as any).mul(light.dim), round.mul(kind === 'poeira' ? .30 : .62).mul(smoothstep(0, .6, y)).mul(smoothstep(7, 5.6, y))); mesh.material = q; mesh.frustumCulled = false; mesh.renderOrder = 4; this.add(mesh);
  }
  towers(z: number, n: number, lo: number, hi: number, col: string, warm: number, chance: number) {
    const span = 150 + (z + 72) * -1.2, w = span / n, geo = new BoxGeometry(1, 1, 1), mesh = new InstancedMesh(geo, undefined as any, n * 2), m = new Matrix4(); let i = 0;
    for (let k = 0; k < n; k++) {
      const x = -span / 2 + (k + .5) * w + rnd(-.6, .6), tall = rnd(lo, hi) * (.75 + .35 * Math.sin(k * .55 + z)), wide = w * rnd(.72, 1.12);
      mesh.setMatrixAt(i++, m.makeScale(wide, tall, 2).setPosition(x, tall / 2, z)); mesh.setMatrixAt(i++, m.makeScale(wide * rnd(.12, .5), rnd(.4, 2.6), 1).setPosition(x + rnd(-.8, .8), tall + .4, z - .3));
    }
    const p: any = positionWorld.xy, cell: any = floor(p.mul(vec2(1.35, 1.05))), f: any = fract(p.mul(vec2(1.35, 1.05)));
    const lit: any = step(float(1 - chance), hash(cell.add(z))).mul(step(.28, f.x)).mul(step(f.x, .72)).mul(step(.30, f.y)).mul(step(f.y, .74)).mul(step(.5, normalWorld.z));
    const cool: any = step(.8, hash(cell.add(7.7))), glow: any = mix(color('#ffc98a'), color('#9fd8ff'), cool), haze: any = mix(color('#3b3558'), color(col), smoothstep(0, 9, positionWorld.y));
    mesh.material = flat(vec4(haze.add(glow.mul(lit).mul(warm)).mul(light.dim), 1)); mesh.frustumCulled = false; this.add(mesh);
  }

  private tier(r: number, y: number, rows: number, tier: number, people: Matrix4[], shirts: Color[], tones: Color[], density: number, wall: [string, string], led0: [string, string]) {
    // Steps as rings around a centre in front of the pitch, so the ends come towards the camera.
    const cz = 7.5, a0 = -1.14, a1 = 1.14, seg = 72, depth = .56, rise = .34, pos: number[] = [], idx: number[] = [], shade: number[] = [];
    const strip = (r0: number, y0: number, r1: number, y1: number, s: number) => { const b = pos.length / 3; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, sx = Math.sin(a) * 1.12, c = -Math.cos(a); pos.push(sx * r0, y0, cz + c * r0, sx * r1, y1, cz + c * r1); shade.push(s, s); if (i < seg) { const k = b + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } };
    strip(r - .25, y - (tier ? 1.05 : .62), r - .25, y + .34, .42); // front wall
    for (let i = 0; i < rows; i++) { const ri = r + i * depth, yi = y + i * rise; strip(ri, yi, ri + depth, yi, .92); strip(ri + depth, yi, ri + depth, yi + rise, .66); }
    const end = r + rows * depth; strip(end, y + rows * rise, end, y + rows * rise + .30, .34);
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('shade', new Float32BufferAttribute(shade, 1)); g.setIndex(idx);
    const ang: any = positionWorld.x.div(positionWorld.z.sub(cz).negate()), aisle: any = smoothstep(.030, .024, abs(fract(ang.mul(3.1)).sub(.5)).div(3.1)).mul(.012);
    const col: any = (mix as any)(color(wall[0]), color(wall[1]), float(1).sub(attribute('shade', 'float'))).add(aisle).mul(smoothstep(-9, 5, positionWorld.y).mul(.35).add(.72));
    const stand = new Mesh(g, flat(vec4(col.add(this.partyColor.mul(this.party).mul(.035)).mul(light.dim), 1), { side: DoubleSide })); stand.frustumCulled = false; this.add(stand);
    // Edge of light on the parapet, and an LED ribbon under it.
    const rib: number[] = [], ruv: number[] = [], ri: number[] = [];
    for (const [yy, hh, kind] of [[y + .33, .045, 0], [y - .16, .30, 1]] as const) { const b = rib.length / 3; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, sx = Math.sin(a) * 1.12, c = -Math.cos(a), q = r - .27; rib.push(sx * q, yy, cz + c * q, sx * q, yy + hh, cz + c * q); ruv.push(i / seg, kind, i / seg, kind + .999); if (i < seg) { const k = b + i * 2; ri.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } }
    const rg = new BufferGeometry(); rg.setAttribute('position', new Float32BufferAttribute(rib, 3)); rg.setAttribute('uv', new Float32BufferAttribute(ruv, 2)); rg.setIndex(ri);
    const led: any = step(1, uv().y), run: any = fract(uv().x.mul(9).sub(time.mul(tier % 2 ? .05 : -.04))), bar: any = smoothstep(.0, .05, run).mul(smoothstep(.62, .5, run)).mul(smoothstep(1.12, 1.25, uv().y)).mul(smoothstep(1.88, 1.75, uv().y));
    const calm: any = mix(color(led0[0]), color(led0[1]), bar), feast: any = mix(this.partyColor.mul(.25), this.partyColor, step(.5, fract(uv().x.mul(26).sub(time.mul(1.6)))));
    this.add(new Mesh(rg, flat(vec4(mix(color(led0[1]).mul(1.25), mix(calm.mul(.62), feast, this.party), led).mul(light.dim), 1), { side: DoubleSide })));
    const per = .40 / density;
    for (let i = 0; i < rows; i++) for (let a = a0 + .02; a < a1 - .02; a += per / (r + i * depth)) {
      const t = Math.sin(a) / Math.cos(a) * 1.12; if (Math.abs(((t * 3.1) % 1 + 1) % 1 - .5) / 3.1 < .034 || rnd() < .07) continue;
      const rr = r + i * depth + .30, s = rnd(.90, 1.10); people.push(new Matrix4().compose(new Vector3(Math.sin(a) * 1.12 * rr, y + i * rise, cz - Math.cos(a) * rr), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -a + rnd(-.3, .3)), new Vector3(s, s * rnd(.92, 1.08), s)));
      shirts.push(tones[Math.floor(rnd(0, tones.length))].clone().multiplyScalar(rnd(.82, 1.12)));
    }
  }
  private crowd(people: Matrix4[], shirts: Color[], o: { phones?: number; light?: number } = {}) {
    const body = new CylinderGeometry(.085, .125, .34, 6, 1).translate(0, .30, 0), head = new IcosahedronGeometry(.078, 1).translate(0, .56, 0), arm = (s: number) => new BoxGeometry(.05, .26, .05).translate(s * .15, .33, .02);
    const parts = [body, head, arm(1), arm(-1)].map((g, i) => { const n = g.index ? g.toNonIndexed() : g; n.setAttribute('part', new Float32BufferAttribute(new Array(n.attributes.position.count).fill(i > 1 ? 2 : i), 1)); n.deleteAttribute('uv'); return n; });
    const mesh = new InstancedMesh(mergeGeometries(parts), undefined as any, people.length); people.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.geometry.setAttribute('shirt', new InstancedBufferAttribute(new Float32Array(shirts.flatMap(c => [c.r, c.g, c.b])), 3));
    const id: any = float(instanceIndex), r: any = fract(sin(id.mul(12.9898)).mul(43758.5453)), part: any = attribute('part', 'float'), arms: any = step(1.5, part);
    // At rest they sway a little. At a goal they jump with the arms up, each on its own beat.
    const beat: any = time.mul(mix(mix(float(1.1), float(5), this.hype), float(9), this.party)).add(r.mul(6.28)), up: any = abs(sin(beat.mul(.5))).mul(max(this.party, (this.hype as any).mul(.34).mul(step(.4, r)))).mul(.24).mul(step(.18, r)), idle: any = sin(beat).mul(.012);
    const m = new MeshBasicNodeMaterial(); m.positionNode = positionLocal.add(vec3(idle, up.add(arms.mul(max(this.party, (this.hype as any).mul(.55).mul(step(.55, r)))).mul(.26).mul(step(.3, r))), 0));
    const top: any = normalWorld.y.mul(.5).add(.5), near: any = smoothstep(-15, 1, positionWorld.z).mul(.12).add(.60).mul(o.light ?? 1), shirt: any = attribute('shirt', 'vec3');
    const skin: any = mix(color('#4b4660'), color('#2f2c44'), r), fan: any = mix(shirt, this.partyColor.mul(.42), this.party.mul(step(.45, r)).mul(.8));
    const phone: any = step(1 - .0065 * (o.phones ?? 1), fract(r.mul(91.7).add(floor(time.mul(.6).add(r.mul(9))).mul(.137)))).mul(step(.5, part)).mul(step(part, 1.5));
    m.colorNode = vec4(mix(fan, skin, step(.5, part).mul(step(part, 1.5))).mul(top.mul(.62).add(.38)).mul(near).add(phone.mul(vec3(.75, .85, 1)).mul(.42)).mul(light.dim), 1);
    mesh.material = m; mesh.frustumCulled = false; this.add(mesh);
  }

  // The boards around the pitch: lights in a stadium, or a wall painted by hand.
  boards(list: [string, string][], o: { back?: string; painted?: boolean; top?: string } = {}) {
    const el = Object.assign(document.createElement('canvas'), { width: 2048, height: 96 }), c = el.getContext('2d')!, back = o.back ?? '#0a1326'; c.fillStyle = back; c.fillRect(0, 0, 2048, 96); if (o.painted) for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#ffffff08' : '#00000016'; c.fillRect(rnd(0, 2048), rnd(0, 96), rnd(6, 60), rnd(2, 9)); }
    c.font = '800 58px "Barlow Condensed", Impact, sans-serif'; c.textBaseline = 'middle'; let w = 0; for (const [s] of list) w += c.measureText(T(s)).width + 72; const k = 2048 / w * Math.round(w * Math.max(1, Math.round(2048 / w)) / 2048 || 1); let x = 26;
    for (let turn = 0; x < 2048 - 60 && turn < 12; turn++) { const [s, col] = list[turn % list.length], wide = c.measureText(T(s)).width; if (x + wide > 2040) break; c.fillStyle = col; c.fillText(T(s), x, 52); x += wide + 46; c.fillStyle = '#ffffff22'; c.fillRect(x - 28, 26, 7, 46); x += 26; } void k;
    const t = new CanvasTexture(el); t.wrapS = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const scroll: any = vec2(uv().x.mul(26 * 96 / (.62 * 2048)).add(o.painted ? 0 : time.mul(.012)), uv().y), dots: any = o.painted ? float(1.35) : smoothstep(.1, .45, length(fract(uv().mul(vec2(26 / .62 * 22, 22))).sub(.5)).oneMinus()).mul(.35).add(.65);
    const mat = flat(vec4(mix(color(back), texture(t, scroll).rgb, o.painted ? this.sign.mul(.6).add(.4) : this.sign).mul(dots).mul(.40).mul(light.dim), 1)); mat.userData.maps = [t]; const board = new Mesh(new PlaneGeometry(26, .62), mat); board.position.set(0, .36, -6.35);
    const plinth = new Mesh(new BoxGeometry(34, .16, .1), flat(vec4(color(back).mul(.7).mul(light.dim), 1))); plinth.position.set(0, .0, -6.36); const top = new Mesh(new BoxGeometry(26, .05, .16), flat(vec4(color(o.top ?? '#31476f').mul(light.dim), 1))); top.position.set(0, .69, -6.42); this.add(board, plinth, top);
  }

  // Eight floors over one plane. The markings are the same everywhere, so the field always reads the same.
  pitch(o: { kind: 'grama' | 'terra' | 'concreto' | 'areia' | 'ladrilho' | 'pedra' | 'asfalto' | 'obsidiana'; a: string; b: string; line?: string; mark?: number; pool?: string; far?: string; extra?: string }) {
    const p: any = positionWorld, x: any = p.x, z: any = p.z, aa: any = fwidth(z).mul(.9).add(.004), ax: any = fwidth(x).mul(.9).add(.004), noise = (a: number, b: number, k: number): any => mx_noise_float(vec3(x.mul(a), z.mul(b), k)), A: any = color(o.a), B: any = color(o.b), X: any = color(o.extra ?? '#ffffff'), wide: any = noise(.7, 1.1, 5); let g: any, wear: any = float(1), glow: any = vec3(0);
    if (o.kind === 'grama') { const mow: any = smoothstep(-.06, .06, sin(x.mul(Math.PI / .8))), blade: any = noise(26, 9, 1).mul(.5).add(.5); g = mix(A, B, mow).mul(blade.mul(.26).add(.86)).mul(wide.mul(.12).add(1)); wear = blade.mul(.3).add(.8); if (o.extra) g = mix(g, X, smoothstep(.16, .5, noise(.9, 1.5, 12)).mul(.42)); }
    else if (o.kind === 'terra') { const big: any = noise(1.3, 1.9, 2), fine: any = noise(13, 8, 4), stone: any = step(.62, noise(34, 26, 8)); g = mix(A, B, smoothstep(-.35, .45, big.add(fine.mul(.35)))).mul(fine.mul(.16).add(.95)).add(stone.mul(.018)); wear = smoothstep(-.32, .25, noise(3.2, 4, 6)).mul(.75); const tuft: any = smoothstep(.12, .34, noise(2.4, 2.4, 14).add(smoothstep(2.6, 5.6, abs(z)).mul(.42))).mul(smoothstep(2.4, 3.8, abs(z))); g = mix(g, X.mul(noise(30, 12, 1).mul(.3).add(.8)), tuft.mul(.75)); }
    else if (o.kind === 'areia') { const rip: any = sin(z.mul(9).add(noise(.8, 1.2, 3).mul(6)).add(x.mul(1.3))).mul(.5).add(.5), fine: any = noise(40, 30, 4); g = mix(A, B, rip.mul(.6).add(noise(1.1, 1.6, 7).mul(.4))).mul(fine.mul(.14).add(.97)); wear = smoothstep(-.45, .1, noise(2.6, 3.4, 6)).mul(.85); }
    else if (o.kind === 'concreto') { const fine: any = noise(22, 16, 4), crack: any = smoothstep(.014, .004, abs(noise(.9, 1.2, 21))).mul(step(.05, noise(.5, .6, 3))), slab: any = max(smoothstep(.02, .0, abs(fract(x.div(2.8)).sub(.5)).mul(2.8)), smoothstep(.03, .0, abs(fract(z.div(2.8)).sub(.5)).mul(2.8))); g = mix(A, B, smoothstep(-.4, .5, noise(1.1, 1.4, 2))).mul(fine.mul(.10).add(.98)).mul(float(1).sub(crack.mul(.35))).mul(float(1).sub(slab.mul(.28))); wear = smoothstep(-.5, .0, noise(4, 5, 6)).mul(.9); if (o.extra) g = mix(g, X, smoothstep(.012, 0, abs(abs(z).sub(4.35)).sub(.11)).mul(step(.5, fract(x.add(z).mul(1.6)))).mul(.42)); }
    else if (o.kind === 'ladrilho') { const u: any = fract(x.div(.8)), v: any = fract(z.div(.8)), gap: any = max(smoothstep(.03, .012, min(u, u.oneMinus())), smoothstep(.045, .02, min(v, v.oneMinus()))), id: any = hash(floor(vec2(x.div(.8), z.div(.8)))); g = mix(A, B, id).mul(float(1).sub(gap.mul(.42))).add(X.mul(smoothstep(.35, .9, noise(.5, .25, 3)).mul(.05))); g = mix(g, color('#c9a23a'), smoothstep(.012, 0, abs(z.add(5.15)).sub(.13)).mul(.45)); wear = float(.92); }
    else if (o.kind === 'pedra') { const row: any = floor(z.div(1.1)), u: any = fract(x.div(1.9).add(row.mul(.37))), v: any = fract(z.div(1.1)), d: any = min(min(u, u.oneMinus()).mul(1.9), min(v, v.oneMinus()).mul(1.1)), gap: any = smoothstep(.045, .012, d); g = mix(A, B, hash(vec2(floor(x.div(1.9).add(row.mul(.37))), row))).mul(noise(7, 5, 4).mul(.16).add(.96)).mul(float(1).sub(gap.mul(.5))); wear = smoothstep(-.6, -.1, noise(3, 4, 6)); glow = X.mul(gap).mul(this.wave.mul(1.15).add(this.alarm.mul(sin(time.mul(11)).mul(.3).add(.45))).add(.07)); }
    else if (o.kind === 'asfalto') { const cell: any = floor(vec2(x.mul(9), z.mul(6))), h1: any = hash(cell), f: any = fract(vec2(x.mul(9), z.mul(6))).sub(.5), bit: any = step(.945, h1).mul(step(abs(f.x), .22)).mul(step(abs(f.y), .16)), k: any = fract(h1.mul(971)); g = mix(A, B, smoothstep(-.4, .5, wide)).mul(noise(38, 30, 4).mul(.16).add(.96)); g = mix(g, mix(mix(color('#c23a78'), color('#c79a36'), step(.33, k)), color('#2f8f7a'), step(.66, k)), bit.mul(.55)); wear = float(.95); }
    else { const u: any = fract(x.div(1.4)), v: any = fract(z.div(1.4)), d: any = min(min(u, u.oneMinus()), min(v, v.oneMinus())), inlay: any = smoothstep(.016, .006, abs(length(vec2(x, z)).sub(2.6))).add(smoothstep(.012, .004, abs(length(vec2(x, z)).sub(2.9)))); g = mix(A, B, smoothstep(-.3, .6, noise(.8, .5, 3))).add(X.mul(smoothstep(.02, .006, d).mul(.10))).add(X.mul(inlay).mul(.32)); wear = float(1); }
    const pool: any = smoothstep(4.6, .4, length(vec2(abs(x).sub(2.7), z.mul(1.25)))); g = g.mul(pool.mul(.55).add(.72)).add(color(o.pool ?? '#bfeee0').mul(pool).mul(.022));
    const line = (d: any, w: number, a: any): any => smoothstep(float(w).add(a), float(w), d);
    const ring: any = length(vec2(x, z)).sub(1.45).abs(), rAA: any = fwidth(length(vec2(x, z))).add(.004);
    const box: any = max(line(abs(abs(x).sub(3.35)), .022, ax).mul(step(abs(z), 2.7)), line(abs(abs(z).sub(2.7)), .022, aa).mul(step(3.35, abs(x))));
    const marks: any = max(max(line(ring, .022, rAA), line(abs(x), .018, ax)), max(box, line(abs(abs(z).sub(4.7)), .03, aa)));
    g = mix(g, color(o.line ?? '#cfe9dd'), marks.mul(o.mark ?? .42).mul(wear)); g = mix(g, color(o.line ?? '#dff3e8'), line(abs(z), .017, aa).mul(.80)); // the line of play
    g = mix(g, color(o.far ?? '#071a22'), smoothstep(-4.8, -6.4, z).mul(.55)).add(glow).mul(light.dim).add(color('#ffcf70').mul(this.eclipse).mul(smoothstep(3.2, .2, length(vec2(x.sub(this.eclipseAt.x), z)))).mul(.10));
    // Lambert only to receive the shadow of the players: the light is white, so the paint above stays as it is.
    const m = new MeshLambertNodeMaterial(); m.colorNode = vec4(g.mul(1.0), 1); m.emissiveNode = g.mul(.42); const field = new Mesh(new PlaneGeometry(34, 14), m); field.rotation.x = -Math.PI / 2; field.position.z = .4; field.receiveShadow = true; this.add(field);
  }

  mast(s: number, tint = '#b9d6ff', beamTint = '#a9c8ff') {
    const g = new Group(), steel = flat(vec4(color('#141d38').mul(light.dim), 1));
    for (const [x, w] of [[-.42, .13], [.42, .13]]) { const leg = new Mesh(new BoxGeometry(w * .8, 7.4, .1), steel); leg.position.set(x * .8, 3.7, 0); g.add(leg); }
    for (let i = 0; i < 8; i++) { const bar = new Mesh(new BoxGeometry(.98, .055, .055), steel); bar.position.set(0, .7 + i * .86, 0); bar.rotation.z = i % 2 ? .72 : -.72; g.add(bar); }
    const panel = new Mesh(new BoxGeometry(3.5, 1.15, .2), flat(vec4(color('#0b1226'), 1))); panel.position.set(-s * .5, 7.25, .1); panel.rotation.set(.14, 0, -s * .07); g.add(panel);
    const f: any = fract(uv().mul(vec2(9, 3))).sub(.5), cell: any = smoothstep(.40, .34, max(abs(f.x), abs(f.y))), core: any = smoothstep(.42, .05, length(f));
    const lamp = new Mesh(new PlaneGeometry(3.36, 1.02), flat(vec4(mix(color('#16203c'), mix(color(tint), color('#ffffff'), core).mul(1.9), cell).mul(mix(float(.35), float(1), light.dim)), 1))); lamp.position.z = .125; lamp.material.userData.lamp = true; panel.add(lamp);
    // Beam: a long soft wedge, faint enough to never wash the ball.
    const beam = new Mesh(new PlaneGeometry(1, 1, 1, 1), undefined as any), b: any = uv(), across: any = abs(b.x.sub(.5)).mul(2), fall: any = b.y.pow(1.7);
    const bm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }); bm.colorNode = (vec4 as any)(color(beamTint).mul((smoothstep as any)(1, .15, across).mul(fall).mul(.085)).mul(light.dim), 1); beam.material = bm;
    const pos = beam.geometry.attributes.position; [[-1.5, 0], [1.5, 0], [-3.6, -7.2], [3.6, -7.2]].forEach(([x, y], i) => pos.setXYZ(i, x + (y ? -s * 5.6 : -s * .5), 7.2 + y, y ? 9 : .3)); g.add(beam);
    g.position.set(s * 8.3, 0, -13.2); this.add(g);
  }

  private goal(s: number) {
    const g = new Group(), W = 1.18, D = .70, H = 1.75, tape = uniform(new Color('#4fd8ff')), hot = uniform(new Color('#ffffff')), alert = uniform(0), bulge = uniform(new Vector3()), power = uniform(0);
    g.position.x = s * (5.6 - D); g.scale.x = s; this.group.add(g); // the mouth looks at the centre; +x goes to the back of the net
    const p: any = positionLocal, steel: any = mix(color('#e9eff8'), color('#8fa2c8'), smoothstep(.1, -.7, normalWorld.y.add(normalWorld.z.mul(.6)))), band: any = tape;
    const post = new CylinderGeometry(.043, .043, 1, 10), ink = flat(vec4(color('#0a1022'), 1), { side: BackSide }), inkGeo = new CylinderGeometry(.058, .058, 1.004, 10);
    const bars: Mesh[] = [], bar = (ax: 'x' | 'y' | 'z', len: number, x: number, y: number, z: number, main = true) => {
      const t: any = main ? smoothstep(.36, .365, abs(p.y)).mul(smoothstep(.455, .45, abs(p.y))) : float(0), m = new Mesh(post, flat(vec4((mix as any)(mix(steel, band, t), hot, alert.mul(sin(time.mul(9)).mul(.2).add(.7))).mul(light.dim), 1)));
      const o = new Mesh(inkGeo, ink); m.add(o); if (!main) { m.scale.x = m.scale.z = .55; } m.scale.y = len; if (ax === 'x') m.rotation.z = Math.PI / 2; if (ax === 'z') m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.castShadow = main; g.add(m); bars.push(m); return m;
    };
    const near = bar('y', H, 0, H / 2, W), far = bar('y', H, 0, H / 2, -W), top = bar('z', W * 2 + .08, 0, H, 0), backs = [bar('y', H, D, H / 2, W, false), bar('y', H, D, H / 2, -W, false)], roof = [bar('x', D, D / 2, H, W, false), bar('x', D, D / 2, H, -W, false), bar('z', W * 2, D, H, 0, false)];
    // Net: a box of cords. The ball pushes it where it hits and it springs back.
    const cords = (a: any, b: any, na: number, nb: number): any => { const u: any = a.mul(na), v: any = b.mul(nb), du: any = fwidth(u).add(.001), dv: any = fwidth(v).add(.001); return max(smoothstep(du.mul(1.1).add(.05), .02, abs(fract(u).sub(.5))), smoothstep(dv.mul(1.1).add(.05), .02, abs(fract(v).sub(.5)))); };
    const nets: Mesh[] = [], net = (w: number, h: number, na: number, nb: number, place: (m: Mesh) => void, back: number, gain = 1) => {
      const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide }), w0: any = positionLocal, at: any = vec2(w0.x, w0.y.sub(bulge.y)), k: any = float(1).div(at.dot(at).mul(3.4).add(1)).mul(power).mul(back), edge: any = smoothstep(0, .2, min(uv().x, uv().x.oneMinus())).mul(smoothstep(0, .2, min(uv().y, uv().y.oneMinus())));
      m.positionNode = positionLocal.add(vec3(0, 0, k.mul(edge))); m.colorNode = vec4(color('#dbe8fa').mul(light.dim), cords(uv().x, uv().y, na, nb).mul(.34 * gain).add(.035)); const mesh = new Mesh(new PlaneGeometry(w, h, 12, 10), m); mesh.renderOrder = 2; place(mesh); g.add(mesh); nets.push(mesh); return mesh;
    };
    const nb = net(W * 2, 1, 17, 13, m => { m.rotation.y = -Math.PI / 2; m.position.set(D, .5, 0); }, -.42), nf = net(D, 1, 5, 13, m => { m.position.set(D / 2, .5, -W); }, -.05), nn = net(D, 1, 5, 13, m => { m.position.set(D / 2, .5, W); }, .05, .55), nt = net(D, W * 2, 5, 17, m => { m.rotation.x = -Math.PI / 2; m.position.set(D / 2, H, 0); }, .10);
    void nt; let now = H, v = 0, x = 0, last = -1;
    return {
      set(px: number, t: string, col: string | null) {
        const want = px / 100; (tape.value as Color).set(t); alert.value = col ? 1 : 0; if (col) (hot.value as Color).set(col);
        now += (want - now) * .16; if (Math.abs(now - last) < .001) return; last = now;
        for (const b of [near, far, ...backs]) { b.scale.y = now; b.position.y = now / 2; } for (const b of [top, ...roof]) b.position.y = now; for (const n of [nb, nf, nn]) { n.scale.y = now; n.position.y = now / 2; } nt.position.y = now;
      },
      hit(y: number, pow: number) { (bulge.value as Vector3).set(0, y / now - .5, 0); v = pow; },
      step(dt: number) { const n = Math.ceil(dt / .008) || 1, h = dt / n; for (let i = 0; i < n; i++) { v += -190 * x * h; v *= Math.exp(-5.5 * h); x += v * h; } power.value = x; },
    };
  }

  platforms(list: { x: number; y: number; width: number; height: number }[]) {
    const key = list.map(p => p.width).join(); if (key !== this.deckKey) {
      this.deckKey = key; this.decks.clear();
      for (const p of list) { const w = p.width / 100, h = p.height / 100, g = new Group(), top = new Mesh(new BoxGeometry(w, .045, .95), flat(vec4(color(this.deckTone[0]).mul(light.dim), 1))), body = new Mesh(new BoxGeometry(w, h, .9), flat(vec4(mix(color(this.deckTone[1]), color(this.deckTone[2]), step(.5, normalWorld.z)).mul(light.dim), 1))); top.position.y = -.02; body.position.y = -h / 2 - .02; body.castShadow = true; g.add(top, body); this.decks.add(g); }
    }
    list.forEach((p, i) => this.decks.children[i].position.set((p.x + p.width / 2 - 560) / 100, (540 - p.y) / 100, 0));
  }
}
void cos; void mod; void Object3D;
