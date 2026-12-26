// Rival levels. A style (data/rivals.ts) bends these numbers, never the rules of the pitch.
export interface Level {
  speed: number; reaction: number; replan: number; horizon: number; error: number; timing: number; header: number; block: number; shot: number;
  hold?: number; bite?: number; pace?: Record<string, number>;
  // Habits of the rivals of the career. Each one is a strength or a weakness a person can see and use.
  quirks?: boolean;  // set by the builder when any habit below is present
  leash?: number;    // never goes further than this from its goal
  turnLag?: number;  // steps it needs to change direction; with slide it keeps running the old way
  slide?: boolean;
  under?: number;    // chance of jumping over a low shot
  tired?: number;    // speed left in the last 20 seconds
  starved?: number;  // timing left with no power on the pitch
  lure?: boolean;    // leaves everything for a power
  patience?: boolean; // keeps a shot power until it is close
  still?: number;    // timing left with a stopped ball
  shy?: number;      // speed left in a body fight
  loft?: boolean;    // waits for the high contact
  flat?: boolean;    // takes the low contact
  after?: number;    // speed left right after the wind of the place
  smug?: number;     // timing left while it is winning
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
