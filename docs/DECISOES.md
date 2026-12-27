# Decisões do Fominha (antes, Finta 26)

A mais recente fica em cima. Cada decisão diz o que foi escolhido e por quê.

## 26/12/2026

**Etapa 18, poderes com efeito de cinema (26/12/2026).** Pedido: refazer o visual dos 20 poderes para brilhar no close, sem mudar o que cada um faz.

- **Fogo e fumaça vêm de simulação feita aqui no Blender** (`assets-src/real/efeitos`: `fluido.py` simula, `folhas.py` monta), nada baixado. São 64 momentos em quatro folhas cinza, 135 KB no total. A cor é do poder, então a mesma chama serve ao fogo e ao turbo.
- **Base em `energia.ts`**, um desenho por tipo: partículas viradas para a lente, faixas em 3D que também se viram, marcas no chão, pedaços sólidos (pedra, folha, elo, cristal) que quicam e recebem a luz da arena, e a casca em volta da bola. Uma única lâmpada colore grama, muro e pernas.
- **Cada poder tem uma forma só dele:** fogo com explosão, corrente com âncora, broca de aço, corpo de serpente com escamas, lâminas do bumerangue, nuvem e raio do trovão, dois túneis no redemoinho, blocos que sobem na barreira, gelo com cristais, placas na fortaleza. Nada de anéis iguais com outra cor.
- **Cinco momentos no chute:** carga no pé, golpe, voo, fim e o que fica no chão. No toque congelado o efeito segue vivo, porque é a hora em que a câmera chega perto.
- **O que não pode acontecer:** esconder a bola ou anunciar onde a do redemoinho vai sair. A miragem segue com a pista de antes: só a bola real leva o rastro do atleta, e ela é sempre a do meio. A lâmpada fica sempre na cena, apagada quando não há poder: tirá-la obrigaria a placa a reaprender todos os materiais.
- **"Menos movimento"** mantém forma e aviso de cada poder, sem partículas nem clarões. Qualidade baixa usa metade das partículas.
- **Tempo negativo:** se o relógio recuava no recomeço, as molas do corpo desmontavam o atleta. O passo agora nunca é menor que zero.
- **Medido:** cerca de 6 ms por quadro em 1080p na GTX 1650, com cada um dos 20 poderes ativo; 7,19 MB no primeiro carregamento.

**Etapa 17, câmera de cinema (26/12/2026).** Pedido: closes, câmera lenta e replay no gol e nos poderes, sem baixar nada.

- **O tempo só dobra quando ninguém está no controle:** toque de poder já congelado, bola já dentro e replay. Os passos da física são os mesmos, só chegam mais devagar, então dificuldade, recordes e partidas repetidas não mudam. Exceção curta: 0,24 s ao ganhar um poder que não é chute.
- **No online o ritmo é o de sempre** (os dois lados precisam andar juntos); fica só o close de quem marcou. Treino, desafios, laboratório e primeira partida também seguem sem câmera lenta. "Câmera de cinema" desligada ou "Menos movimento" ligado: volta a vista de lado e o replay simples.
- **A lente gira o conjunto em torno do lance** (`Rig` em `mundo.ts`); sem giro é exatamente a vista de lado. O cenário e as luzes andam junto (`Arena.turn`, `Lamps.yaw`), porque o fundo foi feito para ser visto de frente e o chão estourava contra a luz.
- **Planos** (`camera.ts`): poder, de frente e de baixo, girando no toque congelado; gol, de trás da rede e depois quem marcou; replay (`plan` em `reprise.ts`): toque, voo quando é longo, gol por trás da rede, e no clipe também a festa. Perto da trave a câmera passa para o lado do campo.
- **O pé que cobre a bola** é calculado para a vista de lado e limitado ao alcance da perna; sem isso o corpo fugia do lugar na câmera lenta.
- **Prova:** `tests/camera.test.ts` (104 poderes, 51 gols, 39 replays). Para filmar por script em navegador invisível, usar a captura de tela do navegador: copiar a tela do jogo para outra tela trava a placa.

