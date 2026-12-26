// What stays flat over the 3D pitch: power targets, training marks and names. Match pixels, sharp at any size.
import { POWERS } from '../data/powers.ts';
import { GOAL, GROUND, SIDES, W, clamp, freeStep, type Ball, type Side } from '../sim/field.ts';
import { SIDE_COLOR } from '../data/cores.ts';
import { T } from '../ui/text.ts';
import { wx, wy } from './mundo';
import type { Scene3 } from './stage';

const paths: Record<string, Path2D> = {}; const icon = (t: string) => paths[t] ??= new Path2D(POWERS[t].icon);
export function overlay(c: CanvasRenderingContext2D, v: { left: number; right: number; top: number; bottom: number }, k: Scene3, o: { off: boolean; bx: number; by: number; now: number; lift(s: Side): number }) {
  const cv = c.canvas, z = cv.width / ((v.right - v.left) * 100), P = k.m.powers, t = P.tick, pulse = k.still ? 0 : Math.sin(t * .13);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); if (o.off) return; // seen from another side, nothing flat has a place
  // x: match px 0 sits at wx(0); y: the ground sits at world 0.
  c.setTransform(z, 0, 0, z, (wx(0) - v.left) * 100 * z, (v.top - wy(0)) * 100 * z); c.lineCap = c.lineJoin = 'round';
  const i = P.item;
  if (i) {
    const wait = t < i.ready, col = wait ? '#dbe8fa' : '#ffda69'; c.save(); c.translate(i.x, i.y); c.fillStyle = '#071329e6'; c.beginPath(); c.arc(0, 0, i.r, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = col; c.globalAlpha = wait ? .55 : i.end - t < 120 ? .7 + .29 * pulse : 1; c.stroke();
    c.beginPath(); c.arc(0, 0, i.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp((i.end - t) / 480)); c.stroke(); c.lineWidth = 2.8; c.stroke(icon(i.type));
    const below = k.m.platforms.some(p => i.x + 76 > p.x && i.x - 76 < p.x + p.width) ? 48 : -42; label(c, T(POWERS[i.type].name), 0, below, 13, col); c.restore();
  }
  const f = P.flight; if (f?.land && t - f.start < 40) { c.fillStyle = '#5effb4'; c.fillRect(f.land - 17, 536, 34, 4); }
  if (k.high) { for (const s of k.m.rules.solo ? ['player'] as Side[] : SIDES) { const a = k.m[s]; c.strokeStyle = '#070c18'; c.lineWidth = 9; const ring = () => { c.beginPath(); c.ellipse(a.x + a.width / 2, GROUND + 4, 40, 8, 0, 0, 7); c.stroke(); }; ring(); c.strokeStyle = SIDE_COLOR[s]; c.lineWidth = 5; if (s === 'bot') c.setLineDash([12, 9]); ring(); c.setLineDash([]); } for (const b of [{ x: o.bx, y: o.by, radius: k.m.ball.radius }, ...(k.m.extra ? [k.m.extra] : [])]) { c.beginPath(); c.arc(b.x, b.y, b.radius + 7, 0, 7); c.lineWidth = 8; c.strokeStyle = '#070c18'; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffe14d'; c.stroke(); } }
  if (k.mark) marks(c, k, o); if (k.skill) skill(c, k);
  for (const s of k.m.rules.solo ? ['player'] as Side[] : SIDES) { const a = k.m[s], x = clamp(a.x + a.width / 2, 40, W - 40), y = Math.max(20, a.y - 15 - a.height * o.lift(s)); label(c, k.names[s].toUpperCase(), x, y - 8, 12, '#f3f6fa'); c.beginPath(); if (k.high && s === 'bot') c.rect(x - 5, y - 4, 10, 8); else { c.moveTo(x - 5.5, y - 3); c.lineTo(x + 5.5, y - 3); c.lineTo(x, y + 3.5); c.closePath(); } c.lineWidth = 2.5; c.strokeStyle = '#070c18'; c.stroke(); c.fillStyle = SIDE_COLOR[s]; c.fill(); }
}
function label(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, col: string) { c.font = `${size}px "Fominha Letreiro", "Arial Narrow", sans-serif`; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = '#070c18e6'; c.fillStyle = col; c.strokeText(text, x, y); c.fillText(text, x, y); }
// Targets of the skills: the one that counts is lit, the ones done are filled.
function skill(c: CanvasRenderingContext2D, k: Scene3) {
  const q = k.skill!, beat = k.still ? 0 : Math.sin(performance.now() * .006) * 2.5;
  for (const [i, t] of q.marks.entries()) { c.save(); c.translate(t.x, t.y); c.globalAlpha = t.hit ? .5 : t.on ? 1 : .42; c.lineWidth = t.on && !t.hit ? 5 : 3; c.strokeStyle = t.hit ? '#ffc61a' : t.on ? '#ffda69' : '#dbe8fa'; c.fillStyle = t.hit ? '#ffc61a55' : t.on ? '#ffda6922' : '#0a121e55'; c.beginPath(); c.arc(0, 0, t.r + (t.on && !t.hit ? beat : 0), 0, 7); c.fill(); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, t.r * .55, 0, 7); c.stroke(); if (t.hit) { c.lineWidth = 6; c.beginPath(); c.moveTo(-12, 1); c.lineTo(-3, 10); c.lineTo(14, -10); c.stroke(); } else if (q.marks.length > 1) label(c, String(i + 1), 0, 8, 24, '#f3f6fa'); c.restore(); }
  if (q.finish) { c.strokeStyle = '#ffda69'; c.lineWidth = 4; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(q.finish, 90); c.lineTo(q.finish, GROUND); c.stroke(); c.setLineDash([]); }
  if (q.warn) { const col = q.warn.type ? '#ff7534' : '#ffda69'; c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.arc(960, 420, 30 + beat * 2, 0, 7); c.stroke(); if (q.warn.type) label(c, T(POWERS[q.warn.type].name), 960, 372, 15, col); }
}
let arc: { x: number; y: number }[] | null = null;
function marks(c: CanvasRenderingContext2D, k: Scene3, o: { now: number; bx: number }) {
  const m = k.mark; if (m.busy) return; const bob = k.still ? 0 : Math.sin(o.now * .005) * 3, teal = '#ffc61a';
  const pin = (x: number, y: number) => { c.beginPath(); c.moveTo(x - 9, y - 9 + bob); c.lineTo(x, y + bob); c.lineTo(x + 9, y - 9 + bob); c.strokeStyle = '#070c18'; c.lineWidth = 8; c.stroke(); c.strokeStyle = teal; c.lineWidth = 4; c.stroke(); };
  if (m.x !== undefined) { c.fillStyle = '#ffc61a2b'; c.strokeStyle = teal; c.lineWidth = 2.5; c.beginPath(); c.ellipse(m.x, GROUND + 3, m.half, 7, 0, 0, 7); c.fill(); c.stroke(); if (m.hold) { c.fillStyle = teal; c.beginPath(); c.ellipse(m.x, GROUND + 3, m.half * Math.min(1, m.hold), 7, 0, 0, 7); c.fill(); } if (m.pin && Math.abs(o.bx - m.x) > m.half) pin(m.x, GROUND - 22); }
  if (m.goal) { c.strokeStyle = teal; c.lineWidth = 3; c.setLineDash([9, 7]); c.strokeRect(W - GOAL + 6, GROUND - 167, GOAL - 12, 161); c.setLineDash([]); pin(W - GOAL / 2, GROUND - 191); }
  if (m.spot) { if (!arc) { const b = { ...k.m.ball, x: 345, y: GROUND - k.m.ball.radius, vx: 10.9, vy: -7.4, spin: 0, wind: 0 } as Ball; arc = []; while (b.x < 523 && arc.length < 60) { freeStep(b, null, 0); arc.push({ x: b.x, y: b.y }); } } c.fillStyle = teal; for (let i = 2; i < arc.length; i += 2) { c.globalAlpha = .35 + .5 * i / arc.length; c.beginPath(); c.arc(arc[i].x, arc[i].y, 2.6, 0, 7); c.fill(); } c.globalAlpha = 1; }
}
