// The 3D stage. In a match it draws state and events. Out of a match it poses athletes for the menus.
import { Color, Mesh, MeshBasicMaterial, PlaneGeometry, NoToneMapping, RenderPipeline, Scene, Vector3, WebGPURenderer, type Object3D } from 'three/webgpu';
import { dot, float, fract, max, mix, pass, renderOutput, screenUV, sin, smoothstep, time, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { Arena, ballAt, calm } from './arena';
import { CALM, ROOM_MOOD, Sala } from './sala';
import { motion } from './acabamento';
import { auraOf } from '../data/acabamentos.ts';
import { Athlete, type State } from './atleta';
import { AuraView, BallView, Confetti, Contact, Dust, Eclipse, GodKick, Ribbons, Trail } from './efeitos';
import { Director } from './director';
import { PowerFx } from './poderes';
import { CLIPS, type Mood } from './clips';
import { flat, GROUND, Lens, PX, WIDTH, wx, wy } from './mundo';
import { light, textures } from './tinta';
import { film, Lamps, NIGHT } from './luz';
import { clamp, lerp, smooth } from './clips';
import { Cine, follow, type View } from './camera';
import type { Cut } from './reprise.ts';
import { SHOTS } from '../sim/powers.ts';
import { overlay } from './overlay';
import * as armario from './armario';
import type { SkillRun } from '../meta/skills.ts';
import { ballOf, goalOf, trailOf } from '../data/wardrobe.ts';
import { DEUS, type Look } from '../data/kit.ts';
import { teamColours } from '../data/wardrobe.ts';
import { BODIES } from '../sim/body.ts';
import { SIDES, type Side } from '../sim/field.ts';
import type { Event, Match } from '../sim/match.ts';
import type { ArenaInfo } from '../data/arenas.ts';

export type Quality = 'low' | 'mid' | 'high';
const QUALITY = { low: { crowd: .5, shadow: 0 }, mid: { crowd: 1, shadow: 1024 }, high: { crowd: 1, shadow: 2048 } };
export interface Snap { player: { x: number; y: number; frame: number }; bot: { x: number; y: number; frame: number }; ball: { x: number; y: number } }
export interface Scene3 { m: Match; before: Snap; blend: number; names: Record<Side, string>; still: boolean; shakeOn: boolean; zoomOn: boolean; cut?: Cut | null; index?: number; film?: boolean; slow?: boolean; rate?: number; high?: boolean; mark?: any; skill?: SkillRun | null }
// A menu scene: who stands where, doing what, and the rectangle of the pitch on the screen.
export interface Act { side: Side; look: Look; x: number; yaw?: number; act?: 'corrida' | 'pulo' | 'chute' | string; turn?: number; mood?: Mood; at?: number; z?: number; face?: number; speed?: number }
// arena: the place itself behind, instead of the showroom. tint: the colour of the showroom. ball and goal: the ball, its trail and the paper of a goal, to be seen before choosing.
// cut: nothing behind, for a picture that will be laid over something else.
export interface Shot { cx: number; cy: number; height: number; acts: Act[]; shift?: number; arena?: boolean; tint?: string; ball?: { n: number; x: number; y: number; r: number; trail?: number; rest?: boolean }; goal?: number; cut?: boolean; wall?: number; eye?: { y: number; far: number; plane?: number; side?: number }; key?: number; glow?: number }

const full = (l: Look) => Object.entries(DEUS).every(([k, v]) => l[k] === v);

export class Stage {
  readonly canvas = document.createElement('canvas'); readonly over = document.createElement('canvas'); private pen = this.over.getContext('2d')!;
  readonly renderer: WebGPURenderer; readonly scene = new Scene(); readonly lens = new Lens(); film!: RenderPipeline; arena!: Arena; cast!: Record<Side, Athlete>;
  private ball = new BallView(); private twin = new BallView(); private trail = new Trail(); private dust = new Dust(); private paper = new Confetti(); private dark = new Eclipse(); private god = { player: new GodKick(), bot: new GodKick() }; private ribbons = { player: new Ribbons(), bot: new Ribbons() }; private shade3 = { player: new Contact(1.1), bot: new Contact(1.1), ball: new Contact(.55) }; private director = new Director(); private auras = { player: new AuraView(), bot: new AuraView() }; room!: Sala; readonly fx = new PowerFx(); private squash = 0; private firstCount = true;
  private trailOf: Side | '' = ''; private cine = new Cine(); private hype = 0; slowFrames = 0;
  view: View = { zoom: 1, left: 0 }; quality: Quality; private want = { player: '', bot: '' }; private forced: [number, number] | null = null; private shake = 0; private last = 0; private scored = 0; private stepAt = { player: 0, bot: 0 }; private act0: Record<string, number> = {}; private travel = 0; private width = 0;
  lamps!: Lamps; api = ''; wall = 0; // which stretch of the painted wall the current screen shows
  constructor(quality: Quality, webgl = false) { this.quality = quality; this.renderer = new WebGPURenderer({ canvas: this.canvas, antialias: true, forceWebGL: webgl }); this.canvas.className = 'cena'; this.over.className = 'cena traco'; }
  async open(host: HTMLElement) {
    host.append(this.canvas, this.over); const r = this.renderer; r.toneMapping = NoToneMapping; r.shadowMap.enabled = true; await r.init(); this.api = (r.backend as any).isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
    
    this.lamps = new Lamps(QUALITY[this.quality].shadow); this.scene.add(this.lamps.group); this.lamps.mood(r, [this.scene, this.wings], ROOM_MOOD);
    this.arena = new Arena(QUALITY[this.quality]); this.scene.add(this.arena.group);
    void armario.load('cabelos'); const model: Object3D = (await Promise.all([armario.loader().loadAsync('assets/atleta.glb'), textures()]))[0].scene;
    this.cast = { player: new Athlete(model, 0), bot: new Athlete(model, 1.7) }; this.understudy = new Athlete(model, 0); this.wings.add(this.understudy.root);
    this.scene.add(this.cast.player.root, this.cast.bot.root, this.ball.mesh, this.ball.line, this.twin.mesh, this.twin.line, this.trail.mesh, this.dust.mesh, this.paper.mesh, this.dark.mesh, this.god.player.group, this.god.bot.group, this.ribbons.player.mesh, this.ribbons.bot.mesh, this.shade3.player.mesh, this.shade3.bot.mesh, this.shade3.ball.mesh, this.fx.group, this.auras.player.mesh, this.auras.bot.mesh);
    this.room = new Sala(); this.scene.add(this.room.group);
    this.scene.add(this.veil); this.grade();
  }
  // Behind the players and in front of the crowd: it darkens the place for who asked for high contrast.
  private veil = Object.assign(new Mesh(new PlaneGeometry(60, 30), new MeshBasicMaterial({ color: '#05080f', transparent: true, opacity: .62, depthWrite: false })), { visible: false, renderOrder: 1 });
  private bare = uniform(0); private grade() {
    this.film?.dispose?.(); this.film = new RenderPipeline(this.renderer); const image: any = (this.sheet = pass(this.scene, this.lens)).getTextureNode('output'), d: any = screenUV.sub(.5), vignette: any = float(1).sub(smoothstep(.36, .90, d.length()).mul(.46).mul(float(1).sub(this.bare))), shine: any = this.quality === 'low' ? vec3(0) : bloom(image, .30, .45, 1.7).rgb, alpha: any = mix(float(1), image.a, this.bare);
    let c: any = film(image.rgb.add(shine).mul(vignette).mul(1.05));
    // The grade: cold shadows, warm lights, and a breath of grain so that dark skies never break into bands.
    const l: any = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.08); c = c.mul(mix(vec3(.90, .97, 1.10), vec3(1.03, 1.0, .965), smoothstep(.02, .5, l))); const grain: any = fract(sin(dot(screenUV.mul(vec2(1921, 1083)).add(time.mul(60).floor().mod(64).mul(7.13)), vec2(12.9898, 78.233))).mul(43758.5453)).sub(.5); c = max(c.add(grain.mul(.030).mul(l.add(.004)).mul(l.oneMinus().max(.2)).mul(float(1).sub(this.bare))), 0);
    // Thin ink lines beside bright light still show steps after the multisampling: one last pass smooths them.
    this.film.outputColorTransform = this.quality === 'low'; this.film.outputNode = this.quality === 'low' ? vec4(c, alpha) : vec4((fxaa(renderOutput(vec4(c, 1))) as any).rgb, alpha);
  }
  // Three levels. Each one gives up what costs most and shows least: glow and shadow first, then half the crowd.
  setQuality(q: Quality) { if (q === this.quality) return; this.quality = q; this.learned = ''; this.lamps.quality(QUALITY[q].shadow); this.arena.setQuality(QUALITY[q]); this.grade(); }
  size() {
    if (this.forced) { const [w, h] = this.forced; this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.width = w; return w / h; }
    const cap = this.quality === 'low' ? 1.25 : this.quality === 'mid' ? 1.5 : 2, w0 = this.canvas.clientWidth || innerWidth, h0 = this.canvas.clientHeight || innerHeight, k = Math.min(devicePixelRatio, cap, 2560 / w0), w = Math.max(320, Math.round(w0 * k)), h = Math.max(180, Math.round(h0 * k));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.over.width = Math.round(w0 * Math.min(2, devicePixelRatio)); this.over.height = Math.round(h0 * Math.min(2, devicePixelRatio)); }
    this.width = w; return w / h;
  }
  // New clothes are new materials, and the graphics card takes a moment to learn them. An understudy tries them on out of sight, so the picture never stops. The lamps of the real scene go along: other lamps would be another shader.
  private understudy!: Athlete; private wings = new Scene(); private known = new Set<string>(); private lesson: Promise<void> = Promise.resolve(); private sheet: any = null;
  warm(look: Look): Promise<void> {
    const k = JSON.stringify(look); if (this.known.has(k)) return Promise.resolve();
    return this.lesson = this.lesson.then(async () => { if (this.known.has(k)) return; await this.ready([look]); this.understudy.dress(look); const r = this.renderer, old = r.getRenderTarget(); for (const to of [this.sheet?.renderTarget]) if (to) { r.setRenderTarget(to); const own = this.wings.children, lamps: Object3D[] = []; this.scene.traverseVisible(o => { if ((o as any).isLight) lamps.push(o); }); this.wings.children = [...own, ...lamps]; let job: Promise<unknown>; try { job = r.compileAsync(this.wings, this.lens); } finally { this.wings.children = own; r.setRenderTarget(old); } await job; } this.known.add(k); }).catch(() => { this.known.add(k); });
  }
  // Before the first menu: the athlete and the room, learned while the loading picture still moves.
  async prime(look: Look) { await this.warm(look); const to = this.sheet?.renderTarget, r = this.renderer; if (!to) return; this.setting(false); this.ball.mesh.visible = this.ball.line.visible = true; for (const s of SIDES) this.cast[s].root.visible = false; this.lens.look(0, .7, 3, this.size(), 1.3); const old = r.getRenderTarget(); r.setRenderTarget(to); let job: Promise<unknown>; try { job = r.compileAsync(this.scene, this.lens); } finally { r.setRenderTarget(old); } await job; }
  // The place is learned the same way, behind the menu, with everything a match can show in it. The first whistle does not wait.
  // A camera of its own: the menu goes on drawing meanwhile, and the list of lights belongs to scene and camera.
  private learned = ''; private plan = 0; private scoutLens = new Lens();
  scout(): Promise<void> {
    return this.lesson = this.lesson.then(async () => {
      const id = this.arena.id, to = this.sheet?.renderTarget, r = this.renderer; if (!id || !to || this.learned === id || this.arena.group.visible) return;
      const off: Object3D[] = [], old = r.getRenderTarget(); for (const o of [this.arena.group, this.twin.mesh, this.twin.line, this.ball.mesh, this.ball.line, this.trail.mesh, this.dust.mesh, this.paper.mesh, this.dark.mesh, this.god.player.group, this.god.bot.group, this.ribbons.player.mesh, this.ribbons.bot.mesh, this.fx.group]) o.traverse(x => { if (!x.visible) { x.visible = true; off.push(x); } });
      this.setting(true); this.scoutLens.frame(flat(1, 0), this.size()); r.setRenderTarget(to); let job: Promise<unknown>; try { job = r.compileAsync(this.scene, this.scoutLens); } finally { r.setRenderTarget(old); for (const x of off) x.visible = false; this.setting(false); }
      await job; this.learned = id;
    }).catch(() => {});
  }
  // A look waits for its shapes. Until they arrive the athlete keeps what it wears. In the menus (soft) it also waits for its materials.
  dress(side: Side, look: Look, soft = false) {
    const k = JSON.stringify(look); if (k === this.want[side]) return; this.want[side] = k; if (soft && this.cast[side].look && !this.known.has(k)) { void this.warm(look).then(() => { if (this.want[side] === k) { this.want[side] = ''; this.dress(side, look); } }); return; } this.known.add(k); const miss = this.cast[side].needs(look), on = () => { if (this.want[side] === k) { this.cast[side].dress(look); if (side === 'player') { this.ball.dress(ballOf(Number(look.ball ?? 0))); } } };
    if (miss.length) { if (!this.cast[side].look) this.cast[side].dress({ ...look, hair: 0, hat: 0, eyes: 0, clothes: 1, beard: 0, gear: 0, back: 0 }); Promise.all(miss.map(armario.load)).then(on, () => { this.want[side] = ''; }); } else on();
  }
  async ready(looks: Look[]) { await Promise.all([...new Set(looks.flatMap(l => this.cast.player.needs(l)))].map(armario.load)); }
  // A picture of a menu scene, bigger than the screen.
  async photo(shot: Shot, w: number, h: number): Promise<HTMLCanvasElement> {
    this.forced = [w, h]; this.last = performance.now() - 16; (this.renderer as any)._nodes?.nodeFrame?.update(); /* a picture is a frame of its own: without this the passes keep the last one */ this.menu(performance.now(), shot, true); const out = Object.assign(document.createElement('canvas'), { width: w, height: h }); out.getContext('2d')!.drawImage(this.canvas, 0, 0, w, h); this.forced = null; return out;
  }
  onPlace: (id: string) => void = () => {};
  place(a: ArenaInfo) { if (this.arena.id !== a.id) { clearTimeout(this.plan); this.plan = window.setTimeout(() => void this.scout(), 600); } this.arena.place(a.id); this.onPlace(a.id); this.dust.tint(this.arena.dust); }
  // The match and some screens show the place; the other menus show the room.
  private night = new Color('#070c1c');
  private setting(place: boolean, cut = false) { this.arena.group.visible = place && !cut; this.room.group.visible = !place && !cut; this.bare.value = cut ? 1 : 0; this.scene.background = cut ? null : this.night; this.lamps.mood(this.renderer, [this.scene, this.wings], cut ? NIGHT : place ? this.arena.mood : ROOM_MOOD); }
  // A jump in time: the camera and the trail start again.
  cut() { this.cine.cut(); this.trail.clear(); this.fx.clear(); this.trailOf = ''; this.scored = 0; }
  private eye = new Vector3(); private clock = 0; // the time of the match: it slows down with it
  reset() { this.trailOf = ''; this.clock = performance.now(); this.cine.cut(); this.view = { zoom: 1, left: 0 }; this.scored = 0; this.trail.clear(); this.fx.clear(); this.last = performance.now(); this.firstCount = true; }

  // Events of one physics step become dust, light and shake.
  hear(list: Event[], m: Match) {
    this.director.hear(list, m, { player: this.cast.player.anim, bot: this.cast.bot.anim });
    for (const e of list) {
      const x = wx(e.x), y = wy(e.y), s = e.side; if (e.type === 'power' && s && !SHOTS.includes(e.what ?? '')) this.cine.won(s);
      if (e.type === 'hit' && s) { const a = this.cast[s], god = a.look.hat === DEUS.hat; if (god) this.god[s].strike(a.instep.x, a.instep.y); this.dust.puff(a.instep.x, Math.max(0, a.instep.y - .1), god ? 3 : 4, .9); this.shake = Math.max(this.shake, e.force > 1.05 ? .55 : .22); }
      if (e.type === 'testada') { const hard = e.what?.startsWith('peixinho'); this.dust.puff(x, y, hard ? 5 : 3, 1.1); this.shake = Math.max(this.shake, hard ? .7 : .35); this.squash = 1; }
      if (e.type === 'slide' && s) { const f = m[s].facing; for (let i = 0; i < 4; i++) this.dust.puff(x + f * i * .16, y, 2, .9, f); this.shake = Math.max(this.shake, .3); }
      if (e.type === 'bonk') { this.shake = Math.max(this.shake, .2); if (e.x < 110 || e.x > WIDTH - 110) this.arena.goals[e.x < WIDTH / 2 ? 'player' : 'bot'].hit(y, 1.6 + e.force * 2); }
      if (e.type === 'jump' || e.type === 'hop') this.dust.puff(x, y, 5, 1.1);
      if (e.type === 'land') this.dust.puff(x, y, 6, 1 + e.force * .5);
      if (e.type === 'bounce') this.squash = Math.max(this.squash, Math.min(1, e.force)); if (e.type === 'skid') this.dust.puff(x, y, 2, .8, s ? -m[s].facing : 0); if (e.type === 'push') this.dust.puff(x, wy(GROUND), 2, .6);
      if (e.type === 'bounce' && e.force > .2) this.dust.puff(x, 0, 3, .5 + e.force * .5);
      if (e.type === 'varal') this.arena.knock.value = 1; if (e.type === 'aviso' && e.what === 'vento') this.shake = Math.max(this.shake, .25);
      if (e.type === 'post' || e.type === 'barrier') this.shake = Math.max(this.shake, e.force * .4);
      if (e.type === 'goal' && s) {
        this.scored = this.clock; this.shake = 1; const [a, b] = teamColours(this.cast[s].look), fx = goalOf(Number(this.cast[s].look.goalfx ?? 0)); this.paper.colours(fx?.c ?? [a, b, a, '#f3f6fa'], fx?.shape); (this.arena.partyColor.value as Color).set(a);
        this.arena.goals[e.x < WIDTH / 2 ? 'player' : 'bot'].hit(y, clamp(Math.hypot(m.ball.vx, m.ball.vy) / 3, 2, 6));
      }
    }
  }
  match(real: number, k: Scene3) {
    this.setting(true); motion.value = k.still ? 0 : 1; calm.value = 1; this.lamps.lift = 1.28; const { m, before, still } = k, life = clamp((real - this.last) / 1000, 0, .05), dt = life * (k.rate ?? 1), now = this.clock += dt * 1000; this.last = real; const aspect = this.size(), t = k.blend, b = m.ball;
    this.squash *= Math.exp(-dt * 16); const kicker = m.powers.last?.side ?? 'player'; if (kicker !== this.trailOf) { this.trailOf = kicker; this.trail.dress(trailOf(Number(this.cast[kicker].look.trail ?? 0))); }
    if (!still && k.zoomOn) this.view = follow(this.view, m, life); else this.view = { zoom: 1, left: 0 };
    const wait = m.phase === 'goal' ? (72 - m.wait) / 60 : m.phase === 'count' ? (m.rules.count - m.wait) / 60 : 0, base = flat(this.view.zoom, this.view.left), rig = this.cine.take(base, m, { dt: life, since: wait, first: this.firstCount, on: !still && k.zoomOn, film: !!k.film, slow: !!k.slow, cut: k.cut, index: k.index }), sh = still || !k.shakeOn ? 0 : this.shake * Math.min(1, rig.high / 5);
    this.shake *= Math.exp(-dt * 7); this.lens.frame(rig, aspect, Math.sin(now * .071) * .045 * sh, Math.sin(now * .093) * .035 * sh);
    this.arena.turn(rig.yaw, rig.x); this.lamps.yaw = rig.yaw * .9; light.line.value = .0030 + 1.15 / (m.body.height * this.width / ((this.lens.view2.right - this.lens.view2.left) * PX));
    // Everything that moves is drawn between two steps, for 120 and 144 Hz screens.
    const far = Math.hypot(before.ball.x - b.x, before.ball.y - b.y) > 60, bx = far ? b.x : lerp(before.ball.x, b.x, t), by = far ? b.y : lerp(before.ball.y, b.y, t), r = b.radius / PX, speed = Math.hypot(b.vx, b.vy);
    const last = m.powers.last, comet = last && this.cast[last.side].look.hat === DEUS.hat ? clamp((45 - (m.powers.tick - last.tick)) / 20) : 0;
    const e = m.extra; this.twin.mesh.visible = this.twin.line.visible = !!e; if (e) { const q = m.powers.freeze || m.phase !== 'play' ? 0 : t - 1; this.twin.update(wx(e.x + e.vx * q), wy(e.y + e.vy * q), e.radius / PX, e.angle, e.vy, 0, still ? 0 : 1); }
    this.veil.visible = !!k.high; this.veil.position.set(0, 5, -1.35); this.arena.sign.value = k.high ? .3 : 1; this.ball.mesh.visible = this.ball.line.visible = true; this.ball.update(wx(bx), wy(by), r, b.angle, b.vy, comet, still ? 0 : m.powers.freeze ? 1 : this.squash); this.trail.mesh.position.z = 0; this.trail.update(wx(bx), wy(by), r, speed, comet * 45, now); (ballAt.value as any).set(wx(bx), wy(by));
    if (m.phase === 'play') this.firstCount = false; const counting = m.phase === 'count', since = m.phase === 'goal' ? (72 - m.wait) / 60 : counting ? (m.rules.count - m.wait) / 60 : 0; let eclipse = 0;
    const front = Math.abs(rig.yaw) > .01 ? this.eye.set(base.x, base.eye, base.far) : this.lens.at; // feet meet the ball for who looks from the side; from another angle the body must not follow the lens
    for (const s of SIDES) {
      const c = m[s], p = before[s], a = this.cast[s], jump = Math.abs(p.x - c.x) > 60 || Math.abs(p.y - c.y) > 60, frozen = m.powers.freeze > 0 && c.impact;
      const frame = frozen ? c.impact!.frame : c.frame > p.frame && c.frame - p.frame < 2 ? lerp(p.frame, c.frame, t) : c.frame;
      const st: State = { x: jump ? c.x : lerp(p.x, c.x, t), y: jump ? c.y : lerp(p.y, c.y, t), vx: c.vx, vy: c.vy, frame, grounded: c.isGrounded, facing: c.facing, celebrate: c.celebrate, scale: c.scale, width: c.width, height: c.height, nod: c.nod && !m.powers.freeze ? Math.max(.01, c.nod - 1 + t) : c.nod, nodKind: c.nodKind, tilt: c.tilt, low: c.low, down: c.down }, k3 = this.director.facts(m, s); st.ground = k3.ground; st.edge = k3.edge; a.anim.setFirst(this.firstCount && m.rules.count > 100);
      a.root.visible = s === 'player' || !m.rules.solo; a.update(st, { now, dt, camera: front, ball: { x: bx, y: by, vy: b.vy }, counting, still, since, push: k3.push, tired: k3.tired, ended: k3.ended });
      const x = wx(st.x + st.width / 2), y = wy(st.y + st.height), high = st.height / PX;
      if (c.isGrounded && Math.abs(c.vx) > 2.4 && now - this.stepAt[s] > 190) { this.stepAt[s] = now; this.dust.puff(x - c.facing * .16, y, 1, .7, c.facing); }
      this.trim(s, x, y, Math.max(0, wy(c.platform?.y ?? GROUND)), high, dt, now, still); this.auras[s].update(a.root.visible && !still ? auraOf(a.look) : null, x, y, high, .55);
      this.god[s].update(dt, a.look.hat === DEUS.hat && !still, st.frame, x, y, high, c.facing, now);
      if (c.celebrate > 0 && full(a.look)) { eclipse = Math.min(1, since / .25, c.celebrate / 20); this.dark.mesh.position.set(x, y + high * 1.25, -3.2); (this.arena.eclipseAt.value as any).set(x, y, 0); }
    }
    this.fx.low = this.quality === 'low'; if (this.fx.update(m, { bx: wx(bx), by: wy(by), r, dt, still, feet: { player: this.cast.player.instep, bot: this.cast.bot.instep }, lens: this.lens, ground: this.arena.dust })) this.ball.mesh.visible = this.ball.line.visible = this.trail.mesh.visible = false;
    const under = m.platforms.find(p => bx > p.x && bx < p.x + p.width && by < p.y), floor = under ? wy(under.y) : 0; this.shade3.ball.set(wx(bx), floor, wy(by) - floor, .55);
    this.shade(eclipse);
    const party = this.scored ? (now - this.scored) / 1000 : 99; this.arena.party.value = party < 4 ? smooth(0, .25, party) * smooth(4, 2.6, party) : 0; this.paper.update(still ? -1 : party, wx(this.view.left), wx(this.view.left + WIDTH / this.view.zoom));
    for (const s of SIDES) { const bar = m.powers.bars[s]; this.arena.goals[s].set(bar, teamColours(this.cast[s].look)[0], Math.abs(bar - m.bar) > 1 ? bar < m.bar ? '#7fb4ff' : '#ffd257' : null); this.arena.goals[s].step(dt); }
    const chance = m.phase === 'play' ? clamp((Math.abs(b.x - 560) - 250) / 200) * clamp((speed - 3) / 6) : 0; this.hype += (chance - this.hype) * (1 - Math.exp(-dt * (chance > this.hype ? 9 : 1.6))); this.arena.hype.value = this.hype;
    this.arena.platforms(m.platforms); this.arena.live(m.wave.phase, m.wave.t, m.wave.dir || 1, dt, now); this.dust.update(dt); this.lamps.update([this.scene, this.wings]); this.film.render();
    overlay(this.pen, this.lens.view2, k, { off: Math.abs(rig.yaw) > .035,  bx, by, now, lift: (s: Side) => this.cast[s].look.hat ? .34 : .13 });
  }
  private trim(s: Side, x: number, y: number, ground: number, high: number, dt: number, now: number, still: boolean) {
    const a = this.cast[s]; this.shade3[s].set(x, ground, y - ground, .55); if (!a.root.visible) this.shade3[s].mesh.visible = false;
    const f = a.anim.yaw * Math.PI / 180; this.ribbons[s].update(a.root.visible && a.look.clothes === DEUS.clothes && !still, a.waist, a.waist.clone().set(-Math.sin(f), 0, -Math.cos(f)), dt, high, now / 1000);
  }
  private shade(e: number) { this.dark.power.value = e; this.dark.mesh.visible = e > .01; this.arena.eclipse.value = e; light.dim.value = 1 - .68 * e; (light.rimColor.value as Color).set(this.arena.rim).lerp(new Color('#ffd27a').multiplyScalar(2.2), e); }

  // The ball turns in the air; with a trail it circles the athlete, so the trail can be seen. The paper of a goal falls again and again.
  private shown = ''; private sample(shot: Shot, now: number, still: boolean) {
    const b = shot.ball, id = b ? 'b' + b.n + '/' + b.trail : shot.goal !== undefined ? 'g' + shot.goal : ''; if (id !== this.shown) { if (b) { this.ball.dress(ballOf(b.n)); this.trail.clear(); if (b.trail !== undefined) this.trail.dress(trailOf(b.trail)); } else if (this.shown[0] === 'b') this.ball.dress(ballOf(Number(this.cast.player.look?.ball ?? 0))); if (shot.goal !== undefined) { const f = goalOf(shot.goal); this.paper.colours(f?.c ?? [...teamColours(this.cast.player.look ?? shot.acts[0]?.look), '#f3f6fa'], f?.shape); this.act0.paper = now; } this.shown = id; this.trailOf = ''; }
    if (b) { const t = now / 1000, run = b.trail !== undefined && !still, x = run ? b.x + Math.cos(t * 4.4) * .60 : b.x, y = run ? b.y + Math.sin(t * 4.4) * .58 : b.y + (still || b.rest ? 0 : Math.sin(t * 1.7) * .02); this.ball.mesh.visible = this.ball.line.visible = true; this.ball.update(x, y, b.r, still || b.rest ? .6 : t * (run ? 7 : .8), run ? 0 : 2, 0, 0); this.ball.mesh.position.z = this.ball.line.position.z = run ? -.42 : 0; if (b.rest) this.shade3.ball.set(x, 0, 0, .55); if (run) { this.trail.update(x, y, b.r * 1.5, 9, 0, now, 520); this.trail.mesh.position.z = -.42; } }
    this.paper.update(shot.goal !== undefined && !still ? ((now - (this.act0.paper ?? now)) / 1000) % 3.4 : -1, this.lens.view2.left, this.lens.view2.right);
  }
  // Menus: the same athletes in the same arena, seen by a still camera.
  menu(now: number, shot: Shot, still = false) {
    const dt = clamp((now - this.last) / 1000, 0, .05); this.last = now; const aspect = this.size(), H = BODIES.B.height;
    // An upright phone: one athlete stands in the upper half, free of the buttons; two come closer together and the picture opens a little.
    if (aspect < .9 && shot.acts.length === 1 && !shot.cut && !still) { const H2 = shot.height * 1.9; shot = { ...shot, height: H2, shift: 0, cy: shot.cy - H2 * .165 }; }
    if (aspect < .8 && shot.acts.length > 1) shot = { ...shot, height: shot.height * 1.5, acts: shot.acts.map(a => ({ ...a, x: a.x * .55 })) };
    this.arena.turn(0, 0); this.lamps.yaw = 0; this.lens.look(shot.cx + (shot.shift ?? 0) * shot.height * aspect, shot.cy, shot.height * aspect, aspect, shot.eye?.y ?? 1.3, shot.eye?.far, shot.eye?.plane, shot.eye?.side); this.lamps.lift = 1; light.power.value = (shot.arena ? this.arena.mood : ROOM_MOOD).power * (shot.key ?? 1); this.room.glow.value = shot.glow ?? 1; light.line.value = .0026 + 1.1 / (this.canvas.height / shot.height * H / PX);
    const place = shot.arena ?? false, tint = shot.tint ?? CALM; this.setting(place, shot.cut); calm.value = 0; motion.value = still ? 0 : 1; this.room.update(still ? 9 : dt, shot.cx, tint, (shot.wall ?? this.wall) - (aspect < .9 && !this.wall && shot.acts.length < 2 ? .16 : 0), still, shot.height * aspect / 2 * (shot.eye ? (shot.eye.far + (shot.eye.plane ?? 0) + 9) / shot.eye.far / 1.53 : 1));
    this.veil.visible = false; this.twin.mesh.visible = this.twin.line.visible = false; this.arena.sign.value = .12; this.ball.mesh.visible = this.ball.line.visible = this.trail.mesh.visible = this.shade3.ball.mesh.visible = false; this.arena.party.value *= Math.exp(-dt * 2); this.sample(shot, now, still); this.arena.platforms([]); this.shade(0); if (!place && !shot.cut) this.lamps.wash(this.room.tint.value as Color); this.pen.setTransform(1, 0, 0, 1, 0, 0); this.pen.clearRect(0, 0, this.over.width, this.over.height); this.travel += dt * (shot.acts[0]?.speed ?? 4.6) * 60;
    for (const s of SIDES) {
      const a = shot.acts.find(x => x.side === s); this.cast[s].root.visible = !!a; this.god[s].group.visible = false; if (!a) { this.auras[s].mesh.visible = false; this.ribbons[s].hide(); this.shade3[s].mesh.visible = false; continue; } this.dress(s, a.look, !this.forced);
      const act = a.act ?? 'parado', id = s + act; if (!(id in this.act0)) { for (const k of Object.keys(this.act0)) if (k.startsWith(s)) delete this.act0[k]; this.act0[id] = now; } const t = (now - this.act0[id]) / 1000, face = a.x > shot.cx ? -1 : 1;
      let st: Partial<State> = {}; if (act === 'corrida') st = { vx: a.speed ?? 4.6 }; if (act === 'chute') { const f = (t * 60) % 64; st = { frame: f < 18 ? f : 0 }; } if (act.startsWith('chute_') || a.at !== undefined && act === 'chute') { st = { frame: Math.min(17, a.at ?? (t * 60) % 64), grounded: act !== 'chute_ar' }; if (st.frame! >= 17) st.frame = 0; this.cast[s].anim.kickStyle(act); }
      const force = !act.startsWith('chute') && act !== 'corrida' && act !== 'pulo' && CLIPS[act] || act === 'festa_escolhida' ? { id: act, t: a.at ?? t } : undefined;
      if (act === 'pulo') { const up = (t * 60) % 84 - 10; if (up > 0 && up < 58) st = { grounded: false, vy: -6.43 + .22 * up, y: -(6.43 * up - .11 * up * up) * .6 }; }
      const base: State = { x: act === 'corrida' ? this.travel : a.x * PX + WIDTH / 2, vx: 0, vy: 0, frame: 0, grounded: true, facing: act === 'corrida' ? 1 : face, celebrate: 0, scale: BODIES.B.scale, width: 0, height: H, ...st, y: GROUND - H + (st.y ?? 0) };
      const eye = this.lens.position.clone(); if (act === 'corrida') eye.x = wx(base.x); this.cast[s].update(base, { now, dt, camera: eye, still, since: t, force, mood: a.mood });
      this.cast[s].root.position.x = a.x; if (a.z !== undefined) this.cast[s].root.position.z = a.z; this.cast[s].root.rotation.y += (a.turn ?? 0) + (force || act === 'parado' ? (a.yaw ?? -.1) * face : 0); if (a.face !== undefined) this.cast[s].root.rotation.y = a.face; this.cast[s].root.updateMatrixWorld(true); this.trim(s, a.x, wy(base.y + H), 0, H / PX, dt, now, still); this.auras[s].update(shot.cut ? null : auraOf(this.cast[s].look ?? a.look), a.x, wy(base.y + H), H / PX, 1); if (shot.cut) this.shade3[s].mesh.visible = false;
      if (full(a.look) || a.look.hat === DEUS.hat) this.god[s].update(dt, act === 'chute', base.frame, a.x, 0, H / PX, base.facing, now);
    }
    this.fx.menu(dt); this.arena.live('calma', 0, 1, dt, now); this.dust.update(dt); for (const s of SIDES) this.arena.goals[s].step(dt); this.lamps.update([this.scene, this.wings]); this.film.render();
  }
}
