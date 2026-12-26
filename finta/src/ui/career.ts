// The career on screen: map of chapters, rival card, contract, story strips, choice of three, trail of levels and the end of a match.
import { createScreen } from './primeira.ts';
import { clear, h, icon } from './dom.ts';
import { I } from './icones.ts';
import { about, chip, label, mini, portrait } from './mini.ts';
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
import { ALL_ITEMS, GEMS, itemOf } from '../data/wardrobe.ts';
import { POWERS } from '../data/powers.ts';
import { leagueScreen } from './liga.ts';
import { CHAPTERS, SECRETS, bossOf, inChapter, numOf, rivalOf } from '../data/rivals.ts';
import { ARENAS, TINT, arenaOf } from '../data/arenas.ts';
import { LEVEL_IDS, type LevelId } from '../data/levels.ts';
import type { Look } from '../data/kit.ts';
import { sound } from '../audio/sound.ts';

const star = (on: boolean) => h('span.estrela' + (on ? '.tem' : ''), { 'aria-hidden': 'true' }, '★');
export const stars = (n: number) => h('span.estrelas', { label: T('{n} de 3 estrelas', { n: bits(n) }), role: 'img' }, [1, 2, 4].map(b => star(!!(n & b))));
export const bar = (have: number, need: number) => h('div.barra', { style: { '--fill': Math.min(100, 100 * have / Math.max(1, need)) + '%' } });

