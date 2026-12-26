// Chooses and mixes clips from what the athlete is doing. It never delays a command: the physics already moved.
// Order of layers: ground or air, reactions, kick, celebration. Feet that carry weight are locked to the pitch.
import { AHEAD, ANK, BALL, BASE_CLIPS, CLIPS, DUTY, HALF, HEEL, I, SPLAY, STANCE, STRIDE, clamp, kickWeight, nodWeight, lerp, mix, runFoot, sample, smooth, SIZE, type Body, type Mood } from './clips.ts';
import type { Foot, Side } from './pose.ts';

export interface State { x: number; y: number; vx: number; vy: number; frame: number; grounded: boolean; facing: number; celebrate: number; scale: number; width: number; height: number; ground?: number; hit?: boolean; edge?: number; nod?: number; nodKind?: string; tilt?: number; low?: number; down?: number }
export interface Around { dt: number; time: number; unit: number; ball?: { dx: number; dy: number; vy: number }; counting?: boolean; since?: number; tired?: number; still?: boolean; push?: number; force?: { id: string; t: number }; party?: string; ended?: 'win' | 'loss' | 'tie' | null }
interface Lock { x: number; z: number; at: { x: number; z: number }; res: { x: number; z: number }; fresh: boolean; p0: number; dir: { x: number; z: number }; was: { x: number; z: number }; mode: 'plant' | 'step' | 'free' | 'cycle'; from: { x: number; z: number; up: number }; p: number }
const HIP = .066, scratch = new Float64Array(SIZE), RAD = Math.PI / 180;
const LEGS_FREE = new Set(['cabeca_pe', 'pegar', 'ativar', 'sofrer', 'bloqueio', 'defesa', 'desequilibrio', 'quase', 'provocando']);

export class Animator {
  body: Body = Float64Array.from(STANCE); private shown: Body = Float64Array.from(STANCE); feet: Record<Side, Foot> = { L: { fwd: 0, lat: HIP, up: 0, toe: 0 }, R: { fwd: 0, lat: -HIP, up: 0, toe: 0 } }; planted: Record<Side, boolean> = { L: true, R: true };
  near: Side = 'R'; w = 0; butt = 0; yaw = 0; gait = 0; mood: Mood = 'foco'; run = 0; showing = 'parado';
  private locks: Record<Side, Lock>; private lastX = NaN; private lastGround = 0; private lastFace = 0; private airT = 0; private wasAir = false; private fall = 0; private land = { t: 9, hard: false }; private start = 9; private brake = 9; private turn = 9; private back = 0; private moving = false;
  private cueId = ''; private cueT = 0; private style = 'chute'; private styleW: Record<string, number> = {}; private prep = 0; private look = 0; private weary = 0; private after = 99; private last = 'chute'; private edge = 0; private pushed = 0; private idle = 0; private first = false;
  constructor() { const l = (): Lock => ({ x: 0, z: 0, at: { x: 0, z: 0 }, res: { x: 0, z: 0 }, fresh: false, p0: 0, dir: { x: 0, z: 0 }, was: { x: 0, z: 0 }, mode: 'free', from: { x: 0, z: 0, up: 0 }, p: 1 }); this.locks = { L: l(), R: l() }; }
  // A reaction asked by an event of the match.
  cue(id: string) { if (!CLIPS[id]) return; this.cueId = id; this.cueT = 0; }
  kickStyle(id: string) { this.style = id; }

