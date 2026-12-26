// The career on screen: map of chapters, rival card, contract, story strips, choice of three, trail of levels and the end of a match.
import { createScreen } from './primeira.ts';
import { clear, h, icon } from './dom.ts';
import { T } from './text.ts';
import type { App, View } from './app.ts';
import type { Act, Shot } from '../render/stage.ts';
import type { Setup } from '../ai/build.ts';
import { store, levelOf } from '../meta/save.ts';
import { chapterStars, key, titles } from '../meta/closet.ts';
import { CONTRACT, TOP, bits, chapterOpen, choices, picksLeft, prizeOf, rivalOpen, starsOf, take } from '../meta/economy.ts';
import { nextRival, type Report } from '../meta/reward.ts';
import { GOALS, offers } from '../data/goals.ts';
import { STORIES } from '../data/historias.ts';
import { ALL_ITEMS, GEMS, GRADES, SETS, itemOf, swatch, type Item } from '../data/wardrobe.ts';
import { POWERS } from '../data/powers.ts';
import { leagueScreen } from './liga.ts';
import { CHAPTERS, SECRETS, bossOf, inChapter, numOf, rivalOf } from '../data/rivals.ts';
import { ARENAS, arenaOf } from '../data/arenas.ts';
import { LEVEL_IDS, type LevelId } from '../data/levels.ts';
import type { Look } from '../data/kit.ts';
import { sound } from '../audio/sound.ts';

const star = (on: boolean) => h('span.estrela' + (on ? '.tem' : ''), { 'aria-hidden': 'true' }, '★');
export const stars = (n: number) => h('span.estrelas', { label: T('{n} de 3 estrelas', { n: bits(n) }), role: 'img' }, [1, 2, 4].map(b => star(!!(n & b))));
const chip = (it: Item) => { const [a, b] = swatch(it, store.data.look); return h('div.peca.ganha', { style: { '--gem': GEMS[it.grade], '--a': a, '--b': b } }, h('i'), h('strong', null, it.name), h('small', null, T(GRADES[it.grade]) + (it.set ? ' · ' + T(SETS[it.set].name) : ''))); };
export const bar = (have: number, need: number) => h('div.barra', { style: { '--fill': Math.min(100, 100 * have / Math.max(1, need)) + '%' } });

