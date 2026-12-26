// Tactical rival. It only reads what a person sees on the screen: positions and speeds with a delay and an error per
// level. It never reads keys and it uses the speed, jump and kick of the player. It thinks as if its goal were on the
// right; on the left side the world reaches it mirrored.
import { cross, BOUNCE, Dice, GOAL, GROUND, W, fakeAt, floor, foot, frameBounce, lively, other, travel, type Ball, type Bars, type Side } from '../sim/field.ts';
import type { Brain, Char, Match, Order } from '../sim/match.ts';
import type { Level } from '../data/levels.ts';
import { NOD, brow, kindOf, type Header } from '../sim/cabeca.ts';
import type { Turn } from '../data/rivals.ts';
import { SHOTS } from '../sim/powers.ts';

interface Seen { x: number; y: number; vx: number; vy: number; radius: number; gravity: number; spin: number; px: number; pvx: number; kicking: boolean }
interface Plan { target: number; kick: boolean; jumpIn: number; mode: string }
interface Spot { x: number; y: number; vx: number; vy: number }
interface Hit { k: number; x: number; y: number; jumpIn: number }
interface Me { x: number; y: number; vx: number; vy: number; width: number; height: number; scale: number; facing: number; isGrounded: boolean; isKicking: boolean; size: number; busy: boolean }

export class Rival implements Brain {
  readonly dice: Dice; level: Level; mode = 'idle';
  private seen: Seen[] = []; private plan: Plan | null = null; private wait = 0; private cool = 0; private nodCool = 0; private dull = 0; private hop = 0; private lured = false; private fooled = 0; private shot = -1;
  private m!: Match; private flip = false; private bars!: Bars;
  private base: Level; private way = 0; private lag = 0; private calm = 0; turn: { of: Turn; level: Level } | null = null; private turned = false; private ducked = false;
  constructor(level: Level, seed = 1) { this.level = this.base = level; this.dice = new Dice(seed); }
  join(m: Match, side: Side) { m.brains[side] = this; m.aim[side] = { noise: this.level.shot, random: () => this.dice.next() }; return this; }
  reset() { this.seen = []; this.plan = null; this.wait = this.cool = this.nodCool = this.dull = this.hop = 0; this.mode = 'idle'; }

