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
import { I } from './icones.ts';
import { label, picture, portrait } from './mini.ts';
import { creditsScreen } from './creditos.ts';
import { vision } from '../data/cores.ts';
import { langRow } from './primeira.ts';
import { closed, dayLine, finish, modRow, modesScreen, playDaily, skillsScreen } from './modes.ts';
import { albumScreen } from './album.ts';
import { dailyDone, weekOf, weekly } from '../meta/daily.ts';
import { close, mode as played } from '../meta/feats.ts';
import { Film, canFilm, save } from '../render/clipe.ts';
import { modOf } from '../data/variacoes.ts';
import { TINT, arenaOf } from '../data/arenas.ts';
import { LEVEL_IDS, LEVEL_NAMES, type LevelId } from '../data/levels.ts';
import { DEUS, palette, type Look } from '../data/kit.ts';
import { input, keyName } from '../input/input.ts';
import { sound } from '../audio/sound.ts';
import { arrived } from '../render/arena.ts';
import { narrator } from '../audio/voz.ts';
import type { Quality, Shot, Stage } from '../render/stage.ts';
import { closetScreen } from './closet.ts';
import { LEMA, NOME } from '../data/nome.ts';
import { titles } from '../meta/closet.ts';
import { placed, places } from '../meta/lugar.ts';

