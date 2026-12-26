// The wardrobe: 26 categories as data. Numbers up to the old count are the ones of the published game and never change.
// Rarity and price never enter the simulation.
import { DEUS, boots, irisTone, palette, shortsTone, tones, type Look } from './kit.ts';

export const GRADES = ['Comum', 'Incomum', 'Rara', 'Épica', 'Lendária', 'Mítica', 'Imortal', 'DEUS'];
export const GEMS = ['#c4d1dc', '#76e5aa', '#66bbff', '#c09aff', '#ffcb51', '#ff7898', '#68fff6', '#ffe9a3'];
export const PRICES = [60, 60, 150, 350, 700];
// How a piece opens: 'inicio' from the start, 'loja' for tokens, 'feito' for an achievement, or the collection's own way.
export interface SetInfo { id: string; name: string; how: string }
export const SETS: Record<string, SetInfo> = Object.fromEntries(([
  ['varzea', 'Várzea Raiz', 'cap:1'], ['neon', 'Neon Urbano', 'cap:2'], ['ferrugem', 'Ferrugem', 'cap:3'], ['maresia', 'Maresia', 'cap:4'], ['laje', 'Laje', 'cap:5'], ['estacao', 'Última Estação', 'cap:6'], ['altitude', 'Altitude', 'cap:7'], ['penumbra', 'Penumbra', 'cap:8'],
  ['folclore', 'Folclore', 'conq'], ['retro', 'Retrô 70', 'nivel:25'], ['carnaval', 'Carnaval', 'album'], ['campeao', 'Campeão', 'copa'], ['sol', 'DEUS Eclipse Solar', 'deus'], ['lua', 'DEUS Lua Nova', 'lua'], ['abissal', 'Abissal', 'liga'],
] as const).map(([id, name, how]) => [id, { id, name, how }]));
export interface Item { cat: string; n: number; name: string; grade: number; set?: string; how: string }
export interface Category { id: string; label: string; group: string; none: string | null; view: 'corpo' | 'rosto' | 'cabeca' | 'tronco' | 'pernas' | 'pes' | 'costas' | 'bola' | 'acao'; items: Item[] }

// ---- rarity of the 136 pieces of the published game
export const COUNTS: Record<string, number> = { body: 13, skin: 12, hair: 19, gaze: 13, eyes: 12, mouth: 12, hat: 13, clothes: 14, shorts: 13, shoes: 15 };
export function grade(id: string, n: number): number {
  if (!n) return 0;
  if ((DEUS as Record<string, number>)[id] === n) return 7;
  if (id === 'skin') return n <= 7 ? 0 : [1, 2, 3, 4, 6][n - 8] ?? 0;
  if (id === 'shoes') return [0, 2, 0, 1, 1, 2, 2, 1, 3, 0, 3, 4, 4, 5, 6][n] ?? 0;
  if (id === 'hair') return [0, 1, 0, 0, 0, 2, 1, 2, 2, 1, 3, 3, 2, 2, 1, 3, 4, 5, 6][n] ?? 0;
  return [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 5, 6, 6][n] ?? 0;
}

