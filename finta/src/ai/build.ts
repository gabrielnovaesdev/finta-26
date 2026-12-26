// From a plain description to a match. The description is what a replay stores.
import { FEEL, type Feel } from '../sim/feel.ts';
import { BODIES } from '../sim/body.ts';
import { Match, type Rules } from '../sim/match.ts';
import { LEVELS, type LevelId } from '../data/levels.ts';
import { arenaOf } from '../data/arenas.ts';
import { rivalOf } from '../data/rivals.ts';
import { Rival } from './brain.ts';
import type { Look } from '../data/kit.ts';

export type Mode = 'career' | 'free' | 'cup' | 'training' | 'versus' | 'lab';
export interface Side0 { name: string; look: Look }
export interface Setup { mode: Mode; seed: number; arena: string; level: LevelId; rival: string | null; time: number; goals: number; me: Side0; foe: Side0; deck?: string[]; rules?: Partial<Rules>; classic?: boolean; plain?: boolean; feel?: Partial<Feel> }
export function build(s: Setup): Match {
  const own = s.plain ? {} : arenaOf(s.arena).own, m = new Match({ body: BODIES.B, platforms: own.platforms ?? [], ...(s.classic ? {} : { surface: own.surface ?? 'quadra', gravity: own.gravity ?? 1, fence: own.fence ?? 0, wave: own.wave ?? null, line: own.line ?? null }), time: s.time, goals: s.goals, solo: s.mode === 'training', count: s.mode === 'training' ? 1 : 240, feel: s.classic ? null : { ...FEEL, ...s.feel }, ...(s.deck ? { deckOf: s.deck } : {}), ...s.rules }, s.seed);
  if (s.mode !== 'versus' && s.mode !== 'training' && s.mode !== 'lab') { const base = LEVELS[s.level]; new Rival({ ...base, ...(s.rival ? rivalOf(s.rival).style(base) : {}) }, s.seed ^ 0x5bd1e995).join(m, 'bot'); }
  return m;
}
