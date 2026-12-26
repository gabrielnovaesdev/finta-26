// What a finished match leaves behind. It reads the match and writes the save, once.
import { T } from '../ui/text.ts';
import { GOALS } from '../data/goals.ts';
import { ALL_ITEMS, itemOf, type Item } from '../data/wardrobe.ts';
import { POWERS } from '../data/powers.ts';
import { RIVALS, bossOf, rivalOf } from '../data/rivals.ts';
import type { LevelId } from '../data/levels.ts';
import type { Setup } from '../ai/build.ts';
import type { Match } from '../sim/match.ts';
import type { Diary } from './diary.ts';
import { levelOf, need, store } from './save.ts';
import { COINS, CONTRACT, TOP, chapterOpen, picksLeft, prizeOf, rivalOpen, starsOf, xpOf } from './economy.ts';
import { chapterStars, key, way } from './closet.ts';
import * as cup from './cup.ts';
import * as liga from './liga.ts';
import { close, record, type Closed } from './feats.ts';

export { MULT } from './economy.ts';
type Lv = { level: number; into: number; next: number };
export interface Near { name: string; text: string; have: number; need: number }
export interface Report {
  result: 'win' | 'loss' | 'tie'; gain: number; coins: number; from: Lv; to: Lv; streak: number; cup: cup.Objective[]; champion: boolean; next: string | null;
  stars: number; pieces: Item[]; powers: string[]; contract: { id: string; ok: boolean } | null; prizes: string[]; story: number; picks: number; near: Near[]; closed: Closed;
}
const PLAIN = new Set(['training', 'lab', 'versus', 'challenge', 'daily', 'online']);
export function settle(s: Setup, m: Match, note: Diary): Report {
  const d = store.data, result = m.result, goals = m.score.player, powers = m.powers.stats.player.powers, from = levelOf(d.xp), r = s.rival && s.mode !== 'versus' ? rivalOf(s.rival) : null, before = new Set(ALL_ITEMS.filter(i => way(i).open).map(key));
  note.mode = s.mode; note.arena = s.arena; note.rival = s.rival; note.level = s.level;
  let bonus = 0, coins = COINS[result], stars = 0, story = 0, champion = false; const won: cup.Objective[] = [], got: string[] = [], prizes: string[] = [];
  if (s.mode === 'cup' && d.cup) { won.push(...cup.settle(d.cup, goals, m.score.bot)); bonus += won.reduce((n, o) => n + o.xp, 0); if (cup.over(d.cup) && cup.place(d.cup) === 1) { d.titles[d.cup.level]++; coins += 100; champion = true; if (!d.cup.games.some(g => g[0] < g[1])) store.bump('copaInvicta'); if (d.cup.week) { if (d.count.copaSemanaN !== d.cup.week) { d.count.copaSemanaN = d.cup.week; store.bump('copaSemana'); } else coins -= 100; } } d.count.copaGols = Math.max(d.count.copaGols ?? 0, d.cup.games.reduce((n, g) => n + g[0], 0)); }
  if (s.mode === 'league' && d.league) coins += liga.settle(d.league as liga.LeagueState, goals, m.score.bot);
  if (result === 'win') {
    d.streak++; d.wins++; if (s.level === 'pro' && s.rival === 'eclipse') d.proWins++;
    if (r && !s.plain && (s.mode === 'career' || s.mode === 'cup')) {
      const old = d.stars[r.id] ?? 0, now = old | 1 | (GOALS[r.goal].done(note) ? 2 : 0) | (s.level === 'hard' || s.level === 'pro' ? 4 : 0); stars = now & ~old; if (now !== old) d.stars[r.id] = now;
      if (!old) { if (r.gift && !d.owned.includes(r.gift)) d.owned.push(r.gift); if (r.power) got.push(r.power); if (r.boss && r.chapter) story = r.chapter; }
    } else if (r?.id === 'eclipse' && s.level === 'pro' && !d.stars.eclipse) d.stars.eclipse = 1;
  } else { d.streak = 0; if (r && !s.plain && s.mode === 'career' && d.stars[r.id] && GOALS[r.goal].done(note)) { stars = 2 & ~d.stars[r.id]; d.stars[r.id] |= 2; } }
  const contract = s.contract ? { id: s.contract, ok: GOALS[s.contract].done(note) } : null; if (contract?.ok) { bonus += CONTRACT.xp; coins += CONTRACT.coins; store.bump('contracts'); }
  const gain = xpOf({ result, goals, powers, streak: d.streak, bonus, level: s.level }); d.xp += gain; const to = levelOf(d.xp);
  for (let l = from.level + 1; l <= Math.min(to.level, TOP); l++) { const p = prizeOf(l); coins += p.coins; prizes.push(T('Nível {n}: {p}', { n: l, p: p.power ? T('Poder {n}', { n: T(POWERS[p.power].name) }) : T(p.text) })); if (p.power) got.push(p.power); }
  d.coins += coins; d.matches++; d.night++; d.best = Math.max(d.best, d.streak);
  // Habits change slowly, so the one who copies the player does not follow a single odd match.
  if (note.steps > 600) d.habits = note.habits.map((v, i) => Number.isFinite(d.habits[i]) ? d.habits[i] * .8 + v * .2 : v);
  record(note, s); const closed = close(); store.write();
  return { result, gain, coins, from, to, streak: d.streak, cup: won, champion, next: result === 'win' && s.mode === 'career' ? after(s.rival!) : null, stars, pieces: ALL_ITEMS.filter(i => way(i).open && !before.has(key(i))), powers: got, contract, prizes, story, picks: picksLeft(d), near: near(), closed };
}
export const plainMode = (mode: string) => PLAIN.has(mode);
// The next one on the way: first who was never beaten, then who still keeps a star.
export function nextRival(): string { const d = store.data, open = RIVALS.filter(r => rivalOpen(r.id)); return (open.find(r => !d.stars[r.id]) ?? open.find(r => d.stars[r.id] !== 7) ?? bossOf(8)).id; }
export function after(id: string): string | null { const n = nextRival(); return n === id ? null : n; }
export const firstWins = () => RIVALS.filter(r => store.data.stars[r.id]).length;
// The three goals that are closest to done, each of a different kind.
export function near(): Near[] {
  const d = store.data, l = levelOf(d.xp), out: Near[] = []; if (l.level < TOP) out.push({ name: T('Nível {n}', { n: l.level + 1 }), text: T(prizeOf(l.level + 1).text), have: l.into, need: l.next });
  const best: Record<string, Near> = {}; for (const it of ALL_ITEMS) { const w = way(it), kind = it.how.split(':')[0]; if (w.open || !w.need || kind === 'nivel' || (kind === 'cap' && !chapterOpen(Number(it.how.split(':')[1])))) continue; const n = { name: T(it.name), text: w.text, have: w.have ?? 0, need: w.need }, ratio = n.have / n.need; if (ratio < 1 && ratio > (best[kind] ? best[kind].have / best[kind].need : -1)) best[kind] = n; }
  out.push(...Object.values(best)); const c = [1, 2, 3, 4, 5, 6, 7, 8].filter(x => chapterOpen(x)).map(x => ({ x, ...chapterStars(x) })).filter(x => x.have < x.all).sort((a, b) => b.have / b.all - a.have / a.all)[0]; if (c && !best.cap) out.push({ name: T('Capítulo {n}', { n: c.x }), text: T('{a} de {b} estrelas', { a: c.have, b: c.all }), have: c.have, need: c.all });
  return out.sort((a, b) => b.have / b.need - a.have / a.need).slice(0, 3);
}
void itemOf; void need; void starsOf; export type { LevelId };