// ---- drawing specs. Index is the piece number.
export type Cut = 'v' | 'careca' | 'polo' | 'regata' | 'longa' | 'capuz';
export interface ShirtSpec { cut: Cut; pat: string; c: [string, string, string]; glow?: boolean; god?: 'sol' | 'lua' }
const old = (n: number, pat = 'liso'): ShirtSpec => ({ cut: 'v', pat, c: palette[n] as [string, string, string] });
export const SHIRTS: ShirtSpec[] = [old(0), old(1, 'pala'), old(2, 'pinos'), old(3, 'listras'), old(4, 'meio'), old(5, 'faixa'), old(6, 'degrade'), old(7), old(8, 'xadrez'), old(9, 'orbita'), old(10, 'listras'), { ...old(11, 'chamas'), glow: true }, old(12, 'estrelas'), { ...old(13, 'rede'), glow: true }, { ...old(14), god: 'sol' }];
const S = (cut: Cut, pat: string, a: string, b: string, c: string, glow = false): ShirtSpec => ({ cut, pat, c: [a, b, c], glow });
const NEW_SHIRTS: [string, number, string, ShirtSpec][] = [
  ['Terrão', 1, 'varzea', S('careca', 'aneis', '#b5673a', '#f3e3c3', '#4a2e1a')], ['Algodão cru', 0, 'varzea', S('regata', 'liso', '#efe3c8', '#8a5a2f', '#6d4424')],
  ['Letreiro', 2, 'neon', S('careca', 'grade', '#14142e', '#ff3fa4', '#0c0c1e', true)], ['Rua acesa', 3, 'neon', S('regata', 'luzes', '#0f1a2e', '#3df2ff', '#0a1120', true)],
  ['Rebite', 2, 'ferrugem', S('careca', 'chapas', '#7b452c', '#e08a3c', '#2f211c')], ['Forja', 3, 'ferrugem', S('longa', 'chamas', '#2a1a18', '#ff6a2a', '#1a100e', true)],
  ['Coral', 2, 'maresia', S('v', 'ondas', '#ff7f6b', '#fff3e0', '#1e8f95')], ['Espuma', 2, 'maresia', S('careca', 'ondas', '#1f9c9c', '#e8fff7', '#0f5a66')],
  ['Grafite', 3, 'laje', S('careca', 'grafite', '#ece7df', '#ff5a36', '#2b3a67')], ['Linha da pipa', 2, 'laje', S('regata', 'pipas', '#4aa3df', '#ffe14d', '#d8323c')],
  ['Maquinista', 3, 'estacao', S('polo', 'pinos', '#24335c', '#e7c66a', '#141d38')], ['Bilhete', 2, 'estacao', S('polo', 'liso', '#7d1f2d', '#f2e3c0', '#3a1018')],
  ['Lã grossa', 3, 'altitude', S('longa', 'zigue', '#f1f4f8', '#c43c4b', '#33507a')], ['Cume', 4, 'altitude', S('capuz', 'degrade', '#8fc7ea', '#ffffff', '#2c4a72')],
  ['Estilhaço', 4, 'penumbra', S('longa', 'cacos', '#17122b', '#9a6bff', '#0e0b1c', true)], ['Véu violeta', 4, 'penumbra', S('capuz', 'degrade', '#2a1d4e', '#7a4fd6', '#130d26')],
  ['Saci', 3, 'folclore', S('careca', 'faixa', '#c81f2d', '#2a1710', '#2a1710')], ['Boitatá', 4, 'folclore', S('longa', 'escamas', '#12351f', '#ffb02e', '#0c2415', true)], ['Iara', 4, 'folclore', S('careca', 'escamas', '#0f6f86', '#6ff0d0', '#0a3f55')], ['Curupira', 3, 'folclore', S('v', 'folhas', '#2f7d3a', '#ffcf4a', '#5a2f16')],
  ['Setenta', 2, 'retro', S('polo', 'dupla', '#f0c23a', '#0f7a4c', '#2a56b8')], ['Meia-lua', 2, 'retro', S('careca', 'metades', '#e8dcc0', '#7c2e2a', '#3b2a22')],
  ['Avenida', 4, 'carnaval', S('careca', 'losangos', '#ff3d8b', '#ffd23d', '#3a1ea8')], ['Bateria', 3, 'carnaval', S('v', 'bolas', '#2b2fd4', '#ffd23d', '#ff3d8b')],
  ['Campeão', 4, 'campeao', S('v', 'campeao', '#0d2a4d', '#f2c55c', '#0a1c36')], ['Manto da lua nova', 7, 'lua', { cut: 'v', pat: 'liso', c: ['#0d1019', '#e4ecfa', '#07090f'], god: 'lua' }], ['Escafandro', 3, 'abissal', S('longa', 'escamas', '#0b3a4a', '#ffb24d', '#072733', true)],
  ['F. C. Fominha', 0, '', S('v', 'listras', '#d8142c', '#f4f3ea', '#1d2f8a')], ['Colete da pelada', 1, '', S('regata', 'liso', '#ff7a1a', '#ffd21f', '#d9520a')], ['Lambe-lambe', 3, '', S('careca', 'degrade', '#ffd21f', '#ff4a3d', '#16161e')],
];
for (const [, , , spec] of NEW_SHIRTS) SHIRTS.push(spec);
export const CUSTOM = 99; // the shirt the player draws in the workshop
export const CUTS: [Cut, string][] = [['v', 'Gola V'], ['careca', 'Gola redonda'], ['polo', 'Polo'], ['regata', 'Regata'], ['longa', 'Manga longa'], ['capuz', 'Com capuz']];
export const PATTERNS: [string, string][] = [['liso', 'Lisa'], ['listras', 'Listras'], ['pinos', 'Listra fina'], ['aneis', 'Anéis'], ['xadrez', 'Xadrez'], ['faixa', 'Faixa'], ['metades', 'Metades'], ['dupla', 'Listra dupla'], ['degrade', 'Degradê'], ['zigue', 'Zigue-zague'], ['ondas', 'Ondas'], ['losangos', 'Losangos'], ['bolas', 'Bolas'], ['estrelas', 'Estrelas']];
export function shirtOf(look: Look): ShirtSpec {
  if (look.clothes === CUSTOM) { const [cut, pat, a, b, c] = String(look.own ?? 'v,liso,#ffffff,#1b2a4a,#1b2a4a').split(','); return { cut: cut as Cut, pat, c: [a, b, c] }; }
  return SHIRTS[look.clothes] ?? SHIRTS[0];
}
export interface ShortSpec { c: [string, string]; pat: string; glow?: boolean; god?: 'sol' | 'lua' }
const SHORT_PAT = ['lado', 'lado', 'lado', 'lateral', 'dupla', 'xadrez', 'lado', 'lado', 'tigre', 'lado', 'chamas', 'lado', 'estrelas', 'lado'];
const NEW_SHORTS: [string, number, string, ShortSpec][] = [
  ['Barro', 0, 'varzea', { c: ['#5b3a22', '#efe3c8'], pat: 'lado' }], ['Tubo de luz', 2, 'neon', { c: ['#10102a', '#ff3fa4'], pat: 'lateral', glow: true }], ['Solda', 2, 'ferrugem', { c: ['#3a2620', '#e08a3c'], pat: 'dupla' }], ['Maré baixa', 2, 'maresia', { c: ['#16727a', '#fff3e0'], pat: 'ondas' }], ['Parede', 2, 'laje', { c: ['#2b3a67', '#ff5a36'], pat: 'lateral' }], ['Vagão', 2, 'estacao', { c: ['#18213f', '#e7c66a'], pat: 'pinos' }], ['Neve funda', 2, 'altitude', { c: ['#34527f', '#ffffff'], pat: 'zigue' }], ['Vidro negro', 3, 'penumbra', { c: ['#120e22', '#9a6bff'], pat: 'cacos', glow: true }],
  ['Mata', 3, 'folclore', { c: ['#5a2f16', '#ffcf4a'], pat: 'folhas' }], ['Curto de 70', 1, 'retro', { c: ['#2a56b8', '#ffffff'], pat: 'lateral' }], ['Passarela', 3, 'carnaval', { c: ['#3a1ea8', '#ffd23d'], pat: 'losangos' }], ['Volta olímpica', 3, 'campeao', { c: ['#0d2a4d', '#f2c55c'], pat: 'dupla' }], ['Noite sem lua', 7, 'lua', { c: ['#0b0d14', '#e4ecfa'], pat: 'liso', god: 'lua' }], ['Correnteza', 2, 'abissal', { c: ['#072733', '#5fe0d0'], pat: 'ondas' }],
  ['Fominha', 0, '', { c: ['#1d2f8a', '#f4f3ea'], pat: 'lateral' }],
];
export function shortsOf(look: Look): ShortSpec {
  const n = look.shorts, s = shirtOf(look); if (n > 13) return NEW_SHORTS[n - 14]?.[3] ?? NEW_SHORTS[0][3];
  return { c: shortsTone(n, s.c[0], s.c[2]), pat: SHORT_PAT[n] ?? 'lado', god: n === 13 ? 'sol' : undefined, glow: n === 10 };
}
export interface SockSpec { base: string; bars: string[] }
const SOCKS: [string, number, string | undefined, SockSpec][] = [
  ['Branca', 0, undefined, { base: '#f4f6fb', bars: ['#c9d2e2'] }], ['Preta', 0, undefined, { base: '#1a2030', bars: ['#55627c'] }], ['Argolas', 1, undefined, { base: '#f4f6fb', bars: ['#d8323c', '#d8323c', '#d8323c', '#d8323c'] }], ['Azul-marinho', 1, undefined, { base: '#1b2f63', bars: ['#ffffff', '#ffffff'] }],
  ['Cano gasto', 1, 'varzea', { base: '#e5d5b4', bars: ['#8a5a2f'] }], ['Luz fria', 2, 'neon', { base: '#10102a', bars: ['#3df2ff', '#ff3fa4'] }], ['Sal', 2, 'maresia', { base: '#1f9c9c', bars: ['#fff3e0', '#ff7f6b'] }], ['Lã alta', 2, 'altitude', { base: '#c43c4b', bars: ['#ffffff', '#33507a', '#ffffff'] }], ['Crepúsculo', 3, 'penumbra', { base: '#17122b', bars: ['#9a6bff', '#5f3fc0'] }], ['Mata fechada', 2, 'folclore', { base: '#23602d', bars: ['#ffcf4a'] }], ['Canelada', 1, 'retro', { base: '#f0c23a', bars: ['#0f7a4c', '#ffffff', '#0f7a4c'] }], ['Serpentina', 3, 'carnaval', { base: '#ffffff', bars: ['#ff3d8b', '#ffd23d', '#2b2fd4', '#22c08a'] }], ['Pódio', 3, 'campeao', { base: '#0d2a4d', bars: ['#f2c55c', '#f2c55c'] }], ['Algas', 2, 'abissal', { base: '#0b3a4a', bars: ['#5fe0d0', '#2f8f7a'] }],
  ['Fominha', 0, undefined, { base: '#d8142c', bars: ['#f4f3ea', '#f4f3ea'] }],
];
export function sockOf(look: Look): SockSpec { const n = Number(look.socks ?? 0), s = shirtOf(look); return n ? SOCKS[n - 1][3] : s.god ? { base: s.god === 'sol' ? '#121622' : '#0b0d14', bars: s.god === 'sol' ? ['#f2c55c', '#45ffe1', '#f2c55c'] : ['#e4ecfa', '#8fa6ff', '#e4ecfa'] } : { base: '#f4f6fb', bars: [s.c[1], s.c[1]] }; }
export interface BootSpec { base: string; accent: string; sole: string; lace: string; god?: 'sol' | 'lua'; glow?: boolean }
const B = (base: string, accent: string, sole: string, lace: string, glow = false): BootSpec => ({ base, accent, sole, lace, glow });
const NEW_BOOTS: [string, number, string, BootSpec][] = [
  ['Barro seco', 0, 'varzea', B('#6b4526', '#c79a62', '#d9c6a0', '#efe3c8')], ['Rasgo neon', 3, 'neon', B('#12122b', '#ff3fa4', '#3df2ff', '#3df2ff', true)], ['Bico de aço', 3, 'ferrugem', B('#4a2f26', '#c9ced8', '#e08a3c', '#e08a3c')], ['Pé d’água', 2, 'maresia', B('#ff7f6b', '#fff3e0', '#1f9c9c', '#ffffff')], ['Lata de tinta', 2, 'laje', B('#ece7df', '#ff5a36', '#2b3a67', '#4aa3df')], ['Trilho', 2, 'estacao', B('#1a1d2b', '#e7c66a', '#7d1f2d', '#f2e3c0')], ['Grampo', 3, 'altitude', B('#ffffff', '#5fa8dd', '#c43c4b', '#33507a')], ['Passo escuro', 4, 'penumbra', B('#17122b', '#9a6bff', '#5f3fc0', '#c7b0ff', true)],
  ['Pé virado', 4, 'folclore', B('#3d2412', '#ff8a2a', '#2f7d3a', '#ffcf4a')], ['Couro 70', 1, 'retro', B('#17181d', '#f3efe4', '#3b2a22', '#f3efe4')], ['Purpurina', 4, 'carnaval', B('#ff3d8b', '#ffd23d', '#2b2fd4', '#ffffff')], ['Bola de ouro', 4, 'campeao', B('#0d2a4d', '#f2c55c', '#f2c55c', '#ffffff')], ['Prata da lua nova', 7, 'lua', { base: '#0d1019', accent: '#e4ecfa', sole: '#e4ecfa', lace: '#8fa6ff', god: 'lua' }], ['Pé de pato', 3, 'abissal', B('#0f5a66', '#ffb24d', '#5fe0d0', '#e8fff7')],
  ['Solado de pneu', 1, '', B('#16161e', '#f4f3ea', '#5a3a26', '#f4f3ea')],
];
export function bootOf(n: number): BootSpec { if (n > 15) return NEW_BOOTS[n - 16]?.[3] ?? NEW_BOOTS[0][3]; const a = boots[n] ?? boots[0]; return n === 15 ? { base: '#141826', accent: a, sole: a, lace: '#45ffe1', god: 'sol' } : n >= 11 ? { base: '#171a34', accent: a, sole: a, lace: a } : { base: a, accent: '', sole: '#e6ecf6', lace: '#ffffff' }; }

