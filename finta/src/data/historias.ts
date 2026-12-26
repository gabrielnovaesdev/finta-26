// The story, told in short comic strips: one before the career and one after each boss. Panels are drawn by the game itself.
export interface Panel { arena: string; who: ({ id: string; act?: string; at?: number; turn?: number; mood?: string })[]; text: string; says?: string; by?: number; close?: number }
export interface Story { title: string; panels: Panel[] }
export const STORIES: Story[] = [
  { title: 'O sol apagou', panels: [
    { arena: 'templo', who: [{ id: 'eclipse', act: 'festa_estatua', at: 1.2 }], text: 'Faz um ano que o sol se põe às cinco e não volta inteiro.', close: 1.5 },
    { arena: 'terrao', who: [{ id: 'voce', act: 'olhar', at: .4 }], text: 'Dizem que quem joga no templo decide quando clareia.', close: 1.2 },
    { arena: 'terrao', who: [{ id: 'voce', act: 'arranque', at: .3 }, { id: 'pipoca', act: 'provocando', at: .5 }], text: 'O caminho começa no terrão, como todo caminho.', says: 'Então vem! Eu não paro nunca!', by: 1 } ] },
  { title: 'Da vila para a cidade', panels: [
    { arena: 'terrao', who: [{ id: 'nene', act: 'cansado', at: .6 }, { id: 'voce' }], text: 'Seu Nenê senta na bola e respira.', says: 'Quarenta anos nesse chão. Hoje eu cansei primeiro.', by: 0 },
    { arena: 'terrao', who: [{ id: 'nene', act: 'festa_peito', at: .8 }], text: 'Ele tira do bolso um bilhete dobrado.', says: 'Lá na cidade tem um goleiro que não deixa nada passar pelo chão.', by: 0, close: 1.25 },
    { arena: 'luzes', who: [{ id: 'voce', act: 'arranque', at: .3 }], text: 'A cidade acende antes da hora. Ninguém mais espera a noite.', close: 1.6 } ] },
  { title: 'Luz que desce', panels: [
    { arena: 'luzes', who: [{ id: 'farol', act: 'lamento', at: .7 }, { id: 'voce', act: 'festa', at: .6 }], text: 'A bola passou por cima. O estádio levou um segundo para entender.' },
    { arena: 'luzes', who: [{ id: 'farol', act: 'olhar', at: .4 }], text: 'Farol aponta para o mar.', says: 'Sigo as luzes há anos. Todas apagam primeiro no porto.', by: 0, close: 1.2 },
    { arena: 'porto', who: [{ id: 'bigorna', act: 'provocando', at: .6 }], text: 'No cais, alguém bate aço contra aço.', close: 1.4 } ] },
  { title: 'Aço também entorta', panels: [
    { arena: 'porto', who: [{ id: 'bigorna', act: 'derrota', at: .8 }, { id: 'voce' }], text: 'Bigorna larga a luva no chão.', says: 'Levei para o templo três caixas. Não perguntei o que tinha dentro.', by: 0 },
    { arena: 'porto', who: [{ id: 'fagulha', act: 'festa_arqueiro', at: .8 }], text: 'Fagulha abriu uma delas.', says: 'Poderes. Engarrafados. Aqueles que caem no campo!', by: 0, close: 1.2 },
    { arena: 'costa', who: [{ id: 'mare', act: 'subida', at: .3 }], text: 'A última caixa foi vista na praia, com a maré alta.', close: 1.7 } ] },
  { title: 'A água devolve', panels: [
    { arena: 'costa', who: [{ id: 'mare', act: 'festa_reverencia', at: .8 }, { id: 'voce' }], text: 'Maré perdeu sorrindo.', says: 'Eu pulo em tudo. É assim que se perde o chão.', by: 0 },
    { arena: 'costa', who: [{ id: 'voce', act: 'pegar', at: .4 }], text: 'A caixa estava vazia. No fundo, o desenho de um sol coberto.', close: 1.2 },
    { arena: 'laje', who: [{ id: 'majestade', act: 'festa_estatua', at: 1.2 }], text: 'Do alto da laje dá para ver o templo. Quem manda lá cobra entrada.', close: 1.4 } ] },
  { title: 'A coroa fica', panels: [
    { arena: 'laje', who: [{ id: 'majestade', act: 'lamento', at: .6 }, { id: 'voce', act: 'festa_silencio', at: .8 }], text: 'O varal ainda balança.', says: 'Fique com a laje. A coroa eu levo.', by: 0 },
    { arena: 'laje', who: [{ id: 'cerol', act: 'olhar', at: .5 }], text: 'Cerol recolhe a linha.', says: 'O trem das nove não existe mais. Mesmo assim, ele passa.', by: 0, close: 1.2 },
    { arena: 'estacao', who: [{ id: 'maquinista', act: 'festa_peito', at: .8 }], text: 'Última estação. O sinal ficou verde sozinho.', close: 1.4 } ] },
  { title: 'Fim da linha', panels: [
    { arena: 'estacao', who: [{ id: 'maquinista', act: 'sofrer', at: .5 }, { id: 'voce' }], text: 'O relógio da estação voltou a andar.', says: 'Atrasei. Então ainda dá tempo.', by: 0 },
    { arena: 'estacao', who: [{ id: 'eco', act: 'provocando', at: .5 }], text: 'Eco repete o que ouviu no vagão vazio.', says: 'Setenta e duas. Setenta e duas. Setenta e duas estrelas.', by: 0, close: 1.2 },
    { arena: 'serra', who: [{ id: 'voce', act: 'cansado', at: .8 }], text: 'O trem sobe até onde o ar acaba.', close: 1.7 } ] },
  { title: 'O tempo abriu', panels: [
    { arena: 'serra', who: [{ id: 'temporal', act: 'festa_raio', at: 1 }, { id: 'voce' }], text: 'A chuva parou no meio do caminho entre a nuvem e o chão.', says: 'Eu mudo quando empata. Ele muda quando perde.', by: 0 },
    { arena: 'serra', who: [{ id: 'condor', act: 'festa_luneta', at: 1 }], text: 'De lá de cima se vê o portão do templo aberto.', says: 'Ele está esperando. Faz um ano.', by: 0, close: 1.2 },
    { arena: 'templo', who: [{ id: 'eclipse' }], text: 'Vinte e três jogos. Falta um.', close: 1.3 } ] },
  { title: 'Amanhece', panels: [
    { arena: 'templo', who: [{ id: 'eclipse', act: 'festa_joelhos', at: 1 }, { id: 'voce' }], text: 'Pela primeira vez, Eclipse olhou para cima.', says: 'Então é assim que amanhece.', by: 0 },
    { arena: 'terrao', who: [{ id: 'nene', act: 'vitoria', at: 1 }, { id: 'pipoca', act: 'festa_samba', at: 1 }], text: 'Na vila, as luzes dos postes apagaram sozinhas. Não precisava mais delas.' },
    { arena: 'costa', who: [{ id: 'voce', act: 'olhar', at: .5 }], text: 'O sol voltou inteiro. À noite, porém, a lua não apareceu.', close: 1.3 } ] },
];
