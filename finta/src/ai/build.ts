// From a plain description to a match. The description is what a replay stores.
import { FEEL, type Feel } from '../sim/feel.ts';
import { BODIES } from '../sim/body.ts';
import { Match, type Rules } from '../sim/match.ts';
import { LEVELS, type LevelId } from '../data/levels.ts';
import { arenaOf } from '../data/arenas.ts';
import { rivalOf } from '../data/rivals.ts';
import type { Level } from '../data/levels.ts';
import { Rival } from './brain.ts';
import type { Look } from '../data/kit.ts';

export type Mode = 'career' | 'free' | 'cup' | 'training' | 'versus' | 'lab';
export interface Side0 { name: string; look: Look }
export interface Setup { mode: Mode; seed: number; arena: string; level: LevelId; rival: string | null; time: number; goals: number; me: Side0; foe: Side0; deck?: string[]; rules?: Partial<Rules>; classic?: boolean; plain?: boolean; contract?: string; habits?: number[]; feel?: Partial<Feel> }
// SOMBRA copies four habits of the player: where they stay, how much they jump, head the ball and press.
const mirror = (l: Level, h: number[] = []): Partial<Level> => h.length < 4 ? {} : { hold: Math.min(.72, Math.max(.4, 1 - h[0])), header: Math.min(1, Math.max(.2, h[1])), block: Math.min(1, Math.max(.15, h[2])), timing: Math.min(1, Math.max(.6, h[3])), speed: Math.max(l.speed, 4.4) };
const QUIRKS = ['tired', 'after', 'shy', 'still', 'starved', 'smug', 'lure'] as const;
export function rivalFor(s: Pick<Setup, 'rival' | 'level' | 'classic' | 'habits'>, seed: number): Rival {
  const base = LEVELS[s.level], r = s.rival ? rivalOf(s.rival) : null, mark = (o: Partial<Level>): Level => { const l = { ...base, ...o }; return QUIRKS.some(q => l[q]) ? { ...l, quirks: true } : l; };
  const b = new Rival(mark(r?.id === 'sombra' ? mirror(base, s.habits) : { ...r?.style(base), ...(s.classic ? {} : r?.more) }), seed); if (r?.turn && !s.classic) b.turn = { of: r.turn, level: mark({ ...r.turn.style(base), ...r.more }) }; return b;
}
export function build(s: Setup): Match {
  const own = s.plain ? {} : arenaOf(s.arena).own, m = new Match({ body: BODIES.B, platforms: own.platforms ?? [], ...(s.classic ? {} : { surface: own.surface ?? 'quadra', gravity: own.gravity ?? 1, fence: own.fence ?? 0, wave: own.wave ?? null, line: own.line ?? null }), time: s.time, goals: s.goals, solo: s.mode === 'training', count: s.mode === 'training' ? 1 : 240, feel: s.classic ? null : { ...FEEL, ...s.feel }, ...(s.deck ? { deckOf: s.deck } : {}), ...s.rules }, s.seed);
  if (s.mode !== 'versus' && s.mode !== 'training' && s.mode !== 'lab') rivalFor(s, s.seed ^ 0x5bd1e995).join(m, 'bot');
  return m;
}
