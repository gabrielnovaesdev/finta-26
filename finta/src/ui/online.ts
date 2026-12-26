// One against one through the net: invitation, reply, match and rematch.
import { clear, h } from './dom.ts';
import { T } from './text.ts';
import type { App, View } from './app.ts';
import { build, type Setup } from '../ai/build.ts';
import { Duel } from '../net/duelo.ts';
import { Link } from '../net/link.ts';
import { mark } from '../sim/estado.ts';
import { store } from '../meta/save.ts';
import { decode, encode } from '../meta/closet.ts';
import { pool } from '../meta/economy.ts';
import { close, mode } from '../meta/feats.ts';
import { placed, places } from '../meta/lugar.ts';
import { arenaOf } from '../data/arenas.ts';
import { clean } from '../data/minhas.ts';
import { POWERS } from '../data/powers.ts';
import { MODS, modOf } from '../data/variacoes.ts';
import { BASE, type Look } from '../data/kit.ts';
import { sound } from '../audio/sound.ts';
import { closed, modRow, modesScreen, seedNow } from './modes.ts';
import { share } from './editor.ts';

interface Person { name: string; look: string; num: number }
interface Offer { seed: number; arena: string; place: unknown; time: number; goals: number; mods: string[]; deck: string[]; people: [Person, Person] }
const pick = { arena: 'luzes', time: 90, goals: 5, mods: new Set<string>() };
let link: Link | null = null, host = false, other: Person | null = null, round = 0, wants = [false, false], duel: Duel | null = null, clock = 0, flush = 0;
const text = (v: unknown, n: number) => String(v ?? '').replace(/[^\p{L}\p{N} .!\u0027-]/gu, '').trim().slice(0, n).toUpperCase(), int = (v: unknown, a: number, b: number, or: number) => Number.isInteger(v) && (v as number) >= a && (v as number) <= b ? v as number : or;
const person = (x: any): Person => ({ name: text(x?.name, 14) || 'VISITA', look: String(x?.look ?? '').slice(0, 400), num: int(x?.num, 0, 99, 10) }), me = (): Person => { const d = store.data; return person({ name: d.name, look: encode(d.look), num: d.number }); };
const dressed = (p: Person): { name: string; look: Look } => ({ name: p.name, look: { ...BASE, ...decode(p.look), name: p.name, num: p.num } as Look });
// Both sides build the match from the same text, and nothing in it is trusted as it came.
function setupOf(o: any): Setup { const place = o?.place ? clean(o.place) : null; return { mode: 'online', rival: null, level: 'normal', classic: false, seed: int(o?.seed, 0, 4294967295, 1), arena: place?.base ?? arenaOf(String(o?.arena)).id, ...(place ? { place } : {}), time: int(o?.time, 60, 180, 90), goals: int(o?.goals, 3, 99, 5), mods: (Array.isArray(o?.mods) ? o.mods : []).filter((m: any) => typeof m === 'string' && modOf(m)).slice(0, MODS.length), deck: (Array.isArray(o?.deck) ? o.deck : []).filter((p: any) => typeof p === 'string' && Object.hasOwn(POWERS, p)), me: dressed(person(o?.people?.[0])), foe: dressed(person(o?.people?.[1])) }; }
// The same short match on both machines tells whether they run the same rules.
let print = 0; const rules = () => { if (print) return print; const m = build(setupOf({ seed: 26, time: 60, deck: ['fire', 'moon'], people: [] })); for (let i = 0; i < 900; i++) m.step({ player: [2, 2 | 8, 1, 4 | 16, 2][i >> 4 & 3], bot: [1, 1 | 8, 4 | 16, 2][i >> 5 & 3] }); return print = mark(m); };

