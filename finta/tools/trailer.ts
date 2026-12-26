// The trailer and the share picture, made by the game itself: real matches found by seed, played again and filmed.
// Development only. In the console, after one real click on the page: (await import('/tools/trailer.ts')).film()
import { build, type Setup } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { LEVELS } from '../src/data/levels.ts';
import { RIVALS, WAYS, rivalOf } from '../src/data/rivals.ts';
import { arenaOf } from '../src/data/arenas.ts';
import { Diary } from '../src/meta/diary.ts';
import { Game } from '../src/game.ts';
import type { Look } from '../src/data/kit.ts';
import type { Shot } from '../src/render/stage.ts';
const F = (window as any).Finta, { app, stage, sound, store } = F, W = 1280, H = 720;
const HERO: Look = { ...store.data.look, hair: 1, clothes: 1 };
interface Take { rival: string; arena: string; power?: string; lead: number; tail: number; text?: string; small?: string; mods?: string[]; boss?: boolean }
const TAKES: Take[] = [
  { rival: 'pipoca', arena: 'terrao', lead: 130, tail: 46, text: 'UM CONTRA UM' }, { rival: 'mare', arena: 'costa', power: 'moon', lead: 110, tail: 34, text: '11 ARENAS', small: 'do terrão ao fundo do mar' }, { rival: 'abissal', arena: 'abissal', lead: 100, tail: 30 }, { rival: 'maquinista', arena: 'estacao', power: 'fire', lead: 105, tail: 34, text: '20 PODERES', small: 'disputados na bola' }, { rival: 'temporal', arena: 'serra', power: 'snake', lead: 105, tail: 30 }, { rival: 'corona', arena: 'templo', power: 'mirage', lead: 105, tail: 30 },
  { rival: 'eclipse', arena: 'templo', power: 'thunder', lead: 130, tail: 60, text: '24 RIVAIS', small: 'oito chefes que mudam o jogo', boss: true }, { rival: 'neon', arena: 'avenida', lead: 100, tail: 40, text: 'DUAS BOLAS', small: 'e outras sete variações', mods: ['duas'] },
];
const foe = (id: string) => { const r = rivalOf(id); return { name: r.name, look: app.dressed(id, HERO) }; };
const setup = (t: Take, seed: number): Setup => ({ mode: 'free', seed, arena: t.arena, level: 'easy', rival: t.rival, time: 60, goals: 5, me: { name: 'HERO', look: HERO }, foe: foe(t.rival), deck: t.power ? [t.power] : [], mods: t.mods, ...(t.power ? { rules: { powerFirst: 60, powerEvery: 90, loose: true } } : {}) });
const mind = (seed: number) => new Rival({ ...LEVELS.pro, ...WAYS.alto }, seed + 5);
// A good goal: scored by the player, in open play, with the power of the take when it has one.
function find(t: Take): { seed: number; step: number } { let plain = { seed: 1, step: 400 }; for (let seed = 1; seed < 90; seed++) { const m = build(setup(t, seed)), n = new Diary(); mind(seed).join(m, 'player'); for (let i = 0; i < 2400 && m.phase !== 'over'; i++) { const e = m.step({}); n.see(m, e); if (e.some(q => q.type === 'goal' && q.side === 'player')) { const g = n.goals[n.goals.length - 1]; if (i > t.lead + 250) { plain = { seed, step: i }; if (t.power ? g.power === t.power : g.air || g.far || g.lob || g.how === 'cabeca') return plain; } } } } return plain; }
// Drawn at 1280 x 720 and kept at 960 x 540, enough for the page and three times lighter.
const box = Object.assign(document.createElement('canvas'), { width: 960, height: 540 }), c = box.getContext('2d')!; c.scale(.75, .75);
const pace = async (each: (now: number) => boolean) => { const ch = new MessageChannel(); let next = performance.now(); await new Promise<void>(ok => { ch.port1.onmessage = () => { const now = performance.now(); if (now >= next) { next = Math.max(next + 1000 / 60, now - 20); stage.renderer._nodes.nodeFrame.update(); if (!each(now)) return ok(); } ch.port2.postMessage(0); }; ch.port2.postMessage(0); }); };
const big = (text: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = 'left') => { c.font = `italic 800 ${size}px "Barlow Condensed"`; c.textAlign = align; c.lineJoin = 'round'; c.lineWidth = size * .16; c.strokeStyle = '#070c16'; c.strokeText(text, x, y); c.fillStyle = col; c.fillText(text, x, y); };
function dress(frame: number, text?: string, small?: string) {
  c.drawImage(stage.canvas, 0, 0, W, H); c.drawImage(stage.over, 0, 0, W, H); if (text) { const k = Math.min(1, frame / 12), x = 64 - (1 - k) ** 3 * 500; big(text, x, H - (small ? 92 : 56), 96, '#f3f6fa'); if (small) big(small, x, H - 46, 40, '#69f5da'); }
  if (frame < 9) { const p = frame / 9; c.fillStyle = '#69f5da'; c.beginPath(); c.moveTo(W * p * 1.5 - 160, 0); c.lineTo(W * 1.6, 0); c.lineTo(W * 1.6, H); c.lineTo(W * p * 1.5 - 360, H); c.fill(); }
}
function mute() { sound.init(); const out = sound.stream(); sound.master.disconnect(); sound.master.connect((sound as any).ear); return out as MediaStream | null; }
export async function film(bits = 1.4e6) {
  F.stop(); Object.assign(store.data.settings, { replay: false, voice: false, zoom: true, still: false, shake: true, volume: .9, music: .7, crowd: .7 }); await stage.ready([HERO, ...TAKES.map(t => foe(t.rival).look), ...RIVALS.map(r => r.look)]); const cuts = TAKES.map(t => ({ t, ...find(t) })), ear = mute();
  const kind = ['video/mp4;codecs=avc1.64001F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/webm'].find(k => MediaRecorder.isTypeSupported(k))!, tape = box.captureStream(60); ear?.getAudioTracks().forEach(a => tape.addTrack(a)); const parts: Blob[] = [], rec = new MediaRecorder(tape, { mimeType: kind, videoBitsPerSecond: bits, audioBitsPerSecond: 128e3 }); rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; const done = new Promise<void>(ok => { rec.onstop = () => ok(); }); let late = 0, total = 0, was = 0; const count = (now: number) => { if (was && now - was > 25) late++; was = now; total++; };
  const menu = async (n: number, shot: (f: number) => Shot, text?: string, small?: string, after?: (f: number) => void) => { let f = 0; await pace(now => { count(now); sound.feel({ level: 1, ahead: 1 }); sound.tick(); stage.menu(now, shot(f)); dress(f, text, small); after?.(f); return ++f < n; }); };
  for (const [i, { t, seed, step }] of cuts.entries()) {
    if (rec.state === 'recording' && !t.boss) rec.pause(); stage.place(arenaOf(t.arena)); if (t.boss) await menu(70, () => ({ arena: true, cx: .1, cy: .95, height: 1.5, acts: [{ side: 'bot', look: foe(t.rival).look, x: .35, turn: -.2, act: 'festa_estatua' }] }), t.text, t.small);
    if (t.boss) rec.pause(); const g = new Game(setup(t, seed), stage); mind(seed).join(g.m, 'player'); for (let k = 0; k < step - t.lead; k++) { g.step(); if (g.replay) g.stopReplay(); } stage.cut(); let f = 0, warm = 0; const from = g.m.now; await pace(now => { g.draw(now); return ++warm < 14; }); /* the first pictures of a place compile its materials: off the record */ dress(0); if (!i) rec.start(500); else rec.resume(); await new Promise(r => setTimeout(r, 30)); was = 0;
    await pace(now => { count(now); sound.tick(); g.frame(now); dress(f, t.boss ? undefined : t.text, t.small); f++; return g.m.now - from < t.lead + t.tail; }); g.close();
    if (i === 5) { const looks = RIVALS.filter((_, k) => k % 3 === 1).slice(0, 7).map(r => ({ ...HERO, ...r.look, skin: HERO.skin })); await menu(154, k => ({ cx: 0, cy: .8, height: 1.75, acts: [{ side: 'player', look: k < 22 ? HERO : looks[Math.min(6, Math.floor((k - 22) / 19))], x: .25, yaw: 0, act: k > 130 ? 'festa' : undefined }] }), '337 PEÇAS', 'todas ganhas jogando'); }
  }
  rec.pause(); stage.place(arenaOf('luzes')); { let k = 0; await pace(now => { stage.menu(now, { cx: 0, cy: .95, height: 2.7, acts: [] }); return ++k < 14; }); } rec.resume(); await menu(170, () => ({ cx: 0, cy: .95, height: 2.7, acts: [{ side: 'player', look: HERO, x: -1.5, act: 'vitoria' }, { side: 'bot', look: foe('eclipse').look, x: 1.5 }] }), undefined, undefined, f => { const k = Math.min(1, f / 14), s = 1 + (1 - k) ** 3 * .5; big('FINTA 26', W / 2, H * .42, 190 * s, '#f3f6fa', 'center'); if (f > 26) big('Jogue agora no navegador', W / 2, H * .54, 56, '#69f5da', 'center'); if (f > 150) { c.fillStyle = `rgba(7,12,22,${(f - 150) / 20})`; c.fillRect(0, 0, W, H); } });
  rec.stop(); await done; const file = new Blob(parts, { type: kind.split(';')[0] }), ext = kind.includes('mp4') ? 'mp4' : 'webm'; await fetch('/__guardar/trailer.' + ext, { method: 'POST', body: file }); return { ext, mb: +(file.size / 1e6).toFixed(2), quadros: total, atrasados: late, cortes: cuts.map(x => x.t.arena + ':' + x.seed + '@' + x.step), som: !!ear };
}
export async function cover() {
  F.stop(); stage.place(arenaOf('templo')); await stage.ready([HERO, foe('eclipse').look]); const pic: HTMLCanvasElement = await stage.photo({ arena: true, cx: 0, cy: .92, height: 2.2, acts: [{ side: 'player', look: HERO, x: -1.45, act: 'vitoria', at: 1.2 }, { side: 'bot', look: foe('eclipse').look, x: 1.45, act: 'festa_estatua', at: 1.2 }] }, 1200, 630), k = pic.getContext('2d')!; k.lineJoin = 'round'; k.textAlign = 'center'; const put = (t: string, y: number, s: number, col: string) => { k.font = `italic 800 ${s}px "Barlow Condensed"`; k.lineWidth = s * .16; k.strokeStyle = '#070c16'; k.strokeText(t, 600, y); k.fillStyle = col; k.fillText(t, 600, y); };
  put('FINTA 26', 330, 170, '#f3f6fa'); put('Futebol de um contra um', 395, 50, '#69f5da'); const b: Blob = await new Promise(ok => pic.toBlob(x => ok(x!), 'image/jpeg', .88)); await fetch('/__guardar/capa.jpg', { method: 'POST', body: b }); return Math.round(b.size / 1000) + ' kB';
}
