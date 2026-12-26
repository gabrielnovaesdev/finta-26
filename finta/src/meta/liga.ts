// The league: six teams, everyone meets twice, ten games a season. The first two go up, the last two go down.
// Only the player's results are stored; the other scores come from the seed of the season.
import { Dice } from '../sim/field.ts';
import type { LevelId } from '../data/levels.ts';
export interface LeagueState { season: number; div: number; seed: number; rivals: string[]; games: [number, number][]; best: number; titles: number }
export interface Row { id: string; games: number; points: number; scored: number; conceded: number }
export const GAMES = 10, MOVE = 2, DIVISIONS = ['', 'Primeira divisão', 'Segunda divisão', 'Terceira divisão', 'Quarta divisão'], LEVEL: LevelId[] = ['pro', 'pro', 'hard', 'normal', 'easy'];
// Strength of each place in the list of rivals, from the weakest to the strongest.
const FORCE = [1, .8, .92, 1.05, 1.2, 1.4], dice = (seed: number) => { const d = new Dice(seed); return () => d.next(); };
export const round = (n: number): [number, number][] => { const r = n % 5, ring = [1, 2, 3, 4, 5].map((_, i) => 1 + (i + r) % 5), t = [0, ...ring]; return [[t[0], t[5]], [t[1], t[4]], [t[2], t[3]]]; };
export const foeAt = (n: number) => round(n)[0][1];
export const over = (l: LeagueState) => l.games.length >= GAMES;
export function score(l: LeagueState, n: number, a: number, b: number): [number, number] { const next = dice(l.seed + n * 6151 + a * 7919 + b * 104729), out: [number, number] = [0, 0], k = [.3 * FORCE[a] / FORCE[b], .3 * FORCE[b] / FORCE[a]]; for (let i = 0; i < 5; i++) for (const s of [0, 1]) if (next() < k[s]) out[s]++; if (out[0] + out[1] === 10) out[FORCE[a] < FORCE[b] ? 0 : 1]--; return out; }
export function table(l: LeagueState): Row[] {
  const rows = ['voce', ...l.rivals].map((id): Row => ({ id, games: 0, points: 0, scored: 0, conceded: 0 })), add = (a: number, b: number, [x, y]: number[]) => { for (const [i, f, g] of [[a, x, y], [b, y, x]]) { const r = rows[i]; r.games++; r.scored += f; r.conceded += g; r.points += f > g ? 3 : f === g ? 1 : 0; } };
  l.games.forEach((g, n) => round(n).forEach(([a, b], i) => add(a, b, i ? score(l, n, a, b) : g))); return [...rows].sort((a, b) => b.points - a.points || (b.scored - b.conceded) - (a.scored - a.conceded) || b.scored - a.scored || rows.indexOf(a) - rows.indexOf(b));
}
export const place = (l: LeagueState) => table(l).findIndex(r => r.id === 'voce') + 1;
// Five rivals near the chapters of the division, among those already met.
export function draw(seed: number, div: number, open: { id: string; chapter: number }[]): string[] { const d = dice(seed ^ 0x51ab), goal = 9 - 2 * div + .5; return open.map(r => ({ r, k: Math.abs(r.chapter - goal) + d() * 1.6 })).sort((a, b) => a.k - b.k).slice(0, 5).map(x => x.r).sort((a, b) => a.chapter - b.chapter).map(r => r.id); }
export const create = (seed: number, open: { id: string; chapter: number }[], was: LeagueState | null = null): LeagueState => { const e = was ? end(was) : null, div = e?.to ?? 4; return { season: (was?.season ?? 0) + 1, div, seed: seed >>> 0, rivals: draw(seed, div, open), games: [], best: Math.min(was?.best ?? 4, div), titles: (was?.titles ?? 0) }; };
export function end(l: LeagueState) { const at = place(l), to = at <= MOVE ? Math.max(1, l.div - 1) : at > 6 - MOVE ? Math.min(4, l.div + 1) : l.div; return { at, to, champion: at === 1, coins: at === 1 ? 60 + (5 - l.div) * 40 : at === 2 ? 40 + (5 - l.div) * 20 : at <= 4 ? 30 : 0 }; }
// Stores a result. The last one of the season also pays it, once.
export function settle(l: LeagueState, mine: number, theirs: number): number { if (over(l)) return 0; l.games.push([mine, theirs]); if (!over(l)) return 0; const e = end(l); l.best = Math.min(l.best, e.to); if (e.champion && l.div === 1) l.titles++; return e.coins; }
// A saved league is only trusted when its shape is right.
export function sound(x: any, known: (id: string) => boolean): LeagueState | null { const n = (v: any, a: number, b: number) => Number.isInteger(v) && v >= a && v <= b; return x && n(x.season, 1, 1e6) && n(x.div, 1, 4) && n(x.best, 1, 4) && n(x.titles, 0, 1e6) && Number.isFinite(x.seed) && Array.isArray(x.rivals) && x.rivals.length === 5 && x.rivals.every(known) && Array.isArray(x.games) && x.games.length <= GAMES && x.games.every((g: any) => Array.isArray(g) && n(g[0], 0, 99) && n(g[1], 0, 99)) ? x : null; }
