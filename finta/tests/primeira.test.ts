// The first match: someone who only runs after the ball and presses at random scores in time, and the rival wakes after the goal.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { First } from '../src/meta/primeira.ts';
import { Dice } from '../src/sim/field.ts';
import { HOLD, JUMP, KICK, LEFT, RIGHT } from '../src/sim/match.ts';
import { setup } from './util.ts';
const start = (seed: number) => { const m = build(setup({ mode: 'career', rival: 'pipoca', level: 'easy', arena: 'terrao', seed, first: true, rules: { count: 120 } })), f = new First(m); m.scenario = f; return { m, f }; };
test('primeiro gol em até 90 segundos para quem aperta quase ao acaso', () => {
  const times: number[] = []; for (let seed = 1; seed <= 40; seed++) { const { m, f } = start(seed), d = new Dice(seed * 91); let want = 0, wait = 0, i = 0; // looks at the ball only three times a second, and half of the presses are blind
    for (; i < 60 * 180 && f.open; i++) { if (--wait <= 0) { wait = 14 + d.next() * 16; const gap = m.ball.x - m.player.x - m.player.width / 2; want = (gap > 10 ? RIGHT : gap < -30 ? LEFT : d.next() < .7 ? RIGHT : 0) | (d.next() < .5 ? KICK : 0) | (d.next() < .25 ? JUMP | HOLD : 0); } m.step({ player: want }); if (want & (KICK | JUMP)) want &= ~(KICK | JUMP); } assert(!f.open, 'semente ' + seed + ' sem gol'); times.push((i - 120) / 60); assert.equal(m.score.player, 1); assert.equal(m.score.bot, 0); assert(m.brains.bot); }
  times.sort((a, b) => a - b); console.log('  primeiro gol: metade em até ' + times[20].toFixed(0) + ' s, 90% em até ' + times[36].toFixed(0) + ' s, pior ' + times[39].toFixed(0) + ' s'); assert(times[36] <= 90);
});
test('o relógio só anda depois da lição e a partida segue até o fim', () => {
  const { m, f } = start(3); for (let i = 0; i < 1500; i++) m.step({}); assert.equal(m.timer, 60); assert(f.open); Object.assign(m.ball, { x: 1080, y: 500, vx: 6, vy: 0 }); for (let i = 0; i < 200 && f.open; i++) m.step({}); assert.equal(f.now, 'jogo'); const says = new Set<string>(); let far = 0; for (let i = 0; i < 9000 && m.phase !== 'over'; i++) { m.step({}); says.add(f.now); far = Math.max(far, Math.abs(m.bot.x - 24)); } assert.equal(m.phase, 'over'); assert(says.has('chutar') && says.has('pular')); assert(far > 300); });
