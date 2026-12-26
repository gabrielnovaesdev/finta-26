// Survival: one rival after another with the same five bars of energy. Two goals beat a rival; each goal taken costs a bar.
import { Dice } from '../sim/field.ts';
import type { Match, Scenario } from '../sim/match.ts';
import type { LevelId } from '../data/levels.ts';
import { RIVALS } from '../data/rivals.ts';
export const ENERGY = 5, TO_WIN = 2, TIME = 40;
export class Streak {
  beaten = 0; energy = ENERGY; readonly order: string[]; readonly seed: number;
  constructor(seed: number, list = RIVALS.map(r => r.id)) { this.seed = seed; const d = new Dice(seed); this.order = [...list]; for (let i = this.order.length - 1; i > 0; i--) { const k = Math.floor(d.next() * (i + 1)); [this.order[i], this.order[k]] = [this.order[k], this.order[i]]; } }
  get rival() { return this.order[this.beaten % this.order.length]; }
  get level(): LevelId { const n = this.beaten; return n < 3 ? 'easy' : n < 7 ? 'normal' : n < 13 ? 'hard' : 'pro'; }
  get over() { return this.energy <= 0; }
  // Time out without two goals costs one more bar and the rival stays.
  settle(m: Match) { const won = m.score.player >= TO_WIN; this.energy -= m.score.bot + (won || m.score.bot >= this.energy ? 0 : 1); if (won && this.energy > 0) { this.beaten++; if (this.beaten % 3 === 0) this.energy = Math.min(ENERGY, this.energy + 1); } return won && this.energy > 0; }
}
export class Endure implements Scenario {
  readonly run: Streak; constructor(run: Streak) { this.run = run; }
  tick(m: Match) { if (m.phase === 'goal' && m.wait <= 1 && (m.score.player >= TO_WIN || m.score.bot >= this.run.energy)) m.finish(); }
  step() {} touch() {} goal() { return false; }
}