export function openOnline(app: App, code = '') { app.go(code ? joinScreen(app, code) : homeScreen(app)); }
function drop() { clearInterval(clock); clearInterval(flush); link?.close(); link = null; duel = null; other = null; wants = [false, false]; }
const leave = (app: App, where = modesScreen(app)) => () => { link?.safe('{"t":"tchau"}'); setTimeout(drop, link ? 80 : 0); app.go(where); };
const shot = () => ({ cx: 0, cy: .72, height: 2.1, shift: -.27, acts: [{ side: 'player' as const, look: store.data.look, x: 0 }] });
const note = () => h('p.soft', null, 'A ligação é direta entre os dois aparelhos, sem conta e sem servidor do jogo. Por isso, cada um pode ver o endereço de internet do outro. Convide só quem você conhece.');
const homeScreen = (app: App) => (): View => {
  if (!('RTCPeerConnection' in window)) return app.sheet('Pela internet', [h('p', null, 'Este navegador não faz ligação direta.')], { back: () => app.go(modesScreen(app)) });
  const box = h('div.pilha'), row = (label: string, list: [string | number, string][], k: 'arena' | 'time' | 'goals') => h('div.pilha', null, h('b', null, label), h('div.fileira', { role: 'group', label }, list.map(([v, t]) => h('button.botao', { 'aria-pressed': String(pick[k] === v), on: () => { (pick as any)[k] = v; draw(); } }, t))));
  const draw = () => { app.stage.place(arenaOf(placed(pick.arena).arena)); clear(box, h('div.fileira', null, h('button.principal', { on: () => app.go(hostScreen(app)) }, 'Criar convite'), h('button.botao', { on: () => app.go(joinScreen(app)) }, 'Tenho um convite')), h('h3', null, 'Como será a partida'), row('Arena', places(), 'arena'), row('Tempo', [[60, '1 min'], [90, '1 min 30'], [180, '3 min']], 'time'), row('Gols para vencer', [[3, '3'], [5, '5'], [99, 'Só o tempo']], 'goals'), modRow(pick.mods, draw), note()); };
  draw(); return app.sheet('Pela internet', [box], { shot: shot(), back: () => app.go(modesScreen(app)) });
};
const area = (value: string, label: string, ready = true) => Object.assign(h('textarea', { rows: '3', spellcheck: 'false', readonly: ready, label, onfocus: (e: Event) => { if (ready) (e.target as HTMLTextAreaElement).select(); } }) as HTMLTextAreaElement, { value });
function start(app: App, asHost: boolean): Link { drop(); host = asHost; const l = link = new Link(); l.onOpen = () => { l.safe(JSON.stringify({ t: 'oi', v: rules(), ...me() })); }; l.onLost = () => { if (link !== l) return; const playing = app.game?.setup.mode === 'online'; drop(); app.go(lostScreen(app, playing)); }; l.onSafe = t => { if (link === l) hear(app, t); }; l.onFast = t => { const cut = t.indexOf('|'); if (duel && Number(t.slice(0, cut)) === round) duel.hear(t.slice(cut + 1)); }; return l; }
const hostScreen = (app: App) => (): View => {
  const l = start(app, true), box = h('div.pilha', null, h('p', { role: 'status' }, 'Preparando o convite...')), say = h('p.soft', { role: 'status' }), back = leave(app, homeScreen(app));
  void l.invite().then(code => {
    const url = location.origin + location.pathname + '#convite=' + code, reply = area('', 'Resposta', false), go = () => { say.textContent = T('Ligando...'); l.accept(reply.value).then(() => setTimeout(() => { if (link === l && !other) say.textContent = T('Ainda sem contato. Confira se a resposta é deste convite. Algumas redes de empresa e de celular não deixam fazer a ligação direta.'); }, 12000), () => { say.textContent = T('Esta resposta não serve. Copie o código inteiro.'); }); };
    clear(box, h('b', null, '1. Mande o convite'), area(url, 'Convite'), h('div', null, h('button.principal', { on: () => share(app, url, 'Convite copiado') }, 'Copiar convite')), h('b', null, '2. Cole aqui a resposta que a pessoa mandar'), reply, h('div', null, h('button.botao', { on: go }, 'Ligar')), say, h('p.soft', null, 'O convite vale para uma pessoa e só enquanto esta tela estiver aberta.'));
  }, () => { clear(box, h('p', null, 'Não deu para criar o convite neste navegador.')); });
  return app.sheet('Criar convite', [box], { shot: shot(), back });
};
const joinScreen = (app: App, first = '') => (): View => {
  const box = h('div.pilha'), say = h('p.soft', { role: 'status' }), code = area(first, 'Convite', false), back = leave(app, homeScreen(app));
  const go = () => { const l = start(app, false); say.textContent = T('Lendo o convite...'); l.reply(code.value).then(r => { clear(box, h('b', null, 'Mande esta resposta para quem convidou'), area(r, 'Resposta'), h('div', null, h('button.principal', { on: () => share(app, r, 'Resposta copiada') }, 'Copiar resposta')), h('p', { role: 'status' }, 'A partida começa sozinha quando a outra pessoa colar a resposta. Deixe esta tela aberta.'), note()); }, () => { drop(); say.textContent = T('Este convite não serve. Copie o endereço inteiro.'); }); };
  clear(box, h('b', null, 'Cole o convite que você recebeu'), code, h('div', null, h('button.principal', { on: go }, 'Aceitar')), say, note()); return app.sheet('Aceitar convite', [box], { shot: shot(), back });
};
const lostScreen = (app: App, playing: boolean) => (): View => app.sheet('A ligação caiu', [h('div.pilha', null, h('p', null, playing ? 'A partida parou no meio e não conta para ninguém.' : 'A outra pessoa saiu ou a internet falhou.'), h('div.fileira', null, h('button.principal', { on: () => app.go(homeScreen(app)) }, 'Novo convite'), h('button.botao', { on: () => app.go(app.hub) }, 'Menu')))], { shot: shot() });
function hear(app: App, raw: string) {
  if (raw.startsWith('[')) { duel?.hear(raw); return; } const x = JSON.parse(raw);
  if (x.t === 'oi') { if (x.v !== rules()) { drop(); app.go(() => app.sheet('Versões diferentes', [h('p', null, 'Vocês estão com versões diferentes do jogo. Fechem e abram a página dos dois lados e tentem de novo.')], { shot: shot() })); return; } other = person(x); if (host) deal(app); }
  else if (x.t === 'jogo' && !host) begin(app, x.o, int(x.n, 1, 1e6, round + 1)); else if (x.t === 'quero') { wants[1] = true; again(app); } else if (x.t === 'tchau') { const name = other?.name ?? 'VISITA'; drop(); app.toast(T('{n} saiu', { n: name })); app.go(homeScreen(app)); }
}
// The host chooses the match and sends it.
function deal(app: App) { const o: Offer = { seed: seedNow(), ...placed(pick.arena), place: placed(pick.arena).place ?? null, time: pick.time, goals: pick.goals, mods: [...pick.mods], deck: pool(store.data), people: [me(), other!] }; link!.safe(JSON.stringify({ t: 'jogo', n: round + 1, o })); begin(app, o, round + 1); }
function begin(app: App, o: unknown, n: number) {
  clearInterval(clock); clearInterval(flush); round = n; wants = [false, false]; const s = setupOf(o), l = link!; app.play(s); const g = app.game!; duel = g.duel = new Duel(g.m, host ? 'player' : 'bot', { fast: t => l.fast(n + '|' + t), safe: t => l.safe(t) }); l.heard = performance.now(); let slow = false;
  clock = window.setInterval(() => { const quiet = performance.now() - l.heard; if (quiet > 1500 !== slow) { slow = quiet > 1500; if (slow) app.hud?.say(T('Esperando {n}', { n: other?.name ?? '' })); } if (quiet > 10000) l.onLost(); }, 500);
  app.onQuit = leave(app, homeScreen(app)); g.onEnd = () => { clearInterval(clock); const d = duel!; let k = 0; flush = window.setInterval(() => { d.send(); if (++k > 60) clearInterval(flush); }, 50); mode('versus'); const c = close(); store.write(); app.go(endScreen(app, s, g.m.score, c)); };
}
const endScreen = (app: App, s: Setup, score: { player: number; bot: number }, c: ReturnType<typeof close>) => (): View => {
  const [a, b] = host ? [score.player, score.bot] : [score.bot, score.player], mine = host ? s.me : s.foe, say = h('p.soft', { role: 'status' }), btn = h('button.principal', { on: () => { wants[0] = true; link?.safe('{"t":"quero"}'); say.textContent = T('Esperando {n}', { n: other?.name ?? '' }); again(app); } }, 'Revanche'); sound.play(a > b ? 'win' : a < b ? 'loss' : 'draw');
  return { back: leave(app), shot: { cx: 0, cy: .76, height: 1.75, shift: .23, acts: [{ side: 'player', look: mine.look, x: -.05, act: a > b ? 'vitoria' : a < b ? 'derrota' : 'parado' }] }, el: h('div.fim', null, h('section', null, h('h2.' + (a > b ? 'win' : a < b ? 'loss' : 'tie'), null, a > b ? 'VITÓRIA' : a < b ? 'DERROTA' : 'EMPATE'), h('div.resultado', null, a + ' × ' + b), h('p', null, T('Contra {n}', { n: other?.name ?? '' })), closed(c), say, h('div.fileira', null, btn, h('button.botao', { on: leave(app, homeScreen(app)) }, 'Sair')))) };
};
function again(app: App) { if (host && wants[0] && wants[1] && other) deal(app); }
