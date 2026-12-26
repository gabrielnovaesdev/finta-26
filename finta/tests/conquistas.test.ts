// The 54 achievements close, none by luck alone. On its own because it plays many matches.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build, type Setup } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { RIVALS, WAYS, bossOf } from '../src/data/rivals.ts';
import { FEATS } from '../src/data/conquistas.ts';
import { ALL_POWERS } from '../src/data/powers.ts';
import { ARENAS } from '../src/data/arenas.ts';
import { ALL_ITEMS } from '../src/data/wardrobe.ts';
import { SHOTS } from '../src/sim/powers.ts';
import { SKILLS } from '../src/data/desafios.ts';
import { Diary } from '../src/meta/diary.ts';
import { MODES, close, isDone, mode, record, value } from '../src/meta/feats.ts';
import { fresh, store } from '../src/meta/save.ts';
import { placeOpen, way } from '../src/meta/closet.ts';
import { arenaOf } from '../src/data/arenas.ts';
import { setup } from './util.ts';

const reset = () => { store.open(null); store.data = fresh(); return store.data; };
const played = (s: Setup, bot = { ...LEVELS.pro, ...WAYS.alto }, cap = 9000) => { const m = build(s), note = new Diary(); new Rival(bot, s.seed + 5).join(m, 'player'); for (let i = 0; i < cap && m.phase !== 'over'; i++) note.see(m, m.step({})); return { m, note }; };

test('as 54 conquistas fecham: as de partida por partidas jogadas, as de carreira pelo que elas contam', () => {
  const d = reset(), left = new Set(FEATS.filter(f => f.now).map(f => f.id)), bots = [WAYS.alto, WAYS.espera, { ...WAYS.pressiona, header: 1 }, { ...WAYS.baixo, hold: .7 }], arenas = ['luzes', 'porto', 'costa', 'laje']; let n = 0;
  // A match that starts at 0 to 4 is the same match someone reaches by conceding four.
  // Long counts add match by match, so the last stretch proves them.
  for (const f of FEATS) if (f.now && !f.best && f.need >= 50) d.count[({ gol100: 'goals', pod100: 'powers', def50: 'defesas', cab100: 'c:cab100' } as Record<string, string>)[f.id]] = f.need - 4;
  // Seven kinds of night, each reachable by hand: common, only fire, no powers, many powers, four goals behind, last seconds level.
  const nights: Partial<Setup>[] = [{}, { deck: ['fire'], level: 'pro', mods: ['festa'] }, { deck: [] }, { mods: ['festa'] }, { time: 180, goals: 9, start: { score: [0, 4], timer: 180 } }, { start: { score: [2, 2], timer: 6 } }, { start: { score: [1, 2], timer: 13 } }];
  const wants: Record<string, number> = { def_fogo: 1, vir_seco: 2, pod100: 3, vir4: 4, vir1s: 5, gol_ult: 5, vir_emp: 6 };
  for (; n < 260 && left.size; n++) { const ask = [...left].map(id => wants[id] ?? 0), k = n % 2 ? ask[(n >> 1) % ask.length] : n / 2 % 7, s = setup({ mode: 'free', seed: 7 + n * 31, arena: arenas[n % 4], level: 'easy', rival: RIVALS[n % 24].id, ...nights[k] }), { note } = played(s, { ...LEVELS.pro, ...bots[n % 4] }, 14000); if (!note.result) continue; record(note, s); close(); for (const id of [...left]) if (d.feats[id]) left.delete(id); }
  console.log('  ' + n + ' partidas para as ' + FEATS.filter(f => f.now).length + ' de partida'); assert.deepEqual([...left], []);
  // The rest reads the save: put there what playing puts there.
  const done = (id: string) => { close(); assert(d.feats[id], id + ' ' + value(FEATS.find(f => f.id === id)!)); };
  for (const p of ALL_POWERS) d.count['usou:' + p] = 1; done('pod20'); for (const p of SHOTS) d.count['golcom:' + p] = 1; done('pod_chute'); d.count.cofreMax = 5; done('def5');
  for (let c = 1; c <= 8; c++) { d.stars[bossOf(c).id] = 1; if (c % 2 === 0) done(['cap12', 'cap34', 'cap56', 'cap78'][c / 2 - 1]); } assert(!d.feats.chefes); for (const r of RIVALS) d.stars[r.id] = 7; done('chefes'); done('est72');
  d.titles.normal = 1; done('copa1'); assert(!d.feats.copa_dif); d.titles.hard = 1; done('copa_dif'); d.titles.easy = 3; done('copa5'); d.count.copaInvicta = 1; done('copa_inv'); d.count.copaGols = 20; done('copa20'); d.count.copaSemana = 1; done('copa_sem');
  for (const k of ['hat', 'eyes', 'clothes', 'shorts', 'socks', 'shoes', 'gear', 'back']) d.look[k] = 1; done('est_visual'); for (let i = 0; i < 5; i++) d.outfits[i] = { name: 'V' + i, look: { ...d.look } } as any; done('est5'); (d.look as any).crest = [1, 1, 1, 1]; done('est_escudo'); d.count.clipes = 1; done('est_clipe');
  for (const a of ARENAS) d.count['arena:' + a.id] = 1; done('mun_arenas'); d.daily.done = 30; done('mun_dia'); for (const s of SKILLS) d.skill[s.id] = 1; done('mun_hab'); for (const m of MODES) mode(m); done('mun_modos'); d.stars.sombra = 1; d.stars.luanova = 1; done('mun_sombra'); d.count.sobrevive = 5; done('mun_album'); assert.equal(d.pages.length, 10); assert(placeOpen(arenaOf('avenida')));
  for (const i of ALL_ITEMS) if (i.set) d.owned.push(i.cat + ':' + i.n); done('est_col'); done('est5col'); assert.equal(FEATS.filter(isDone).length, 54); for (const f of FEATS) if (f.piece) assert(way(ALL_ITEMS.find(i => i.cat + ':' + i.n === f.piece)!).open, f.piece);
});
