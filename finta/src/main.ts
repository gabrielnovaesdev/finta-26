import './ui/style.css';
import { store } from './meta/save.ts';
import { input } from './input/input.ts';
import { sound } from './audio/sound.ts';
import { Stage, type Quality } from './render/stage.ts';
import { App } from './ui/app.ts';

const query = new URLSearchParams(location.search);
let box: Storage | null = null; try { box = localStorage; } catch {}
store.open(box); input.start(); sound.start();
const s = store.data.settings, touch = matchMedia('(pointer:coarse)').matches;
if (matchMedia('(prefers-reduced-motion:reduce)').matches && !store.data.matches) s.still = true;
const quality: Quality = (query.get('qualidade') as Quality) ?? (s.quality === 'auto' ? touch ? 'low' : 'high' : s.quality);
const stage = new Stage(quality, query.has('webgl')); await stage.open(document.getElementById('palco')!); await stage.ready([store.data.look]).catch(() => {});
const app = new App(stage); await document.fonts?.ready; app.go(app.hub);
const room = query.has('estudio') ? (await import('./ui/estudio.ts')).studio(stage, document.getElementById('ui')!) : null;
let loop = 0; const tick = (now: number) => { if (room) room(now); else app.frame(now); loop = requestAnimationFrame(tick); }; loop = requestAnimationFrame(tick);
if (import.meta.env.DEV) Object.assign(window, { Finta: { app, stage, store, input, sound, stop: () => cancelAnimationFrame(loop) } });
