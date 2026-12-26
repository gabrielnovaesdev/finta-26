import './ui/style.css';
import { store } from './meta/save.ts';
import { input } from './input/input.ts';
import { sound } from './audio/sound.ts';
import { narrator } from './audio/voz.ts';
import { Stage, type Quality } from './render/stage.ts';
import { App, qualityNow, reading } from './ui/app.ts';
import { isNew, welcome } from './ui/primeira.ts';
import { language } from './ui/text.ts';
import { knock, Opening } from './ui/abertura.ts';

// The loading picture is already on the page. Here it only learns how far things are; between two steps it creeps, so it never looks stuck.
const veil = document.getElementById('carga')!; let far = 0, goal = 12; const show = (v: number) => { far = v; veil.style.setProperty('--p', v.toFixed(1)); veil.setAttribute('aria-valuenow', String(Math.round(v))); }, creep = setInterval(() => show(far + (goal - far) * .12), 90), step = (from: number, to: number) => { show(Math.max(far, from)); goal = to; };
const query = new URLSearchParams(location.search);
let box: Storage | null = null; try { box = localStorage; } catch {}
store.open(box); input.start(); sound.start();
const s = store.data.settings;
if (matchMedia('(prefers-reduced-motion:reduce)').matches && !store.data.matches) s.still = true;
const quality: Quality = (query.get('qualidade') as Quality) ?? qualityNow();
const stage = new Stage(quality, query.has('webgl')); step(12, 46); await stage.open(document.getElementById('palco')!); step(48, 70); await stage.ready([store.data.look]).catch(() => {}); step(70, 84);
stage.onPlace = id => sound.place(id); narrator.onDuck = on => sound.duck(on); if (narrator.can) speechSynthesis.getVoices();
const app = new App(stage); reading(); await language(s.lang); document.documentElement.lang = s.lang === 'pt' ? 'pt-BR' : s.lang; await Promise.race([Promise.all(['40px "Fominha Letreiro"', '600 20px "Barlow Condensed"', '700 20px "Barlow Condensed"'].map(f => document.fonts?.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 4000))]); await document.fonts?.ready; const call = /^#convite=(F26C[\w-]+)$/.exec(location.hash); if (call) history.replaceState(null, '', location.pathname + location.search); app.go(isNew() && !call ? welcome(app) : app.hub); if (call) void app.online(call[1]);
step(84, 98);
await Promise.race([stage.prime({ ...store.data.look, name: store.data.name, num: store.data.number }).catch(() => {}), new Promise(r => setTimeout(r, 20000))]);
const room = query.has('estudio') ? (await import('./ui/estudio.ts')).studio(stage, document.getElementById('ui')!) : null;
let film: Opening | null = null, loop = 0; const tick = (now: number) => { if (room) room(now); else if (film) film.frame(now); else app.frame(now); loop = requestAnimationFrame(tick); }; loop = requestAnimationFrame(tick);
// The first pictures compile the materials: the curtain opens only when the menu already moves. Then a touch, the film, and the menu.
const direct = query.has('direto') || 'direto' in window || !!room || !!call, still = s.still || matchMedia('(prefers-reduced-motion:reduce)').matches;
const leave = () => { veil.classList.add('pronta'); setTimeout(() => veil.remove(), 760); }, opened = async () => { if (direct) { leave(); return; } await knock(veil); if (still) { leave(); return; } const held = document.activeElement as HTMLElement | null; film = new Opening(stage); leave(); await film.done; film = null; stage.cut(); held?.focus({ preventScroll: true }); };
let seen = 0, open = false; const curtain = () => { if (open) return; if (++seen < 5) { requestAnimationFrame(curtain); return; } open = true; clearInterval(creep); show(100); setTimeout(() => void opened(), 260); }; requestAnimationFrame(curtain); setTimeout(() => { if (veil.isConnected && !open) { seen = 4; curtain(); } }, 4000);
if (import.meta.env.DEV) Object.assign(window, { Finta: { app, stage, store, input, sound, stop: () => cancelAnimationFrame(loop) } });
// Without internet after the first visit. A new version is fetched quietly and enters the next time the game is opened.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) app.toast('Há uma versão nova. Ela entra na próxima vez que você abrir.'); }); })).catch(() => {});
