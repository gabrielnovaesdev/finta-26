// The four levels keep their order with the new physics. The long run (1.000 per level) is tools/torneio.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { setup } from './util.ts';

test('ordem dos níveis em 40 partidas por nível', () => { const win = (a: keyof typeof LEVELS) => { let n = 0; for (let i = 0; i < 40; i++) { const m = build(setup({ seed: 500 + i, mode: 'lab', rival: null })), A = i % 2 ? 'bot' : 'player'; new Rival(LEVELS[a], i + 1).join(m, A); new Rival(LEVELS.normal, i + 90).join(m, i % 2 ? 'player' : 'bot'); for (let k = 0; k < 9000 && m.phase !== 'over'; k++) m.step({}); const d = m.score[A] - m.score[i % 2 ? 'player' : 'bot']; n += d > 0 ? 1 : d ? 0 : .5; } return n / 40; }; const e = win('easy'), h = win('hard'), p = win('pro'); console.log(`  contra Normal: Fácil ${(e * 100).toFixed(0)}%, Difícil ${(h * 100).toFixed(0)}%, Profissional ${(p * 100).toFixed(0)}%`); assert(e < .42 && h > .58 && p > .62); });
