// The online mode without a network: two machines in one process, with late, lost and shuffled messages.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { Duel, MAX } from '../src/net/duelo.ts';
import { mark, pack, photo, restore, unpack } from '../src/sim/estado.ts';
import { Dice } from '../src/sim/field.ts';
import type { Event } from '../src/sim/match.ts';
import { setup } from './util.ts';
const hands = (seed: number) => { const d = new Dice(seed); let keep = 0, left = 0; return () => { if (left-- <= 0) { left = 4 + Math.floor(d.next() * 22); keep = [1, 2, 2, 1, 0][Math.floor(d.next() * 5)]; } return keep | (d.next() < .04 ? 4 | 16 : 0) | (d.next() < .06 ? 8 : 0); }; };
const match = (o = {}) => build(setup({ mode: 'online', rival: null, seed: 77, deck: undefined, ...o }));
const full = (m: any) => { const p = JSON.parse(pack(m)); return JSON.stringify(p); };
test('foto: voltar e jogar de novo dá a mesma partida, bit a bit', () => {
  const m = match({ mods: ['duas'], arena: 'costa' }), a = hands(1), b = hands(2); for (let i = 0; i < 900; i++) m.step({ player: a(), bot: b() }); const shot = photo(m), text = pack(m), keys = Array.from({ length: 400 }, () => ({ player: a(), bot: b() })); for (const k of keys) m.step(k); const end = full(m);
  restore(m, shot); for (const k of keys) m.step(k); assert.equal(full(m), end); restore(m, unpack(m, text)); for (const k of keys) m.step(k); assert.equal(full(m), end); assert.throws(() => unpack(m, '{}'));
});
interface Net { delay: number; jitter: number; loss: number; seed: number; head?: number; o?: object; breakAt?: number }
function play(n: Net) {
  const d = new Dice(n.seed), mail: { at: number; to: number; text: string; order: number }[] = []; let now = 0, order = 0; const last = [0, 0], post = (to: number, text: string, safe: boolean) => { if (!safe && d.next() < n.loss) return; let at = now + n.delay + d.next() * n.jitter; if (safe) { at = Math.max(at, last[to]); last[to] = at; } mail.push({ at, to, text, order: order++ }); };
  const m = [match(n.o), match(n.o)], duel = [new Duel(m[0], 'player', { fast: t => post(1, t, false), safe: t => post(1, t, true) }), new Duel(m[1], 'bot', { fast: t => post(0, t, false), safe: t => post(0, t, true) })], keys = [hands(n.seed + 1), hands(n.seed + 2)], heard: Event[][] = [[], []], start = [0, n.head ?? 0];
  for (let tick = 0; tick < 12000 && !(duel[0].done && duel[1].done); tick++) { now = tick * 1000 / 60; mail.sort((a, b) => a.at - b.at || a.order - b.order); while (mail.length && mail[0].at <= now) { const x = mail.shift()!; duel[x.to].hear(x.text); } for (const i of [0, 1]) if (tick >= start[i]) { heard[i].push(...duel[i].step(keys[i]()) ?? []); if (n.breakAt && i === 1 && duel[1].frame === n.breakAt) { m[1].ball.x += 25; n.breakAt = 0; } } }
  return { duel, heard, m };
}
const goals = (l: Event[]) => l.filter(e => ['goal', 'end', 'power', 'kickoff'].includes(e.type)).map(e => e.type + e.side).join();
for (const [name, net] of [['rede boa: 20 ms', { delay: 20, jitter: 6, loss: 0, seed: 5 }], ['rede comum: 60 ms com perdas', { delay: 60, jitter: 25, loss: .05, seed: 6, head: 9 }], ['rede ruim: 110 ms, 15% perdidos e fora de ordem', { delay: 110, jitter: 60, loss: .15, seed: 7, head: 20, o: { arena: 'costa', mods: ['duas'] } }]] as [string, Net][]) test(name, () => {
  const { duel: [a, b], heard, m } = play({ ...net }); assert.ok(a.done && b.done, 'terminou dos dois lados'); assert.deepEqual(m[0].score, m[1].score); assert.equal(goals(heard[0]), goals(heard[1])); assert.equal(goals(heard[0]).split('end').length, 2, 'fim contado uma vez'); assert.equal(heard[0].filter(e => e.type === 'goal').length, m[0].score.player + m[0].score.bot); assert.ok(Math.max(a.deepest, b.deepest) <= MAX + 1); assert.equal(b.repaired, 0, 'nunca se separaram');
});
test('uma máquina que se separa volta ao estado do anfitrião', () => { const { duel: [a, b], m } = play({ delay: 40, jitter: 15, loss: .03, seed: 9, breakAt: 700 }); assert.ok(a.done && b.done); assert.ok(b.repaired >= 1); assert.deepEqual(m[0].score, m[1].score); assert.equal(mark(m[0]), mark(m[1])); });
test('mensagem estragada não derruba a partida', () => { const m = match(), d = new Duel(m, 'player', { fast() {}, safe() {} }); for (const t of ['[1]', '[1,-5,[1],0,0,0]', '[1,0,"x",0,0,0]', '7', 'null', '[2,"a"]', '[1,3,[999999,null,1.5],0,0,0]']) d.hear(t); assert.ok(d.step(0)); });
