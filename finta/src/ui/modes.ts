// Everything that is not the career: one against one, survival, the situation of the day, skills and what each shows at the end.
import { clear, h } from './dom.ts';
import { T } from './text.ts';
import type { App, View } from './app.ts';
import { bar, stars } from './career.ts';
import type { Game } from '../game.ts';
import type { Setup } from '../ai/build.ts';
import type { Look } from '../data/kit.ts';
import type { Shot } from '../render/stage.ts';
import { store } from '../meta/save.ts';
import { placed, places } from '../meta/lugar.ts';
import { league, leagueScreen } from './liga.ts';
import { arenasScreen } from './editor.ts';
import * as liga from '../meta/liga.ts';
import { pool, rivalOpen } from '../meta/economy.ts';
import { close, mode } from '../meta/feats.ts';
import { dailyDone, dailyOf, dayOf, settleDaily } from '../meta/daily.ts';
import { ENERGY, Endure, Streak, TIME } from '../meta/survival.ts';
import { settle } from '../meta/reward.ts';
import { SERIES, SKILLS, skillOf } from '../data/desafios.ts';
import { MODS, clash } from '../data/variacoes.ts';
import { arenaOf } from '../data/arenas.ts';
import { ALL_RIVALS, RIVALS, rivalOf } from '../data/rivals.ts';
import { LEVEL_NAMES } from '../data/levels.ts';
import { input, keyName } from '../input/input.ts';
import { sound } from '../audio/sound.ts';

