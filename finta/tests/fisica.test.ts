// New physics and the twenty powers, each with its own proof.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from '../src/ai/build.ts';
import { Rival } from '../src/ai/brain.ts';
import { ALL_POWERS, POWERS, POWER_TONES } from '../src/data/powers.ts';
import { LEVELS } from '../src/data/levels.ts';
import { FEEL, SURFACES } from '../src/sim/feel.ts';
import { GROUND, HIDDEN, SWIRL, THUNDER, W } from '../src/sim/field.ts';
import { HOLD, JUMP, KICK, LEFT, RIGHT, type Match } from '../src/sim/match.ts';
import { SHOTS } from '../src/sim/powers.ts';
import { setup } from './util.ts';

const open = (rules = {}) => { const m = build(setup({ mode: 'lab', rival: null, deck: [], rules: { count: 1, powerFirst: 1e9, ...rules } })); m.step({}); m.step({}); m.bot.x = 960; m.ball.x = 560; return m; };
const run = (m: Match, k: number, n: number) => { const out = []; for (let i = 0; i < n; i++) out.push(...m.step({ player: k })); return out; };
// Ball at the toe, one kick.
const shoot = (type?: string, gap = 58) => { const m = open(); m.player.x = 300; m.ball.x = m.player.x + 44.5 + gap; m.ball.y = GROUND - 13; if (type) m.powers.gain('player', type); if (type && !SHOTS.includes(type)) run(m, 0, 31); m.ball.vx = m.ball.vy = 0; m.ball.x = m.player.x + 44.5 + gap; m.ball.y = GROUND - 13; m.step({ player: KICK }); for (let i = 0; i < 12 && !m.events.some(e => e.type === 'hit'); i++) m.step({}); assert(m.events.some(e => e.type === 'hit'), 'chutou ' + type); while (m.powers.freeze) m.step({}); return m; };