// ---- head
export const HAIRS = ['', 'raio', 'franja', 'quiff', 'navalha', 'samurai', 'pompadour', 'trancas', 'black', 'cachos', 'moicano', 'box', 'coque', 'mullet', 'flattop', 'dreads', 'cristal', 'chama', 'aurora', 'plasma', 'baixo', 'plasma'];
// Hat: model, main colour, second colour and what it does to the hair under it.
export interface HatSpec { model: string; c: [string, string]; hair: 'capa' | 'faixa' | 'livre' | 'topo'; y: number; tilt: number; metal?: boolean; emit?: number; god?: 'sol' | 'lua' }
const H = (model: string, a: string, b: string, hair: HatSpec['hair'] = 'capa', y = .936, tilt = .10, o: Partial<HatSpec> = {}): HatSpec => ({ model, c: [a, b], hair, y, tilt, ...o });
export const HATS: HatSpec[] = [H('', '', ''), H('faixa', '#ffffff', '#ffffff', 'faixa', .945, .1), H('chapeu_bone', '#e5384f', '#c4233b'), H('chapeu_gorro', '#2f6fd0', '#ffffff', 'capa', .930, .06), H('chapeu_viseira', '#19b28a', '#ffffff', 'faixa', .938), H('chapeu_boina', '#6d5a4a', '#8a7462', 'capa', .950), H('chapeu_pescador', '#e4d3a6', '#c8b27c', 'capa', .930, 0), H('chapeu_fones', '#ff4f8a', '#23283c', 'livre'), H('chapeu_diadema', '#dfe6f2', '#dfe6f2', 'faixa', .955, .30, { metal: true }), H('chapeu_real', '#f2c55c', '#fff0b8', 'topo', .975, 0, { metal: true, emit: .25 }), H('chapeu_orbita', '#7cdbff', '#c9a6ff', 'livre', .9, .1, { emit: .7 }), H('chapeu_chifres', '#e8dcc4', '#c2452d', 'faixa', .958), H('chapeu_halo', '#fff0b8', '#ffd76a', 'livre', .9, .1, { emit: 1.1 }), H('coroa', '#f2c55c', '#f2c55c', 'livre', .9, .1, { metal: true, emit: 1.1, god: 'sol' })];
const NEW_HATS: [string, number, string, HatSpec][] = [
  ['Chapéu de palha', 1, 'varzea', H('chapeu_palha', '#e3bd6c', '#d3a650', 'capa', .938, 0)], ['Boné de luz', 2, 'neon', H('chapeu_bone', '#14142e', '#ff3fa4')], ['Máscara de solda', 3, 'ferrugem', H('chapeu_solda', '#8b95a5', '#8b95a5', 'faixa', .945, .1, { metal: true })], ['Pescador de coral', 2, 'maresia', H('chapeu_pescador', '#ff7f6b', '#fff3e0', 'capa', .930, 0)], ['Boné de laje', 1, 'laje', H('chapeu_bone', '#2b3a67', '#ece7df')], ['Quepe', 3, 'estacao', H('chapeu_quepe', '#24335c', '#e7c66a', 'capa', .936, 0)], ['Touca de lã', 2, 'altitude', H('chapeu_touca', '#c43c4b', '#ffffff', 'capa', .926, .02)], ['Chifres de sombra', 4, 'penumbra', H('chapeu_chifres', '#9a6bff', '#17122b', 'faixa', .958, .10, { emit: .35 })],
  ['Gorro do saci', 3, 'folclore', H('chapeu_saci', '#d3202f', '#ff5a4a', 'capa', .934, .06)], ['Boina 70', 1, 'retro', H('chapeu_boina', '#7c2e2a', '#a34740', 'capa', .950)], ['Plumas da avenida', 4, 'carnaval', H('chapeu_plumas', '#ff3d8b', '#ffd23d', 'faixa', .952, .08)], ['Louros', 4, 'campeao', H('chapeu_louros', '#f2c55c', '#fff0b8', 'faixa', .948, .18, { metal: true })], ['Lua nova', 7, 'lua', H('chapeu_lua', '#eef4ff', '#8fa6ff', 'faixa', .958, .22, { metal: true, emit: .8, god: 'lua' })], ['Máscara de bronze', 4, 'abissal', H('chapeu_solda', '#c98a3c', '#e0b060', 'faixa', .945, .1, { metal: true })],
  ['Testa de ferro', 5, '', H('faixa', '#aab4c4', '#ffb02e', 'faixa', .945, .1, { metal: true })],
  ['Boné de brinde', 1, '', H('chapeu_bone', '#f4f3ea', '#d8142c')],
];
for (const [, , , h] of NEW_HATS) HATS.push(h);
export interface GlassSpec { model: string; frame: string; lens: string; emit?: number }
export const GLASSES: GlassSpec[] = [{ model: '', frame: '', lens: '' }, ...([['aviador', '#f2c55c', '#5b3a1c'], ['redondo', '#20242f', '#3c4a63'], ['redondo', '#ff4f8a', '#ffd23d'], ['esportivo', '#a7ed21', '#1d2b12'], ['aviador', '#dfe6f2', '#2874ff'], ['esportivo', '#ff4d15', '#ffb02e'], ['visor', '#dfeeff', '#9fe0ff'], ['redondo', '#8f5af7', '#d2aeff'], ['aviador', '#ffffff', '#bfeaff'], ['esportivo', '#7d1230', '#ff2e55'], ['visor', '#d8def0', '#c9a6ff', .35], ['visor', '#1a2138', '#45ffe1', .7],
  ['esportivo', '#12122b', '#ff3fa4', .7], ['redondo', '#c9a36a', '#6b8f7a'], ['aviador', '#7c5a2a', '#c98a3c'], ['visor', '#17122b', '#9a6bff', .7]] as [string, string, string, number?][]).map(([model, frame, lens, emit]) => ({ model, frame, lens, emit }))];
