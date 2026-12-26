// The new rules against the published ones: same commands, same positions, step by step.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BODIES } from '../src/sim/body.ts';
import { JUMP, KICK, LEFT, Match, RIGHT } from '../src/sim/match.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { CLASSIC } from '../src/data/powers.ts';
import { Dice } from '../src/sim/field.ts';

const OLD = join(import.meta.dirname, '..', '..', 'Finta 26');
const files = ['wardrobe', 'storage', 'progress', 'sound', 'audio', 'kit', 'athlete', 'arena', 'powers', 'ai', 'camera', 'show', 'pause', 'rivals', 'career', 'cup', 'training', 'hub', 'app'];
const source = files.map(f => readFileSync(join(OLD, f + '.js'), 'utf8')).join('\n');

function published(map: number, level: string, seed: number, dice: number, wide: number) {
  // Fake clock: the timers of the page run before each physics step, as in a browser frame.
  let now = 0, id = 0; const timers = new Map<number, { at: number; every: number; run: () => void }>();
  const add = (run: () => void, ms: number, every = 0) => { timers.set(++id, { at: now + ms, every, run }); return id; };
  const node: any = new Proxy({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, dataset: {} }, { get: (o: any, k) => k in o ? o[k] : k === Symbol.toPrimitive ? () => '' : () => undefined, set: () => true });
  const ctx: any = { window: node, document: { getElementById: (x: string) => x.startsWith('power-') ? null : node, querySelectorAll: () => [], addEventListener() {} }, location: { search: '?fatia=1' }, URLSearchParams, localStorage: { getItem: () => null, setItem() {} }, reducedMotion: { matches: false }, performance: { now: () => now }, console, setTimeout: () => 0, clearTimeout() {}, clearInterval() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {} };
  ctx.fake = { every: (r: () => void, ms: number) => add(r, ms, ms), after: (r: () => void, ms: number) => add(r, ms), clear: (x: number) => timers.delete(x) };
  vm.createContext(ctx);
  vm.runInContext(source.replace('const Timers = SLICE ? Pause :', 'const Timers = SLICE ? fake :') + `
    ;Math.random = () => ${dice}; AudioSynth.init = () => { throw Error('silent'); }; Show.goal = Show.clock = () => {}; endGameMatch = () => { soccerState.active = false; };
    currentMapIndex = ${map}; Object.assign(soccerState, { active: true, difficulty: '${level}', timer: ${wide > 24 ? 400 : 60}, playerScore: 0, botScore: 0, rival: null, training: false });
    seedBot(${seed}); Powers.reset(true); resetPositions(); gameLoopId = 1; startCountdown();
    this.api = { tick(k) { const l = !isGoalScored && !isGameCountdown; keys = { KeyA: !!(k & 1), KeyD: !!(k & 2) }; if (k & 4) bufferJump(); if (k & 8) triggerKick('player'); if (Powers.state.item) Powers.state.item.r = ${wide}; updatePhysics(); },
      see() { const s = soccerState, c = o => [o.x, o.y, o.vx, o.vy, o.frame, o.facing, +o.isGrounded]; return [s.ball.x, s.ball.y, s.ball.vx, s.ball.vy, ...c(s.player), ...c(s.bot), s.playerScore, s.botScore, s.timer, Powers.state.bars.player, Powers.state.bars.bot, Powers.state.item ? Powers.state.item.x : 0]; },
      put(x, f, type) { Powers.state.item.type = type; const p = soccerState.player; Object.assign(p, { x, y: 540 - p.height, vx: 0, vy: 0, facing: f, isGrounded: true, isKicking: false, frame: 0, hit: false, jumpBuffer: 0 }); Object.assign(soccerState.ball, { x: x + p.width / 2 + f * 34, y: 527, vx: 0, vy: 0 }); }, what() { return [Powers.state.item?.type, Powers.state.buffs.player?.type, Powers.state.buffs.bot?.type, Powers.state.flight?.type, soccerState.active].join(); }, count() { return Powers.state.stats; } };`, ctx);
  return {
    step(k: number) {
      now += 1000 / 60;
      for (const [n, t] of [...timers]) if (t.at <= now + 1e-6 && timers.has(n)) { if (t.every) t.at += t.every; else timers.delete(n); t.run(); }
      ctx.api.tick(k); return ctx.api.see() as number[];
    }, put: (x: number, f: number, type: string) => ctx.api.put(x, f, type), what: () => ctx.api.what() as string, stats: () => ctx.api.count(),
  };
}
const MAPS = [[], [{ x: 150, y: 330, width: 160, height: 14 }, { x: 810, y: 330, width: 160, height: 14 }], [{ x: 300, y: 320, width: 140, height: 14, vx: 2, minX: 200, maxX: 500 }, { x: 700, y: 320, width: 140, height: 14, vx: -2, minX: 600, maxX: 900 }]];