let chosen = { chapter: 0, id: '' };
// The contract of the night waits folded: one line that opens three choices.
let folded = true;
export function contractRow(app: App, draw: () => void) {
  const list = offers(store.data.night), now = list.includes(app.signed) ? app.signed : (app.signed = '');
  return { button: h('button.redondo', { 'aria-pressed': String(!folded || !!now), 'aria-expanded': String(!folded), on: () => { folded = !folded; draw(); } }, icon(I.papel, 20), h('span', null, now ? T(GOALS[now].name) : T('Contrato: +{n} fichas', { n: CONTRACT.coins }))), list: folded ? null : h('div.contratos', null, list.map(id => h('button.opcao', { 'aria-pressed': String(id === now), on: () => { app.signed = now === id ? '' : id; folded = !!app.signed; draw(); } }, h('strong', null, GOALS[id].name), h('small', null, GOALS[id].text)))) };
}
export const careerScreen = (app: App) => (): View => {
  const d = store.data, next = nextRival(); if (!chosen.chapter && !chosen.id || !rivalOpen(chosen.id)) chosen = { chapter: Math.max(1, rivalOf(next).chapter), id: next };
  const host = h('div.carreira'), secret = SECRETS.filter(r => rivalOpen(r.id));
  const shot = (): Shot => ({ cx: 0, cy: .76, height: 1.72, shift: -.28, tint: TINT[rivalOf(chosen.id).arena], acts: [{ side: 'bot', look: app.dressed(chosen.id, d.look), x: .01, yaw: 0, turn: .3, mood: 'confianca' }] });
  const pick = (c: number, id: string) => { chosen = { chapter: c, id }; draw(); app.stage.place(arenaOf(rivalOf(id).arena)); app.show(shot()); };
  const draw = () => {
    const c = chosen.chapter, r = rivalOf(chosen.id), can = rivalOpen(r.id), got = d.stars[r.id] ?? 0, list = c ? inChapter(c) : SECRETS, g = GOALS[r.goal], gift = r.gift ? itemOf(r.gift.split(':')[0], Number(r.gift.split(':')[1])) : null, deal = contractRow(app, draw), at = (document.activeElement as HTMLElement)?.dataset?.k;
    clear(host, h('div.trilho', { role: 'group', label: 'Capítulos' }, Array.from({ length: CHAPTERS }, (_, i) => { const n = i + 1, open = chapterOpen(n), s = chapterStars(n), done = !!d.stars[bossOf(n).id], name = ARENAS.find(a => a.chapter === n)!.name; return h('button.no' + (done ? '.feita' : ''), { 'data-k': 'c' + n, disabled: !open, 'aria-pressed': String(n === c), title: open ? T(name) + ', ' + s.have + ' / ' + s.all + ' ★' : T('Vença {n}', { n: bossOf(n - 1).name }), label: T('Capítulo {n}', { n }), on: () => pick(n, (inChapter(n).find(x => rivalOpen(x.id) && !d.stars[x.id]) ?? bossOf(n)).id) }, String(n)); }), secret.length ? h('button.no', { 'data-k': 'c0', 'aria-pressed': String(!c), label: 'Fora do mapa', title: T('Fora do mapa'), on: () => pick(0, secret[0].id) }, '?') : null),
      h('div.onde-c', null, h('h3', null, c ? ARENAS.find(a => a.chapter === c)!.name : arenaOf(r.arena).name)),
      h('div.rostos', { role: 'group', label: 'Rivais' }, list.map(x => { const ok = rivalOpen(x.id); return h('button.rival-c' + (x.boss && c ? '.chefe' : ''), { 'data-k': x.id, disabled: !ok, 'aria-pressed': String(x.id === r.id), title: ok ? '' : x.id === 'luanova' ? T('Junte as 72 estrelas ({n})', { n: starsOf(d) }) : x.id === 'sombra' ? T('Vença ECLIPSE') : T('Vença os dois primeiros'), on: () => pick(c, x.id) }, portrait(x.id), h('strong', null, ok ? x.name : '???'), c ? stars(d.stars[x.id] ?? 0) : null, x.boss && c ? h('span.coroa', null, icon(I.coroa, 22)) : null); })),
      h('div.desafio', null, h('p', null, r.tip), h('ul.metas3', null, [[1, 'Vencer'], [2, g.text], [4, 'Vencer no Difícil ou acima']].map(([b, t]) => h('li' + (got & (b as number) ? '.tem' : ''), null, star(!!(got & (b as number))), h('span', null, t as string)))),
        !d.stars[r.id] && (gift || r.power) ? h('div.premios', null, gift ? chip(gift) : null, r.power ? h('span.poderzinho', null, icon(POWERS[r.power].icon, 28), h('span', null, T('Poder {n}', { n: T(POWERS[r.power].name) }))) : null) : null),
      deal.list, h('div.acoes', null, h('button.principal', { disabled: !can, on: () => app.face(app.setup('career', r.id, d.settings.level)) }, 'JOGAR'), app.levels(d.settings.level, l => { d.settings.level = l; store.write(); draw(); }, LEVEL_IDS as LevelId[]), deal.button));
    if (at) host.querySelector<HTMLElement>(`[data-k="${at}"]`)?.focus({ preventScroll: true });
  };
  for (const x of chosen.chapter ? inChapter(chosen.chapter) : SECRETS) if (rivalOpen(x.id)) void app.stage.warm(app.dressed(x.id, d.look));
  app.stage.place(arenaOf(rivalOf(chosen.id).arena)); draw(); return app.sheet('Carreira', [host], { shot: shot(), extra: h('div.fileira', null, h('strong.placa', { title: T('{n} de 72 ★', { n: starsOf(d) }) }, starsOf(d) + ' ★'), label('', I.livro, 'Histórias', () => app.go(storiesScreen(app)))) });
};
export const storiesScreen = (app: App) => (): View => app.sheet('Histórias', [h('div.grade', null, STORIES.map((s, i) => { const open = i === 0 || !!store.data.stars[bossOf(i).id]; return h('button.opcao', { disabled: !open, on: () => app.go(story(app, i, () => app.go(storiesScreen(app)))) }, h('strong', null, open ? s.title : '???'), open ? null : h('small', null, T('Vença {n}', { n: bossOf(i).name }))); }))], { back: () => app.go(careerScreen(app)) });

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
  const d = store.data, list = choices(d); let at = 0; const host = h('div.pilha'), shot = (): Shot => ({ cx: 0, cy: .76, height: 1.72, shift: -.27, tint: list[at] ? GEMS[list[at].grade] : undefined, acts: [{ side: 'player', look: list[at] ? { ...d.look, [list[at].cat]: list[at].n } as Look : d.look, x: 0, turn: ['back'].includes(list[at]?.cat) ? 2.6 : -.3 }] });
  const draw = () => clear(host, h('div.trio', null, list.map((it, i) => h('button.opcao.grau' + it.grade, { 'aria-pressed': String(i === at), on: () => { at = i; draw(); app.show(shot()); } }, h('span.vitral', null, mini(it)), h('strong', null, it.name), h('small', { style: { color: GEMS[it.grade] } }, about(it))))), h('div.fileira', null, h('button.principal', { disabled: !list.length, on: () => { const it = list[at]; if (take(it)) { d.look = { ...d.look, [it.cat]: it.n } as Look; store.write(); sound.play('win', .6); app.toast(T('{n} é sua', { n: T(it.name) })); if (picksLeft(d)) app.go(pickScreen(app, after)); else after(); } } }, 'Escolher'), h('button.botao', { on: after }, 'Decidir depois')));
  draw(); return app.sheet(T('Escolha 1 de 3'), [host], { shot: shot(), back: after });
};
// Only the levels that give something to keep. The coins of the others arrive by themselves.
export const trailScreen = (app: App) => (): View => {
  const d = store.data, l = levelOf(d.xp), left = picksLeft(d), list = Array.from({ length: TOP }, (_, i) => i + 1).filter(n => { const p = prizeOf(n); return n > 1 && (p.power || p.piece || p.pick); }), soon = list.find(n => n > l.level);
  const rows = list.map(n => { const p = prizeOf(n); return h('li.degrau' + (n <= l.level ? '.feito' : '') + (n === soon ? '.agora' : ''), null, h('b', null, String(n)), h('span', null, p.power ? T(POWERS[p.power].name) : p.text), p.power ? icon(POWERS[p.power].icon, 26) : null); });
  setTimeout(() => rows[Math.max(0, list.indexOf(soon ?? TOP))]?.scrollIntoView({ block: 'nearest' }), 60);
  return app.sheet(T('Nível {n}', { n: l.level }), [h('div.pilha', null, l.level < TOP ? h('div.meta', null, h('b', null, T('{a} de {b} XP', { a: l.into, b: l.next })), h('span.soft', null, T('Nível {n}', { n: l.level + 1 })), bar(l.into, l.next)) : null, left ? h('div', null, h('button.principal', { on: () => app.go(pickScreen(app, () => app.go(trailScreen(app)))) }, T(left === 1 ? 'Escolher 1 peça' : 'Escolher {n} peças', { n: left }))) : null, h('ol.escada', null, rows))]);
};
// End of a match: result first, then what it gave, then the three nearest goals.
export const resultScreen = (app: App, s: Setup, r: Report) => (): View => {
  const g = app.game!, m = g.m, P = m.powers.stats, note = g.note, rival = s.rival ? rivalOf(s.rival) : null, menu = () => app.go(app.hub);
  const on = () => { const go = r.story ? () => app.go(story(app, r.story, () => flow())) : () => flow(), flow = () => r.picks && Math.floor(r.to.level / 5) > Math.floor(r.from.level / 5) ? app.go(pickScreen(app, end)) : end(); go(); }, end = () => s.mode === 'league' ? app.go(leagueScreen(app)) : s.mode === 'cup' ? app.go(app.cupScreen) : r.next ? app.go(careerScreen(app)) : menu(); if (r.next) chosen = { chapter: rivalOf(r.next).chapter, id: r.next };
  const more = r.story || r.picks && Math.floor(r.to.level / 5) > Math.floor(r.from.level / 5);
  const l = r.to, more1 = h('div.pilha', { hidden: true }, h('p.soft', null, T('Chutes {a} a {b} · Posse {c}% · Defesas {d} · Poderes {e} a {f}', { a: P.player.shots, b: P.bot.shots, c: note.hold, d: note.saves, e: P.player.powers, f: P.bot.powers })), r.contract && !r.contract.ok ? h('p.soft', null, T('Contrato não cumprido: {n}', { n: T(GOALS[r.contract.id].text) })) : null, r.prizes.map(t => h('p', null, t)), h('div.metas', null, r.near.map(n => h('div.meta', null, h('b', null, n.name), h('span', null, n.text), bar(n.have, n.need)))));
  const gifts = [...r.pieces.slice(0, 3).map(chip), ...r.powers.map(p => h('span.poderzinho', null, icon(POWERS[p].icon, 28), h('span', null, T('Poder {n}', { n: T(POWERS[p].name) }))))], got = [r.contract?.ok ? T('Contrato cumprido: {n}', { n: T(GOALS[r.contract.id].text) }) : '', r.cup.length ? T('Objetivo cumprido: {n}', { n: r.cup.map(o => T(o.name)).join(', ') }) : ''].filter(Boolean);
  return {
    back: menu, shot: { cx: 0, cy: .76, height: 1.75, shift: .23, tint: r.result === 'win' ? undefined : r.result === 'loss' ? '#7a2f55' : '#4a5a9a', acts: [{ side: 'player', look: s.me.look, x: -.05, act: r.result === 'win' ? 'vitoria' : r.result === 'loss' ? 'derrota' : 'parado' }] },
    el: h('div.fim', null, h('section', null, h('h2.' + r.result, null, r.champion ? 'CAMPEÃO' : r.result === 'win' ? 'VITÓRIA' : r.result === 'loss' ? 'DERROTA' : 'EMPATE'), h('div.fileira', { style: { gap: '20px' } }, h('div.resultado', null, m.score.player + ' × ' + m.score.bot), r.stars ? h('span.estrelas.tres-estrelas', { role: 'img', label: T(bits(r.stars) === 1 ? '1 estrela nova' : '{n} estrelas novas', { n: bits(r.stars) }) }, [1, 2, 4].filter(b => r.stars & b).map(() => star(true))) : null),
      h('div.subida', null, h('span.anel', { style: { '--ate': 100 * l.into / Math.max(1, l.next) + '%' } }, String(l.level)), bar(l.into, l.next)), h('div.ganhos', null, h('b', null, '+' + r.gain + ' XP'), h('b.gold', null, T('+{n} fichas', { n: r.coins + r.closed.coins }))),
      got.map(t => h('p.gold', null, t)), gifts.length ? h('div.premios', null, gifts, r.pieces.length > 3 ? h('small.soft', null, T('e mais {n} no vestiário', { n: r.pieces.length - 3 })) : null) : null, app.extraResult(r),
      r.result !== 'win' && rival && rival.id !== 'sombra' ? h('p', null, rival.tip) : null, more1,
      h('div.fileira', null, !store.data.made ? h('button.principal', { on: () => app.go(createScreen(app)) }, 'Criar meu craque') : more ? h('button.principal', { on }, 'Continuar') : s.mode === 'cup' || s.mode === 'league' ? h('button.principal', { on: end }, 'Ver tabela') : r.next ? h('button.principal', { on: () => app.go(careerScreen(app)) }, 'Próximo rival') : h('button.principal', { on: () => app.again() }, r.result === 'win' ? 'Jogar de novo' : 'Revanche'), h('button.botao', { on: menu }, 'Menu')), h('div.fileira', null, h('button.elo', { 'aria-expanded': 'false', on: (e: MouseEvent) => { more1.hidden = !more1.hidden; (e.currentTarget as HTMLElement).setAttribute('aria-expanded', String(!more1.hidden)); if (!more1.hidden) more1.scrollIntoView({ block: 'nearest' }); } }, 'Detalhes da partida'), app.clipButton(g)))),
  };
};
void ALL_ITEMS; void key; void titles;
