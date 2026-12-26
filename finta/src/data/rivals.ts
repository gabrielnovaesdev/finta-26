// Rivals as data: look, style and place. A style bends the level the player chose, so Hard stays harder than Normal.
import { DEUS, type Look } from './kit.ts';
import type { Level } from './levels.ts';

export interface RivalInfo {
  id: string; name: string; chapter: number; boss?: boolean; arena: string; strong: string; weak: string; tip: string; look: Look; alt: number;
  style(l: Level): Partial<Level>;
}
const look = (o: Partial<Look>): Look => ({ body: 0, skin: 0, gaze: 0, shorts: 0, hair: 0, hairColor: '#161d27', eyes: 0, mouth: 4, clothes: 1, shoes: 0, hat: 0, ...o } as Look);
export const RIVALS: RivalInfo[] = [
  { id: 'farol', name: 'FAROL', chapter: 2, boss: true, arena: 'luzes', strong: 'Fecha o chão', weak: 'Quase não cabeceia', tip: 'Jogue por cima dele', alt: 4,
    style: l => ({ block: Math.max(l.block, .8), header: l.header * .55 }), look: look({ skin: 5, hair: 4, gaze: 7, hat: 1, clothes: 6, shorts: 1, shoes: 6 }) },
  { id: 'bigorna', name: 'BIGORNA', chapter: 3, boss: true, arena: 'porto', strong: 'Ataca sem parar', weak: 'Volta devagar', tip: 'Roube a bola e puxe o contra-ataque', alt: 9,
    style: l => ({ hold: .44, block: l.block * .4, timing: Math.min(1, l.timing + .06), pace: { recover: .72, defend: .78, shadow: .82, evade: .8 } }), look: look({ skin: 4, gaze: 3, mouth: 5, clothes: 11, shorts: 10, shoes: 11 }) },
  { id: 'mare', name: 'MARÉ', chapter: 4, boss: true, arena: 'costa', strong: 'Domina a bola alta', weak: 'Pula em qualquer chute perto dela', tip: 'Chute no vazio e passe por baixo', alt: 2,
    style: l => ({ header: Math.min(1, l.header + .3), horizon: l.horizon + 14, bite: .9, pace: { attack: .8 } }), look: look({ skin: 6, hair: 9, hairColor: '#e6cf94', gaze: 1, mouth: 2, clothes: 7, shorts: 2, shoes: 12 }) },
  { id: 'eclipse', name: 'ECLIPSE', chapter: 8, boss: true, arena: 'luzes', strong: 'Sem ponto fraco', weak: '', tip: 'Vença no Profissional para abrir DEUS', alt: 3,
    style: () => ({}), look: look({ skin: 6, ...DEUS, hairColor: '#fff4c4' }) },
];
export const rivalOf = (id: string) => RIVALS.find(r => r.id === id) ?? RIVALS[0];