export const BEARDS = ['', 'sombra', 'bigode', 'cavanhaque', 'cheia', 'viking'];
export interface GearSpec { model: 'munhequeira' | 'faixa_braco' | 'luva'; c: string; both: boolean }
const GEAR: [string, number, string | undefined, GearSpec][] = [['Munhequeira branca', 0, undefined, { model: 'munhequeira', c: '#f4f6fb', both: true }], ['Munhequeira preta', 0, undefined, { model: 'munhequeira', c: '#1a2030', both: true }], ['Faixa de capitão', 2, undefined, { model: 'faixa_braco', c: '#ffd23d', both: false }], ['Luva preta', 1, undefined, { model: 'luva', c: '#1a2030', both: true }], ['Fita de barro', 1, 'varzea', { model: 'faixa_braco', c: '#b5673a', both: true }], ['Pulso neon', 2, 'neon', { model: 'munhequeira', c: '#3df2ff', both: true }], ['Luva de solda', 2, 'ferrugem', { model: 'luva', c: '#a0562c', both: true }], ['Luva de lã', 2, 'altitude', { model: 'luva', c: '#c43c4b', both: true }], ['Garra violeta', 3, 'penumbra', { model: 'luva', c: '#7a4fd6', both: true }], ['Fita da sorte', 2, 'folclore', { model: 'munhequeira', c: '#d3202f', both: true }], ['Pulseira de brilho', 3, 'carnaval', { model: 'munhequeira', c: '#ffd23d', both: true }], ['Braçadeira de campeão', 3, 'campeao', { model: 'faixa_braco', c: '#f2c55c', both: false }]];
export const gearOf = (n: number) => GEAR[n - 1]?.[3];
export interface BackSpec { model: string; c: [string, string]; emit?: number }
const BACK: [string, number, string | undefined, BackSpec][] = [['Mochila', 1, undefined, { model: 'mochila', c: ['#2f6fd0', '#2f6fd0'] }], ['Mochila de feira', 1, 'varzea', { model: 'mochila', c: ['#b5673a', '#b5673a'] }], ['Propulsor', 4, 'ferrugem', { model: 'foguete', c: ['#c9ced8', '#c9ced8'] }], ['Prancha', 3, 'maresia', { model: 'prancha', c: ['#fff3e0', '#fff3e0'] }], ['Pipa', 3, 'laje', { model: 'pipa', c: ['#ff5a36', '#ff5a36'] }], ['Violão', 3, 'retro', { model: 'violao', c: ['#c98a3c', '#c98a3c'] }], ['Asas de sombra', 4, 'penumbra', { model: 'asas', c: ['#7a4fd6', '#7a4fd6'], emit: .3 }], ['Asas da avenida', 4, 'carnaval', { model: 'asas', c: ['#ff3d8b', '#ff3d8b'] }], ['Asas de prata', 7, 'lua', { model: 'asas', c: ['#c3cfe6', '#c3cfe6'], emit: .06 }]];
export const backOf = (n: number) => BACK[n - 1]?.[3];