const used = new Set<string>();
for (const [map, level, seed, dice, wide] of [[0, 'normal', 77, .99, 24], [1, 'hard', 1234, .42, 24], [2, 'pro', 9001, .13, 24], [0, 'hard', 31, .7, 95], [2, 'easy', 555, .3, 95], [1, 'easy', 808, .05, 95], [0, 'easy', 804, .6, 95], [0, 'normal', 805, .2, 95], [1, 'easy', 806, .8, 95], [2, 'normal', 809, .55, 95]] as const)
  test(`partida idêntica: arena ${map}, ${level}, semente ${seed}${wide > 24 ? ', alvos largos' : ''}`, () => {
    const old = published(map, level, seed, dice, wide), m = new Match({ body: BODIES.A, platforms: MAPS[map] as any, time: wide > 24 ? 400 : 60 }, 1);
    m.random = () => dice; new Rival(LEVELS[level], seed).join(m, 'bot');
    const hands = new Dice(seed + 5); let held = 0, goals = 0, powers = 0, served = 0, fed = 0;
    for (let i = 0; i < 26000 && m.phase !== 'over'; i++) {
      // A restless player: chases the ball, jumps and kicks at irregular times.
      if (i % 9 === 0) held = hands.next() < .7 ? (m.ball.x > m.player.x + 60 ? RIGHT : LEFT) : hands.next() < .5 ? LEFT : 0;
      if (wide > 24 && i - fed < 30) held = 0;
      let k = held | (hands.next() < .025 ? JUMP : 0) | (hands.next() < .07 ? KICK : 0);
      // With wide targets the ball is served at the feet, so powers are won and used.
      const it = m.powers.item, me = m.player;
      if (wide > 24 && m.live && it && m.powers.tick > it.ready && i - fed > 70) {
        // Both games start the serve from the same place: at rest, at the feet, facing the target.
        fed = i; it.type = CLASSIC[(seed + served++) % 8]; const px = it.x > 560 ? 300 : 700, face = px < it.x ? 1 : -1; old.put(px, face, it.type);
        Object.assign(me, { x: px, y: 540 - me.height, vx: 0, vy: 0, facing: face, isGrounded: true, isKicking: false, frame: 0, hit: false, jumpBuffer: 0 });
        Object.assign(m.ball, { x: px + me.width / 2 + face * 34, y: 527, vx: 0, vy: 0 }); k = KICK; held = 0;
      }
      const a = old.step(k); if (m.powers.item) m.powers.item.r = wide; for (const e of m.step({ player: k })) { if (e.type === 'goal') goals++; if (e.type === 'power') { powers++; used.add(e.what!); } }
      const c = (o: any) => [o.x, o.y, o.vx, o.vy, o.frame, o.facing, +o.isGrounded], P = m.powers;
      const b = [m.ball.x, m.ball.y, m.ball.vx, m.ball.vy, ...c(m.player), ...c(m.bot), m.score.player, m.score.bot, m.timer, P.bars.player, P.bars.bot, P.item?.x ?? 0];
      for (let j = 0; j < a.length; j++) if (Math.abs(a[j] - b[j]) > 1e-9) assert.fail(`passo ${i}, campo ${j}: ${a[j]} no jogo atual, ${b[j]} no novo`);
      if ((m.phase as string) !== 'over') assert.equal([P.item?.type, P.buffs.player?.type, P.buffs.bot?.type, P.flight?.type, true].join(), old.what(), 'poderes no passo ' + i);
    }
    assert.equal(m.phase, 'over'); assert(goals > 0, 'a partida precisa ter gols'); if (wide > 24) assert(powers > 0, 'a partida precisa ter poderes');
    console.log(`  ${m.now} passos iguais, placar ${m.score.player} x ${m.score.bot}, ${powers} poderes`);
  });

test('os oito poderes entraram na comparação', () => assert.deepEqual([...used].sort(), [...CLASSIC].sort()));
