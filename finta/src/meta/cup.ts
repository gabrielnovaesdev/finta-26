// Copa Eclipse: five teams, everyone meets once, three points per win. Only the player's results are stored; the other
// scores come from the seed of the cup, and the table and objectives are worked out from both.
import { Dice } from '../sim/field.ts';
import type { LevelId } from '../data/levels.ts';
import type { CupState } from './save.ts';

export const NEXT: Record<LevelId, LevelId> = { easy: 'normal', normal: 'hard', hard: 'pro', pro: 'pro' };
const FORCE = [1, 1.15, 1.25, 1.7];
// Rival of the player in each round, by order, and the other games of that round. The player rests once, inside round two.
const OTHERS: [number, number][][] = [[[2, 3]], [[1, 4], [1, 2], [3, 4]], [[2, 4]], [[1, 3]]];
export const ROUNDS = 4;
export interface Row { id: string; games: number; points: number; scored: number; conceded: number; lot: number }
export const over = (c: CupState) => c.games.length >= ROUNDS;
const lost = (g: number[]) => g[0] < g[1], goals = (c: CupState) => c.games.reduce((n, g) => n + g[0], 0);
export interface Objective { id: string; name: string; goal: string; xp: number; done(c: CupState): boolean; failed(c: CupState): boolean; count(c: CupState): string }
export const OBJECTIVES: Objective[] = [
  { id: 'goleador', name: 'Goleador', goal: 'Marque 10 gols na copa', xp: 80, done: c => goals(c) >= 10, failed: over, count: c => Math.min(10, goals(c)) + '/10' },
  { id: 'invicto', name: 'Invicto', goal: 'Termine sem derrota', xp: 80, done: c => over(c) && !c.games.some(lost), failed: c => c.games.some(lost), count: c => c.games.length + '/' + ROUNDS },
  { id: 'final', name: 'Fim do chefe', goal: 'Vença o último rival', xp: 80, done: c => over(c) && c.games[3][0] > c.games[3][1], failed: over, count: () => '' },
  { id: 'campeao', name: 'Campeão', goal: 'Termine em primeiro', xp: 200, done: c => over(c) && place(c) === 1, failed: over, count: () => '' },
];
const dice = (seed: number) => { const d = new Dice(seed); return () => d.next(); };
export function score(c: CupState, a: number, b: number): [number, number] {
  const next = dice(c.seed + a * 7919 + b * 104729), out: [number, number] = [0, 0], fa = FORCE[a - 1], fb = FORCE[b - 1], chance = [.3 * fa / fb, .3 * fb / fa];
  for (let i = 0; i < 5; i++) for (const s of [0, 1]) if (next() < chance[s]) out[s]++;
  if (out[0] + out[1] === 10) out[fa < fb ? 0 : 1]--;
  return out;
}
export function table(c: CupState): Row[] {
  const rows = ['voce', ...c.rivals].map((id, i): Row => ({ id, games: 0, points: 0, scored: 0, conceded: 0, lot: c.games.length ? dice(c.seed ^ i + 1)() : i }));
  const add = (a: number, b: number, [x, y]: number[]) => { for (const [i, f, g] of [[a, x, y], [b, y, x]]) { const r = rows[i]; r.games++; r.scored += f; r.conceded += g; r.points += f > g ? 3 : f === g ? 1 : 0; } };
  c.games.forEach((g, i) => { add(0, i + 1, g); for (const [a, b] of OTHERS[i]) add(a, b, score(c, a, b)); });
  return rows.sort((a, b) => b.points - a.points || (b.scored - b.conceded) - (a.scored - a.conceded) || b.scored - a.scored || a.lot - b.lot);
}
export const place = (c: CupState) => table(c).findIndex(r => r.id === 'voce') + 1;
// The draw: three of the rivals already met, from the first chapters to the last, and a boss in the final.
export function draw(seed: number, open: { id: string; chapter: number; boss?: boolean }[]): string[] {
  const d = dice(seed ^ 0x2f6e), bosses = open.filter(r => r.boss), last = bosses.length ? bosses[Math.max(0, bosses.length - 1 - Math.floor(d() * Math.min(2, bosses.length)))] : open[open.length - 1], bag = open.filter(r => r !== last);
  for (let i = bag.length - 1; i > 0; i--) { const k = Math.floor(d() * (i + 1)); [bag[i], bag[k]] = [bag[k], bag[i]]; }
  return [...bag.slice(0, 3).sort((a, b) => a.chapter - b.chapter), last].map(r => r.id);
}
export const create = (level: LevelId, seed: number, rivals = ['farol', 'bigorna', 'mare', 'eclipse']): CupState => ({ seed, level, rivals, games: [], paid: [] });
// The last rival plays one level above the cup.
export const levelAt = (c: CupState, round = c.games.length): LevelId => round === ROUNDS - 1 ? NEXT[c.level] : c.level;
// Stores a final score and returns the objectives it completed. Each pays once.
export function settle(c: CupState, mine: number, theirs: number): Objective[] {
  if (over(c)) return [];
  c.games.push([mine, theirs]); const won = OBJECTIVES.filter(o => !c.paid.includes(o.id) && o.done(c)); c.paid.push(...won.map(o => o.id)); return won;
}
