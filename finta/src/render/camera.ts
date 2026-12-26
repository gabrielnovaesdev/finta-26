// Match camera. It only reads the match and only changes the drawing.
import { clamp, GROUND, H, W } from '../sim/field.ts';
import type { Match } from '../sim/match.ts';

const MAX = 1.5, HARD = 24, SOFT_X = 110, SOFT_Y = 60, HEAD = 34, SIDE = 34;
export interface View { zoom: number; left: number }
// Box that holds the ball and both athletes.
const subject = (m: Match) => {
  const mid = (c: { x: number; width: number }) => c.x + c.width / 2, b = m.ball;
  return { left: Math.min(b.x - b.radius, mid(m.player) - SIDE, mid(m.bot) - SIDE), right: Math.max(b.x + b.radius, mid(m.player) + SIDE, mid(m.bot) + SIDE), top: Math.min(b.y - b.radius, m.player.y - HEAD, m.bot.y - HEAD) };
};
type Box = ReturnType<typeof subject>;
// Widest zoom that still shows the box with a margin. The ground line never moves on the screen.
const fit = (box: Box, mx: number, my: number) => {
  const left = Math.max(0, box.left - mx), right = Math.min(W, box.right + mx), top = Math.max(0, box.top - my);
  return clamp(Math.min(W / (right - left), GROUND / (GROUND - Math.min(top, GROUND - 1))), 1, MAX);
};
export function follow(v: View, m: Match, dt: number): View {
  const box = subject(m), wish = fit(box, SOFT_X, SOFT_Y), limit = fit(box, HARD, HARD), ease = 1 - Math.exp(-dt / (wish < v.zoom ? .22 : .9));
  const zoom = Math.min(limit, v.zoom + (wish - v.zoom) * ease), span = W / zoom, aim = clamp((box.left + box.right) / 2 - span / 2, 0, W - span);
  let left = v.left + (aim - v.left) * (1 - Math.exp(-dt / .28)); // hard edges win over smoothing, so nobody leaves the frame
  const min = Math.max(0, Math.min(W, box.right + HARD) - span), max = Math.min(W - span, Math.max(0, box.left - HARD)); left = clamp(left, Math.min(min, max), Math.max(min, max));
  return { zoom, left };
}
export const FRAME = { W, H, GROUND };
