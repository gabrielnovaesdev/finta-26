// The stage of every place: pictures shot on the sets of assets-src/real/arenas.py at two depths, a photographed floor, real people, boards, goals.
// What each place builds with these pieces is in lugares.ts.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, ClampToEdgeWrapping, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4,
  Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, Object3D, PlaneGeometry, Quaternion, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3 } from 'three/webgpu';
import { abs, attribute, cameraPosition, color, cos, dot, float, floor, fract, fwidth, instanceIndex, length, max, min, mix, mod, normalMap, normalWorld, positionLocal, positionWorld, sin, smoothstep, step, texture, time, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { noise } from './ruido';
import { light } from './tinta';
import { NIGHT, unfilm, type Mood3 } from './luz';
import { T } from '../ui/text.ts';
import { SCENES } from './lugares';

export const flat = (node: any, o: Record<string, unknown> = {}) => { const m = new MeshBasicNodeMaterial(o); m.colorNode = node; return m; };
// The white ball needs 7:1 over anything behind it: light above the knee is squeezed under the ceiling and keeps its hue.
// Only real lamps (userData.lamp) stay bright, because they are points.
export const calm = uniform(1); // 1 in the match, 0 in the menus, where the place shows all its colour
// The place may be bright and rich, but around the ball it lowers its voice: there the white of the ball keeps seven times the light of what is behind it.
export const ballAt = uniform(new Vector2(0, 1));
const eye: any = positionWorld.sub(cameraPosition), seen: any = cameraPosition.add(eye.mul(cameraPosition.z.div(max(cameraPosition.z.sub(positionWorld.z), .001)))).xy, near: any = smoothstep(2.9, .8, length(seen.sub(ballAt)));
// What is too bright takes the colour of the place instead of turning grey.
export const haze = uniform(new Color('#ffffff')); const hue = (c: string) => { const k = haze.value as Color; k.set(c); const l = k.r * .2126 + k.g * .7152 + k.b * .0722; k.multiplyScalar(1 / Math.max(.05, l)); };
const KNEE: any = mix(float(.16), float(.038), near), CEIL: any = mix(float(.40), float(.074), near), quiet = (n: any): any => { const l: any = dot(n.rgb, vec3(.2126, .7152, .0722)), over: any = max(l.sub(KNEE), 0), to: any = min(l, KNEE).add(float(1).sub(over.div(CEIL.sub(KNEE)).negate().exp()).mul(CEIL.sub(KNEE))), soft: any = mix(n.rgb.div(max(l, .0001)), haze, smoothstep(.10, 1.1, l).mul(.72)).mul(to); return vec4(mix(n.rgb, soft, calm), n.a); };
// Photographs. Floors and crowd are shared by every place and stay; the pictures of a set leave with it.
const EYE = { y: 2.15, z: 17, wide: 7.7, top: 5.75, low: -.95 }, loader = new TextureLoader(), kept = new Map<string, Texture>(), files: Promise<unknown>[] = [];
export const arrived = () => Promise.all(files);
export const photo = (n: string, data = true, once = false) => { const old = kept.get(n); if (old) return old; const t = new Texture(); t.flipY = false; t.wrapS = t.wrapT = once ? ClampToEdgeWrapping : RepeatWrapping; t.anisotropy = 8; t.colorSpace = data ? NoColorSpace : SRGBColorSpace; const job: Promise<unknown> = loader.loadAsync(`texturas/${n}.webp`).then(k => { t.image = k.image; t.needsUpdate = true; }, () => {}).then(() => { files.splice(files.indexOf(job), 1); }); files.push(job); if (!once) kept.set(n, t); return t; };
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
  private decks = new Group(); private deckKey = '-';

  // The place itself, rebuilt when the match moves. Wave: 0 calm, up to 1; alarm: the warning before it.
  private set = new Group(); private now = ''; readonly wave = uniform(0); readonly alarm = uniform(0); readonly gale = uniform(0); readonly knock = uniform(0); readonly accent = uniform(new Color('#4fb7ab')); rim = '#bcd9ff'; mood: Mood3 = NIGHT; deckTone: [string, string, string] = ['#dff3ff', '#1a2747', '#33497c']; moving: ((dt: number, now: number) => void)[] = []; private drift = 0; private q: Quality; readonly travel = uniform(0);

  constructor(q: Quality) {
    this.q = q; this.goals = { player: this.goal(-1), bot: this.goal(1) }; this.group.add(this.decks);
  }
  get id() { return this.now; }
  place(id: string) {
    if (id === this.now) return; this.now = id; this.group.remove(this.set); const seen = new Set<any>();
    this.set.traverse(o => { const m = o as Mesh; if (!m.isMesh) return; m.geometry.dispose(); const k = m.material as any; if (!seen.has(k)) { seen.add(k); for (const x of k.userData?.maps ?? []) x.dispose(); k.dispose(); } if ((o as InstancedMesh).isInstancedMesh) (o as InstancedMesh).dispose(); });
    this.set = new Group(); this.group.add(this.set); this.moving = []; this.deckKey = '-'; this.wave.value = this.alarm.value = this.gale.value = 0; seed = 4127; this.dust = '#e3f1ec'; this.calmGale = 0; (SCENES[id] ?? SCENES.luzes)(this); hue(this.rim); (this.puddle.value as Color).set(this.rim);
    const done = new Set<any>(); this.set.traverse(o => { const m = (o as Mesh).material as any; if (!m?.isMeshBasicNodeMaterial || done.has(m)) return; done.add(m); if (!m.userData.lamp && m.blending !== AdditiveBlending) m.colorNode = quiet(m.colorNode); });
  }
  // Wave of the place, read from the match. In menus it is calm.
  live(phase: 'calma' | 'aviso' | 'onda', t: number, dir: number, dt: number, now: number) {
    const ease = 1 - Math.exp(-dt * 7), to = (u: { value: number }, v: number) => { u.value += (v - u.value) * ease; }; to(this.wave, phase === 'onda' ? 1 : 0); to(this.alarm, phase === 'aviso' ? 1 : 0); to(this.gale, phase === 'onda' ? dir : this.calmGale); this.drift += dt * (this.gale.value * 7 + .35); this.travel.value = this.drift; this.knock.value *= Math.exp(-dt * 2.4); this.train = { phase, t, dir }; for (const f of this.moving) f(dt, now);
  }
  dust = '#e3f1ec'; readonly hype = uniform(0); setQuality(q: Quality) { this.q = q; const id = this.now; if (id) { this.now = ''; this.place(id); } }
  calmGale = 0; train = { phase: 'calma', t: 0, dir: 1 }; get dense() { return this.q.crowd; }

  // ---- pieces the places are made of
  add(...o: Object3D[]) { this.set.add(...o); }
  // The set, shot from the camera of the match. Each picture stands at its own depth, so the place opens and closes as the camera walks.
  readonly gain = uniform(1);
  picture(name: string, near = -11.6, far = -64, back = .8) {
    for (const [i, z] of [[0, far], [1, near]] as const) {
      const t = photo(`${name}_${i}`, false, true), k = (EYE.z - z) / EYE.z, x = EYE.wide * k, top = EYE.y + (EYE.top - EYE.y) * k, low = EYE.y + (EYE.low - EYE.y) * k, more = i ? 1 : 1.5, g = new PlaneGeometry(x * 2, (top - low) * more), at: any = vec2(uv().x, float(1).sub(uv().y.mul(more).min(.998))), up: any = smoothstep(.93, 1, uv().y.mul(more)), s: any = i ? texture(t, at) : mix(texture(t, at), (texture(t, vec2(at.x, .03)) as any).level(8), up);
      const m = flat(vec4(unfilm(s.rgb).mul(this.gain).add(this.partyColor.mul(this.party).mul(i ? .030 : .012)).mul(i ? 1 : back).mul(light.dim), i ? s.a.mul(smoothstep(1, .995, uv().y)) : 1), i ? { transparent: true, depthWrite: false } : {}); m.userData.maps = [t];
      const o = new Mesh(g, m); o.position.set(0, low + (top - low) * more / 2, z); o.renderOrder = i ? -20 : -90; o.frustumCulled = false; this.add(o);
    }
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
  private tier(r: number, y: number, rows: number, tier: number, people: Matrix4[], shirts: Color[], tones: Color[], density: number, wall: [string, string], led0: [string, string]) {
    // Steps as rings around a centre in front of the pitch, so the ends come towards the camera.
    const cz = 7.5, a0 = -1.14, a1 = 1.14, seg = 72, depth = .56, rise = .34, pos: number[] = [], idx: number[] = [], shade: number[] = [];
    const strip = (r0: number, y0: number, r1: number, y1: number, s: number) => { const b = pos.length / 3; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, sx = Math.sin(a) * 1.12, c = -Math.cos(a); pos.push(sx * r0, y0, cz + c * r0, sx * r1, y1, cz + c * r1); shade.push(s, s); if (i < seg) { const k = b + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } };
    strip(r - .25, y - (tier ? 1.05 : .62), r - .25, y + .34, .42); // front wall
    for (let i = 0; i < rows; i++) { const ri = r + i * depth, yi = y + i * rise; strip(ri, yi, ri + depth, yi, .92); strip(ri + depth, yi, ri + depth, yi + rise, .66); }
    const end = r + rows * depth; strip(end, y + rows * rise, end, y + rows * rise + .30, .34);
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('shade', new Float32BufferAttribute(shade, 1)); g.setIndex(idx);
    const ang: any = positionWorld.x.div(positionWorld.z.sub(cz).negate()), aisle: any = smoothstep(.030, .024, abs(fract(ang.mul(3.1)).sub(.5)).div(3.1)).mul(.012);
    const col: any = (mix as any)(color(wall[0]), color(wall[1]), float(1).sub(attribute('shade', 'float'))).mul(noise(positionWorld.mul(vec3(3, 9, 3))).mul(.16).add(1)).add(aisle).mul(smoothstep(-9, 5, positionWorld.y).mul(.35).add(.72));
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
  // Twelve people in three gestures. Everyone breathes, claps when the play is hot and jumps at a goal, each on their own beat.
  private crowd(people: Matrix4[], shirts: Color[], o: { phones?: number; light?: number } = {}) {
    const mesh = new InstancedMesh(new PlaneGeometry(.80, .92).translate(0, .40, 0), undefined as any, people.length), p = new Vector3(), q = new Quaternion(), s = new Vector3(), m4 = new Matrix4(); people.forEach((m, i) => { m.decompose(p, q, s); mesh.setMatrixAt(i, m4.makeScale(s.x * 1.02, s.y * 1.02, 1).setPosition(p.x, p.y - .04, p.z)); });
    mesh.geometry.setAttribute('shirt', new InstancedBufferAttribute(new Float32Array(shirts.flatMap(c => [c.r, c.g, c.b])), 3));
    const id: any = float(instanceIndex), r: any = fract(sin(id.mul(12.9898)).mul(43758.5453)), r2: any = fract(sin(id.mul(78.233)).mul(24634.6345)), beat: any = time.mul(mix(mix(float(1.1), float(6), this.hype), float(8.5), this.party)).add(r.mul(6.28));
    const joy: any = step(.14, r2).mul(step(.35, this.party)), clap: any = step(.42, r2).mul(step(.28, this.hype)).mul(float(1).sub(joy)), row: any = joy.mul(mix(float(1), float(2), step(-.35, sin(beat.mul(.5).add(r2.mul(9)))))).add(clap.mul(step(0, sin(beat))));
    const up: any = abs(sin(beat.mul(.5))).mul(max(this.party, (this.hype as any).mul(.25).mul(step(.4, r)))).mul(.20), m = new MeshBasicNodeMaterial({ side: DoubleSide }); m.positionNode = positionLocal.add(vec3(sin(beat).mul(.010).mul(uv().y), up, 0));
    const u: any = mix(uv().x, uv().x.oneMinus(), step(.5, r2)), at: any = vec2(floor(r.mul(11.999)).add(u.mul(.98).add(.01)).div(12), row.add(uv().y.oneMinus().mul(.985).add(.008)).div(3)), t: any = texture(photo('torcida', false), at), shirt: any = attribute('shirt', 'vec3');
    const near: any = smoothstep(-16, -5, positionWorld.z).mul(.40).add(.42).mul(o.light ?? 1), low: any = smoothstep(.02, .55, uv().y).mul(.55).add(.45), grey: any = dot(t.rgb, vec3(.3, .6, .1)), body: any = mix(t.rgb, mix(t.rgb, shirt.mul(grey).mul(2.6), .55), smoothstep(.62, .50, uv().y)).mul(mix(vec3(1), this.crowdLight, .6));
    const phone: any = step(1 - .010 * (o.phones ?? 1), fract(r.mul(91.7).add(floor(time.mul(.6).add(r.mul(9))).mul(.137)))).mul(smoothstep(.055, .012, length(uv().sub(vec2(.62, .56)))));
    m.alphaTest = .45; m.alphaToCoverage = true; m.colorNode = vec4(body.mul(near).mul(low).mul(mix(float(.60), float(.92), max(this.party, this.hype.mul(.5)))).add(this.partyColor.mul(this.party).mul(.05)).add(phone.mul(vec3(.9, .96, 1)).mul(1.6)).mul(light.dim), max(t.a, phone)); mesh.material = m; mesh.frustumCulled = false; this.add(mesh);
  }
  readonly puddle = uniform(new Color('#ffffff')); readonly crowdLight = uniform(new Color('#ffffff'));
  boards(list: [string, string][], o: { back?: string; painted?: boolean; top?: string } = {}) {
    const el = Object.assign(document.createElement('canvas'), { width: 2048, height: 96 }), c = el.getContext('2d')!, back = o.back ?? '#0a1326'; c.fillStyle = back; c.fillRect(0, 0, 2048, 96); if (o.painted) for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#ffffff08' : '#00000016'; c.fillRect(rnd(0, 2048), rnd(0, 96), rnd(6, 60), rnd(2, 9)); }
    c.font = '58px "Fominha Letreiro", Impact, sans-serif'; c.textBaseline = 'middle'; let w = 0; for (const [s] of list) w += c.measureText(T(s)).width + 72; const k = 2048 / w * Math.round(w * Math.max(1, Math.round(2048 / w)) / 2048 || 1); let x = 26;
    for (let turn = 0; x < 2048 - 60 && turn < 12; turn++) { const [s, col] = list[turn % list.length], wide = c.measureText(T(s)).width; if (x + wide > 2040) break; c.fillStyle = col; c.fillText(T(s), x, 52); x += wide + 46; c.fillStyle = '#ffffff22'; c.fillRect(x - 28, 26, 7, 46); x += 26; } void k;
    const t = new CanvasTexture(el); t.wrapS = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const scroll: any = vec2(uv().x.mul(26 * 96 / (.62 * 2048)).add(o.painted ? 0 : time.mul(.012)), uv().y), dots: any = o.painted ? float(1.35) : smoothstep(.1, .45, length(fract(uv().mul(vec2(26 / .62 * 22, 22))).sub(.5)).oneMinus()).mul(.35).add(.65);
    const mat = flat(vec4(mix(color(back), texture(t, scroll).rgb, o.painted ? this.sign.mul(.6).add(.4) : this.sign).mul(dots).mul(.40).mul(light.dim), 1)); mat.userData.maps = [t]; const board = new Mesh(new PlaneGeometry(26, .62), mat); board.position.set(0, .36, -6.35);
    const plinth = new Mesh(new BoxGeometry(34, .16, .1), flat(vec4(color(back).mul(.7).mul(light.dim), 1))); plinth.position.set(0, .0, -6.36); const top = new Mesh(new BoxGeometry(26, .05, .16), flat(vec4(color(o.top ?? '#31476f').mul(light.dim), 1))); top.position.set(0, .69, -6.42); this.add(board, plinth, top);
  }

  // Eight floors over one plane. The markings are the same everywhere, so the field always reads the same.
  // Photographed ground under real lamps. Lines are painted on it and wear with it; puddles give the lamps back.
  pitch(o: { tex: string; size: number; tint?: string; gain?: number; bump?: number; line?: string; mark?: number; wet?: number; style?: 'corte' | 'ladrilho' | 'laje' | 'obsidiana' | 'confete' | 'neve'; extra?: string; far?: string }) {
    const p: any = positionWorld, x: any = p.x, z: any = p.z, flat2: any = vec2(x, z), aa: any = fwidth(z).mul(.9).add(.004), ax: any = fwidth(x).mul(.9).add(.004), spot = (a: number, b: number, k: number): any => noise(vec3(x.mul(a), z.mul(b), k)), X: any = color(o.extra ?? '#ffffff');
    const c: any = texture(photo('chao_' + o.tex, false)), n: any = texture(photo('chao_' + o.tex + '_n')); let g: any = c.rgb.mul(color(o.tint ?? '#ffffff')).mul(o.gain ?? .5), rough: any = n.b, metal: any = float(0), glow: any = vec3(0), bump: any = n.rg.mul(2).sub(1).mul(o.bump ?? 1);
    // The same photograph at two sizes: the eye finds no pattern.
    g = g.mul(spot(.55, .8, 5).mul(.30).add(1)).mul(spot(2.3, 3.1, 9).mul(.16).add(1));
    if (o.style === 'corte') g = g.mul(mix(float(.80), float(1.14), smoothstep(-.06, .06, sin(x.mul(Math.PI / .8)))));
    if (o.style === 'neve') { const k: any = smoothstep(.02, .30, spot(.8, 1.2, 12).add(spot(5, 7, 3).mul(.25))); g = mix(g, X.mul(.55), k.mul(.85)); rough = mix(rough, float(.55), k); }
    if (o.style === 'ladrilho' || o.style === 'laje' || o.style === 'obsidiana') { const [w, h] = o.style === 'ladrilho' ? [.8, .8] : o.style === 'laje' ? [1.9, 1.1] : [1.4, 1.4], row: any = floor(z.div(h)), cx: any = x.div(w).add(o.style === 'laje' ? row.mul(.37) : 0), u: any = fract(cx), v: any = fract(z.div(h)), d: any = min(min(u, u.oneMinus()).mul(w), min(v, v.oneMinus()).mul(h)), gap: any = smoothstep(.028, .008, d), id: any = hash(vec2(floor(cx), row)); g = g.mul(id.mul(.35).add(.82)).mul(float(1).sub(gap.mul(o.style === 'obsidiana' ? 0 : .72))); rough = mix(rough.mul(id.mul(.3).add(.8)), float(.95), gap);
      if (o.style === 'laje') glow = X.mul(gap).mul(this.wave.mul(2.2).add(this.alarm.mul(sin(time.mul(11)).mul(.5).add(.7))).add(.10));
      if (o.style === 'obsidiana') { const ring = (r: number): any => smoothstep(.022, .008, abs(length(flat2).sub(r))), gold: any = max(gap.mul(.8), max(ring(2.6), ring(2.95))); g = mix(g, color('#8a5c1c'), gold); metal = mix(float(.35), float(1), gold); rough = mix(float(.16), float(.30), gold); } }
    if (o.style === 'confete') { const cell: any = floor(vec2(x.mul(9), z.mul(6))), h1: any = hash(cell), f: any = fract(vec2(x.mul(9), z.mul(6))).sub(.5), bit: any = step(.955, h1).mul(step(abs(f.x), .22)).mul(step(abs(f.y), .16)), k: any = fract(h1.mul(971)); g = mix(g, mix(mix(color('#c23a78'), color('#c79a36'), step(.33, k)), color('#2f8f7a'), step(.66, k)).mul(.6), bit.mul(.8)); }
    if (o.wet) { const pool: any = smoothstep(.02, .42, spot(.62, 1.1, 21).add(spot(3, 4, 22).mul(.18))).mul(o.wet).mul(smoothstep(.0, 1.1, abs(z).add(.35))); rough = mix(rough, float(.05), pool); g = g.mul(float(1).sub(pool.mul(.42))); glow = glow.add((this.puddle as any).mul(pool).mul(.045)); bump = bump.mul(float(1).sub(pool.mul(.94))); }
    const line = (d: any, w: number, a: any): any => smoothstep(float(w).add(a), float(w), d), dist: any = length(flat2), ring: any = abs(dist.sub(1.45)), worn: any = smoothstep(-.55, .10, spot(3.4, 4.2, 6).add(n.b.sub(.5).mul(.6)));
    const box: any = max(line(abs(abs(x).sub(3.35)), .026, ax).mul(step(abs(z), 2.7)), line(abs(abs(z).sub(2.7)), .026, aa).mul(step(3.35, abs(x)))), marks: any = max(max(line(ring, .026, fwidth(dist).add(.004)), line(abs(x), .022, ax)), max(box, line(abs(abs(z).sub(4.7)), .034, aa)));
    const paint: any = max(marks.mul(o.mark ?? .5), line(abs(z), .020, aa).mul(.85)).mul(worn.mul(.6).add(.4)); g = mix(g, color(o.line ?? '#e8f0ea').mul(.62), paint); rough = mix(rough, float(.62), paint);
    // The lamps meet on the pitch: brighter where the match happens, falling into the dark of the place.
    const pool2: any = smoothstep(6.6, 1.2, length(vec2(x.mul(.80), z.mul(1.1)))); g = g.mul(pool2.mul(.75).add(.42)).mul(float(1).sub((near as any).mul(calm).mul(.42))); g = mix(g, color(o.far ?? '#05080c'), smoothstep(-4.6, -6.4, z).mul(.5)); glow = glow.add(color('#ffcf70').mul(this.eclipse).mul(smoothstep(3.2, .2, length(vec2(x.sub(this.eclipseAt.x), z)))).mul(.14)).add(this.partyColor.mul(this.party).mul(pool2).mul(.03));
    const m = new MeshStandardNodeMaterial(); m.colorNode = vec4(g, 1); m.roughnessNode = rough; m.metalnessNode = metal; m.normalNode = normalMap(vec3(bump.mul(.5).add(.5), 1)); m.emissiveNode = glow.mul(light.dim); m.userData.maps = []; const geo = new PlaneGeometry(38, 14.4), k = geo.attributes.uv; for (let i = 0; i < k.count; i++) k.setXY(i, k.getX(i) * 38 / o.size, k.getY(i) * 14.4 / o.size); const field = new Mesh(geo, m); field.rotation.x = -Math.PI / 2; field.position.z = .6; field.receiveShadow = true; this.add(field);
  }

  private goal(s: number) {
    const g = new Group(), W = 1.18, D = .70, H = 1.75, tape = uniform(new Color('#4fd8ff')), hot = uniform(new Color('#ffffff')), alert = uniform(0), bulge = uniform(new Vector3()), power = uniform(0);
    g.position.x = s * (5.6 - D); g.scale.x = s; this.group.add(g); // the mouth looks at the centre; +x goes to the back of the net
    const p: any = positionLocal, steel: any = color('#c9ccd0'), band: any = tape;
    const post = new CylinderGeometry(.043, .043, 1, 16);
    const bars: Mesh[] = [], bar = (ax: 'x' | 'y' | 'z', len: number, x: number, y: number, z: number, main = true) => {
      const t: any = main ? smoothstep(.36, .365, abs(p.y)).mul(smoothstep(.455, .45, abs(p.y))) : float(0), skin = new MeshStandardNodeMaterial({ roughness: .30, metalness: .1 }), warn: any = alert.mul(sin(time.mul(9)).mul(.2).add(.7)), m = new Mesh(post, skin); skin.colorNode = vec4((mix as any)(mix(steel, band, t), hot, warn), 1); skin.emissiveNode = (hot as any).mul(warn).mul(.7).add((band as any).mul(t).mul(.25)).mul(light.dim); m.receiveShadow = true;
      if (!main) { m.scale.x = m.scale.z = .55; } m.scale.y = len; if (ax === 'x') m.rotation.z = Math.PI / 2; if (ax === 'z') m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.castShadow = main; g.add(m); bars.push(m); return m;
    };
    const near = bar('y', H, 0, H / 2, W), far = bar('y', H, 0, H / 2, -W), top = bar('z', W * 2 + .08, 0, H, 0), backs = [bar('y', H, D, H / 2, W, false), bar('y', H, D, H / 2, -W, false)], roof = [bar('x', D, D / 2, H, W, false), bar('x', D, D / 2, H, -W, false), bar('z', W * 2, D, H, 0, false)];
    // Net: a box of cords. The ball pushes it where it hits and it springs back.
    const cords = (a: any, b: any, na: number, nb: number): any => { const u: any = a.mul(na), v: any = b.mul(nb), du: any = fwidth(u).add(.001), dv: any = fwidth(v).add(.001); return max(smoothstep(du.mul(1.1).add(.05), .02, abs(fract(u).sub(.5))), smoothstep(dv.mul(1.1).add(.05), .02, abs(fract(v).sub(.5)))); };
    const nets: Mesh[] = [], net = (w: number, h: number, na: number, nb: number, place: (m: Mesh) => void, back: number, gain = 1) => {
      const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide }), w0: any = positionLocal, at: any = vec2(w0.x, w0.y.sub(bulge.y)), k: any = float(1).div(at.dot(at).mul(3.4).add(1)).mul(power).mul(back), edge: any = smoothstep(0, .2, min(uv().x, uv().x.oneMinus())).mul(smoothstep(0, .2, min(uv().y, uv().y.oneMinus())));
      m.positionNode = positionLocal.add(vec3(0, 0, k.mul(edge))); m.colorNode = vec4(color('#c8d0da').mul(.62).mul(light.dim), cords(uv().x, uv().y, na, nb).mul(.62 * gain)); const mesh = new Mesh(new PlaneGeometry(w, h, 12, 10), m); mesh.renderOrder = 2; place(mesh); g.add(mesh); nets.push(mesh); return mesh;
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
      for (const p of list) { const w = p.width / 100, h = p.height / 100, g = new Group(), strip = new MeshStandardNodeMaterial({ roughness: .4 }), iron = new MeshStandardNodeMaterial({ roughness: .42, metalness: .75 }), top = new Mesh(new BoxGeometry(w, .045, .95), iron), body = new Mesh(new BoxGeometry(w, h, .9), iron), edge = new Mesh(new BoxGeometry(w * .985, .020, .02), strip); strip.colorNode = vec4(0, 0, 0, 1); strip.emissiveNode = color(this.deckTone[0]).mul(1.5).mul(light.dim); iron.colorNode = vec4(mix(color(this.deckTone[1]), color(this.deckTone[2]), noise(positionWorld.mul(vec3(3, 14, 3))).mul(.5).add(.6)).mul(step(.06, abs(fract(positionLocal.x.mul(2.5)).sub(.5))).mul(.35).add(.65)), 1); edge.position.set(0, -.055, .47); top.receiveShadow = body.receiveShadow = top.castShadow = true; g.add(edge); top.position.y = -.02; body.position.y = -h / 2 - .02; body.castShadow = true; g.add(top, body); this.decks.add(g); }
    }
    list.forEach((p, i) => this.decks.children[i].position.set((p.x + p.width / 2 - 560) / 100, (540 - p.y) / 100, 0));
  }
}
void cos; void mod; void Object3D;
