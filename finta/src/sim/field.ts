// Ball and field maths. Pure: the match and the rival's forecast call the same functions.
export const W = 1120, H = 630, GROUND = 540, GOAL = 70, BAR = 175, BOUNCE = .68, MAX_BALL = 22, STEP_MS = 1000 / 60;
export type Side = 'player' | 'bot';
export const SIDES: readonly Side[] = ['player', 'bot'];
export const other = (s: Side): Side => s === 'player' ? 'bot' : 'player';
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export interface Ball { x: number; y: number; vx: number; vy: number; radius: number; gravity: number; elasticity: number; angle: number; spin: number }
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

export const lively = (f: Flight | null, v: number) => f?.type === 'elastic' ? .96 : v;
export function gravityOf(b: Ball, f: Flight | null, age: number) {
  if (f?.type === 'moon') return b.gravity * .48;
  if (f?.type === 'drop' && age >= 17) return b.gravity * 3.9;
  return b.gravity;
}
export function freeStep(b: Ball, f: Flight | null, age: number) {
  b.vy += gravityOf(b, f, age); b.vx *= .992; b.vy *= .995;
  const k = Math.min(1, MAX_BALL / (Math.hypot(b.vx, b.vy) || 1));
  b.vx *= k; b.vy *= k; b.x += b.vx; b.y += b.vy;
}
// The goal frame: post, bar and the boards above the goal.
export function frameBounce(b: Ball, bars: Bars, f: Flight | null, onHit?: () => void) {
  const left = b.x < W / 2, sign = left ? 1 : -1, d = left ? b.x : W - b.x, r = b.radius, top = GROUND - bars[left ? 'player' : 'bot'];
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
// A fast ball crosses the bar in one step, so it walks the step in short stretches and meets what is on the way.
export function travel(b: Ball, f: Flight | null, age: number, bars: Bars, meet?: (b: Ball) => void, ring?: () => void) {
  const { x, y } = b;
  freeStep(b, f, age);
  const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) / 6));
  b.x = x; b.y = y;
  for (let k = 0; k < n; k++) { b.x += b.vx / n; b.y += b.vy / n; meet?.(b); frameBounce(b, bars, f, ring); }
}
