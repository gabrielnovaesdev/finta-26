// Screens and the way between them. The 3D stage is always behind.
import { clear, h, moveFocus } from './dom.ts';
import { T } from './text.ts';
import { Hud } from './hud.ts';
import { Game } from '../game.ts';
import type { Mode, Setup } from '../ai/build.ts';
import { store, levelOf } from '../meta/save.ts';
import * as cup from '../meta/cup.ts';
import { LADDER, settle, type Report } from '../meta/reward.ts';
import { RIVALS, rivalOf } from '../data/rivals.ts';
import { ARENAS, arenaOf } from '../data/arenas.ts';
import { LEVEL_IDS, LEVEL_NAMES, type LevelId } from '../data/levels.ts';
import { DEUS, palette, type Look } from '../data/kit.ts';
import { input, keyName } from '../input/input.ts';
import { sound } from '../audio/sound.ts';
import type { Quality, Shot, Stage } from '../render/stage.ts';
import { closetScreen } from './closet.ts';
import { openCount, placeOpen } from '../meta/closet.ts';
import { ALL_ITEMS } from '../data/wardrobe.ts';

const root = document.getElementById('ui')!;
// Automatic quality starts high on a computer and low on a phone, and only goes down when the picture is late.
export const qualityNow = (): Quality => { const s = store.data.settings; return s.quality !== 'auto' ? s.quality : s.auto || (matchMedia('(pointer:coarse)').matches ? 'low' : 'high'); };
type Screen = () => { el: HTMLElement; shot: Shot; back?: () => void };
export class App {
  game: Game | null = null; hud: Hud | null = null; private shot!: Shot; private layer: HTMLElement | null = null; private back: (() => void) | null = null; private last: Setup | null = null;
  readonly stage: Stage;
  constructor(stage: Stage) {
    this.stage = stage;
    input.onPause = () => { if (this.game && !this.game.over) { if (this.game.paused) this.resume(); else this.pause(); } };
    input.onNav = d => { const top = this.layer ?? root; if (d === 'ok') { const e = document.activeElement as HTMLElement; if (e && top.contains(e)) e.click(); else moveFocus(top, 'down'); return true; } if (d === 'back') { if (this.back) { sound.play('back'); this.back(); return true; } return false; } return moveFocus(top, d); };
  }
  private pace: number[] = []; private before = 0;
  private watch(now: number) {
    const d = now - this.before, g = this.game, s = store.data.settings; this.before = now; if (!g || g.paused || s.quality !== 'auto' || this.stage.quality === 'low' || document.hidden || d > 250 || d <= 0) { this.pace = []; return; }
    this.pace.push(d); if (this.pace.length < 150) return; const late = [...this.pace].sort((a, b) => a - b)[105]; this.pace = []; if (late > 21) { s.auto = this.stage.quality === 'high' ? 'mid' : 'low'; store.write(); this.stage.setQuality(s.auto); }
  }
  frame(now: number) { input.poll(now); this.watch(now); if (this.game) { this.game.frame(now); this.hud?.frame(); } else this.stage.menu(now, this.shot, store.data.settings.still); }
  go(screen: Screen) {
    this.game?.close(); this.game = null; this.hud = null; const s = screen(); this.shot = s.shot; this.back = s.back ?? null; this.layer = null; root.replaceChildren(s.el);
    if (input.lastDevice !== 'touch') (s.el.querySelector<HTMLElement>('[autofocus], .principal') ?? s.el.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
  }
  show(shot: Shot) { this.shot = shot; }
  toast(text: string) { document.querySelector('.brinde')?.remove(); const e = h('div.brinde', { role: 'status' }, text); document.body.append(e); setTimeout(() => e.remove(), 2600); }
  // ---- Rivals
  dressed(id: string, mine: Look): Look {
    const r = rivalOf(id), look = { ...r.look }; if (look.clothes === DEUS.clothes) { if (mine.clothes === look.clothes) look.clothes = r.alt; return look; }
    // Two shirts of close colours are one shirt from afar: take the first that stands apart.
    const rgb = (n: number) => { const v = parseInt((palette[n] ?? palette[0])[0].slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }, apart = (n: number) => { const [a, b] = [mine.clothes, n].map(rgb); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 130; };
    look.clothes = [look.clothes, r.alt, 3, 7, 1, 6].find(apart) ?? r.alt; return look;
  }
  next() {
    const d = store.data; if (d.cup && !cup.over(d.cup)) { const i = d.cup.games.length; return { mode: 'cup' as Mode, rival: d.cup.rivals[i], level: cup.levelAt(d.cup), when: T('Copa Eclipse, rodada {n} de {t}', { n: i + 1, t: cup.ROUNDS }) }; }
    const step = LADDER.findIndex(id => !d.stars[id]), id = LADDER[step < 0 ? 3 : step]; return { mode: 'career' as Mode, rival: id, level: (id === 'eclipse' ? 'pro' : d.settings.level) as LevelId, when: step < 0 ? 'Escada completa, revanche no topo' : T('Escada do Eclipse, degrau {n} de {t}', { n: step + 1, t: 4 }) };
  }
  setup(mode: Mode, rival: string, level: LevelId, o: Partial<Setup> = {}): Setup { const d = store.data; return { mode, rival, level, seed: crypto.getRandomValues(new Uint32Array(1))[0], arena: rivalOf(rival).arena, time: 60, goals: 5, classic: d.settings.classic, me: { name: d.name, look: { ...d.look, name: d.name, num: d.number } }, foe: { name: rivalOf(rival).name, look: { ...this.dressed(rival, d.look), name: rivalOf(rival).name } }, ...o }; }
  play(s: Setup) {
    this.game?.close(); this.last = s; this.stage.place(arenaOf(s.arena)); const g = this.game = new Game(s, this.stage); this.hud = new Hud(g, () => this.pause()); this.layer = null; root.replaceChildren(this.hud.el); (document.activeElement as HTMLElement)?.blur();
    g.onEvent = e => this.hud?.hear(e); g.onReplay = on => this.hud?.replay(on); g.onEnd = () => { if (s.mode === 'training') { store.data.trained = true; store.write(); this.go(this.trained); } else this.result(s, settle(s, g.m)); };
  }
  playNext = () => { const n = this.next(); this.play(this.setup(n.mode, n.rival, n.level)); };
  train = () => this.play(this.setup('training', 'farol', 'normal', { rival: null, arena: 'luzes' }));

  lab = async () => (await import('./lab.ts')).openLab(this);

  // ---- Pause
  pause() {
    if (!this.game || this.game.paused) return; this.game.pause(true); sound.play('tap');
    const g = this.game, box = h('div.janela', { role: 'dialog', 'aria-modal': 'true', label: 'Jogo pausado' }, h('section', null, h('h2', null, 'Pausa'), g.setup.mode === 'training' ? null : h('p.soft', null, T('Quem fizer {n} gols vence na hora. No fim do tempo, vence quem estiver na frente.', { n: g.setup.goals })), this.soundPanel(), h('div.fileira', null, h('button.principal', { on: () => this.resume() }, 'Continuar'), h('button.botao', { on: () => this.play({ ...g.setup, seed: g.setup.seed + 1 }) }, 'Recomeçar'), h('button.botao', { on: () => this.go(this.hub) }, 'Sair'))));
    this.layer = box; this.back = () => this.resume(); root.append(box); box.querySelector<HTMLElement>('.principal')!.focus();
  }
  resume() { this.layer?.remove(); this.layer = null; this.back = null; this.game?.pause(false); (document.activeElement as HTMLElement)?.blur(); }

  // ---- Screens
  hub: Screen = () => {
    const d = store.data, n = this.next(), r = rivalOf(n.rival), l = levelOf(d.xp), stars = LADDER.filter(id => d.stars[id]).length, foe = this.dressed(n.rival, d.look); this.stage.place(arenaOf(r.arena));
    const place = (name: string, note: string, run: () => void) => h('button.lugar', { on: run }, h('strong', null, name), h('small', null, note));
    return {
      shot: { cx: 0, cy: .72, height: 2.35, acts: [{ side: 'player', look: d.look, x: -1.32 }, { side: 'bot', look: foe, x: 1.32 }] },
      el: h('div.hub', null,
        h('header.topo', null, h('div.marca', null, h('img', { src: 'img/finta.svg', alt: '' }), h('h1', null, 'FINTA 26')), h('div.perfil', null, h('strong', null, d.name), h('span', null, T('Nível {n}', { n: l.level })), h('div.barra', { style: { '--fill': 100 * l.into / l.next + '%' } })), h('button.botao', { on: () => this.go(this.settings) }, 'Ajustes')),
        h('main.cartaz', null,
          h('div', null, h('strong.nome', { style: { '--n': Math.max(4, d.name.length) / 2 } }, d.name)),
          h('div.centro', null, h('span.teal', null, h('b', null, n.when)), h('button.principal', { on: this.playNext }, 'JOGAR'), h('span', null, T('{a}, nível {l}, até 5 gols', { a: arenaOf(r.arena).name, l: LEVEL_NAMES[n.level].toLowerCase() })), store.memory ? h('div.aviso', null, 'Este navegador não deixa salvar. Seu progresso vale só até você fechar esta página.') : null, d.trained ? null : h('button.elo', { on: this.train }, 'Treino rápido')),
          h('div', null, h('strong.nome.dela', { style: { '--n': Math.max(4, r.name.length) / 2 } }, r.name), h('span.traco-rival', null, h('b', null, r.strong), r.weak ? [' · ', h('span.teal', null, r.weak)] : null))),
        h('nav.lugares', null, place('Carreira', T('{n} de {t} rivais vencidos', { n: stars, t: RIVALS.length }), () => this.go(this.career)), place('Copa Eclipse', d.cup && !cup.over(d.cup) ? T('Rodada {n}', { n: d.cup.games.length + 1 }) : 'Quatro rivais, uma tabela', () => this.go(this.cupScreen)), place('Partida livre', 'Escolha rival, arena e tempo', () => this.go(this.free)), place('Treino', 'Lições e laboratório', () => this.go(this.practice)), place('Vestiário', T('{a} de {b} peças', { a: openCount(), b: ALL_ITEMS.length }), () => this.go(closetScreen(this))))),
    };
  };
  sheet(title: string, body: HTMLElement[], o: { shot?: Shot; back?: () => void; extra?: HTMLElement | null; wide?: boolean } = {}) {
    const back = o.back ?? (() => this.go(this.hub)), d = store.data;
    return { back, shot: o.shot ?? { cx: .0, cy: .72, height: 2.1, shift: -.24, acts: [{ side: 'player' as const, look: d.look, x: 0 }] }, el: h('div.folha' + (o.wide ? '.cheia' : ''), null, h('header.cabeca', null, h('button.botao', { on: back }, 'Voltar'), h('h2', null, title), o.extra), h('main.corpo', null, body)) };
  }
  levels(now: LevelId, pick: (l: LevelId) => void, list = LEVEL_IDS) { return h('div.fileira', { role: 'group', label: 'Nível' }, list.map(l => h('button.botao', { 'aria-pressed': String(l === now), on: () => pick(l) }, LEVEL_NAMES[l]))); }
  career: Screen = () => {
    const d = store.data, open = LADDER.findIndex(id => !d.stars[id]); let picked = LADDER[open < 0 ? 3 : open];
    const host = h('div.pilha'), draw = () => clear(host, this.levels(picked === 'eclipse' ? 'pro' : d.settings.level, l => { d.settings.level = l; store.write(); draw(); }, picked === 'eclipse' ? ['pro'] : ['easy', 'normal', 'hard']),
      h('div.grade', null, LADDER.map((id, i) => { const r = rivalOf(id), can = i === 0 || !!d.stars[LADDER[i - 1]] || id === 'eclipse'; return h('button.opcao' + (d.stars[id] ? '.feita' : ''), { disabled: !can, 'aria-pressed': String(id === picked), on: () => { picked = id; draw(); this.shot = shot(); } }, h('strong', null, r.name), h('small', null, can ? arenaOf(r.arena).name : T('Vença {n}', { n: rivalOf(LADDER[i - 1]).name })), h('small.teal', null, r.strong)); })),
      h('p', null, h('b', null, rivalOf(picked).tip)), h('div', null, h('button.principal', { on: () => this.play(this.setup('career', picked, picked === 'eclipse' ? 'pro' : d.settings.level)) }, T('Enfrentar {n}', { n: rivalOf(picked).name }))));
    const shot = (): Shot => ({ cx: 0, cy: .72, height: 2.1, shift: -.27, acts: [{ side: 'bot', look: this.dressed(picked, d.look), x: .01, yaw: 0 }] }); draw(); return this.sheet('Escada do Eclipse', [host], { shot: shot() });
  };
  free: Screen = () => {
    const pick = { rival: 'farol', arena: 'luzes', level: store.data.settings.level, time: 60, goals: 5, plain: '' }, host = h('div.pilha');
    const row = (label: string, list: [string, string][], key: 'rival' | 'arena' | 'time' | 'goals' | 'plain') => h('div.pilha', null, h('b', null, label), h('div.fileira', { role: 'group' }, list.map(([v, t]) => h('button.botao', { 'aria-pressed': String(String(pick[key]) === v), on: () => { (pick as any)[key] = key === 'time' || key === 'goals' ? Number(v) : v; draw(); } }, t))));
    const draw = () => { this.stage.place(arenaOf(pick.arena)); clear(host, row('Rival', RIVALS.map(r => [r.id, r.name]), 'rival'), row('Arena', ARENAS.filter(a => placeOpen(a)).map(a => [a.id, a.name]), 'arena'), arenaOf(pick.arena).rule ? row('Regra da arena', [['', arenaOf(pick.arena).rule], ['1', 'Sem regra']], 'plain') : null, h('b', null, 'Nível'), this.levels(pick.level, l => { pick.level = l; draw(); }), row('Tempo', [['60', '1 min'], ['90', '1 min 30'], ['180', '3 min']], 'time'), row('Gols para vencer', [['3', '3'], ['5', '5'], ['99', 'Só o tempo']], 'goals'), h('div', null, h('button.principal', { on: () => this.play(this.setup('free', pick.rival, pick.level, { arena: pick.arena, time: pick.time, goals: pick.goals, plain: !!pick.plain })) }, 'Jogar'))); this.shot = shot(); };
    const shot = (): Shot => ({ cx: 0, cy: .72, height: 2.1, shift: -.27, acts: [{ side: 'bot', look: this.dressed(pick.rival, store.data.look), x: .01, yaw: 0 }] }); draw(); return this.sheet('Partida livre', [host], { shot: shot() });
  };
  cupScreen: Screen = () => {
    const d = store.data, c = d.cup, name = (id: string) => id === 'voce' ? d.name.toUpperCase() : rivalOf(id).name, again = () => this.go(this.cupScreen), body: HTMLElement[] = [];
    if (!c) {
      let level: LevelId = 'normal'; const host = h('div.pilha'), draw = () => clear(host, h('p', null, 'Um jogo de 60 segundos contra cada rival, ou até alguém fazer 5 gols. Vitória vale 3 pontos, empate vale 1. O último rival joga um nível acima.'), this.levels(level, l => { level = l; draw(); }, ['easy', 'normal', 'hard']), h('div', null, h('button.principal', { on: () => { d.cup = cup.create(level, crypto.getRandomValues(new Uint32Array(1))[0]); store.write(); again(); } }, 'Começar a copa')), h('p.soft', null, T('Seus títulos: {n}', { n: Object.values(d.titles).reduce((a, b) => a + b, 0) }))); draw(); body.push(host);
    } else {
      const now = c.games.length, done = cup.over(c), at = cup.place(c);
      body.push(h('div.pilha', null, h('div.grade', null, c.rivals.map((id, i) => { const g = c.games[i]; return h('div.opcao' + (i === now ? '.agora' : g && g[0] > g[1] ? '.feita' : ''), null, h('strong', null, name(id)), h('small', null, g ? g[0] + ' × ' + g[1] : i === now ? 'Agora' : T('Rodada {n}', { n: i + 1 }))); })),
        done ? h('h3', null, at === 1 ? 'Campeão da Copa Eclipse' : T('{n}º lugar', { n: at })) : null,
        h('div.fileira', null, done ? h('button.principal', { on: () => { d.cup = null; store.write(); again(); } }, 'Nova copa') : h('button.principal', { on: this.playNext }, T('Jogar rodada {n}', { n: now + 1 }))),
        h('div.colunas', null, h('table.tabela', null, h('tr', null, ['', 'Time', 'J', 'SG', 'Pts'].map(t => h('th', { scope: 'col' }, t))), cup.table(c).map((r, i) => h('tr' + (r.id === 'voce' ? '.eu' : ''), null, [String(i + 1), name(r.id), String(r.games), (r.scored - r.conceded > 0 ? '+' : '') + (r.scored - r.conceded), String(r.points)].map(t => h('td', null, t))))),
          h('div.pilha', null, cup.OBJECTIVES.map(o => { const paid = c.paid.includes(o.id), bad = !paid && o.failed(c); return h('div.opcao' + (paid ? '.feita' : bad ? '.falhou' : ''), null, h('strong', null, o.name), h('small', null, o.goal), h('small.teal', null, paid ? 'Cumprido' : bad ? 'Não deu' : [o.count(c), ' +' + o.xp + ' XP'])); }))),
        done ? null : h('div', null, h('button.elo', { on: (e: MouseEvent) => { const b = e.currentTarget as HTMLElement; if (b.dataset.sure) { d.cup = null; store.write(); again(); } else { b.dataset.sure = '1'; b.textContent = T('Toque de novo para apagar esta copa'); } } }, 'Desistir desta copa'))));
    }
    return this.sheet('Copa Eclipse', body, { wide: !!c });
  };
  practice: Screen = () => this.sheet('Treino', [h('div.grade', null, h('button.opcao', { on: this.train }, h('strong', null, 'Primeiros passos'), h('small', null, 'Cinco lições curtas: controle, cabeceio e poder')), h('button.opcao', { on: this.lab }, h('strong', null, 'Laboratório'), h('small', null, 'Campo aberto com todos os poderes, pisos e ajustes da física')))]);
  trained: Screen = () => this.sheet('Treino completo', [h('div.pilha', null, h('p', null, 'Na partida é a mesma bola, com alguém disputando. Quem fizer 5 gols primeiro vence.'), h('div.fileira', null, h('button.principal', { on: this.playNext }, 'Jogar'), h('button.botao', { on: this.train }, 'Repetir')))], { shot: { cx: 0, cy: .72, height: 2.1, shift: -.24, acts: [{ side: 'player', look: store.data.look, x: 0, act: 'festa' }] } });
  result(s: Setup, r: Report) {
    const g = this.game!, m = g.m, P = m.powers.stats, hold = P.player.hold + P.bot.hold, pct = hold ? Math.round(100 * P.player.hold / hold) : 50, l = r.to; sound.play(r.result === 'win' ? 'win' : r.result === 'loss' ? 'loss' : 'draw');
    this.go(() => ({
      back: () => this.go(this.hub), shot: { cx: -.0, cy: .72, height: 2.2, shift: .22, acts: [{ side: 'player', look: s.me.look, x: -.05, act: r.result === 'win' ? 'vitoria' : r.result === 'loss' ? 'derrota' : 'parado' }] },
      el: h('div.fim', null, h('section', null, h('h2.' + r.result, null, r.result === 'win' ? 'VITÓRIA' : r.result === 'loss' ? 'DERROTA' : 'EMPATE'), h('div.resultado', null, m.score.player + ' × ' + m.score.bot),
        h('p.soft', null, T('Chutes {a} a {b} · Posse {c}% · Poderes {d} a {e}', { a: P.player.shots, b: P.bot.shots, c: pct, d: P.player.powers, e: P.bot.powers })),
        h('div.metas', null, h('div.meta', null, h('b', null, '+' + r.gain + ' XP'), h('span', null, l.level > r.from.level ? T('Subiu para o nível {n}', { n: l.level }) : T('Nível {n}, faltam {x} XP', { n: l.level, x: l.next - l.into })), h('div.barra', { style: { '--fill': 100 * l.into / l.next + '%' } }))),
        r.cup.length ? h('p.gold', null, T('Objetivo cumprido: {n}', { n: r.cup.map(o => o.name).join(', ') })) : null, r.result !== 'win' && s.rival ? h('p', null, h('b', null, rivalOf(s.rival).tip)) : null,
        h('div.fileira', null, s.mode === 'cup' ? h('button.principal', { on: () => this.go(this.cupScreen) }, 'Ver tabela') : r.next ? h('button.principal', { on: this.playNext }, T('Enfrentar {n}', { n: rivalOf(r.next).name })) : h('button.principal', { on: () => this.play({ ...this.last!, seed: this.last!.seed + 1 }) }, 'Revanche'), h('button.botao', { on: () => this.go(this.hub) }, 'Menu')))),
    }));
  }
  soundPanel() {
    const s = store.data.settings, slider = (id: 'volume' | 'crowd' | 'music', text: string) => { const out = h('output', null, String(Math.round(s[id] * 100))); return h('label.linha', null, h('span', null, text), h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(s[id] * 100)), oninput: (e: InputEvent) => { s[id] = Number((e.target as HTMLInputElement).value) / 100; s.muted = false; out.textContent = String(Math.round(s[id] * 100)); store.write(); sound.init(); }, onchange: () => sound.play('hit', .8) }), out); };
    return h('div', null, slider('volume', 'Volume'), slider('crowd', 'Torcida'), h('label.linha', null, h('span', null, 'Silenciar'), h('input', { type: 'checkbox', checked: s.muted, onchange: (e: Event) => { s.muted = (e.target as HTMLInputElement).checked; store.write(); sound.sync(); } })));
  }
  settings: Screen = () => {
    const s = store.data.settings, host = h('div.colunas'), names: [string, string][] = [['left', 'Esquerda'], ['right', 'Direita'], ['jump', 'Pular'], ['kick', 'Chutar'], ['pause', 'Pausar']];
    const draw = () => clear(host, h('section.pilha', null, h('h3', null, 'Som'), this.soundPanel()), h('section.pilha', null, h('h3', null, 'Teclas'), names.map(([id, text]) => h('div.fileira', null, h('span', { style: { 'min-width': '90px' } }, text), s.keys[id].map((code, i) => h('button.botao', { label: T('Trocar tecla de {n}', { n: text }), on: (e: MouseEvent) => { const b = e.currentTarget as HTMLElement; b.textContent = T('Aperte uma tecla'); input.capture = c => { if (c !== 'Escape' || id === 'pause') { for (const k of Object.keys(s.keys)) if (!k.endsWith('2')) s.keys[k] = s.keys[k].map(x => x === c ? s.keys[id][i] : x); s.keys[id][i] = c; store.write(); } draw(); }; } }, keyName(code))))), h('h3', null, 'Imagem'), h('div.fileira', { role: 'group', label: 'Qualidade' }, ([['auto', 'Automática'], ['low', 'Baixa'], ['mid', 'Média'], ['high', 'Alta']] as const).map(([v, t]) => h('button.botao', { 'aria-pressed': String(s.quality === v), on: () => { s.quality = v; s.auto = ''; store.write(); this.stage.setQuality(qualityNow()); draw(); } }, t))),
        ([['shake', 'Tremor'], ['zoom', 'Câmera de cinema'], ['replay', 'Replay do gol'], ['still', 'Menos movimento']] as const).map(([k, t]) => h('label.linha', null, h('span', null, t), h('input', { type: 'checkbox', checked: s[k], onchange: (e: Event) => { s[k] = (e.target as HTMLInputElement).checked; store.write(); } }))), h('h3', null, 'Física'), h('div.fileira', null, [[false, 'Nova'], [true, 'Do jogo atual']].map(([v, t]) => h('button.botao', { 'aria-pressed': String(!!s.classic === v), on: () => { s.classic = v as boolean; store.write(); draw(); } }, t as string))), h('p.soft', null, 'Controle de videogame: direcional ou alavanca anda, A pula, X chuta.')));
    draw(); return this.sheet('Ajustes', [host], { wide: true });
  };
}