test('corrida: responde no primeiro passo, chega em 7 e para em 5', () => {
  const m = open(), p = m.player, x = p.x; m.step({ player: RIGHT }); assert(p.vx > 0 && p.x > x, 'primeiro passo'); run(m, RIGHT, 6); assert.equal(p.vx, FEEL.run); run(m, 0, 5); assert.equal(p.vx, 0);
  run(m, RIGHT, 9); m.step({ player: LEFT }); assert(p.vx < FEEL.run && p.facing === -1, 'virada responde na hora'); let n = 1; while (p.vx > 0) { m.step({ player: LEFT }); n++; } assert(n <= 4, 'virada em ' + n);
});
test('pulo: soltar cedo encurta, segurar dá a altura atual', () => {
  const top = (hold: number) => { const m = open(); let y = m.player.y; m.step({ player: JUMP | HOLD }); for (let i = 0; i < 70; i++) { m.step({ player: i < hold ? HOLD : 0 }); y = Math.min(y, m.player.y); } return GROUND - 110 - y; };
  const tap = top(3), full = top(60), old = (() => { const m = build(setup({ mode: 'lab', rival: null, classic: true, rules: { count: 1 } })); m.step({}); m.step({}); let y = 999; m.step({ player: JUMP }); for (let i = 0; i < 70; i++) { m.step({}); y = Math.min(y, m.player.y); } return GROUND - 110 - y; })();
  console.log(`  toque ${tap.toFixed(0)} px, segurando ${full.toFixed(0)} px, jogo atual ${old.toFixed(0)} px`); assert(tap < full * .62); assert(Math.abs(full - old) < 1);
});
test('chute: bola sob o corpo sai rasteira, na ponta sobe, alta encobre; correr dá até 20% a mais', () => {
  const flat = shoot(undefined, 20).ball, arc = shoot(undefined, 60).ball; assert(Math.abs(flat.vx) > Math.abs(arc.vx) && flat.vy > arc.vy + 2.5);
  const m = open(); m.player.x = 300; Object.assign(m.ball, { x: 400, y: GROUND - 74, vx: 0, vy: 0, gravity: 0 }); m.step({ player: KICK }); let hit; for (let i = 0; i < 9 && !hit; i++) hit = m.step({}).find(e => e.type === 'hit'); assert.equal(hit?.what, 'high'); assert(m.ball.vy < arc.vy);
  const r = open(); r.player.x = 200; run(r, RIGHT, 10); Object.assign(r.ball, { x: r.player.x + 44.5 + 80, y: GROUND - 13, vx: 0, vy: 0 }); r.step({ player: RIGHT | KICK }); for (let i = 0; i < 9 && !r.events.some(e => e.type === 'hit'); i++) r.step({ player: RIGHT }); assert(r.ball.vx > arc.vx * 1.1 && r.ball.vx < arc.vx * 1.45);
});
test('bola: o giro curva, cada piso devolve o seu tanto e a trave responde ao ponto do toque', () => {
  const far = (spin: number) => { const m = open(); m.player.x = 60; Object.assign(m.ball, { x: 300, y: 300, vx: 8, vy: -4, spin }); run(m, 0, 40); return m.ball.y; }; assert(far(.6) > far(0) + 6 && far(-.6) < far(0) - 6);
  const high = (surface: string) => { const m = open({ surface }); m.player.x = 60; Object.assign(m.ball, { x: 560, y: 200, vx: 0, vy: 0 }); let y = 999, down = false; for (let i = 0; i < 160; i++) { m.step({}); if (m.ball.vy < 0) down = true; if (down) y = Math.min(y, m.ball.y); } return GROUND - y; };
  const h = Object.keys(SURFACES).map(s => [s, high(s)] as const); console.log('  quique de 200 para: ' + h.map(([s, v]) => s + ' ' + v.toFixed(0)).join(', ')); assert(high('metal') > high('quadra') && high('quadra') > high('terra') && high('terra') > high('areia'));
  const bar = (dy: number) => { const m = open(); m.player.x = 500; Object.assign(m.ball, { x: W - 130, y: GROUND - 175 + dy, vx: 9, vy: 0, gravity: 0, spin: 0 }); for (let i = 0; i < 8; i++) m.step({}); return Math.atan2(m.ball.vy, m.ball.vx); }; assert(Math.abs(bar(-9) - bar(0)) > .3 && Math.abs(bar(9) - bar(0)) > .3);
});
test('corpo a corpo: quem chega mais rápido ganha espaço; na cabeça há um quique', () => {
  const m = open(); m.player.x = 400; m.bot.x = 480; const at = m.bot.x; run(m, RIGHT, 30); assert(m.bot.x > at + 25, 'empurrou');
  const s = open(); s.bot.x = 400; s.player.x = 402; s.player.y = 300; s.player.isGrounded = false; const ev = run(s, 0, 40); assert(ev.some(e => e.type === 'stomp'));
});
test('bola rápida não atravessa plataforma, trave nem barra', () => {
  let n = 0; for (const arena of ['porto', 'costa']) for (let v = 8; v <= 22; v += 2) for (let a = 0; a < 360; a += 15) { const m = build(setup({ mode: 'lab', rival: null, arena, deck: [], rules: { count: 1 } })); m.step({}); m.step({}); m.player.x = 20; m.bot.x = 1000; const p = m.platforms[0]; p.vx = 0; const r = a * Math.PI / 180; Object.assign(m.ball, { x: p.x + p.width / 2 - Math.cos(r) * 60, y: p.y + 7 - Math.sin(r) * 60, vx: Math.cos(r) * v, vy: Math.sin(r) * v, gravity: 0, spin: 0 }); const above = m.ball.y < p.y; for (let i = 0; i < 6; i++) { m.step({}); const b = m.ball, inside = b.x > p.x + 4 && b.x < p.x + p.width - 4; if (inside && (above ? b.y > p.y + p.height : b.y < p.y) && Math.abs(b.y - p.y) < 40 && Math.sin(r) * (above ? 1 : -1) > 0) n++; } } assert.equal(n, 0);
});

