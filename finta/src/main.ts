// Stage 1 proof: the real match of today, drawn in 3D.
import { Color, GPUTimer, NoToneMapping, RenderPipeline, Scene, Vector3, WebGPURenderer, type Object3D } from 'three/webgpu';
import { float, pass, screenUV, smoothstep, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Look } from './jogo';
import { Arena } from './arena';
import { Athlete, type State } from './atleta';
import { BallView, Confetti, Dust, Eclipse, GodKick, Trail } from './efeitos';
import { GROUND, HEIGHT, Lens, PX, VERSIONS, WIDTH, wx, wy, type Version } from './mundo';
import { light } from './tinta';
import { clamp, lerp, smooth } from './pose';
import { panel, type View } from './painel';

const J = window.Ponte!, query = new URLSearchParams(location.search);
const low = query.get('qualidade') === 'baixa' || (query.get('qualidade') !== 'alta' && matchMedia('(pointer:coarse)').matches);
const wrap = document.querySelector<HTMLElement>('.canvas-wrapper')!, flat = document.getElementById('game-canvas') as HTMLCanvasElement;
const canvas = Object.assign(document.createElement('canvas'), { className: 'prova tresd' }), over = Object.assign(document.createElement('canvas'), { className: 'prova sobre' }), pen = over.getContext('2d')!;
const divider = Object.assign(document.createElement('div'), { id: 'divisor' }), studio = Object.assign(document.createElement('div'), { id: 'estudio' });
wrap.prepend(canvas, over); wrap.append(divider); studio.innerHTML = '<p>Arraste para girar</p>'; document.body.append(studio);

const renderer = new WebGPURenderer({ canvas, antialias: true, forceWebGL: query.has('webgl') });
renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = !low;
await renderer.init();
const api = (renderer.backend as any).isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
const scene = new Scene(), lens = new Lens(); scene.background = new Color('#070c1c');
const arena = new Arena({ crowd: low ? .5 : 1, shadow: low ? 0 : 2048 }); scene.add(arena.group);
const model: Object3D = (await new GLTFLoader().loadAsync('/assets/atleta.glb')).scene;
const me = new Athlete(model, J, 0), foe = new Athlete(model, J, 1.7), cast = { player: me, bot: foe };
const ball = new BallView(), trail = new Trail(), dust = new Dust(), paper = new Confetti(), dark = new Eclipse(), god = { player: new GodKick(), bot: new GodKick() };
const live = [ball.mesh, ball.line, trail.mesh, dust.mesh, paper.mesh, dark.mesh, god.player.group, god.bot.group];
scene.add(me.root, foe.root, ...live);

const film = new RenderPipeline(renderer), shot = pass(scene, lens), image: any = shot.getTextureNode('output'), d: any = screenUV.sub(.5).mul(1.0), vignette: any = float(1).sub(smoothstep(.34, .86, d.length()).mul(.52));
film.outputNode = vec4((low ? image : image.add(bloom(image, .42, .35, 1.0))).rgb.mul(vignette), 1);

// ---- state of the proof
let view: View = 'novo', version: Version = VERSIONS.B, split = .5, dressed = { player: '', bot: '' }, wear: 'craque' | 'deus' = 'craque', own: Look | null = null, last = performance.now(), scoredAt = 0, was = { scored: false, hit: { player: false, bot: false }, air: { player: false, bot: false }, vy: 0, step: { player: 0, bot: 0 } };
const ui = panel(choose);
function choose(group: string, value: string) {
  if (group === 'ver') view = value as View;
  if (group === 'corpo') body(VERSIONS[value as Version['id']]);
  if (group === 'visual') wear = value as typeof wear;
  if (group === 'acao') { act = value; actAt = performance.now(); }
  if (group === 'ritmo') pace = Number(value);
  if (group === 'perto') { close(!document.body.classList.contains('estudio')); return; }
  ui.set(group, value); layout();
}
function layout() {
  flat.style.clipPath = view === 'novo' ? 'inset(0 100% 0 0)' : view === 'hoje' ? '' : `inset(0 ${(1 - split) * 100}% 0 0)`;
  divider.style.display = view === 'dividir' ? 'block' : 'none'; divider.style.left = split * 100 + '%';
  canvas.style.visibility = over.style.visibility = view === 'hoje' ? 'hidden' : '';
}
divider.onpointerdown = e => { divider.setPointerCapture(e.pointerId); divider.onpointermove = m => { const r = wrap.getBoundingClientRect(); split = clamp((m.clientX - r.left) / r.width, .04, .96); layout(); }; divider.onpointerup = () => { divider.onpointermove = null; }; };
// The physics box follows the proportion, so head and foot meet the ball where they are drawn.
function body(v: Version) {
  version = v; Object.assign(J.BODY, v.body);
  for (const side of ['player', 'bot'] as const) { const c = J.state[side]; c.y += c.height - v.height; c.height = v.height; c.scale = v.body.scale; if (J.before[side].y !== undefined) J.before[side].y = c.y; cast[side].setVersion(v); }
}
J.lift = side => version.height * (cast[side].look?.hat === 13 ? .36 : .13);

