// Music and narration as data: every bar of every place is playable, the layers grow with the match, and each moment has its line.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AIR, THEMES } from '../src/data/temas.ts';
import { ARENAS } from '../src/data/arenas.ts';
import { bar, type Mood } from '../src/audio/trilha.ts';
import { LINES } from '../src/data/narracao.ts';
import { moment } from '../src/audio/voz.ts';
import { build } from '../src/ai/build.ts';
import { setup } from './util.ts';

test('dez arenas, dez temas: todo compasso é tocável e as camadas crescem', () => {
  assert.deepEqual(Object.keys(THEMES).sort(), ARENAS.map(a => a.id).sort()); assert.deepEqual(Object.keys(AIR).sort(), Object.keys(THEMES).sort());
  for (const [id, t] of Object.entries(THEMES)) {
    for (const p of [t.bass, t.hits, ...t.lead, ...Object.values(t.drums), ...Object.values(t.more)]) assert.equal(p!.length, 16, id + ' ' + p); assert.equal(t.lead.length, 4); assert.equal(t.chords.length, 4);
    const size = ([0, 1, 2, 3] as Mood['level'][]).map(level => { let n = 0; for (let k = 0; k < 8; k++) for (const ahead of [-1, 0, 1]) for (const q of bar(t, k, { level, ahead })) { n++; assert(q.step >= 0 && q.step < 16 && q.vol > 0 && q.vol <= 1.3 && q.len > 0); for (const f of q.hz ?? []) assert(f > 30 && f < 2600, id + ' ' + q.kind + ' ' + f); } return n; });
    assert(size[0] < size[1] && size[1] < size[2] && size[2] < size[3], id + ' ' + size); assert(bar(t, 0, { level: 1, ahead: 1 }).some(q => q.kind === 'lead') && !bar(t, 0, { level: 1, ahead: 0 }).some(q => q.kind === 'lead'));
  }
});
test('narração: o momento certo para cada placar', () => {
  const m = build(setup()), goal = (side: 'player' | 'bot', a: number, b: number, timer = 30) => { m.score.player = a; m.score.bot = b; m.timer = timer; m.touched = null; return moment({ type: 'goal', side, x: 0, y: 0, force: 1 } as any, m); };
  assert.equal(goal('player', 1, 0), 'meu'); assert.equal(goal('player', 1, 1), 'meu_empata'); assert.equal(goal('player', 2, 1), 'meu_vira'); assert.equal(goal('player', 3, 1), 'meu'); assert.equal(goal('player', 3, 1, 4), 'meu_fim'); assert.equal(goal('bot', 0, 1), 'dele'); assert.equal(goal('bot', 1, 2), 'dele_vira');
  for (const [k, l] of Object.entries(LINES)) { assert(l.say.length >= 1, k); for (const s of l.say) assert(!/\{(?!eu|ele|poder)/.test(s) && s.length < 60, s); }
});
