// The twenty powers on the pitch. Every one says who has it, what it does and where the danger is, before it acts.
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three/webgpu';
import { abs, atan, attribute, color, float, fract, length, max, mix, sin, smoothstep, step, time, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { POWER_TONES } from '../data/powers.ts';
import { FAKES, HIDDEN, SIDES, SWIRL, THUNDER, fakeAt, type Side } from '../sim/field.ts';
import type { Match } from '../sim/match.ts';
import { BallView } from './efeitos';
import { clamp, smooth } from './clips';
import { PX, WIDTH, wx, wy } from './mundo';

export const FORM = { dot: 0, streak: 1, leaf: 2, shard: 3, ring: 4, flame: 5 };
interface Bit { x: number; y: number; z: number; vx: number; vy: number; g: number; size: number; long: number; t: number; life: number; spin: number; a: number; c: Color; form: number }
// Small flat shapes with an ink edge. One draw call for all powers.
export class Sparks {
  readonly mesh: InstancedMesh; private list: Bit[] = []; private n = 220;
  constructor() {
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide }), p: any = uv().sub(.5).mul(2), tone: any = attribute('tone', 'vec4'), form: any = attribute('form', 'float'), is = (k: number): any => step(k - .5, form).mul(step(form, k + .5)), r: any = length(p);
    const dot: any = float(1).sub(r), leaf: any = float(1).sub(length(vec2(p.x, p.y.mul(float(1.9).add(p.x.mul(.7)))))), shard: any = float(1).sub(abs(p.x).add(abs(p.y))), ring: any = float(.085).sub(abs(r.sub(.88))).mul(2.4), flame: any = float(1).sub(length(vec2(p.x.mul(float(1.25).add(p.y.mul(.6))), p.y.mul(.9).add(.08))));
    const d: any = dot.mul(is(0).add(is(1))).add(leaf.mul(is(2))).add(shard.mul(is(3))).add(ring.mul(is(4))).add(flame.mul(is(5))), inked: any = is(2).add(is(3)).add(is(5));
    m.colorNode = vec4((mix(mix(color('#0c142e'), tone.rgb, smoothstep(.10, .17, d)), tone.rgb.mul(1.5), float(1).sub(inked)) as any).add(vec3(1).mul(smoothstep(.45, .75, d)).mul(.35)), (smoothstep(0, .07, d) as any).mul(tone.a));
    const g = new PlaneGeometry(1, 1); g.setAttribute('tone', new InstancedBufferAttribute(new Float32Array(this.n * 4), 4).setUsage(DynamicDrawUsage)); g.setAttribute('form', new InstancedBufferAttribute(new Float32Array(this.n), 1).setUsage(DynamicDrawUsage)); this.mesh = new InstancedMesh(g, m, this.n); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  add(x: number, y: number, tone: string, form: number, o: Partial<Bit> = {}) { this.list.push({ x, y, z: .14, vx: 0, vy: 0, g: 0, size: .08, long: 1, t: 0, life: .5, spin: 0, a: Math.random() * 6, c: new Color(tone), form, ...o }); if (this.list.length > this.n) this.list.shift(); }
  burst(x: number, y: number, tones: string[], form: number, count: number, speed: number, o: Partial<Bit> = {}) { for (let i = 0; i < count; i++) { const a = i / count * 6.283 + Math.random() * .4, s = speed * (.6 + Math.random() * .7); this.add(x, y, tones[i % tones.length], form, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, ...o, size: (o.size ?? .08) * (.7 + Math.random() * .6), spin: (Math.random() - .5) * 12 }); } }
  update(dt: number) {
    const g = this.mesh.geometry, tone = g.attributes.tone as InstancedBufferAttribute, form = g.attributes.form as InstancedBufferAttribute, m = new Matrix4(), q = new Quaternion(), z = new Vector3(0, 0, 1), v = new Vector3(), s = new Vector3();
    for (const p of this.list) { p.t += dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt; } this.list = this.list.filter(p => p.t < p.life);
    for (let i = 0; i < this.n; i++) { const p = this.list[i]; if (!p) { m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, m); continue; } const k = p.t / p.life, w = p.form === FORM.ring ? p.size * (.3 + 1.2 * k) : p.size * 1.45 * (1 - k * .55), a = p.form === FORM.streak ? Math.atan2(p.vy, p.vx) : p.a; m.compose(v.set(p.x, p.y, p.z), q.setFromAxisAngle(z, a), s.set(w * p.long, w, 1)); this.mesh.setMatrixAt(i, m); tone.setXYZW(i, p.c.r, p.c.g, p.c.b, smooth(1, .65, k)); form.setX(i, p.form); }
    this.mesh.instanceMatrix.needsUpdate = tone.needsUpdate = form.needsUpdate = true; this.mesh.visible = this.list.length > 0;
  }
  clear() { this.list = []; }
}