function dress() {
  const p = J.state.player, god = p.look?.hat === J.DEUS.hat && p.look?.clothes === J.DEUS.clothes;
  if (!p.look) return;
  if (wear === 'deus' && !god) { own = p.look; p.look = { ...p.look, ...J.DEUS, eyes: 0 } as Look; }
  if (wear === 'craque' && god && own) { p.look = own; own = null; }
  for (const side of ['player', 'bot'] as const) { const k = JSON.stringify(J.state[side].look); if (k !== dressed[side]) { dressed[side] = k; cast[side].dress(J.state[side].look); } }
}
function size(el: HTMLElement, cap = 2) {
  const forced = Number(query.get('px')) || 0, w = forced || Math.max(320, Math.round(el.clientWidth * Math.min(devicePixelRatio, low ? 1.25 : cap))), box = el === studio ? el.clientHeight / el.clientWidth : HEIGHT / WIDTH, h = Math.round(w * box);
  if (canvas.width !== w || canvas.height !== h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); } return w;
}

const colourOf = (look: Look): [string, string] => { const k = J.Kit.palette[look.clothes] ?? J.Kit.palette[0]; return look.clothes === 14 ? ['#f2c55c', '#45ffe1'] : look.clothes === 13 ? ['#45ffe1', '#101828'] : [k[0], k[1]]; };
const eye = new Vector3(); let shake = 0;
function draw() {
  const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
  const s = J.state, still = J.still;
  if (view === 'hoje') { J.paint2d(); return; }
  if (view === 'dividir') J.paint2d(); else J.moveCamera();
  if (!s.player.look || !s.bot.look) return;
  dress(); const w = size(wrap);
  shake = J.shake > 0 && !still ? 1 : shake * Math.exp(-dt * 7);
  const v = J.Camera.view; lens.frame(v.zoom, v.left, Math.sin(now * .071) * .045 * shake, Math.sin(now * .093) * .035 * shake); eye.copy(lens.position); light.line.value = .0030 + 1.15 / (version.height * v.zoom * w / WIDTH);

  // Ball, between two physics steps.
  const b = s.ball, p = J.before.ball, k = J.blend, far = Math.hypot((p.x ?? b.x) - b.x, (p.y ?? b.y) - b.y) > 60, bx = far ? b.x : lerp(p.x ?? b.x, b.x, k), by = far ? b.y : lerp(p.y ?? b.y, b.y, k), speed = Math.hypot(b.vx, b.vy), comet = clamp((b.comet ?? 0) / 20), r = b.radius / PX;
  ball.update(wx(bx), wy(by), r, b.angle ?? 0, b.vy, comet, J.Powers.state.freeze && !still ? 1 : 0); trail.update(wx(bx), wy(by), r, speed, b.comet ?? 0, now);

  const since = J.scored ? J.goalAge : 0; let eclipse = 0;
  for (const side of ['player', 'bot'] as const) {
    const c = s[side], a = cast[side], st = Athlete.read(J, side); a.root.visible = side === 'player' || !s.training;
    a.update(st, { now, dt, camera: eye, ball: { x: bx, y: by }, counting: J.counting, still, since });
    const x = wx(st.x + st.width / 2), y = wy(st.y + st.height), tall = st.height / PX, full = c.look.hat === 13;
    if (c.hit && !was.hit[side] && c.isKicking) { if (full) god[side].strike(a.instep.x, a.instep.y); dust.puff(a.instep.x, Math.max(0, a.instep.y - .1), full ? 3 : 4, .9); }
    if (!c.isGrounded && !was.air[side]) dust.puff(x, y, 5, 1.1); if (c.isGrounded && was.air[side]) dust.puff(x, y, 6, 1.4);
    if (c.isGrounded && Math.abs(c.vx) > 2.4 && now - was.step[side] > 190) { was.step[side] = now; dust.puff(x - c.facing * .16, y, 1, .7, c.facing); }
    was.hit[side] = !!c.hit; was.air[side] = !c.isGrounded; god[side].update(dt, full && !still, st.frame, x, y, tall, c.facing, now);
    if (c.celebrateTimer > 0 && ['gaze', 'hat', 'clothes', 'shorts', 'shoes', 'hair'].every(id => c.look[id as keyof Look] === J.DEUS[id as keyof Look])) { eclipse = Math.min(1, since / .25, c.celebrateTimer / 20); dark.mesh.position.set(x, y + tall * 1.25, -3.2); arena.eclipseAt.value.set(x, y, 0); }
  }
  dark.power.value = eclipse; dark.mesh.visible = eclipse > .01; arena.eclipse.value = eclipse; light.dim.value = 1 - .68 * eclipse; (light.rimColor.value as Color).set('#bcd9ff').lerp(new Color('#ffd27a').multiplyScalar(2.2), eclipse);
  if (b.vy < -1 && was.vy > 2 && b.y > GROUND - b.radius - 10) dust.puff(wx(bx), 0, 3, .5 + was.vy * .05); was.vy = b.vy;

  if (J.scored && !was.scored) { scoredAt = now; const left = b.x < WIDTH / 2, who = left ? s.bot : s.player, [m, t] = colourOf(who.look); paper.colours([m, t, m, '#f3f6fa']); (arena.partyColor.value as Color).set(m === '#101828' ? t : m); arena.goals[left ? 'player' : 'bot'].hit(wy(by), clamp(speed / 3, 2, 6)); }
  was.scored = J.scored; const party = scoredAt ? (now - scoredAt) / 1000 : 99; arena.party.value = party < 4 ? smooth(0, .25, party) * smooth(4, 2.6, party) : 0; const v2 = lens.view2; paper.update(still ? -1 : party, v2.left, v2.right);
  for (const side of ['player', 'bot'] as const) { const bar = J.Powers.state.bars[side]; arena.goals[side].set(bar, colourOf(s[side].look)[0], Math.abs(bar - 175) > 1 ? '#ffd257' : null); arena.goals[side].step(dt); }
  arena.platforms(J.map.platforms); dust.update(dt); show();

  const ow = Math.min(2240, Math.max(WIDTH, Math.round(wrap.clientWidth * devicePixelRatio))); if (over.width !== ow) { over.width = ow; over.height = Math.round(ow * HEIGHT / WIDTH); } pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, over.width, over.height); J.overlay(pen);
  meter(now, performance.now() - now);
}

