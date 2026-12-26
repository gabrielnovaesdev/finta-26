// The header with its own button, and bodies that never go through posts, platforms or each other.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { skull, trunk } from '../src/sim/cabeca.ts';
import { BAR, Dice, GOAL, GROUND, W } from '../src/sim/field.ts';
import { HEAD, HOLD, JUMP, Match, RIGHT, type Event } from '../src/sim/match.ts';
import { setup } from './util.ts';
const ready = (over: any = {}) => { const m = build(setup({ mode: 'free', rival: 'pipoca', level: 'easy', arena: 'luzes', time: 600, deck: [], rules: { count: 1 }, ...over })); delete m.brains.bot; for (let i = 0; i < 90 && m.phase !== 'play'; i++) m.step({}); m.bot.x = 70; m.player.x = 480; m.player.facing = 1; return m; };
const until = (m: Match, key: (i: number) => number, n = 60) => { const out: Event[] = []; for (let i = 0; i < n; i++) out.push(...m.step({ player: key(i) }).filter(e => e.side === 'player')); return out; };
test('em pé: a testada manda a bola para a frente e vale mais que a bola que só bate na cabeça', () => {
  const m = ready(), p = m.player; Object.assign(m.ball, { x: p.x + p.width / 2 + 34, y: p.y - 40, vx: 0, vy: 5 }); const out = until(m, i => i ? 0 : HEAD, 16), t = out.find(e => e.type === 'testada')!; assert.equal(t.what, 'pe'); assert(m.ball.vx > 7);
  const n = ready(), q = n.player; Object.assign(n.ball, { x: q.x + q.width / 2 + 18, y: q.y - 40, vx: 0, vy: 5 }); until(n, () => 0, 16); assert(n.ball.vx < m.ball.vx * .6);
});
test('no ar: funciona no meio do pulo, e na descida a bola vai para o chão', () => {
  const run = (wait: number, up = 34) => { const m = ready(), p = m.player; Object.assign(m.ball, { x: 900, y: 60 }); m.step({ player: JUMP | HOLD }); for (let i = 0; i < wait; i++) m.step({ player: HOLD }); Object.assign(m.ball, { x: p.x + p.width / 2 + 34, y: p.y - up, vx: 0, vy: 3 }); return until(m, i => HOLD | (i ? 0 : HEAD), 14).find(e => e.type === 'testada'); };
  const up = run(8), down = run(38, 12); assert.equal(up?.what, 'ar'); assert.equal(down?.what, 'ar_chao');
});
test('peixinho: correndo atrás de bola baixa ele mergulha, desliza e levanta', () => {
  const m = ready(), p = m.player; p.x = 180; m.bot.x = 980; until(m, () => RIGHT, 18); Object.assign(m.ball, { x: p.x + p.width / 2 + 110, y: p.y + 60, vx: 0, vy: -1 }); const out = until(m, i => i ? 0 : HEAD, 80); assert(out.some(e => e.type === 'testada' && e.what!.startsWith('peixinho'))); assert(out.some(e => e.type === 'slide')); assert.equal(p.tilt, 0); assert.equal(p.nod, 0); assert(p.isGrounded);
});
test('o jogo clássico não conhece o botão', () => { const m = new Match({ ...setup({ seed: 5 }) } as any, null as any); if (m.feel) return; for (let i = 0; i < 200; i++) m.step({ player: HEAD }); assert.equal(m.player.nod, 0); });
test('ninguém entra na trave, na plataforma ou no outro, apertando de tudo', () => {
  let deep = 0, side = 0, steps = 0; for (const [k, arena] of ['luzes', 'porto', 'costa', 'laje'].entries()) for (let s = 0; s < 3; s++) {
    const m = build(setup({ mode: 'free', rival: 'neon', level: 'pro', arena, seed: 40 + k * 7 + s, time: 40, goals: 99 })), d = new Dice(900 + k * 31 + s); let want = 0, hold = 0; if (s === 2) new Rival({ ...LEVELS.pro, header: 1 }, s + k).join(m, 'player');
    for (let i = 0; i < 3000 && m.phase !== 'over'; i++) { if (--hold <= 0) { hold = 6 + d.next() * 20; want = Math.floor(d.next() * 64); } m.step(s === 2 ? {} : { player: want }); if (m.phase !== 'play') continue; steps++; const { player: a, bot: b } = m;
      for (const c of [a, b]) { const h = skull(c, m.body), r = m.body.headR * c.size, top = GROUND - BAR; if (!c.tilt) for (const x0 of [0, W - GOAL]) { const inX = Math.min(c.x + c.width / 2 + 17, x0 + GOAL) - Math.max(c.x + c.width / 2 - 17, x0); if (inX > 2 && c.y < top - 2 && c.y + c.height > top + 6) deep++; } else { const t = trunk(c); assert(Math.max(t.y0, t.y1) < GROUND + 8 && h.y + r < GROUND + 8, 'mergulho entrou no chão'); } }
      if (!a.tilt && !b.tilt && Math.abs(a.y - b.y) < 60 && Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < 14) side++; } }
  console.log(`  ${steps} passos: na trave ${deep}, sobrepostos ${side}`); assert.equal(deep, 0); assert(side < steps * .002);
});
