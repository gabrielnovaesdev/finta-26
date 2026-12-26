// What the narrator says. {eu} is the player, {ele} the rival. One line is drawn from the moment; weight decides who may interrupt.
export type Moment = 'inicio' | 'meu' | 'meu_vira' | 'meu_empata' | 'meu_fim' | 'cabeca' | 'cobertura' | 'dele' | 'dele_vira' | 'defesa' | 'poder' | 'poder_dele' | 'muda' | 'dez' | 'vitoria' | 'goleada' | 'derrota' | 'empate' | 'taca';
export const LINES: Record<Moment, { w: number; say: string[] }> = {
  inicio: { w: 1, say: ['Bola no alto. {eu} contra {ele}!', 'Vai começar. Do outro lado, {ele}.', '{ele} já está em campo. Rola a bola!'] },
  meu: { w: 4, say: ['Gol! {eu}!', 'É gol de {eu}!', 'Guardou! Gol de {eu}!', 'Na rede! {eu} marca!'] },
  meu_vira: { w: 5, say: ['Virou! {eu} passa na frente!', 'Gol da virada! {eu}!'] },
  meu_empata: { w: 5, say: ['Tudo igual! {eu} empata!', 'Empatou! O jogo recomeça!'] },
  meu_fim: { w: 6, say: ['No fim! Gol de {eu} quando ninguém esperava!', 'Nos segundos finais! {eu}!'] },
  cabeca: { w: 5, say: ['De cabeça! Gol de {eu}!', 'Subiu e testou! {eu}!'] },
  cobertura: { w: 5, say: ['Por cima dele! Que gol de {eu}!', 'De cobertura! {eu}!'] },
  dele: { w: 4, say: ['Gol de {ele}.', '{ele} marca.', 'Entrou. {ele} faz o dele.'] },
  dele_vira: { w: 5, say: ['{ele} passa na frente.', 'Virada de {ele}.'] },
  defesa: { w: 3, say: ['Salvou em cima da linha!', 'Que defesa de {eu}!', 'Tirou! Ia entrar!'] },
  poder: { w: 2, say: ['{eu} pegou {poder}!', '{poder} para {eu}!'] },
  poder_dele: { w: 2, say: ['Cuidado: {ele} com {poder}.', '{ele} pegou {poder}.'] },
  muda: { w: 3, say: ['{ele} mudou o jogo!', 'Atenção: {ele} joga de outro jeito agora.'] },
  dez: { w: 3, say: ['Dez segundos!', 'Últimos dez segundos!'] },
  vitoria: { w: 6, say: ['Acabou! Vitória de {eu}!', 'Fim de jogo! {eu} vence {ele}!'] },
  goleada: { w: 6, say: ['Acabou! {eu} não deu chance!', 'Fim de jogo. Goleada de {eu}!'] },
  derrota: { w: 6, say: ['Fim de jogo. {ele} vence.', 'Acabou. Hoje deu {ele}.'] },
  empate: { w: 6, say: ['Fim de jogo. Tudo igual.', 'Acabou empatado.'] },
  taca: { w: 7, say: ['{eu} é campeão da Copa Eclipse!', 'A taça é de {eu}!'] },
};