**Etapa 16, movimento capturado (26/12/2026).** Aprovado: 35 arquivos da universidade Carnegie Mellon (CMU) e o pacote de futebol de Anderson Rohr. Os arquivos originais ficam em `material-baixado/movimento/`, nunca no git; o pacote de futebol não pode ser redistribuído.

- **O movimento gravado vira os mesmos números do esqueleto do jogo** (inclinação, quadril, tronco, braços, pés), com cinco novos: quadril inclinado, tronco de lado, quadril deslocado e joelhos abertos. Assim continuam valendo a trava do pé no chão, o encontro do pé com a bola e as medições automáticas.
- **O comando não espera a animação.** O preparo do chute gravado é longo; o jogo mostra o fim dele e o pé toca a bola no mesmo instante de antes. O corpo termina o gesto depois, se nada mais for pedido.
- **Corrida com a passada de verdade.** Passada de 1,53 altura (antes, 1,36) e pé caindo quase sob o quadril. Nas seis partidas de teste, apoios que escorregam: de 12 para 0.
- **Com movimento da CMU:** corrida, salto parado e correndo, pousos, freada, chute em corrida, chute de primeira, mortal e reverência. **Com o pacote de futebol:** chute normal, rasteiro, alto e com poder, a comemoração curta (soco no ar), De joelhos, vitória e a defesa em cima da linha. O gesto da corrida foi ampliado de propósito, porque a câmera fica longe.
- **Testado e recusado:** andar para trás (lento demais), tropeço (era um salto com giro), tristeza (só caminhada) e robô (o nosso é melhor). Do pacote de futebol ficaram de fora conduções, embaixadinhas, lateral, cartões e marcação: não há esses lances no jogo, e embaixadinha sem bola fica estranha. A estrela ficou para quando houver comemorações novas.
- **À mão, por falta de gravação livre:** cabeceios, chute no ar, poderes e as outras comemorações.

**Etapa 15, polimento (26/12/2026).** A pedido: fundos, luz, personagens, roupas, personalização, efeitos sonoros e o placar com defeito.

- **O defeito do placar era a abertura.** Em início lento o filme de abertura começava duas vezes e deixava faixas pretas por cima do menu e do jogo. Agora só começa uma vez.
- **Placar novo.** Cada lado tem um bloco com a cor do time, cabem dois dígitos, jogo longo mostra minutos e o gol acende o lado de quem fez. Se as camisas são parecidas, o rival usa outra cor. A mesma cor aparece sobre a cabeça do atleta e nos poderes.
- **Sons fabricados, não sintetizados na hora.** `src/audio/oficina.ts` modela o que produz cada som (couro, trave de aço, grama, terra, gelo, tambor, corda, garganta) e `forja.ts` faz tudo numa tarefa separada enquanto o jogo abre. São 83 sons em 161 versões, 19 instrumentos para a música e o eco de cada lugar. Nada é baixado. O som sai do lado certo da tela e toque leve soa abafado, não só baixo.
- **A torcida tem voz.** Murmúrio, "uuuh" na trave, lamento, canto, palmas e explosão são dezenas de vozes somadas.
- **Gente de verdade no cenário.** As pessoas foram postas nas cenas do Blender em dois gestos e cada lugar foi fotografado duas vezes, calmo e em festa. O jogo troca uma foto pela outra, pessoa por pessoa. A torcida recortada saiu, e o quadro ficou mais leve: de 3,9 a 4,8 ms em 1080p (antes, até 7,3).
- **O fundo sai de foco.** Cenário mais escuro, levemente desfocado e com névoa, para o atleta saltar à frente. Contraste do branco da bola: de 7,7 a 12,9 no típico; nos 5% piores, de 3,2 (Serra) a 7,4.
- **Foto que falha é pedida de novo**, até três vezes. Antes o lugar ficava com o céu preto.
- **Vestiário.** Camisas, shorts e meias fotografados num manequim reto; a peça escolhida chega com giro, som e brilho da raridade.

**Etapa 14, versão realista (26/12/2026).** A pedido: qualidade visual inspirada no Mortal Kombat, feita no Blender, com abertura e carregamento profissionais. A pintura chapada e o muro de campinho saem; o nome, a letra e a ideia do jogo ficam.

