// Goals of one match. Contracts of the night and the challenge of each rival use the same list.
import type { Diary } from '../meta/diary.ts';
export interface Goal { name: string; text: string; done(d: Diary): boolean; now?(d: Diary): [number, number]; hard?: boolean }
const win = (d: Diary) => d.result === 'win', n = (d: Diary, f: (g: Diary['goals'][0]) => boolean) => d.mine.filter(f).length, count = (all: number, f: (d: Diary) => number): Pick<Goal, 'done' | 'now'> => ({ done: d => f(d) >= all, now: d => [Math.min(all, f(d)), all] });
export const GOALS: Record<string, Goal> = {
  seco: { name: 'Sem poderes', text: 'Vença sem pegar poderes', done: d => win(d) && !d.powers.length },
  muralha: { name: 'Muralha', text: 'Sofra no máximo 1 gol e não perca', done: d => d.result !== 'loss' && d.score[1] <= 1 },
  quatro: { name: 'Artilheiro', text: 'Marque 4 gols', ...count(4, d => d.score[0]) },
  folga: { name: 'Com folga', text: 'Vença por 2 gols ou mais', done: d => d.score[0] - d.score[1] >= 2 },
  dois_poderes: { name: 'Colecionador', text: 'Pegue 2 poderes', ...count(2, d => d.powers.length) },
  cabeca: { name: 'De cabeça', text: 'Faça um gol de cabeça', ...count(1, d => n(d, g => g.how === 'cabeca')) },
  ar: { name: 'Sem encostar no chão', text: 'Faça um gol com chute no ar', ...count(1, d => n(d, g => g.air)) },
  primeira: { name: 'De primeira', text: 'Faça um gol chutando a bola que vem', ...count(1, d => n(d, g => g.first)) },
  defesas: { name: 'Goleiro', text: 'Salve 3 bolas que iam entrar', ...count(3, d => d.saves) },
  sem_sofrer: { name: 'Cadeado', text: 'Vença sem sofrer gol', done: d => win(d) && !d.score[1], hard: true },
  virada: { name: 'Virada', text: 'Vença depois de estar perdendo', done: d => win(d) && d.down > 0 },
  rapido: { name: 'Sem aquecer', text: 'Marque nos primeiros 15 segundos', ...count(1, d => n(d, g => g.clock <= 900)) },
  relampago: { name: 'Relâmpago', text: 'Vença com 20 segundos no relógio', done: d => win(d) && d.left >= 20, hard: true },
  cobertura: { name: 'Cobertura', text: 'Faça um gol passando a bola por cima do rival', ...count(1, d => n(d, g => g.lob)) },
  poder_gol: { name: 'Pé carregado', text: 'Faça um gol com chute de poder', ...count(1, d => n(d, g => !!g.power)) },
  tres_seguidos: { name: 'Trinca', text: 'Faça 3 gols seguidos', ...count(3, d => d.bestStreak) },
  altinha: { name: 'Altinha', text: 'Cabeceie 3 vezes sem a bola cair', ...count(3, d => d.bestHeadRun) },
  posse: { name: 'Dono da bola', text: 'Vença com 60% de posse', done: d => win(d) && d.hold >= 60 },
  longe: { name: 'Do meio da rua', text: 'Marque chutando do seu campo', ...count(1, d => n(d, g => g.far && g.how === 'pe')) },
  fim: { name: 'No apito', text: 'Marque nos últimos 20 segundos', ...count(1, d => n(d, g => g.timer <= 20)) },
  testada: { name: 'De testa', text: 'Faça um gol com o botão de cabecear', ...count(1, d => n(d, g => !!g.nod)) },
  peixinho: { name: 'Peixinho', text: 'Marque ou salve uma bola de peixinho', ...count(1, d => n(d, g => g.nod.startsWith('peixinho')) + d.diveSaves) },
  // Only for rivals.
  cinco: { name: 'Goleada', text: 'Marque 5 gols', ...count(5, d => d.score[0]), hard: true },
  folga3: { name: 'Descarrilou', text: 'Vença por 3 gols ou mais', done: d => d.score[0] - d.score[1] >= 3, hard: true },
  poucos_gols: { name: 'Maré baixa', text: 'Vença sofrendo no máximo 2 gols', done: d => win(d) && d.score[1] <= 2 },
  depois_defesa: { name: 'Troco', text: 'Salve um gol e marque em seguida', ...count(1, d => n(d, g => g.saved)) },
  sem_poder: { name: 'Silêncio', text: 'Vença sem que o rival pegue 2 poderes', done: d => win(d) && d.theirs < 2 },
  dois_poder_gol: { name: 'Brilho roubado', text: 'Pegue 2 poderes e vença', done: d => win(d) && d.powers.length >= 2 },
  vitoria_clara: { name: 'Meio-dia', text: 'Vença sofrendo no máximo 1 gol', done: d => win(d) && d.score[1] <= 1, hard: true },
};
export const CONTRACTS = Object.keys(GOALS).slice(0, 22);
// Three per night, never two hard ones together. They change after each match and never by reopening the screen.
export function offers(night: number, skip = ''): string[] {
  const out: string[] = []; let k = (night * 7919 + 17) % 9973; while (out.length < 3) { k = k * 16807 % 2147483647; const id = CONTRACTS[k % CONTRACTS.length]; if (!out.includes(id) && id !== skip && !(GOALS[id].hard && out.some(o => GOALS[o].hard))) out.push(id); } return out;
}
