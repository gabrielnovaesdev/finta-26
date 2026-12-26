// Foundation: replay, saves of the published game, cup and training on the new rules.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { DEUS } from '../src/data/kit.ts';
import { ARENAS } from '../src/data/arenas.ts';
import { Dice } from '../src/sim/field.ts';
import { HEAD, JUMP, KICK, LEFT, Match, RIGHT } from '../src/sim/match.ts';
import { Recorder, play } from '../src/sim/replay.ts';
import { COUNTS, Store0, grade, levelOf, migrate, setup } from './util.ts';
import * as cup from '../src/meta/cup.ts';
import { Training } from '../src/meta/training.ts';
import { store } from '../src/meta/save.ts';


test('replay: a fita reproduz a mesma partida, passo a passo no fim', () => {
  for (const arena of ARENAS) for (const seed of [3, 77]) {
    const s = setup({ arena: arena.id, seed }), m = build(s), tape = new Recorder(s), hands = new Dice(seed); let held = 0;
    for (let i = 0; i < 9000 && m.phase !== 'over'; i++) { if (i % 11 === 0) held = m.ball.x > m.player.x + 50 ? RIGHT : LEFT; const k = held | (hands.next() < .03 ? JUMP : 0) | (hands.next() < .08 ? KICK : 0); tape.add(k, 0); m.step({ player: k }); }
    const copy = JSON.parse(JSON.stringify(tape.tape)), n = play(copy, build); assert.equal(m.phase, 'over'); assert.deepEqual(n.score, m.score); assert.deepEqual(n.ball, m.ball); assert.equal(n.bot.x, m.bot.x);
    assert(JSON.stringify(copy).length < 40000, 'fita curta');
  }
});
test('plataformas voltam ao lugar a cada partida', () => { const a = build(setup({ arena: 'costa' })); for (let i = 0; i < 900; i++) a.step({}); assert.notEqual(a.platforms[0].x, 300); assert.equal(build(setup({ arena: 'costa' })).platforms[0].x, 300); });

