// Eight ways to bend a match. They combine freely and are only data: the rules of the match read the numbers.
import type { Rules } from '../sim/match.ts';
export interface Mod { id: string; name: string; text: string; rules?: Partial<Rules>; goals?: number; plain?: boolean; deck?: string[] }
export const MODS: Mod[] = [
  { id: 'ouro', name: 'Gol de ouro', text: 'O primeiro gol vence', goals: 1 },
  { id: 'cabeca', name: 'Só de cabeça', text: 'Gol com o pé não vale', rules: { headOnly: true } },
  { id: 'duas', name: 'Duas bolas', text: 'Duas bolas em campo', rules: { twin: true } },
  { id: 'pequeno', name: 'Gol pequeno', text: 'Travessão baixo o jogo todo', rules: { bar: 132 } },
  { id: 'gigante', name: 'Bola gigante', text: 'A bola tem o dobro do tamanho', rules: { ballSize: 2 } },
  { id: 'lua', name: 'Lua', text: 'A bola flutua para todos', rules: { gravity: .55 } },
  { id: 'festa', name: 'Festa de poderes', text: 'Poderes a toda hora, e basta a bola encostar neles', rules: { powerFirst: 45, powerEvery: 120, loose: true } },
  { id: 'classico', name: 'Clássico', text: 'Sem poderes e sem regra de arena', plain: true, deck: [] },
];
export const modOf = (id: string) => MODS.find(m => m.id === id);
// Two that ask for opposite things never go together.
export const clash = (a: string, b: string) => [['festa', 'classico'], ['pequeno', 'gigante']].some(([x, y]) => a === x && b === y || a === y && b === x);
