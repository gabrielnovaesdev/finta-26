// Ball and field maths. Pure: the match and the rival's forecast call the same functions.
export const W = 1120, H = 630, GROUND = 540, GOAL = 70, BAR = 175, BOUNCE = .68, MAX_BALL = 22, STEP_MS = 1000 / 60;
export type Side = 'player' | 'bot';
export const SIDES: readonly Side[] = ['player', 'bot'];
export const other = (s: Side): Side => s === 'player' ? 'bot' : 'player';
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export interface Ball { x: number; y: number; vx: number; vy: number; radius: number; gravity: number; elasticity: number; angle: number; spin: number; curve?: number; wind?: number; fence?: number }
export interface Flight { side: Side; type: string; start: number; end: number; land?: number; dir?: number; stage?: number; x?: number; y?: number }
export type Bars = Record<Side, number>;
export type Point = { x: number; y: number };
export interface Platform { x: number; y: number; width: number; height: number; vx?: number; minX?: number; maxX?: number; kind?: string }

// Seeded generator. Every draw of the match comes from one of these, so a match can be played again exactly.
export class Dice {
  seed: number;
  constructor(seed: number) { this.seed = seed >>> 0 || 1; }
  next(): number {
    this.seed = this.seed + 0x6D2B79F5 >>> 0;
    let t = this.seed;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
}

// Kick path of the instep: hip and knee angles by frame, shared by contact, rival and drawing.
const LEG = [[0, 0, 0], [3, .34, 1.4], [4, -.78, .74], [5, -1.12, .34], [6, -1.42, .1], [7, -1.72, .04], [9, -1.85, .14], [13, -.53, .51], [16, 0, 0]];
export interface Footed { x: number; y: number; width: number; height: number; facing: number; scale: number }
export function foot(c: Footed, frame: number): Point {
  let hip = 0, knee = 0;
  const k = LEG.findIndex(([n]) => n >= frame);
  if (k > 0) { const [a, b, c0] = LEG[k - 1], [d, e, f] = LEG[k], t = (frame - a) / (d - a); hip = b + (e - b) * t; knee = c0 + (f - c0) * t; }
  const angle = hip + knee;
  const x = 20 - 41 * Math.sin(hip) - 43 * Math.sin(angle) + 16 * Math.cos(angle);
  const y = 159 + 41 * Math.cos(hip) + 43 * Math.cos(angle) + 16 * Math.sin(angle);
  return { x: c.x + c.width / 2 + c.facing * x * c.scale, y: c.y + c.height + (y - 251) * c.scale * .9 };
}

export const lively = (f: Flight | null, v: number) => f?.type === 'elastic' ? .96 : f?.type === 'anchor' ? v * .45 : v;
// Shots with a will of their own. All of it depends only on the age of the shot, so whoever watches can forecast it.
export const THUNDER = [26, 50], SWIRL = [14, 32], RETURN = [18, 44, 72], HIDDEN = (f: Flight | null, age: number) => f?.type === 'swirl' && age >= SWIRL[0] && age < SWIRL[1];
// Mirage: two false balls leave with the real one, above and below, and fade in a little over a second.
export const FAKES = [1, -1], fakeAt = (age: number, k: number) => k * Math.min(age * 3.1, 84);
const held = (f: Flight | null, age: number) => f?.type === 'thunder' && age >= THUNDER[0] && age < THUNDER[1] || HIDDEN(f, age);
function will(b: Ball, f: Flight, age: number) {
  const d = f.dir ?? 1;
  if (f.type === 'thunder' && age === THUNDER[1]) { b.vx = d * 3.2; b.vy = 14; }
  if (f.type === 'boomerang' && age > RETURN[0] && age <= RETURN[2]) b.vx += (age <= RETURN[1] ? -.92 : 1.08) * d;
  if (f.type === 'snake' && age < 84) b.vy += Math.cos(age * .33) * 1.05;
  if (f.type === 'swirl' && age === SWIRL[1]) { b.x = clamp(b.x + b.vx * 17, GOAL + b.radius + 24, W - GOAL - b.radius - 24); b.y = clamp(b.y + b.vy * 17 + .5 * b.gravity * 289, b.radius + 6, GROUND - b.radius - 2); b.vy += b.gravity * 17; }
}
export function gravityOf(b: Ball, f: Flight | null, age: number) {
  if (f?.type === 'moon') return b.gravity * .48;
  if (f?.type === 'drop' && age >= 17) return b.gravity * 3.9;
  if (f?.type === 'anchor') return b.gravity * 2.1;
  if (f?.type === 'drill' && (f.stage ?? 0) < 4) return b.gravity * 2.2;
  if (f?.type === 'boomerang' && age <= RETURN[2]) return b.gravity * .55;
  if (f?.type === 'snake' && age < 84) return b.gravity * .55;
  return b.gravity;
}
export function freeStep(b: Ball, f: Flight | null, age: number) {
  if (held(f, age)) return;
  if (f) will(b, f, age);
  b.vy += gravityOf(b, f, age);
  // Spin bends the path: rolling forward dips, rolling back floats.
  if (b.curve) { const k = b.curve * b.spin, ax = -k * b.vy; b.vy += k * b.vx; b.vx += ax; b.spin *= .994; }
  if (b.wind && b.y < GROUND - 48) b.vx += b.wind;
  b.vx *= .992; b.vy *= .995;
  const k = Math.min(1, MAX_BALL / (Math.hypot(b.vx, b.vy) || 1));
  b.vx *= k; b.vy *= k; b.x += b.vx; b.y += b.vy;
}
// Bounce of the new physics: each floor gives back its share and trades spin for speed.
export function floor(b: Ball, s: { bounce: number; roll: number; grip: number }, f: Flight | null) {
  b.y = GROUND - b.radius; const hard = Math.abs(b.vy);
  if (f?.type === 'drill' && (f.stage ?? 0) < 3) { b.vy = -3.3; f.stage = (f.stage ?? 0) + 1; b.vx = Math.sign(b.vx || f.dir || 1) * Math.max(Math.abs(b.vx) * .99, 9); return; }
  b.vy = hard < .35 ? 0 : -hard * (f?.type === 'elastic' ? .96 : f?.type === 'anchor' ? .22 : s.bounce);
  const slip = b.vx - b.spin * b.radius, bite = s.grip * Math.min(1, .25 + hard * .16); b.vx -= slip * bite * .5; b.spin += slip * bite * 1.4 / b.radius; b.vx *= hard < 1 ? 1 - (1 - s.roll) * .72 : s.roll;
  if (!b.vy) b.spin += (b.vx / b.radius - b.spin) * .4;
}
// The goal frame: post, bar and the boards above the goal.
export function frameBounce(b: Ball, bars: Bars, f: Flight | null, onHit?: () => void) {
  const left = b.x < W / 2, sign = left ? 1 : -1, d = left ? b.x : W - b.x, r = b.radius, top = GROUND - bars[left ? 'player' : 'bot'];
  if (b.curve) return roundBar(b, f, left, sign, d, top, onHit);
  if (d < r && b.y < top) { onHit?.(); b.x = left ? r : W - r; b.vx = sign * Math.abs(b.vx) * lively(f, .8); }
  if (d < GOAL + r + 4 && Math.abs(b.y - top) < r + 3) {
    onHit?.();
    if (d >= GOAL && Math.abs(b.y - top) < r * .85) {
      b.x = left ? GOAL + r + 4 : W - GOAL - r - 4; b.vx = sign * Math.max(.6, Math.abs(b.vx) * lively(f, .75));
    } else {
      const dir = b.y < top ? -1 : 1; b.y = top + dir * (r + 3); b.vy = dir * Math.abs(b.vy) * lively(f, .75);
      if (Math.abs(b.vx) < .6) b.vx = sign * .6;
    }
  }
}
// New physics: the bar is round, so the point of contact decides where the ball goes.
function roundBar(b: Ball, f: Flight | null, left: boolean, sign: number, d: number, top: number, onHit?: () => void) {
  const r = b.radius; if (d < r && b.y < top) { onHit?.(); b.x = left ? r : W - r; b.vx = sign * Math.abs(b.vx) * lively(f, b.fence ?? .8); return; }
  const c = clamp(d, 0, GOAL), nx = d - c, ny = b.y - top, dist = Math.hypot(nx, ny), R = r + 4; if (dist >= R) return;
  onHit?.(); const ux = dist ? nx / dist : 0, uy = dist ? ny / dist : -1; b.x = left ? c + ux * R : W - c - ux * R; b.y = top + uy * R;
  const v = sign * b.vx, dot = v * ux + b.vy * uy; if (dot < 0) { const k = 1 + lively(f, .76); b.vx = sign * (v - k * dot * ux); b.vy -= k * dot * uy; }
  if (uy < -.5 && sign * b.vx < .6) b.vx = sign * .6; // it never rests on the bar
}
// A clothesline takes part of the speed of a ball that goes through it.
export function cross(b: Ball, y0: number, l: { x0: number; x1: number; y: number; drag: number }) { if (b.x < l.x0 || b.x > l.x1 || (y0 - l.y) * (b.y - l.y) >= 0) return false; b.vx *= l.drag; b.vy *= l.drag; b.spin *= .5; return true; }
// A fast ball crosses the bar in one step, so it walks the step in short stretches and meets what is on the way.
export function travel(b: Ball, f: Flight | null, age: number, bars: Bars, meet?: (b: Ball) => void, ring?: () => void) {
  if (held(f, age)) return;
  if (f?.type === 'swirl' && age === SWIRL[1]) { will(b, f, age); return; }
  const { x, y } = b;
  freeStep(b, f, age);
  const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) / 6));
  b.x = x; b.y = y;
  for (let k = 0; k < n; k++) { b.x += b.vx / n; b.y += b.vy / n; meet?.(b); frameBounce(b, bars, f, ring); }
}