test('os 20 poderes têm nome, ícone, cor e som', async () => { assert.equal(ALL_POWERS.length, 20); const voices = (await import('node:fs')).readFileSync(new URL('../src/audio/voices.ts', import.meta.url), 'utf8'); for (const id of ALL_POWERS) { assert(POWERS[id].icon && POWERS[id].hint && POWER_TONES[id]); assert(voices.includes('poder_' + id + ':'), id); } });
test('Turbo: 25% mais rápido e volta ao normal', () => { const m = open(); m.powers.gain('player', 'turbo'); run(m, RIGHT, 14); assert(Math.abs(m.player.vx - 6) < .01); m.player.x = 60; run(m, 0, 300); run(m, RIGHT, 10); assert.equal(m.player.vx, 4.8); });
test('Âncora: a bola pesa até o rival tocar', () => { const m = shoot('anchor'); const light = shoot(); run(m, 0, 30); run(light, 0, 30); assert(m.ball.y > light.ball.y + 30, 'cai antes'); assert.equal(m.powers.flight?.type, 'anchor'); m.powers.contact('player'); assert(m.powers.flight); m.powers.contact('bot'); assert.equal(m.powers.flight, null); });
test('Britadeira: três quiques rasteiros', () => { const m = shoot('drill'); let hops = 0, top = 999; for (let i = 0; i < 150 && m.ball.x < 940; i++) { const ev = m.step({}); if (ev.some(e => e.type === 'bounce')) hops++; if (hops > 0 && hops < 4) top = Math.min(top, m.ball.y); } assert(hops >= 3, 'quiques ' + hops); assert(GROUND - top < 110); });
test('Vento: empurra a bola no alto, não a rasteira', () => { const go = (y: number) => { const m = open(); m.player.x = 60; m.powers.gain('player', 'wind'); run(m, 0, 32); Object.assign(m.ball, { x: 500, y, vx: 0, vy: 0, spin: 0 }); if (y < 400) m.ball.gravity = 0; run(m, 0, 40); return m.ball.x - 500; }; assert(go(250) > 25); assert(Math.abs(go(GROUND - 13)) < 1); });
test('Bumerangue: vai, volta e vai de novo', () => { const m = shoot('boomerang'); m.player.x = 60; const vx: number[] = []; for (let i = 0; i < 80; i++) { m.step({}); vx.push(m.ball.vx); } const back = vx.findIndex(v => v < -2); assert(vx[4] > 5 && back > 0 && vx.slice(back).some(v => v > 4)); });
test('Miragem: não muda a bola real e engana mais o rival lento', () => { const a = shoot('mirage'), b = shoot(); run(a, 0, 20); run(b, 0, 20); assert(Math.abs(a.ball.x - b.ball.x) < 1e-6 && Math.abs(a.ball.y - b.ball.y) < 1e-6);
  const fooled = (level: 'easy' | 'pro') => { let n = 0; for (let i = 0; i < 80; i++) { const m = shoot('mirage'), r = new Rival(LEVELS[level], i + 1); r.join(m, 'bot'); m.step({}); if ((r as any).fooled) n++; } return n; }; assert(fooled('easy') > fooled('pro') + 15); });
test('Trovão: para no ar e despenca', () => { const m = shoot('thunder'); const s = m.powers.flight!.start; while (m.powers.tick - s < THUNDER[0]) m.step({}); const { x, y } = m.ball; while (m.powers.tick - s < THUNDER[1] - 1) m.step({}); assert.equal(m.ball.x, x); assert.equal(m.ball.y, y); run(m, 0, 2); assert(m.ball.vy > 12); });
test('Serpente: faz zigue-zague', () => { const m = shoot('snake'); let turns = 0, last = 0; for (let i = 0; i < 60; i++) { m.step({}); const s = Math.sign(m.ball.vy); if (s && s !== last) { turns++; last = s; } } assert(turns >= 4, 'curvas ' + turns); });
test('Ímã: puxa a bola para o pé, só de perto', () => { const go = (d: number) => { const m = open(); m.player.x = 300; m.powers.gain('player', 'magnet'); run(m, 0, 32); Object.assign(m.ball, { x: m.player.x + 74 + d, y: GROUND - 13, vx: 0, vy: 0, spin: 0 }); run(m, 0, 25); return m.player.x + 74 + d - m.ball.x; }; assert(go(120) > 20); assert(Math.abs(go(320)) < 1); });
test('Gelo: só o rival escorrega', () => { const m = open(); m.powers.gain('bot', 'ice'); run(m, 0, 32); run(m, RIGHT, 7); assert(m.player.vx < 2.2, 'arranca devagar'); run(m, RIGHT, 40); run(m, 0, 5); assert(m.player.vx > 2.5, 'demora a parar'); const n = open(); n.powers.gain('player', 'ice'); run(n, 0, 32); run(n, RIGHT, 7); assert.equal(n.player.vx, 4.8); });
test('Redemoinho: some, ninguém toca e reaparece à frente', () => { const m = shoot('swirl'), s = m.powers.flight!.start; while (m.powers.tick - s < SWIRL[0]) m.step({}); const x = m.ball.x; assert(HIDDEN(m.powers.flight, m.powers.tick - s)); m.bot.x = x - 44; const ev = run(m, 0, 6); assert(!ev.some(e => e.type === 'body' || e.type === 'header')); m.bot.x = 1000; while (m.powers.tick - s < SWIRL[1]) m.step({}); assert(m.ball.x > x + 90); assert(m.ball.x < W - 70); });
test('Colosso: cresce 25%, com o pé no chão, e volta', () => { const m = open(); m.powers.gain('player', 'colossus'); run(m, 0, 50); assert.equal(m.player.size, 1.25); assert.equal(m.player.y + m.player.height, GROUND); run(m, 0, 320); assert.equal(m.player.size, 1); assert(Math.abs(m.player.height - 110) < 1e-9); });
test('todo efeito avisa antes: gol, barreira, vento, gelo, ímã e colosso esperam meio segundo', () => { for (const id of ['giant', 'fort', 'wall', 'wind', 'ice', 'magnet', 'colossus']) { const m = open(); m.powers.gain('player', id); assert.equal(m.powers.has('player', id), false, id); run(m, 0, 31); assert.equal(m.powers.has('player', id), true, id); } });