  update(s: State, a: Around) {
    const { dt, unit: U } = a, cx = s.x + s.width / 2, ground = s.ground ?? 0, ride = Math.abs(ground - this.lastGround) < 4 ? ground - this.lastGround : 0, dx = cx - this.lastX - ride, jumped = !(Math.abs(dx) < 60), f = a.force, party = s.celebrate > 0, sad = s.celebrate < 0;
    if (jumped) { this.yaw = s.facing * 62; this.run = 0; this.moving = false; this.locks.L.mode = this.locks.R.mode = 'free'; this.cueId = ''; }
    const near = this.near = s.facing > 0 ? 'R' : 'L', far: Side = near === 'L' ? 'R' : 'L', dives = !f && s.nodKind === 'peixinho', moving = s.grounded && Math.abs(s.vx) > .12 && !a.counting && !f && !dives, dir = Math.sign(s.vx) * s.facing || 1;
    // ---- Timers of the moment
    if (moving && !this.moving) { this.start = 0; this.alignGait(far); } if (!moving && this.moving && s.grounded) this.brake = 0; if (this.lastFace && s.facing !== this.lastFace && !jumped) { this.turn = 0; this.swap(); }
    this.moving = moving; this.lastFace = s.facing; this.start += dt; this.brake += dt; this.turn += dt; this.idle = moving || !s.grounded || s.frame ? 0 : this.idle + dt;
    if (!s.grounded) { this.airT = this.wasAir ? this.airT + dt : 0; this.fall = s.vy; } else if (this.wasAir) this.land = { t: 0, hard: this.fall > 6.2 }; else this.land.t += dt; this.wasAir = !s.grounded;
    const go = (v: number, to: number, rate: number) => v + clamp(to - v, -dt / rate, dt / rate);
    this.run = go(this.run, moving ? 1 : 0, .09); this.back = go(this.back, moving && dir < 0 ? 1 : 0, .12); this.weary = go(this.weary, a.tired && !moving && s.grounded ? 1 : 0, .5); this.edge = go(this.edge, s.edge && this.idle > .1 ? 1 : 0, .18); this.pushed = go(this.pushed, a.push ? 1 : 0, .10);
    const bl = a.ball, high = bl ? smooth(60, 190, bl.dy) * (1 - smooth(260, 420, Math.abs(bl.dx))) : 0; this.look = go(this.look, moving ? 0 : high, .25); this.prep = go(this.prep, bl && !s.frame && bl.vy > .4 && bl.dy > 6 && bl.dy < 78 && Math.abs(bl.dx) < 40 ? 1 : 0, .07);
    const t = a.still ? 0 : a.time, b = this.body; this.showing = moving ? dir < 0 ? 'costas' : 'corrida' : 'parado';

    // ---- Ground
    b.set(sample(CLIPS.parado, t)); if (this.weary) mix(b, sample(CLIPS.cansado, t), this.weary * (1 - this.look)); if (this.look) mix(b, sample(CLIPS.olhar, t), this.look * .9); if (this.edge) mix(b, sample(CLIPS.beira, t), this.edge);
    if (jumped || Math.abs(dx) > 60) { /* first frame */ } else if (moving) this.gait += dx * s.facing / 100 / (STRIDE * U);
    const r = this.run;
    if (r > 0) {
      const c = sample(CLIPS.corrida, this.gait, scratch); if (this.back) { const k = sample(CLIPS.costas, 0, new Float64Array(SIZE)), v = this.back; for (const i of [I.lean, I.head, I.drop]) c[i] = lerp(c[i], k[i], v); for (const i of [I.hip, I.chest, I.an, I.af]) c[i] *= 1 - v * .45; for (const i of [I.an + 2, I.af + 2]) c[i] += 14 * v; }
      if (this.start < .3) { const k = sample(CLIPS.arranque, this.start, new Float64Array(SIZE)), v = (1 - smooth(.1, .3, this.start)) * (1 - this.back); c[I.lean] = lerp(c[I.lean], k[I.lean], v); c[I.head] = lerp(c[I.head], k[I.head], v); if (v > .4 && moving) this.showing = 'arranque'; }
      mix(b, c, r);
    }
    if (!moving && this.brake < .44 && s.grounded) { mix(b, sample(CLIPS.freada, this.brake), 1 - smooth(.18, .44, this.brake)); if (this.brake < .3) this.showing = 'freada'; }
    if (this.turn < .26 && s.grounded) { const v = .8 * (1 - smooth(.1, .26, this.turn)); mix(b, sample(CLIPS.giro, this.turn), v, v * .3); if (this.turn < .14) this.showing = 'giro'; }
    if (this.pushed) { mix(b, sample(CLIPS.empurrado, t), this.pushed, this.pushed * (1 - r)); if (this.pushed > .5) this.showing = 'empurrado'; }
    // ---- Air
    if (!s.grounded) {
      const v = (clamp(s.vy / 6.43, -1, 1) + 1) / 2, k = smooth(0, .07, this.airT); const air = Float64Array.from(sample(CLIPS.salto, v)); mix(air, sample(CLIPS.salto_correndo, v), (.34 + .56 * smooth(1, 3.6, Math.abs(s.vx))) * (s.vx * s.facing < -1 ? .4 : 1)); mix(b, air, k);
      this.showing = this.airT < .1 && s.vy < 0 ? 'impulso' : s.vy < 0 ? 'subida' : 'queda';
    } else if (this.land.t < .4 && !a.still) { const c = CLIPS[this.land.hard ? 'pouso_pesado' : 'pouso_leve'], v = 1 - smooth(c.time * .5, c.time, this.land.t); if (v) { const k = sample(c, this.land.t); mix(b, k, v * (1 - r * .6), 0); b[I.drop] = lerp(b[I.drop], k[I.drop] * (1 - r * .45), v); if (!moving) this.showing = c.id; } }
    if (this.prep && !party) mix(b, sample(CLIPS.cabeca_prep, 0), this.prep, 0);
    // ---- Reactions. Moving legs keep running.
    let mood: Mood = this.weary > .5 ? 'dor' : this.pushed > .5 ? 'esforco' : this.edge > .5 ? 'susto' : this.prep > .4 ? 'esforco' : 'foco';
    if (this.cueId) {
      const c = CLIPS[this.cueId]; this.cueT += dt; const v = smooth(0, .05, this.cueT + .02) * (1 - smooth(c.time * .72, c.time, this.cueT));
      if (this.cueT >= c.time) this.cueId = ''; else { const airy = c.id === 'cabeca_ar'; mix(b, sample(c, this.cueT), v, airy ? (s.grounded ? 0 : v) : LEGS_FREE.has(c.id) ? v * (1 - r) * (s.grounded ? 1 : 0) : v * (1 - r)); if (v > .4) { this.showing = c.id; mood = c.mood ?? mood; } }
    }
    // ---- Header. The step of the physics is the step of the clip, so the forehead is where the rules say.
    this.butt = f || dives ? 0 : nodWeight(s.nodKind ? s.nod ?? 0 : 0);
    if (dives) { const lie = smooth(0, 1, s.tilt ?? 0), n = s.nod ?? 0; mix(b, sample(CLIPS.peixinho, s.down ? 46 - s.down : Math.min(19, n)), smooth(0, 2, n)); b[I.dive] = 80 * lie; b[I.lift] = -.375 * (s.low ?? 0) * lie; this.showing = 'peixinho'; mood = s.down ? 'dor' : 'raiva'; this.cueId = ''; }
    else if (this.butt) { const c = CLIPS[s.nodKind === 'ar' ? 'testada_ar' : 'testada_pe']; mix(b, sample(c, s.nod!), this.butt, s.grounded ? this.butt * (1 - r) : this.butt); if (s.grounded) b[I.dive] = 0; this.showing = c.id; if (s.nod! < 13) mood = c.mood ?? 'esforco'; }
    // ---- Kick. The body follows the kind of kick, the foot follows the physics.
    this.w = f ? 0 : kickWeight(s.frame);
    if (this.w) {
      let sum = 0; for (const id of new Set([...Object.keys(this.styleW), this.style])) { const v = this.styleW[id] = go(this.styleW[id] ?? (s.frame < 2.5 && id === this.style ? 1 : 0), id === this.style ? 1 : 0, .06); sum += v; if (!v) delete this.styleW[id]; }
      const k = new Float64Array(SIZE); for (const [id, v] of Object.entries(this.styleW)) { const c = sample(CLIPS[id] ?? CLIPS.chute, s.frame); for (let i = 0; i < SIZE; i++) k[i] += c[i] * v / (sum || 1); }
      mix(b, k, this.w, s.grounded ? this.w : 0); b[I.hip] = k[I.hip] * this.w + b[I.hip] * (1 - this.w); if (!s.grounded) b[I.drop] = 0; this.showing = this.style; if (s.frame < 11) mood = CLIPS[this.style]?.mood ?? 'esforco';
      this.after = 17; this.last = this.style;
    } else {
      // The body goes on with the kick after the leg has done its work, unless something else is asked of it.
      this.styleW = {}; const c = CLIPS[this.last]; if (c?.captured && this.after < 46 && !f) { this.after += dt * 60; mix(b, sample(c, this.after), (1 - smooth(19, 46, this.after)) * (1 - r) * (s.grounded ? 1 : 0), 0); }
    }
    // ---- Goal, start and end of a match
    const since = a.since ?? 1, whole = (id: string, at: number, v: number) => { const c = CLIPS[id]; mix(b, sample(c, at), v); this.showing = id; mood = c.mood ?? mood; };
    if (a.counting && !f && this.first) whole('entrada', a.still ? 2.4 : since, 1);
    if (party) { const id = a.party && CLIPS['festa_' + a.party] && s.grounded ? 'festa_' + a.party : 'festa'; whole(id, a.still ? .3 : id === 'festa' ? since : Math.max(0, since - .12), smooth(0, .16, since)); }
    if (sad) whole(a.ended === 'loss' ? 'derrota' : 'lamento', a.still ? 1 : since, smooth(0, .3, since));
    if (f) { const id = f.id === 'festa_escolhida' ? 'festa_' + (a.party || 'aviao') : f.id, c = CLIPS[id]; if (c) { b.set(sample(c, c.group === 'Chute' || id === 'chute_poder' ? f.t : c.loop ? f.t : Math.min(f.t, c.time))); this.showing = id; mood = c.mood ?? 'foco'; } }
    this.mood = mood;
    // Last filter: joints have a top speed, so no change of plan looks like a cut.
    if (jumped || f) this.shown.set(b); else { const fast = (this.w || this.butt || dives) && this.turn > .16, e = 1 - Math.exp(-dt / (fast ? .012 : this.turn < .16 ? .036 : party ? .030 : .026)), top = (fast ? 2600 : 1500) * dt; for (let i = 0; i < SIZE; i++) { const d = (b[i] - this.shown[i]) * e; this.shown[i] += i === I.dive ? d / e : Math.abs(d) > top ? Math.sign(d) * top : d; } b.set(this.shown); }

    // ---- A turn passes through the front, so the player sees the face and not a mirror flip.
    const aim = f ? s.facing * 40 : party ? s.facing * 18 + b[I.spin] : sad ? s.facing * 30 : s.facing * lerp(lerp(62, 77, r), 82, Math.max(this.w, this.butt, dives ? 1 : 0)); this.yaw += (aim - this.yaw) * (1 - Math.exp(-dt * (party || sad ? 9 : 20)));
    this.footing(s, a, cx - ground, near, far, moving, r, party || sad || !!f || !!(a.counting && this.first)); this.lastX = cx; this.lastGround = ground;
  }
  // Facing the other way: near and far trade places. The figure on the screen must not notice.
  private swap() {
    const o = this.shown; for (let i = 0; i < 4; i++) { [o[I.an + i], o[I.af + i]] = [o[I.af + i], o[I.an + i]]; [o[I.fn + i], o[I.ff + i]] = [o[I.ff + i], o[I.fn + i]]; } for (const i of [I.hip, I.chest, I.roll, I.turn, I.tilt, I.bend, I.side]) o[i] *= -1; [o[I.kn], o[I.kf]] = [o[I.kf], o[I.kn]];
    // The foot on the ground keeps its place: its phase is mirrored, and it now belongs to the other role.
    const u = ((this.gait % 1) + 1) % 1, v = (u + .5) % 1; const m = DUTY * (1 + AHEAD / HALF), at = (p: number) => clamp(m - p, 0, DUTY * .999); if (u < DUTY) this.gait = at(u) - .5; else if (v < DUTY) this.gait = at(v); else this.gait = -u;
    this.locks.L.fresh = this.locks.R.fresh = true;
  }
  setFirst(on: boolean) { this.first = on; }
  // The run starts on the foot that is already ahead, so the standing foot never skates.
  private alignGait(far: Side) { let best = 0, cost = 1e9; const ahead = this.feet[far].fwd * Math.abs(Math.sin(this.yaw * RAD)); for (let i = 0; i <= 20; i++) { const g = i / 20 * DUTY, d = Math.abs(runFoot(g).fwd - ahead); if (d < cost) { cost = d; best = g; } } this.gait = best - .5; }

