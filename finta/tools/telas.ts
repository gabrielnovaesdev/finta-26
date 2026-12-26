// Checks of the screens inside the running game (development only): await import('/tools/telas.ts') in the console.
// reach(): every control can be found with arrows or a gamepad. fit(): nothing is cut, too small or off the screen.
import { moveFocus } from '../src/ui/dom.ts';
import { modesScreen, skillsScreen, versusScreen } from '../src/ui/modes.ts';
import { careerScreen, storiesScreen, trailScreen } from '../src/ui/career.ts';
import { albumScreen } from '../src/ui/album.ts';
import { closetScreen, photoScreen } from '../src/ui/closet.ts';
import { createScreen, welcome } from '../src/ui/primeira.ts';
import { leagueScreen } from '../src/ui/liga.ts';
import { arenasScreen, editScreen } from '../src/ui/editor.ts';
import { openOnline } from '../src/ui/online.ts';
import { creditsScreen } from '../src/ui/creditos.ts';
const F = (window as any).Finta, a = F.app, ui = document.getElementById('ui')!, shown = (sel: string) => [...ui.querySelectorAll<HTMLElement>(sel)].filter(e => e.offsetParent), name = (e: Element) => (e.textContent || e.getAttribute('aria-label') || e.className || e.tagName).slice(0, 22);
export const screens: Record<string, () => void> = Object.fromEntries(Object.entries({ abertura: welcome(a), criar: createScreen(a), hub: a.hub, carreira: careerScreen(a), historias: storiesScreen(a), trilha: trailScreen(a), copa: a.cupScreen, modos: modesScreen(a), livre: a.free, dois: versusScreen(a), habilidade: skillsScreen(a), treino: a.practice, vestiario: closetScreen(a), foto: photoScreen(a), album: albumScreen(a), ajustes: a.settings, creditos: creditsScreen(a), liga: leagueScreen(a), arenas: arenasScreen(a), editar: editScreen(a, 0) }).map(([k, s]) => [k, () => a.go(s)])); screens.online = () => openOnline(a); screens.convite = () => openOnline(a, 'F26C0teste');
export function reach() {
  const out: Record<string, string> = {}; for (const [k, open] of Object.entries(screens)) { open(); const all = shown('button:not(:disabled), input, select, textarea'), start = ui.contains(document.activeElement) ? document.activeElement as HTMLElement : all[0], seen = new Set<Element>([start]), q = [start];
    while (q.length) { const e = q.pop()!; for (const d of ['up', 'down', 'left', 'right'] as const) { if (e.matches('input[type=range]') && (d === 'left' || d === 'right')) continue; e.focus(); moveFocus(ui, d); const n = document.activeElement as HTMLElement; if (!seen.has(n)) { seen.add(n); q.push(n); } } } const lost = all.filter(e => !seen.has(e)); out[k] = all.length + (lost.length ? ' fora do alcance: ' + lost.map(name).join(' | ') : ''); } return out;
}
export function fit() {
  const out: Record<string, string> = {}, W = innerWidth, H = innerHeight; for (const [k, open] of Object.entries(screens)) { open(); const all = shown('button, input, select'), bits: string[] = [], box = (e: Element) => e.getBoundingClientRect(), say = (what: string, l: HTMLElement[]) => { if (l.length) bits.push(what + ' ' + l.length + ': ' + l.slice(0, 4).map(e => name(e) + ' ' + Math.round(box(e).width) + 'x' + Math.round(box(e).height)).join(', ')); };
    say('fora dos lados', all.filter(e => box(e).right > W + 1 || box(e).left < -1)); say('pequenos', all.filter(e => !['checkbox', 'range'].includes((e as HTMLInputElement).type) && (box(e).height < 32 || box(e).width < 32))); say('cortados', shown('button strong, button small, h1, h2, h3, p, .botao, .aba').filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline')); if (!ui.querySelector('.corpo, .fim > section')) say('fora da altura', all.filter(e => box(e).bottom > H + 1 || box(e).top < -1)); if (document.documentElement.scrollWidth > W) bits.push('página larga'); if (bits.length) out[k] = bits.join('; '); } return out;
}
// Draws by hand, for when the page is in the background and the browser holds the frames back.
export async function frames(n: number, gap = 16) { const ch = new MessageChannel(); let last = 0, k = 0; await new Promise<void>(ok => { ch.port1.onmessage = () => { const now = performance.now(); if (now - last >= gap) { last = now; k++; F.stage.renderer._nodes.nodeFrame.update(); a.frame(now); } if (k >= n) ok(); else ch.port2.postMessage(0); }; ch.port2.postMessage(0); }); }
