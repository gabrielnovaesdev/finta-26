// Every sound is made here, so it is checked here: it exists, it is clean, it begins at once and it dies away.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAND, SOUNDS, craft, echo, orders } from '../src/audio/oficina.ts';
const look = (x: Float32Array) => { let peak = 0, sum = 0, bad = 0; for (const v of x) { if (!Number.isFinite(v)) bad++; peak = Math.max(peak, Math.abs(v)); sum += v * v; } return { peak, bad, rms: Math.sqrt(sum / x.length) }; };
const part = (n: number, of: number) => Object.keys(SOUNDS).filter((_, i) => i % of === n);
for (const n of [0, 1, 2]) test('sons limpos, sem estouro e sem corte seco (' + (n + 1) + ' de 3)', () => { for (const id of part(n, 3)) { const c = craft('sound', id), a = look(c.l); assert(a.bad === 0 && a.peak > .3 && a.peak <= .901 && a.rms > .02, id + ' ' + JSON.stringify(a)); if (id !== 'murmurio') assert(look(c.l.slice(-60)).peak < .02, id + ' corta no fim'); if (!['crowd'].includes(SOUNDS[id].bus ?? '')) assert(look(c.l.slice(0, c.rate * .3)).peak > .1, id + ' demora'); } });
test('o murmúrio da torcida fecha o laço sem estalo', () => { const { l } = craft('sound', 'murmurio'); let step = 0; for (let i = 1; i < 4000; i++) step = Math.max(step, Math.abs(l[i] - l[i - 1])); assert(Math.abs(l[0] - l[l.length - 1]) <= step * 1.5); });
test('a mesma peça tem versões diferentes e sempre iguais entre partidas', () => { assert.deepEqual(craft('sound', 'hit', 1).l, craft('sound', 'hit', 1).l); assert.notDeepEqual(craft('sound', 'hit', 0).l, craft('sound', 'hit', 1).l); });
test('instrumentos e ecos prontos', () => { for (const id of Object.keys(BAND)) { const a = look(craft('band', id).l); assert(a.bad === 0 && a.peak > .3 && a.peak <= .901, id); } const L = orders().filter(o => o[0] === 'echo'); assert(L.length === 12); for (const [, id] of L) { const e = echo(id), a = look(e.l); assert(a.bad === 0 && e.r && a.peak > 0 && a.peak < 1, id); } });
