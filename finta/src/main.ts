import './ui/style.css';
import { store } from './meta/save.ts';
import { input } from './input/input.ts';
import { sound } from './audio/sound.ts';
import { narrator } from './audio/voz.ts';
import { Stage, type Quality } from './render/stage.ts';
import { App, qualityNow, reading } from './ui/app.ts';
import { isNew, welcome } from './ui/primeira.ts';
import { language } from './ui/text.ts';

const query = new URLSearchParams(location.search);
let box: Storage | null = null; try { box = localStorage; } catch {}
store.open(box); input.start(); sound.start();
const s = store.data.settings;
if (matchMedia('(prefers-reduced-motion:reduce)').matches && !store.data.matches) s.still = true;
const quality: Quality = (query.get('qualidade') as Quality) ?? qualityNow();
const stage = new Stage(quality, query.has('webgl')); await stage.open(document.getElementById('palco')!); await stage.ready([store.data.look]).catch(() => {});
stage.onPlace = id => sound.place(id); narrator.onDuck = on => sound.duck(on); if (narrator.can) speechSynthesis.getVoices();
const app = new App(stage); reading(); await language(s.lang); document.documentElement.lang = s.lang === 'pt' ? 'pt-BR' : s.lang; await document.fonts?.ready; const call = /^#convite=(F26C[\w-]+)$/.exec(location.hash); if (call) history.replaceState(null, '', location.pathname + location.search); app.go(isNew() && !call ? welcome(app) : app.hub); if (call) void app.online(call[1]);
const room = query.has('estudio') ? (await import('./ui/estudio.ts')).studio(stage, document.getElementById('ui')!) : null;
let loop = 0; const tick = (now: number) => { if (room) room(now); else app.frame(now); loop = requestAnimationFrame(tick); }; loop = requestAnimationFrame(tick);
if (import.meta.env.DEV) Object.assign(window, { Finta: { app, stage, store, input, sound, stop: () => cancelAnimationFrame(loop) } });
// Without internet after the first visit. A new version is fetched quietly and enters the next time the game is opened.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) app.toast('Há uma versão nova. Ela entra na próxima vez que você abrir.'); }); })).catch(() => {});
