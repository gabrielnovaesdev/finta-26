// Power rules. A target appears on the pitch, a direct kick wins it, one per side, all end with a goal.
import { POWERS } from '../data/powers.ts';
import { BAR, GOAL, GROUND, SIDES, W, clamp, freeStep, frameBounce, lively, other, type Ball, type Bars, type Flight, type Side } from './field.ts';
import type { Match } from './match.ts';

export interface Item { type: string; x: number; y: number; r: number; ready: number; end: number }
export interface Buff { type: string; target: Side; start: number; end: number; hits: number }
export interface Shot { id: number; side: Side; tick: number }
export interface Credit extends Shot { until: number; item: Item; crossed?: boolean }
export const segment = (x: number, y: number, b: Ball, i: { x: number; y: number; r: number }) => {
  const dx = b.x - x, dy = b.y - y, u = clamp(((i.x - x) * dx + (i.y - y) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x + u * dx - i.x, y + u * dy - i.y) <= b.radius + i.r;
};
export const SHOTS = ['elastic', 'fire', 'moon', 'drop', 'anchor', 'drill', 'boomerang', 'mirage', 'thunder', 'snake', 'swirl'];
// These wait half a second, so the rival sees them coming.
const ARENA = ['giant', 'fort', 'wall', 'wind', 'ice', 'magnet', 'colossus'], FRAME = ['giant', 'fort'];

export class Powers {
  tick = 0; serial = 0; slot = 0; deck: string[] = [];
  stats: Record<Side, { shots: number; hold: number; powers: number }> = { player: { shots: 0, hold: 0, powers: 0 }, bot: { shots: 0, hold: 0, powers: 0 } };
  item: Item | null = null; credit: Credit | null = null; last: Shot | null = null; flight: Flight | null = null; owner: Side | null = null;
  freeze = 0; buffs: Partial<Record<Side, Buff>> = {}; bars: Bars = { player: BAR, bot: BAR }; next = 480;
  private m: Match;
  constructor(m: Match) { this.m = m; this.reset(); }

  reset() {
    Object.assign(this, { item: null, credit: null, last: null, flight: null, owner: null, freeze: 0, buffs: {}, bars: { player: this.m.bar, bot: this.m.bar }, next: this.tick + this.m.rules.powerFirst });
  }
  private spawn() {
    const { deckOf } = this.m.rules;
    if (!this.deck.length) {
      this.deck = deckOf.slice();
      for (let i = this.deck.length - 1; i > 0; i--) { const n = Math.floor(this.m.random() * (i + 1)); [this.deck[n], this.deck[i]] = [this.deck[i], this.deck[n]]; }
    }
    if (!this.deck.length) return;
    const x = [560, 420, 700, 495, 625][this.slot++ % 5];
    const { loose } = this.m.rules, y = loose ? [470, 400, 440][this.slot % 3] : 393; this.item = { type: this.deck.pop()!, x, y, r: loose ? 34 : 24, ready: this.tick + (loose ? 24 : 60), end: this.tick + (loose ? 420 : 540) };
    this.next = this.tick + this.m.rules.powerEvery + Math.floor(this.m.random() * 180);
    this.m.emit('spawn', null, x, y, 1, this.item.type);
  }
  contact(by?: Side) {
    this.credit = null;
    if (!by) return;
    this.owner = by;
    if (this.flight && this.flight.side !== by) { if (this.flight.type === 'elastic') delete this.buffs[this.flight.side]; this.flight = null; }
  }
  gain(side: Side, type: string) {
    const target = type === 'giant' || type === 'ice' ? other(side) : side, foe = this.buffs[other(side)];
    delete this.buffs[side];
    if (this.flight?.side === side) this.flight = null;
    // Two powers on the same goal cancel each other.
    if (FRAME.includes(type) && foe?.target === target && FRAME.includes(foe.type)) delete this.buffs[other(side)];
    else {
      const start = this.tick + (ARENA.includes(type) ? 30 : 0), end = start + POWERS[type].time;
      this.buffs[side] = { type, target, start, end, hits: 2 };
      if (type === 'elastic') this.flight = { side, type, start, end };
    }
    this.stats[side].powers++;
    if (target !== side) this.m.emit('suffer', target, this.m[target].x + 44, this.m[target].y, 1, type);
    this.m.emit('power', side, this.item?.x ?? this.m.ball.x, this.item?.y ?? this.m.ball.y, 1, type);
    this.item = this.credit = null;
  }
  barBuff(side: Side) { return Object.values(this.buffs).find(v => v.target === side && FRAME.includes(v.type)); }
  // Pull of the magnet and wind of the moment, from the buffs in force.
  pull(b: Ball) {
    b.wind = this.m.gust; for (const s of SIDES) {
      if (this.has(s, 'wind')) b.wind += s === 'player' ? .052 : -.052;
      if (this.has(s, 'magnet') && !this.flight) { const c = this.m[s], dx = c.x + c.width / 2 + c.facing * 30 - b.x, dy = c.y + c.height - 16 - b.y, d = Math.hypot(dx, dy); if (d > 24 && d < 230) { const k = .30 * (1 - d / 260); b.vx += dx / d * k; b.vy += dy / d * k * .8; } }
    }
  }
  has(side: Side, type: string) { const b = this.buffs[side]; return b?.type === type && b.start <= this.tick; }

  step() {
    const t = ++this.tick, b = this.m.ball;
    if (this.owner) this.stats[this.owner].hold++;
    for (const s of SIDES) if (this.buffs[s] && this.buffs[s]!.end <= t) delete this.buffs[s];
    if (this.flight && this.flight.end <= t) this.flight = null;
    if (this.credit && this.credit.until < t) this.credit = null;
    if (this.item && this.item.end <= t && !this.credit) this.item = null;
    if (!this.item && t >= this.next && this.m.timer > 11) this.spawn();
    for (const s of SIDES) {
      const buff = this.barBuff(s), h = this.bars[s], rest = this.m.bar;
      const want = buff && buff.start <= t ? (buff.type === 'giant' ? 230 : 130) : rest, dist = s === 'player' ? b.x : W - b.x;
      // The bar never moves with the ball at the goal.
      if (dist > GOAL + 60 + b.radius) { const by = (h < BAR || want < BAR ? 45 : 55) / 24; this.bars[s] += clamp(want - h, -by, by); }
    }
  }
  predicts(ball: Ball, item: Item, flight: Flight | null) {
    const b = { ...ball };
    if ((item.x - b.x) * b.vx <= 0 || Math.hypot(item.x - b.x, item.y - b.y) <= item.r + b.radius) return false;
    for (let n = 1; n <= 60; n++) {
      const { x, y } = b;
      freeStep(b, flight, n);
      if (b.y + b.radius >= GROUND || b.y <= b.radius || b.x < b.radius || b.x > W - b.radius) return false;
      if (segment(x, y, b, item)) return true;
    }
    return false;
  }
  shoot(side: Side, ball: Ball) {
    const t = this.tick, last = this.last, buff = this.buffs[side], i = this.item, disputed = !!last && last.side !== side && t - last.tick <= 2;
    this.contact(side); this.stats[side].shots++;
    this.last = { id: ++this.serial, side, tick: t }; this.flight = null;
    if (buff && SHOTS.includes(buff.type)) {
      const type = buff.type;
      this.flight = { side, type, start: t, end: type === 'elastic' ? buff.end : type === 'anchor' ? t + 480 : t + 180, dir: Math.sign(ball.vx) || 1, stage: 0 };
      if (type !== 'elastic') delete this.buffs[side];
      if (type === 'fire') { ball.vx *= 1.38; ball.vy *= .86; }
      // Each shot leaves the foot in the way that suits it.
      const go = (vx: number, vy: number) => { ball.vx = this.flight!.dir! * vx; ball.vy = -vy; ball.spin = 0; };
      if (type === 'anchor') { ball.vx *= 1.12; ball.vy *= 1.12; } if (type === 'drill') go(11.5, 2.8); if (type === 'boomerang') go(12.5, 5.2); if (type === 'thunder') go(10.6, 8.8); if (type === 'snake') go(9.6, 4.6); if (type === 'swirl') go(10.4, 6.4);
      if (type === 'mirage') this.flight.x = ball.vy;
      if (type === 'drop') { const sim = { ...ball }; for (let n = 1; n < 100; n++) { freeStep(sim, this.flight, n); if (sim.y + sim.radius >= GROUND) { this.flight.land = sim.x; break; } } }
      this.m.emit('shot', side, ball.x, ball.y, 1, type);
    }
    if (disputed || !i || t < i.ready || t >= i.end) return;
    const aim = this.m.aim[side];
    if (aim && (i.x - ball.x) * ball.vx > 0)
      for (const y of [-8.2, -7, -9, -6, -10]) if (this.predicts({ ...ball, vy: y }, i, this.flight)) { ball.vy = y + (aim.random() - .5) * aim.noise; break; }
    if (this.predicts(ball, i, this.flight)) this.credit = { ...this.last, until: t + 60, item: i };
  }
  collect(x: number, y: number, b: Ball) {
    // In the party any touch of the ball takes the power, for whoever played it last.
    if (this.m.rules.loose && this.item && this.owner && this.tick >= this.item.ready && segment(x, y, b, this.item)) return this.gain(this.owner, this.item.type);
    const q = this.credit, i = this.item;
    if (!q || q.id !== this.last?.id || i !== q.item || q.until < this.tick) return;
    if (segment(x, y, b, i)) q.crossed = true;
    if (q.crossed && this.tick - q.tick > 2) this.gain(q.side, i.type);
  }
  arena(b: Ball) {
    const left = b.x < W / 2, side: Side = left ? 'player' : 'bot', sign = left ? 1 : -1, d = left ? b.x : W - b.x, r = b.radius, wall = this.buffs[side];
    if (wall?.type === 'wall' && this.tick >= wall.start + 24 && Math.abs(d - 133) < r + 10 && b.y + r > GROUND - 102 && sign * b.vx < 0 && d > 124) {
      this.contact(); this.m.emit('barrier', side, b.x, b.y, Math.abs(b.vx) / 14);
      if (this.flight?.type === 'fire') delete this.buffs[side];
      else {
        b.x = left ? 134 + r + 10 : W - 134 - r - 10; b.vx = -b.vx * lively(this.flight, .8);
        if (--wall.hits === 0) delete this.buffs[side];
        return;
      }
    }
    frameBounce(b, this.bars, this.flight, this.ring);
  }
  // The frame rings by how hard the ball meets it. The boards behind the goal stay silent.
  readonly ring = () => {
    const b = this.m.ball, d = b.x < W / 2 ? b.x : W - b.x, speed = Math.abs(d >= GOAL ? b.vx : b.vy);
    this.contact();
    if (d >= b.radius && speed > 1.2) this.m.emit('post', null, b.x, b.y, speed / 11);
  };
}
