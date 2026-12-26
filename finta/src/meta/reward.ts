// What a finished match leaves behind. It reads the match and writes the save, once.
import { CLASSIC } from '../data/powers.ts';
import type { LevelId } from '../data/levels.ts';
import type { Setup } from '../ai/build.ts';
import type { Match } from '../sim/match.ts';
import { levelOf, store } from './save.ts';
import * as cup from './cup.ts';

export const MULT: Record<LevelId, number> = { easy: 1, normal: 1.3, hard: 1.7, pro: 2.2 };
export interface Report { result: 'win' | 'loss' | 'tie'; gain: number; from: { level: number; into: number; next: number }; to: { level: number; into: number; next: number }; streak: number; cup: cup.Objective[]; next: string | null }
export const LADDER = ['farol', 'bigorna', 'mare', 'eclipse'];
export function settle(s: Setup, m: Match): Report {
  const d = store.data, result = m.result, goals = m.score.player, powers = m.powers.stats.player.powers, from = levelOf(d.xp);
  let bonus = 0, won: cup.Objective[] = [];
  if (s.mode === 'cup' && d.cup) { won = cup.settle(d.cup, goals, m.score.bot); bonus += won.reduce((n, o) => n + o.xp, 0); if (cup.over(d.cup) && cup.place(d.cup) === 1) d.titles[d.cup.level]++; }
  let gain = { win: 100, tie: 40, loss: 20 }[result] + goals * 15 + powers * 10 + bonus;
  if (result === 'win') { d.streak++; d.wins++; gain += 25 * Math.min(d.streak - 1, 4); if (s.level === 'pro' && s.rival === 'eclipse') d.proWins++; if (s.rival) d.stars[s.rival] = (d.stars[s.rival] ?? 0) | 1; } else d.streak = 0;
  gain = Math.round(gain * MULT[s.level]); d.xp += gain; d.matches++; d.night++; d.best = Math.max(d.best, d.streak); store.bump('goals', goals); store.bump('conceded', m.score.bot); store.bump('powers', powers);
  store.write();
  const at = LADDER.indexOf(s.rival ?? ''), next = result === 'win' && at >= 0 && at < 3 ? LADDER[at + 1] : null;
  return { result, gain, from, to: levelOf(d.xp), streak: d.streak, cup: won, next };
}
export const deck = () => CLASSIC;
