// Arenas as data: floor, platforms and the one rule of each place. The scenery lives in render/lugares.ts.
import { W, type Platform } from '../sim/field.ts';
// A wave comes in turns: some calm, a warning, then a few seconds of wind or of light gravity.
export interface Wave { kind: 'vento' | 'lua'; first: number; every: number; warn: number; last: number; power: number }
export interface Line { x0: number; x1: number; y: number; drag: number } // a clothesline: it slows the ball that crosses it
export interface PlaceRule { surface?: string; gravity?: number; platforms?: Platform[]; wave?: Wave; line?: Line; fence?: number }
export interface ArenaInfo { id: string; name: string; rule: string; own: PlaceRule; chapter: number; prize?: string }
export const ARENAS: ArenaInfo[] = [
  { id: 'terrao', name: 'Terrão da Vila', chapter: 1, rule: 'A terra segura mais a bola', own: { surface: 'terra' } },
  { id: 'luzes', name: 'Luzes da Cidade', chapter: 2, rule: '', own: {} },
  { id: 'porto', name: 'Porto Rubro', chapter: 3, rule: 'Duas plataformas fixas', own: { platforms: [{ x: 150, y: 330, width: 160, height: 14 }, { x: W - 310, y: 330, width: 160, height: 14 }] } },
  { id: 'costa', name: 'Costa Solar', chapter: 4, rule: 'Duas plataformas móveis', own: { platforms: [{ x: 300, y: 320, width: 140, height: 14, vx: 2, minX: 200, maxX: 500 }, { x: 700, y: 320, width: 140, height: 14, vx: -2, minX: 600, maxX: 900 }] } },
  { id: 'laje', name: 'Laje 26', chapter: 5, rule: 'As grades devolvem a bola e o varal freia', own: { surface: 'concreto', fence: .98, line: { x0: 380, x1: 740, y: 236, drag: .58 } } },
  { id: 'estacao', name: 'Estação Fantasma', chapter: 6, rule: 'O trem passa com aviso e o vento empurra a bola', own: { wave: { kind: 'vento', first: 600, every: 900, warn: 120, last: 170, power: .046 } } },
  { id: 'serra', name: 'Serra do Vento', chapter: 7, rule: 'Ar leve: a bola cai mais devagar', own: { surface: 'grama', gravity: .8 } },
  { id: 'templo', name: 'Templo do Eclipse', chapter: 8, rule: 'Pulsos curtos de gravidade lunar, com aviso', own: { wave: { kind: 'lua', first: 540, every: 840, warn: 120, last: 210, power: .45 } } },
  { id: 'avenida', name: 'Avenida do Carnaval', chapter: 0, rule: '', own: {}, prize: 'album' },
  { id: 'coroa', name: 'Coroa Solar', chapter: 0, rule: '', own: {}, prize: 'deus' },
  { id: 'abissal', name: 'Aquário Real', chapter: 0, rule: 'Debaixo d’água a bola sobe fácil e volta devagar', own: { gravity: .8 }, prize: 'liga' },
];
// The light of the showroom when the talk is about a place.
export const TINT: Record<string, string> = { terrao: '#d9652a', luzes: '#2f6bff', porto: '#e0483a', costa: '#ff6f61', laje: '#2f9be0', estacao: '#1fa08a', serra: '#4a8fe0', templo: '#7a3fe0', avenida: '#ff3d8b', coroa: '#f0a020', abissal: '#14a0a8' };
export const arenaOf = (id: string) => ARENAS.find(a => a.id === id) ?? ARENAS[1];
