// The first match teaches itself: walk, kick, jump, score. One thing at a time, on the real pitch, with the clock stopped.
// PIPOCA waits beside your own goal until the first goal, then plays.
import { GOAL, GROUND, W, type Side } from '../sim/field.ts';
import type { Brain, Match, Scenario } from '../sim/match.ts';
export type Lesson = 'andar' | 'chutar' | 'pular' | 'gol' | 'jogo' | 'poder' | 'cabecear' | '';
export const SAY: Record<Exclude<Lesson, ''>, [string, string]> = {
  andar: ['Vá até a bola', 'Encostar já empurra.'], chutar: ['Chute!', 'Bola na ponta do pé sobe. Embaixo do corpo sai rasteira.'], pular: ['Pule', 'Segure para subir mais. De cabeça também vale.'], cabecear: ['Cabeceie', 'Bola na altura da testa sai forte. Correndo atrás de bola baixa vira peixinho.'],
  gol: ['Agora o gol: é o da direita', 'O gol é seu. PIPOCA só olha.'], jogo: ['Gol! Agora ele joga', 'Cinco gols vencem. Senão, vale o placar quando o tempo acabar.'], poder: ['Um poder!', 'Chute a bola no símbolo para pegar.'],
};
export class First implements Scenario {
  now: Lesson = 'andar'; steps = 0; goalAt = 0; private mind: Brain | undefined; private until = 0; private hold = 0; private told = false; private left = new Set<Lesson>(['chutar', 'pular', 'cabecear']);
  constructor(m: Match) { this.mind = m.brains.bot; delete m.brains.bot; }
  get open() { return !this.goalAt; }
  tick(m: Match) {
    if (this.open) { m.bot.x = 24; m.bot.vx = 0; m.bot.facing = 1; if (m.phase === 'play') { this.steps++; m.clock = 0; m.powers.next = m.powers.tick + 420; } return; }
    for (const e of m.events) if (e.side === 'player') { const did = e.type === 'swing' ? 'chutar' : e.type === 'jump' ? 'pular' : e.type === 'nod' ? 'cabecear' : ''; if (did && this.left.delete(did) && this.now === did) this.until = m.now + 20; }
    // Who scored by walking alone still learns the other two buttons, with the match running.
    if (this.until && m.now > this.until) { const [next = ''] = this.left; this.now = next; this.until = next ? m.now + 1200 : 0; if (this.now === next && next) this.left.delete(next); }
    if (!this.told && m.powers.item && m.phase === 'play') { this.told = true; this.now = 'poder'; this.until = m.now + 400; }
  }
  step(m: Match) {
    if (!this.open) return; const b = m.ball, p = m.player, gap = Math.abs(b.x - p.x - p.width / 2);
    if (this.now === 'andar' && gap < 74 && b.y > p.y) this.go('chutar'); else if (this.now === 'pular' && m.events.some(e => e.type === 'jump' && e.side === 'player')) { this.left.delete('pular'); this.go('gol'); }
    // A ball asleep in a corner comes back to the middle.
    this.hold = Math.abs(b.vx) + Math.abs(b.vy) < .6 && b.y > GROUND - b.radius - 4 && (b.x < GOAL + 90 || b.x > W - GOAL - 60) ? this.hold + 1 : 0; if (this.hold > 90) { this.hold = 0; Object.assign(b, { x: W / 2, y: 120, vx: 0, vy: 0 }); }
  }
  private go(l: Lesson) { this.now = l; }
  touch(_m: Match, s: Side, how: string) { if (s === 'player' && how === 'kick' && (this.now === 'chutar' || this.now === 'andar')) { this.left.delete('chutar'); this.go('pular'); } }
  goal(m: Match, scorer: Side) {
    if (!this.open) return false; if (scorer === 'bot') { m.place(); return true; }
    this.goalAt = this.steps; this.now = 'jogo'; this.until = m.now + 420; if (this.mind) { m.brains.bot = this.mind; this.mind.reset(); } return false;
  }
}
