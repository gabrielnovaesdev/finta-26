// The match. No screen, sound, clock or common random: commands in, state and events out.
// The same seed and the same commands always give the same match.
import { BODIES, type Body } from './body.ts';
import { SURFACES, type Feel, type Surface } from './feel.ts';
import { BAR, BOUNCE, Dice, GOAL, GROUND, MAX_BALL, SIDES, W, HIDDEN, clamp, cross, floor, foot, lively, other, travel, type Ball, type Footed, type Platform, type Side } from './field.ts';
import { Powers } from './powers.ts';
import { CLASSIC } from '../data/powers.ts';
import type { Line, Wave } from '../data/arenas.ts';
import { NOD, brow, drive as nodSpeed, kindOf, skull, trunk, type NodKind } from './cabeca.ts';
import { boards, fence, keepOut, roofs, type Box } from './solido.ts';

export const LEFT = 1, RIGHT = 2, JUMP = 4, KICK = 8, HOLD = 16, HEAD = 32; // JUMP, KICK and HEAD are presses, HOLD keeps the jump key down
export interface Char extends Footed {
  vx: number; vy: number; isGrounded: boolean; isKicking: boolean; frame: number; hit: boolean; kickBuffer: number; jumpBuffer: number; grace: number;
  celebrate: number; size: number; heavy: number; rising: boolean; held: boolean; impact: { frame: number; ticks: number } | null; platform: Platform | null;
  nod: number; nodKind: NodKind; nodHit: boolean; nodBuffer: number; nodRest: number; tilt: number; low: number; down: number; // header: step, kind, contact; dive: how far it lies, how close to the ground, steps on it
}
export interface Event { type: string; side: Side | null; x: number; y: number; force: number; what?: string }
export type Phase = 'count' | 'play' | 'goal' | 'over';
export interface Order { vx: number; facing: number; jump: boolean; kick: boolean; head?: boolean } // what a rival asks for in one step
export interface Brain { think(m: Match, side: Side): Order; reset(): void }
export interface Rules { time: number; goals: number; body: Body; platforms: Platform[]; bar: number; deckOf: string[]; powerFirst: number; powerEvery: number; solo: boolean; count: number; feel: Feel | null; surface: string; wind: number; gravity: number; fence: number; wave: Wave | null; line: Line | null; headOnly: boolean; twin: boolean; ballSize: number; loose: boolean }
export const RULES: Rules = { time: 60, goals: 5, body: BODIES.B, platforms: [], bar: BAR, deckOf: CLASSIC, powerFirst: 480, powerEvery: 540, solo: false, count: 240, feel: null, surface: 'quadra', wind: 0, gravity: 1, fence: 0, wave: null, line: null, headOnly: false, twin: false, ballSize: 1, loose: false };
// A scenario (training, challenges) looks at every step and can take a goal for itself.
export interface Scenario { tick?(m: Match): void; step(m: Match): void; touch(m: Match, side: Side, how: string): void; goal(m: Match, scorer: Side): boolean }

export class Match {
  readonly rules: Rules; readonly body: Body; readonly dice: Dice; readonly powers: Powers;
  now = 0; phase: Phase = 'count'; wait: number; clock = 0; timer: number; bar: number;
  score: Record<Side, number> = { player: 0, bot: 0 };
  ball: Ball; player: Char; bot: Char; platforms: Platform[];
  events: Event[] = [];
  brains: Partial<Record<Side, Brain>> = {};
  aim: Partial<Record<Side, { noise: number; random(): number }>> = {}; // rivals correct their kick to a power, with an error
  readonly feel: Feel | null; readonly surface: Surface; gust = 0;
  wave: { phase: 'calma' | 'aviso' | 'onda'; dir: number; t: number } = { phase: 'calma', dir: 0, t: 0 }; private gravity: number;
  scenario: Scenario | null = null; extra: Ball | null = null; private second = false; touched: { side: Side; how: 'head' | 'body' | 'kick' } | null = null;
  random: () => number;

