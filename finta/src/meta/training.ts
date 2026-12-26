// Training: six short tasks in three skills, played by the match itself. Same step, body, ball and powers, no rival, no clock.
import { GOAL, GROUND, W, type Side } from '../sim/field.ts';
import type { Match, Scenario } from '../sim/match.ts';

const ITEM = { x: 560, y: 418, r: 24 }, SPOT = 345, HALF = 62;
interface Task { skill: number; say: string; keys?: string; how: string; again: string; player: number; ball: number; mark?: number; limit: number; keep?: boolean; serve?: number; goal?: boolean; spot?: boolean; power?: boolean; nod?: boolean }
export const SKILLS = ['Controle', 'Cabeceio', 'Poder'];
export const TASKS: Task[] = [
  { skill: 0, say: 'Leve a bola até a marca e pare ali', keys: 'move', how: 'A bola rola sozinha: solte antes de chegar.', again: 'Perto da marca, encoste de leve.', player: 200, ball: 300, mark: 640, limit: 1500 },
  { skill: 0, say: 'Pule por cima da bola e traga de volta', keys: 'jump', how: 'Para mudar o lado da bola, passe para o outro lado dela.', again: 'Pule por cima e empurre do outro lado.', player: 560, ball: 640, keep: true, mark: 340, limit: 1500 },
  { skill: 1, say: 'Faça um gol de cabeça', how: 'Fique na marca, meio passo atrás da bola. Ela cai quando você chegar.', again: 'Embaixo da bola ela sobe. Meio passo atrás ela vai para o gol.', player: 740, ball: 880, serve: 170, mark: 867, goal: true, limit: 600 },
  { skill: 1, say: 'Agora com força: use o botão de cabecear', keys: 'head', how: 'Aperte quando a bola chegar perto da testa. No ar também vale.', again: 'Espere a bola descer até a altura da testa.', player: 700, ball: 868, serve: 150, mark: 836, goal: true, nod: true, limit: 600 },
  { skill: 2, say: 'Chute a bola no símbolo', keys: 'kick', how: 'Bola na ponta do pé sobe. Bola embaixo do corpo sai rasteira.', again: 'Chute sem empurrar a bola para longe da marca.', player: 270, ball: SPOT, spot: true, limit: 600 },
  { skill: 2, say: 'Agora o gol com a bola de fogo', how: 'O próximo chute sai mais forte. No treino o poder espera você.', again: 'Chute de frente para o gol da direita.', player: 610, ball: 720, power: true, goal: true, limit: 600 },
];
export class Training implements Scenario {
  at = 0; note: { text: string; tone: '' | 'miss' | 'pass' } = { text: '', tone: '' }; done = false; still = 0; kicked = 0;
  private age = 0; private headed = 0; private nodded = false; private air = false; private busy = 0; private after = () => {};
  constructor(m: Match) { this.start(m); }
  get task() { return TASKS[this.at]; }
  get mark() { const t = this.task; return { x: t.spot ? SPOT : t.mark, half: t.spot ? 34 : t.goal ? 16 : HALF, goal: !!t.goal, hold: this.still / 24, pin: t.goal ? this.air : true, busy: this.busy > 0, spot: !!t.spot && !this.kicked }; }
  private start(m: Match, next = false) {
    const t = this.task, P = m.powers; this.age = this.still = this.kicked = this.headed = 0; this.nodded = false; this.busy = 0; this.air = !!t.serve; this.note = { text: t.say, tone: '' };
    m.phase = 'play'; P.reset(); P.next = Infinity;
    if (!(next && t.keep)) {
      m.place(); m.player.x = t.player - m.player.width / 2; Object.assign(m.ball, { x: t.ball, y: t.serve || GROUND - m.ball.radius, vx: 0, vy: 0 });
    }
    if (t.spot) P.item = { type: 'fire', ...ITEM, ready: P.tick, end: P.tick + 540 };
    if (t.power) P.buffs.player = { type: 'fire', target: 'player', start: P.tick, end: P.tick + 300, hits: 2 };
  }
  private later(steps: number, run: () => void) { this.busy = steps; this.after = run; }
  private retry(m: Match, why?: string) { this.note = { text: why || this.task.again, tone: 'miss' }; m.emit('miss', 'player', 0, 0); this.later(66, () => this.start(m)); }
  private pass(m: Match) {
    const last = this.at === TASKS.length - 1; this.note = { text: last ? 'Treino completo' : 'Boa!', tone: 'pass' }; m.emit(last ? 'level' : 'pass', 'player', 0, 0);
    this.later(60, () => { if (last) { this.done = true; m.finish(); } else { this.at++; this.start(m, true); } });
  }
  tick() { if (this.busy > 0 && --this.busy === 0) this.after(); }
  step(m: Match) {
    const { ball: b, player: p, bot } = m, t = this.task, P = m.powers;
    // Nobody else is on the pitch: the unseen rival stands on the target, so the camera never leaves it out.
    bot.x = (t.goal ? W - GOAL / 2 : t.spot ? ITEM.x : t.mark!) - bot.width / 2; P.next = Infinity; if (P.item) P.item.end = P.tick + 540;
    if (this.busy) return; if (m.events.some(e => e.type === 'testada' && e.side === 'player')) this.nodded = true;
    this.age++;
    if (this.air) { Object.assign(b, { x: t.ball, y: t.serve, vx: 0, vy: 0 }); if (this.age > 30 && Math.abs(p.x + p.width / 2 - t.mark!) < 60) { this.air = false; this.age = 0; } return; }
    if (P.buffs.player && t.power) P.buffs.player.end = P.tick + 300;
    const low = b.y > GROUND - b.radius - 12, slow = Math.abs(b.vx) < 1.2;
    if (t.mark !== undefined && !t.goal) {
      this.still = low && slow && Math.abs(b.x - t.mark) < HALF ? this.still + 1 : Math.max(0, this.still - 2);
      if (this.still >= 24) return this.pass(m); if (this.age > t.limit) this.retry(m); return;
    }
    if (t.spot && P.buffs.player) return this.pass(m);
    const spent = this.kicked > 0 && this.age - this.kicked > 110, rests = low && Math.abs(b.vy) < 1 && slow && this.age > 120;
    if (t.spot ? spent || Math.abs(b.x - SPOT) > 60 && !this.kicked : t.power ? spent && slow : rests || this.age > t.limit) this.retry(m);
  }
  touch(_m: Match, _s: Side, how: string) { if (how === 'head') this.headed = this.age || 1; if (how === 'kick') { this.kicked = this.age || 1; this.headed = 0; } }
  goal(m: Match, scorer: Side) {
    if (this.busy) return true;
    const t = this.task, hot = m.powers.flight?.side === 'player', good = scorer === 'player' && t.goal && (t.power ? hot : this.headed > 0 && this.age - this.headed < 110 && (!t.nod || this.nodded));
    m.phase = 'goal'; m.wait = 1e9;
    if (good) { m.player.celebrate = 60; m.emit('goal', 'player', m.ball.x, m.ball.y, 1); this.pass(m); }
    else this.retry(m, scorer === 'bot' ? 'Seu gol é o da esquerda. Ataque o da direita.' : t.nod ? 'Entrou sem o botão. Tente outra vez.' : t.serve ? 'Esse não foi de cabeça. Tente outra vez.' : t.power ? 'Entrou sem o poder. Chute de novo.' : undefined);
    return true;
  }
}