// A bright rope between two points: lightning, magnet, chain.
class Rope {
  readonly mesh: Mesh; private pos: Float32Array; private N = 16; tone = uniform(new Color()); power = uniform(0);
  constructor() {
    const g = new BufferGeometry(), idx: number[] = [], uvs: number[] = []; this.pos = new Float32Array(this.N * 6); for (let i = 0; i < this.N; i++) { uvs.push(i / (this.N - 1), 0, i / (this.N - 1), 1); if (i < this.N - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2)); g.setIndex(idx);
    const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }), v: any = abs(uv().y.sub(.5)).mul(2); m.colorNode = vec4((this.tone as any).mul(smoothstep(1, .3, v)).add(vec3(1).mul(smoothstep(.35, 0, v))).mul(this.power), 1); this.mesh = new Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false;
  }
  set(x0: number, y0: number, x1: number, y1: number, wide: number, bend: (k: number) => number, tone: string, power: number) {
    this.mesh.visible = power > .01; if (!this.mesh.visible) return; (this.tone.value as Color).set(tone); this.power.value = power; const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (let i = 0; i < this.N; i++) { const k = i / (this.N - 1), b = bend(k), x = x0 + dx * k + nx * b, y = y0 + dy * k + ny * b; this.pos.set([x + nx * wide, y + ny * wide, .1, x - nx * wide, y - ny * wide, .1], i * 6); } (this.mesh.geometry.attributes.position as BufferAttribute).needsUpdate = true;
  }
}
const flat = (o = {}) => new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, ...o });