let chosen = { chapter: 0, id: '' };
export function contractRow(app: App, draw: () => void) {
  const list = offers(store.data.night), now = list.includes(app.signed) ? app.signed : (app.signed = '');
  return h('div.pilha.contratos', null, h('b', null, T('Contrato da noite, opcional: +{n} fichas e +{x} XP', { n: CONTRACT.coins, x: CONTRACT.xp })), h('div.fileira', null, list.map(id => h('button.opcao', { 'aria-pressed': String(id === now), on: () => { app.signed = now === id ? '' : id; draw(); } }, h('strong', null, GOALS[id].name), h('small', null, GOALS[id].text)))));
}
export const careerScreen = (app: App) => (): View => {
  const d = store.data, next = nextRival(); if (!chosen.chapter || !rivalOpen(chosen.id)) chosen = { chapter: Math.max(1, rivalOf(next).chapter), id: next };
  const host = h('div.carreira'), secret = SECRETS.filter(r => rivalOpen(r.id));
  const shot = (): Shot => ({ cx: 0, cy: .72, height: 2.05, shift: -.27, acts: [{ side: 'bot', look: app.dressed(chosen.id, d.look), x: .01, yaw: 0 }] });
  const pick = (c: number, id: string) => { chosen = { chapter: c, id }; draw(); app.stage.place(arenaOf(rivalOf(id).arena)); app.show(shot()); };
  const draw = () => {
    const c = chosen.chapter, r = rivalOf(chosen.id), can = rivalOpen(r.id), got = d.stars[r.id] ?? 0, list = c ? inChapter(c) : SECRETS, g = GOALS[r.goal], gift = r.gift ? itemOf(r.gift.split(':')[0], Number(r.gift.split(':')[1])) : null;
    clear(host, h('div.mapa', { role: 'group', label: 'Capítulos' }, Array.from({ length: CHAPTERS }, (_, i) => { const n = i + 1, open = chapterOpen(n), s = chapterStars(n), done = !!d.stars[bossOf(n).id]; return h('button.parada' + (done ? '.feita' : '') + (open ? '' : '.fechada'), { disabled: !open, 'aria-pressed': String(n === c), style: { '--fill': 100 * s.have / s.all + '%' }, on: () => pick(n, (inChapter(n).find(x => rivalOpen(x.id) && !d.stars[x.id]) ?? bossOf(n)).id) }, h('b', null, String(n)), h('span', null, open ? ARENAS.find(a => a.chapter === n)!.name : T('Vença {n}', { n: bossOf(n - 1).name })), h('small', null, open ? s.have + ' / ' + s.all + ' ★' : '')); }), secret.length ? h('button.parada.segredo', { 'aria-pressed': String(!c), on: () => pick(0, secret[0].id) }, h('b', null, '?'), h('span', null, 'Fora do mapa'), h('small', null, '')) : null),
      h('div.trio', { role: 'group', label: 'Rivais' }, list.map(x => { const ok = rivalOpen(x.id); return h('button.opcao' + (x.boss ? '.chefe' : ''), { disabled: !ok, 'aria-pressed': String(x.id === r.id), on: () => pick(c, x.id) }, h('strong', null, x.name), h('small', null, ok ? x.boss && c ? 'Chefe do capítulo' : x.strong : x.id === 'luanova' ? T('Junte as 72 estrelas ({n})', { n: starsOf(d) }) : x.id === 'sombra' ? 'Vença ECLIPSE' : 'Vença os dois primeiros'), c ? stars(d.stars[x.id] ?? 0) : null); })),
      h('div.rival', null, h('p', null, h('b', null, r.strong), r.weak ? [' · ', h('span.teal', null, r.weak)] : null, h('span.soft', null, ' · ', T(r.tip))),
        h('ul.metas3', null, [[1, 'Vencer'], [2, g.text], [4, 'Vencer no Difícil ou acima']].map(([b, t]) => h('li' + (got & (b as number) ? '.tem' : ''), null, star(!!(got & (b as number))), h('span', null, t as string)))),
        gift || r.power ? h('div.fileira.premio', null, h('span.soft', null, d.stars[r.id] ? 'Já é seu' : 'Vencer libera'), gift ? chip(gift) : null, r.power ? h('span.poderzinho', null, icon(POWERS[r.power].icon, 26), h('span', null, T('Poder {n}', { n: T(POWERS[r.power].name) }))) : null) : null),
      app.levels(d.settings.level, l => { d.settings.level = l; store.write(); draw(); }, LEVEL_IDS as LevelId[]), contractRow(app, draw),
      h('div.fileira.acoes', null, h('button.principal', { disabled: !can, on: () => app.play(app.setup('career', r.id, d.settings.level)) }, T('Enfrentar {n}', { n: r.name })), h('button.botao', { on: () => app.go(storiesScreen(app)) }, 'Histórias')));
  };
  app.stage.place(arenaOf(rivalOf(chosen.id).arena)); draw(); return app.sheet('Carreira', [host], { shot: shot(), extra: h('strong.placa', null, T('{n} de 72 ★', { n: starsOf(d) })) });
};
export const storiesScreen = (app: App) => (): View => app.sheet('Histórias', [h('div.grade', null, STORIES.map((s, i) => { const open = i === 0 || !!store.data.stars[bossOf(i).id]; return h('button.opcao', { disabled: !open, on: () => app.go(story(app, i, () => app.go(storiesScreen(app)))) }, h('strong', null, open ? s.title : '???'), h('small', null, i ? open ? T('Depois de {n}', { n: bossOf(i).name }) : T('Vença {n}', { n: bossOf(i).name }) : 'Antes de tudo')); }))], { back: () => app.go(careerScreen(app)) });