const root = document.getElementById('ui')!;
// Automatic quality starts high on a computer and low on a phone, and only goes down when the picture is late.
export const qualityNow = (): Quality => { const s = store.data.settings; return s.quality !== 'auto' ? s.quality : s.auto || (matchMedia('(pointer:coarse)').matches ? 'low' : 'high'); };
// Choices that change the whole page at once.
export function reading() { const s = store.data.settings; document.body.classList.toggle('calmo', s.still); document.documentElement.style.fontSize = Math.round((s.text || 1) * 100) + '%'; vision(s.vision === 'contrast'); }
// Every poster has its two inks and its stretch of the wall, always the same ones.
const PAIRS = [['#ffd21f', '#ff5f45'], ['#25c7b4', '#ffe04a'], ['#ff86bd', '#ffc21f'], ['#ffe04a', '#58c86a'], ['#8fb0ff', '#ff9ac4']], turnOf = (title: string) => ({ Carreira: 0, Modos: 1, 'Vestiário': 2, 'Álbum': 3, Ajustes: 4 } as Record<string, number>)[title] ?? [...title].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) % 5;
const inks = (title: string) => { const [a, b] = PAIRS[turnOf(title)]; return { '--fa': a, '--fb': b }; };
export type View = { el: HTMLElement; shot: Shot; back?: () => void; skip?: () => void };
type Screen = () => View; const CALM = { level: 0 as const, ahead: 0 };
export class App {
  game: Game | null = null; hud: Hud | null = null; private shot!: Shot; private layer: HTMLElement | null = null; private back: (() => void) | null = null; private last: Setup | null = null; private skip: (() => void) | null = null; signed = '';
  readonly stage: Stage;
  constructor(stage: Stage) {
    this.stage = stage;
    input.onPause = () => { if (this.game && !this.game.over) { if (this.game.paused) this.resume(); else this.pause(); } };
    input.onNav = d => { const top = this.layer ?? root; if (d === 'ok') { if (this.skip) { this.skip(); return true; } const e = document.activeElement as HTMLElement; if (e && top.contains(e)) { if (e.matches('input[type=text]')) this.letters(e as HTMLInputElement); else e.click(); } else moveFocus(top, 'down'); return true; } if (d === 'prev' || d === 'next') return this.turn(top, d === 'next' ? 1 : -1); if (d === 'back') { if (this.back) { sound.play('back'); this.back(); return true; } return false; } return moveFocus(top, d); };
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
    void film.done.then(file => { root.replaceChildren(...keep); b.focus(); if (file.size < 2000) { this.toast(T('Este navegador não gravou o clipe')); return; } save(file, 'fominha-gol-' + new Date().toISOString().slice(0, 10) + '.' + film.ext); store.bump('clipes'); const c = close(); store.write(); this.toast(c.feats.length ? T('Conquista: {n}', { n: T(c.feats[0].name) }) : T('Clipe salvo na pasta de downloads')); });
  }
  clipButton(g: Game) { return g.goalCut.length && canFilm() ? h('button.botao', { on: (e: MouseEvent) => this.clip(g, e.currentTarget as HTMLElement) }, 'Salvar clipe do gol') : null; }
  frame(now: number) { input.poll(now); sound.tick(); if (!this.game) sound.feel(CALM); this.watch(now); if (this.film) { if (!this.film.frame(now)) this.film = null; } else if (this.game) { this.game.frame(now); this.hud?.frame(); } else this.stage.menu(now, this.shot, store.data.settings.still); }
  private along = 0; go(screen: Screen) {
    this.along = 0;    document.body.classList.remove('partida');    this.game?.close(); this.game = null; this.hud = null; const s = screen(); this.shot = s.shot; this.stage.wall = this.along % 5; this.back = s.back ?? null; this.skip = s.skip ?? null; this.layer = null; root.replaceChildren(s.el);
    if (input.lastDevice !== 'touch') (s.el.querySelector<HTMLElement>('[autofocus]') ?? s.el.querySelector<HTMLElement>('.principal') ?? s.el.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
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
  // Two bands in the slant of the mark open the new scene.
  wipe() { if (store.data.settings.still || matchMedia('(prefers-reduced-motion:reduce)').matches) return; document.querySelector('.rasgo')?.remove(); const e = h('div.rasgo', { 'aria-hidden': 'true' }, h('i'), h('i')); document.body.append(e); setTimeout(() => e.remove(), 620); }
  // Face to face: who is coming, where, and one hint. Any button skips it. The match loads behind.
  face(s: Setup) {
    if (!s.rival || s.first) { this.play(s); return; } const r = rivalOf(s.rival), size = (n: string) => ({ '--n': Math.max(4, n.length) / 2 }), wait = store.data.settings.still ? 1600 : 2600; let went = false, ready = false, asked = false; this.stage.place(arenaOf(s.arena));
    const on = () => { if (went || !el.isConnected) return; if (!ready) { asked = true; el.classList.add('espera'); return; } went = true; this.play(s); }, el = h('button.duelo', { on, label: T('Jogar contra {n}', { n: r.name }), style: { '--dura': wait + 'ms' } }, h('span.onde', null, h('b', null, arenaOf(s.arena).name), h('span.soft', null, LEVEL_NAMES[s.level])), h('span.nome.meu', { style: size(s.me.name) }, s.me.name), h('span.nome.dele', { style: size(r.name) }, r.name), h('span.dica-duelo.soft', null, r.tip), h('span.fala', null, '“', T(r.says[0]), '”'), h('i.tempo'));
    this.wipe(); this.go(() => ({ el, skip: on, back: () => { went = true; this.go(this.hub); }, shot: { cx: 0, cy: .66, height: 1.62, wall: 1, tint: TINT[s.arena], acts: [{ side: 'player', look: s.me.look, x: -.62, mood: 'foco' }, { side: 'bot', look: s.foe.look, x: .62, mood: 'confianca' }] } })); el.focus(); let seen = 0; const start = () => { if (went || !el.isConnected) return; if (++seen < 4) { requestAnimationFrame(start); return; } el.classList.add('vai'); setTimeout(on, wait); }; const after = (ms: number) => new Promise<void>(r => setTimeout(r, ms)); void Promise.race([Promise.all([this.stage.warm(s.me.look), this.stage.warm(s.foe.look)]), after(3000)]).then(start); void Promise.race([Promise.all([this.stage.scout(), arrived()]), after(15000)]).then(() => { ready = true; if (asked) on(); });
  }
  play(s: Setup) {
    this.skip = null; this.wipe(); document.body.classList.add('partida'); this.game?.close(); this.last = s; this.stage.place(arenaOf(s.arena)); const g = this.game = new Game(s, this.stage); this.hud = new Hud(g, () => this.pause()); this.layer = null; root.replaceChildren(this.hud.el); (document.activeElement as HTMLElement)?.blur();
    g.onEvent = e => this.hud?.hear(e); g.onReplay = on => this.hud?.replay(on); g.onFeat = n => { this.hud?.say(T('Conquista: {n}', { n: T(n) }), true); sound.play('pass'); }; g.onEnd = () => { if (s.mode === 'training') { store.data.trained = true; played('training'); store.write(); this.go(this.trained); } else if (finish(this, s, g)) return; else { this.signed = ''; const r = settle(s, g.m, g.note); if (r.champion) narrator.tell('taca', s.me.name, s.foe.name); sound.play(r.result === 'win' ? 'win' : r.result === 'loss' ? 'loss' : 'draw'); this.dayNote = dayLine(s, g); const view = resultScreen(this, s, r)(); this.go(() => view); } };
  }
  again() { if (this.last) this.play({ ...this.last, contract: undefined, seed: this.last.seed + 1 }); }
  private dayNote: HTMLElement | null = null;
  extraResult(r: Report): HTMLElement { return h('div.pilha.extra', null, this.dayNote, closed(r.closed)); }
  playNext = () => { const d0 = store.data, n = this.next(), go = () => this.face(this.setup(n.mode, n.rival, n.level, n.mode === 'cup' && d0.cup?.mod ? { mods: [d0.cup.mod] } : {})); if (n.mode === 'career' && !store.data.seen.includes('hist0') && firstWins() < 3) this.go(story(this, 0, go)); else go(); };
  train = () => this.play(this.setup('training', 'farol', 'normal', { rival: null, arena: 'luzes' }));

  online = async (code = '') => (await import('./online.ts')).openOnline(this, code);
  lab = async () => (await import('./lab.ts')).openLab(this);

  // ---- Pause
  pause() {
    if (!this.game || this.game.paused) return; this.game.pause(true); sound.play('tap');
    const g = this.game, box = h('div.janela', { role: 'dialog', 'aria-modal': 'true', label: 'Jogo pausado' }, h('section', null, h('h2', null, g.duel ? 'A partida continua' : 'Pausa'), g.setup.contract ? h('p.teal', null, T('Contrato: {n}', { n: T(GOALS[g.setup.contract].text) })) : null, g.setup.mode === 'career' && g.setup.rival ? h('p.gold', null, '★ ', T(GOALS[rivalOf(g.setup.rival).goal].text)) : null, this.soundPanel(), h('div.fileira', null, h('button.principal', { on: () => this.resume() }, 'Continuar'), g.duel ? null : h('button.botao', { on: () => this.play({ ...g.setup, seed: g.setup.seed + 1 }) }, 'Recomeçar'), h('button.botao', { on: () => this.quit() }, 'Sair'))));
    this.layer = box; this.back = () => this.resume(); root.append(box); box.querySelector<HTMLElement>('.principal')!.focus();
  }
  // Leaving an online match tells the other person.
  onQuit: (() => void) | null = null; private quit() { const run = this.game?.duel ? this.onQuit : null; if (run) run(); else this.go(this.hub); }
  resume() { this.layer?.remove(); this.layer = null; this.back = null; this.game?.pause(false); (document.activeElement as HTMLElement)?.blur(); }

  // ---- Screens
  hub: Screen = () => {
    const d = store.data, n = this.next(), r = rivalOf(n.rival), l = levelOf(d.xp), left = picksLeft(d); void this.stage.ready([this.dressed(n.rival, d.look)]); setTimeout(() => { if (!this.game) { const s = this.setup(n.mode, n.rival, n.level); void this.stage.warm(s.foe.look); void this.stage.warm(s.me.look); } }, 700); this.stage.place(arenaOf(r.arena));
    const place = (name: string, run: () => void, news = false) => h('button.item', { on: run }, name, news ? h('i.ponto', { title: T('Novidade') }) : null);
    return {
      shot: { cx: 0, cy: .70, height: 1.56, shift: -.17, ball: { n: Number(d.look.ball ?? 0), x: .35, y: .118, r: .113, rest: true }, acts: [{ side: 'player', look: { ...d.look, name: d.name, num: d.number }, x: 0, turn: -.32, mood: 'confianca' }] },
      el: h('div.hub', null,
        h('header.topo', null, h('div.marca', null, h('h1.nome-jogo', null, NOME), h('span.lema', null, LEMA)), h('span.fichas', { label: T('{n} fichas', { n: d.coins }), role: 'img' }, String(d.coins)), h('button.perfil', { label: T('{a}, nível {n}', { a: d.name, n: l.level }), on: () => this.go(trailScreen(this)) }, h('span.anel', { style: { '--ate': 100 * l.into / Math.max(1, l.next) + '%' } }, String(l.level)), h('b', null, d.name), left ? h('i.ponto') : null), label('', I.ajustes, 'Ajustes', () => this.go(this.settings))),
        h('main.menu', null, h('button.principal.jogar', { on: this.playNext }, 'JOGAR', h('small', null, T(n.mode === 'cup' ? 'Copa, contra {n}' : 'Contra {n}', { n: r.name }))),
          place('Carreira', () => this.go(careerScreen(this))), place('Modos', () => this.go(modesScreen(this)), !dailyDone()), place('Vestiário', () => this.go(closetScreen(this)), left > 0), place('Álbum', () => this.go(albumScreen(this))),
          store.memory ? h('div.aviso', null, 'Este navegador não deixa salvar. Seu progresso vale só até você fechar esta página.') : null)),
    };
  };
  sheet(title: string, body: HTMLElement[], o: { shot?: Shot; back?: () => void; extra?: HTMLElement | null; wide?: boolean; bare?: boolean } = {}) {
    const back = o.back ?? (() => this.go(this.hub)), d = store.data; this.along = turnOf(title) + 1;
    return { back, shot: o.shot ?? (o.wide ? { cx: 0, cy: .72, height: 1.9, acts: [] } : { cx: .0, cy: .72, height: 1.9, shift: -.26, acts: [{ side: 'player' as const, look: { ...d.look, name: d.name, num: d.number }, x: 0, turn: -.2 }] }), el: h('div.folha' + (o.wide ? '.cheia' : '') + (o.bare ? '.nua' : ''), { style: inks(title) }, h('header.cabeca', null, h('button.redondo', { on: back, label: 'Voltar' }, icon(I.voltar, 22)), h('h2', null, title), o.extra), h('main.corpo', null, body)) };
  }
  // One choice among few, side by side.
  seg(name: string, list: [string | number, string][], now: string | number, pick: (v: any) => void) { return h('div.campo-op', null, name ? h('b', null, name) : null, h('div.seg', { role: 'group', label: name || 'Nível' }, list.map(([v, t]) => h('button.botao', { 'aria-pressed': String(String(v) === String(now)), on: () => pick(v) }, t)))); }
  levels(now: LevelId, pick: (l: LevelId) => void, list = LEVEL_IDS) { return this.seg('', list.map(l => [l, LEVEL_NAMES[l]]), now, pick); }
  // Places as pictures, for every screen that asks where.
  arenas(now: string, pick: (id: string) => void, list = places()) { return h('div.galeria.lugares', { role: 'group', label: 'Arena' }, list.map(([id, name]) => { const own = placed(id); return h('button', { 'aria-pressed': String(id === now), label: name, title: T(name), on: () => pick(id) }, own.place ? h('span.sem', null, name) : picture(id)); })); }
  rivals(now: string, pick: (id: string) => void, all = [...RIVALS.filter(r => rivalOpen(r.id) || r.id === 'eclipse'), ...['luanova', 'sombra', 'abissal'].filter(id => rivalOpen(id)).map(rivalOf)]) { return h('div.galeria', { role: 'group', label: 'Rival' }, all.map(r => h('button', { 'aria-pressed': String(r.id === now), label: r.name, title: r.name, on: () => pick(r.id) }, portrait(r.id)))); }
  free: Screen = () => {
    const pick = { rival: rivalOpen('farol') ? 'farol' : 'pipoca', arena: 'luzes', level: store.data.settings.level, time: 60, goals: 5, plain: '' }, all = pool(store.data), off = new Set<string>(), mods = new Set<string>(), host = h('div.pilha'); let more = false;
    const draw = () => { const at = placed(pick.arena), top = host.closest('.corpo')?.scrollTop ?? 0; this.stage.place(arenaOf(at.arena)); clear(host, h('strong.escolhido', null, rivalOf(pick.rival).name), this.rivals(pick.rival, id => { pick.rival = id; draw(); }), h('h3', null, places().find(p => p[0] === pick.arena)?.[1] ?? ''), this.arenas(pick.arena, id => { pick.arena = id; draw(); }), h('div.fileira', null, this.seg('Nível', LEVEL_IDS.map(l => [l, LEVEL_NAMES[l]]), pick.level, l => { pick.level = l; draw(); }), this.seg('Tempo', [[60, '1 min'], [90, '1 min 30'], [180, '3 min']], pick.time, v => { pick.time = v; draw(); }), this.seg('Gols para vencer', [[3, '3'], [5, '5'], [99, 'Só o tempo']], pick.goals, v => { pick.goals = v; draw(); })),
      more ? [!at.place && arenaOf(pick.arena).rule ? this.seg('Regra da arena', [['', arenaOf(pick.arena).rule], ['1', 'Sem regra']], pick.plain, v => { pick.plain = v; draw(); }) : null, modRow(mods, () => draw()), store.data.settings.classic || mods.has('classico') ? null : h('div.campo-op', null, h('b', null, T('Poderes no sorteio: {a} de {b}', { a: all.length - off.size, b: all.length })), h('div.fileira.poderes', null, all.map(p => h('button.botao', { 'aria-pressed': String(!off.has(p)), title: T(POWERS[p].hint), on: () => { if (off.has(p)) off.delete(p); else off.add(p); draw(); } }, icon(POWERS[p].icon, 22), POWERS[p].name))))] : null,
      h('div.acoes', null, h('button.principal', { on: () => this.face(this.setup('free', pick.rival, pick.level, { ...placed(pick.arena), time: pick.time, goals: pick.goals, plain: !!pick.plain, mods: [...mods], ...(store.data.settings.classic ? {} : { deck: all.filter(p => !off.has(p)) }) })) }, 'Jogar'), h('button.botao', { 'aria-pressed': String(more), on: () => { more = !more; draw(); } }, 'Mais opções'))); this.shot = shot(); const box = host.closest('.corpo'); if (box) box.scrollTop = top; };
    const shot = (): Shot => ({ cx: 0, cy: .74, height: 1.7, shift: -.27, tint: TINT[placed(pick.arena).arena], acts: [{ side: 'bot', look: this.dressed(pick.rival, store.data.look), x: .01, yaw: 0, turn: .25 }] }); draw(); return this.sheet('Partida livre', [host], { shot: shot(), back: () => this.go(modesScreen(this)) });
  };
  cupScreen: Screen = () => {
    const d = store.data, c = d.cup, name = (id: string) => id === 'voce' ? d.name.toUpperCase() : rivalOf(id).name, again = () => this.go(this.cupScreen), body: HTMLElement[] = [];
    if (!c) {
      let level: LevelId = 'normal'; const host = h('div.pilha'), draw = () => clear(host, h('p', null, 'Quatro rivais sorteados e um chefe no fim.'), this.levels(level, l => { level = l; draw(); }, ['easy', 'normal', 'hard']), h('div', null, h('button.principal', { on: () => { const seed = crypto.getRandomValues(new Uint32Array(1))[0], open = RIVALS.filter(r => rivalOpen(r.id)); d.cup = cup.create(level, seed, cup.draw(seed, open.length >= 4 ? open : RIVALS.slice(0, 6))); store.write(); again(); } }, 'Começar a copa')), (w => h('div.faixa', null, h('small', null, T('Copa da semana {n}', { n: w.week % 100 })), h('strong', null, modOf(w.mod)!.name), h('p', null, T('{t}. Vale 100 fichas.', { t: T(modOf(w.mod)!.text) })), h('div.fileira', null, w.rivals.map(id => h('span', { style: { width: '64px' }, title: rivalOf(id).name }, portrait(id)))), h('div', null, h('button.botao', { on: () => { d.cup = { ...cup.create(level, w.seed, w.rivals), week: w.week, mod: w.mod }; store.write(); again(); } }, 'Jogar a Copa da semana'))))(weekly(weekOf())), titles() ? h('p.gold', null, T('Títulos: {n}', { n: titles() })) : null); draw(); body.push(host);
    } else {
      const now = c.games.length, done = cup.over(c), at = cup.place(c);
      body.push(h('div.pilha', null, h('div.rostos', { style: { 'grid-template-columns': 'repeat(4,minmax(0,150px))' } }, c.rivals.map((id, i) => { const g = c.games[i]; return h('div.rival-c' + (i === now ? '.chefe' : ''), null, portrait(id), h('strong', null, name(id)), h('small', null, g ? g[0] + ' × ' + g[1] : i === now ? 'Agora' : T('Rodada {n}', { n: i + 1 }))); })),
        done ? h('h3', null, at === 1 ? 'Campeão da Copa Eclipse' : T('{n}º lugar', { n: at })) : null,
        h('div.fileira', null, done ? h('button.principal', { on: () => { d.cup = null; store.write(); again(); } }, 'Nova copa') : h('button.principal', { on: this.playNext }, T('Jogar rodada {n}', { n: now + 1 }))),
        h('div.colunas', null, h('table.tabela', null, h('tr', null, ['', 'Time', 'J', 'SG', 'Pts'].map(t => h('th', { scope: 'col' }, t))), cup.table(c).map((r, i) => h('tr' + (r.id === 'voce' ? '.eu' : ''), null, [String(i + 1), name(r.id), String(r.games), (r.scored - r.conceded > 0 ? '+' : '') + (r.scored - r.conceded), String(r.points)].map(t => h('td', null, t))))),
          h('div.pilha', null, cup.OBJECTIVES.map(o => { const paid = c.paid.includes(o.id), bad = !paid && o.failed(c); return h('div.opcao' + (paid ? '.feita' : bad ? '.falhou' : ''), null, h('strong', null, o.name), h('small', null, o.goal), h('small.teal', null, paid ? 'Cumprido' : bad ? 'Não deu' : [o.count(c), ' +' + o.xp + ' XP'])); }))),
        done ? null : h('div', null, h('button.elo', { on: (e: MouseEvent) => { const b = e.currentTarget as HTMLElement; if (b.dataset.sure) { d.cup = null; store.write(); again(); } else { b.dataset.sure = '1'; b.textContent = T('Toque de novo para apagar esta copa'); } } }, 'Desistir desta copa'))));
    }
    return this.sheet(c?.week ? 'Copa da semana' : 'Copa Eclipse', body, { wide: !!c, back: () => this.go(modesScreen(this)) });
  };
  practice: Screen = () => { const go = (name: string, note: string, path: string, run: () => void) => h('button.modo', { on: run }, icon(path, 34), h('span', null, h('strong', null, name), h('small', null, note))); return this.sheet('Treino', [h('div.modos', { style: { 'grid-template-columns': 'repeat(auto-fit,minmax(170px,1fr))' } }, go('Primeiros passos', 'Seis lições curtas', I.cone, this.train), go('Desafios', 'Trinta e cinco tarefas de habilidade', I.mira, () => this.go(skillsScreen(this))), go('Laboratório', 'Campo aberto, todos os poderes', I.ajustes, this.lab))], { back: () => this.go(modesScreen(this)) }); };
  trained: Screen = () => this.sheet('Treino completo', [h('div.pilha', null, h('p', null, 'Na partida é a mesma bola, com alguém disputando. Quem fizer 5 gols primeiro vence.'), h('div.fileira', null, h('button.principal', { on: this.playNext }, 'Jogar'), h('button.botao', { on: this.train }, 'Repetir')))], { shot: { cx: 0, cy: .72, height: 1.9, shift: -.24, acts: [{ side: 'player', look: store.data.look, x: 0, act: 'festa' }] } });
  soundPanel() {
    const s = store.data.settings, slider = (id: 'volume' | 'crowd' | 'music', text: string) => { const out = h('output', null, String(Math.round(s[id] * 100))); return h('label.linha', null, h('span', null, text), h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(s[id] * 100)), oninput: (e: InputEvent) => { s[id] = Number((e.target as HTMLInputElement).value) / 100; s.muted = false; out.textContent = String(Math.round(s[id] * 100)); store.write(); sound.init(); }, onchange: () => sound.play('hit', .8) }), out); };
    return h('div', null, slider('volume', 'Volume'), slider('music', 'Música'), slider('crowd', 'Torcida'), h('label.linha', null, h('span', null, 'Narração'), h('input', { type: 'checkbox', checked: s.voice, onchange: (e: Event) => { s.voice = (e.target as HTMLInputElement).checked; store.write(); if (!s.voice) narrator.stop(); else narrator.tell('inicio', store.data.name, rivalOf(this.next().rival).name); } })), h('label.linha', null, h('span', null, 'Silenciar'), h('input', { type: 'checkbox', checked: s.muted, onchange: (e: Event) => { s.muted = (e.target as HTMLInputElement).checked; store.write(); sound.sync(); } })));
  }
  private tab = 'Som';
  settings: Screen = () => {
    const s = store.data.settings, host = h('div.pilha'), names: [string, string][] = [['left', 'Esquerda'], ['right', 'Direita'], ['jump', 'Pular'], ['kick', 'Chutar'], ['head', 'Cabecear'], ['pause', 'Pausar']], save = () => { store.write(); reading(); draw(); };
    const seg = (name: string, list: [string | number, string][], k: 'vision' | 'text' | 'speed') => this.seg(name, list, (s[k] || 1) as any, v => { (s as any)[k] = v; save(); }), check = (list: readonly (readonly ['shake' | 'zoom' | 'replay' | 'still', string])[]) => list.map(([k, t]) => h('label.linha', null, h('span', null, t), h('input', { type: 'checkbox', checked: s[k], onchange: (e: Event) => { s[k] = (e.target as HTMLInputElement).checked; store.write(); reading(); } })));
    const parts: Record<string, () => (HTMLElement | null | HTMLElement[])[]> = {
      Som: () => [this.soundPanel()],
      Jogo: () => [h('div.campo-op', null, h('b', null, 'Idioma'), langRow(() => this.go(this.settings))), seg('Ritmo da partida', [[1, 'Normal'], [.85, 'Calmo'], [.7, 'Lento']], 'speed'), this.seg('Física', [['', 'Nova'], ['1', 'Do jogo atual']], s.classic ? '1' : '', v => { s.classic = !!v; save(); }), h('div', null, check([['replay', 'Replay do gol']]))],
      Imagem: () => [this.seg('Qualidade', [['auto', 'Automática'], ['low', 'Baixa'], ['mid', 'Média'], ['high', 'Alta']], s.quality, v => { s.quality = v; s.auto = ''; store.write(); this.stage.setQuality(qualityNow()); draw(); }), seg('Cores', [['normal', 'Do jogo'], ['contrast', 'Alto contraste']], 'vision'), seg('Tamanho do texto', [[1, 'Normal'], [1.15, 'Grande'], [1.3, 'Maior']], 'text'), h('div', null, check([['zoom', 'Câmera de cinema'], ['shake', 'Tremor'], ['still', 'Menos movimento']]))],
      Teclas: () => [h('div', null, names.map(([id, text]) => h('label.linha', null, h('span', null, text), h('div.fileira', null, s.keys[id].map((code, i) => h('button.botao', { label: T('Trocar tecla de {n}', { n: text }), on: (e: MouseEvent) => { const b = e.currentTarget as HTMLElement; b.textContent = T('Aperte uma tecla'); input.capture = c => { if (c !== 'Escape' || id === 'pause') { for (const k of Object.keys(s.keys)) if (!k.endsWith('2')) s.keys[k] = s.keys[k].map(x => x === c ? s.keys[id][i] : x); s.keys[id][i] = c; store.write(); } draw(); }; } }, keyName(code)))), h('span')))), h('p.soft', null, 'Controle de videogame: direcional ou alavanca anda, A pula, X chuta, Y cabeceia.')],
    };
    const draw = () => clear(host, h('div.fileira.grupos', { role: 'group', label: 'Parte' }, Object.keys(parts).map(k => h('button.botao', { 'aria-pressed': String(k === this.tab), on: () => { this.tab = k; draw(); } }, k))), parts[this.tab]() as any);
    draw(); return this.sheet('Ajustes', [host], { extra: h('button.elo', { on: () => this.go(creditsScreen(this)) }, 'Créditos') });
  };
}
void bossOf; void pickScreen; void plainMode; void bar; void playDaily;
