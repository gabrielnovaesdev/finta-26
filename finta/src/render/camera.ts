// Match camera. It only reads the match and only changes the drawing.
import { clamp, GROUND, H, W } from '../sim/field.ts';
import type { Match } from '../sim/match.ts';

const MAX = 1.5, HARD = 24, SOFT_X = 110, SOFT_Y = 60, HEAD = 34, SIDE = 34;
export interface View { zoom: number; left: number }
// Box that holds the ball and both athletes.
const subject = (m: Match) => {
  const mid = (c: { x: number; width: number }) => c.x + c.width / 2, b = m.ball;
  return { left: Math.min(b.x - b.radius, m.extra ? m.extra.x - m.extra.radius : b.x, mid(m.player) - SIDE, mid(m.bot) - SIDE), right: Math.max(b.x + b.radius, m.extra ? m.extra.x + m.extra.radius : b.x, mid(m.player) + SIDE, mid(m.bot) + SIDE), top: Math.min(b.y - b.radius, m.player.y - HEAD, m.bot.y - HEAD) };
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
// Moments when the camera leaves the play: the entrance, the frozen kick of a power, the one who scored, the replay.
export class Cine {
  private x = W / 2; private zoom = 1; private w = 0;
  cut() { this.w = 0; }
  mix(base: View, m: Match, o: { dt: number; since: number; first: boolean; replay: boolean; on: boolean }): View {
    const mid = (s: 'player' | 'bot') => m[s].x + m[s].width / 2, b = m.ball, tall = GROUND / Math.max(150, GROUND - b.y + 60); // never so close that a high ball leaves the frame
    let x = this.x, zoom = 0, rate = 7;
    if (!o.on) zoom = 0;
    else if (o.replay) { const s = Math.abs(mid('player') - b.x) < Math.abs(mid('bot') - b.x) ? 'player' : 'bot', a = Math.min(b.x, mid(s)) - 90, z = Math.max(b.x, mid(s)) + 90; x = (a + z) / 2; zoom = clamp(Math.min(W / (z - a), tall), 1, 1.9); rate = 6; }
    else if (m.phase === 'count' && o.first && m.rules.count > 100) { const t = o.since; if (t < 1.15) { x = mid('player') + 40; zoom = 2.25 - t * .12; } else if (t < 2.3) { x = mid('bot') - 40; zoom = 2.25 - (t - 1.15) * .12; } rate = 11; if (t < .05) { this.x = x; this.zoom = zoom; this.w = 1; } }
    else if (m.powers.freeze > 0) { x = b.x; zoom = Math.max(base.zoom, Math.min(2.1, base.zoom * 1.22, tall)); rate = 16; }
    else if (m.phase === 'goal' && o.since > .28) { const s = m.player.celebrate > 0 ? 'player' : 'bot'; if (m[s].celebrate > 0) { x = mid(s); zoom = 1.85; rate = 5; } }
    const k = 1 - Math.exp(-o.dt * rate), want = zoom ? 1 : 0; if (this.w < .02 && want) { this.x = base.left + W / base.zoom / 2; this.zoom = base.zoom; }
    if (want) { this.x += (x - this.x) * k; this.zoom += (zoom - this.zoom) * k; } this.w += (want - this.w) * (want ? k : 1 - Math.exp(-o.dt * 4.5)); if (this.w < .004) return base;
    const z = Math.exp(Math.log(base.zoom) + (Math.log(this.zoom) - Math.log(base.zoom)) * this.w), span = W / z, c0 = base.left + W / base.zoom / 2, c = c0 + (this.x - c0) * this.w; return { zoom: z, left: clamp(c - span / 2, 0, W - span) };
  }
}
export const FRAME = { W, H, GROUND };