// ---- effects
export interface BallSpec { base: string; patch: string; seam: string; emit?: number }
const BALLS: [string, number, string | undefined, BallSpec][] = [['Couro velho', 1, 'varzea', { base: '#d79a5b', patch: '#8a5427', seam: '#5b3418' }], ['Neon', 3, 'neon', { base: '#17173a', patch: '#ff3fa4', seam: '#3df2ff', emit: .5 }], ['Brasa', 3, 'ferrugem', { base: '#3a221c', patch: '#ff6a2a', seam: '#ffb02e', emit: .45 }], ['Coral', 2, 'maresia', { base: '#fff3e0', patch: '#ff7f6b', seam: '#1f9c9c' }], ['Rabisco', 2, 'laje', { base: '#ece7df', patch: '#2b3a67', seam: '#ff5a36' }], ['Vagão', 2, 'estacao', { base: '#f2e3c0', patch: '#7d1f2d', seam: '#24335c' }], ['Nevasca', 3, 'altitude', { base: '#e9f5ff', patch: '#7ab8e6', seam: '#33507a' }], ['Penumbra', 4, 'penumbra', { base: '#1d1636', patch: '#9a6bff', seam: '#c7b0ff', emit: .4 }], ['Olho de fogo', 4, 'folclore', { base: '#12351f', patch: '#ffb02e', seam: '#ff6a2a', emit: .5 }], ['Laranja 70', 1, 'retro', { base: '#ff8a2a', patch: '#3b2a22', seam: '#5b3418' }], ['Confete', 3, 'carnaval', { base: '#ffd23d', patch: '#ff3d8b', seam: '#2b2fd4' }], ['Taça', 4, 'campeao', { base: '#fff0b8', patch: '#f2c55c', seam: '#8a6420' }], ['Eclipse', 7, 'sol', { base: '#141826', patch: '#f2c55c', seam: '#45ffe1', emit: .6 }], ['Lua nova', 7, 'lua', { base: '#0d1019', patch: '#e4ecfa', seam: '#8fa6ff', emit: .5 }], ['Pérola', 3, 'abissal', { base: '#f6efe6', patch: '#8fd8d0', seam: '#c9a6b8', emit: .15 }], ['Capotão', 2, undefined, { base: '#a8622f', patch: '#7a421c', seam: '#f0d9a8' }], ['Dente de leite', 1, undefined, { base: '#ffffff', patch: '#d8142c', seam: '#d8142c' }]];
export const ballOf = (n: number): BallSpec => BALLS[n - 1]?.[3] ?? { base: '#ffffff', patch: '#33426b', seam: '#8c98b4' };
const TRAILS: [string, number, string | undefined, [string, string]][] = [['Poeira', 1, 'varzea', ['#d7a56a', '#8a5a2f']], ['Dois tons', 2, 'neon', ['#ff3fa4', '#3df2ff']], ['Fagulha', 3, 'ferrugem', ['#ffb02e', '#ff4d15']], ['Espuma', 2, 'maresia', ['#e8fff7', '#1f9c9c']], ['Spray', 2, 'laje', ['#ff5a36', '#4aa3df']], ['Vapor', 2, 'estacao', ['#f2e3c0', '#8b93a8']], ['Aurora', 3, 'altitude', ['#9ff5d0', '#5fa8dd']], ['Sombra', 4, 'penumbra', ['#c7b0ff', '#5f3fc0']], ['Fogo-fátuo', 4, 'folclore', ['#ffcf4a', '#22c08a']], ['Serpentina', 3, 'carnaval', ['#ff3d8b', '#ffd23d']], ['Ouro', 4, 'campeao', ['#fff0b8', '#f2c55c']], ['Bolhas', 3, 'abissal', ['#e8fff7', '#5fe0d0']], ['Cabeçada', 5, undefined, ['#ff5a2a', '#ffd23d']], ['Cal', 1, undefined, ['#ffffff', '#d9dacb']]];
export const trailOf = (n: number) => TRAILS[n - 1]?.[3];
export interface GoalFx { shape: 'papel' | 'estrela' | 'floco' | 'folha' | 'brasa'; c: string[] }
const GOALS: [string, number, string | undefined, GoalFx][] = [['Papel picado', 0, undefined, { shape: 'papel', c: ['#ffffff', '#e4e8f0', '#cfd6e4'] }], ['Poeira vermelha', 1, 'varzea', { shape: 'brasa', c: ['#d7a56a', '#b5673a', '#8a5a2f'] }], ['Pixels', 3, 'neon', { shape: 'papel', c: ['#ff3fa4', '#3df2ff', '#ffe14d'] }], ['Faíscas', 3, 'ferrugem', { shape: 'brasa', c: ['#ffb02e', '#ff6a2a', '#fff0b8'] }], ['Conchas', 2, 'maresia', { shape: 'floco', c: ['#fff3e0', '#ff7f6b', '#8fe3dc'] }], ['Pipas', 2, 'laje', { shape: 'estrela', c: ['#ff5a36', '#4aa3df', '#ffe14d'] }], ['Bilhetes', 2, 'estacao', { shape: 'papel', c: ['#f2e3c0', '#e7c66a', '#7d1f2d'] }], ['Flocos de neve', 3, 'altitude', { shape: 'floco', c: ['#ffffff', '#cfeaff', '#9ccdf0'] }], ['Estilhaços', 4, 'penumbra', { shape: 'estrela', c: ['#9a6bff', '#c7b0ff', '#5f3fc0'] }], ['Folhas da mata', 3, 'folclore', { shape: 'folha', c: ['#2f7d3a', '#8ccf4a', '#ffcf4a'] }], ['Chuva de prata', 4, 'carnaval', { shape: 'estrela', c: ['#ff3d8b', '#ffd23d', '#22c08a', '#2b2fd4'] }], ['Volta olímpica', 4, 'campeao', { shape: 'papel', c: ['#f2c55c', '#fff0b8', '#ffffff'] }], ['Cardume', 4, 'abissal', { shape: 'folha', c: ['#5fe0d0', '#ffb24d', '#e8fff7'] }], ['Cal no ar', 1, undefined, { shape: 'floco', c: ['#ffffff', '#f4f3ea', '#d9dacb'] }], ['Bandeirinhas', 2, undefined, { shape: 'papel', c: ['#d8142c', '#ffd21f', '#25c7b4', '#1d2f8a', '#f4f3ea'] }]];
export const goalOf = (n: number) => GOALS[n - 1]?.[3];
const PARTY_IDS = ['aviao', 'joelhos', 'mortal', 'coracao', 'passinho', 'robo', 'samba', 'arqueiro', 'nene', 'luneta', 'silencio', 'peito', 'guitarra', 'reverencia', 'estatua', 'raio', 'peixinho'];
export const partyOf = (look: Look) => PARTY_IDS[Number(look.party ?? 0) - 1] ?? '';
const ENTRY_IDS = ['entrada', 'provocando', 'festa_estatua', 'festa_reverencia', 'festa_mortal', 'festa_luneta'];
export const entryOf = (look: Look) => ENTRY_IDS[Number(look.entry ?? 0)] ?? 'entrada';
export const TATTOOS = ['', 'bracelete', 'onda', 'raio', 'mandala', 'constelacao', 'serpente', 'folhagem', 'eclipse'];
export const FACES = ['', 'sardas', 'pinta', 'cicatriz', 'curativo', 'rubor', 'covinhas', 'pintura'];
export const BROWS = ['', 'grossa', 'fina', 'falhada', 'arqueada', 'reta', 'raio'];