  // Bosses change once in the match, in plain sight; the one of the station changes with every train.
  private changed(m: Match, side: Side): boolean {
    const a = m.score[side], b = m.score[other(side)], w = this.turn!.of.when;
    return w === 'fim' ? m.timer <= 20 : w === 'perdendo' ? b - a >= 2 : w === 'empate22' ? a === 2 && b === 2 : w === 'meio' ? m.timer <= m.rules.time / 2 : w === 'gols3' ? a + b >= 3 : m.wave.phase === 'onda';
  }
  // The level of this very moment: the numbers of the rival plus what is happening to it.
  private moment(m: Match, side: Side): Level {
    if (this.turn && (!this.turned || this.turn.of.when === 'vento')) { const now = this.changed(m, side); if (now && !this.turned) m.emit('shift', side, m[side].x, m[side].y, 1, this.turn.of.when); this.turned = now; }
    const L = this.turned ? this.turn!.level : this.base; let { speed, timing, hold } = L; const b = m.ball, P = m.powers, me = m[side], foe = m[other(side)], close = Math.abs(foe.x - me.x) < 110;
    if (m.wave.phase === 'onda') this.calm = 260; else if (this.calm > 0) this.calm--;
    if (L.tired && m.timer <= 20) speed *= L.tired; if (L.after && this.calm > 0 && m.wave.phase !== 'onda') speed *= L.after; if (L.shy && close) speed *= L.shy;
    if (L.still && Math.hypot(b.vx, b.vy) < 2.2) timing *= L.still; if (L.starved && !P.buffs[side]) { timing *= L.starved; speed *= .94; }
    if (L.smug && m.score[side] > m.score[other(side)]) timing *= L.smug; if (L.lure && P.item) hold = .44;
    return { ...L, speed, timing, hold };
  }
  // Ball path with the integrator of the match, ground and wall bounces, no players.
  path(start: Spot & { radius: number; gravity: number; spin?: number }, n: number): Spot[] {
    const F = this.m.feel, g = this.flip ? -1 : 1, b = { ...start, elasticity: .8, angle: 0, spin: start.spin ?? 0, ...(F ? { curve: F.curve, wind: g * (this.m.ball.wind ?? 0), fence: this.m.ball.fence } : {}) } as Ball, out: Spot[] = [], P = this.m.powers, line = this.m.rules.line, f = P.flight && { ...P.flight, dir: (P.flight.dir ?? 1) * g };
    for (let k = 1; k <= n; k++) {
      const y0 = b.y; travel(b, f, f ? P.tick - f.start + k : 0, this.bars); if (line) cross(b, y0, line);
      if (F && b.y + b.radius >= GROUND) floor(b, this.m.surface, f); else if (b.y + b.radius >= GROUND) { b.y = GROUND - b.radius; b.vy = Math.abs(b.vy) < .35 ? 0 : -Math.abs(b.vy) * lively(f, BOUNCE); b.vx *= .97; }
      if (b.y <= b.radius) { b.y = b.radius; b.vy = Math.abs(b.vy) * .8; }
      frameBounce(b, this.bars, f);
      out.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy });
    }
    return out;
  }
  // With two balls on the pitch it follows the one that threatens its goal most, and does not change its mind at every step.
  private eye = 0; private focus(): Ball { const { ball: a, extra: b } = this.m; if (!b) return a; const g = this.flip ? -1 : 1, risk = (q: Ball) => g * (q.x + q.vx * 22), now = risk(this.eye ? b : a), then = risk(this.eye ? a : b); if (then > now + 60) { this.eye ^= 1; this.seen = []; } return this.eye ? b : a; }
  // What it believes is happening now: an old picture carried forward.
  private perceive(foe: Char): Seen {
    const b = this.focus(), g = this.flip ? -1 : 1, mx = (x: number) => this.flip ? W - x : x;
    this.seen.push({ x: mx(b.x), y: b.y, vx: g * b.vx, vy: b.vy, radius: b.radius, gravity: b.gravity, spin: g * b.spin, px: mx(foe.x + foe.width / 2), pvx: g * foe.vx, kicking: foe.isKicking && foe.frame < 4 });
    if (this.seen.length > 20) this.seen.shift();
    const at = Math.max(0, this.seen.length - 1 - this.level.reaction), old = this.seen[at], lag = this.seen.length - 1 - at;
    return { ...old, ...(lag ? { ...this.path(old, lag)[lag - 1], spin: old.spin } : old), px: old.px + old.pvx * lag };
  }
  private reach(me: Me) { return Math.abs(foot({ x: 0, y: 0, width: 0, height: 0, facing: 1, scale: me.scale }, 5).x); }
  // Earliest point of the route it can meet, standing or with a timed jump.
  private intercept(me: Me, route: Spot[], limit: number, side: number, jump: number): Hit | null {
    const center = me.x + me.width / 2, stand = me.y + this.m.body.headY * me.height / this.m.body.height, run = this.level.speed;
    for (let k = 0; k < Math.min(limit, route.length); k++) {
      const q = route[k], x = q.x + side;
      if (q.y >= stand - 24) { if (Math.abs(x - center) <= run * (k + 1) + 6) return { k, x, jumpIn: -1, y: q.y }; continue; }
      if (!me.isGrounded) continue;
      for (let t = 4; t <= Math.min(k + 1, 46); t++) {
        if (Math.abs(q.y - (stand - (jump * t - .22 * t * (t + 1) / 2))) > 18) continue;
        const j0 = k + 1 - t;
        if (Math.abs(q.x + 10 - center) <= run * j0 + run * .85 * t + 8) return { k, x: q.x + 10, jumpIn: j0, y: q.y };
      }
    }
    return null;
  }
  private decide(me: Me, seen: Seen, jump: number): Plan {
    const L = this.level, line = W - GOAL, bar = GROUND - this.bars.bot, center = me.x + me.width / 2, reach = this.reach(me), route = this.path(seen, L.horizon);
    const err = (this.dice.next() - .5) * 2 * L.error, plan: Plan = { target: center, kick: true, jumpIn: -1, mode: 'hold' };
    const threat = route.findIndex(q => q.x > line && q.y > bar + seen.radius + 2), behind = seen.x > center + 8, busy = Math.abs(seen.px - seen.x) < 95 && seen.y > GROUND - 120;
    if (behind && seen.y > bar && seen.vx < -1 && seen.x > W * .55 && threat < 0) {
      // Back off until the rebound is low. Cross over it near the top of the jump.
      plan.mode = 'evade'; plan.kick = false; plan.target = !me.isGrounded && me.vy > -4 ? seen.x + 48 : center - 65;
      const pass = route.findIndex(q => q.x < center + 28);
      if (pass >= 0 && pass < 30 && route[pass].y > GROUND - 65) plan.jumpIn = 0;
    } else if (behind && seen.x > line - 190 && threat < 0) {
      // Ball between it and its goal: get goal-side without touching it.
      plan.mode = 'recover'; plan.kick = false; plan.target = Math.min(line + 10, seen.x + reach + 20);
      if (Math.abs(seen.x - center) < 70 && seen.y > GROUND - 60) plan.jumpIn = 0;
    } else if (threat >= 0) {
      plan.mode = 'defend';
      const hit = this.intercept(me, route, threat + 1, 24, jump);
      if (hit) { plan.target = hit.x + err * .3; plan.jumpIn = hit.jumpIn; } else plan.target = line + 6;
    } else if (this.m.feel && this.dull > 90 && !L.leash && !behind) {
      // Nobody touches the ball: it goes and gets it, instead of waiting for ever.
      plan.mode = 'attack'; plan.target = seen.x + reach;
    } else if (busy && seen.x > seen.px - 20 && this.dice.next() < L.block) {
      plan.mode = 'block'; plan.target = Math.min(line - 20, seen.x + 75) + err;
      if (seen.kicking && Math.abs(seen.x - center) < 150) plan.jumpIn = 0;
    } else {
      const hit = this.intercept(me, route, route.length, reach, jump);
      if (hit) { plan.mode = 'attack'; plan.target = hit.x + err; plan.jumpIn = hit.jumpIn; }
      else { plan.mode = 'shadow'; plan.target = Math.max(W * (L.hold || .6), Math.min(line - 60, seen.x + 110)) + err; }
    }
    if (L.lure && this.m.powers.item && threat < 0 && !behind) { const x = this.m.powers.item.x, at = this.flip ? W - x : x; if (seen.x > at) plan.target = Math.min(plan.target, seen.x + reach); }
    if (L.leash && (plan.mode === 'attack' || plan.mode === 'shadow' || plan.mode === 'block')) { const edge = line - L.leash; if (plan.target < edge) { plan.target = edge; plan.jumpIn = -1; } }
    plan.target = Math.max(40, Math.min(W - 40, plan.target));
    return plan;
  }
  // Kick only facing the other goal and when the foot meets the ball.
  private wantsKick(me: Me, seen: Seen) {
    if (me.isKicking || this.cool > 0 || me.facing !== -1) return false;
    const L = this.level, u = L.patience ? this.m.powers.buffs[this.flip ? 'player' : 'bot'] : null; if (u && SHOTS.includes(u.type) && me.x > 600) return false;
    const route = this.path(seen, 7), safe = seen.x < W - GOAL - 150;
    for (let d = L.loft && safe ? 5 : 3; d <= (L.flat && safe ? 4 : 6); d++) {
      const f = foot({ ...me, x: me.x + me.vx * d }, d + 1), q = route[d - 1];
      if (Math.hypot(q.x - f.x, q.y - f.y) > seen.radius + 10) continue;
      if (this.dice.next() < this.level.timing) return true;
      this.cool = 10; return false;
    }
    return false;
  }
  // A header needs the forehead to meet the ball, on the ground, in a jump or in a dive. It asks the same geometry as the match.
  private wantsNod(me: Me, seen: Seen) {
    if (!this.m.feel || me.busy || me.isKicking || this.nodCool > 0 || me.facing !== -1) return false; const L = this.level, route = this.path(seen, 10), S = me.size;
    const c: Header = { ...me, nod: 1, nodKind: '', tilt: 0, low: 0 }, kind = kindOf(c, seen, this.m.feel.run); if (kind === 'peixinho' && (L.header < .8 || seen.x > W * .62 && seen.x < W - GOAL - 120)) return false; let vx = me.vx, vy = me.vy, y = me.y;
    if (kind === 'peixinho') { vx = -Math.min(7.4, Math.max(5.6, Math.abs(vx) + 1.5)); vy = me.isGrounded ? -2.9 : Math.max(-2.6, Math.min(1.2, vy)); }
    for (let d = 1; d <= 10; d++) {
      if (!me.isGrounded || kind === 'peixinho') { vy += .22; y = Math.min(GROUND - me.height, y + vy); } const [a, z] = kind === 'peixinho' ? NOD.dive : [NOD.from, NOD.to - 2]; if (d < a || d > z) continue;
      const f = brow({ ...c, x: me.x + vx * d, y, nod: d, nodKind: kind, tilt: kind === 'peixinho' ? Math.min(1, d * .17) : 0 }, this.m.body), q = route[d - 1]; if (Math.hypot(q.x - f.x, q.y - f.y) > f.r + seen.radius - 5 * S || q.x > f.x + 4) continue;
      const go = this.dice.next() < L.timing * Math.min(1, L.header + .1) * .8; this.nodCool = go ? 40 : 22; return go;
    }
    return false;
  }
  think(m: Match, side: Side): Order {
    this.m = m; this.flip = side === 'player'; const P = m.powers; this.bars = this.flip ? { player: P.bars.bot, bot: P.bars.player } : P.bars;
    if (this.turn || this.base.quirks) this.level = this.moment(m, side);
    const L = this.level, c = m[side], foe = m[other(side)], jumpSpeed = m.jumpSpeed(side);
    const me: Me = { x: this.flip ? W - c.x - c.width : c.x, y: c.y, vx: 0, vy: c.vy, width: c.width, height: c.height, scale: c.scale, facing: this.flip ? -c.facing : c.facing, isGrounded: c.isGrounded, isKicking: c.isKicking, size: c.size, busy: !!(c.nod || c.nodRest || c.tilt) };
    if (this.cool > 0) this.cool--; if (this.nodCool > 0) this.nodCool--; this.dull = Math.hypot(m.ball.vx, m.ball.vy) < 1 ? this.dull + 1 : 0;
    const seen = this.perceive(foe), f = P.flight;
    // A slower rival follows the wrong ball of a mirage more often.
    if (f?.type === 'mirage' && f.side !== side) { if (this.shot !== f.start) { this.shot = f.start; this.fooled = this.dice.next() < .12 + L.reaction * .035 ? this.dice.next() < .5 ? 1 : -1 : 0; } if (this.fooled && P.tick - f.start < 46) seen.y = Math.min(GROUND - seen.radius, seen.y + fakeAt(P.tick - f.start, this.fooled)); }
    if (!this.plan || --this.wait <= 0) { this.plan = this.decide(me, seen, jumpSpeed); this.wait = L.replan; this.mode = this.plan.mode; }
    const plan = this.plan, gap = plan.target - (me.x + me.width / 2);
    // A rival that bites rolls once per kick it sees nearby, even one that never touches the ball.
    if (L.bite) {
      if (seen.kicking && !this.lured && me.isGrounded && Math.abs(seen.px - me.x - me.width / 2) < 260 && this.dice.next() < L.bite) { plan.jumpIn = 0; this.hop = 0; }
      this.lured = seen.kicking;
    }
    if (L.under) { const near = me.x + me.width / 2 - seen.x, low = seen.vx > 4.5 && seen.y > GROUND - 78 && near > 30 && near < 230; if (low && !this.ducked && me.isGrounded && this.dice.next() < L.under) { plan.jumpIn = 0; plan.mode = 'evade'; this.hop = 0; } this.ducked = low; }
    let vx = 0, jump = false;
    if (Math.abs(gap) > 6) { me.facing = Math.sign(gap); vx = Math.sign(gap) * Math.min(L.speed * (L.pace?.[plan.mode] ?? 1), m.feel ? Math.sqrt(1.7 * m.feel.stop * Math.abs(gap)) : Math.abs(gap)); } else me.facing = -1;
    if (L.turnLag) { const d = Math.sign(vx); if (d && this.way && d !== this.way) { if (this.lag < L.turnLag) { this.lag++; vx = L.slide ? this.way * L.speed * .8 : 0; me.facing = this.way; } else { this.way = d; this.lag = 0; } } else { if (d) this.way = d; this.lag = 0; } }
    if (plan.jumpIn === 0 && me.isGrounded && this.hop <= 0) {
      // Headers need nerve: lower levels sometimes stay on the ground.
      if (plan.mode === 'evade' || plan.mode === 'recover' || (L.bite && seen.kicking) || this.dice.next() < L.header) jump = true; else this.hop = 24;
      plan.jumpIn = -1;
    } else if (plan.jumpIn > 0) plan.jumpIn--;
    if (this.hop > 0) this.hop--;
    if (jump) { me.isGrounded = false; me.vy = -jumpSpeed; }
    me.vx = m.feel ? (this.flip ? -1 : 1) * c.vx : me.isGrounded ? vx : vx * .85;
    const kick = plan.kick && this.wantsKick(me, seen), head = !kick && plan.kick && this.wantsNod(me, seen), g = this.flip ? -1 : 1;
    return { vx: g * vx, facing: g * me.facing, jump, kick, head };
  }
}