export const seedNow = () => crypto.getRandomValues(new Uint32Array(1))[0];
export function modRow(mods: Set<string>, draw: () => void) { return h('div.pilha', null, h('b', null, 'Variações'), h('div.fileira', { role: 'group', label: 'Variações' }, MODS.map(m => h('button.botao', { 'aria-pressed': String(mods.has(m.id)), title: T(m.text), on: () => { if (mods.has(m.id)) mods.delete(m.id); else { for (const x of [...mods]) if (clash(x, m.id)) mods.delete(x); mods.add(m.id); } draw(); } }, m.name))), mods.size ? h('small.soft', null, [...mods].map(id => T(MODS.find(m => m.id === id)!.text)).join(' · ')) : null); }
export const modesScreen = (app: App) => (): View => {
  const d = store.data, lg = league(), day = dailyOf(dayOf()), done = dailyDone(), r = rivalOf(day.rival); app.stage.place(arenaOf(day.arena));
  const card = (name: string, note: string, run: () => void, extra: HTMLElement | null = null) => h('button.opcao', { on: run }, h('strong', null, name), h('small', null, note), extra);
  return app.sheet('Modos', [h('div.pilha', null, h('div.dia' + (done ? '.feito' : ''), null, h('small', null, done ? 'Desafio do dia, cumprido' : 'Desafio do dia, vale 40 fichas'), h('strong', null, day.title), h('p', null, T(day.text, day.fill)), h('div.fileira', null, h('button.principal', { on: () => playDaily(app) }, done ? 'Jogar de novo' : 'Jogar'), h('span.soft', null, T('{n} cumpridos até hoje', { n: d.daily.done })))),
    h('div.grade', null, card('Partida livre', 'Rival, arena, poderes e variações à sua escolha', () => app.go(app.free)), card('Liga', lg ? T('{d}, jogo {n} de 10', { d: T(liga.DIVISIONS[lg.div]), n: Math.min(10, lg.games.length + 1) }) : 'Temporadas de dez jogos, com subida e queda', () => app.go(leagueScreen(app))), card('1 contra 1', 'Duas pessoas, no mesmo aparelho', () => app.go(versusScreen(app))), card('Pela internet', 'Convide uma pessoa com um código', () => void app.online()), card('Sobrevivência', T('Rivais em sequência, cinco barras de energia. Recorde: {n}', { n: d.count.sobrevive ?? 0 }), () => survive(app)), card('Desafios de habilidade', T('{n} de 30 cumpridos', { n: Object.values(d.skill).filter(n => n > 0).length }), () => app.go(skillsScreen(app))), card('Minhas arenas', d.arenas.length ? T(d.arenas.length === 1 ? '1 arena criada' : '{n} arenas criadas', { n: d.arenas.length }) : 'Monte um campo e mande para os amigos', () => app.go(arenasScreen(app)))))], { shot: { cx: 0, cy: .72, height: 2.1, shift: -.27, acts: [{ side: 'bot', look: app.dressed(day.rival, d.look), x: .01, yaw: 0 }] }, extra: h('span.soft', null, T('Contra {n}', { n: r.name })) });
};
// ---- The situation of the day
export function playDaily(app: App) { const x = dailyOf(dayOf()); app.play(app.setup('daily', x.rival, x.level, { arena: x.arena, time: x.time, goals: x.goals, mods: x.mods, start: x.start, day: x.day, seed: x.day * 7919 + 3, classic: false })); }
// ---- Two people
let guest: { name: string; look: Look | null; arena: string; time: number; goals: number; mods: Set<string> } = { name: 'VISITA', look: null, arena: 'luzes', time: 90, goals: 5, mods: new Set() };
export const versusScreen = (app: App) => (): View => {
  const d = store.data, looks: [string, Look][] = [...d.outfits.filter(Boolean).map(o => [o.name, o.look] as [string, Look]), ...ALL_RIVALS.filter(r => r.id !== 'sombra' && rivalOpen(r.id)).map(r => [r.name, r.look] as [string, Look])]; if (!guest.look) guest.look = looks[0]?.[1] ?? rivalOf('farol').look; const host = h('div.pilha');
  const shot = (): Shot => ({ cx: 0, cy: .72, height: 2.6, shift: -.27, acts: [{ side: 'player', look: d.look, x: -.52 }, { side: 'bot', look: { ...guest.look!, name: guest.name } as Look, x: .56 }] }), row = (label: string, list: [string | number, string][], k: 'arena' | 'time' | 'goals') => h('div.pilha', null, h('b', null, label), h('div.fileira', { role: 'group' }, list.map(([v, t]) => h('button.botao', { 'aria-pressed': String(guest[k] === v), on: () => { (guest as any)[k] = v; if (k === 'arena') app.stage.place(arenaOf(placed(guest.arena).arena)); draw(); } }, t))));
  const draw = () => { clear(host, h('div.duplas', null, h('div', null, h('b', null, d.name), h('span', null, 'A D andam, W pula, Espaço chuta'), h('small.soft', null, 'com dois controles, o primeiro')), h('div', null, h('b', null, guest.name), h('span', null, '← → andam, ↑ pula, Enter chuta'), h('small.soft', null, 'ou um controle'))),
    h('label.linha', null, h('span', null, 'Nome da visita'), h('input', { type: 'text', maxlength: '14', value: guest.name, oninput: (e: Event) => { guest.name = (e.target as HTMLInputElement).value.trim().slice(0, 14).toUpperCase() || 'VISITA'; } }), h('span')), h('b', null, 'Visual da visita'), h('div.fileira', null, looks.map(([n, l]) => h('button.botao', { 'aria-pressed': String(guest.look === l), on: () => { guest.look = l; draw(); app.show(shot()); } }, n))),
    row('Arena', places(), 'arena'), row('Tempo', [[60, '1 min'], [90, '1 min 30'], [180, '3 min']], 'time'), row('Gols para vencer', [[3, '3'], [5, '5'], [99, 'Só o tempo']], 'goals'), modRow(guest.mods, draw), h('div.acoes', null, h('button.principal', { on: () => app.play({ ...app.setup('versus', 'farol', 'normal', { rival: null, ...placed(guest.arena), time: guest.time, goals: guest.goals, mods: [...guest.mods] }), foe: { name: guest.name, look: { ...guest.look!, name: guest.name } as Look } }) }, 'Jogar'))); };
  app.stage.place(arenaOf(placed(guest.arena).arena)); draw(); return app.sheet('1 contra 1', [host], { shot: shot(), back: () => app.go(modesScreen(app)) });
};
function versusEnd(app: App, s: Setup, g: Game) {
  mode('versus'); const c = close(); store.write(); const [a, b] = [g.m.score.player, g.m.score.bot], won = a > b ? s.me : b > a ? s.foe : null, P = g.m.powers.stats; sound.play('win');
  app.go(() => ({ back: () => app.go(modesScreen(app)), shot: { cx: 0, cy: .72, height: 2.2, shift: .22, acts: [{ side: 'player', look: (won ?? s.me).look, x: -.05, act: won ? 'vitoria' : 'parado' }] }, el: h('div.fim', null, h('section', null, h('h2' + (won ? '.win' : ''), null, won ? T('{n} VENCEU', { n: won.name.toUpperCase() }) : 'EMPATE'), h('div.resultado', null, a + ' × ' + b), h('p.soft', null, T('Chutes {a} a {b} · Posse {c}% · Poderes {d} a {e}', { a: P.player.shots, b: P.bot.shots, c: g.note.hold, d: P.player.powers, e: P.bot.powers })), closed(c), h('div.fileira', null, h('button.principal', { on: () => app.again() }, 'Revanche'), h('button.botao', { on: () => app.go(versusScreen(app)) }, 'Trocar opções'), app.clipButton(g), h('button.botao', { on: () => app.go(app.hub) }, 'Menu')))) }));
}
export const closed = (c: ReturnType<typeof close>) => c.feats.length || c.stickers.length ? h('div.pilha', null, c.feats.map(f => h('p.gold', null, h('b', null, T('Conquista: {n}', { n: T(f.name) })), ' · ', T(f.goal))), c.stickers.length ? h('p', null, T(c.stickers.length === 1 ? 'Figurinha nova: {n}' : 'Figurinhas novas: {n}', { n: c.stickers.map(s => T(s.name)).join(', ') })) : null, c.pages.map(p => h('p.gold', null, T('Página completa: {n}', { n: T(p) }))), c.coins ? h('small.soft', null, T('+{n} fichas do álbum', { n: c.coins })) : null) : null;
// ---- Survival
let run: Streak | null = null;
export function survive(app: App, go = new Streak(seedNow(), RIVALS.filter(r => rivalOpen(r.id)).map(r => r.id))) { run = go; const id = run.rival; app.play(app.setup('survival', id, run.level, { time: TIME, goals: 99, rules: { count: run.beaten ? 90 : 240 } })); app.game!.m.scenario = new Endure(run); app.hud!.energy(run.energy, run.beaten); app.game!.onEvent = e => { app.hud!.hear(e); if (e.type === 'goal' && e.side === 'bot') app.hud!.energy(Math.max(0, run!.energy - app.game!.m.score.bot), run!.beaten); }; }
function surviveEnd(app: App, s: Setup, g: Game) {
  const go = run!, was = rivalOf(s.rival!), won = go.settle(g.m), c0 = store.data.count, r = settle(s, g.m, g.note), record = go.beaten > (c0.sobrevive ?? 0); if (record) { c0.sobrevive = go.beaten; } const c = close(); store.write(); sound.play(won ? 'win' : 'loss');
  app.go(() => ({ back: () => app.go(modesScreen(app)), shot: { cx: 0, cy: .72, height: 2.2, shift: .22, acts: [{ side: 'player', look: s.me.look, x: -.05, act: go.over ? 'derrota' : won ? 'festa' : 'cansado' }] }, el: h('div.fim', null, h('section', null, h('h2.' + (go.over ? 'loss' : 'win'), null, go.over ? 'FIM' : won ? 'PASSOU' : 'DE NOVO'), h('div.resultado', null, T(go.beaten === 1 ? '1 rival' : '{n} rivais', { n: go.beaten })), energy(go.energy), h('p.soft', null, won ? T('{n} ficou para trás.', { n: was.name }) : go.over ? T('{n} levou a última barra.', { n: was.name }) : T('O tempo acabou e {n} continua de pé.', { n: was.name })), h('div.ganhos', null, h('b', null, '+' + r.gain + ' XP'), h('b.gold', null, T('+{n} fichas', { n: r.coins }))), record && go.over ? h('p.gold', null, h('b', null, 'Novo recorde')) : null, closed(r.closed), closed(c),
    go.over ? null : h('p', null, T('Próximo: {n}, nível {l}', { n: rivalOf(go.rival).name, l: T(LEVEL_NAMES[go.level]).toLowerCase() })), h('div.fileira', null, h('button.principal', { on: () => go.over ? survive(app) : survive(app, go) }, go.over ? 'Começar outra' : 'Continuar'), h('button.botao', { on: () => app.go(app.hub) }, 'Menu')))) }));
}
export const energy = (n: number) => h('span.energia', { role: 'img', label: T('{n} de 5 barras de energia', { n }) }, Array.from({ length: ENERGY }, (_, i) => h('i' + (i < n ? '.cheia' : ''))));
// ---- Skills
export const skillsScreen = (app: App) => (): View => { const d = store.data; return app.sheet('Desafios de habilidade', SERIES.map(s => h('section.pilha.serie', null, h('h3', null, s), h('div.cinco', null, SKILLS.filter(k => k.series === s).map(k => h('button.opcao' + (d.skill[k.id] ? '.feita' : ''), { on: () => playSkill(app, k.id) }, h('strong', null, k.name), h('small', null, k.say), stars([0, 1, 3, 7][d.skill[k.id] ?? 0])))))), { wide: true, back: () => app.go(app.practice), extra: h('strong.placa', null, T('{n} de 90 ★', { n: Object.values(d.skill).reduce((a, b) => a + b, 0) })) }); };
export function playSkill(app: App, id: string) { const k = skillOf(id); app.play(app.setup('skill', k.foe?.rival ?? 'farol', k.foe?.level ?? 'normal', { rival: k.foe?.rival ?? null, arena: k.arena ?? 'luzes', time: 600, goals: 99, classic: false, deck: [], skill: id, contract: undefined, rules: { count: 1, ...(k.platforms ? { platforms: k.platforms } : {}) } })); }
function skillEnd(app: App, s: Setup, g: Game) {
  const q = g.skill!, k = q.skill, d = store.data, old = d.skill[k.id] ?? 0, best = Math.max(old, q.stars); d.skill[k.id] = best; mode('skill'); if (!old) d.coins += 15; if (best > old) d.xp += 25 * (best - old); const c = close(); store.write(); sound.play('win'); const at = SKILLS.indexOf(k), next = SKILLS[at + 1], secs = (q.clock / 60).toFixed(1), wall = k.stages[0].do === 'defesa';
  app.go(() => ({ back: () => app.go(skillsScreen(app)), shot: { cx: 0, cy: .72, height: 2.2, shift: .22, acts: [{ side: 'player', look: s.me.look, x: -.05, act: 'festa' }] }, el: h('div.fim', null, h('section', null, h('h2.win', null, k.name), h('div.tres-estrelas', null, stars([0, 1, 3, 7][q.stars])), h('p', null, wall ? T(q.missed ? '{n} passaram' : 'Nenhuma passou', { n: q.missed }) : T('{n} segundos', { n: secs })), q.stars < 3 ? h('p.soft', null, wall ? k.pace[0] ? T('Três estrelas: até {n} gol sofrido', { n: k.pace[0] }) : 'Três estrelas: nenhum gol sofrido' : T('Três estrelas: {n} segundos', { n: k.pace[0] })) : null, !old ? h('p.gold', null, T('+{n} fichas', { n: 15 })) : null, closed(c), h('div.fileira', null, next ? h('button.principal', { on: () => playSkill(app, next.id) }, T('Próximo: {n}', { n: T(next.name) })) : null, h('button.botao', { on: () => playSkill(app, k.id) }, 'De novo'), h('button.botao', { on: () => app.go(skillsScreen(app)) }, 'Lista')))) }));
}
// ---- The end of every mode that has one of its own. Returns false when the common result serves.
export function finish(app: App, s: Setup, g: Game): boolean {
  if (s.mode === 'versus') { versusEnd(app, s, g); return true; } if (s.mode === 'survival') { surviveEnd(app, s, g); return true; } if (s.mode === 'skill') { skillEnd(app, s, g); return true; } return false;
}
export function dayLine(s: Setup, g: Game): HTMLElement | null { if (s.mode !== 'daily' || s.day === undefined) return null; const was = store.data.daily.done, ok = settleDaily(s.day, g.note), c = close(); return h('div.pilha', null, h('p' + (ok ? '.gold' : '.soft'), null, h('b', null, ok ? store.data.daily.done > was ? 'Desafio do dia cumprido: +40 fichas' : 'Desafio do dia cumprido de novo' : 'Desafio do dia: ainda não. Tente outra vez')), closed(c)); }
void bar; void pool; void input; void keyName;
