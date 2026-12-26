// Runs one skill on top of the match: same step, ball, body and powers. It places the ball, watches and counts.
import { BAR, GOAL, GROUND, W, freeStep, type Ball, type Side } from '../sim/field.ts';
import type { Match, Scenario } from '../sim/match.ts';
import type { Shot, Skill, Stage, Target } from '../data/desafios.ts';

const FREE = 1e9;
export class SkillRun implements Scenario {
  readonly skill: Skill; at = 0; done = false; clock = 0; count = 0; missed = 0; stars = 0; fails = 0; note: { text: string; tone: '' | 'miss' | 'pass' } = { text: '', tone: '' };
  private hit = new Set<number>(); private idle = 0; private busy = 0; private after = () => {}; private last: { how: string; deck: boolean; bounce: number; high: boolean; flight: string; nod: string } | null = null; private headAt = -99; private kicks = 0; private shotAt = 60; private flying = false; private tick0 = 0; private vy = 0;
  constructor(m: Match, skill: Skill) { this.skill = skill; this.restart(m); }
  get stage(): Stage { return this.skill.stages[this.at]; }
  get left() { return Math.max(0, this.skill.time - this.clock / 60); }
  get progress(): [number, number] { const s = this.stage; return s.do === 'alvos' ? [this.hit.size, s.targets.length] : s.do === 'altinha' || s.do === 'gol' ? [this.count, s.n] : s.do === 'defesa' ? [this.count, s.shots.length] : s.do === 'poder' ? [this.count, s.items.length] : [0, 1]; }
  where(t: Target) { const a = this.tick0 * (t.w ?? 0); return { x: t.x + (t.dx ?? 0) * Math.sin(a), y: t.y + (t.dy ?? 0) * Math.sin(a), r: t.r }; }
  // What the screen draws: targets still open, the next one brighter when order matters.
  get marks() { const s = this.stage; if (s.do !== 'alvos') return []; const free = this.skill.id === 't4' || s.targets.length < 2, next = s.targets.findIndex((_, i) => !this.hit.has(i)); return s.targets.map((t, i) => ({ ...this.where(t), hit: this.hit.has(i), on: free || i === next })); }
  get finish() { const s = this.stage; return s.do === 'travessia' ? s.to : 0; }
  get warn() { const s = this.stage; return s.do === 'defesa' && !this.flying && this.count + this.missed < s.shots.length && this.shotAt < 40 ? s.shots[this.count + this.missed] : null; }
  restart(m: Match) { this.at = this.clock = this.count = this.missed = this.tick0 = 0; this.done = false; this.hit.clear(); this.note = { text: this.skill.say, tone: '' }; const f = this.skill.foe; if (f) { m.score.player = f.score[0]; m.score.bot = f.score[1]; } m.place(); if (!f) m.player.x = (this.skill.me ?? 230) - m.player.width / 2; m.phase = 'play'; this.serve(m); }
  private serve(m: Match) {
    const s = this.stage, P = m.powers, b = m.ball, [x, y] = this.skill.ball ?? [330, GROUND - b.radius]; P.reset(); P.next = FREE; this.idle = 0; this.last = null; this.kicks = 0; this.flying = false; if (s.do === 'altinha') this.count = 0;
    const top = s.do === 'altinha'; if (!this.skill.foe) Object.assign(b, { x: top ? Math.max(260, Math.min(860, m.player.x + m.player.width / 2 + 6)) : x, y: top ? 90 : y, vx: 0, vy: 0, spin: 0 }); else Object.assign(b, { x: W / 2, y: 100, vx: 0, vy: 0, spin: 0 });
    if (s.do === 'defesa') { Object.assign(b, { x: 960, y: 420, vx: 0, vy: 0 }); this.shotAt = s.gap; }
    if (s.do === 'poder') { const [type, ix, iy] = s.items[this.count]; P.item = { type, x: ix, y: iy, r: 24, ready: P.tick, end: P.tick + FREE }; }
    if (this.skill.toss) [b.vx, b.vy] = this.skill.toss;
    this.arm(m);
  }
  // Powers given by the skill never run out while it lasts.
  private arm(m: Match) {
    const s = this.stage, P = m.powers; P.next = FREE; if (s.do === 'gol' && s.wall && !P.buffs.bot) P.buffs.bot = { type: 'wall', target: 'bot', start: P.tick, end: P.tick + FREE, hits: 2 };
    if (s.do === 'gol' && s.flight && !P.buffs.player && !P.flight) P.buffs.player = { type: s.flight, target: 'player', start: P.tick, end: P.tick + FREE, hits: 2 };
    if (s.do === 'alvos' && s.buff && P.flight?.type !== s.buff) { P.buffs.player = { type: s.buff, target: 'player', start: P.tick, end: P.tick + FREE, hits: 2 }; P.flight = { side: 'player', type: s.buff, start: P.tick, end: P.tick + FREE }; }
  }
  private say(text: string, tone: '' | 'miss' | 'pass' = '') { this.note = { text, tone }; }
  private wait(n: number, run: () => void) { this.busy = n; this.after = run; }
  private next(m: Match) {
    if (this.at < this.skill.stages.length - 1) { this.at++; this.count = 0; this.hit.clear(); m.emit('pass', 'player', 0, 0); this.say(this.skill.say, 'pass'); this.serve(m); return; }
    const [a, b] = this.skill.pace, v = this.stage.do === 'defesa' ? this.missed : this.clock / 60; this.stars = v <= a ? 3 : v <= b ? 2 : 1; this.done = true; this.say('Boa!', 'pass'); m.emit('level', 'player', 0, 0); this.wait(70, () => m.finish());
  }
  private lose(m: Match, why: string) { this.fails++; this.say(why, 'miss'); m.emit('miss', 'player', 0, 0); this.wait(75, () => this.restart(m)); }
  // Finds the lift that takes the ball to a height at the goal line.
  private aim(m: Match, q: Shot) { let lo = -12, hi = 6; for (let i = 0; i < 18; i++) { const vy = (lo + hi) / 2, hot = q.type === 'fire', b: Ball = { ...m.ball, vx: q.vx * (hot ? 1.38 : 1), vy: vy * (hot ? .86 : 1), spin: 0 }; for (let k = 0; k < 200 && b.x > GOAL; k++) freeStep(b, null, 0); if (b.y > q.y) hi = vy; else lo = vy; } return (lo + hi) / 2; }
  private fire(m: Match, q: Shot) { const b = m.ball, P = m.powers; b.vx = q.vx; b.vy = this.aim(m, q); b.spin = 0; this.flying = true; this.idle = 0; if (q.type) { P.buffs.bot = { type: q.type, target: 'bot', start: P.tick, end: P.tick + 300, hits: 2 }; P.shoot('bot', b); } m.emit('hit', 'bot', b.x, b.y, 1); }
  tick(m: Match) { if (this.busy > 0) { if (--this.busy === 0) this.after(); return; } if (this.done || m.phase !== 'play') return; const g = this.stage; if (!this.skill.foe) m.bot.x = (g.do === 'alvos' ? this.where(g.targets[Math.min(this.hit.size, g.targets.length - 1)]).x : g.do === 'gol' ? W - GOAL / 2 : g.do === 'defesa' ? 940 : g.do === 'travessia' ? g.to : g.do === 'poder' ? g.items[Math.min(this.count, g.items.length - 1)][1] : m.player.x + 200) - m.bot.width / 2; this.clock++; this.tick0++; m.timer = Math.max(2, Math.ceil(this.left)); if (this.left <= 0) this.lose(m, 'Tempo esgotado. De novo!'); }
  touch(m: Match, side: Side, how: string) {
    if (side !== 'player' || this.busy || this.done) return; const s = this.stage, P = m.powers, now = m.now; this.idle = 0;
    this.last = { how, deck: false, bounce: 0, high: !!m.player.platform, flight: how === 'kick' ? P.buffs.player?.type ?? '' : '', nod: '' };
    if (how === 'kick') { this.kicks++; if (s.do === 'poder' && s.oneKick && this.kicks > 1) { this.say('Um chute por vez', 'miss'); this.wait(45, () => { this.say(this.skill.say); this.serve(m); }); } }
    if (s.do === 'altinha' && how === 'head') { if (now - this.headAt > 10) { this.count++; m.emit('tick', null, 0, 0); if (this.count >= s.n) this.next(m); } this.headAt = now; }
    if (s.do === 'defesa' && this.flying) { this.flying = false; this.count++; m.emit('pass', 'player', m.ball.x, m.ball.y); this.turn(m); }
  }
  private turn(m: Match) { const s = this.stage; if (s.do !== 'defesa') return; if (this.count + this.missed >= s.shots.length) { if (this.count < Math.ceil(s.shots.length * .6)) this.lose(m, 'Passaram muitas. De novo!'); else this.next(m); return; } this.wait(50, () => this.serve(m)); }
  step(m: Match) {
    if (this.busy || this.done) return; const s = this.stage, b = m.ball, ground = b.y + b.radius >= GROUND - .6; this.arm(m);
    for (const e of m.events) { if (e.type === 'testada' && e.side === 'player' && this.last) this.last.nod = e.what ?? 'pe'; if (e.type === 'deck' && this.last) this.last.deck = true; if (e.type === 'power' && s.do === 'poder' && e.side === 'player') { this.count++; if (this.count >= s.items.length) return this.next(m); m.emit('pass', 'player', b.x, b.y); return this.serve(m); } }
    if (ground && this.vy > 1.2 && this.last) this.last.bounce++; this.vy = b.vy;
    if (s.do === 'alvos') {
      const free = this.skill.id === 't4'; for (const [i, t] of s.targets.entries()) { if (this.hit.has(i) || !free && s.targets.findIndex((_, k) => !this.hit.has(k)) !== i) continue; const p = this.where(t); if (Math.hypot(b.x - p.x, b.y - p.y) > p.r + b.radius * .5 || !this.last) continue; if (s.via === 'cabeca' && this.last.how !== 'head' || s.via === 'quique' && !this.last.bounce) continue; this.hit.add(i); m.emit('pass', 'player', p.x, p.y); if (this.hit.size === s.targets.length) return this.next(m); }
    }
    if (s.do === 'altinha' && ground) { this.serve(m); if (this.skill.stages.length < 2) this.say(this.skill.how); return; }
    if (s.do === 'travessia') { if (ground) { this.say('Caiu. De novo!', 'miss'); return this.wait(40, () => { this.say(this.skill.say); m.player.x = (this.skill.me ?? 230) - m.player.width / 2; this.serve(m); }); } if (b.x >= s.to) return this.next(m); }
    if (s.do === 'defesa') { if (this.flying) { if (++this.idle > 240) { this.flying = false; this.count++; this.turn(m); } } else { Object.assign(b, { x: 960, y: 420, vx: 0, vy: 0, spin: 0 }); if (--this.shotAt <= 0) this.fire(m, s.shots[this.count + this.missed]); } return; }
    if (this.skill.foe) return;
    if (s.do === 'gol' && s.via === 'alto' && ground && !this.last && ++this.idle > 50) return this.serve(m);
    if (this.skill.toss && !this.last && b.x > W - GOAL - 120 && ++this.idle > 30) return this.serve(m); // a cross nobody met
    // The ball comes back when nobody can use it any more.
    const slow = Math.hypot(b.vx, b.vy) < .5 && ground, gone = b.x < GOAL + 6 || b.x > W - GOAL - 6; if (this.last && (++this.idle > 190 || gone && this.idle > 70 || slow && this.idle > 60)) { const [x] = this.skill.ball ?? [330]; if (Math.abs(b.x - x) > 40 || gone || b.y < GROUND - 60) this.serve(m); else this.idle = 0; }
  }
  goal(m: Match, scorer: Side) {
    if (this.busy || this.done) { m.place(); return true; } const s = this.stage;
    if (s.do === 'defesa') { if (this.flying) { this.flying = false; this.missed++; m.emit('goal', 'bot', m.ball.x, m.ball.y); Object.assign(m.ball, { x: 960, y: 420, vx: 0, vy: 0 }); this.turn(m); } return true; }
    if (s.do !== 'gol' || scorer !== 'player') { if (this.skill.foe && scorer === 'bot') this.lose(m, 'Tomou gol. De novo!'); else this.serve(m); return true; }
    const l = this.last, ok = !s.via && !s.flight || !!l && (s.via === 'cabeca' ? l.how === 'head' : s.via === 'alto' ? l.high && l.how === 'kick' : s.via === 'metal' ? l.deck : s.via === 'testada' ? !!l.nod : s.via === 'ar' || s.via === 'peixinho' ? l.nod.startsWith(s.via) : s.via === 'chao' ? l.nod.endsWith('_chao') : l.flight === s.flight);
    if (!ok) { this.say(s.via === 'cabeca' ? 'Esse não foi de cabeça' : s.via === 'alto' ? 'Chute de cima da plataforma' : s.via === 'metal' ? 'Falta tocar na plataforma' : s.via === 'testada' ? 'Use o botão de cabecear' : s.via === 'ar' ? 'Cabeceie com os pés fora do chão' : s.via === 'peixinho' ? 'Esse não foi de peixinho' : s.via === 'chao' ? 'A bola precisa sair para baixo' : 'Sem o poder não vale', 'miss'); m.emit('miss', 'player', 0, 0); this.wait(45, () => { this.say(this.skill.say); this.serve(m); }); return true; }
    this.count++; m.emit('goal', 'player', m.ball.x, m.ball.y); if (this.skill.foe) m.score.player++; if (this.count >= s.n) this.next(m); else { m.powers.reset(); this.wait(24, () => { const x = m.player.x; m.place(); if (!this.skill.foe) m.player.x = x; this.serve(m); }); } return true;
  }
}
void BAR;
