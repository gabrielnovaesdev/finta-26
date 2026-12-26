// Luzes da Cidade with real depth. Dark and calm behind the ball, as the art bible asks: no disc in the sky, crowd as a mass.
import {
  AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4,
  Mesh, MeshBasicNodeMaterial, MeshLambertNodeMaterial, Object3D, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3,
} from 'three/webgpu';
import { abs, attribute, color, cos, dot, float, floor, fract, fwidth, instanceIndex, length, max, min, mix, mod, mx_noise_float, normalWorld, positionLocal, positionWorld, sin, smoothstep, step, texture, time, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { light } from './tinta';

const flat = (node: any, o: Record<string, unknown> = {}) => { const m = new MeshBasicNodeMaterial(o); m.colorNode = node; return m; };
const hash = (p: any): any => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
let seed = 4127; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);

export interface Quality { crowd: number; shadow: number }
export class Arena {
  readonly group = new Group();
  readonly party = uniform(0);      // 0 calm, 1 goal
  readonly partyColor = uniform(new Color('#ffda27'));
  readonly eclipse = uniform(0); readonly sign = uniform(1); // boards: 1 in the match, dim behind a menu
  readonly eclipseAt = uniform(new Vector3());
  readonly goals: Record<'player' | 'bot', { set(bar: number, tape: string, hot: string | null): void; hit(y: number, power: number): void; step(dt: number): void }>;
  readonly sun = new DirectionalLight('#ffffff', 2.2);
  private decks = new Group(); private deckKey = '';

  constructor(q: Quality) {
    const dim: any = light.dim;
    // Sky and three depths of towers.
    const h: any = positionWorld.y.div(44), stars: any = step(.9972, hash(floor(positionWorld.xy.mul(2.6)))).mul(smoothstep(.42, .9, h)).mul(.55);
    let sky: any = mix(color('#4a3a58'), color('#252a50'), smoothstep(-.02, .22, h)); sky = mix(sky, color('#101a3a'), smoothstep(.18, .52, h)); sky = mix(sky, color('#070c1c'), smoothstep(.5, 1, h));
    const cloud: any = mx_noise_float(vec3(positionWorld.x.mul(.022).add(time.mul(.006)), positionWorld.y.mul(.11), 3)); sky = sky.add(color('#7f8cc0').mul(smoothstep(.12, .7, cloud).mul(.09)));
    const back = new Mesh(new PlaneGeometry(260, 70), flat(vec4(sky.add(stars).mul(dim), 1))); back.position.set(0, 26, -118); this.group.add(back);
    for (const [z, n, lo, hi, col, warm, chance] of [[-104, 40, 10, 21, '#232a57', .14, .22], [-88, 34, 8, 20, '#1a2146', .26, .22], [-72, 30, 6, 13, '#111738', .42, .20]] as const) this.towers(z, n, lo, hi, col, warm, chance);

    // The bowl: three tiers that wrap the pitch.
    const people: Matrix4[] = [], shirts: Color[] = [], tones = ['#303d66', '#39466f', '#46517b', '#33496f', '#4c4e77', '#575772', '#3c5a72'].map(c => new Color(c));
    [[15.5, .62, 5], [19.0, 2.28, 5]].forEach(([r, y, rows], tier) => this.tier(r, y, rows, tier, people, shirts, tones, q.crowd));
    this.crowd(people, shirts);
    this.boards(); this.pitch(); for (const s of [-1, 1]) this.mast(s);
    this.goals = { player: this.goal(-1), bot: this.goal(1) }; this.group.add(this.decks);

    this.sun.position.set(-3.5, 11, 6.5); this.sun.castShadow = q.shadow > 0; this.sun.shadow.mapSize.set(q.shadow || 256, q.shadow || 256); this.sun.shadow.radius = 2.2; this.sun.shadow.bias = -.0012;
    Object.assign(this.sun.shadow.camera, { left: -6.4, right: 6.4, top: 5.5, bottom: -3.5, near: 2, far: 24 }); this.sun.target.position.set(0, 0, 0); this.group.add(this.sun, this.sun.target);
  }