- **O que veio de lá.** Atleta de corpo inteiro com músculo, poros e cabelo em fios; muita luz recortando o corpo e pouco brilho no resto; cenário fotografado em camadas atrás de uma câmera lateral fixa; interface de ferro escuro, osso, âmbar e vermelho. Nenhum personagem, símbolo ou letra do Mortal Kombat foi usado.
- **O atleta parte de um corpo realista.** A malha, a pele e o rosto de base são do MakeHuman (domínio público), refeitos no Blender com os ossos do jogo, clavículas e cinco expressões. Vestido, tem de 80 a 110 mil triângulos (antes, 25 mil); a placa aguenta com folga.
- **Arena é foto com vida na frente.** Cada lugar é renderizado no Blender em duas camadas de distância, com luz de verdade. Torcida, bandeiras, chamas, trem, peixes, neve e chão com relevo e reflexo são do jogo. Só a arena que vai ser jogada é baixada.
- **O fundo abaixa a voz perto da bola**, por cálculo, para a foto não esconder o jogo. Contraste do branco da bola com o que está atrás: de 7,8 a 14,3 no típico. Nos 5% piores pontos fica entre 3,2 (Serra) e 7,5, abaixo dos 7 que a Etapa 12 alcançava.
- **Abertura filmada pelo próprio jogo.** Quatro cortes (chuteira, costas, rosto, chute na lente) com o craque que a pessoa montou, e o nome em metal. Dura cerca de nove segundos, qualquer botão pula, e quem pede menos movimento vai direto ao menu.
- **O carregamento é a primeira cena**, não uma barra: o túnel, a lâmpada falhando e o craque de costas. O atleta e a sala são preparados em paralelo atrás dela.
- **Os menus acontecem no túnel do estádio**, em tempo real, com a cor mudando conforme a tela.
- **O gol fala do lado contrário de quem comemora**, para não cobrir o atleta.
- **Perna e braço têm o mesmo tom.** A foto da pele era mais escura nas pernas; o jogo corrige.

**Etapa 13, identidade própria e cabeceio (26/12/2026).** A pedido: auditoria jogando, nome e menu autênticos, corpos sem atravessar nada e um botão de cabecear.

- **O jogo se chama Fominha.** É a palavra da pelada para quem não solta a bola, e aqui ninguém tem para quem passar. Lema: "Um contra um. Ninguém passa a bola." Nome e lema ficam em `src/data/nome.ts`. Uma busca simples não achou jogo com esse nome na Steam nem no Google Play; isso não substitui uma consulta de marca. Saves, códigos `F26-` e o endereço continuam os mesmos, para ninguém perder nada.
- **O menu é um muro de campinho.** O nome e as opções são pintados na cal, as telas são cartazes lambe-lambe, o placar é de placas penduradas no prego. Saem o azul-escuro com verde-limão, o itálico condensado, os cantos arredondados e o brilho, que são a cara de interface genérica.
- **A letra foi desenhada para o jogo.** `tools/letreiro.py` gera a fonte com pincel de abridor de letras, duas versões de cada letra que se alternam, acentos e algarismos de largura igual. São 15 KB.
- **Cada tela tem seu par de tintas e seu trecho do muro**, sempre os mesmos. Vermelho é o nome, amarelo é a ação principal.
- **Cabecear tem botão próprio** (F ou K, Y ou RB, "Cabecear" no toque). Em pé sai firme, subindo no pulo sai reto, na descida vai para o chão, e atrás de bola baixa vira peixinho. Encostar a cabeça sem o botão continua valendo como antes. O modo clássico não muda.
- **Ninguém entra em nada.** Trave, plataformas e o outro jogador empurram o corpo para fora no mesmo passo. Bola presa entre dois jogadores também não junta os dois.
- **O joelho cede antes de o quadril andar.** Perna reta arrastava o corpo atrás do pé. O maior salto do quadril entre dois quadros caiu de 17,2% para 8,5% da altura.
- **A barra da camisa fica na frente do short.** Com a coxa levantada, o short furava a camisa em todos os uniformes. O pano solto agora vem alguns centímetros para perto da câmera, sem mudar a silhueta.
- **O ruído da parede vem pronto.** Calcular reboco, sombra de árvore e terra ponto a ponto levava o menu a 7,5 ms em 1080p. Guardado numa textura de 512 por 512, são 3,8 ms.
- **Ensaio com as mesmas luzes.** A roupa nova era preparada numa cena sem as luzes do menu, e a placa refazia o trabalho. A parada ao vestir uma camisa animada pela primeira vez caiu de cerca de 350 ms para cerca de 80 ms.