// ---- the crest: shape, symbol and two colours
export const CREST_SHAPES = ['M-19 -22Q0 -32 19 -22L17 8Q12 25 0 32Q-12 25 -17 8Z', 'M0 -29A29 29 0 1 0 .1 -29Z', 'M-22 -26H22V6Q22 24 0 32Q-22 24 -22 6Z', 'M0 -32L27 -15V15L0 32L-27 15V-15Z', 'M-24 -24L0 -14L24 -24V8Q14 24 0 32Q-14 24 -24 8Z'];
export const CREST_SYMBOLS = ['M0 -13L3.4 -4L13 -4L5.2 2L8 11L0 5.4L-8 11L-5.2 2L-13 -4L-3.4 -4Z', 'M3 -16L-9 2H-1L-4 16L10 -4H2Z', 'M-12 -6L-6 0L0 -11L6 0L12 -6V9H-12Z', 'M4 -13A13 13 0 1 0 12 7A11 11 0 1 1 4 -13Z', 'M0 -14Q12 -2 8 7Q6 14 0 14Q-8 14 -9 6Q-9 0 -4 -4Q-2 2 0 -14Z', 'M0 14C-20 0 -12 -14 0 -5C12 -14 20 0 0 14Z', 'M-3 -14H3V-3H14V3H3V14H-3V3H-14V-3H-3Z', 'M0 -14L14 0L0 14L-14 0Z M0 -6L-6 0L0 6L6 0Z', 'M-13 8Q-7 -14 0 2Q7 -14 13 8Q6 2 0 11Q-6 2 -13 8Z', 'M-14 4Q-7 -8 0 4T14 4V12H-14Z'];
export interface Crest { shape: number; symbol: number; a: string; b: string }
export function crestOf(look: Look): Crest { const [s, y, a, b] = String(look.crest ?? '').split(','), c = shirtOf(look).c, pale = (v: string) => parseInt(v.slice(1, 3), 16) + parseInt(v.slice(3, 5), 16) + parseInt(v.slice(5, 7), 16) > 660, own = pale(c[1]) && !pale(c[2]) ? c[2] : c[1]; return s ? { shape: Number(s) || 0, symbol: Number(y) || 0, a: a || own, b: b || '#ffffff' } : { shape: 0, symbol: 0, a: own, b: '#ffffff' }; }