  private towers(z: number, n: number, lo: number, hi: number, col: string, warm: number, chance: number) {
    const span = 150 + (z + 72) * -1.2, w = span / n, geo = new BoxGeometry(1, 1, 1), mesh = new InstancedMesh(geo, undefined as any, n * 2), m = new Matrix4(); let i = 0;
    for (let k = 0; k < n; k++) {
      const x = -span / 2 + (k + .5) * w + rnd(-.6, .6), tall = rnd(lo, hi) * (.75 + .35 * Math.sin(k * .55 + z)), wide = w * rnd(.72, 1.12);
      mesh.setMatrixAt(i++, m.makeScale(wide, tall, 2).setPosition(x, tall / 2, z)); mesh.setMatrixAt(i++, m.makeScale(wide * rnd(.12, .5), rnd(.4, 2.6), 1).setPosition(x + rnd(-.8, .8), tall + .4, z - .3));
    }
    const p: any = positionWorld.xy, cell: any = floor(p.mul(vec2(1.35, 1.05))), f: any = fract(p.mul(vec2(1.35, 1.05)));
    const lit: any = step(float(1 - chance), hash(cell.add(z))).mul(step(.28, f.x)).mul(step(f.x, .72)).mul(step(.30, f.y)).mul(step(f.y, .74)).mul(step(.5, normalWorld.z));
    const cool: any = step(.8, hash(cell.add(7.7))), glow: any = mix(color('#ffc98a'), color('#9fd8ff'), cool), haze: any = mix(color('#3b3558'), color(col), smoothstep(0, 9, positionWorld.y));
    mesh.material = flat(vec4(haze.add(glow.mul(lit).mul(warm)).mul(light.dim), 1)); mesh.frustumCulled = false; this.group.add(mesh);
  }