// A strip of three panels. Each one is a picture taken by the stage with the real athletes.
export const story = (app: App, n: number, after: () => void) => (): View => {
  const s = STORIES[n], d = store.data, frames = s.panels.map(() => h('div.quadro')), look = (id: string): Look => id === 'voce' ? { ...d.look, name: d.name, num: d.number } as Look : { ...rivalOf(id).look, num: numOf(id) } as Look; let left = false;
  const done = () => { left = true; if (!d.seen.includes('hist' + n)) { d.seen.push('hist' + n); store.write(); } after(); };
  void (async () => {
    await app.stage.ready(s.panels.flatMap(p => p.who.map(w => look(w.id))));
    for (const [i, p] of s.panels.entries()) {
      if (left) return; app.stage.place(arenaOf(p.arena)); const two = p.who.length > 1, tall = two ? 1.75 : 2.35 / (p.close ?? 1.4) * .8;
      const shot: Shot = { arena: true, cx: 0, cy: Math.max(.62, .95 - tall * .08), height: tall, acts: p.who.map((w, k): Act => ({ side: w.id === 'voce' || k && p.who[0].id !== 'voce' && w.id !== 'voce' ? 'player' : 'bot', look: look(w.id), x: two ? k ? .48 : -.48 : 0, act: w.act ?? 'parado', at: w.at ?? .5, turn: (two ? 0 : -.25) + (w.turn ?? 0) })) };
      app.show(shot); const pic = await app.stage.photo(shot, 640, 760); if (left) return; pic.className = 'foto'; clear(frames[i], pic, p.says ? h('p.balao' + (p.by ? '.dir' : ''), null, p.says) : null, h('p.legenda', null, p.text)); frames[i].classList.add('pronto'); await new Promise(r => setTimeout(r, 380));
    }
  })();
  return { back: done, shot: { cx: 0, cy: .72, height: 2.2, acts: [] }, el: h('div.historia', null, h('h2', null, s.title), h('div.tira', null, frames), h('button.principal', { on: done }, 'Continuar')) };
};
// Every fifth level: one of three pieces, tried on before choosing.
export const pickScreen = (app: App, after: () => void) => (): View => {
  const d = store.data, list = choices(d); let at = 0; const host = h('div.pilha'), shot = (): Shot => ({ cx: 0, cy: .74, height: 2, shift: -.25, acts: [{ side: 'player', look: list[at] ? { ...d.look, [list[at].cat]: list[at].n } as Look : d.look, x: 0, turn: ['back'].includes(list[at]?.cat) ? 2.6 : -.2 }] });
  const draw = () => clear(host, h('p', null, 'Uma das três é sua agora. As outras continuam na loja.'), h('div.trio', null, list.map((it, i) => h('button.opcao', { 'aria-pressed': String(i === at), on: () => { at = i; draw(); app.show(shot()); } }, h('strong', null, it.name), h('small', { style: { color: GEMS[it.grade] } }, GRADES[it.grade])))), h('div.fileira', null, h('button.principal', { disabled: !list.length, on: () => { const it = list[at]; if (take(it)) { d.look = { ...d.look, [it.cat]: it.n } as Look; store.write(); sound.play('win', .6); app.toast(T('{n} é sua', { n: T(it.name) })); if (picksLeft(d)) app.go(pickScreen(app, after)); else after(); } } }, 'Escolher e vestir'), h('button.botao', { on: after }, 'Decidir depois')));
  draw(); return app.sheet(T('Escolha 1 de 3'), [host], { shot: shot(), back: after });
};
export const trailScreen = (app: App) => (): View => {
  const d = store.data, l = levelOf(d.xp), left = picksLeft(d); const list = Array.from({ length: TOP }, (_, i) => i + 1).map(n => { const p = prizeOf(n); return h('li.degrau' + (n <= l.level ? '.feito' : '') + (n === l.level + 1 ? '.agora' : '') + (p.power || p.piece || p.pick ? '.especial' : ''), null, h('b', null, String(n)), p.power ? icon(POWERS[p.power].icon, 26) : null, h('span', null, n === 1 ? 'Começo' : p.power ? T('Poder {n}', { n: T(POWERS[p.power].name) }) : p.text), n > 1 && (p.power || p.piece || p.pick) ? h('small', null, T('+{n} fichas', { n: p.coins })) : null); });
  setTimeout(() => list[Math.max(0, l.level - 2)].scrollIntoView({ block: 'nearest', inline: 'center' }), 60);
  return app.sheet(T('Nível {n}', { n: l.level }), [h('div.pilha', null, l.level < TOP ? h('div.meta', null, h('b', null, T('{a} de {b} XP', { a: l.into, b: l.next })), h('span', null, T('{n} fichas', { n: d.coins })), bar(l.into, l.next)) : h('b', null, T('{n} fichas', { n: d.coins })), left ? h('button.principal', { on: () => app.go(pickScreen(app, () => app.go(trailScreen(app)))) }, T(left === 1 ? 'Escolher 1 peça' : 'Escolher {n} peças', { n: left })) : null, h('ol.escada', null, list))], { wide: true });
};
// End of a match: result first, then what it gave, then the three nearest goals.
export const resultScreen = (app: App, s: Setup, r: Report) => (): View => {
  const g = app.game!, m = g.m, P = m.powers.stats, note = g.note, rival = s.rival ? rivalOf(s.rival) : null, menu = () => app.go(app.hub);
  const on = () => { const go = r.story ? () => app.go(story(app, r.story, () => flow())) : () => flow(), flow = () => r.picks && Math.floor(r.to.level / 5) > Math.floor(r.from.level / 5) ? app.go(pickScreen(app, end)) : end(); go(); }, end = () => s.mode === 'league' ? app.go(leagueScreen(app)) : s.mode === 'cup' ? app.go(app.cupScreen) : r.next ? app.go(careerScreen(app)) : menu(); if (r.next) chosen = { chapter: rivalOf(r.next).chapter, id: r.next };
  const more = r.story || r.picks && Math.floor(r.to.level / 5) > Math.floor(r.from.level / 5);
  return {
    back: menu, shot: { cx: 0, cy: .72, height: 2.2, shift: .22, acts: [{ side: 'player', look: s.me.look, x: -.05, act: r.result === 'win' ? 'vitoria' : r.result === 'loss' ? 'derrota' : 'parado' }] },
    el: h('div.fim', null, h('section', null, h('h2.' + r.result, null, r.champion ? 'CAMPEÃO' : r.result === 'win' ? 'VITÓRIA' : r.result === 'loss' ? 'DERROTA' : 'EMPATE'), h('div.resultado', null, m.score.player + ' × ' + m.score.bot),
      h('p.soft', null, T('Chutes {a} a {b} · Posse {c}% · Defesas {d} · Poderes {e} a {f}', { a: P.player.shots, b: P.bot.shots, c: note.hold, d: note.saves, e: P.player.powers, f: P.bot.powers })),
      rival && r.result !== 'tie' ? h('p.fala', null, h('b', null, rival.name), ' “', T(rival.says[r.result === 'win' ? 2 : 1]), '”') : null,
      h('div.ganhos', null, h('b', null, '+' + r.gain + ' XP'), h('b.gold', null, T('+{n} fichas', { n: r.coins + r.closed.coins })), r.stars ? h('span.estrelas', null, [1, 2, 4].filter(b => r.stars & b).map(() => star(true)), h('span', null, T(bits(r.stars) === 1 ? '1 estrela nova' : '{n} estrelas novas', { n: bits(r.stars) }))) : null),
      r.contract ? h('p' + (r.contract.ok ? '.teal' : '.soft'), null, T(r.contract.ok ? 'Contrato cumprido: {n}' : 'Contrato não cumprido: {n}', { n: T(GOALS[r.contract.id].text) })) : null, r.cup.length ? h('p.gold', null, T('Objetivo cumprido: {n}', { n: r.cup.map(o => T(o.name)).join(', ') })) : null,
      r.prizes.length ? h('div.pilha', null, r.prizes.map(t => h('p.gold', null, t))) : null, r.powers.length ? h('div.fileira', null, r.powers.map(p => h('span.poderzinho', null, icon(POWERS[p].icon, 26), h('span', null, T('{n} entrou no sorteio', { n: T(POWERS[p].name) }))))) : null,
      r.pieces.length ? h('div.prateleira.novas', null, r.pieces.slice(0, 4).map(chip), r.pieces.length > 4 ? h('small.soft', null, T('e mais {n} no vestiário', { n: r.pieces.length - 4 })) : null) : null, app.extraResult(r),
      h('div.metas', null, r.near.map(n => h('div.meta', null, h('b', null, n.name), h('span', null, n.text), bar(n.have, n.need)))),
      r.result !== 'win' && rival && rival.id !== 'sombra' ? h('p', null, h('b', null, rival.tip)) : null,
      h('div.fileira', null, !store.data.made ? h('button.principal', { on: () => app.go(createScreen(app)) }, 'Criar meu craque') : more ? h('button.principal', { on }, 'Continuar') : s.mode === 'cup' || s.mode === 'league' ? h('button.principal', { on: end }, 'Ver tabela') : r.next ? h('button.principal', { on: () => app.go(careerScreen(app)) }, T('Próximo: {n}', { n: rivalOf(r.next).name })) : h('button.principal', { on: () => app.again() }, r.result === 'win' ? 'Jogar de novo' : 'Revanche'), app.clipButton(g), h('button.botao', { on: menu }, 'Menu')))),
  };
};
void ALL_ITEMS; void key; void titles;