// ---- catalogue
const items = (cat: string, list: [string, number, (string | undefined)?][], from = 1): Item[] => list.map(([name, g, set], i) => ({ cat, n: from + i, name, grade: g, set, how: set ? SETS[set].how : g === 7 ? 'deus' : g >= 5 ? 'feito' : g === 0 ? 'inicio' : 'loja' }));
const was = (cat: string, names: string): Item[] => items(cat, names.split('|').map((n, i) => { const g = grade(cat, i + 1); return [n, g, g === 7 ? 'sol' : undefined]; }));
const more = (cat: string, list: [string, number, (string | undefined)?, unknown?][]) => items(cat, list.map(([a, b, c]) => [a, b, c]), (COUNTS[cat] ?? 0) + 1);
const cat = (id: string, label: string, group: string, none: string | null, view: Category['view'], list: Item[]): Category => ({ id, label, group, none, view, items: list });
export const CATEGORIES: Category[] = [
  cat('build', 'Tipo físico', 'Corpo', null, 'corpo', items('build', [['Leve', 0], ['Atlético', 0], ['Forte', 0]], 0)),
  cat('skin', 'Pele', 'Corpo', 'Natural', 'corpo', was('skin', 'Porcelana|Areia|Mel|Canela|Cobre|Cacau|Ébano|Titânio|Jade|Lilás|Oceano|Obsidiana')),
  cat('tattoo', 'Tatuagem', 'Corpo', 'Nenhuma', 'tronco', items('tattoo', [['Bracelete', 1], ['Onda', 1], ['Raio', 2], ['Mandala', 2], ['Constelação', 3], ['Serpente', 3], ['Folhagem', 3, 'folclore'], ['Eclipse', 5]])),
  cat('body', 'Pintura', 'Corpo', 'Nenhuma', 'rosto', was('body', 'Aurora|Platina|Capital|Atlas|Albion|Sol|Celeste|Xadrez|Órbita|Sierra|Cometa|Circuito|Eclipse')),
  cat('face', 'Rosto', 'Cabeça', 'Liso', 'rosto', items('face', [['Sardas', 0], ['Pinta', 0], ['Cicatriz', 2], ['Curativo', 1], ['Rubor', 1], ['Covinhas', 1], ['Máscara de rua', 3, 'laje']])),
  cat('gaze', 'Olhos', 'Cabeça', 'Natural', 'rosto', was('gaze', 'Foco|Sereno|Cicatriz|Esmeralda|Âmbar|Bicolor|Gelo|Falcão|Solar|Pulso|Eclipse|Galáxia|Íris de eclipse')),
  cat('brow', 'Sobrancelha', 'Cabeça', 'Natural', 'rosto', items('brow', [['Grossa', 0], ['Fina', 0], ['Falhada', 1], ['Arqueada', 1], ['Reta', 1], ['Raio', 3]])),
  cat('mouth', 'Boca', 'Cabeça', 'Neutra', 'rosto', was('mouth', 'Sorriso|Confiante|Surpresa|Foco|Garra|Calma|Festa|Desafio|Onda|Grito|Canino|Dourado')),
  cat('beard', 'Barba', 'Cabeça', 'Sem barba', 'rosto', items('beard', [['Por fazer', 0], ['Bigode', 1, 'retro'], ['Cavanhaque', 1], ['Cheia', 2], ['Viking', 4]])),
  cat('hair', 'Cabelo', 'Cabeça', 'Careca', 'cabeca', [...was('hair', 'Raio|Franja|Quiff|Navalha|Samurai|Pompadour|Tranças|Black power|Cachos|Moicano|Box braids|Coque alto|Mullet|Flat top|Dreads|Cristal|Chama|Aurora|Plasma solar'), ...more('hair', [['Raspado', 0], ['Plasma lunar', 7, 'lua']])]),
  cat('hat', 'Chapéu', 'Cabeça', 'Nenhum', 'cabeca', [...was('hat', 'Faixa|Boné|Gorro|Viseira|Boina|Pescador|Fones|Diadema|Coroa|Órbita|Chifres|Halo astral|Coroa do eclipse'), ...more('hat', NEW_HATS)]),
  cat('eyes', 'Óculos', 'Cabeça', 'Nenhum', 'rosto', [...was('eyes', 'Solar|Carbono|Pop|Ácido|Oceano|Fogo|Gelo|Violeta|Polar|Rubi|Prisma|Órbita'), ...more('eyes', [['Letreiro', 3, 'neon'], ['Sereia', 2, 'maresia'], ['Setenta', 2, 'retro'], ['Fresta', 4, 'penumbra']])]),
  cat('clothes', 'Camisa', 'Uniforme', null, 'tronco', [...was('clothes', 'Aurora|Platina|Capital|Atlas|Albion|Sol|Celeste|Xadrez|Órbita|Sierra|Vulcão|Nebulosa|Abismo|Obsidiana divina'), ...more('clothes', NEW_SHIRTS), { cat: 'clothes', n: CUSTOM, name: 'Sob medida', grade: 2, how: 'nivel:8' }]),
  cat('shorts', 'Short', 'Uniforme', 'Do uniforme', 'pernas', [...was('shorts', 'Marinho|Neve|Lateral|Dupla|Xadrez|Pista|Noite|Tigre|Ouro|Magma|Íon|Cosmos|Fenda solar'), ...more('shorts', NEW_SHORTS)]),
  cat('socks', 'Meia', 'Uniforme', 'Do uniforme', 'pernas', items('socks', SOCKS.map(([a, b, c]) => [a, b, c]))),
  cat('shoes', 'Chuteira', 'Uniforme', null, 'pes', [...was('shoes', 'Ouro|Couro|Rosa|Limão|Elétrica|Fagulha|Prata|Violeta|Neve|Veloz|Brasa|Relâmpago|Supernova|Fenda|Ouro do eclipse'), ...more('shoes', NEW_BOOTS)]),
  cat('gear', 'Luva e pulso', 'Uniforme', 'Nada', 'tronco', items('gear', GEAR.map(([a, b, c]) => [a, b, c]))),
  cat('back', 'Costas', 'Uniforme', 'Nada', 'costas', items('back', BACK.map(([a, b, c]) => [a, b, c]))),
  cat('ball', 'Bola', 'Efeitos', 'Clássica', 'bola', items('ball', BALLS.map(([a, b, c]) => [a, b, c]))),
  cat('trail', 'Rastro', 'Efeitos', 'Discreto', 'bola', items('trail', TRAILS.map(([a, b, c]) => [a, b, c]))),
  cat('goalfx', 'Efeito de gol', 'Efeitos', 'Cores do time', 'acao', items('goalfx', GOALS.map(([a, b, c]) => [a, b, c]))),
  cat('party', 'Comemoração', 'Efeitos', 'Soco no ar', 'acao', items('party', [['Avião', 0], ['De joelhos', 1], ['Mortal para trás', 4], ['Coração', 0], ['Passinho', 2, 'neon'], ['Robô', 3, 'ferrugem'], ['Samba no pé', 3, 'carnaval'], ['Arqueiro', 2, 'folclore'], ['Embala neném', 1], ['Luneta', 2, 'maresia'], ['Silêncio', 2], ['Mão no peito', 1], ['Guitarra', 2, 'retro'], ['Reverência', 2], ['Estátua', 3, 'campeao'], ['Raio', 5], ['Peixinho', 5]])),
  cat('entry', 'Entrada', 'Efeitos', 'Aceno', 'acao', items('entry', [['Provocação', 1], ['Pose de estátua', 2], ['Reverência', 2], ['Mortal', 4], ['Olhar no horizonte', 3, 'altitude']])),
];
export const catOf = (id: string) => CATEGORIES.find(c => c.id === id)!;
export const itemOf = (id: string, n: number) => catOf(id)?.items.find(i => i.n === n);
export const ALL_ITEMS = CATEGORIES.flatMap(c => c.items);
export const LUA = { hat: 26, clothes: 40, shorts: 26, shoes: 28, hair: 21, back: 9 } as const;

