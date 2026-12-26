// Screens and the way between them. The 3D stage is always behind.
import { clear, h, icon, moveFocus } from './dom.ts';
import { T } from './text.ts';
import { Hud } from './hud.ts';
import { Game } from '../game.ts';
import type { Mode, Setup } from '../ai/build.ts';
import { store, levelOf } from '../meta/save.ts';
import * as cup from '../meta/cup.ts';
import { firstWins, nextRival, plainMode, settle, type Report } from '../meta/reward.ts';
import { picksLeft, pool, rivalOpen, starsOf } from '../meta/economy.ts';
import { RIVALS, bossOf, numOf, rivalOf } from '../data/rivals.ts';
import { POWERS } from '../data/powers.ts';
import { GOALS } from '../data/goals.ts';
import { bar, careerScreen, pickScreen, resultScreen, story, trailScreen } from './career.ts';
import { typing } from './teclado.ts';
import { creditsScreen } from './creditos.ts';
import { vision } from '../data/cores.ts';
import { langRow } from './primeira.ts';
import { closed, dayLine, finish, modRow, modesScreen, skillsScreen } from './modes.ts';
import { albumScreen } from './album.ts';
import { dailyDone, weekOf, weekly } from '../meta/daily.ts';
import { close, mode as played } from '../meta/feats.ts';
import { Film, canFilm, save } from '../render/clipe.ts';
import { STICKERS } from '../data/figurinhas.ts';
import { modOf } from '../data/variacoes.ts';
import { arenaOf } from '../data/arenas.ts';
import { LEVEL_IDS, LEVEL_NAMES, type LevelId } from '../data/levels.ts';
import { DEUS, palette, type Look } from '../data/kit.ts';
import { input, keyName } from '../input/input.ts';
import { sound } from '../audio/sound.ts';
import { narrator } from '../audio/voz.ts';
import type { Quality, Shot, Stage } from '../render/stage.ts';
import { closetScreen } from './closet.ts';
import { openCount, titles } from '../meta/closet.ts';
import { placed, places } from '../meta/lugar.ts';
import { ALL_ITEMS } from '../data/wardrobe.ts';

