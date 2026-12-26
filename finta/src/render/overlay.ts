// What stays flat over the 3D pitch: power targets, training marks and names. Match pixels, sharp at any size.
import { POWERS } from '../data/powers.ts';
import { GOAL, GROUND, SIDES, W, clamp, freeStep, type Ball, type Side } from '../sim/field.ts';
import { wx, wy } from './mundo';
import type { Scene3 } from './stage';

export const SIDE_COLOR: Record<Side, string> = { player: '#57e8ff', bot: '#ff8291' };
const paths: Record<string, Path2D> = {}; const icon = (t: string) => paths[t] ??= new Path2D(POWERS[t].icon);
export function overlay(c: CanvasRenderingContext2D, v: { left: number; right: number; top: number; bottom: number }, k: Scene3, o: { bx: number; by: number; now: number; lift(s: Side): number }) {
  const cv = c.canvas, z = cv.width / ((v.right - v.left) * 100), P = k.m.powers, t = P.tick, pulse = k.still ? 0 : Math.sin(t * .13);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  // x: match px 0 sits at wx(0); y: the ground sits at world 0.
  c.setTransform(z, 0, 0, z, (wx(0) - v.left) * 100 * z, (v.top - wy(0)) * 100 * z); c.lineCap = c.lineJoin = 'round';
  for (const s of SIDES) { const w = P.buffs[s]; if (!w) continue; const a = k.m[s]; c.strokeStyle = SIDE_COLOR[s]; c.lineWidth = 3; c.beginPath(); c.ellipse(a.x + a.width / 2, a.y + a.height + 2, 31 + pulse * 2, 5, 0, 0, 7); c.stroke(); if (w.type === 'wall') wall(c, s, t, w.start, w.hits); }
  const i = P.item;
  if (i) {
    const wait = t < i.ready, col = wait ? '#dbe8fa' : '#ffda69'; c.save(); c.translate(i.x, i.y); c.fillStyle = '#071329e6'; c.beginPath(); c.arc(0, 0, i.r, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = col; c.globalAlpha = wait ? .55 : i.end - t < 120 ? .7 + .29 * pulse : 1; c.stroke();
    c.beginPath(); c.arc(0, 0, i.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp((i.end - t) / 480)); c.stroke(); c.lineWidth = 2.8; c.stroke(icon(i.type));
    const below = k.m.platforms.some(p => i.x + 76 > p.x && i.x - 76 < p.x + p.width) ? 48 : -42; label(c, POWERS[i.type].name, 0, below, 13, col); c.restore();
  }
  const f = P.flight;
  if (f) { c.save(); c.translate(o.bx, o.by); c.lineWidth = 3; c.strokeStyle = ({ fire: '#ff7534', moon: '#9ebaff', drop: '#5effb4', elastic: '#e6ff59' } as Record<string, string>)[f.type] ?? '#ffda69'; c.beginPath(); c.arc(0, 0, k.m.ball.radius + 6 + 2 * pulse, 0, 7); c.stroke(); c.restore(); if (f.land && t - f.start < 40) { c.fillStyle = '#5effb4'; c.fillRect(f.land - 17, 536, 34, 4); } }
  if (k.mark) marks(c, k, o);
  for (const s of k.m.rules.solo ? ['player'] as Side[] : SIDES) { const a = k.m[s], x = clamp(a.x + a.width / 2, 40, W - 40), y = Math.max(20, a.y - 15 - a.height * o.lift(s)); label(c, k.names[s].toUpperCase(), x, y - 8, 12, '#f3f6fa'); c.beginPath(); c.moveTo(x - 5.5, y - 3); c.lineTo(x + 5.5, y - 3); c.lineTo(x, y + 3.5); c.closePath(); c.lineWidth = 2.5; c.strokeStyle = '#070c18'; c.stroke(); c.fillStyle = SIDE_COLOR[s]; c.fill(); }
}
function label(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, col: string) { c.font = `800 ${size}px Outfit, "Segoe UI", sans-serif`; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = '#070c18e6'; c.fillStyle = col; c.strokeText(text, x, y); c.fillText(text, x, y); }
function wall(c: CanvasRenderingContext2D, s: Side, t: number, start: number, hits: number) {
  c.save(); if (s === 'bot') { c.translate(W, 0); c.scale(-1, 1); } c.globalAlpha = t < start ? .38 : .92; c.translate(133, GROUND); c.scale(1, clamp((t - start) / 24, .1, 1));
  c.fillStyle = '#101e3f'; c.strokeStyle = SIDE_COLOR[s]; c.lineWidth = 3; c.beginPath(); c.roundRect(-13, -102, 26, 102, 7); c.fill(); c.stroke(); c.globalAlpha *= .5; c.beginPath(); for (let y = -84; y < 0; y += 18) { c.moveTo(-13, y); c.lineTo(13, y); } c.stroke();
  if (hits === 1) { c.globalAlpha = 1; c.strokeStyle = '#ffbd37'; c.stroke(new Path2D('M-13 -73L9 -58L-9 -43L13 -24')); } c.restore();
}
let arc: { x: number; y: number }[] | null = null;
function marks(c: CanvasRenderingContext2D, k: Scene3, o: { now: number; bx: number }) {
  const m = k.mark; if (m.busy) return; const bob = k.still ? 0 : Math.sin(o.now * .005) * 3, teal = '#69f5da';
  const pin = (x: number, y: number) => { c.beginPath(); c.moveTo(x - 9, y - 9 + bob); c.lineTo(x, y + bob); c.lineTo(x + 9, y - 9 + bob); c.strokeStyle = '#070c18'; c.lineWidth = 8; c.stroke(); c.strokeStyle = teal; c.lineWidth = 4; c.stroke(); };
  if (m.x !== undefined) { c.fillStyle = '#69f5da2b'; c.strokeStyle = teal; c.lineWidth = 2.5; c.beginPath(); c.ellipse(m.x, GROUND + 3, m.half, 7, 0, 0, 7); c.fill(); c.stroke(); if (m.hold) { c.fillStyle = teal; c.beginPath(); c.ellipse(m.x, GROUND + 3, m.half * Math.min(1, m.hold), 7, 0, 0, 7); c.fill(); } if (m.pin && Math.abs(o.bx - m.x) > m.half) pin(m.x, GROUND - 22); }
  if (m.goal) { c.strokeStyle = teal; c.lineWidth = 3; c.setLineDash([9, 7]); c.strokeRect(W - GOAL + 6, GROUND - 167, GOAL - 12, 161); c.setLineDash([]); pin(W - GOAL / 2, GROUND - 191); }
  if (m.spot) { if (!arc) { const b = { ...k.m.ball, x: 345, y: GROUND - k.m.ball.radius, vx: 10.8, vy: -8.6 } as Ball; arc = []; while (b.x < 523 && arc.length < 60) { freeStep(b, null, 0); arc.push({ x: b.x, y: b.y }); } } c.fillStyle = teal; for (let i = 2; i < arc.length; i += 2) { c.globalAlpha = .35 + .5 * i / arc.length; c.beginPath(); c.arc(arc[i].x, arc[i].y, 2.6, 0, 7); c.fill(); } c.globalAlpha = 1; }
}