// A small swatch for the shelf: two colours that stand for the piece.
export function swatch(it: Item, look: Look): [string, string] {
  const n = it.n; switch (it.cat) {
    case 'skin': return [tones[n], tones[n]]; case 'gaze': return [n === 13 ? '#f2c55c' : irisTone(n), '#fbfcff']; case 'clothes': { const s = shirtOf({ ...look, clothes: n }); return s.god === 'sol' ? ['#141826', '#f2c55c'] : [s.c[0], s.c[1]]; }
    case 'shorts': { const s = shortsOf({ ...look, shorts: n }); return s.c; } case 'socks': { const s = sockOf({ ...look, socks: n }); return [s.base, s.bars[0]]; } case 'shoes': { const b = bootOf(n); return [b.base, b.accent || b.lace]; }
    case 'hat': return HATS[n].c; case 'eyes': return [GLASSES[n].lens, GLASSES[n].frame]; case 'gear': return [gearOf(n)!.c, gearOf(n)!.c]; case 'back': return backOf(n)!.c; case 'ball': { const b = ballOf(n); return [b.base, b.patch]; } case 'trail': return trailOf(n)!; case 'goalfx': return [goalOf(n)!.c[0], goalOf(n)!.c[1]];
    case 'body': { const p = palette[n] ?? palette[0]; return [p[0], p[1]]; } case 'hair': case 'beard': case 'brow': return [look.hairColor, String(look.hair2 || look.hairColor)]; default: return [GEMS[it.grade], '#1b2838'];
  }
}

// Two colours that stand for a side: a dark shirt answers with its trim.
export function teamColours(look: Look): [string, string] {
  const s = shirtOf(look); if (s.god) return s.god === 'sol' ? ['#f2c55c', '#45ffe1'] : ['#e4ecfa', '#8fa6ff'];
  const k = s.c, light = (h: string) => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  const main = k.find(c => light(c) > .24) ?? '#e9f0fa'; return [main, k.find(c => c !== main && light(c) > .24) ?? '#e9f0fa'];
}
