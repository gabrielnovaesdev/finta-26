// 54 achievements, six per family. `now` reads the notes of one match and is added to what is stored; `have` reads the save.
import type { Diary, GoalNote } from '../meta/diary.ts';
import type { Save } from '../meta/save.ts';
import { SHOTS } from '../sim/powers.ts';
import { RIVALS } from './rivals.ts';
import { SETS, ALL_ITEMS } from './wardrobe.ts';

export interface Feat { id: string; family: string; name: string; goal: string; need: number; piece?: string; best?: boolean; now?: (d: Diary) => number; have?: (s: Save, open: (key: string) => boolean) => number }
export const FAMILIES = ['Gols', 'Poderes', 'Defesa', 'Virada', 'Carreira', 'Copas', 'Estilo', 'Mundo', 'Cabeça'];
const win = (d: Diary) => +(d.result === 'win'), some = (f: (g: GoalNote) => boolean) => (d: Diary) => d.mine.filter(f).length, F = (family: string, list: Omit<Feat, 'family'>[]): Feat[] => list.map(x => ({ family, ...x }));
const bosses = (s: Save, a: number, b: number) => RIVALS.filter(r => r.boss && r.chapter >= a && r.chapter <= b && s.stars[r.id]).length, marks = (s: Save, prefix: string) => Object.keys(s.count).filter(k => k.startsWith(prefix) && s.count[k]).length;
const complete = (open: (key: string) => boolean) => Object.keys(SETS).filter(id => ALL_ITEMS.filter(i => i.set === id).every(i => open(i.cat + ':' + i.n))).length;
const SLOTS = ['hat', 'eyes', 'clothes', 'shorts', 'socks', 'shoes', 'gear', 'back'];
export const FEATS: Feat[] = [
  ...F('Gols', [
    { id: 'gol1', name: 'Primeiro grito', goal: 'Faça um gol', need: 1, now: d => d.mine.length },
    { id: 'gol100', name: 'Cem gritos', goal: 'Faça 100 gols', need: 100, now: d => d.mine.length, piece: 'shoes:14' },
    { id: 'gol_ar', name: 'Sem escada', goal: 'Marque com um chute no ar', need: 1, now: some(g => g.air) },
    { id: 'gol_cob', name: 'Por cima de tudo', goal: 'Marque passando a bola por cima do rival', need: 1, now: some(g => g.lob), piece: 'shorts:11' },
    { id: 'gol5', name: 'Mão cheia', goal: 'Faça 5 gols em uma partida', need: 5, best: true, now: d => d.mine.length, piece: 'tattoo:8' },
    { id: 'gol_ult', name: 'No apito final', goal: 'Marque no último segundo', need: 1, now: some(g => g.timer <= 1), piece: 'hair:17' } ]),
  ...F('Poderes', [
    { id: 'pod1', name: 'Faísca', goal: 'Pegue um poder', need: 1, now: d => d.powers.length },
    { id: 'pod100', name: 'Usina', goal: 'Pegue 100 poderes', need: 100, now: d => d.powers.length, piece: 'gaze:11' },
    { id: 'pod_chute', name: 'Repertório', goal: 'Marque com cada um dos 11 poderes de chute', need: SHOTS.length, have: s => marks(s, 'golcom:'), piece: 'clothes:13' },
    { id: 'pod3', name: 'Três na mão', goal: 'Pegue 3 poderes em uma partida', need: 3, best: true, now: d => d.powers.length },
    { id: 'pod20', name: 'Coleção de raios', goal: 'Use os 20 poderes', need: 20, have: s => marks(s, 'usou:'), piece: 'eyes:12' },
    { id: 'pod_menos', name: 'Na raça', goal: 'Vença com o rival usando mais poderes que você', need: 1, now: d => win(d) && +(d.theirs > d.powers.length) } ]),
  ...F('Defesa', [
    { id: 'def1', name: 'Em cima da linha', goal: 'Salve uma bola que ia entrar', need: 1, now: d => d.saves },
    { id: 'def50', name: 'Paredão', goal: 'Salve 50 bolas', need: 50, now: d => d.saves, piece: 'body:12' },
    { id: 'def_zero', name: 'Cadeado', goal: 'Vença sem sofrer gol', need: 1, now: d => win(d) && +!d.score[1] },
    { id: 'def5', name: 'Cofre', goal: 'Fique 5 partidas seguidas sem perder e com até 1 gol sofrido', need: 5, have: s => s.count.cofreMax ?? 0, piece: 'hat:11' },
    { id: 'def_fogo', name: 'Bombeiro', goal: 'Defenda uma Bola de fogo', need: 1, now: d => d.fireSaves, piece: 'clothes:11' },
    { id: 'def_troco', name: 'Troco', goal: 'Marque logo depois de salvar um gol', need: 1, now: some(g => g.saved) } ]),
  ...F('Virada', [
    { id: 'vir2', name: 'Levanta', goal: 'Vença depois de estar 0 a 2', need: 1, now: d => win(d) && +(d.down >= 2), piece: 'mouth:11' },
    { id: 'vir4', name: 'Impossível', goal: 'Vença depois de estar 4 gols atrás', need: 1, now: d => win(d) && +(d.down >= 4), piece: 'hair:18' },
    { id: 'vir1s', name: 'Um segundo', goal: 'Faça o gol da vitória nos 3 segundos finais', need: 1, now: d => win(d) && +(!!d.mine.length && d.mine[d.mine.length - 1].timer <= 3 && d.mine[d.mine.length - 1].score[0] - d.mine[d.mine.length - 1].score[1] === 1), piece: 'eyes:11' },
    { id: 'vir_emp', name: 'Quase não', goal: 'Vença depois de um empate nos 12 segundos finais', need: 1, now: d => win(d) && +d.lateTie },
    { id: 'vir_seco', name: 'Pé limpo', goal: 'Vença sem pegar poderes', need: 1, now: d => win(d) && +!d.powers.length },
    { id: 'vir_posse', name: 'Sem a bola', goal: 'Vença com menos posse que o rival', need: 1, now: d => win(d) && +(d.hold < 50) } ]),
  ...F('Carreira', [
    { id: 'cap12', name: 'Da vila à cidade', goal: 'Vença os chefes dos capítulos 1 e 2', need: 2, have: s => bosses(s, 1, 2) },
    { id: 'cap34', name: 'Cais e areia', goal: 'Vença os chefes dos capítulos 3 e 4', need: 2, have: s => bosses(s, 3, 4) },
    { id: 'cap56', name: 'Laje e trilho', goal: 'Vença os chefes dos capítulos 5 e 6', need: 2, have: s => bosses(s, 5, 6), piece: 'party:16' },
    { id: 'cap78', name: 'Amanhecer', goal: 'Vença os chefes dos capítulos 7 e 8', need: 2, have: s => bosses(s, 7, 8), piece: 'shoes:13' },
    { id: 'chefes', name: 'Oito coroas', goal: 'Vença todos os chefes no Difícil ou acima', need: 8, have: s => RIVALS.filter(r => r.boss && (s.stars[r.id] ?? 0) & 4).length, piece: 'clothes:12' },
    { id: 'est72', name: 'Céu cheio', goal: 'Junte as 72 estrelas', need: 72, have: s => RIVALS.reduce((n, r) => { const v = s.stars[r.id] ?? 0; return n + (v & 1) + (v >> 1 & 1) + (v >> 2 & 1); }, 0), piece: 'skin:12' } ]),
  ...F('Copas', [
    { id: 'copa1', name: 'Primeira taça', goal: 'Vença uma copa', need: 1, have: s => Object.values(s.titles).reduce((a, b) => a + b, 0) },
    { id: 'copa_inv', name: 'Invicto', goal: 'Vença uma copa sem perder', need: 1, have: s => s.count.copaInvicta ?? 0, piece: 'body:11' },
    { id: 'copa_dif', name: 'Taça pesada', goal: 'Vença uma copa no Difícil', need: 1, have: s => s.titles.hard + s.titles.pro, piece: 'body:13' },
    { id: 'copa20', name: 'Vinte de vinte', goal: 'Faça 20 gols em uma copa', need: 20, have: s => s.count.copaGols ?? 0, piece: 'shorts:12' },
    { id: 'copa5', name: 'Estante cheia', goal: 'Vença 5 copas', need: 5, have: s => Object.values(s.titles).reduce((a, b) => a + b, 0), piece: 'hat:12' },
    { id: 'copa_sem', name: 'Rei da semana', goal: 'Vença uma Copa da semana', need: 1, have: s => s.count.copaSemana ?? 0 } ]),
  ...F('Estilo', [
    { id: 'est_visual', name: 'Da cabeça aos pés', goal: 'Vista uma peça em cada uma das 8 partes', need: 8, have: s => SLOTS.filter(k => Number(s.look[k] ?? 0) > 0).length },
    { id: 'est5', name: 'Guarda-roupa', goal: 'Salve 5 visuais', need: 5, have: s => s.outfits.filter(Boolean).length },
    { id: 'est_col', name: 'Conjunto', goal: 'Abra todas as peças de uma coleção', need: 1, have: (_, open) => complete(open) },
    { id: 'est5col', name: 'Colecionador', goal: 'Abra todas as peças de 5 coleções', need: 5, have: (_, open) => complete(open), piece: 'mouth:12' },
    { id: 'est_escudo', name: 'Meu brasão', goal: 'Desenhe o seu escudo', need: 1, have: s => +!!s.look.crest },
    { id: 'est_clipe', name: 'Para mostrar', goal: 'Salve o clipe de um gol', need: 1, have: s => s.count.clipes ?? 0 } ]),
  ...F('Mundo', [
    { id: 'mun_arenas', name: 'Dez gramados', goal: 'Vença nas 10 arenas', need: 10, have: s => marks(s, 'arena:') },
    { id: 'mun_dia', name: 'Um mês', goal: 'Cumpra 30 desafios do dia', need: 30, have: s => s.daily.done },
    { id: 'mun_hab', name: 'Mestre de tudo', goal: 'Cumpra os 35 desafios de habilidade', need: 35, have: s => Object.values(s.skill).filter(n => n > 0).length, piece: 'gaze:12' },
    { id: 'mun_modos', name: 'De tudo um pouco', goal: 'Jogue os oito modos', need: 8, have: s => marks(s, 'modo:') },
    { id: 'mun_album', name: 'Álbum fechado', goal: 'Cole as 60 figurinhas', need: 60, have: s => s.album.length },
    { id: 'mun_sombra', name: 'Eu mesmo', goal: 'Vença SOMBRA', need: 1, have: s => +!!s.stars.sombra } ]),
  // The header with its own button.
  ...F('Cabeça', [
    { id: 'cab1', name: 'De testa', goal: 'Faça um gol com o botão de cabecear', need: 1, now: some(g => !!g.nod) },
    { id: 'cab_ar', name: 'Terceiro andar', goal: 'Marque cabeceando no ar', need: 1, now: some(g => g.nod.startsWith('ar')) },
    { id: 'cab_chao', name: 'No contrapé', goal: 'Marque cabeceando a bola para o chão', need: 1, now: some(g => g.nod.endsWith('_chao')) },
    { id: 'cab_peixe', name: 'Peixe grande', goal: 'Marque de peixinho', need: 1, now: some(g => g.nod.startsWith('peixinho')), piece: 'party:17' },
    { id: 'cab3', name: 'Cabeçudo', goal: 'Faça 3 gols de cabeça em uma partida', need: 3, best: true, now: some(g => g.how === 'cabeca'), piece: 'trail:13' },
    { id: 'cab100', name: 'Testa de ferro', goal: 'Dê 100 testadas', need: 100, now: d => d.nods, piece: 'hat:28' } ]),
];