**Etapa 12, direção de arte (26/12/2026).** A pedido: mais beleza, menos texto, peças raras com vida própria, menu e carregamento novos. Referências: Hi-Fi Rush (mundo 3D pintado como 2D, rosto com sombra própria), Guilty Gear Xrd (controle fino do limite da sombra), Rocket League (a peça rara é desejada porque se mexe). Regras que ficam valendo:

- **Sombra tem cor.** Ela é mais funda e mais saturada que a luz, nunca cinza. O contorno puxa a cor da peça.
- **A raridade se vê sem ler.** Comum é tecido liso. A partir de Épica entram degradê, furta-cor, metal, lava, galáxia, aurora e outros, 18 acabamentos em `src/data/acabamentos.ts` e `src/render/acabamento.ts`. Mítica em diante solta luz do corpo, uma só por pessoa, para não virar ruído. "Menos movimento" para tudo.
- **Uma decisão por tela.** Verde-limão só para a ação principal, branco para o que está escolhido, cor de raridade só nas peças. Detalhe fica a um toque.
- **Peça, rival e arena aparecem em imagem.** `node tools/miniaturas.ts` fotografa tudo com o próprio jogo. Mudou uma peça, roda de novo com o nome da categoria.
- **O cenário tem cor, mas abaixa a voz perto da bola.** Medido nas 11 arenas: o branco da bola fica no mínimo 7 vezes mais claro que o fundo em volta em 95% dos pontos.
- **Roupa nova é ensaiada fora de cena.** Um terceiro atleta veste a peça e prepara os materiais; a tela não para mais (antes, até 1,9 s na primeira vez; agora, até 0,2 s).
- **A arena também é preparada atrás do menu**, com câmera própria, porque a lista de luzes pertence ao par cena e câmera. O cartão de confronto espera por ela. Na primeira visita, a maior parada ao entrar na partida caiu de 2,4 s para 0,4 s. No modo reserva (WebGL 2) ainda há uma parada de cerca de 6 s no cartão de confronto, só na primeira vez.

**Física nova ligada por padrão, física atual a um botão.** Em Ajustes ou no Laboratório dá para voltar à do jogo publicado, que continua idêntica passo a passo. Os números da nova ficam em `finta/src/sim/feel.ts`.

**A distância da bola também decide o chute.** Com a regra do plano, toda bola parada saía rasteira, porque o pé a encontra sempre no mesmo quadro. Agora a bola embaixo do corpo sai rasteira e a bola na ponta do pé sobe.

**Medidas da Etapa 4:**

| Medida | Resultado | Meta |
| --- | --- | --- |
| Fácil, Difícil e Profissional contra Normal, 1.000 partidas cada | 27%, 78% e 84% de vitórias | ordem mantida |
| Um lado ganha o mesmo poder duas vezes por partida, níveis iguais, 120 a 400 partidas | de 43% a 58% de vitórias | até 60% |
| Resposta ao andar | no mesmo passo | até dois quadros |
| Pulo: toque curto, segurando, jogo atual | 41, 91 e 91 px | segurar igual ao atual |

**Vestiário em dados.** Cada peça é uma linha em `finta/src/data/wardrobe.ts`: nome, raridade, coleção, molde e cores. Os moldes saem de `assets-src/atleta.py` com `--set cabelos`, `cabeca`, `roupas` ou `costas`. Cada conjunto só é baixado quando o visual precisa dele.

**Coleção abre peça por peça.** Antes, vencer um capítulo abriria tudo de uma vez. Agora cada estrela do capítulo aproxima a próxima peça, e a peça fechada mostra quanto falta.

**Medidas da Etapa 5:**