const root = document.getElementById('ui')!;
// Automatic quality starts high on a computer and low on a phone, and only goes down when the picture is late.
export const qualityNow = (): Quality => { const s = store.data.settings; return s.quality !== 'auto' ? s.quality : s.auto || (matchMedia('(pointer:coarse)').matches ? 'low' : 'high'); };
// Choices that change the whole page at once.
export function reading() { const s = store.data.settings; document.documentElement.style.fontSize = Math.round((s.text || 1) * 100) + '%'; vision(s.vision === 'contrast'); }
export type View = { el: HTMLElement; shot: Shot; back?: () => void };
type Screen = () => View; const CALM = { level: 0 as const, ahead: 0 };
export class App {
  game: Game | null = null; hud: Hud | null = null; private shot!: Shot; private layer: HTMLElement | null = null; private back: (() => void) | null = null; private last: Setup | null = null; signed = '';
  readonly stage: Stage;
  constructor(stage: Stage) {
    this.stage = stage;
    input.onPause = () => { if (this.game && !this.game.over) { if (this.game.paused) this.resume(); else this.pause(); } };
    input.onNav = d => { const top = this.layer ?? root; if (d === 'ok') { const e = document.activeElement as HTMLElement; if (e && top.contains(e)) { if (e.matches('input[type=text]')) this.letters(e as HTMLInputElement); else e.click(); } else moveFocus(top, 'down'); return true; } if (d === 'prev' || d === 'next') return this.turn(top, d === 'next' ? 1 : -1); if (d === 'back') { if (this.back) { sound.play('back'); this.back(); return true; } return false; } return moveFocus(top, d); };
  }
  // Shoulder buttons walk the tabs of the screen.
  private turn(top: HTMLElement, by: number) { const row = top.querySelector('.abas') ?? top.querySelector('.grupos'), l = [...row?.querySelectorAll<HTMLElement>('button') ?? []], i = l.findIndex(b => b.getAttribute('aria-pressed') === 'true'); if (!l.length) return false; l[(i + by + l.length) % l.length].click(); return true; }
  private letters(f: HTMLInputElement) { const was = this.back, end = () => { this.layer?.remove(); this.layer = null; this.back = was; f.focus(); }, box = typing(f, end); this.layer = box; this.back = end; root.append(box); box.querySelector('button')!.focus(); }
  private pace: number[] = []; private before = 0;
  private watch(now: number) {
    const d = now - this.before, g = this.game, s = store.data.settings; this.before = now; if (!g || g.paused || s.quality !== 'auto' || this.stage.quality === 'low' || document.hidden || d > 250 || d <= 0) { this.pace = []; return; }
    this.pace.push(d); if (this.pace.length < 150) return; const late = [...this.pace].sort((a, b) => a - b)[105]; this.pace = []; if (late > 21) { s.auto = this.stage.quality === 'high' ? 'mid' : 'low'; store.write(); this.stage.setQuality(s.auto); }
  }
  // Films the last goal over the current screen and gives the file to the person.
  private film: Film | null = null; clip(g: Game, b: HTMLElement) {
    if (this.film) return; const keep = [...root.children], film = this.film = new Film(this.stage, g); root.replaceChildren(h('div.gravando', { role: 'status' }, h('i'), 'Gravando o clipe'));
    void film.done.then(file => { root.replaceChildren(...keep); b.focus(); if (file.size < 2000) { this.toast(T('Este navegador não gravou o clipe')); return; } save(file, 'finta26-gol-' + new Date().toISOString().slice(0, 10) + '.' + film.ext); store.bump('clipes'); const c = close(); store.write(); this.toast(c.feats.length ? T('Conquista: {n}', { n: T(c.feats[0].name) }) : T('Clipe salvo na pasta de downloads')); });
  }
  clipButton(g: Game) { return g.goalCut.length && canFilm() ? h('button.botao', { on: (e: MouseEvent) => this.clip(g, e.currentTarget as HTMLElement) }, 'Salvar clipe do gol') : null; }
  frame(now: number) { input.poll(now); sound.tick(); if (!this.game) sound.feel(CALM); this.watch(now); if (this.film) { if (!this.film.frame(now)) this.film = null; } else if (this.game) { this.game.frame(now); this.hud?.frame(); } else this.stage.menu(now, this.shot, store.data.settings.still); }
  go(screen: Screen) {
    document.body.classList.remove('partida');    this.game?.close(); this.game = null; this.hud = null; const s = screen(); this.shot = s.shot; this.back = s.back ?? null; this.layer = null; root.replaceChildren(s.el);
    if (input.lastDevice !== 'touch') (s.el.querySelector<HTMLElement>('[autofocus], .principal') ?? s.el.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
  }
  show(shot: Shot) { this.shot = shot; }
  toast(text: string) { document.querySelector('.brinde')?.remove(); const e = h('div.brinde', { role: 'status' }, text); document.body.append(e); setTimeout(() => e.remove(), 2600); }
  // ---- Rivals
  dressed(id: string, mine: Look): Look {
    const r = rivalOf(id); if (id === 'sombra') return { ...mine, skin: 12, gaze: 11, name: '', num: 0 } as Look; const look = { ...r.look, num: numOf(id) } as Look; if (look.clothes === DEUS.clothes) { if (mine.clothes === look.clothes) look.clothes = r.alt; return look; }
    // Two shirts of close colours are one shirt from afar: take the first that stands apart.
    const rgb = (n: number) => { const v = parseInt((palette[n] ?? palette[0])[0].slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }, apart = (n: number) => { const [a, b] = [mine.clothes, n].map(rgb); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 130; };
    look.clothes = [look.clothes, r.alt, 3, 7, 1, 6].find(apart) ?? r.alt; return look;
  }
  next() {
    const d = store.data; if (d.cup && !cup.over(d.cup)) { const i = d.cup.games.length; return { mode: 'cup' as Mode, rival: d.cup.rivals[i], level: cup.levelAt(d.cup), when: T('Copa Eclipse, rodada {n} de {t}', { n: i + 1, t: cup.ROUNDS }) }; }
    const id = nextRival(), r = rivalOf(id); return { mode: 'career' as Mode, rival: id, level: d.settings.level as LevelId, when: firstWins() === RIVALS.length ? T('Carreira completa, faltam {n} estrelas', { n: 72 - starsOf(d) }) : T(r.boss ? 'Capítulo {n}, chefe' : 'Capítulo {n}', { n: r.chapter }) };
  }
  setup(mode: Mode, rival: string, level: LevelId, o: Partial<Setup> = {}): Setup { const d = store.data, contract = mode === 'career' && this.signed ? { contract: this.signed } : {}; return { ...contract, ...(d.settings.classic ? {} : { deck: pool(d) }), ...(rival === 'sombra' ? { habits: d.habits } : {}), mode, rival, level, seed: crypto.getRandomValues(new Uint32Array(1))[0], arena: rivalOf(rival).arena, time: 60, goals: 5, classic: d.settings.classic, me: { name: d.name, look: { ...d.look, name: d.name, num: d.number } }, foe: { name: rivalOf(rival).name, look: { ...this.dressed(rival, d.look), name: rivalOf(rival).name } }, ...o }; }
  play(s: Setup) {
    document.body.classList.add('partida'); this.game?.close(); this.last = s; this.stage.place(arenaOf(s.arena)); const g = this.game = new Game(s, this.stage); this.hud = new Hud(g, () => this.pause()); this.layer = null; root.replaceChildren(this.hud.el); (document.activeElement as HTMLElement)?.blur();
    g.onEvent = e => this.hud?.hear(e); g.onReplay = on => this.hud?.replay(on); g.onFeat = n => { this.hud?.say(T('Conquista: {n}', { n: T(n) }), true); sound.play('pass'); }; g.onEnd = () => { if (s.mode === 'training') { store.data.trained = true; played('training'); store.write(); this.go(this.trained); } else if (finish(this, s, g)) return; else { this.signed = ''; const r = settle(s, g.m, g.note); if (r.champion) narrator.tell('taca', s.me.name, s.foe.name); sound.play(r.result === 'win' ? 'win' : r.result === 'loss' ? 'loss' : 'draw'); this.dayNote = dayLine(s, g); const view = resultScreen(this, s, r)(); this.go(() => view); } };
  }
  again() { if (this.last) this.play({ ...this.last, contract: undefined, seed: this.last.seed + 1 }); }
  private dayNote: HTMLElement | null = null;
  extraResult(r: Report): HTMLElement { return h('div.pilha.extra', null, this.dayNote, closed(r.closed)); }
  playNext = () => { const d0 = store.data, n = this.next(), go = () => this.play(this.setup(n.mode, n.rival, n.level, n.mode === 'cup' && d0.cup?.mod ? { mods: [d0.cup.mod] } : {})); if (n.mode === 'career' && !store.data.seen.includes('hist0') && firstWins() < 3) this.go(story(this, 0, go)); else go(); };
  train = () => this.play(this.setup('training', 'farol', 'normal', { rival: null, arena: 'luzes' }));

  online = async (code = '') => (await import('./online.ts')).openOnline(this, code);
  lab = async () => (await import('./lab.ts')).openLab(this);

  // ---- Pause
  pause() {
    if (!this.game || this.game.paused) return; this.game.pause(true); sound.play('tap');
    const g = this.game, box = h('div.janela', { role: 'dialog', 'aria-modal': 'true', label: 'Jogo pausado' }, h('section', null, h('h2', null, g.duel ? 'A partida continua' : 'Pausa'), g.setup.mode === 'training' ? null : h('p.soft', null, T('Quem fizer {n} gols vence na hora. No fim do tempo, vence quem estiver na frente.', { n: g.setup.goals })), g.setup.contract ? h('p.teal', null, T('Contrato: {n}', { n: T(GOALS[g.setup.contract].text) })) : null, g.setup.mode === 'career' && g.setup.rival ? h('p.teal', null, T('Desafio de {n}: {g}', { n: rivalOf(g.setup.rival).name, g: T(GOALS[rivalOf(g.setup.rival).goal].text) })) : null, this.soundPanel(), h('div.fileira', null, h('button.principal', { on: () => this.resume() }, 'Continuar'), g.duel ? null : h('button.botao', { on: () => this.play({ ...g.setup, seed: g.setup.seed + 1 }) }, 'Recomeçar'), h('button.botao', { on: () => this.quit() }, 'Sair'))));
    this.layer = box; this.back = () => this.resume(); root.append(box); box.querySelector<HTMLElement>('.principal')!.focus();
  }
  // Leaving an online match tells the other person.
  onQuit: (() => void) | null = null; private quit() { const run = this.game?.duel ? this.onQuit : null; if (run) run(); else this.go(this.hub); }
  resume() { this.layer?.remove(); this.layer = null; this.back = null; this.game?.pause(false); (document.activeElement as HTMLElement)?.blur(); }

  // ---- Screens
  hub: Screen = () => {
    const d = store.data, n = this.next(), r = rivalOf(n.rival), l = levelOf(d.xp), left = picksLeft(d), foe = this.dressed(n.rival, d.look); this.stage.place(arenaOf(r.arena));
    const place = (name: string, note: string, run: () => void) => h('button.lugar', { on: run }, h('strong', null, name), h('small', null, note));
    return {
      shot: { cx: 0, cy: .72, height: 2.35, acts: [{ side: 'player', look: d.look, x: -1.32 }, { side: 'bot', look: foe, x: 1.32 }] },
      el: h('div.hub', null,
        h('header.topo', null, h('div.marca', null, h('img', { src: 'img/finta.svg', alt: '' }), h('h1', null, 'FINTA 26')), h('button.perfil', { on: () => this.go(trailScreen(this)) }, h('strong', null, d.name), h('span', null, T('Nível {n}', { n: l.level })), bar(l.into, l.next), left ? h('i.novo', null, String(left)) : null), h('span.fichas', { label: T('{n} fichas', { n: d.coins }) }, String(d.coins)), h('button.botao', { on: () => this.go(this.settings) }, 'Ajustes')),
        h('main.cartaz', null,
          h('div', null, h('strong.nome', { style: { '--n': Math.max(4, d.name.length) / 2 } }, d.name)),
          h('div.centro', null, h('span.teal', null, h('b', null, n.when)), h('button.principal', { on: this.playNext }, 'JOGAR'), h('span', null, T('{a}, nível {l}, até 5 gols', { a: arenaOf(r.arena).name, l: T(LEVEL_NAMES[n.level]).toLowerCase() })), store.memory ? h('div.aviso', null, 'Este navegador não deixa salvar. Seu progresso vale só até você fechar esta página.') : null, d.trained ? null : h('button.elo', { on: this.train }, 'Treino rápido')),
          h('div', null, h('strong.nome.dela', { style: { '--n': Math.max(4, r.name.length) / 2 } }, r.name), h('span.traco-rival', null, h('b', null, r.strong), r.weak ? [' · ', h('span.teal', null, r.weak)] : null))),
        h('nav.lugares', null, place('Carreira', T('{n} de 72 estrelas', { n: starsOf(d) }), () => this.go(careerScreen(this))), place('Copa Eclipse', d.cup && !cup.over(d.cup) ? T('Rodada {n}', { n: d.cup.games.length + 1 }) : 'Quatro rivais sorteados', () => this.go(this.cupScreen)), place('Modos', dailyDone() ? 'Livre, 1 contra 1, Sobrevivência' : 'Há um desafio do dia', () => this.go(modesScreen(this))), place('Treino', 'Lições e laboratório', () => this.go(this.practice)), place('Vestiário', T('{a} de {b} peças', { a: openCount(), b: ALL_ITEMS.length }), () => this.go(closetScreen(this))), place('Álbum', T('{a} de {b} figurinhas', { a: d.album.length, b: STICKERS.length }), () => this.go(albumScreen(this))))),
    };
  };
  sheet(title: string, body: HTMLElement[], o: { shot?: Shot; back?: () => void; extra?: HTMLElement | null; wide?: boolean } = {}) {
    const back = o.back ?? (() => this.go(this.hub)), d = store.data;
    return { back, shot: o.shot ?? { cx: .0, cy: .72, height: 2.1, shift: -.24, acts: [{ side: 'player' as const, look: d.look, x: 0 }] }, el: h('div.folha' + (o.wide ? '.cheia' : ''), null, h('header.cabeca', null, h('button.botao', { on: back }, 'Voltar'), h('h2', null, title), o.extra), h('main.corpo', null, body)) };
  }
  levels(now: LevelId, pick: (l: LevelId) => void, list = LEVEL_IDS) { return h('div.fileira', { role: 'group', label: 'Nível' }, list.map(l => h('button.botao', { 'aria-pressed': String(l === now), on: () => pick(l) }, LEVEL_NAMES[l]))); }
  free: Screen = () => {
    const pick = { rival: rivalOpen('farol') ? 'farol' : 'pipoca', arena: 'luzes', level: store.data.settings.level, time: 60, goals: 5, plain: '' }, all = pool(store.data), off = new Set<string>(), mods = new Set<string>(), host = h('div.pilha');
    const row = (label: string, list: [string, string][], key: 'rival' | 'arena' | 'time' | 'goals' | 'plain') => h('div.pilha', null, h('b', null, label), h('div.fileira', { role: 'group' }, list.map(([v, t]) => h('button.botao', { 'aria-pressed': String(String(pick[key]) === v), on: () => { (pick as any)[key] = key === 'time' || key === 'goals' ? Number(v) : v; draw(); } }, t))));
    const draw = () => { const at = placed(pick.arena); this.stage.place(arenaOf(at.arena)); clear(host, row('Rival', [...RIVALS.filter(r => rivalOpen(r.id) || r.id === 'eclipse'), ...['luanova', 'sombra', 'abissal'].filter(id => rivalOpen(id)).map(rivalOf)].map(r => [r.id, r.name]), 'rival'), row('Arena', places(), 'arena'), !at.place && arenaOf(pick.arena).rule ? row('Regra da arena', [['', arenaOf(pick.arena).rule], ['1', 'Sem regra']], 'plain') : null, h('b', null, 'Nível'), this.levels(pick.level, l => { pick.level = l; draw(); }), row('Tempo', [['60', '1 min'], ['90', '1 min 30'], ['180', '3 min']], 'time'), row('Gols para vencer', [['3', '3'], ['5', '5'], ['99', 'Só o tempo']], 'goals'), modRow(mods, () => draw()), store.data.settings.classic || mods.has('classico') ? null : h('div.pilha', null, h('b', null, T('Poderes no sorteio: {a} de {b}', { a: all.length - off.size, b: all.length })), h('div.fileira.poderes', null, all.map(p => h('button.botao', { 'aria-pressed': String(!off.has(p)), title: T(POWERS[p].hint), on: () => { if (off.has(p)) off.delete(p); else off.add(p); draw(); } }, icon(POWERS[p].icon, 22), POWERS[p].name)))), h('div.acoes', null, h('button.principal', { on: () => this.play(this.setup('free', pick.rival, pick.level, { ...placed(pick.arena), time: pick.time, goals: pick.goals, plain: !!pick.plain, mods: [...mods], ...(store.data.settings.classic ? {} : { deck: all.filter(p => !off.has(p)) }) })) }, 'Jogar'))); this.shot = shot(); };
    const shot = (): Shot => ({ cx: 0, cy: .72, height: 2.1, shift: -.27, acts: [{ side: 'bot', look: this.dressed(pick.rival, store.data.look), x: .01, yaw: 0 }] }); draw(); return this.sheet('Partida livre', [host], { shot: shot(), back: () => this.go(modesScreen(this)) });
  };
  cupScreen: Screen = () => {
    const d = store.data, c = d.cup, name = (id: string) => id === 'voce' ? d.name.toUpperCase() : rivalOf(id).name, again = () => this.go(this.cupScreen), body: HTMLElement[] = [];
    if (!c) {
      let level: LevelId = 'normal'; const host = h('div.pilha'), draw = () => clear(host, h('p', null, 'Quatro rivais sorteados entre os que você já encontrou, com um chefe no fim. Vitória vale 3 pontos, empate vale 1. O último joga um nível acima.'), this.levels(level, l => { level = l; draw(); }, ['easy', 'normal', 'hard']), h('div', null, h('button.principal', { on: () => { const seed = crypto.getRandomValues(new Uint32Array(1))[0], open = RIVALS.filter(r => rivalOpen(r.id)); d.cup = cup.create(level, seed, cup.draw(seed, open.length >= 4 ? open : RIVALS.slice(0, 6))); store.write(); again(); } }, 'Começar a copa')), (w => h('div.dia', null, h('small', null, T('Copa da semana {n}', { n: w.week % 100 })), h('strong', null, modOf(w.mod)!.name), h('p', null, T('{t}. Contra {r}. A primeira vitória da semana vale 100 fichas.', { t: T(modOf(w.mod)!.text), r: w.rivals.map(id => rivalOf(id).name).join(', ') })), h('div', null, h('button.botao', { on: () => { d.cup = { ...cup.create(level, w.seed, w.rivals), week: w.week, mod: w.mod }; store.write(); again(); } }, 'Jogar a Copa da semana'))))(weekly(weekOf())), h('p.soft', null, T('Seus títulos: {n}. Cada título vale 100 fichas e uma peça da coleção Campeão.', { n: titles() }))); draw(); body.push(host);
    } else {
      const now = c.games.length, done = cup.over(c), at = cup.place(c);
      body.push(h('div.pilha', null, h('div.grade', null, c.rivals.map((id, i) => { const g = c.games[i]; return h('div.opcao' + (i === now ? '.agora' : g && g[0] > g[1] ? '.feita' : ''), null, h('strong', null, name(id)), h('small', null, g ? g[0] + ' × ' + g[1] : i === now ? 'Agora' : T('Rodada {n}', { n: i + 1 }))); })),
        done ? h('h3', null, at === 1 ? 'Campeão da Copa Eclipse' : T('{n}º lugar', { n: at })) : null,
        h('div.fileira', null, done ? h('button.principal', { on: () => { d.cup = null; store.write(); again(); } }, 'Nova copa') : h('button.principal', { on: this.playNext }, T('Jogar rodada {n}', { n: now + 1 }))),
        h('div.colunas', null, h('table.tabela', null, h('tr', null, ['', 'Time', 'J', 'SG', 'Pts'].map(t => h('th', { scope: 'col' }, t))), cup.table(c).map((r, i) => h('tr' + (r.id === 'voce' ? '.eu' : ''), null, [String(i + 1), name(r.id), String(r.games), (r.scored - r.conceded > 0 ? '+' : '') + (r.scored - r.conceded), String(r.points)].map(t => h('td', null, t))))),
          h('div.pilha', null, cup.OBJECTIVES.map(o => { const paid = c.paid.includes(o.id), bad = !paid && o.failed(c); return h('div.opcao' + (paid ? '.feita' : bad ? '.falhou' : ''), null, h('strong', null, o.name), h('small', null, o.goal), h('small.teal', null, paid ? 'Cumprido' : bad ? 'Não deu' : [o.count(c), ' +' + o.xp + ' XP'])); }))),
        done ? null : h('div', null, h('button.elo', { on: (e: MouseEvent) => { const b = e.currentTarget as HTMLElement; if (b.dataset.sure) { d.cup = null; store.write(); again(); } else { b.dataset.sure = '1'; b.textContent = T('Toque de novo para apagar esta copa'); } } }, 'Desistir desta copa'))));
    }
    return this.sheet(c?.week ? 'Copa da semana' : 'Copa Eclipse', body, { wide: !!c });
  };
  practice: Screen = () => this.sheet('Treino', [h('div.grade', null, h('button.opcao', { on: this.train }, h('strong', null, 'Primeiros passos'), h('small', null, 'Cinco lições curtas: controle, cabeceio e poder')), h('button.opcao', { on: this.lab }, h('strong', null, 'Laboratório'), h('small', null, 'Campo aberto com todos os poderes, pisos e ajustes da física')), h('button.opcao', { on: () => this.go(skillsScreen(this)) }, h('strong', null, 'Desafios'), h('small', null, 'Trinta tarefas curtas: mira, cabeça, defesa e poderes')))]);
  trained: Screen = () => this.sheet('Treino completo', [h('div.pilha', null, h('p', null, 'Na partida é a mesma bola, com alguém disputando. Quem fizer 5 gols primeiro vence.'), h('div.fileira', null, h('button.principal', { on: this.playNext }, 'Jogar'), h('button.botao', { on: this.train }, 'Repetir')))], { shot: { cx: 0, cy: .72, height: 2.1, shift: -.24, acts: [{ side: 'player', look: store.data.look, x: 0, act: 'festa' }] } });
  soundPanel() {
    const s = store.data.settings, slider = (id: 'volume' | 'crowd' | 'music', text: string) => { const out = h('output', null, String(Math.round(s[id] * 100))); return h('label.linha', null, h('span', null, text), h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(s[id] * 100)), oninput: (e: InputEvent) => { s[id] = Number((e.target as HTMLInputElement).value) / 100; s.muted = false; out.textContent = String(Math.round(s[id] * 100)); store.write(); sound.init(); }, onchange: () => sound.play('hit', .8) }), out); };
    return h('div', null, slider('volume', 'Volume'), slider('music', 'Música'), slider('crowd', 'Torcida'), h('label.linha', null, h('span', null, 'Narração'), h('input', { type: 'checkbox', checked: s.voice, onchange: (e: Event) => { s.voice = (e.target as HTMLInputElement).checked; store.write(); if (!s.voice) narrator.stop(); else narrator.tell('inicio', store.data.name, rivalOf(this.next().rival).name); } })), h('label.linha', null, h('span', null, 'Silenciar'), h('input', { type: 'checkbox', checked: s.muted, onchange: (e: Event) => { s.muted = (e.target as HTMLInputElement).checked; store.write(); sound.sync(); } })));
  }
  settings: Screen = () => {
    const s = store.data.settings, host = h('div.colunas'), names: [string, string][] = [['left', 'Esquerda'], ['right', 'Direita'], ['jump', 'Pular'], ['kick', 'Chutar'], ['pause', 'Pausar']];
    const pickRow = (label: string, list: [string | number, string][], k: 'vision' | 'text' | 'speed') => h('div.pilha', null, h('b', null, label), h('div.fileira', { role: 'group', label }, list.map(([v, t]) => h('button.botao', { 'aria-pressed': String((s[k] || 1) === v), on: () => { (s as any)[k] = v; store.write(); reading(); draw(); } }, t))));
    const draw = () => clear(host, h('section.pilha', null, h('h3', null, 'Som'), this.soundPanel(), h('h3', null, 'Idioma'), langRow(() => this.go(this.settings)), h('h3', null, 'Leitura'), pickRow('Cores', [['normal', 'Do jogo'], ['contrast', 'Alto contraste']], 'vision'), pickRow('Tamanho do texto', [[1, 'Normal'], [1.15, 'Grande'], [1.3, 'Maior']], 'text'), pickRow('Ritmo da partida', [[1, 'Normal'], [.85, 'Calmo'], [.7, 'Lento']], 'speed')), h('section.pilha', null, h('h3', null, 'Teclas'), names.map(([id, text]) => h('div.fileira', null, h('span', { style: { 'min-width': '90px' } }, text), s.keys[id].map((code, i) => h('button.botao', { label: T('Trocar tecla de {n}', { n: text }), on: (e: MouseEvent) => { const b = e.currentTarget as HTMLElement; b.textContent = T('Aperte uma tecla'); input.capture = c => { if (c !== 'Escape' || id === 'pause') { for (const k of Object.keys(s.keys)) if (!k.endsWith('2')) s.keys[k] = s.keys[k].map(x => x === c ? s.keys[id][i] : x); s.keys[id][i] = c; store.write(); } draw(); }; } }, keyName(code))))), h('h3', null, 'Imagem'), h('div.fileira', { role: 'group', label: 'Qualidade' }, ([['auto', 'Automática'], ['low', 'Baixa'], ['mid', 'Média'], ['high', 'Alta']] as const).map(([v, t]) => h('button.botao', { 'aria-pressed': String(s.quality === v), on: () => { s.quality = v; s.auto = ''; store.write(); this.stage.setQuality(qualityNow()); draw(); } }, t))),
        ([['shake', 'Tremor'], ['zoom', 'Câmera de cinema'], ['replay', 'Replay do gol'], ['still', 'Menos movimento']] as const).map(([k, t]) => h('label.linha', null, h('span', null, t), h('input', { type: 'checkbox', checked: s[k], onchange: (e: Event) => { s[k] = (e.target as HTMLInputElement).checked; store.write(); } }))), h('h3', null, 'Física'), h('div.fileira', null, [[false, 'Nova'], [true, 'Do jogo atual']].map(([v, t]) => h('button.botao', { 'aria-pressed': String(!!s.classic === v), on: () => { s.classic = v as boolean; store.write(); draw(); } }, t as string))), h('p.soft', null, 'Controle de videogame: direcional ou alavanca anda, A pula, X chuta.')));
    draw(); return this.sheet('Ajustes', [host], { wide: true, extra: h('button.elo', { on: () => this.go(creditsScreen(this)) }, 'Créditos') });
  };
}
void bossOf; void pickScreen; void plainMode;