  constructor(rules: Partial<Rules> = {}, seed = 1) {
    this.rules = { ...RULES, ...rules }; this.body = this.rules.body; this.dice = new Dice(seed); this.random = () => this.dice.next();
    this.feel = this.rules.feel; this.surface = SURFACES[this.rules.surface] ?? SURFACES.quadra; this.gust = this.rules.wind;
    this.timer = this.rules.time; this.wait = this.rules.count; this.bar = this.rules.bar;
    this.platforms = this.rules.platforms.map(p => ({ ...p }));
    const char = (): Char => ({ x: 0, y: 0, vx: 0, vy: 0, width: 89, height: this.body.height, scale: this.body.scale, facing: 1, isGrounded: true, isKicking: false, frame: 0, hit: false, kickBuffer: 0, jumpBuffer: 0, grace: 0, celebrate: 0, size: 1, heavy: 0, rising: false, held: false, impact: null, platform: null, nod: 0, nodKind: '', nodHit: false, nodBuffer: 0, nodRest: 0, tilt: 0, low: 0, down: 0 });
    this.player = char(); this.bot = char();
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, radius: this.body.ball * this.rules.ballSize, gravity: .165 * this.rules.gravity, elasticity: .8, angle: 0, spin: 0, ...(this.feel ? { curve: this.feel.curve, wind: this.gust, ...(this.rules.fence ? { fence: this.rules.fence } : {}) } : {}) }; this.gravity = this.ball.gravity;
    if (this.rules.twin) this.extra = { ...this.ball }; this.powers = new Powers(this);
    this.place();
  }
  emit(type: string, side: Side | null, x: number, y: number, force = 1, what?: string) { this.events.push({ type, side, x, y, force: Math.min(1.5, force), what }); }
  get live() { return this.phase === 'play'; }

  place() {
    for (const s of SIDES) Object.assign(this[s], { x: s === 'player' ? 150 : W - 150 - this[s].width, y: GROUND - this[s].height, vx: 0, vy: 0, facing: s === 'player' ? 1 : -1, isKicking: false, frame: 0, kickBuffer: 0, jumpBuffer: 0, grace: 0, hit: false, impact: null, isGrounded: true, celebrate: 0, heavy: 0, rising: false, nod: 0, nodKind: '', nodHit: false, nodBuffer: 0, nodRest: 0, tilt: 0, low: 0, down: 0 });
    Object.assign(this.ball, { x: this.extra ? W / 2 - 70 : W / 2, y: 100, vx: 0, vy: 0, angle: 0, spin: 0 }); if (this.extra) Object.assign(this.extra, { x: W / 2 + 70, y: 100, vx: 0, vy: 0, angle: 0, spin: 0 }); this.touched = null;
    for (const s of SIDES) this.brains[s]?.reset();
  }

  // ---- One step of 1/60 s
  step(input: Partial<Record<Side, number>> = {}): Event[] {
    this.events = []; this.now++;
    this.scenario?.tick?.(this); this.tickClock();
    if (this.phase === 'count' || this.phase === 'over') return this.events;
    const P = this.powers;
    if (this.live) for (const s of SIDES) { const k = input[s] ?? 0; if (k & JUMP) this[s].jumpBuffer = 6; if (k & KICK) this[s].kickBuffer = 6; if (k & HEAD && this.feel) this[s].nodBuffer = 6; }
    if (P.freeze > 0) { P.freeze--; return this.events; }
    if (this.live) P.step(); if (this.rules.wave) this.blow(this.rules.wave);
    for (const p of this.platforms) if (p.vx) { p.x += p.vx; if (p.x < p.minX! || p.x > p.maxX! - p.width) p.vx *= -1; }
    for (const s of SIDES) if (this.brains[s]) this.obey(s); else this.steer(s, input[s] ?? 0);
    const solid = this.feel ? [...roofs(this.powers.bars), ...boards(this.platforms)] : null, was = SIDES.map(s => ({ x: this[s].x, y: this[s].y }));
    for (const s of SIDES) this.move(this[s], s);
    if (solid) SIDES.forEach((s, i) => this.block(s, was[i], solid));
    if (!this.rules.solo) { this.bodies(); if (solid) { const held = SIDES.map((s, i) => this.block(s, was[i], solid, 40)); this.apart(held[0], held[1]); } }
    for (const s of SIDES) { this.swing(this[s], s); if (this.feel) this.nodding(this[s], s); }
    for (const s of SIDES) { const c = this[s]; if (c.impact && --c.impact.ticks <= 0) c.impact = null; }
    for (const s of SIDES) this.party(s);
    if (this.phase === 'goal') return this.events;
    this.roll(); if (this.extra && this.live) this.rollExtra();
    if (this.feel && !this.rules.solo) this.bodies(); // a ball squeezed between two bodies pushes them: they still do not enter one another
    return this.events;
  }
  // The second ball follows the same laws, but powers belong to the first one.
  private rollExtra() {
    const main = this.ball, e = this.extra!, P = this.powers, { flight, last, owner } = P; this.ball = e; P.flight = null; this.second = true; e.wind = main.wind; this.roll(); this.second = false; this.ball = main;
    if (!this.live) return; Object.assign(P, { flight, last, owner });
    const dx = e.x - main.x, dy = e.y - main.y, d = Math.hypot(dx, dy) || 1, over = main.radius + e.radius - d; if (over <= 0) return;
    const nx = dx / d, ny = dy / d, hit = (main.vx - e.vx) * nx + (main.vy - e.vy) * ny; main.x -= nx * over / 2; main.y -= ny * over / 2; e.x += nx * over / 2; e.y += ny * over / 2;
    if (hit > 0) { main.vx -= nx * hit * .95; main.vy -= ny * hit * .95; e.vx += nx * hit * .95; e.vy += ny * hit * .95; P.contact(); if (hit > 1.5) this.emit('post', null, (main.x + e.x) / 2, (main.y + e.y) / 2, hit / 14); }
  }
  // The rule of the place, in turns: warning first, always.
  private blow(w: Wave) {
    const k = this.wave, t = this.clock - w.first, at = t < 0 || !this.live ? -1 : t % w.every, was = k.phase; k.phase = at < 0 || at >= w.warn + w.last ? 'calma' : at < w.warn ? 'aviso' : 'onda'; k.t = k.phase === 'aviso' ? at / w.warn : k.phase === 'onda' ? (at - w.warn) / w.last : 0;
    if (k.phase !== was) { if (k.phase === 'aviso') k.dir = k.dir ? -k.dir : this.random() < .5 ? -1 : 1; this.emit(k.phase, null, W / 2, 200, 1, w.kind); }
    const on = k.phase === 'onda' ? Math.min(1, k.t * 6, (1 - k.t) * 6) : 0; if (w.kind === 'vento') this.gust = this.rules.wind + k.dir * w.power * on; else this.ball.gravity = this.gravity * (1 - (1 - w.power) * on);
  }
  private tickClock() {
    if (this.phase === 'count') {
      if (this.now <= this.rules.count && this.wait % 60 === 0) this.emit('count', null, 0, 0, 1, String(this.wait / 60 - 1)); // 3, 2, 1, 0
      if (--this.wait <= 0) { this.phase = 'play'; this.clock = 0; this.emit('start', null, W / 2, 0); }
    } else if (this.phase === 'play') {
      if (++this.clock % 60 === 0 && !this.rules.solo) { this.timer--; if (this.timer > 0 && this.timer <= 5) this.emit('tick', null, 0, 0, 1, String(this.timer)); if (this.timer <= 0) this.finish(); }
    } else if (this.phase === 'goal' && --this.wait <= 0) {
      if (Math.max(this.score.player, this.score.bot) >= this.rules.goals) this.finish();
      else { this.place(); this.phase = 'count'; this.wait = 48; this.emit('kickoff', null, W / 2, 100); }
    }
  }
  finish() { this.phase = 'over'; this.powers.reset(); this.emit('end', null, 0, 0); }
  get result(): 'win' | 'loss' | 'tie' { const { player: a, bot: b } = this.score; return a > b ? 'win' : a < b ? 'loss' : 'tie'; }

  // ---- Characters
  // New physics: the wish of the player goes through mass. A turn answers on the very first step.
  private drive(s: Side, wish: number) {
    if (this[s].tilt > 0) { const c = this[s]; c.vx *= c.isGrounded ? .90 : .997; return; } // whoever dives only slides
    const c = this[s], F = this.feel!, P = this.powers, fast = P.has(s, 'turbo') ? 1.25 : 1, ice = this.icy(s) ? .22 : 1, d = Math.sign(wish);
    const top = Math.abs(wish) * fast * (c.isGrounded ? c.heavy > 0 ? .45 : 1 : F.airRun);
    if (c.heavy > 0) c.heavy--;
    if (c.isGrounded) {
      if (d && Math.sign(c.vx) === -d && Math.abs(c.vx) > .3) { c.vx += d * F.turn * ice; if (Math.abs(c.vx) > 3.4 && ice === 1 && this.now % 3 === 0) this.emit('skid', s, c.x + c.width / 2, c.y + c.height, .5); }
      else if (d && Math.abs(c.vx) < top) c.vx = d * Math.min(top, Math.abs(c.vx) + F.accel * fast * ice);
      else { const to = d * Math.min(top, Math.abs(c.vx)), step = F.stop * (ice < 1 ? .10 : 1); c.vx += clamp(to - c.vx, -step, step); }
      if (ice < 1 && Math.abs(c.vx) > 3.2 && !d && this.now % 40 === 0) this.emit('slip', s, c.x + c.width / 2, c.y + c.height);
    } else if (d) c.vx += clamp(d * top - c.vx, -F.airAccel * 1.6, F.airAccel); else c.vx -= Math.sign(c.vx) * Math.min(Math.abs(c.vx), F.airDrag);
    if (d > 0 && !c.isGrounded) c.vx = Math.min(c.vx, F.run * 1.25);
  }
  private icy(s: Side) { const o = this.powers.buffs[other(s)]; return this.surface.id === 'gelo' || o?.type === 'ice' && o.start <= this.powers.tick; }
  private steer(s: Side, k: number) {
    if (this.feel) {
      const c = this[s], d = !this.live ? 0 : k & LEFT ? -1 : k & RIGHT ? 1 : 0; if (d && !c.nod && !c.tilt) c.facing = d; this.drive(s, d * this.feel.run);
      if (c.isGrounded) c.grace = 6;
      if (c.jumpBuffer > 0 && c.grace > 0 && this.live && !c.tilt) { this.jump(s); c.rising = true; c.held = !!(k & (HOLD | JUMP)); }
      if (!c.isGrounded && c.grace > 0) c.grace--; if (c.jumpBuffer > 0) c.jumpBuffer--;
      // Letting go early makes a short hop.
      if (c.rising && !(k & (HOLD | JUMP)) && c.vy > -this.jumpSpeed(s) * .93) { if (c.vy < -1.5) c.vy *= this.feel.cut; c.rising = false; } if (c.vy >= 0) c.rising = false;
      return;
    }
    const c = this[s]; let vx = 0;
    if (this.live && k & LEFT) { vx = -4.6; c.facing = -1; } else if (this.live && k & RIGHT) { vx = 4.6; c.facing = 1; }
    c.vx = vx * (c.isGrounded ? 1 : .85);
    if (c.isGrounded) c.grace = 6;
    if (c.jumpBuffer > 0 && c.grace > 0 && this.live) this.jump(s);
    if (!c.isGrounded && c.grace > 0) c.grace--;
    if (c.jumpBuffer > 0) c.jumpBuffer--;
  }
  private obey(s: Side) {
    const c = this[s]; if (this.feel && !this.live) return this.drive(s, 0); if (!this.feel) c.vx = 0;
    if (!this.live) return;
    const o = this.brains[s]!.think(this, s);
    if (!c.nod && !c.tilt) c.facing = o.facing;
    if (o.jump && !c.tilt) this.jump(s);
    if (this.feel) this.drive(s, o.vx); else c.vx = o.vx * (c.isGrounded ? 1 : .85);
    if (o.kick) c.kickBuffer = 6; if (o.head && this.feel) c.nodBuffer = 6;
  }
  jumpSpeed(s: Side) { return this.body.jump * (this.powers.buffs[s]?.type === 'jump' ? Math.sqrt(1.35) : 1); }
  jump(s: Side) { const c = this[s]; c.vy = -this.jumpSpeed(s); c.grace = c.jumpBuffer = 0; c.isGrounded = false; this.emit('jump', s, c.x + c.width / 2, c.y + c.height); }

  private move(c: Char, s: Side) {
    const air = !c.isGrounded; if (this.feel) this.grow(c, s);
    c.vy += c.isGrounded ? .65 : .22; c.y += c.vy;
    const fall = c.vy;
    this.stand(c);
    if (c.y >= GROUND - c.height) { c.y = GROUND - c.height; c.vy = 0; c.isGrounded = true; }
    if (air && c.isGrounded && this.feel && fall > this.feel.heavy) c.heavy = this.feel.heavySteps;
    if (air && c.isGrounded) this.emit('land', s, c.x + c.width / 2, c.y + c.height, fall / 7);
    c.x = clamp(c.x + c.vx, 10, W - 10 - c.width);
  }
  // Colossus: the whole body grows from the feet, and with it everything that touches the ball.
  private grow(c: Char, s: Side) {
    const want = this.powers.has(s, 'colossus') ? 1.25 : 1; if (c.size === want) return; const h = c.height; c.size += clamp(want - c.size, -.02, .02); if (Math.abs(c.size - want) < 1e-6) c.size = want;
    c.height = this.body.height * c.size; c.scale = this.body.scale * c.size; c.y -= c.height - h;
  }
  private stand(c: Char) {
    let on = false; c.platform = null;
    for (const p of this.platforms) {
      const bottom = c.y + c.height, before = bottom - c.vy, mid = c.x + c.width / 2;
      if (mid < p.x - 10 || mid > p.x + p.width + 10) continue;
      if (before <= p.y + 6 && bottom >= p.y && c.vy >= 0) { c.y = p.y - c.height; c.vy = 0; c.isGrounded = on = true; c.platform = p; break; }
      if (Math.abs(bottom - p.y) < 1.5 && c.vy === 0) { c.isGrounded = on = true; c.platform = p; break; }
    }
    if (c.y < GROUND - c.height && !on && c.isGrounded) c.isGrounded = false;
    if (c.isGrounded && c.platform?.vx) c.x += c.platform.vx;
  }
  private block(s: Side, was: { x: number; y: number }, solid: Box[], most = 9): boolean {
    const c = this[s], x0 = c.x, o = other(s), w = this.powers.buffs[o], mid = was.x + c.width / 2, wall = w?.type === 'wall' && this.powers.tick >= w.start + 24 && (o === 'player' ? mid > 133 : mid < W - 133), hit = keepOut(c, was, wall ? [...solid, fence(o)] : solid, most); if (hit > 1.4) this.emit('bonk', s, c.x + c.width / 2, c.y, hit / 6); c.x = clamp(c.x, 10, W - 10 - c.width); return Math.abs(c.x - x0) > .01;
  }
  // Two bodies and something solid beside one of them: the free one makes room.
  private apart(heldP: boolean, heldB: boolean) {
    if (heldP === heldB) return; const a = heldP ? this.player : this.bot, z = heldP ? this.bot : this.player, side = this.body.side, ox = Math.min(a.x + a.width, z.x + z.width) - Math.max(a.x, z.x) - 2 * side, oy = Math.min(a.y + a.height, z.y + z.height) - Math.max(a.y, z.y);
    if (ox > 0 && oy > 1) z.x = clamp(z.x + (z.x < a.x ? -ox : ox), 10, W - 10 - z.width);
  }
  private bodies() {
    const p = this.player, b = this.bot, side = this.body.side;
    const ox = Math.min(p.x + p.width - side, b.x + b.width - side) - Math.max(p.x + side, b.x + side), oy = Math.min(p.y + p.height, b.y + b.height) - Math.max(p.y, b.y);
    if (ox > 0 && oy > 0 && this.feel) {
      const k = p.x + p.width / 2 < b.x + b.width / 2 ? 1 : -1;
      if (ox < oy) {
        // Shoulder to shoulder: who arrives faster, or bigger, takes the ground.
        const mine = Math.max(0, p.vx * k) * p.size, his = Math.max(0, -b.vx * k) * b.size, share = clamp(.5 - (mine - his) * this.feel.duel - (p.size - b.size) * .8, .08, .92); p.x -= ox * share * k; b.x += ox * (1 - share) * k;
        if (mine + his > 1.5 && this.now % 14 === 0) this.emit('push', mine > his ? 'player' : 'bot', (p.x + b.x + p.width) / 2, p.y + 40, .4 + (mine + his) * .06);
      } else {
        const top = p.y + p.height / 2 < b.y + b.height / 2 ? p : b, low = top === p ? b : p; top.y -= oy;
        if (top.vy > 0) { this.emit('stomp', top === p ? 'player' : 'bot', top.x + top.width / 2, top.y + top.height, top.vy / 7); top.vy = -this.feel.stomp; top.isGrounded = false; top.rising = false; low.heavy = Math.max(low.heavy, 2); }
      }
    } else if (ox > 0 && oy > 0) {
      if (ox < oy) { const push = ox / 2, k = p.x + p.width / 2 < b.x + b.width / 2 ? 1 : -1; p.x -= push * k; b.x += push * k; }
      else { const top = p.y + p.height / 2 < b.y + b.height / 2 ? p : b; top.y -= oy; top.vy = 0; top.isGrounded = true; }
    }
    for (const c of [p, b]) c.x = clamp(c.x, 10, W - 10 - c.width);
    // Against a wall there is no room to give: who has space takes all of the push.
    if (this.feel && ox > 0 && oy > 0) {
      const left = p.x < b.x || p.x === b.x && ox > 0 && p.x < W / 2 ? p : b, right = left === p ? b : p, high = Math.min(p.y + p.height, b.y + b.height) - Math.max(p.y, b.y), rest = left.x + left.width - side - (right.x + side);
      if (rest > 0 && high > 1) { const room = W - 10 - right.width - right.x, r = Math.min(rest, room); right.x += r; left.x = Math.max(10, left.x - (rest - r)); }
    }
  }
  private swing(c: Char, s: Side) {
    if (c.isKicking && ++c.frame >= 18) { c.isKicking = false; c.frame = 0; }
    if (c.kickBuffer > 0) {
      c.kickBuffer--;
      if (!c.isKicking && !c.nod && !c.tilt) { Object.assign(c, { frame: 1, hit: false, kickBuffer: 0, isKicking: true }); this.emit('swing', s, c.x + c.width / 2, c.y + c.height); }
    }
  }
  // The header, step by step. A dive goes on until the body is up again.
  private nodding(c: Char, s: Side) {
    const F = this.feel!, floor = c.platform?.y ?? this.platforms.filter(p => c.x + c.width / 2 > p.x && c.x + c.width / 2 < p.x + p.width && p.y >= c.y + c.height - 2).reduce((y, p) => Math.min(y, p.y), GROUND);
    c.low = c.nodKind === 'peixinho' ? 1 - clamp((floor - c.y - c.height) / 48) : 0; if (c.nodRest > 0) c.nodRest--;
    if (c.nodKind === 'peixinho') {
      c.nod++; if (c.down > 0) { c.down--; if (c.down <= NOD.rise) c.tilt = c.down / NOD.rise; if (!c.down) { c.nod = c.tilt = c.low = 0; c.nodKind = ''; c.nodRest = NOD.rest; } }
      else { c.tilt = Math.min(1, c.tilt + .17); if (c.isGrounded && c.nod > 4) { c.down = NOD.down; this.emit('slide', s, c.x + c.width / 2, floor, Math.abs(c.vx) / 7); } }
    } else if (c.nod && ++c.nod > NOD.steps) { c.nod = 0; c.nodKind = ''; c.nodRest = NOD.rest; }
    if (c.nodBuffer <= 0) return; c.nodBuffer--; if (c.nod || c.nodRest || c.tilt || c.isKicking || !this.live) return;
    // Who stepped back from the ball still heads it to the right side.
    const goal = s === 'player' ? 1 : -1, ahead = (this.ball.x - c.x - c.width / 2) * goal; if (c.facing !== goal && ahead > 4 && ahead < 84) c.facing = goal;
    const kind = kindOf(c, this.ball, F.run); Object.assign(c, { nod: 1, nodKind: kind, nodHit: false, nodBuffer: 0 });
    if (kind === 'peixinho') { c.vx = c.facing * Math.min(7.4, Math.max(5.6, Math.abs(c.vx) + 1.5)); c.vy = c.isGrounded ? -2.9 : clamp(c.vy, -2.6, 1.2); c.isGrounded = false; c.platform = null; c.grace = 0; c.rising = false; }
    this.emit('nod', s, c.x + c.width / 2, c.y, 1, kind);
  }
  private heads(c: Char) {
    const b = this.ball, [a, z] = c.nodKind === 'peixinho' ? NOD.dive : [NOD.from, NOD.to]; if (!c.nod || c.nodHit || c.nod < a || c.nod > z || c.down || this.hidden(c)) return false;
    const f = brow(c, this.body); return Math.hypot(b.x - f.x, b.y - f.y) <= f.r + b.radius && (b.x - f.x) * c.facing > -.55 * f.r;
  }
  private butt(s: Side) {
    const c = this[s], b = this.ball, F = this.feel!, f = brow(c, this.body), v = nodSpeed(c, b, f, F.run); c.nodHit = true; this.touched = { side: s, how: 'head' }; this.scenario?.touch(this, s, 'head');
    b.vx = c.facing * v.vx * (1 + (c.size - 1) * .4); b.vy = v.vy; b.spin = c.facing * (v.vy > 1 ? .34 : v.vy < -5 ? -.16 : .10);
    const out = f.r * .55 + b.radius, dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy) || 1; if (d < out) { b.x = f.x + dx / d * out; b.y = f.y + dy / d * out; }
    if (!this.second) this.powers.shoot(s, b); const speed = Math.hypot(b.vx, b.vy), hot = this.powers.flight?.side === s;
    this.powers.freeze = hot ? 8 : c.nodKind === 'peixinho' ? 6 : speed > 12.6 ? 5 : 3; this.emit('testada', s, b.x, b.y, speed / 14, c.nodKind + (b.vy > 1.6 ? '_chao' : ''));
  }
  private party(s: Side) {
    const c = this[s];
    if (c.celebrate > 0) { c.celebrate--; if (c.isGrounded && !c.nod && this.random() < .15) { c.vy = -7.5; c.isGrounded = false; this.emit('hop', s, c.x + c.width / 2, c.y + c.height); } }
    else if (c.celebrate < 0) c.celebrate++;
  }

  // ---- Ball
  private roll() {
    const b = this.ball, P = this.powers, { player, bot } = this;
    if (this.feel) { b.angle = (b.angle + b.spin) % (2 * Math.PI); P.pull(b); } else b.angle = (b.angle + b.vx / b.radius) % (2 * Math.PI);
    const { x: ox, y: oy } = b, f = P.flight;
    b.elasticity = lively(f, .84);
    travel(b, f, f ? P.tick - f.start : 0, P.bars, this.decks, P.ring); if (this.rules.line && cross(b, oy, this.rules.line)) this.emit('varal', null, b.x, this.rules.line.y, Math.hypot(b.vx, b.vy) / 8);
    if (b.y + b.radius >= GROUND) {
      P.contact();
      if (b.vy > 2) this.emit('bounce', null, b.x, GROUND, b.vy / 10, this.feel ? this.surface.id : undefined);
      if (this.feel) { if (P.flight?.type === 'snake') P.flight = null; floor(b, this.surface, P.flight); } else {
      b.y = GROUND - b.radius; b.vy = Math.abs(b.vy) < .35 ? 0 : -Math.abs(b.vy) * lively(P.flight, BOUNCE); b.vx *= .97; }
    }
    if (b.y <= b.radius) { P.contact(); b.y = b.radius; b.vy = Math.abs(b.vy) * b.elasticity; }
    P.arena(b);
    const gone = HIDDEN(P.flight, P.flight ? P.tick - P.flight.start : 0), ha = !gone && this.heads(player), hz = !gone && this.heads(bot), a = ha || !gone && this.reaches(player), z = hz || !gone && this.reaches(bot);
    if (a || z) {
      if (a && z) { player.hit = bot.hit = player.nodHit = bot.nodHit = true; P.contact(); P.last = null; P.flight = null; b.vx = this.feel ? this.duel() : 0; b.vy = -7; this.emit('clash', null, b.x, b.y); }
      else if (a ? ha : hz) this.butt(a ? 'player' : 'bot'); else this.strike(a ? 'player' : 'bot');
    } else if (!gone) {
      const first = this.touch(player, 'player'), second = !this.rules.solo && this.touch(bot, 'bot');
      if (first && second) { b.y = Math.max(b.radius, Math.min(player.y, bot.y) - b.radius - 1); b.vy = -4; if (this.feel) b.vx = clamp((player.vx + bot.vx) * .7 + this.duel() * .3, -6, 6); P.owner = null; this.emit('clash', null, b.x, b.y, .5); }
      this.decks(b); // a head cannot push the ball through a platform
      b.y = Math.min(GROUND - b.radius, Math.max(b.radius, b.y)); b.x = clamp(b.x, b.radius, W - b.radius); if (this.feel && (first || second)) this.wedge();
      if (!this.second) P.collect(ox, oy, b);
    }
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > MAX_BALL) { b.vx *= MAX_BALL / speed; b.vy *= MAX_BALL / speed; }
    if (b.x < GOAL && b.y > GROUND - P.bars.player + b.radius + 2) this.goal('bot');
    else if (b.x > W - GOAL && b.y > GROUND - P.bars.bot + b.radius + 2) this.goal('player');
    if (!this.second) this.scenario?.step(this);
  }
  private readonly decks = (b: Ball) => {
    for (const p of this.platforms) {
      const cx = clamp(b.x, p.x, p.x + p.width); let cy = clamp(b.y, p.y, p.y + p.height);
      const dx = b.x - cx; let dy = b.y - cy, dist = Math.sqrt(dx * dx + dy * dy);
      if (!dist) { const under = b.y > p.y + p.height / 2; cy = p.y + (under ? p.height : 0); dist = 1e-9; dy = under ? dist : -dist; } // squeezed inside: out by the nearest face
      if (dist >= b.radius) continue;
      this.powers.contact();
      const hard = Math.hypot(b.vx, b.vy); if (hard > 1.5) this.emit('deck', null, b.x, b.y, hard / 12);
      const nx = dx / dist, ny = dy / dist, push = p.vx ? p.vx * .6 : 0;
      b.x = cx + nx * b.radius; b.y = cy + ny * b.radius;
      const dot = b.vx * nx + b.vy * ny;
      if (dot < 0) {
        if (ny <= -.7) { b.vx += push; b.vy = -b.vy * b.elasticity; }
        else { b.vx = (b.vx - 2 * dot * nx) * b.elasticity + push; b.vy = (b.vy - 2 * dot * ny) * b.elasticity; }
      }
      if (ny <= -.7 && Math.abs(b.vx) < .6) b.vx = b.vx === 0 ? (this.random() < .5 ? .6 : -.6) : b.vx > 0 ? .6 : -.6;
    }
  };
  // A ball held between two goes with the one who pushes more.
  private duel() { const { player: p, bot: b } = this; return clamp((Math.max(0, p.vx) * p.size - Math.max(0, -b.vx) * b.size) * .75 + (p.size - b.size) * 8 + (Math.abs(b.frame - 5.5) - Math.abs(p.frame - 5.5)) * .5, -6, 6); }
  // A ball with no way out (ground, wall, platform) holds the body that presses it. Under the feet it slips out to the side.
  private wedge() {
    const b = this.ball; for (const s of this.rules.solo ? ['player' as Side] : SIDES) {
      const c = this[s]; if (c.tilt) continue; const S = c.size, B = this.body, cx = c.x + c.width / 2, y = clamp(b.y, c.y + B.torsoTop * S, c.y + c.height - 1), x = clamp(b.x, cx - B.torsoHalf * S, cx + B.torsoHalf * S), deep = b.radius - Math.hypot(b.x - x, b.y - y); if (deep <= .5) continue;
      const side = Math.sign(b.x - cx) || c.facing, need = Math.sqrt(Math.max(0, b.radius ** 2 - (b.y - y) ** 2)) + B.torsoHalf * S - Math.abs(b.x - cx); if (need <= 0) continue;
      const open = side > 0 ? b.x + need < W - b.radius : b.x - need > b.radius; if (open && b.y > c.y + c.height - 8) { b.x += side * need; b.vx = side * Math.max(2.4, Math.abs(b.vx)); } else c.x = clamp(c.x - side * need, 10, W - 10 - c.width);
    }
  }
  private touch(c: Char, s: Side) {
    if (c.tilt > 0) return this.graze(c, s);
    const b = this.ball, B = c.size === 1 ? this.body : { headY: this.body.headY * c.size, headR: this.body.headR * c.size, torsoHalf: this.body.torsoHalf * c.size, torsoTop: this.body.torsoTop * c.size }, cx = c.x + c.width / 2, cy = c.y + B.headY, dx = b.x - cx, dy = b.y - cy, dist = Math.hypot(dx, dy), head = dist < b.radius + B.headR;
    const x = clamp(b.x, cx - B.torsoHalf, cx + B.torsoHalf), y = clamp(b.y, c.y + B.torsoTop, c.y + c.height - 1), torso = Math.hypot(b.x - x, b.y - y);
    if (!head && torso >= b.radius) return false;
    if (head && c.nod && !c.nodHit && c.nod <= NOD.to && dx * c.facing > -7) { c.nod = Math.max(4, c.nod); this.butt(s); return true; } // the ball was already there when the button went down
    this.powers.contact(s); this.touched = { side: s, how: head ? 'head' : 'body' }; this.scenario?.touch(this, s, head ? 'head' : 'body');
    const nx = head ? (dist ? dx / dist : 0) : (torso ? (b.x - x) / torso : Math.sign(b.x - cx) || c.facing), ny = head ? (dist ? dy / dist : -1) : (torso ? (b.y - y) / torso : 0);
    b.x = head ? cx + nx * (b.radius + B.headR) : (torso ? x : cx + B.torsoHalf * nx) + nx * b.radius;
    b.y = head ? cy + ny * (b.radius + B.headR) : y + ny * b.radius;
    const dot = Math.min(0, b.vx * nx + b.vy * ny), k = head ? .5 : .4;
    if (dot < -1.2) this.emit(head ? 'header' : 'body', s, b.x, b.y, -dot / 11);
    b.vx -= 1.65 * dot * nx; b.vy -= 1.65 * dot * ny;
    if (this.feel) {
      // A header takes the run and the jump of the body with it. The chest only softens the ball.
      if (head) { const F = this.feel; b.vx += c.vx * F.headDrive + (Math.abs(c.vx) > 2 && dot < -1.2 ? c.facing * 1.1 : 0); b.vy += Math.min(0, c.vy) * F.headJump + Math.max(0, c.vy) * .3; b.spin = b.vx / b.radius * .3; } else { b.vx += c.vx * .5; b.vy += c.vy * .4; b.spin *= .6; }
      if (dot < -5 && this.powers.freeze < 2 && this.live) this.powers.freeze = 2;
      return true;
    }
    b.vx += c.vx * k; b.vy += c.vy * k;
    return true;
  }
  // A body lying in the air or on the ground: head and trunk where the drawing shows them.
  private graze(c: Char, s: Side) {
    const b = this.ball, h = skull(c, this.body), R = this.body.headR * c.size, t = trunk(c), ux = t.x1 - t.x0, uy = t.y1 - t.y0, k = clamp(((b.x - t.x0) * ux + (b.y - t.y0) * uy) / (ux * ux + uy * uy || 1)), px = t.x0 + ux * k, py = t.y0 + uy * k, T = 10 * c.size, dh = Math.hypot(b.x - h.x, b.y - h.y) - R, dt = Math.hypot(b.x - px, b.y - py) - T, head = dh < dt; if (Math.min(dh, dt) >= b.radius) return false;
    const ax = head ? h.x : px, ay = head ? h.y : py, r = (head ? R : T) + b.radius, dx = b.x - ax, dy = b.y - ay, d = Math.hypot(dx, dy), nx = d ? dx / d : c.facing, ny = d ? dy / d : 0;
    this.powers.contact(s); this.touched = { side: s, how: head ? 'head' : 'body' }; this.scenario?.touch(this, s, head ? 'head' : 'body'); b.x = ax + nx * r; b.y = ay + ny * r;
    const dot = Math.min(0, (b.vx - c.vx) * nx + (b.vy - Math.max(0, c.vy)) * ny); if (dot < -1.2) this.emit(head ? 'header' : 'body', s, b.x, b.y, -dot / 11); b.vx -= 1.5 * dot * nx; b.vy -= 1.5 * dot * ny; b.spin *= .6; return true;
  }
  // Nobody plays a ball that is on the other side of the rival's body.
  private hidden(c: Char) { if (!this.feel || this.rules.solo) return false; const o = c === this.player ? this.bot : this.player, b = this.ball, mid = o.x + o.width / 2, me = c.x + c.width / 2; return b.y > o.y + 6 && b.y < o.y + o.height && Math.abs(mid - me) > 20 && (mid - me) * (b.x - mid) > 0; }
  private reaches(c: Char) {
    if (!c.isKicking || c.hit || c.frame < 4 || c.frame > 7 || this.hidden(c)) return false;
    const f = foot(c, c.frame); return Math.hypot(this.ball.x - f.x, this.ball.y - f.y) <= this.ball.radius + 10 * c.size;
  }
  private strike(s: Side) {
    const c = this[s], b = this.ball, f = foot(c, c.frame), was = foot(c, c.frame - 1);
    c.hit = true; this.touched = { side: s, how: 'kick' }; this.scenario?.touch(this, s, 'kick');
    if (this.feel) return this.boot(s, c, b, f);
    const lift = clamp((was.y - f.y) / 12), forward = clamp((f.x - was.x) * c.facing / 25);
    b.vx = c.facing * (9.5 + forward * 1.3); b.vy = -7.5 - lift * 1.4;
    this.powers.shoot(s, b);
    c.impact = { frame: c.frame + clamp((Math.hypot(f.x - b.x, f.y - b.y) - 15) / 11, 0, .75), ticks: 9 };
    this.powers.freeze = 3;
    this.emit('hit', s, f.x, f.y, Math.hypot(b.vx, b.vy) / 14);
  }
  // New physics: the same button, and the moment and the point of the contact decide.
  // Ball under the body goes flat and fast, ball at the toe takes the known arc, ball in the air goes over.
  private boot(s: Side, c: Char, b: Ball, f: { x: number; y: number }) {
    const F = this.feel!, S = c.size, height = (c.y + c.height - b.y - b.radius) / (46 * S), ahead = clamp(((b.x - c.x - c.width / 2) * c.facing / S - 14) / 38, 0, 1.24), u = clamp(ahead * .5 + (c.frame - 4) * .05 + clamp(height, 0, 1.4) * .5), A = u < .5 ? F.low : F.mid, B = u < .5 ? F.mid : F.high, t = u < .5 ? u * 2 : u * 2 - 1;
    let vx = A[0] + (B[0] - A[0]) * t, vy = A[1] + (B[1] - A[1]) * t, how = u < .22 ? 'low' : u > .78 ? 'high' : '';
    const run = clamp(c.vx * c.facing / F.run, -1, 1.3), force = run > 0 ? 1 + F.runKick * run : 1 + F.backKick * run, inbound = Math.max(0, -b.vx * c.facing);
    vx *= force; vy *= 1 + (force - 1) * .4;
    if (inbound > 4) { vx += Math.min(3.2, inbound * F.firstTime); how = 'first'; }
    if (!c.isGrounded) { vx *= 1 + F.airKick; vy = vy * .66 - Math.min(0, c.vy) * .25 - Math.max(0, c.vy) * .35; how = 'air'; } else if (!how && run > .7) how = 'run';
    b.vx = c.facing * vx * (1 + (S - 1) * .5); b.vy = -vy;
    // Under the centre the ball turns back and floats; over it, it turns forward and dips.
    b.spin = c.facing * (clamp((f.y - b.y) / b.radius, -1, 1) * -F.spinKick + (u < .22 ? .22 : 0));
    if (!this.second) this.powers.shoot(s, b); const speed = Math.hypot(b.vx, b.vy), hot = this.powers.flight?.side === s;
    c.impact = { frame: c.frame + clamp((Math.hypot(f.x - b.x, f.y - b.y) - 15) / 11, 0, .75), ticks: 9 };
    // The pause of the impact says how hard it was.
    this.powers.freeze = hot ? 8 : speed > 14.2 ? 6 : 3; this.emit('hit', s, f.x, f.y, speed / 14, how || undefined);
  }
  goal(scorer: Side) {
    if (this.scenario?.goal(this, scorer)) return;
    // With heads only, a goal of the foot restarts the play. An own goal still counts.
    if (this.rules.headOnly && this.touched?.side === scorer && this.touched.how === 'kick') { this.powers.reset(); this.emit('anulado', scorer, this.ball.x, this.ball.y); this.place(); this.phase = 'count'; this.wait = 60; this.emit('kickoff', null, W / 2, 100); return; }
    this.powers.reset(); this.score[scorer]++; this.phase = 'goal'; this.wait = 72;
    this[scorer].celebrate = 90; this[other(scorer)].celebrate = -90;
    this.emit('goal', scorer, this.ball.x, this.ball.y, Math.hypot(this.ball.vx, this.ball.vy) / 14);
  }
}