| Medida | Resultado | Meta |
| --- | --- | --- |
| Peças antigas com o mesmo nome e número | 136 de 136 | todas |
| Peças abertas para quem começa | 42 | cerca de 35 |
| Trocar uma peça | 2 ms na média, 10 ms no pior de 52 | até 100 ms |
| Atleta mais pesado em 200 sorteios | 25,3 mil triângulos | 25 mil |
| Visuais sorteados conferidos por imagem | 208, sem peça atravessada | 200 |
| Todos os moldes juntos | 4,4 MB | |

**A dica do rival precisa ser verdade.** `tools/rivais.ts` põe cada rival contra alguém que segue a dica e contra alguém que faz o contrário. No fim, seguir a dica rende em média 22 pontos percentuais a mais de vitórias, em 40 partidas por lado. O teste da carreira falha se a média cair abaixo de 11, ou se mais de um rival punir quem segue a dica.

**Um caderno só para contratos, desafios e conquistas.** `meta/diary.ts` lê os eventos da partida e anota o que houve. Contratos e desafios são perguntas a esse caderno, sem código na partida. Todos os 27 objetivos aconteceram em 76 partidas simuladas.

**Ritmo medido.** Com 60% de vitórias: nível 5 em 9 partidas, 10 em 27, 20 em 95, 30 em 202, 50 em 530. A tabela do plano dizia 10, 32, 103, 214 e 556.

**Teto de luz no fundo.** Tudo que fica atrás da bola passa por uma curva que segura a luminância em 0,092, sem mudar a cor. É o que garante 7 para 1 contra a bola branca em qualquer cenário novo, sem ajustar um por um. Só lâmpadas de verdade escapam, porque são pontos. Medido em janelas do tamanho da bola, na área de jogo das dez arenas: mediana de 9,6 a 16,4. De 1,5% a 6,9% das janelas ficam abaixo de 7: são as que pegam trave, atleta, plataforma ou refletor.

**Cenário por código.** As dez arenas são desenhadas na hora em que o lugar abre (4 a 9 ms de montagem) e descartadas na troca. Nenhum arquivo por arena, contra a meta de até 5 MB cada.

**Replay por fotos da partida.** Cada passo guarda uma cópia leve do estado, e o replay só redesenha. Nada é simulado de novo, então o replay não pode divergir do gol.

**Tempo de quadro medido.** 1920×1080, placa da família da GTX 1650, WebGPU, partida com o visual mais pesado: 5,3 ms na alta (pior 6,3), 5,3 na média, 2,9 na baixa. A meta era 8,3.

**Desafios provados por um jogador automático.** Cada um dos 30 desafios é uma linha de dados, e o teste só aceita um desafio que alguém consiga cumprir apertando botões. Na primeira versão cinco eram impossíveis ou quase: alvo coberto pela plataforma, chute do rival que nem entrava no gol. Foram redesenhados até serem cumpridos, e todo chute da Muralha entra se ninguém defender.

**Festa de poderes com poder solto.** Aumentar só a frequência não mudava o jogo: em quatro partidas o jogador automático pegava um ou dois poderes, porque pegar um poder exige mirar nele. Na festa os poderes ficam maiores, mais baixos e basta a bola encostar. O mesmo teste passou de 1 para 14.

**Dia e semana pela data, sem servidor.** A data vira semente, então todos recebem a mesma situação. O dia fica gravado na partida quando ela começa: terminar depois da meia-noite conta para o dia em que começou. Não há sequência de dias nem perda por faltar.

**Trilha própria, sem Tone.js.** O plano previa a biblioteca. Um sequenciador pequeno, sobre o áudio que o jogo já tinha, resolve o que é preciso: dez temas em padrões de 16 passos e camadas que entram e saem. Medido sem ouvir: volume médio entre -15 e -21 dB antes do ajuste, nivelado por tema, sem estouro de sinal inválido.

**Narração pela voz do aparelho.** Só são usadas vozes instaladas no próprio aparelho, então nenhum texto sai dele e funciona sem internet. O custo é que a voz muda de aparelho para aparelho e pode soar robótica. Sem voz no idioma, o jogo fica em silêncio. Pode ser desligada nos Ajustes.

