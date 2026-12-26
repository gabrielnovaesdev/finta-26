// What a body cannot enter: the net on top of each goal and the platforms. A body is a box as wide as its shoulders.
import { GOAL, GROUND, W, clamp, type Bars, type Platform } from './field.ts';
export interface Box { x0: number; x1: number; y0: number; y1: number; vx: number; goal?: 1 | -1 }
export const SHOULDER = 17; // half of a body, in pixels, at normal size
export const roofs = (bars: Bars): Box[] => [{ x0: -60, x1: GOAL + 3, y0: GROUND - bars.player - 4, y1: GROUND - bars.player + 4, vx: 0, goal: 1 }, { x0: W - GOAL - 3, x1: W + 60, y0: GROUND - bars.bot - 4, y1: GROUND - bars.bot + 4, vx: 0, goal: -1 }];
export const boards = (list: Platform[]): Box[] => list.map(p => ({ x0: p.x, x1: p.x + p.width, y0: p.y, y1: p.y + p.height, vx: p.vx ?? 0 }));
// The energy barrier in front of a goal stops the rival as it stops the ball. Its owner walks through.
export const fence = (owner: 'player' | 'bot'): Box => owner === 'player' ? { x0: 123, x1: 143, y0: GROUND - 102, y1: GROUND + 40, vx: 0 } : { x0: W - 143, x1: W - 123, y0: GROUND - 102, y1: GROUND + 40, vx: 0 };
interface Solid { x: number; y: number; vx: number; vy: number; width: number; height: number; size: number; isGrounded: boolean; rising: boolean }
// Returns how hard the head met something, or 0.
export function keepOut(c: Solid, was: { x: number; y: number }, list: Box[], most = 9): number {
  let bonk = 0; const half = SHOULDER * c.size;
  for (const k of list) {
    const mid = c.x + c.width / 2, over = Math.min(mid + half - k.x0, k.x1 - mid + half), deep = Math.min(c.y + c.height - k.y0, k.y1 - c.y); if (over <= 0 || deep <= .01) continue;
    const mid0 = was.x + c.width / 2, beside = Math.min(mid0 + half - k.x0 + k.vx, k.x1 - k.vx - mid0 + half) <= 2.5, head0 = was.y, feet0 = was.y + c.height;
    if (!beside && head0 >= k.y1 - 7 && !c.isGrounded) { c.y = k.y1; if (c.vy < 0) { bonk = Math.max(bonk, -c.vy); c.vy = Math.min(1, -c.vy * .18); } c.rising = false; continue; } // the head meets it from below
    if (k.goal && feet0 <= k.y0 + 9) { c.y = k.y0 - c.height; if (c.vy > 0) c.vy = 0; c.x += k.goal * 2.6; c.vx = k.goal * Math.max(2.6, c.vx * k.goal); continue; } // nobody camps on the net
    if (!k.goal && feet0 <= k.y0 + 9 && c.vy >= 0 && over > 8) continue; // about to land: the platform itself takes it
    const right = mid > (k.x0 + k.x1) / 2, out = right ? k.x1 + half - mid : k.x0 - half - mid; c.x += clamp(out, -most, most); if (Math.sign(c.vx) === -Math.sign(out)) c.vx = k.vx; // from the side
  }
  return bonk;
}
