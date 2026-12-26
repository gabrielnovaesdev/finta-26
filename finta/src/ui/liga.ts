// The league: table, next match, the season that ended and the prizes on the way.
import { h } from './dom.ts';
import { T } from './text.ts';
import type { App, View } from './app.ts';
import { store } from '../meta/save.ts';
import { rivalOpen } from '../meta/economy.ts';
import * as liga from '../meta/liga.ts';
import { ALL_RIVALS, RIVALS, rivalOf } from '../data/rivals.ts';
import { LEVEL_NAMES } from '../data/levels.ts';
import { arenaOf } from '../data/arenas.ts';
import { bar } from './career.ts';
import { modesScreen } from './modes.ts';
import { setItems, way } from '../meta/closet.ts';
export const league = (): liga.LeagueState | null => liga.sound(store.data.league, id => ALL_RIVALS.some(r => r.id === id));
const open = () => { const l = RIVALS.filter(r => rivalOpen(r.id)); return l.length >= 5 ? l : RIVALS.slice(0, 6); }, seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
export function playLeague(app: App) { const l = league()!; if (liga.over(l)) return; const id = l.rivals[liga.foeAt(l.games.length) - 1]; app.face(app.setup('league', id, liga.LEVEL[l.div])); }
export const leagueScreen = (app: App) => (): View => {
  const d = store.data, l = league(), back = () => app.go(modesScreen(app)), again = () => app.go(leagueScreen(app)); d.league = l;
  const name = (id: string) => id === 'voce' ? d.name.toUpperCase() : rivalOf(id).name, set = setItems('abissal'), got = set.filter(i => way(i).open).length;
  const prizes = h('div.pilha', null, h('b', null, 'Pacote Abissal'), h('p.soft', null, 'Uma arena, um rival e oito peças que só a Liga abre.'), ...([['Aquário Real', 'na terceira divisão', 3], ['ABISSAL', 'na segunda divisão', 2]] as [string, string, number][]).map(([a, b, n]) => h('div.opcao' + ((l?.best ?? 4) <= n ? '.feita' : ''), null, h('strong', null, a), h('small', null, b))), h('div.meta', null, h('b', null, 'Coleção Abissal'), h('span', null, T('{a} de {b} peças', { a: got, b: set.length })), bar(got, set.length)));
  if (!l) return app.sheet('Liga', [h('div.pilha', null, h('p', null, 'Seis times, turno e returno, dez jogos por temporada. Os dois primeiros sobem, os dois últimos descem. São quatro divisões, e cada uma joga em um nível mais alto.'), h('div', null, h('button.principal', { on: () => { d.league = liga.create(seed(), open()); store.write(); again(); } }, 'Entrar na quarta divisão')), prizes)], { back });
  const done = liga.over(l), n = l.games.length, rows = liga.table(l), next = done ? null : rivalOf(l.rivals[liga.foeAt(n) - 1]), e = done ? liga.end(l) : null; if (next) app.stage.place(arenaOf(next.arena));
  const zone = (i: number) => i < liga.MOVE ? l.div > 1 ? '.sobe' : i ? '' : '.sobe' : i >= 6 - liga.MOVE && l.div < 4 ? '.desce' : '';
  return app.sheet(liga.DIVISIONS[l.div], [h('div.pilha', null,
    e ? h('div.faixa' + (e.to < l.div || e.champion ? '.feito' : ''), null, h('small', null, T('Fim da temporada {n}, {p}º lugar', { n: l.season, p: e.at })), h('strong', null, e.champion ? 'Campeão da divisão' : e.to < l.div ? 'Você subiu' : e.to > l.div ? 'Você desceu' : 'Você ficou'), h('p', null, e.coins ? T('A temporada pagou {n} fichas.', { n: e.coins }) : 'Os dois últimos não recebem prêmio.'), h('div', null, h('button.principal', { on: () => { d.league = liga.create(seed(), open(), l); store.write(); again(); } }, T('Jogar na {d}', { d: T(liga.DIVISIONS[e.to]).toLowerCase() }))))
      : h('div.faixa', null, h('small', null, T('Temporada {s}, jogo {n} de {t}', { s: l.season, n: n + 1, t: liga.GAMES })), h('strong', null, T('Contra {n}', { n: next!.name })), h('p', null, T('{a}, nível {l}, até 5 gols', { a: T(arenaOf(next!.arena).name), l: T(LEVEL_NAMES[liga.LEVEL[l.div]]).toLowerCase() })), h('div', null, h('button.principal', { on: () => playLeague(app) }, 'Jogar'))),
    h('div.colunas', null, h('div.pilha', null, h('table.tabela.liga', null, h('tr', null, ['', 'Time', 'J', 'SG', 'Pts'].map(t => h('th', { scope: 'col' }, t))), rows.map((r, i) => h('tr' + (r.id === 'voce' ? '.eu' : '') + zone(i), null, [String(i + 1), name(r.id), String(r.games), (r.scored - r.conceded > 0 ? '+' : '') + (r.scored - r.conceded), String(r.points)].map(t => h('td', null, t))))), h('p.soft', null, l.div === 1 ? 'O primeiro é campeão da Liga. Os dois últimos descem.' : l.div === 4 ? 'Os dois primeiros sobem de divisão.' : 'Os dois primeiros sobem, os dois últimos descem.'), l.titles ? h('p.gold', null, T('Títulos da Liga: {n}', { n: l.titles })) : null),
      h('div.pilha', null, h('b', null, 'Seus jogos'), n ? h('div.jogos', null, l.games.map((g, i) => h('span.' + (g[0] > g[1] ? 'win' : g[0] < g[1] ? 'loss' : 'tie'), null, rivalOf(l.rivals[liga.foeAt(i) - 1]).name, h('b', null, g[0] + ' × ' + g[1])))) : h('p.soft', null, 'A temporada começa agora.'), prizes)))], { wide: true, back });
};