**A frase em português é a chave.** `tools/textos.ts` lê o código e lista todo texto visível; o teste falha se faltar tradução ou se uma lacuna `{n}` não bater. Os idiomas só são baixados quando escolhidos (23 kB cada). As traduções foram feitas por mim e pedem a leitura de alguém nativo.

**Primeira partida sem tela de treino.** O rival espera ao lado do gol até o primeiro gol sair. Quem marca só andando ainda aprende a chutar e a pular, com o jogo correndo.

**Sem internet, uma versão por vez.** Na montagem, a lista de arquivos sai da pasta já gravada e vira o conteúdo do `sw.js`. Ou a versão inteira é guardada, ou nada é. Uma versão nova espera o jogo ser fechado, para nunca misturar arquivos de duas. `node tools/offline.ts` prova: abre o jogo, desliga o servidor e abre de novo. Primeiro carregamento: 6,1 MB, já com a cópia guardada (meta 8).

**Alto contraste não depende só de cor.** Azul contra laranja, triângulo contra quadrado, anel cheio contra tracejado. O ritmo da partida (100%, 85% ou 70%) muda só a velocidade do relógio do jogo; as regras e a física são as mesmas.

**Trailer feito pelo jogo.** `tools/trailer.ts` procura, por semente, partidas com gols bonitos, joga de novo e filma. Mudou o visual, é só rodar outra vez.

**Medidas da Etapa 10.** GTX 1650, 1080p, alta, visual mais pesado: 5,1 a 5,4 ms nas dez arenas, 95% até 6,2 (meta 8,3); na baixa, 3 ms. São médias de blocos de 8 quadros; esperando a placa a cada quadro, a mediana sobe para 10 ms. Memória de vídeo: 92 MB (meta 400). Contra o nível normal, em 1.000 partidas cada: fácil 27% de vitórias, normal 52%, difícil 78%, profissional 84%.

**Online por previsão e correção, sem servidor.** Os dois aparelhos jogam a mesma partida. Cada um age na hora, supõe que o outro continua fazendo o mesmo e, quando o comando real chega diferente, volta ao passo do erro e joga de novo. Entre a tecla e o campo há 3 passos (50 ms), o que esconde redes de até uns 40 ms sem correção nenhuma. Gol, poder e fim só são anunciados quando ninguém mais pode desfazê-los. A cada segundo os dois comparam a partida; se diferir, vale a do anfitrião. Testado com rede simulada de 20 a 110 ms, até 15% de perda e mensagens fora de ordem, e com ligação de verdade entre duas páginas no mesmo computador. **Não testado entre duas redes.**

**Convite copiado à mão, sem Trystero.** O plano previa a biblioteca, que usa servidores públicos de terceiros para apresentar os jogadores. Dois códigos trocados em qualquer conversa fazem o mesmo. O único serviço externo é um servidor STUN público da Cloudflare, que diz a cada aparelho qual é o seu endereço na internet; a partida não passa por ele. Sem um servidor de repasse, algumas redes de empresa e de celular não conseguem ligar. A tela avisa que um jogador pode ver o endereço de internet do outro.

**Arena própria sempre espelhada.** Quem monta coloca as plataformas em uma metade; a outra é o espelho. Assim nenhum lado começa em vantagem. Quarenta campos ao acaso: 4 gols por partida e a bola nunca ficou mais de 2,5 s no mesmo lugar.

**ABISSAL ajustado por medida.** A primeira dica (jogar rasteiro) não ajudava. Medidos os quatro estilos contra ele, a dica virou a que funciona: levantar a bola dá 77% de vitórias, apertar dá 38%.

**Animação em código, não em arquivos do Blender.** As 40 animações e as 16 comemorações são poses com tempo em `finta/src/render/clips.ts`. Assim o pé acha o chão e a bola sozinho, e nenhum comando espera uma animação. O corpo, as roupas e os cabelos continuam vindo do Blender.

**Medidas da Etapa 3**, em 6 partidas simuladas:

| Medida | Resultado | Meta |
| --- | --- | --- |
| Apoios de pé que deslizam mais de 1% da altura | 9 de 3.200 | nenhum |
| Deslize médio por apoio | 0,02% | menos de 1% |
| Giro das juntas em 99,9% dos quadros | até 38° (58° no chute) | sem salto visível |
| Braços e pernas dentro do corpo, nas 56 animações | nenhum caso | nenhum |