  private footing(s: State, a: Around, cx: number, near: Side, far: Side, moving: boolean, r: number, show: boolean) {
    const b = this.body, U = a.unit, yaw = this.yaw * RAD, sn = Math.sin(yaw), co = Math.cos(yaw), X = cx / 100;
    const toWorld = (fwd: number, lat: number) => ({ x: X + U * (fwd * sn + lat * co), z: U * (fwd * co - lat * sn) }), toModel = (x: number, z: number) => { const dx = (x - X) / U, dz = z / U; return { fwd: dx * sn + dz * co, lat: dx * co - dz * sn }; };
    for (const side of [far, near]) {
      const k = side === 'L' ? 1 : -1, at = side === near ? I.fn : I.ff, L = this.locks[side], pose = { fwd: b[at], lat: k * (HIP + b[I.spread] + b[at + 3]), up: b[at + 1], toe: b[at + 2] }, o = this.feet[side], held = this.planted[side]; this.planted[side] = false;
      if (!s.grounded) { const v = show ? 1 : .45; o.fwd = lerp(o.fwd, pose.fwd, v); o.lat = lerp(o.lat, pose.lat, v); o.up = lerp(o.up, pose.up, v); o.toe = lerp(o.toe, pose.toe, v); L.mode = 'free'; L.at = toWorld(o.fwd, o.lat); continue; }
      const kicking = this.w > 0 && !show;
      if (moving && !kicking) {
        // The cycle runs along the pitch, whatever the turn of the body: forward steps plus the sideways share.
        const c = runFoot(side === near ? this.gait : this.gait + .5), path = c.fwd * s.facing, wide = k * (HIP - .012), ref = s.facing * 77 * RAD, plant = c.up < .001 || ((this.gait + (side === near ? 0 : .5)) % 1 + 1) % 1 < DUTY;
        const v = { ...toModel(X + U * (path + wide * Math.cos(ref)), -U * wide * Math.sin(ref)), up: c.up, toe: c.toe }; const y = yaw + k * SPLAY * RAD, d = { x: Math.sin(y), z: Math.cos(y) }; const shift = L.p0 !== c.p || L.mode !== 'cycle' || L.fresh; if (shift) L.dir = L.was;
        const w = toWorld(v.fwd, v.lat); w.x += U * (c.p * L.dir.x + (c.roll - c.p) * d.x); w.z += U * (c.p * L.dir.z + (c.roll - c.p) * d.z);
        // What the foot carries over stays while it bears weight and fades in the swing. The point on the ground is the same before and after.
        if (shift) {
          const q = o.toe > 3 ? BALL : o.toe < -3 ? HEEL : c.p, arm = (toe: number) => plant && held ? U * (q * Math.cos(toe * RAD) - ANK * Math.sin(toe * RAD)) : 0, A = arm(o.toe), B = arm(c.toe);
          if (L.mode !== 'cycle' || L.fresh || plant) L.res = { x: L.at.x + A * L.was.x - w.x - B * d.x, z: L.at.z + A * L.was.z - w.z - B * d.z }; L.p0 = c.p; L.mode = 'cycle'; L.fresh = false;
        }
        const strain = plant && Math.hypot(L.res.x, L.res.z) > .218 * U; if (!plant || strain) { const q = Math.exp(-a.dt / .045); L.res.x *= q; L.res.z *= q; } 
        // A foot that stays too far behind lets go of the ground.
        const m = toModel(w.x + L.res.x, w.z + L.res.z), loose = strain, e = loose ? .5 : plant && o.up < .02 ? 1 : smooth(0, .8, r); if (loose) v.up += .035; o.fwd = m.fwd; o.lat = m.lat; o.up = lerp(o.up, v.up, e); o.toe = lerp(o.toe, v.toe, e); this.planted[side] = plant && e === 1 && !loose; L.at = toWorld(o.fwd, o.lat); L.was = d; continue;
      }
      if (kicking && side === near) { L.mode = 'free'; o.fwd = lerp(o.fwd, pose.fwd, .5); o.lat = pose.lat; o.up = pose.up; o.toe = pose.toe; L.at = toWorld(o.fwd, o.lat); continue; } // the contact rules this foot
      if (pose.up > .004 || Math.abs(b[I.dive]) > 1 || Math.abs(b[I.lift]) > .002) { const v = show ? clamp(a.dt / .03) : 1; o.fwd = lerp(o.fwd, pose.fwd, v); o.lat = lerp(o.lat, pose.lat, v); o.up = lerp(o.up, pose.up, v); o.toe = lerp(o.toe, pose.toe, v); L.mode = 'free'; L.at = toWorld(o.fwd, o.lat); continue; }
      // Standing: the sole keeps its place on the ground until it has to step.
      const want = toWorld(pose.fwd, pose.lat); if (L.mode === 'free' || L.mode === 'cycle') { const w = L.mode === 'cycle' ? L.at : toWorld(o.fwd, o.lat); L.from = { x: w.x, z: w.z, up: o.up }; L.mode = 'step'; L.p = o.up < .002 && Math.hypot(w.x - want.x, w.z - want.z) < .05 * U ? 1 : 0; L.x = L.p ? w.x : want.x; L.z = L.p ? w.z : want.z; if (L.p) L.mode = 'plant'; }
      const far2 = Math.hypot(want.x - L.x, want.z - L.z) / U, limit = kicking ? .20 : .055, other = this.locks[side === 'L' ? 'R' : 'L'];
      if (L.mode === 'plant' && far2 > limit && (other.mode !== 'step' || far2 > .14)) { L.mode = 'step'; L.p = 0; L.from = { x: L.x, z: L.z, up: 0 }; }
      if (L.mode === 'step') { L.p = Math.min(1, L.p + a.dt / (kicking ? .07 : .12)); L.x = want.x; L.z = want.z; const e = smooth(0, 1, L.p), m = toModel(lerp(L.from.x, want.x, e), lerp(L.from.z, want.z, e)); o.fwd = m.fwd; o.lat = m.lat; o.up = L.from.up * (1 - e) + .034 * Math.sin(Math.PI * L.p); o.toe = lerp(o.toe, pose.toe, .4) + 8 * Math.sin(Math.PI * L.p); if (L.p >= 1) { L.mode = 'plant'; o.up = 0; } }
      if (L.mode === 'plant') { const q = o.toe > 2 ? BALL : o.toe < -2 ? HEEL : 0, toe = lerp(o.toe, pose.toe, .5), arm = (t: number) => q ? U * (q * Math.cos(t * RAD) - ANK * Math.sin(t * RAD)) : 0, y = yaw + k * SPLAY * RAD, A = arm(o.toe), B = arm(toe); L.x += A * L.was.x - B * Math.sin(y); L.z += A * L.was.z - B * Math.cos(y); const m = toModel(L.x, L.z); o.fwd = m.fwd; o.lat = m.lat; o.up = pose.up; o.toe = toe; this.planted[side] = Math.abs(o.toe - pose.toe) < .5; }
      L.at = toWorld(o.fwd, o.lat); L.was = { x: Math.sin(yaw + k * SPLAY * RAD), z: Math.cos(yaw + k * SPLAY * RAD) };
    }
  }
}
export { BASE_CLIPS };
