// The colour of each side, on the pitch and on the scoreboard.
import type { Side } from '../sim/field.ts';
export const SIDE_COLOR: Record<Side, string> = { player: '#57e8ff', bot: '#ff8291' };
// High contrast: blue against orange, which no common colour blindness confuses, and a shape for each side besides the colour.
export function vision(high: boolean) { SIDE_COLOR.player = high ? '#6fc8ff' : '#57e8ff'; SIDE_COLOR.bot = high ? '#ffab2e' : '#ff8291'; }
// Two teams, two colours: when the shirts are too alike, the rival side takes its second colour, or the first of a short list that can be told apart.
export const rgb = (c: string) => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, far = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => (v - rgb(b)[i]) * [.9, 1.2, .7][i]));
export function sides(mine: [string, string], his: [string, string]): Record<Side, string> { const me = Math.max(...rgb(mine[0])) < 52 ? mine[1] : mine[0]; return { player: me, bot: [...his, '#d9d2c4', '#2f78d8', '#e0a020'].find(c => Math.max(...rgb(c)) >= 52 && far(c, me) > 105) ?? '#d9d2c4' }; }
// The same colour on the board, over the head and on the powers. High contrast keeps its own pair everywhere.
export function dress(c: Record<Side, string>, high: boolean) {
  if (high) return { ...SIDE_COLOR }; for (const s of ['player', 'bot'] as Side[]) { const v = rgb(c[s]), l = (v[0] * .3 + v[1] * .59 + v[2] * .11) / 255, k = Math.max(0, .46 - l) / (1 - l); SIDE_COLOR[s] = '#' + v.map(x => Math.round(x + (255 - x) * k).toString(16).padStart(2, '0')).join(''); } return c;
}
// Long matches read as minutes, the last minute as seconds.
export const clockText = (s: number, total: number) => total > 99 && s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(s);
