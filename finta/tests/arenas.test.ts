// Each place has one rule. It warns first, it is the same for both sides, and the rival knows it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { ARENAS, arenaOf } from '../src/data/arenas.ts';
import { LEVELS } from '../src/data/levels.ts';
import { GROUND } from '../src/sim/field.ts';
import { setup } from './util.ts';
const open = (arena: string, o = {}) => { const m = build(setup({ mode: 'lab', arena, rival: null, deck: [], time: 600, rules: { count: 1, powerFirst: 1e9 }, ...o })); m.step({}); m.step({}); m.player.x = 60; m.bot.x = 980; return m; };
const drop = (m: ReturnType<typeof open>, y = 250) => { Object.assign(m.ball, { x: 560, y, vx: 0, vy: 0, spin: 0 }); let n = 0; while (!m.events.some(e => e.type === 'bounce') && n < 400) { m.step({}); n++; } return n; };

test('Estação: aviso de 2 s, vento e calma, para um lado e depois para o outro', () => {
  const m = open('estacao'), w = arenaOf('estacao').own.wave!, log: [string, number][] = []; const push: number[] = [];
  for (let i = 0; i < 2400; i++) { Object.assign(m.ball, { x: 560, y: 220, vx: 0, vy: 0 }); for (const e of m.step({})) if (['aviso', 'onda', 'calma'].includes(e.type)) log.push([e.type, m.clock]); if (m.wave.phase === 'onda' && Math.abs(m.wave.t - .5) < .004) push.push(m.ball.vx); }
  assert.deepEqual(log.slice(0, 4).map(l => l[0]), ['aviso', 'onda', 'calma', 'aviso']); assert.equal(log[1][1] - log[0][1], w.warn); assert.equal(log[2][1] - log[1][1], w.last); assert(push.length >= 2 && push[0] * push[1] < 0, 'lados alternados ' + push);
});
test('Templo: a bola flutua só durante o pulso', () => { const m = open('templo'), calm = drop(m); const wave = () => m.wave.phase as string; while (wave() !== 'onda' || m.wave.t < .2) { Object.assign(m.ball, { x: 560, y: 220, vx: 0, vy: 0 }); m.step({}); } const light = drop(m); assert(light > calm * 1.25, `${calm} e ${light} passos`); while (wave() !== 'calma') m.step({}); assert.equal(m.ball.gravity, .165); });
test('Serra: a bola cai mais devagar', () => { assert(drop(open('serra')) > drop(open('luzes')) * 1.09); });
test('Laje: grade devolve quase tudo e o varal freia uma vez por passagem', () => {
  const wall = (a: string) => { const m = open(a); Object.assign(m.ball, { x: 40, y: 200, vx: -10, vy: 0, spin: 0 }); for (let i = 0; i < 5; i++) m.step({}); return m.ball.vx; }; assert(wall('laje') > wall('luzes') * 1.15);
  const m = open('laje'); Object.assign(m.ball, { x: 560, y: 180, vx: 0, vy: 6 }); let hits = 0, slow = 0; for (let i = 0; i < 30; i++) { const v = m.ball.vy, ev = m.step({}); if (ev.some(e => e.type === 'varal')) { hits++; slow = m.ball.vy / v; } } assert.equal(hits, 1); assert(slow > .5 && slow < .7);
});
test('Terrão: a bola quica e rola menos', () => { const far = (a: string) => { const m = open(a); Object.assign(m.ball, { x: 300, y: GROUND - 13, vx: 7, vy: 0, spin: 7 / 13 }); for (let i = 0; i < 60; i++) m.step({}); return m.ball.x; }; assert(far('terrao') < far('luzes') - 15); });
test('regra própria pode ser desligada, e a física do jogo atual não a recebe', () => { for (const a of ARENAS) { const m = open(a.id, { plain: true }); assert.equal(m.platforms.length, 0); assert.equal(m.rules.wave, null); assert.equal(m.rules.line, null); assert.equal(m.surface.id, 'quadra'); assert.equal(open(a.id, { classic: true }).rules.wave, null); } });
test('nas 10 arenas a partida termina, tem gols e nenhum lado leva vantagem', () => {
  const out: string[] = []; for (const a of ARENAS) { let goals = 0, left = 0, n = 10; for (let i = 0; i < n; i++) { const m = build(setup({ mode: 'lab', arena: a.id, rival: null, seed: 40 + i })); new Rival(LEVELS.hard, i + 1).join(m, 'player'); new Rival(LEVELS.hard, i + 77).join(m, 'bot'); let k = 0; for (; k < 12000 && m.phase !== 'over'; k++) m.step({}); assert.equal(m.phase, 'over', a.id); goals += m.score.player + m.score.bot; left += Math.sign(m.score.player - m.score.bot); } out.push(`${a.id} ${(goals / n).toFixed(1)}`); assert(goals / n > 1.2, a.id); assert(Math.abs(left) <= 8, a.id + ' ' + left); } console.log('  gols por partida: ' + out.join(', '));
});