  private tier(r: number, y: number, rows: number, tier: number, people: Matrix4[], shirts: Color[], tones: Color[], density: number) {
    // Steps as rings around a centre in front of the pitch, so the ends come towards the camera.
    const cz = 7.5, a0 = -1.14, a1 = 1.14, seg = 72, depth = .56, rise = .34, pos: number[] = [], idx: number[] = [], shade: number[] = [];
    const strip = (r0: number, y0: number, r1: number, y1: number, s: number) => { const b = pos.length / 3; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, sx = Math.sin(a) * 1.12, c = -Math.cos(a); pos.push(sx * r0, y0, cz + c * r0, sx * r1, y1, cz + c * r1); shade.push(s, s); if (i < seg) { const k = b + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } };
    strip(r - .25, y - (tier ? 1.05 : .62), r - .25, y + .34, .42); // front wall
    for (let i = 0; i < rows; i++) { const ri = r + i * depth, yi = y + i * rise; strip(ri, yi, ri + depth, yi, .92); strip(ri + depth, yi, ri + depth, yi + rise, .66); }
    const end = r + rows * depth; strip(end, y + rows * rise, end, y + rows * rise + .30, .34);
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('shade', new Float32BufferAttribute(shade, 1)); g.setIndex(idx);
    const ang: any = positionWorld.x.div(positionWorld.z.sub(cz).negate()), aisle: any = smoothstep(.030, .024, abs(fract(ang.mul(3.1)).sub(.5)).div(3.1)).mul(.012);
    const col: any = (mix as any)(color(['#1b2647', '#18213f'][tier]), color('#0b1126'), float(1).sub(attribute('shade', 'float'))).add(aisle).mul(smoothstep(-9, 5, positionWorld.y).mul(.35).add(.72));
    const stand = new Mesh(g, flat(vec4(col.add(this.partyColor.mul(this.party).mul(.035)).mul(light.dim), 1), { side: DoubleSide })); stand.frustumCulled = false; this.group.add(stand);
    // Edge of light on the parapet, and an LED ribbon under it.
    const rib: number[] = [], ruv: number[] = [], ri: number[] = [];
    for (const [yy, hh, kind] of [[y + .33, .045, 0], [y - .16, .30, 1]] as const) { const b = rib.length / 3; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, sx = Math.sin(a) * 1.12, c = -Math.cos(a), q = r - .27; rib.push(sx * q, yy, cz + c * q, sx * q, yy + hh, cz + c * q); ruv.push(i / seg, kind, i / seg, kind + .999); if (i < seg) { const k = b + i * 2; ri.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } }
    const rg = new BufferGeometry(); rg.setAttribute('position', new Float32BufferAttribute(rib, 3)); rg.setAttribute('uv', new Float32BufferAttribute(ruv, 2)); rg.setIndex(ri);
    const led: any = step(1, uv().y), run: any = fract(uv().x.mul(9).sub(time.mul(tier % 2 ? .05 : -.04))), bar: any = smoothstep(.0, .05, run).mul(smoothstep(.62, .5, run)).mul(smoothstep(1.12, 1.25, uv().y)).mul(smoothstep(1.88, 1.75, uv().y));
    const calm: any = mix(color('#16315a'), color('#2d7f8c'), bar), feast: any = mix(this.partyColor.mul(.25), this.partyColor, step(.5, fract(uv().x.mul(26).sub(time.mul(1.6)))));
    this.group.add(new Mesh(rg, flat(vec4(mix(color('#5fb4c4').mul(.72), mix(calm.mul(.62), feast, this.party), led).mul(light.dim), 1), { side: DoubleSide })));
    const per = .40 / density;
    for (let i = 0; i < rows; i++) for (let a = a0 + .02; a < a1 - .02; a += per / (r + i * depth)) {
      const t = Math.sin(a) / Math.cos(a) * 1.12; if (Math.abs(((t * 3.1) % 1 + 1) % 1 - .5) / 3.1 < .034 || rnd() < .07) continue;
      const rr = r + i * depth + .30, s = rnd(.90, 1.10); people.push(new Matrix4().compose(new Vector3(Math.sin(a) * 1.12 * rr, y + i * rise, cz - Math.cos(a) * rr), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -a + rnd(-.3, .3)), new Vector3(s, s * rnd(.92, 1.08), s)));
      shirts.push(tones[Math.floor(rnd(0, tones.length))].clone().multiplyScalar(rnd(.82, 1.12)));
    }
  }
  private crowd(people: Matrix4[], shirts: Color[]) {
    const body = new CylinderGeometry(.085, .125, .34, 6, 1).translate(0, .30, 0), head = new IcosahedronGeometry(.078, 1).translate(0, .56, 0), arm = (s: number) => new BoxGeometry(.05, .26, .05).translate(s * .15, .33, .02);
    const parts = [body, head, arm(1), arm(-1)].map((g, i) => { const n = g.index ? g.toNonIndexed() : g; n.setAttribute('part', new Float32BufferAttribute(new Array(n.attributes.position.count).fill(i > 1 ? 2 : i), 1)); n.deleteAttribute('uv'); return n; });
    const mesh = new InstancedMesh(mergeGeometries(parts), undefined as any, people.length); people.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.geometry.setAttribute('shirt', new InstancedBufferAttribute(new Float32Array(shirts.flatMap(c => [c.r, c.g, c.b])), 3));
    const id: any = float(instanceIndex), r: any = fract(sin(id.mul(12.9898)).mul(43758.5453)), part: any = attribute('part', 'float'), arms: any = step(1.5, part);
    // At rest they sway a little. At a goal they jump with the arms up, each on its own beat.
    const beat: any = time.mul(mix(float(1.1), float(9), this.party)).add(r.mul(6.28)), up: any = abs(sin(beat.mul(.5))).mul(this.party).mul(.24).mul(step(.18, r)), idle: any = sin(beat).mul(.012);
    const m = new MeshBasicNodeMaterial(); m.positionNode = positionLocal.add(vec3(idle, up.add(arms.mul(this.party).mul(.26).mul(step(.3, r))), 0));
    const top: any = normalWorld.y.mul(.5).add(.5), near: any = smoothstep(-15, 1, positionWorld.z).mul(.12).add(.60), shirt: any = attribute('shirt', 'vec3');
    const skin: any = mix(color('#4b4660'), color('#2f2c44'), r), fan: any = mix(shirt, this.partyColor.mul(.42), this.party.mul(step(.45, r)).mul(.8));
    const phone: any = step(.9935, fract(r.mul(91.7).add(floor(time.mul(.6).add(r.mul(9))).mul(.137)))).mul(step(.5, part)).mul(step(part, 1.5));
    m.colorNode = vec4(mix(fan, skin, step(.5, part).mul(step(part, 1.5))).mul(top.mul(.62).add(.38)).mul(near).add(phone.mul(vec3(.75, .85, 1)).mul(.42)).mul(light.dim), 1);
    mesh.material = m; mesh.frustumCulled = false; this.group.add(mesh);
  }

  private boards() {
    const el = Object.assign(document.createElement('canvas'), { width: 2048, height: 96 }), c = el.getContext('2d')!; c.fillStyle = '#0a1326'; c.fillRect(0, 0, 2048, 96);
    c.font = '800 58px "Barlow Condensed", Impact, sans-serif'; c.textBaseline = 'middle';
    let x = 26; for (const [t, col] of [['FINTA 26', '#d9b45a'], ['LUZES DA CIDADE', '#4fb7ab'], ['ESCADA DO ECLIPSE', '#8ea3cf'], ['1 CONTRA 1', '#4fb7ab']] as const) { c.fillStyle = col; c.fillText(t, x, 52); x += c.measureText(t).width + 46; c.fillStyle = '#2b3d66'; c.fillRect(x - 28, 26, 7, 46); x += 26; }
    const t = new CanvasTexture(el); t.wrapS = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const scroll: any = vec2(uv().x.mul(26 * 96 / (.62 * 2048)).add(time.mul(.012)), uv().y), dots: any = smoothstep(.1, .45, length(fract(uv().mul(vec2(26 / .62 * 22, 22))).sub(.5)).oneMinus()).mul(.35).add(.65);
    const board = new Mesh(new PlaneGeometry(26, .62), flat(vec4(mix(color('#0a1326'), texture(t, scroll).rgb, this.sign).mul(dots).mul(.40).mul(light.dim), 1))); board.position.set(0, .36, -6.35); this.group.add(board);
    const plinth = new Mesh(new BoxGeometry(34, .16, .1), flat(vec4(color('#081020').mul(light.dim), 1))); plinth.position.set(0, .0, -6.36); this.group.add(plinth);
    const top = new Mesh(new BoxGeometry(26, .05, .16), flat(vec4(color('#31476f').mul(light.dim), 1))); top.position.set(0, .69, -6.42); this.group.add(top);
  }

  private pitch() {
    const p: any = positionWorld, x: any = p.x, z: any = p.z, aa: any = fwidth(z).mul(.9).add(.004), ax: any = fwidth(x).mul(.9).add(.004);
    const mow: any = smoothstep(-.06, .06, sin(x.mul(Math.PI / .8))), blade: any = mx_noise_float(vec3(x.mul(26), z.mul(9), 1)).mul(.5).add(.5), wide: any = mx_noise_float(vec3(x.mul(.7), z.mul(1.1), 5));
    let g: any = mix(color('#124a45'), color('#19605a'), mow); g = g.mul(blade.mul(.26).add(.86)).mul(wide.mul(.12).add(1));
    const pool: any = smoothstep(4.6, .4, length(vec2(abs(x).sub(2.7), z.mul(1.25)))); g = g.mul(pool.mul(.55).add(.72)).add(color('#bfeee0').mul(pool).mul(.022));
    const line = (d: any, w: number, a: any): any => smoothstep(float(w).add(a), float(w), d);
    const ring: any = length(vec2(x, z)).sub(1.45).abs(), rAA: any = fwidth(length(vec2(x, z))).add(.004);
    const box: any = max(line(abs(abs(x).sub(3.35)), .022, ax).mul(step(abs(z), 2.7)), line(abs(abs(z).sub(2.7)), .022, aa).mul(step(3.35, abs(x))));
    const marks: any = max(max(line(ring, .022, rAA), line(abs(x), .018, ax)), max(box, line(abs(abs(z).sub(4.7)), .03, aa)));
    g = mix(g, color('#cfe9dd'), marks.mul(.42).mul(blade.mul(.3).add(.8)));
    g = mix(g, color('#dff3e8'), line(abs(z), .017, aa).mul(.80)); // the line of play
    g = mix(g, color('#071a22'), smoothstep(-4.8, -6.4, z).mul(.55)).mul(light.dim).add(color('#ffcf70').mul(this.eclipse).mul(smoothstep(3.2, .2, length(vec2(x.sub(this.eclipseAt.x), z)))).mul(.10));
    // Lambert only to receive the shadow of the players: the light is white, so the paint above stays as it is.
    const m = new MeshLambertNodeMaterial(); m.colorNode = vec4(g.mul(1.0), 1); m.emissiveNode = g.mul(.42);
    const field = new Mesh(new PlaneGeometry(34, 14), m); field.rotation.x = -Math.PI / 2; field.position.z = .4; field.receiveShadow = true; this.group.add(field);
  }

  private mast(s: number) {
    const g = new Group(), steel = flat(vec4(color('#141d38').mul(light.dim), 1));
    for (const [x, w] of [[-.42, .13], [.42, .13]]) { const leg = new Mesh(new BoxGeometry(w * .8, 7.4, .1), steel); leg.position.set(x * .8, 3.7, 0); g.add(leg); }
    for (let i = 0; i < 8; i++) { const bar = new Mesh(new BoxGeometry(.98, .055, .055), steel); bar.position.set(0, .7 + i * .86, 0); bar.rotation.z = i % 2 ? .72 : -.72; g.add(bar); }
    const panel = new Mesh(new BoxGeometry(3.5, 1.15, .2), flat(vec4(color('#0b1226'), 1))); panel.position.set(-s * .5, 7.25, .1); panel.rotation.set(.14, 0, -s * .07); g.add(panel);
    const f: any = fract(uv().mul(vec2(9, 3))).sub(.5), cell: any = smoothstep(.40, .34, max(abs(f.x), abs(f.y))), core: any = smoothstep(.42, .05, length(f));
    const lamp = new Mesh(new PlaneGeometry(3.36, 1.02), flat(vec4(mix(color('#16203c'), mix(color('#b9d6ff'), color('#ffffff'), core).mul(1.9), cell).mul(mix(float(.35), float(1), light.dim)), 1))); lamp.position.z = .125; panel.add(lamp);
    // Beam: a long soft wedge, faint enough to never wash the ball.
    const beam = new Mesh(new PlaneGeometry(1, 1, 1, 1), undefined as any), b: any = uv(), across: any = abs(b.x.sub(.5)).mul(2), fall: any = b.y.pow(1.7);
    const bm = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }); bm.colorNode = (vec4 as any)(color('#a9c8ff').mul((smoothstep as any)(1, .15, across).mul(fall).mul(.15)).mul(light.dim), 1); beam.material = bm;
    const pos = beam.geometry.attributes.position; [[-1.5, 0], [1.5, 0], [-3.6, -7.2], [3.6, -7.2]].forEach(([x, y], i) => pos.setXYZ(i, x + (y ? -s * 5.6 : -s * .5), 7.2 + y, y ? 9 : .3)); g.add(beam);
    g.position.set(s * 8.3, 0, -13.2); this.group.add(g);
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
      for (const p of list) { const w = p.width / 100, h = p.height / 100, g = new Group(), top = new Mesh(new BoxGeometry(w, .045, .95), flat(vec4(color('#dff3ff').mul(light.dim), 1))), body = new Mesh(new BoxGeometry(w, h, .9), flat(vec4(mix(color('#1a2747'), color('#33497c'), step(.5, normalWorld.z)).mul(light.dim), 1))); top.position.y = -.02; body.position.y = -h / 2 - .02; body.castShadow = true; g.add(top, body); this.decks.add(g); }
    }
    list.forEach((p, i) => this.decks.children[i].position.set((p.x + p.width / 2 - 560) / 100, (540 - p.y) / 100, 0));
  }
}
void cos; void mod; void Object3D;
