// Match camera. It only reads the match and only changes the drawing.
import { clamp, GROUND, H, W, type Side } from '../sim/field.ts';
import type { Match } from '../sim/match.ts';
import { between, flat, wx, wy, type Rig } from './mundo.ts';
import type { Cut } from './reprise.ts';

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
// Moments when the camera leaves the play: the entrance, the frozen kick of a power, the goal, the replay.
// A shot says where the camera should be now; the camera walks there, or jumps when the shot is a cut. Between shots it walks back to the match.
interface Shot { id: string; rig: Rig; rate: number; cut?: boolean }
export interface Take { dt: number; since: number; first: boolean; on: boolean; film: boolean; slow: boolean; cut?: Cut | null; index?: number }
export class Cine {
  private rig: Rig = flat(1, 0); private w = 0; private id = ''; private t = 0; private hold: { side: Side; left: number } | null = null;
  cut() { this.w = 0; this.id = ''; this.hold = null; }
  // A power that is not a kick has its moment when it is won.
  won(side: Side) { this.hold = { side, left: .46 }; }
  take(base: Rig, m: Match, o: Take): Rig {
    if (this.hold && (this.hold.left -= o.dt) <= 0) this.hold = null;
    const s = o.on ? this.shot(base, m, o) : null, back = this.id === 'poder' || this.id === 'ganho' ? 7 : 4.5;
    if (s) {
      if (s.id !== this.id) { this.id = s.id; this.t = 0; if (s.cut) { this.rig = s.rig; this.w = 1; } else if (this.w < .02) this.rig = { ...base }; }
      const k = 1 - Math.exp(-o.dt * s.rate); this.t += o.dt; this.rig = between(this.rig, s.rig, k); this.w += (1 - this.w) * k; this.back = back;
    } else { if (this.id) { this.back = back; this.id = ''; } this.w *= Math.exp(-o.dt * this.back); }
    return this.w < .004 ? base : between(base, this.rig, this.w);
  }
  private back = 4.5;
  private shot(base: Rig, m: Match, o: Take): Shot | null {
    const mid = (s: Side) => m[s].x + m[s].width / 2, b = m.ball, near = GROUND / Math.max(150, GROUND - b.y + 60), zoom0 = 11.2 / (base.high * 16 / 9); // never so close that a high ball leaves the frame
    const side = (x: number, zoom: number) => flat(zoom, clamp(x - W / zoom / 2, 0, W - W / zoom));
    if (o.cut) return o.film ? this.again(m, o.cut, o.index ?? 0) : { id: 'replay', rate: 6, rig: (() => { const s = Math.abs(mid('player') - b.x) < Math.abs(mid('bot') - b.x) ? 'player' : 'bot', a = Math.min(b.x, mid(s)) - 90, z = Math.max(b.x, mid(s)) + 90; return side((a + z) / 2, clamp(Math.min(W / (z - a), near), 1, 1.9)); })() };
    if (m.phase === 'count' && o.first && m.rules.count > 100) { const t = o.since; return t < 1.15 ? { id: 'entrada', cut: true, rate: 11, rig: side(mid('player') + 40, 2.25 - t * .12) } : t < 2.3 ? { id: 'entrada', rate: 11, rig: side(mid('bot') - 40, 2.25 - (t - 1.15) * .12) } : null; }
    if (m.powers.freeze > 0) {
      const f = m.powers.flight; if (f && o.film && o.slow) return { id: 'poder', rate: 22, rig: this.strike(m, f.side, .16 + .52 * Math.min(1, (this.id === 'poder' ? this.t : 0) / .5), 2.35) };
      if (this.id !== 'poder') return { id: 'impacto', rate: 16, rig: side(b.x, Math.max(zoom0, Math.min(2.1, zoom0 * 1.22, near))) };
    }
    if (this.hold && o.film && m.phase === 'play') { const s = this.hold.side, c = m[s]; return { id: 'ganho', rate: 9, rig: { ...this.person(m, s, 3.1), yaw: c.facing * .26, eye: 1.0 } }; }
    if (m.phase === 'goal') {
      const s: Side = m.player.celebrate > 0 ? 'player' : 'bot'; if (m[s].celebrate <= 0) return null; if (!o.film) return o.since > .28 ? { id: 'festa', rate: 5, rig: side(mid(s), 1.85) } : null;
      if (o.slow && (this.id !== 'festa' && !(this.id === 'rede' && this.t > .72))) return { id: 'rede', rate: 6.5, rig: this.net(m, 3.2 - Math.min(1, this.t) * .5) };
      return o.slow || o.since > .2 ? { id: 'festa', cut: o.slow, rate: 8, rig: this.party(m, s) } : null;
    }
    return null;
  }
  // One athlete, whole, with air above the head. The camera goes up with a jump, a little less than the athlete.
  private person(m: Match, s: Side, high: number): Rig { const c = m[s], up = Math.max(0, wy(c.y + c.height)); return { x: clamp(wx(c.x + c.width / 2), -4.6, 4.6), y: high * .35 + up * .93, high, eye: .7 + up * .5, far: high * 2.5, yaw: 0, pitch: 0, roll: 0 }; }
  // In front of who strikes, low, turning around the frozen touch.
  private strike(m: Match, s: Side, turn: number, high: number, f: number = m[s].facing): Rig {
    const c = m[s], b = m.ball, bx = wx(b.x), by = wy(b.y), x = wx(c.x + c.width / 2); if (x * f > 2.3) turn *= -.8; // right before the goal the camera stays on the pitch: the goal is what lies ahead, not what is in the way
    const up = Math.max(0, wy(c.y + c.height)), top = Math.max(up + 1.15, Math.min(by + .3, up + 2)), h = Math.max(high, (top - up) * 1.75); return { x: x + clamp(bx - x, -1, 1) * .5, y: up * .85 + h * .33, high: h, eye: .55 + up * .55, far: h * 2.3, yaw: f * turn, pitch: 0, roll: -f * .035 };
  }
  // From behind the net: the ball comes at the lens.
  private net(m: Match, high: number): Rig { const d = m.ball.x > W / 2 ? 1 : -1; return { x: d * (4.95 - (high - 2.6) * .5), y: high * .355, high, eye: 1.15, far: high * 2.4, yaw: d * .60, pitch: 0, roll: d * .02 }; }
  // The one who scored, from below, on the free side of the picture.
  private party(m: Match, s: Side): Rig { const r = this.person(m, s, 2.35), x = m[s].x + m[s].width / 2 - W / 2, d = Math.sign(x) || 1, by = Math.abs(x) > 250 ? -1 : 1; /* beside the goal the camera stands on the pitch, so no post comes between */ return { ...r, x: r.x + (s === 'player' ? -.42 : .42), eye: .5, yaw: d * by * (.46 - Math.min(1, this.t) * .16) }; }
  private again(m: Match, c: Cut, index: number): Shot {
    const id = 'r' + index, t = this.id === id ? this.t : 0, by = wy(m.ball.y), bx = wx(m.ball.x);
    if (c.kind === 'chute') return { id, cut: true, rate: 5, rig: this.strike(m, c.side, .72 - Math.min(1, t / 2) * .30, 2.5, c.face) };
    if (c.kind === 'voo') { const y = Math.max(1.1, by), high = Math.max(3.2, by + 1.1); return { id, cut: true, rate: 7, rig: { x: clamp(bx, -4.4, 4.4), y: Math.max(high * .36, y * .72), high, eye: 1.5, far: high * 2.4, yaw: c.dir * .34, pitch: 0, roll: 0 } }; }
    if (c.kind === 'festa') return { id, cut: true, rate: 5, rig: this.party(m, c.side) };
    return { id, cut: true, rate: 5, rig: this.net(m, Math.max(3.3 - Math.min(1, t / 1.8) * .7, by + .7)) };
  }
}
export const FRAME = { W, H, GROUND };