Os 9 casos aparecem quando o rival troca de lado várias vezes em menos de meio segundo.

**Tipo físico é novo, pintura continua.** No jogo publicado, a categoria "corpo" era pintura do rosto. Ela mantém os números. O tipo físico (leve, atlético, forte) entra como campo novo, só no desenho.

**Proporção B.** O pedido foi seguir sem interrupção, então entrou a versão recomendada: 110 px, 4,8 cabeças.

**O jogo novo é uma página própria em `finta/`.** As regras ficam em `src/sim/` e `src/ai/`, sem tela, som nem relógio. A ponte com o jogo antigo saiu. Dez partidas comparadas passo a passo com o jogo publicado deram resultado idêntico, com os oito poderes em uso.

**Curva de nível nova desde já.** O próximo nível custa 250 + 90 × nível. Quem tem save antigo mantém o número do nível, as peças abertas, os títulos e os degraus vencidos. Os saves antigos não são apagados.

**Endereço de teste (passo 11 da Etapa 2) não foi criado.** O GitHub Pages deste repositório publica um endereço só, a partir da `main`. Publicar um teste mudaria o site atual.

**A prova visual da Etapa 1 fica em `finta/` e joga a partida de verdade.** Ela serve a pasta `Finta 26/` sem alterar nada e troca só o desenho. Assim a comparação lado a lado é da mesma jogada. Para abrir: `npm --prefix finta install` na primeira vez, depois `npm --prefix finta run dev` e http://localhost:5226.

**O atleta é gerado por script no Blender.** `assets-src/atleta.py` cria o corpo, as roupas, os três cabelos e a coroa, e grava `finta/public/assets/atleta.glb`. Mudou o script, roda de novo e o jogo recebe o modelo novo.

**As seis ações são calculadas por código, não gravadas como clipes no Blender.** O pé precisa bater no ponto de contato da física, que muda com a proporção, o lado e o lugar no campo. Calculando a perna a cada quadro, isso acontece por construção.

**A caixa da física acompanha a proporção escolhida.** A mantém a altura de hoje, B tem 110 px e C tem 124 px. A altura do pulo não muda. Na Etapa 2, os rivais precisam ser reequilibrados para a proporção aprovada.

**A atualização acontece na branch `evolucao`.** Ela parte do commit `7e90c32`, que já traz a prévia da Escada do Eclipse. A `main` continua sendo o site publicado e só recebe a versão nova quando ela for aprovada.

**A ideia do jogo não muda.** Futebol de 1 contra 1 visto de lado, com andar, pular e chutar. Sem finta e sem botões novos. O trabalho melhora física e visual e aumenta o conteúdo.

**Caminho técnico: TypeScript com Three.js, em 2.5D, sujeito à prova visual da Etapa 1.** Se ela não agradar ou não rodar bem, vale o plano B descrito no plano mestre.

**A pasta `Finta 26/design/` fica fora do git.** O repositório é público e a pasta já tinha ficado fora do commit da prévia. Ela existe só no computador, então precisa de uma cópia de segurança à parte.

**Todos os testes rodam no GitHub antes de publicar.** `tests/todos.cjs` roda os nove arquivos ao mesmo tempo. Antes, só `match.cjs` era conferido.

**Skills instaladas só neste projeto, em `.claude/skills/`, fora do git.** Conteúdo lido antes de instalar.

| Origem | Versão | Licença | Skills |
| --- | --- | --- | --- |
| EL4CTEO/blender-skills | `04fbfe6` | MIT | blender-core, character-rigging, clothing, hair-grooming, facial-shapekeys, animation, stylized-npr, export-pipelines, game-optimization, asset-qa |
| majidmanzarpour/threejs-game-skills | `def2d5b` | MIT | aaa-graphics-builder, aaa-vfx-builder, gameplay-systems, debug-profiler, qa-release, game-ui-designer |
| gamedev-skills/awesome-gamedev-agent-skills | `2edd54a` | Apache-2.0 | game-feel, ai-behavior-trees-utility-ai, input-systems, save-systems, audio-design |
