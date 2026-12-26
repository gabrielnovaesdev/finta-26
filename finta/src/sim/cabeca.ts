// The header as a move of its own. One button, three moves, chosen by where the body and the ball are:
// "pe" with the feet on the ground, "ar" in the middle of a jump, "peixinho" when the ball passes low in front of someone who runs.
// Pure geometry: the match, the rival and the drawing ask the same functions where the forehead is.
import { clamp } from './field.ts';
import type { Body } from './body.ts';
export type NodKind = '' | 'pe' | 'ar' | 'peixinho';
export const NOD = { steps: 20, from: 3, to: 9, rest: 8, dive: [3, 15] as const, down: 26, rise: 15 };
export const TILT = 80 * Math.PI / 180; // how far a diving body lies down
export interface Header { x: number; y: number; width: number; height: number; size: number; facing: number; vx: number; vy: number; isGrounded: boolean; nod: number; nodKind: NodKind; tilt: number; low: number }
const ease = (t: number) => t * t * (3 - 2 * t);
// Which header the button gives right now.
export function kindOf(c: Pick<Header, 'x' | 'y' | 'width' | 'height' | 'size' | 'facing' | 'vx' | 'isGrounded'>, b: { x: number; y: number }, run: number): NodKind {
  const ahead = (b.x - c.x - c.width / 2) * c.facing, below = b.y - c.y - c.height * .118, fast = c.vx * c.facing > run * .55;
  if (fast && ahead > 24 && ahead < 190 && below > (c.isGrounded ? 22 : 6) && b.y < c.y + c.height - (c.isGrounded ? 24 : -30)) return 'peixinho';
  return c.isGrounded ? 'pe' : 'ar';
}
// Hips and lean of a diving body. Near the ground it lies on it, instead of floating at the height of the waist.
export const hipsOf = (c: Header) => ({ x: c.x + c.width / 2, y: c.y + c.height * (.5 + .37 * c.low * ease(c.tilt)) });
export function skull(c: Header, B: Body) {
  const S = c.size; if (!c.tilt) return { x: c.x + c.width / 2, y: c.y + B.headY * S };
  const h = hipsOf(c), a = ease(c.tilt) * TILT, L = c.height / 2 - B.headY * S; return { x: h.x + c.facing * Math.sin(a) * L, y: h.y - Math.cos(a) * L };
}
// The forehead goes back, then forward through the ball.
export const thrust = (n: number) => n < 3 ? -5 * n / 2 : n <= 6 ? -5 + 23 * (n - 2) / 4 : n <= 9 ? 18 : Math.max(0, 18 * (1 - (n - 9) / 8));
export function brow(c: Header, B: Body, n = c.nod, kind = c.nodKind) {
  const S = c.size, h = skull(c, B); if (kind === 'peixinho') return { x: h.x + c.facing * 9 * S, y: h.y, r: (B.headR + 8) * S };
  return { x: h.x + c.facing * thrust(n) * S, y: h.y + (kind === 'ar' ? 1 : 2) * S, r: (B.headR + 6) * S };
}
// A diving body is a bar from the neck to the feet.
export function trunk(c: Header) { const h = hipsOf(c), a = ease(c.tilt) * TILT, s = Math.sin(a) * c.facing, k = Math.cos(a), H = c.height; return { x0: h.x + s * H * .26, y0: h.y - k * H * .26, x1: h.x - s * H * .48, y1: h.y + k * H * .48 }; }
// Speed of the ball: a ball above the forehead goes up, one below it is driven down. On the way down from a jump the header goes to the ground.
export function drive(c: Header, b: { y: number; vx: number; radius: number }, f: { y: number; r: number }, run: number) {
  const rel = clamp((b.y - f.y) / (f.r + b.radius) * 1.25, -1, 1), go = clamp(c.vx * c.facing / run, -1, 1.35), inbound = Math.max(0, -b.vx * c.facing), late = c.nodKind === 'peixinho' ? 0 : (c.nod - 6) * .32;
  if (c.nodKind === 'peixinho') return { vx: 13.4 + go * 1.1 + Math.min(2, inbound * .22), vy: -2.6 + rel * 3.6 };
  // Rising it goes straight and firm, falling it is hammered to the ground: the moment of the jump is the aim.
  const fall = c.nodKind === 'ar' ? clamp((c.vy - .4) / 1.6) : 0, flat = -.6 + rel * (rel < 0 ? 2.4 : 7) + late + Math.max(-4, Math.min(0, c.vy)) * .22, hammer = 3.6 + rel * 1.7 + Math.min(7, c.vy) * .3;
  if (c.nodKind === 'ar') return { vx: 11.6 + go * 1.7 + Math.min(2.8, inbound * .32), vy: flat + (hammer - flat) * fall };
  return { vx: 9.7 + go * 1.8 + Math.min(2.4, inbound * .28), vy: -1.3 + rel * (rel < 0 ? 1.7 : 6.4) + late };
}
