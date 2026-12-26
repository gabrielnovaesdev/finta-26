// The cinema camera: whoever matters is in the picture, the eye never goes under the pitch, and the replay is short and whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { WAYS } from '../src/data/rivals.ts';
import { Cine, follow, type View } from '../src/render/camera.ts';
import { flat, Lens, wx, wy, type Rig } from '../src/render/mundo.ts';
import { plan, Reel, type Frame } from '../src/render/reprise.ts';
import { Vector3 } from 'three/webgpu';

const look: any = {}, DT = 1 / 60, lens = new Lens(), at = new Vector3();
const start = (seed: number, power = '') => { const m = build({ mode: 'free', seed, arena: 'terrao', level: 'easy', rival: 'pipoca', time: 60, goals: 3, me: { name: 'A', look }, foe: { name: 'B', look }, deck: power ? [power] : [], ...(power ? { rules: { powerFirst: 60, powerEvery: 90, loose: true } } : {}) } as any); new Rival({ ...LEVELS.pro, ...WAYS.alto }, seed + 5).join(m, 'player'); return m; };
const seen = (r: Rig, x: number, y: number, aspect = 16 / 9) => { lens.frame(r, aspect); at.set(x, y, 0).project(lens); return at; };
const sound = (r: Rig, why: string) => { for (const [k, v] of Object.entries(r)) assert.ok(Number.isFinite(v), `${why}: ${k} = ${v}`); lens.frame(r, 16 / 9); assert.ok(lens.position.y >= .12, `${why}: olho a ${lens.position.y}`); assert.ok(Math.abs(r.yaw) < .85 && r.high > 1.5 && r.far > 3, `${why}: ${JSON.stringify(r)}`); };

