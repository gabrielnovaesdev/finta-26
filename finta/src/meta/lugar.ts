// Where a match can be played: the open places of the game and the arenas made by the player.
import { ARENAS, arenaOf } from '../data/arenas.ts';
import { clean, type Own } from '../data/minhas.ts';
import type { Setup } from '../ai/build.ts';
import { placeOpen } from './closet.ts';
import { store } from './save.ts';
export const mine = (): Own[] => store.data.arenas.map(clean).filter(x => !!x);
export const placed = (id: string): Pick<Setup, 'arena' | 'place'> => { const o = id.startsWith('minha:') ? mine()[Number(id.slice(6))] : null; return o ? { arena: o.base, place: o } : { arena: arenaOf(id).id, place: undefined }; };
export const places = (): [string, string][] => [...ARENAS.filter(a => placeOpen(a)).map(a => [a.id, a.name] as [string, string]), ...mine().map((o, i) => ['minha:' + i, o.name] as [string, string])];
export const placeName = (s: Pick<Setup, 'arena' | 'place'>) => s.place?.name ?? arenaOf(s.arena).name;
export const placeRule = (s: Pick<Setup, 'arena' | 'place'>) => s.place ? { '': '', vento: 'O vento vai empurrar a bola', lua: 'A gravidade vai cair' }[s.place.wave] : arenaOf(s.arena).rule;