test('save antigo entra sem perda e os cinco originais ficam intactos', () => {
  const old = { 'finta26-progress': JSON.stringify({ xp: 2500, matches: 40, wins: 22, streak: 2, best: 6, proWins: 1, owned: ['hair:18'], rung: 4 }), 'finta26.character': JSON.stringify({ nome: 'GABI', skin: 3, hair: 17, hairColor: '#ff3366', clothes: 14, shoes: 15, hat: 13, gaze: 13, shorts: 13, body: 2, eyes: 1, mouth: 2 }), 'finta26-copa': JSON.stringify({ v: 1, titles: { easy: 1, normal: 2, hard: 0 }, cup: null }), 'finta26-som': JSON.stringify({ volume: .4, crowd: .2 }), 'finta26-treino': '1', 'finta26.sound': 'off' };
  const box = Store0(old), s = migrate(box)!, before = JSON.stringify(old);
  let xp = 2500, l = 1; while (xp >= 200 + l * 80) xp -= 200 + l++ * 80;
  assert.equal(levelOf(s.xp).level, l, 'mesmo nível'); assert.equal(s.name, 'GABI'); assert.equal(s.look.hair, 17); assert.equal(s.look.hairColor, '#ff3366'); assert.equal(s.wins, 22); assert.equal(s.titles.normal, 2); assert.equal(s.trained, true); assert.equal(s.settings.volume, .4); assert.equal(s.settings.muted, true);
  const open = [1, 1, 1, 2, 4, 7, 10]; for (const [id, n] of Object.entries(COUNTS)) for (let k = 1; k <= n; k++) { const g = grade(id, k); if (g === 7 || l >= open[g] || id + ':' + k === 'hair:18') assert(s.owned.includes(id + ':' + k), 'peça perdida ' + id + ':' + k); }
  for (const [id, n] of Object.entries(DEUS)) assert(s.owned.includes(id + ':' + n)); assert.deepEqual(Object.keys(s.stars).sort(), ['bigorna', 'eclipse', 'farol', 'mare']); assert.equal(JSON.stringify(old), before);
  assert.equal(migrate(Store0({})), null); assert(migrate(Store0({ 'finta26-progress': '{quebrado', 'finta26.character': JSON.stringify({ nome: 'X', skin: 'zz', hair: 999 }) }))!.look.hair <= 19);
});
test('copa: quatro rodadas, tabela fecha e cada objetivo paga uma vez', () => {
  const c = cup.create('hard', 4242); assert.equal(cup.levelAt(c), 'hard'); const paid: string[] = []; for (const g of [[4, 1], [3, 2], [2, 2], [3, 0]]) paid.push(...cup.settle(c, g[0], g[1]).map(o => o.id));
  assert(cup.over(c)); assert.equal(new Set(paid).size, paid.length); assert(paid.includes('goleador') && paid.includes('invicto') && paid.includes('final')); assert.deepEqual(cup.settle(c, 5, 0), []); assert.equal(cup.levelAt(c, 3), 'pro');
  const t = cup.table(c); assert.equal(t.length, 5); assert(t.every(r => r.games === 4)); assert.equal(t.reduce((n, r) => n + r.scored - r.conceded, 0), 0);
});
test('treino: as seis tarefas são cumpridas só com comandos', () => {
  const m = build(setup({ mode: 'training', rival: null })), t = m.scenario = new Training(m), b = m.ball, p = m.player, mid = () => p.x + p.width / 2, log: number[] = [];
  const walk = (x: number, slack = 4) => { const d = x - mid(); return Math.abs(d) > slack ? d > 0 ? RIGHT : LEFT : 0; };
  const dribble = (mark: number, dir: number) => () => { const ahead = (b.x - mid()) * dir, left = (mark - b.x) * dir; if (ahead < 8) return walk(b.x - dir * 60) | (p.isGrounded && ahead > -70 ? JUMP : 0); if (left > 150 || (left > 50 && Math.abs(b.vx) < 1.2)) return walk(mid() + dir * 40); return left < -50 ? walk(b.x + dir * 60) : 0; };
  const shoot = () => { const gap = b.x - mid(); return gap > 45 ? RIGHT : gap > 0 && !p.isKicking ? KICK : 0; };
  for (const [i, act] of [dribble(640, 1), dribble(340, -1), () => walk(867), () => walk(836) | (b.y > p.y - 40 && b.y < p.y + 10 && b.vy > 0 ? HEAD : 0), shoot, shoot].entries()) { let n = 0; while (t.at === i && !t.done && n++ < 3000) m.step({ player: act() }); assert(t.done || t.at === i + 1, 'tarefa ' + (i + 1) + ': ' + t.note.text); log.push(n); }
  assert(t.done); assert(log.reduce((a, b) => a + b) / 60 < 80); console.log('  ' + log.map(n => (n / 60).toFixed(1) + ' s').join(', '));
});
void Match;
test('quem começa usa o uniforme do clube, quem já jogava fica com a própria roupa', () => {
  const mine = (data: Record<string, string>) => ({ ...store.open(Store0(data)).data.look }); assert.equal(mine({}).clothes, 42); assert.equal(mine({}).socks, 15);
  const kept = mine({ 'finta26-save': JSON.stringify({ v: 2, look: { skin: 0, clothes: 1, shorts: 0, shoes: 1, hair: 1, hairColor: '#ffd700' } }) }); assert.equal(kept.clothes, 1); assert.equal(kept.shorts, 0); assert.equal(kept.socks ?? 0, 0); assert.equal(kept.hairColor, '#ffd700');
  const older = mine({ 'finta26-progress': JSON.stringify({ xp: 500 }) }); assert.equal(older.socks ?? 0, 0); assert.notEqual(older.clothes, 42);
});
