// The colour of each side, on the pitch and on the scoreboard.
import type { Side } from '../sim/field.ts';
export const SIDE_COLOR: Record<Side, string> = { player: '#57e8ff', bot: '#ff8291' };
// High contrast: blue against orange, which no common colour blindness confuses, and a shape for each side besides the colour.
export function vision(high: boolean) { SIDE_COLOR.player = high ? '#6fc8ff' : '#57e8ff'; SIDE_COLOR.bot = high ? '#ffab2e' : '#ff8291'; }
