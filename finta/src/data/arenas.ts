// Arenas as data: platforms, theme and own rule.
import { W, type Platform } from '../sim/field.ts';
export interface ArenaInfo { id: string; name: string; platforms: Platform[]; rule: string }
export const ARENAS: ArenaInfo[] = [
  { id: 'luzes', name: 'Luzes da Cidade', platforms: [], rule: '' },
  { id: 'porto', name: 'Porto Rubro', platforms: [{ x: 150, y: 330, width: 160, height: 14 }, { x: W - 310, y: 330, width: 160, height: 14 }], rule: 'Duas plataformas fixas' },
  { id: 'costa', name: 'Costa Solar', platforms: [{ x: 300, y: 320, width: 140, height: 14, vx: 2, minX: 200, maxX: 500 }, { x: 700, y: 320, width: 140, height: 14, vx: -2, minX: 600, maxX: 900 }], rule: 'Duas plataformas móveis' },
];
export const arenaOf = (id: string) => ARENAS.find(a => a.id === id) ?? ARENAS[0];
