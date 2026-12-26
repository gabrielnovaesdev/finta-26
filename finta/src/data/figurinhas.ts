// The album: 60 stickers in ten pages. Each one has a single, known way to be earned; there is no luck and nothing repeats.
import { ALL_POWERS, POWERS } from './powers.ts';
import { ARENAS } from './arenas.ts';
import { CHAPTERS, bossOf, inChapter, rivalOf } from './rivals.ts';
import type { Save } from '../meta/save.ts';
export interface Sticker { id: string; page: number; name: string; how: string; kind: 'rival' | 'arena' | 'poder' | 'feito'; have(s: Save): boolean }
export const PAGES = [...Array.from({ length: CHAPTERS }, (_, i) => ARENAS.find(a => a.chapter === i + 1)!.name), 'Poderes', 'Raridades'];
const total = (s: Save) => Object.values(s.titles).reduce((a, b) => a + b, 0);
export const STICKERS: Sticker[] = [
  ...Array.from({ length: CHAPTERS }, (_, i) => i + 1).flatMap(c => [...inChapter(c).map((r): Sticker => ({ id: 'r:' + r.id, page: c - 1, name: r.name, how: 'Vença na carreira', kind: 'rival', have: s => !!s.stars[r.id] })), (a => ({ id: 'a:' + a.id, page: c - 1, name: a.name, how: 'Vença uma partida aqui', kind: 'arena', have: (s: Save) => !!s.count['arena:' + a.id] } as Sticker))(ARENAS.find(a => a.chapter === c)!)]),
  ...ALL_POWERS.map((p): Sticker => ({ id: 'p:' + p, page: 8, name: POWERS[p].name, how: 'Use em uma partida', kind: 'poder', have: s => !!s.count['usou:' + p] })),
  ...(['luanova', 'sombra'] as const).map((id): Sticker => ({ id: 'r:' + id, page: 9, name: rivalOf(id).name, how: 'Vença fora do mapa', kind: 'rival', have: s => !!s.stars[id] })),
  { id: 'f:taca', page: 9, name: 'A taça', how: 'Vença uma copa', kind: 'feito', have: s => total(s) > 0 },
  { id: 'f:semana', page: 9, name: 'Taça da semana', how: 'Vença uma Copa da semana', kind: 'feito', have: s => !!s.count.copaSemana },
  { id: 'f:dois', page: 9, name: 'Jogo de dois', how: 'Jogue 1 contra 1 com alguém', kind: 'feito', have: s => !!s.count['modo:versus'] },
  { id: 'f:folego', page: 9, name: 'Fôlego', how: 'Passe por 5 rivais na Sobrevivência', kind: 'feito', have: s => (s.count.sobrevive ?? 0) >= 5 },
  { id: 'f:dia', page: 9, name: 'Hoje', how: 'Cumpra um desafio do dia', kind: 'feito', have: s => s.daily.done > 0 },
  { id: 'f:mestre', page: 9, name: 'Mestre', how: 'Cumpra 10 desafios de habilidade', kind: 'feito', have: s => Object.values(s.skill).filter(n => n > 0).length >= 10 },
];
void bossOf;