export class PowerFx {
  readonly group = new Group(); readonly sparks = new Sparks(); private fakes = [new BallView(), new BallView()]; private ropes = [new Rope(), new Rope(), new Rope()]; private halo: Mesh; private haloTone = uniform(new Color()); private haloOn = uniform(0); private haloKind = uniform(0);
  private walls: Record<Side, { mesh: Mesh; up: any; crack: any }>; private ices: Record<Side, { mesh: Mesh; on: any }>; private rings: Record<Side, { mesh: Mesh; tone: any; on: any }>; private vortex: Mesh; private vortexOn = uniform(0); private clock = 0; private was = { player: '', bot: '', flight: '' }; private hop = { player: true, bot: true };
  constructor() {
    // Light around a ball that carries a shot.
    { const m = flat({ blending: AdditiveBlending }), p: any = uv().sub(.5).mul(2), r: any = length(p), a: any = atan(p.y, p.x), rays: any = sin(a.mul(mix(float(7), float(3), this.haloKind)).add(time.mul(mix(float(9), float(-14), this.haloKind)))).mul(.5).add(.5); m.colorNode = vec4((this.haloTone as any).mul(smoothstep(1, .45, r.add(rays.mul(.22)))).mul(1.1).mul(this.haloOn), 1); this.halo = new Mesh(new PlaneGeometry(1, 1), m); this.halo.renderOrder = 2; }
    const each = <T,>(f: (s: Side) => T) => ({ player: f('player'), bot: f('bot') });
    // A real wall: cold glass blocks that rise from the ground and crack on the first hit.
    this.walls = each(() => { const up = uniform(0), crack = uniform(0), m = flat(), u: any = uv(), row: any = u.y.mul(6), col: any = u.x.mul(2).add(step(1, row.mod(2)).mul(.5)), line: any = max(smoothstep(.42, .48, abs(fract(row).sub(.5))), smoothstep(.40, .47, abs(fract(col).sub(.5)))), break1: any = smoothstep(.05, .02, abs(u.x.sub(.5).add(sin(u.y.mul(19)).mul(.13)).add(sin(u.y.mul(41)).mul(.06)))); m.colorNode = vec4(mix(mix(color('#2b4f86'), color('#9fd0ff'), u.y.mul(.6)), color('#eaf6ff'), line.mul(.75)).add(color('#ffbd37').mul(break1).mul(crack).mul(1.6)), mix(float(.72), float(1), line).mul(smoothstep(0, .1, up))); m.depthWrite = true; const g = new BoxGeometry(.26, 1.02, 1.3); g.translate(0, .51, 0); const mesh = new Mesh(g, m); mesh.renderOrder = 1; return { mesh, up, crack }; });
    this.ices = each(() => { const on = uniform(0), m = flat(), p: any = uv().sub(.5).mul(2), r: any = length(p), vein: any = smoothstep(.10, .0, abs(sin(p.x.mul(9).add(sin(p.y.mul(7)).mul(1.4))).mul(.5))); m.colorNode = vec4(mix(color('#7fdcf2'), color('#ffffff'), vein.mul(.7)), smoothstep(1, .82, r).mul(.62).mul(on)); const mesh = new Mesh(new PlaneGeometry(3.4, 1.5), m); mesh.rotation.x = -Math.PI / 2; mesh.position.y = .016; return { mesh, on }; });
    this.rings = each(() => { const tone = uniform(new Color()), on = uniform(0), m = flat({ blending: AdditiveBlending }), p: any = uv().sub(.5).mul(2), r: any = length(p), a: any = atan(p.y, p.x).div(6.2832).add(.5); m.colorNode = vec4((tone as any).mul(smoothstep(.10, .02, abs(r.sub(.84))).mul(1.5).add(smoothstep(.84, .2, r).mul(.22)).add(smoothstep(.16, .02, abs(r.sub(.62))).mul(step(.5, fract(a.mul(6).add(time.mul(.7))))).mul(.7))).mul(on), 1); const mesh = new Mesh(new PlaneGeometry(1.15, .85), m); mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 1; return { mesh, tone, on }; });
    { const m = flat(), p: any = uv().sub(.5).mul(2), r: any = length(p), a: any = atan(p.y, p.x), arm: any = sin(a.mul(3).add(r.mul(9)).sub(time.mul(15))); m.colorNode = vec4(mix(color('#5b3f96'), color('#8ff0c0'), smoothstep(-.2, .6, arm)), smoothstep(1, .55, r).mul(smoothstep(-.7, .3, arm).mul(.7).add(.25)).mul(this.vortexOn)); this.vortex = new Mesh(new PlaneGeometry(1.25, 1.25), m); this.vortex.renderOrder = 3; }
    this.group.add(this.halo, this.vortex, this.sparks.mesh, ...this.ropes.map(r => r.mesh)); for (const s of SIDES) this.group.add(this.walls[s].mesh, this.ices[s].mesh, this.rings[s].mesh); for (const f of this.fakes) { this.group.add(f.mesh, f.line); f.mesh.castShadow = false; }
  }
  private hide() { this.halo.visible = this.vortex.visible = false; for (const r of this.ropes) r.mesh.visible = false; for (const s of SIDES) this.walls[s].mesh.visible = this.ices[s].mesh.visible = this.rings[s].mesh.visible = false; for (const f of this.fakes) f.mesh.visible = f.line.visible = false; }
  menu(dt: number) { this.hide(); this.sparks.update(dt); }
  // True while the ball is out of sight.
  update(m: Match, o: { bx: number; by: number; r: number; dt: number; still: boolean; feet: Record<Side, { x: number; y: number }> }): boolean {
    const { dt, still } = o, P = m.powers, t = P.tick, S = this.sparks, b = m.ball, x = o.bx, y = o.by; this.clock += dt; this.hide(); S.update(P.freeze ? 0 : dt); const pulse = this.clock > .034; if (pulse) this.clock = 0; const emit = pulse && !still && !P.freeze, R = Math.random;
    for (const s of SIDES) {
      const u = P.buffs[s], c = m[s], cx = wx(c.x + c.width / 2), foot = wy(c.y + c.height), high = c.height / PX, back = -c.facing; if (this.was[s] !== (u?.type ?? '')) { this.was[s] = u?.type ?? ''; if (u && !still) { const [a, d] = POWER_TONES[u.type]; S.burst(cx, foot + high * .55, [a, d, '#ffffff'], FORM.shard, 14, 2.4, { life: .55, g: 3 }); S.add(cx, foot + high * .55, a, FORM.ring, { size: 1.1, life: .4 }); } }
      if (!u) continue; const [a, d] = POWER_TONES[u.type], ready = t >= u.start, wait = ready ? 1 : .35 + .35 * Math.sin(t * .6), ending = u.end - t < 60 ? .55 + .45 * Math.sin(t * .5) : 1, ring = this.rings[s];
      ring.mesh.visible = true; ring.mesh.position.set(cx, foot + .02, 0); (ring.tone.value as Color).set(a); ring.on.value = wait * ending;
      if (u.type === 'wall') { const w = this.walls[s], up = clamp((t - u.start) / 24, .06, 1); w.mesh.visible = true; w.mesh.position.set(wx(s === 'player' ? 133 : WIDTH - 133), 0, 0); w.mesh.scale.y = up; w.up.value = ready ? 1 : .3; w.crack.value = u.hits === 1 ? 1 : 0; if (emit && up < .98) S.add(w.mesh.position.x + (R() - .5) * .4, .05, '#c9d8ea', FORM.dot, { vy: 1.2, g: 4, life: .4, size: .07 }); }
      if (u.type === 'ice') { const v = m[s === 'player' ? 'bot' : 'player'], i = this.ices[s]; i.mesh.visible = true; i.mesh.position.x = wx(v.x + v.width / 2); i.mesh.position.y = Math.max(0, wy(v.platform?.y ?? 540)) + .017; i.on.value = wait * ending; if (emit && ready && R() < .5) S.add(i.mesh.position.x + (R() - .5) * 1.8, i.mesh.position.y + .04, R() < .5 ? a : d, FORM.shard, { vy: .5, life: .7, size: .06 }); }
      if (!emit || !ready) continue;
      if (u.type === 'turbo' && Math.abs(c.vx) > 1) for (let i = 0; i < 2; i++) S.add(cx + back * (.15 + R() * .2), foot + .1 + R() * high * .8, i ? a : d, FORM.streak, { vx: back * 2.6, long: 6, size: .045, life: .26 });
      if (u.type === 'jump') { if (!c.isGrounded) S.add(cx + (R() - .5) * .3, foot + .02, a, FORM.streak, { vy: -1.6, long: 4, size: .05, life: .3 }); if (this.hop[s] && !c.isGrounded) S.add(cx, foot + .05, a, FORM.ring, { size: .9, life: .35 }); } this.hop[s] = c.isGrounded;
      if (u.type === 'colossus' && R() < .4) S.add(cx + (R() - .5) * .9, foot + .05, d, FORM.dot, { vy: .9, life: .6, size: .06 });
      if (u.type === 'wind') { const go = s === 'player' ? 1 : -1; for (let i = 0; i < 3; i++) S.add(wx(560 - go * 520 + go * R() * 900), .5 + R() * 3.6, R() < .5 ? a : d, FORM.streak, { vx: go * (7 + R() * 4), long: 11, size: .035, life: .5, z: -.6 }); if (R() < .3) S.add(wx(560 - go * 300), 1 + R() * 2, '#8fd6a0', FORM.leaf, { vx: go * 4, vy: .4, spin: 6, size: .12, life: 1 }); }
      if (u.type === 'fire') S.add(cx + c.facing * .2 + (R() - .5) * .2, foot + .08, R() < .6 ? a : d, FORM.flame, { vy: 1.1, size: .13, life: .34, a: 0 });
    }
    // Magnet: three field lines from the boot to the ball.
    for (const s of SIDES) if (P.has(s, 'magnet') && !P.flight) { const c = m[s], fx = wx(c.x + c.width / 2 + c.facing * 26), fy = wy(c.y + c.height - 16), d = Math.hypot(x - fx, y - fy); if (d < 2.3 && !still) this.ropes.forEach((r, i) => r.set(fx, fy, x, y, .018, k => Math.sin(k * Math.PI) * (i - 1) * .22 + Math.sin(k * 14 + t * .5 + i) * .012, '#ff5c6e', .8 * (1 - d / 2.4))); }

    const f = P.flight, age = f ? t - f.start : 0, key = f ? f.type + f.start : ''; if (key !== this.was.flight) { this.was.flight = key; if (f && !still) { const [a, d] = POWER_TONES[f.type]; S.add(x, y, a, FORM.ring, { size: 1.1, life: .32 }); S.burst(x, y, [a, d], f.type === 'swirl' ? FORM.leaf : FORM.shard, 9, 2.2, { life: .4 }); } }
    const gone = HIDDEN(f, age); if (!f) return false; const [a, d] = POWER_TONES[f.type];
    if (!gone) { this.halo.visible = true; this.halo.position.set(x, y, -.05); this.halo.scale.setScalar(o.r * (f.type === 'fire' ? 5.4 : 4.4)); (this.haloTone.value as Color).set(a); this.haloOn.value = f.type === 'mirage' ? .25 : .9; this.haloKind.value = f.type === 'boomerang' || f.type === 'drill' ? 1 : 0; }
    if (f.type === 'mirage' && age < 74) this.fakes.forEach((v, i) => { const fy = Math.max(o.r, y + fakeAt(age, FAKES[i]) / -PX); v.mesh.visible = v.line.visible = age < 60 || t % 4 < 2; v.update(x, fy, o.r, b.angle + i, b.vy, 0, 0); });
    if (f.type === 'swirl' && age >= SWIRL[0] - 6 && age < SWIRL[1] + 8) { this.vortex.visible = true; this.vortex.position.set(x, y, .05); this.vortexOn.value = smooth(SWIRL[0] - 6, SWIRL[0], age) * smooth(SWIRL[1] + 8, SWIRL[1], age); if (emit) for (let i = 0; i < 2; i++) { const g = Math.sign(b.vx) || 1; S.add(x + (R() - .5) * .5, y + (R() - .5) * .5, R() < .5 ? a : d, FORM.leaf, { vx: g * (5 + R() * 3), vy: .6 - R(), spin: 9, size: .13, life: .42 }); } }
    if (f.type === 'thunder' && age >= THUNDER[0] - 2 && age < THUNDER[1] + 10 && !still) { if (age < THUNDER[1]) { if (emit) S.add(x + (R() - .5) * .7, y + .36 + R() * .1, '#5d6fae', FORM.dot, { size: .30, life: .3, z: -.1 }); this.ropes[0].set(x - .2, y + .4, x + .1, y, .012, k => Math.sin(k * 21 + t * 2) * .05, a, .5); } else this.ropes.forEach((r, i) => r.set(x + (i - 1) * .1, 5.4, x, y, i ? .02 : .05, k => Math.sin(k * 17 + i * 3 + age * 5) * .16 * (1 - k), i ? d : a, 1.6 - (age - THUNDER[1]) * .15)); }
    if (f.type === 'elastic' && !still) this.ropes[0].set(x - b.vx * .05, y + b.vy * .05, x, y, .05, () => 0, a, .5);
    if (!emit || gone) return gone;
    const bx = -b.vx * .10, vy = b.vy * .10;
    switch (f.type) {
      case 'fire': for (let i = 0; i < 3; i++) S.add(x + (R() - .5) * .14, y + (R() - .5) * .14, R() < .55 ? a : d, FORM.flame, { vx: bx * 1.4, vy: vy + .9 + R(), size: .20, life: .34, a: 0 }); break;
      case 'moon': S.add(x + (R() - .5) * .3, y + (R() - .5) * .3, R() < .6 ? a : d, FORM.dot, { vx: bx * .3, vy: -.1, size: .06, life: .9 }); if (age % 12 < 2) S.add(x, y, d, FORM.ring, { size: .6, life: .6 }); break;
      case 'drop': S.add(x, y, R() < .6 ? a : d, FORM.leaf, { vx: bx * .5, vy: .3, g: 1.5, spin: 5, size: .13, life: .8 }); break;
      case 'elastic': if (R() < .6) S.add(x, y, d, FORM.ring, { size: .42, life: .24 }); break;
      case 'anchor': S.add(x + (R() - .5) * .1, y + .14, d, FORM.dot, { vy: .5, size: .12, life: .4 }); break;
      case 'drill': S.add(x, y - .08, R() < .5 ? a : d, FORM.shard, { vx: bx * 1.8, vy: 1.4 + R(), g: 7, size: .09, life: .4 }); break;
      case 'boomerang': S.add(x, y, R() < .5 ? a : d, FORM.streak, { vx: bx * 2, vy: vy * 2, long: 4, size: .08, life: .3 }); break;
      case 'mirage': S.add(x, y + (R() - .5) * .5, R() < .5 ? a : d, FORM.dot, { vx: bx, size: .05, life: .35 }); break;
      case 'thunder': S.add(x, y, R() < .5 ? a : d, FORM.shard, { vx: (R() - .5) * 2, vy: (R() - .5) * 2, size: .07, life: .22 }); break;
      case 'snake': S.add(x, y, R() < .7 ? a : d, FORM.dot, { size: .24, life: .55 }); break;
      case 'swirl': S.add(x, y, R() < .5 ? a : d, FORM.leaf, { vx: bx, vy: (R() - .5) * 1.4, spin: 8, size: .11, life: .5 }); break;
    }
    return gone;
  }
}
