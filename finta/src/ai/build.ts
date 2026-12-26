// From a plain description to a match. The description is what a replay stores.
import { FEEL, type Feel } from '../sim/feel.ts';
import { BODIES } from '../sim/body.ts';
import { Match, type Rules } from '../sim/match.ts';
import { LEVELS, type LevelId } from '../data/levels.ts';
import { arenaOf } from '../data/arenas.ts';
import { rivalOf } from '../data/rivals.ts';
import type { Level } from '../data/levels.ts';
import { modOf } from '../data/variacoes.ts';
import { ruleOf, type Own } from '../data/minhas.ts';
import { Rival } from './brain.ts';
import type { Look } from '../data/kit.ts';

export type Mode = 'career' | 'free' | 'cup' | 'training' | 'versus' | 'lab' | 'survival' | 'skill' | 'daily' | 'online' | 'league';
export interface Side0 { name: string; look: Look }
export interface Setup { mode: Mode; seed: number; arena: string; level: LevelId; rival: string | null; time: number; goals: number; me: Side0; foe: Side0; deck?: string[]; rules?: Partial<Rules>; classic?: boolean; plain?: boolean; contract?: string; habits?: number[]; mods?: string[]; start?: { score: [number, number]; timer: number }; day?: number; skill?: string; first?: boolean; feel?: Partial<Feel>; place?: Own }
// SOMBRA copies four habits of the player: where they stay, how much they jump, head the ball and press.
const mirror = (l: Level, h: number[] = []): Partial<Level> => h.length < 4 ? {} : { hold: Math.min(.72, Math.max(.4, 1 - h[0])), header: Math.min(1, Math.max(.2, h[1])), block: Math.min(1, Math.max(.15, h[2])), timing: Math.min(1, Math.max(.6, h[3])), speed: Math.max(l.speed, 4.4) };
const QUIRKS = ['tired', 'after', 'shy', 'still', 'starved', 'smug', 'lure'] as const;
export function rivalFor(s: Pick<Setup, 'rival' | 'level' | 'classic' | 'habits'>, seed: number): Rival {
  const base = LEVELS[s.level], r = s.rival ? rivalOf(s.rival) : null, mark = (o: Partial<Level>): Level => { const l = { ...base, ...o }; return QUIRKS.some(q => l[q]) ? { ...l, quirks: true } : l; };
  const b = new Rival(mark(r?.id === 'sombra' ? mirror(base, s.habits) : { ...r?.style(base), ...(s.classic ? {} : r?.more) }), seed); if (r?.turn && !s.classic) b.turn = { of: r.turn, level: mark({ ...r.turn.style(base), ...r.more }) }; return b;
}
export function build(s: Setup): Match {
  const mods = (s.mods ?? []).map(modOf).filter(x => !!x), own = s.plain || mods.some(x => x.plain) ? {} : s.place ? ruleOf(s.place) : arenaOf(s.arena).own, bend = Object.assign({}, ...mods.map(x => x.rules ?? {})), deck = mods.find(x => x.deck)?.deck ?? s.deck; if (bend.gravity && own.gravity) bend.gravity *= own.gravity;
  const m = new Match({ body: BODIES.B, platforms: own.platforms ?? [], ...(s.classic ? {} : { surface: own.surface ?? 'quadra', gravity: own.gravity ?? 1, fence: own.fence ?? 0, wave: own.wave ?? null, line: own.line ?? null }), time: s.time, goals: mods.find(x => x.goals)?.goals ?? s.goals, solo: s.mode === 'training' || s.mode === 'skill' && !s.rival, count: s.mode === 'training' || s.mode === 'skill' ? 1 : 240, feel: s.classic ? null : { ...FEEL, ...s.feel }, ...(deck ? { deckOf: deck } : {}), ...bend, ...s.rules }, s.seed);
  if (s.start) { m.score.player = s.start.score[0]; m.score.bot = s.start.score[1]; m.timer = s.start.timer; }
  if (!['versus', 'training', 'lab', 'online'].includes(s.mode) && (s.mode !== 'skill' || s.rival)) rivalFor(s, s.seed ^ 0x5bd1e995).join(m, 'bot');
  return m;
}
