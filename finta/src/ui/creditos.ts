// Who made what. The full licences travel with the game in licencas.txt.
import { h } from './dom.ts';
import type { App, View } from './app.ts';
const ROWS: [string, string, string][] = [
  ['Jogo, regras, arte, sons e textos', 'Gabriel Novaes', 'Personagens, arenas, músicas e efeitos são originais, feitos por código e no Blender'],
  ['Three.js', 'Three.js Authors', 'Desenho em 3D, licença MIT'], ['Barlow Condensed', 'The Barlow Project Authors', 'Letra dos títulos, licença OFL 1.1'], ['Outfit', 'The Outfit Project Authors', 'Letra dos textos, licença OFL 1.1'],
];
export const creditsScreen = (app: App) => (): View => app.sheet('Créditos', [h('div.pilha', null, h('dl.creditos', null, ROWS.map(([a, b, c]) => h('div', null, h('dt', null, a), h('dd', null, h('b', null, b), h('span', null, c))))), h('p.soft', null, 'Rivais, arenas e times deste jogo são inventados. Qualquer semelhança é coincidência.'), h('p.soft', null, 'O jogo guarda o progresso só neste aparelho. Não há conta, anúncio nem rastreio.'), h('div', null, h('a.elo', { href: 'licencas.txt', target: '_blank', rel: 'noopener' }, 'Licenças completas')))], { back: () => app.go(app.settings) });