test('com a vista de lado a lente é a de sempre', () => {
  for (const [zoom, left] of [[1, 0], [1.4, 200], [2.2, 610]]) { lens.frame(flat(zoom, left), 16 / 9); const v = lens.view2; assert.ok(Math.abs(v.left - wx(left)) < 1e-9 && Math.abs(v.right - wx(left + 1120 / zoom)) < 1e-9 && Math.abs(v.bottom + .9 / zoom) < 1e-9 && Math.abs(v.top - 5.4 / zoom) < 1e-9); at.set(wx(left), 0, 0).project(lens); assert.ok(Math.abs(at.x + 1) < 1e-6); }
});
test('poder e gol: quem bate, quem marca e a bola ficam no quadro, e a câmera volta ao jogo', () => {
  let powers = 0, goals = 0, worst = 0, back = 0, tallest = 0;
  for (let seed = 1; seed <= 18; seed++) {
    const m = start(seed), kind = ['fire', 'moon', 'drill', 'thunder'][seed % 4], cine = new Cine(); let view: View = { zoom: 1, left: 0 }, calm = 0;
    for (let i = 0; i < 2600 && m.phase !== 'over'; i++) {
      if (m.phase === 'play' && i % 300 === 0) for (const s of ['player', 'bot'] as const) m.powers.buffs[s] = { type: kind, target: s, start: m.powers.tick, end: m.powers.tick + 290, hits: 2 } as any;
      const e = m.step({}), hot = m.powers.freeze > 5 && !!m.powers.flight, n = m.powers.freeze && m.powers.flight ? 4 : m.phase === 'goal' && m.wait > 58 ? 4 : 1; for (const q of e) if (q.type === 'goal') goals++; if (hot && e.some(q => q.type === 'hit' || q.type === 'testada')) powers++;
      for (let k = 0; k < n; k++) {
        view = follow(view, m, DT); const base = flat(view.zoom, view.left), r = cine.take(base, m, { dt: DT, since: 0, first: false, on: true, film: true, slow: true }); sound(r, `semente ${seed} passo ${i} ${m.phase}`);
        if (m.powers.freeze === 1 && m.powers.flight && k === n - 1) { const c = m[m.powers.flight.side], p = seen(r, wx(c.x + c.width / 2), wy(c.y + c.height / 2)); worst = Math.max(worst, Math.abs(p.x), Math.abs(p.y)); tallest = Math.max(tallest, Math.abs(seen(r, wx(c.x + c.width / 2), wy(c.y + c.height / 2), .76).x)); const b = seen(r, wx(m.ball.x), wy(m.ball.y)); worst = Math.max(worst, Math.abs(b.x), Math.abs(b.y)); }
        if (m.phase === 'goal' && m.wait < 30) { const s = m.player.celebrate > 0 ? 'player' : 'bot', c = m[s], q = Math.abs(seen(r, wx(c.x + c.width / 2), wy(c.y + c.height / 2), .76).x), p = seen(r, wx(c.x + c.width / 2), wy(c.y + c.height / 2)); tallest = Math.max(tallest, q); worst = Math.max(worst, Math.abs(p.x), Math.abs(p.y)); }
        calm = m.phase === 'play' && !m.powers.freeze && !e.length ? calm + 1 : m.phase === 'play' && !e.some(q => ['hit', 'testada', 'power', 'start'].includes(q.type)) && !m.powers.freeze ? calm + 1 : 0; if (calm === 90) back = Math.max(back, Math.abs(r.yaw), Math.abs(r.x - base.x));
      }
    }
  }
  console.log(`poderes ${powers}, gols ${goals}, mais perto da borda ${(worst * 100).toFixed(0)}% (celular em pé ${(tallest * 100).toFixed(0)}%), resto da câmera depois de 1,5 s ${back.toFixed(4)}`);
  assert.ok(powers > 20 && goals > 12); assert.ok(worst < .96 && tallest < .96, `alguém saiu do quadro: ${worst} ${tallest}`); assert.ok(back < .02);
});
test('replay: cortes em ordem, com o toque e o gol, entre 2 e 5 segundos, e a bola à vista', () => {
  let count = 0, long = 0, short = 9, lost = 0, all = 0; const kinds = new Set<string>();
  for (let seed = 1; seed <= 16; seed++) {
    const m = start(seed, seed % 3 ? '' : 'snake'), reel = new Reel();
    for (let i = 0; i < 2600 && m.phase !== 'over'; i++) {
      const e = m.step({}); reel.add(m, e); if (!e.some(q => q.type === 'kickoff' || q.type === 'end')) continue; const list: Frame[] = reel.cut(); reel.clear(); if (!list.length) continue; count++;
      const cuts = plan(list), goal = list.findIndex(f => f.events.some(q => q.type === 'goal')); let t = 0; const cine = new Cine();
      assert.ok(cuts.some(c => c.kind === 'gol' && c.from <= goal && c.to > goal), 'o gol ficou fora');
      for (const [n, c] of cuts.entries()) { kinds.add(c.kind); assert.ok(c.from >= 0 && c.to <= list.length && c.to > c.from, `corte ${JSON.stringify(c)} de ${list.length}`); if (n) assert.ok(c.from <= cuts[n - 1].to, 'um pedaço do lance sumiu entre dois cortes');
        for (let f = c.from; f < c.to; f++) { const speed = f >= c.slow[0] && f < c.slow[1] ? .2 : c.speed; t += DT / speed; const s = list[f].m; for (let k = 0; k < Math.round(1 / speed); k++) { const r = cine.take(flat(1, 0), s, { dt: DT, since: 0, first: false, on: true, film: true, slow: true, cut: c, index: n }); sound(r, `replay ${seed} ${c.kind} ${f}`); if (f >= c.slow[0] && f < c.slow[1]) { const b = seen(r, wx(s.ball.x), wy(s.ball.y)); all++; if (Math.abs(b.x) > 1 || Math.abs(b.y) > 1) lost++; } } } }
      long = Math.max(long, t); short = Math.min(short, t);
    }
  }
  console.log(`replays ${count}, de ${short.toFixed(1)} a ${long.toFixed(1)} s, cortes ${[...kinds].join(' ')}, bola fora do quadro na câmera lenta ${(lost / all * 100).toFixed(1)}%`);
  assert.ok(count > 14); assert.ok(short > 1.5 && long < 5.5); assert.ok(lost / all < .03);
});
