// Rival levels. A style (data/rivals.ts) bends these numbers, never the rules of the pitch.
export interface Level {
  speed: number; reaction: number; replan: number; horizon: number; error: number; timing: number; header: number; block: number; shot: number;
  hold?: number; bite?: number; pace?: Record<string, number>;
}
export type LevelId = 'easy' | 'normal' | 'hard' | 'pro';
export const LEVELS: Record<LevelId, Level> = {
  easy: { speed: 3.3, reaction: 16, replan: 9, horizon: 34, error: 30, timing: .5, header: .35, block: .25, shot: 3 },
  normal: { speed: 3.9, reaction: 10, replan: 5, horizon: 52, error: 16, timing: .72, header: .65, block: .55, shot: 1.25 },
  hard: { speed: 4.3, reaction: 6, replan: 3, horizon: 72, error: 8, timing: .9, header: .85, block: .8, shot: .35 },
  pro: { speed: 4.6, reaction: 3, replan: 1, horizon: 90, error: 3, timing: .97, header: .97, block: .95, shot: .15 },
};
export const LEVEL_IDS = Object.keys(LEVELS) as LevelId[];
export const LEVEL_NAMES: Record<LevelId, string> = { easy: 'Fácil', normal: 'Normal', hard: 'Difícil', pro: 'Profissional' };