// ---- numbers
const laps: number[] = []; let prev = 0, shown = 0, cpu = 0, gpu = 0;
const timer = query.has('medir') ? new GPUTimer(renderer) : null;
function show() { timer?.begin(); film.render(); timer?.end().then(t => { if (t?.delta) gpu += (t.delta - gpu) * (gpu ? .08 : 1); }); }
function meter(now: number, ms: number) {
  if (prev) laps.push(now - prev); prev = now; if (laps.length > 600) laps.shift(); cpu += (ms - cpu) * .05;
  if (now - shown < 500) return; shown = now; const a = laps.slice(-90).sort((x, y) => x - y), i = renderer.info.render as any;
  ui.stats(`${api} ${Math.round(1000 / (a[a.length >> 1] || 16))} qps · ${cpu.toFixed(1)} ms` + (gpu ? ` · placa ${gpu.toFixed(1)} ms` : '') + (query.has('medir') ? ` · ${i.drawCalls} ch ${Math.round(i.triangles / 1000)} mil tri` : ''));
}

// ---- studio: both looks up close, one action at a time, slowed down if asked
let act = 'parado', actAt = 0, pace = 1, spin = 0, drag: number | null = null, clock = 0, loop = 0, lap = 0, travel = 0;
const base: Look = { skin: 0, gaze: 0, shorts: 0, body: 0, hair: 1, hairColor: '#ffd700', eyes: 0, mouth: 1, clothes: 1, shoes: 1, hat: 0 };
function close(on: boolean) {
  document.body.classList.toggle('estudio', on); ui.set('perto', on ? '1' : ''); cancelAnimationFrame(loop);
  if (on) { studio.prepend(canvas); canvas.classList.remove('prova'); canvas.style.visibility = ''; const mine = own ?? J.state.player.look ?? base; me.dress(mine.clothes === 14 ? base : mine); foe.dress({ ...mine, ...J.DEUS, eyes: 0 } as Look); dressed = { player: '', bot: '' }; for (const o of live) o.visible = false; me.root.visible = foe.root.visible = true; actAt = lap = performance.now(); light.dim.value = 1; loop = requestAnimationFrame(portrait); }
  else { wrap.prepend(canvas); canvas.classList.add('prova'); for (const o of live) o.visible = true; layout(); }
}
studio.onpointerdown = e => { drag = e.clientX; studio.setPointerCapture(e.pointerId); }; studio.onpointermove = e => { if (drag !== null) { spin += (e.clientX - drag) * .01; drag = e.clientX; } }; studio.onpointerup = () => { drag = null; };
function scenePose(t: number): Partial<State> & { since?: number } {
  if (act === 'corrida') return { vx: 4.6 };
  if (act === 'pulo') { const n = (t * 60) % 74, up = n - 8; if (up < 0 || up > 58) return {}; const vy = -6.43 + .22 * up; return { grounded: false, vy, y: -(6.43 * up - .11 * up * up) }; }
  if (act === 'chute') { const f = (t * 60) % 52; return { frame: f < 18 ? f : 0 }; }
  if (act === 'festa') return { celebrate: 60, since: t % 3 }; if (act === 'lamento') return { celebrate: -60, since: t };
  return {};
}
let held: number | null = null, room = 0;
function portrait(now: number) {
  if (held !== null) { pose(0, held); loop = requestAnimationFrame(portrait); return; }
  const dt = Math.min(.05, Math.max(0, now - lap) / 1000) * pace; lap = now; clock += dt; pose(dt); loop = requestAnimationFrame(portrait);
}
function pose(dt: number, at?: number) {
  const w = size(studio), ratio = canvas.width / canvas.height, open = room += ((act === 'pulo' ? 1 : 0) - room) * (dt ? Math.min(1, dt * 8) : 0), wide = Math.max(3.1, 1.75 * ratio) * (1 + .42 * open), H = version.height; lens.look(0, .72 + .33 * open, wide, ratio, 1.05); eye.copy(lens.position);
  if (actAt) { clock = 0; actAt = 0; } const t = at ?? clock, p = scenePose(t); if (p.vx) travel += p.vx * dt * 60;
  light.line.value = .0026 + 1.1 / (w / wide * H / PX);
  [me, foe].forEach((a, i) => {
    const x = (i ? 74 : -74) + WIDTH / 2, s: State = { x: travel, y: GROUND - H + (p.y ?? 0), vx: p.vx ?? 0, vy: p.vy ?? 0, frame: p.frame ?? 0, grounded: p.grounded ?? true, facing: 1, celebrate: p.celebrate ?? 0, scale: version.body.scale, width: 0, height: H };
    a.update(s, { now: t * 1000 + 5000, dt, camera: new Vector3(wx(travel), 1.05, 17), since: p.since }); a.root.position.x = wx(x); a.root.rotation.y += spin + (act === 'parado' ? -.75 : 0); a.root.updateMatrixWorld(true);
    const g = i ? god.bot : god.player; g.group.visible = !!i; if (i) { if (p.frame && p.frame >= 5 && (a as any).struck !== true) { g.strike(a.instep.x + 0, a.instep.y); (a as any).struck = true; } if (!p.frame) (a as any).struck = false; g.update(dt, true, p.frame ?? 0, wx(x), wy(GROUND + (p.y ?? 0)), H / PX, 1, t * 1000); }
  });
  film.render();
}

body(version); me.dress(base); foe.dress({ ...base, ...J.DEUS } as Look); for (const [g, v] of [['ver', view], ['corpo', version.id], ['visual', wear], ['acao', act], ['ritmo', '1']]) ui.set(g, v); layout();
lens.frame(1, 0); await renderer.compileAsync(scene, lens); film.render();
J.draw3d = draw;
Object.assign(window, { Prova: { J, renderer, scene, lens, arena, me, foe, god, laps, choose, body: () => version, api, pose: (a: string | null, t = 0, turn = 0) => { if (!a) { held = null; return; } act = a; actAt = 0; spin = turn; for (let i = 30; i >= 0; i--) pose(1 / 60, Math.max(0, t - i / 60)); held = t; }, get gpu() { return gpu; }, get cpu() { return cpu; } } });
if (query.has('perto')) close(true);
