# Finta 26: plano mestre

Versão 2, 26 de dezembro de 2026. Proposta para aprovação. Nesta versão a ideia do jogo não muda: saem a finta e os comandos novos, e entram mais física e mais conteúdo. O trabalho acontece na branch `evolucao`, e as escolhas ficam em [DECISOES.md](DECISOES.md).

## Índice

1. [Resumo](#1-resumo)
2. [Diagnóstico do jogo atual](#2-diagnóstico-do-jogo-atual)
3. [Estudo de linguagem e engine](#3-estudo-de-linguagem-e-engine)
4. [Ferramentas: vídeo, repositórios, skills e assets](#4-ferramentas-vídeo-repositórios-skills-e-assets)
5. [O jogo que vamos fazer](#5-o-jogo-que-vamos-fazer)
6. [Catálogo de conteúdo](#6-catálogo-de-conteúdo)
7. [Economia e ritmo de recompensas](#7-economia-e-ritmo-de-recompensas)
8. [Arquitetura](#8-arquitetura)
9. [Etapas de implementação](#9-etapas-de-implementação)
10. [Metas de desempenho e qualidade](#10-metas-de-desempenho-e-qualidade)
11. [Riscos e cuidados legais](#11-riscos-e-cuidados-legais)
12. [Decisões que dependem de você](#12-decisões-que-dependem-de-você)
13. [Fontes](#13-fontes)

---

## 1. Resumo

### O que não muda

- Futebol arcade de 1 contra 1, visto de lado, até cinco gols ou o fim do tempo.
- Os mesmos comandos: andar, pular e chutar. **Nenhum botão novo.**
- Poderes conquistados acertando o alvo com um chute direto.
- Escada do Eclipse, copa, rivais atuais e DEUS no topo.
- Visual nunca muda a física.

O plano melhora o que já existe e aumenta o que há para ver, vestir, enfrentar e jogar.

### A proposta

**Recomendação:** migrar para **TypeScript com Three.js**, em 2.5D. Os personagens e arenas passam a ser 3D com acabamento de desenho animado, e o jogo continua sendo disputado de lado, em duas dimensões. O Blender, que já está instalado neste computador, vira a fábrica de personagens, roupas e animações.

**Por que mudar o desenho:** hoje cada peça de roupa ou cabelo precisa ser desenhada à mão em três vistas. Em 3D, uma peça modelada uma vez funciona em qualquer ângulo, animação, câmera e replay.

**Por que não mudar de linguagem por velocidade:** a simulação inteira custa 0,026 ms por passo, contra 16,7 ms disponíveis. O limite do jogo hoje é arte, animação e conteúdo.

**O que se aproveita:** regras da partida, IA, poderes, copa, saves, textos, direção de arte e testes. O que se substitui é o desenho.

**O que mais falta no jogo:**

- A física é simples: corrida sem aceleração, chute quase sempre igual e bola sem giro.
- 78 das 136 peças já começam abertas, e o resto, fora DEUS, abre em cerca de 17 a 32 partidas. A carreira acaba antes de criar vínculo.
- Há quatro rivais, três arenas, oito poderes e cinco tarefas de treino. O plano leva a 26 rivais, 10 arenas, 20 poderes e 30 desafios de habilidade.

**Ordem das etapas:**

| Etapa | Nome | Resultado que você consegue jogar ou ver | Tamanho |
| --- | --- | --- | --- |
| 0 | Proteger e preparar | Branch `evolucao`, testes e ferramentas prontos | P |
| 1 | Prova visual | Um atleta e DEUS em 3D dentro de uma partida real. **Decide se seguimos** | M |
| 2 | Fundação em TypeScript | Mesmo jogo, mesma física, código novo e movimento mais liso | G |
| 3 | Personagem e animação | Atleta com cerca de 40 animações, rosto expressivo, cabelo e roupa com balanço | G |
| 4 | Física e poderes | Corrida, bola, chute e corpo a corpo melhores, com os mesmos botões, e 12 poderes novos | G |
| 5 | Vestiário | Personalização completa em 3D | G |
| 6 | Arenas, luz, câmera e efeitos | 8 arenas da carreira, replay do gol | G |
| 7 | Carreira | 8 capítulos, 24 rivais, estrelas e recompensas | G |
| 8 | Conquistas, álbum e modos | 48 conquistas, 30 desafios de habilidade, variações de partida, 1 contra 1 local | M |
| 9 | Interface, som e primeira hora | Menus finais, narração, trilha, tutorial | M |
| 10 | Polimento e lançamento | Versão pública 1.0 em computador e celular | M |
| 11 | Depois do lançamento | Online, temporadas, versão para baixar | G |

Os tamanhos são relativos entre si (P, M, G). Não há prazo em dias, porque ele depende do resultado da Etapa 1 e do tempo que você tiver para testar e aprovar.

---

## 2. Diagnóstico do jogo atual

Feito lendo o código e os documentos de design, jogando a versão `?fatia=1` no navegador e rodando os nove arquivos de teste. Todos passaram.

### 2.1 A proposta

Futebol arcade de 1 contra 1, visto de lado, em partidas curtas, por tempo ou até cinco gols. O jogador cria um craque, sobe a Escada do Eclipse contra rivais com estilo próprio e busca a coleção DEUS. A regra que o projeto protege desde o início é boa e permanece: **visual nunca muda a física**.

### 2.2 O que já é forte

| Ponto | Onde está |
| --- | --- |
| IA que só enxerga o que uma pessoa veria, com atraso e erro por nível | `ai.js` |
| Rivais que mudam escolhas, nunca as regras | `rivals.js` |
| Física em passo fixo de 60 Hz, separada do desenho | `app.js`, função `advancePhysics` |
| Contato do pé igual no desenho e na física | `athlete.js`, função `contact` |
| Menu em forma de cartaz da próxima partida | `hub.js` |
| Bíblia de arte com medidas, luz e regras claras | `design/ART-BIBLE.md` |
| Som todo sintetizado, com um material por evento | `audio.js` |
| Testes que jogam partidas inteiras e comparam quadro a quadro | `tests/` |

### 2.3 O que limita o jogo

| # | Problema | Evidência | Etapa |
| --- | --- | --- | --- |
| 1 | Personagem pequeno na partida | 92 px em um campo de 630 px de altura, ou 15% da tela sem zoom | 1 |
| 2 | Aparência de boneco de papel: tronco rígido, braços encaixados, rosto parado | Folha de poses gerada nesta análise | 3 |
| 3 | Distância grande entre o jogo e a prancha DEUS de referência | `assets/reference/deus-eclipse-solar.jpg` | 1 e 3 |
| 4 | Criar peça é lento: três vistas e até duas rodadas cada. O lote V1 redesenhou 10 peças, e outros 10 cabelos seguem com o desenho antigo sobre o crânio novo | `design/LOTE-V1.md` e `ART-BIBLE.md` | 5 |
| 5 | Movimento sem aceleração: a velocidade vai de 0 a 4,6 em um passo | `app.js`, linhas 1436 a 1445 | 4 |
| 6 | Falta de suavização entre passos. O jogo calcula a 60 Hz e a tela aqui desenhou a cada 8,4 ms, perto de 120 Hz, então o movimento repete quadros | `app.js`, função `gameLoop` | 2 |
| 7 | O chute sai quase sempre igual, com força e altura quase fixas | `app.js`, função `strike` | 4 |
| 8 | Pouco conteúdo jogável: 8 poderes, 3 arenas e 5 tarefas de treino | `powers.js`, `app.js`, `training.js` | 4, 6 e 8 |
| 9 | Recompensa curta | Seção 7 | 7 |
| 10 | Sorteios comuns dentro da física impedem replay fiel, e as plataformas móveis não voltam ao início entre partidas | `app.js`, linhas 1353, 1509, 1521 e 1414 | 2 |
| 11 | Sem controle de videogame e sem dois jogadores | Nenhuma ocorrência no código | 4 e 8 |
| 12 | A pasta `design/`, com 31 MB de referências, existe só neste computador | `git status` | 0 |

---

## 3. Estudo de linguagem e engine

### 3.1 O que pesa na escolha

1. Teto visual do personagem.
2. Custo de criar centenas de peças de personalização.
3. Abrir por link, sem instalar, como hoje no GitHub Pages.
4. Aproveitar regras, IA e testes que já funcionam.
5. Eu conseguir rodar, ver e testar sozinho a cada mudança.
6. Rodar bem nesta máquina (GTX 1650 de 4 GB, Ryzen 7 2700, 16 GB) e em celular.
7. Caminho para versão de computador e de celular.

### 3.2 Comparação

Notas de 0 a 5. São julgamento meu, com base na documentação e no código do projeto. Peso entre parênteses.

| Opção | Visual (25) | Peças (20) | Link (15) | Reuso (15) | Teste (10) | Desempenho (10) | Outras plataformas (5) | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **TypeScript + Three.js** | 4 | 5 | 5 | 5 | 5 | 4 | 4 | **92** |
| TypeScript + PixiJS com esqueleto 2D (Spine ou Rive) | 3 | 2 | 5 | 5 | 3 | 5 | 4 | 73 |
| Unity, C# | 5 | 5 | 2 | 1 | 2 | 3 | 5 | 69 |
| Godot 4, GDScript | 4 | 5 | 2 | 1 | 3 | 4 | 5 | 68 |
| Continuar em JavaScript + Canvas 2D | 2 | 1 | 5 | 5 | 5 | 4 | 4 | 66 |
| Rust + Bevy | 3 | 4 | 3 | 1 | 3 | 4 | 4 | 61 |
| Unreal, C++ | 5 | 5 | 0 | 0 | 1 | 1 | 3 | 52 |

### 3.3 O que decidiu

- **Velocidade da linguagem não é o gargalo.** Medi 302 passos de física com IA no navegador: 0,026 ms cada, menos de 0,2% do tempo de um quadro. C++, Rust ou C# não trariam ganho que o jogador perceba.
- **Godot** é a melhor alternativa se o alvo principal um dia for Steam. Hoje perde por dois motivos: na web só usa o renderizador de compatibilidade, e a documentação diz que projetos em C# com Godot 4 não exportam para a web. Também exigiria reescrever tudo.
- **Unity e Unreal** têm o maior teto visual, mas pesam mais, dependem de editor gráfico e descartam o código atual.
- **Continuar em 2D** custa pouco agora e muito depois. Cada cabelo, camisa e pose continua sendo três desenhos.
- **Three.js** já traz material de desenho animado (`MeshToonNodeMaterial`) e contorno de tinta (`ToonOutlinePassNode`) no próprio núcleo. É a mesma família de solução visual que Guilty Gear Xrd usou para parecer 2D sendo 3D.
- **Babylon.js** ficaria muito perto em nota. Three.js vence pelo número de bibliotecas e skills prontas para este caso.

### 3.4 Conjunto técnico escolhido

| Papel | Escolha | Observação |
| --- | --- | --- |
| Linguagem | TypeScript 7 | Tipos pegam erro de dados de rival, peça e save antes de rodar |
| Desenho | Three.js r188 com `WebGPURenderer` | Usa WebGPU e cai sozinho para WebGL 2 quando não há suporte |
| Efeitos de tela | Nós TSL do próprio Three.js | Brilho e contorno. A biblioteca `postprocessing` não aceita a r188 hoje |
| Partículas | three.quarks | Funciona com WebGPU e com a reserva em WebGL 2 |
| Física da partida | A nossa, portada | Previsível e igual para jogador e IA |
| Física de enfeite | Molas próprias ou `three-vrm-springbone` | Cabelo, camisa, rede. Nunca altera a partida |
| Interface | HTML e CSS | Mantém acessibilidade e aproveita o hub atual |
| Construção e testes | Vite, Vitest e Playwright | Publica arquivos estáticos no mesmo GitHub Pages |
| Modelos | Blender 5.2 LTS, saída glTF | Testado aqui: abre sem janela e traz o exportador glTF |
| Compactação | meshoptimizer e glTF-Transform | Reduz download |

**Mudança para quem joga:** abrir o `index.html` com dois cliques deixa de funcionar, porque os modelos 3D precisam de um servidor. O jogo passa a abrir pelo link ou por um comando local. Um pacote para baixar entra na Etapa 11.

### 3.5 Plano B

Se a prova da Etapa 1 falhar em qualidade ou desempenho, usamos o mesmo atleta 3D para **gerar imagens 2D no Blender** e o jogo as exibe com PixiJS. Mantém o ganho na criação de peças e perde câmera livre e parte da personalização de cor. A linguagem e as Etapas 2, 4, 7 e 8 não mudam.

---

## 4. Ferramentas: vídeo, repositórios, skills e assets

Estrelas, licença e atividade foram consultadas no GitHub em 26/12/2026.

### 4.1 O que a página do Motion Studio traz

São 18 clipes de terceiros, cada um ligado a um repositório gratuito, mais uma skill do Claude Code. A própria página avisa que o autor do clipe pode não ter usado o repositório indicado. Li a página, o repositório público e a skill inteira. Não assisti aos clipes, e 15 dos 18 prompts ficam atrás de uma postagem no X, que não fiz.

| Repositório | Serve ao Finta? | Motivo |
| --- | --- | --- |
| Three.js | **Sim, é a base** | Personagens, luz e arenas |
| three.quarks | **Sim** | Grama, faíscas, fumaça, rastros. MIT |
| meshoptimizer | **Sim** | Modelos menores e mais rápidos. MIT |
| Tone.js | **Sim, Etapa 9** | Trilha que acompanha o placar. MIT |
| HyperFrames | Sim, só para o trailer | Monta vídeo a partir de páginas |
| Skill motion-studio | Sim, só trailer e revisão | O script `motion.py` mede pé patinando e saltos de movimento |
| GSAP | Opcional, só menus | Licença própria. As skills já estão instaladas aqui |
| Rapier | Opcional | Bom motor, mas a bola precisa da física atual, que a IA também usa |
| MCP for Blender | Opcional | O Blender sem janela já atende. Existe também um conector oficial do Blender Lab |
| Blender Skills (arjun988) | Não | 94 skills de uso geral. Há opção melhor na seção 4.3 |
| GPU Pathtracer | Não | Para imagens paradas, o Blender resolve |
| Postprocessing | Não agora | Aceita Three.js abaixo da versão 0.188 |
| UniRig | Não | Pede placa com 8 GB. Esta tem 4 GB |
| LYGIA | Não | Licença proíbe uso comercial sem acordo |
| Infinigen, Genesis, CesiumJS, Lottie, Unreal MCP | Não | Natureza fotorrealista, simulação pesada, mapas reais, vetor plano e outra engine |

### 4.2 Bibliotecas além do vídeo

| Biblioteca | Para quê | Licença |
| --- | --- | --- |
| [pixiv/three-vrm](https://github.com/pixiv/three-vrm) | Molas de cabelo e roupa, material de anime | MIT |
| [glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | Juntar, limpar e compactar modelos | MIT |
| [Tweakpane](https://github.com/cocopon/tweakpane) | Painel para ajustar física e luz ao vivo | MIT |
| [detect-gpu](https://github.com/pmndrs/detect-gpu) | Escolher qualidade inicial por aparelho | MIT |
| [Trystero](https://github.com/dmotz/trystero) | Partida online direta entre dois jogadores, Etapa 11 | MIT |
| [Tauri](https://github.com/tauri-apps/tauri) e [Capacitor](https://github.com/ionic-team/capacitor) | Versão para computador e celular, Etapa 11 | Apache-2.0 e MIT |
| [summer-cycle](https://github.com/StarKnightt/summer-cycle) | Referência de Three.js com visual de animação e som por código | MIT |

### 4.3 Skills recomendadas

Cada skill ocupa espaço na conversa, então a lista é curta. Leio o conteúdo de cada uma antes de instalar, porque são instruções de terceiros.

| Skill | Etapas | Por que esta |
| --- | --- | --- |
| [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills), MIT | 1, 3, 5, 6 | Feita para Blender 5.2 LTS e 5.3, trabalha sem janela. Instalar só `core`, `character-rigging`, `clothing`, `hair-grooming`, `facial-shapekeys`, `animation`, `stylized-npr`, `export-pipelines`, `game-optimization` e `asset-qa` |
| [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills), MIT | 1 a 10 | Gráficos, efeitos, jogabilidade, medição e uma tabela de nota visual que uso como aceite |
| [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills), Apache-2.0 | 4, 7, 9 | Só `game-feel`, `ai-behavior-trees-utility-ai`, `input-systems`, `save-systems` e `audio-design` |
| Já instaladas: `img2threejs`, `impeccable`, `animate`, `gestures`, `mobile-native` | 1, 5, 9, 10 | Objetos a partir de imagem, interface, toque e celular |

**Não recomendo** o Claude-Code-Game-Studios. É popular, mas cria uma estrutura de 49 agentes, cara e pesada para um projeto deste tamanho.

### 4.4 Modelos, animações e outros assets

| Fonte | Uso | Atenção |
| --- | --- | --- |
| [Quaternius Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) | Corpo e esqueleto de partida, remodelados no nosso estilo | CC0 segundo a página. Guardar cópia da licença |
| [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) 1 e 2 | Corrida, giro, queda, comemorações de base | CC0. Não confirmei se há chutes de futebol |
| Animações próprias no Blender | Todos os chutes, cabeceios e comemorações principais | O contato precisa bater com a física, então não vêm de pacote |
| Mixamo | Só estudo de pose | O repositório é público, e a Adobe não permite redistribuir os arquivos de animação soltos |
| Gerador pago de 3D (Tripo ou Meshy) | Opcional, para rascunho de cabelo e acessório | Exige chave paga. Só com sua aprovação |

---

## 5. O jogo que vamos fazer

### 5.1 Pilares

1. **Cada toque tem peso.** Correr, chutar e cabecear já é gostoso sem placar.
2. **Simples de jogar, fundo de dominar.** Três comandos. O resultado depende de tempo, posição e velocidade.
3. **O craque é seu.** Quem vê a tela reconhece o seu jogador.
4. **Sempre falta pouco.** Toda partida avança pelo menos uma barra visível.
5. **Brasil de verdade, sem marca de verdade.** Várzea, laje, porto, litoral e folclore.

### 5.2 O que faz querer jogar mais uma

| Tempo | O que prende |
| --- | --- |
| 1 segundo | Resposta imediata, impacto, som e reação do rosto |
| 10 segundos | Ler o quique, escolher a hora do chute, disputar o próximo poder |
| 1 partida | Contrato da noite, estrela do rival, virada no fim |
| 1 sessão | Próximo rival aparece com nome, arena e prêmio antes de você sair |
| 1 semana | Copa da semana, desafio do dia, página do álbum quase completa |
| Longo prazo | 72 estrelas, coleção DEUS, rival secreto que joga como você |

**Limites que assumo no projeto:** sem caixa de recompensa paga, sem perder progresso por faltar um dia, sem anúncio que interrompe, sem prêmio escondido. O que prende o jogador aqui é domínio e curiosidade. A seção 11 explica a parte legal.

### 5.3 Personagem

- **Estilo:** 3D com três tons por material, contorno de tinta azul `#0c142e` e luz própria por personagem, seguindo a bíblia de arte.
- **Proporção:** testar três versões na Etapa 1 e você escolhe.

| Versão | Altura no campo | Cabeças de altura | Efeito |
| --- | --- | --- | --- |
| A | 92 px | 5,5 | Atual, mais atlética, menos legível |
| **B, recomendada** | 110 px | 4,8 | Próxima da prancha DEUS, rosto legível |
| C | 124 px | 4,2 | Mais cartum, muda mais a física |

- **Rosto:** olhos, sobrancelhas e boca trocam por expressão: foco, esforço, susto, raiva, alegria, deboche, tristeza, dor, confiança e piscada.
- **Corpo:** três tipos físicos só visuais. A caixa de colisão é a mesma para todos.
- **Montagem:** corpo dividido em regiões que se escondem sob a roupa, para nada atravessar.

### 5.4 Animações

Cada animação tem preparação, contato e volta. O contato obedece à física.

| Grupo | Animações | Qtd. |
| --- | --- | --- |
| Base | Parado, parado cansado, provocando, olhar para a bola | 4 |
| Corrida | Arranque, corrida, corrida para trás, freada, giro | 5 |
| Ar | Impulso, subida, queda, pouso leve, pouso pesado | 5 |
| Chute | Rasteiro, normal, alto, em corrida, no ar, de primeira, no vazio | 7 |
| Cabeça | Cabeceio em pé, no ar e de peixinho | 3 |
| Poder | Pegar poder, ativar, chutar com poder, sofrer o poder do rival | 4 |
| Reação | Desequilíbrio, empurrado, bloqueio, defesa em cima da linha, lamento | 5 |
| Partida | Entrada, comemoração curta, comemoração escolhida, vitória, derrota | 5 |
| Ambiente | Equilíbrio na beira da plataforma, escorregão | 2 |
| **Total de base** | | **40** |

Comemorações extras são peças de coleção, com meta de 16. Por cima das animações entram camadas automáticas: olhar segue a bola, tronco inclina na arrancada, pé encaixa no chão e na bola, respiração cansada no fim do jogo.

### 5.5 Física

Mesmos botões, respostas melhores. Os valores são iniciais, para ajustar jogando, em pixels por passo e 60 passos por segundo. Toda melhoria pode ser ligada e desligada durante os testes, para você comparar com o jogo atual.

**Personagem**

| Item | Hoje | Proposta |
| --- | --- | --- |
| Corrida | De 0 a 4,6 em um passo | De 0 a 4,8 em 7 passos, parada em 5 |
| Virada | Instantânea | Freada curta e visível, mais longa em velocidade máxima |
| Pulo | Altura fixa | Soltar o botão cedo encurta o pulo. Segurar dá a altura atual |
| Controle no ar | Igual ao do chão, com 85% da velocidade | Mantém parte do embalo da corrida |
| Pouso | Só visual | Queda alta custa 3 passos de arranque |
| Tolerância de pulo e chute | 6 passos | Mantém |
| Corpo a corpo | Divide o espaço ao meio | Quem chega com mais velocidade ganha espaço |
| Cabeça do rival | Pisar para o movimento | Pequeno quique, para não travar em cima |

**Chute, com o mesmo botão**

O ponto e o momento do contato passam a decidir o resultado. O jogo já calcula a posição e a velocidade do pé em cada passo, então a base existe.

| Situação | Resultado |
| --- | --- |
| Pé alcança a bola cedo, junto ao chão | Rasteiro e rápido |
| Contato no meio do movimento | O chute atual |
| Contato no fim, com a bola mais alta | Chute alto, que cobre o rival |
| Correndo a favor da bola | Até 20% mais força |
| Parado ou recuando | Um pouco menos força |
| Bola vindo em velocidade | De primeira: soma parte da velocidade dela |
| Jogador no ar | Mais reto e forte, com menos tempo para acertar |

**Bola**

| Item | Hoje | Proposta |
| --- | --- | --- |
| Giro | Só no desenho | Curva a trajetória e muda o quique |
| Piso | Igual em todas as arenas | Terra, grama, concreto e metal com quique e atrito próprios |
| Trave | Rebate com força fixa | Ângulo conforme o ponto do toque |
| Cabeceio | Força pela posição | Soma embalo do corpo e altura do pulo |
| Bola presa entre dois jogadores | Salta com valor fixo | Sai para o lado de quem empurra mais |
| Travessias em alta velocidade | Resolvidas na versão nova | Mantém o teste existente |

**Só no desenho, sem efeito no resultado**

- Rede com molas, que estufa no gol.
- Cabelo, camisa, short e fitas DEUS com balanço.
- Bola achata até 12% no impacto.
- Pausa de impacto conforme a força: 2 passos no toque, 3 no chute, 6 no chute forte e 8 com poder. Hoje são sempre 3.
- Grama, terra e poeira levantadas pelo pé.

A IA usa as mesmas regras e a mesma previsão de trajetória, como hoje.

### 5.6 Comandos

| Ação | Teclado | Controle de videogame | Toque |
| --- | --- | --- | --- |
| Andar | A e D ou setas | Direcional ou alavanca | Botões atuais |
| Pular | W ou seta para cima | A ou X | Botão atual |
| Chutar | Espaço ou J | X ou quadrado | Botão atual |

O que se acrescenta é suporte a controle de videogame, remapeamento de teclas e vibração. Quem joga hoje já sabe jogar a versão nova.

### 5.7 Câmera, luz e efeitos

- Câmera lateral com leve perspectiva, zoom conforme a jogada e profundidade real no fundo.
- Gol com replay de 3 segundos em outro ângulo, que pode ser pulado.
- Chute com poder ganha um zoom curto, que não esconde a jogada e pode ser desligado.
- Luz por personagem, para ele se destacar em qualquer arena.
- Efeitos sempre nascem de um evento da partida e somem rápido. A bola é a coisa mais legível da tela.

### 5.8 Modos

| Modo | O que é | Etapa |
| --- | --- | --- |
| Carreira | 8 capítulos, 24 rivais, chefes e final | 7 |
| Copa Eclipse | A copa atual, com sorteio de rivais | 7 |
| Partida livre | Rival, arena e regras à escolha | 2 |
| Treino e laboratório | Treino atual, mais testes livres de chute, cabeceio e poderes | 4 |
| Desafios de habilidade | 30 tarefas curtas em seis séries, seção 6.6 | 8 |
| 1 contra 1 local | Dois jogadores, teclado dividido ou controles | 8 |
| Sobrevivência | Rivais em sequência com a mesma energia | 8 |
| Desafio do dia | Mesma situação para todos, gerada pela data | 8 |
| Variações de partida | Oito regras para a partida livre e a Copa da semana, seção 6.7 | 8 |
| Liga | Temporada de 10 jogos com subida e queda | 11 |
| Online | 1 contra 1 por convite | 11 |

### 5.9 Outras sugestões

- **Álbum do Craque:** figurinhas de rivais, arenas e feitos, coladas ao jogar. Completar a página dá prêmio. Combina com a cultura brasileira de álbum e dispensa sorteio pago.
- **Rival fantasma:** o jogo registra seus hábitos e cria um adversário que joga como você.
- **Editor de escudo e número:** camadas e formas simples, com seu nome nas costas.
- **Modo foto e clipe do gol** para compartilhar.
- **Narrador em português**, com frases que citam o rival e o momento.
- **Histórias curtas** entre capítulos, em quadrinhos de 3 a 5 quadros.
- **Clima:** chuva que deixa a bola rápida, neblina na serra.
- **Provocações e respostas** dos rivais antes e depois do jogo.
- **Acessibilidade:** daltonismo, tremor desligável, controles remapeáveis, velocidade reduzida no treino.

---

## 6. Catálogo de conteúdo

### 6.1 Arenas

| # | Arena | Situação | Regra própria |
| --- | --- | --- | --- |
| 1 | Terrão da Vila | Nova | Chão de terra segura mais a bola |
| 2 | Luzes da Cidade | Refeita em 3D | Neutra |
| 3 | Porto Rubro | Refeita em 3D | Duas plataformas fixas |
| 4 | Costa Solar | Refeita em 3D | Duas plataformas móveis |
| 5 | Laje 26 | Nova | Grades altas devolvem a bola, varal freia |
| 6 | Estação Fantasma | Nova | Trem passa com aviso e o vento empurra a bola |
| 7 | Serra do Vento | Nova | Ar leve: gravidade da bola 20% menor |
| 8 | Templo do Eclipse | Nova | Pulsos curtos de gravidade lunar, com aviso |
| 9 | Avenida do Carnaval | Prêmio | Neutra |
| 10 | Coroa Solar | Prêmio DEUS | Neutra |

Toda arena pode ser jogada sem a regra própria na partida livre.

### 6.2 Rivais

Cada rival é uma combinação de peças, um estilo de IA e uma peça exclusiva. Os estilos mudam as escolhas, nunca as regras, como hoje. Os quatro rivais atuais viram chefes e mantêm a personalidade. Vencer um chefe também coloca um poder novo no sorteio do campo, para os dois lados.

| Cap. | Rival | Forte | Fraco | Desafio | Vencer libera |
| --- | --- | --- | --- | --- | --- |
| 1 | PIPOCA | Corre o campo todo | Chuta fora de hora | Vença por 2 gols ou mais | Chapéu de palha |
| 1 | TAMANCO | Chute forte em corrida | Demora a virar | Faça um gol de cabeça | Barro seco |
| 1 | **SEU NENÊ**, chefe | Sempre bem colocado | Cansa no fim | Marque nos últimos 20 segundos | Terrão, poder Turbo |
| 2 | RADAR | Lê toda bola alta | Não vê bola rasteira | Marque chutando do seu campo | Letreiro |
| 2 | NEON | Avança pelo alto | Deixa o gol aberto | Faça um gol chutando a bola que vem | Dois tons |
| 2 | **FAROL**, chefe | Fecha o chão | Quase não cabeceia | Faça um gol passando a bola por cima do rival | Letreiro, poder Âncora |
| 3 | CONTÊINER | Guarda o gol | Não sai dele | Marque 4 gols | Luva de solda |
| 3 | FAGULHA | Perigosa com poder | Fraca sem eles | Pegue 2 poderes | Fagulha |
| 3 | **BIGORNA**, chefe | Ataca sem parar | Volta devagar | Salve 3 bolas que iam entrar | Bico de aço, poder Britadeira |
| 4 | SALITRE | Chute alto por cima | Não disputa pelo alto | Cabeceie 3 vezes sem a bola cair | Pescador de coral |
| 4 | CORAL | Mata no contra-ataque | Espera demais | Vença sem sofrer gol | Luneta |
| 4 | **MARÉ**, chefe | Domina a bola alta | Pula em qualquer chute perto dela | Vença sofrendo no máximo 2 gols | Prancha, poder Vento |
| 5 | CEROL | Chuta de qualquer lugar | Deixa as costas livres | Salve um gol e marque em seguida | Pipa |
| 5 | GAMBIARRA | Lê a bola na grade | Erra o chute reto | Faça 3 gols seguidos | Lata de tinta |
| 5 | **MAJESTADE**, chefe | Chuta de primeira | Erra bola parada | Faça um gol com chute no ar | Grafite, poder Bumerangue |
| 6 | VAGÃO | Avança em linha reta | Não freia | Vença por 3 gols ou mais | Bilhete |
| 6 | ECO | Guarda o poder para a hora certa | Espera demais e perde o poder | Vença sem que o rival pegue 2 poderes | Vapor |
| 6 | **MAQUINISTA**, chefe | Usa o vento do trem | Perde tempo depois do trem | Vença depois de estar perdendo | Quepe, poder Miragem |
| 7 | CONDOR | Ganha todas pelo alto | Demora a descer | Marque nos primeiros 15 segundos | Olhar no horizonte |
| 7 | GEADA | Congela quem tem pressa | Não cria nada sozinha | Vença com 60% de posse | Aurora |
| 7 | **TEMPORAL**, chefe | Muda de estilo no 2 a 2 | Fica previsível quando vence | Faça um gol com chute de poder | Cume, poder Trovão |
| 8 | PENUMBRA | Joga colada na trave | Lenta para sair da área | Marque 5 gols | Chifres de sombra |
| 8 | CORONA | Disputa todos os poderes | Larga o gol para buscá-los | Pegue 2 poderes e vença | Penumbra |
| 8 | **ECLIPSE**, chefe | Sem ponto fraco | Nenhum | Vença sofrendo no máximo 1 gol | Estilhaço, poder Serpente |

Vencer um chefe também abre a arena do capítulo seguinte. Vencer ECLIPSE no Profissional abre a coleção DEUS, como hoje. **Secretos:** LUA NOVA, com as 72 estrelas, e SOMBRA, que joga como você.

**Estrelas por rival:** 1 por vencer, 1 por cumprir o desafio dele, 1 por vencer no Difícil ou acima.

### 6.3 Personalização

De 10 para 22 categorias. As 136 peças atuais continuam existindo, com os mesmos nomes e números internos.

| Grupo | Categorias |
| --- | --- |
| Corpo | Tipo físico, pele, tatuagem, pintura |
| Cabeça | Rosto, olhos, sobrancelha, boca, barba, cabelo com duas cores, chapéu, óculos |
| Uniforme | Camisa, short, meia, chuteira, luva e munhequeira, item das costas |
| Identidade | Nome, número e escudo |
| Efeitos | Bola, rastro e efeito de gol, comemoração e entrada |

**Como ter volume sem modelar tudo:** cada molde aceita três cores e uma estampa. Exemplo: 6 moldes de camisa, 14 estampas e cores livres.

| Coleção | Tema | Como abre |
| --- | --- | --- |
| Várzea Raiz | Terra e algodão gasto | Capítulo 1 |
| Neon Urbano | Faixas de luz | Capítulo 2 |
| Ferrugem | Aço e brasa | Capítulo 3 |
| Maresia | Corais e sal | Capítulo 4 |
| Laje | Pipa e grafite | Capítulo 5 |
| Última Estação | Uniforme antigo de trem | Capítulo 6 |
| Altitude | Lã, vento e gelo | Capítulo 7 |
| Penumbra | Obsidiana e violeta | Capítulo 8 |
| Folclore | Saci, Curupira, Boitatá e Iara | Conquistas |
| Retrô 70 | Gola, listras e bigode | Nível 25 |
| Carnaval | Plumas e brilho | Álbum completo |
| Campeão | Muda com seus títulos | Copas |
| **DEUS Eclipse Solar** | Halo, plasma e ouro | ECLIPSE no Profissional |
| **DEUS Lua Nova** | Prata e negro, par do Solar | LUA NOVA |

### 6.4 Poderes

O sistema atual continua: o alvo aparece no campo, um chute direto conquista o poder, cada lado tem um por vez e tudo acaba no gol. O total vai de 8 para 20.

**Já existem:** Gol Gigante, Fortaleza, Barreira, Bola de Fogo, Folha Seca, Gravidade Lunar, Bola Elástica e Super Salto. Ganham visual, som e animação novos, com o mesmo efeito.

| Novo poder | Efeito | Resposta do rival | Como entra no sorteio |
| --- | --- | --- | --- |
| Turbo | Corrida 25% mais rápida por 5 segundos | Fechar o chão | SEU NENÊ |
| Âncora | A bola fica pesada até o próximo toque do rival | Usar o pé, não a cabeça | FAROL |
| Britadeira | Próximo chute dá três quiques rasteiros | Pular no segundo quique | BIGORNA |
| Vento | Sopra a bola a seu favor por 5 segundos | Jogar rasteiro | MARÉ |
| Bumerangue | Próximo chute vai, volta e vai de novo | Não dar as costas | MAJESTADE |
| Miragem | Próximo chute mostra três bolas, uma real | A real tem sombra | MAQUINISTA |
| Trovão | A bola para no ar e cai de uma vez | Sair de baixo e voltar | TEMPORAL |
| Serpente | Próximo chute faz zigue-zague | Esperar a última curva | ECLIPSE |
| Ímã | A bola se aproxima do seu pé por 4 segundos | Chutar de primeira | Nível 5 |
| Gelo | O chão do rival escorrega por 4 segundos | Pular mais e correr menos | Nível 12 |
| Redemoinho | A bola some e reaparece mais à frente | Seguir as folhas | Nível 20 |
| Colosso | Você cresce 25% por 5 segundos | Chutar por cima | Nível 30 |

**Regras de justiça:** o sorteio vale para os dois lados, a IA usa cada poder com o mesmo atraso de hoje e todo efeito tem aviso visual antes de agir. Na partida livre, você escolhe quais poderes entram.

### 6.5 Conquistas

48 conquistas, seis por família. Cada uma mostra progresso e prêmio antes de ser cumprida.

| Família | Conquistas |
| --- | --- |
| Gols | 1º gol; 100 gols; gol com chute no ar; gol por cobertura; 5 gols em uma partida; gol no último segundo |
| Poderes | 1º poder; 100 poderes; gol com cada poder de chute; 3 em uma partida; usar os 20; vencer com o rival usando mais poderes |
| Defesa | 1ª defesa na linha; 50 defesas; vencer sem sofrer gol; 5 seguidas sem sofrer; defesa contra Bola de Fogo; gol logo após defender |
| Virada | Virar de 0 × 2; virar de 0 × 4; vencer com 1 segundo; vencer após empate no fim; vencer sem poderes; vencer com menos posse |
| Carreira | Fechar os capítulos 1 e 2; 3 e 4; 5 e 6; 7 e 8; todos os chefes no Difícil; 72 estrelas |
| Copas | 1ª copa; copa invicta; copa no Difícil; 20 gols em uma copa; 5 títulos; Copa da semana |
| Estilo | 1º visual completo; 5 visuais salvos; uma coleção; 5 coleções; escudo próprio; clipe salvo |
| Mundo | Vencer nas 10 arenas; 30 desafios do dia; 30 desafios de habilidade; todos os modos; álbum completo; vencer SOMBRA |

### 6.6 Desafios de habilidade

Usam a física da partida e o mesmo formato do treino atual: tarefa curta, repetição imediata e explicação do erro. Cada um dá até três estrelas de habilidade, separadas das estrelas da carreira.

| Série | Cinco desafios |
| --- | --- |
| Pontaria | Acertar 1 alvo; 3 alvos em ordem; alvo móvel; ângulo da trave; alvo após quique |
| Cabeça | 3 cabeçadas seguidas; 8 seguidas; gol de cabeça; cabeceio no alvo; travessia sem deixar cair |
| Muralha | Defender 5 chutes; 5 rápidos; 5 altos; 3 com poder; 10 mistos |
| Plataforma | Levar a bola ao topo; passar entre plataformas móveis; gol do alto; tabela no metal; percurso completo |
| Poderes | Conquistar em um chute; vencer Barreira; acertar com Folha Seca; dominar Bola Elástica; encadear dois poderes |
| Contra o tempo | 3 gols em 30 segundos; virar de 0 × 1 em 20 segundos; gol em 5 segundos; 5 alvos em 40 segundos; circuito final |

### 6.7 Variações de partida

Podem ser combinadas na partida livre. A Copa da semana usa uma por vez, definida pela data.

| Variação | Regra |
| --- | --- |
| Gol de ouro | O primeiro gol vence |
| Só de cabeça | Gol com o pé não vale |
| Duas bolas | Duas bolas em campo |
| Gol pequeno | Travessão baixo o jogo todo |
| Bola gigante | Bola com o dobro do tamanho |
| Lua | Gravidade baixa para todos |
| Festa de poderes | Um poder novo a cada 4 segundos |
| Clássico | Sem poderes e sem regra de arena |

---

## 7. Economia e ritmo de recompensas

### 7.1 O problema, medido

Simulei a fórmula atual de XP com 4 gols e 1 poder por vitória, no Normal.

| Abre | Só vitórias | 60% de vitórias |
| --- | --- | --- |
| Lendária | 4 partidas | 7 partidas |
| Mítica | 10 partidas | 18 partidas |
| Imortal | 17 partidas | 32 partidas |

Em partidas de 60 a 90 segundos, quase tudo abre em menos de uma hora.

### 7.2 A proposta

| Recurso | De onde vem | Para que serve |
| --- | --- | --- |
| **XP e nível, 1 a 50** | Toda partida, até derrota | Um prêmio visível por nível |
| **Fichas** | 30 por vitória, 15 por empate, 10 por derrota, 20 por contrato | Loja com vitrine fixa e preço à mostra |
| **Estrelas** | 3 por rival | Capítulos, peças de mestre e LUA NOVA |
| **Figurinhas** | Feitos específicos | Páginas do álbum |

Nada é comprado com dinheiro. Peças Míticas, Imortais e DEUS nunca vão para a loja, só por feito.

Curva: o próximo nível custa 250 + 90 × nível atual. Simulação com 60% de vitórias, 10% de empates e contrato em metade das partidas, contando 2 minutos por partida com menus:

| Nível | Partidas | Tempo de jogo |
| --- | --- | --- |
| 2 | 2 | 4 min |
| 5 | 10 | 20 min |
| 10 | 32 | 1 h |
| 20 | 103 | 3 h 25 |
| 30 | 214 | 7 h |
| 50 | 556 | 18 h 30 |

- **Preços iniciais em fichas:** Comum 60, Rara 150, Épica 350, Lendária 700.
- **Começo novo:** cerca de 35 peças abertas, em vez de 78.
- **Quem já joga não perde nada.** Todas as peças abertas em saves atuais continuam abertas.
- **Regra das três barras:** ao fim de cada partida, a tela mostra as três metas mais próximas de completar.
- **Escolha 1 de 3:** a cada cinco níveis, o jogador escolhe uma entre três peças à vista.

---

## 8. Arquitetura

### 8.1 Pastas

```text
Projeto Games/
├── Finta 26/            jogo publicado hoje, intocado até a troca
├── finta/               jogo novo
│   ├── src/
│   │   ├── sim/         regras puras: partida, corpo, bola, chute, poderes, sorteio, replay
│   │   ├── ai/          percepção, plano, níveis e estilos
│   │   ├── anim/        máquina de estados, encaixe do pé, molas
│   │   ├── render/      cena, material de desenho, atleta, arena, torcida, efeitos, câmera
│   │   ├── meta/        carreira, economia, conquistas, álbum, desafios, save e migração
│   │   ├── input/       teclado, toque, controle e remapeamento
│   │   ├── audio/       efeitos, trilha e narração
│   │   ├── ui/          telas, placar e textos
│   │   └── data/        rivais, arenas, peças, poderes, desafios e conquistas em JSON
│   ├── public/assets/   modelos e texturas compactados
│   └── tests/
├── assets-src/          arquivos .blend e scripts do Blender
└── docs/                este plano e decisões
```

### 8.2 Regras do código

1. `sim/` não conhece tela, som, relógio nem sorteio comum. Recebe comandos e devolve estado e eventos.
2. Desenho, som e efeitos só leem estado e eventos. Nunca mudam a partida.
3. Mesma semente e mesmos comandos geram a mesma partida. Isso dá replay, desafio do dia, testes e, depois, online.
4. Rival, arena, peça, desafio e conquista novos entram como dados, sem código novo na maioria dos casos.
5. O desenho calcula a posição entre dois passos da física, para telas de 120 e 144 Hz.

### 8.3 Saves

Um save novo e versionado lê `finta26.character`, `finta26-progress`, `finta26-copa`, `finta26-som` e `finta26-treino`. Os antigos ficam como cópia e não são apagados. O endereço publicado continua o mesmo, então o navegador mantém o acesso a eles.

---

## 9. Etapas de implementação

Cada etapa termina com uma versão jogável, testes passando, capturas de antes e depois e sua aprovação. Uma etapa não começa sem o aceite da anterior, exceto onde indico trabalho paralelo.

### Etapa 0. Proteger e preparar

**Objetivo:** não perder nada e deixar o terreno pronto. **Tamanho:** P.

1. ~~Criar a branch `evolucao` a partir da `main`, que já traz a prévia da Escada do Eclipse.~~ Feito.
2. ~~Manter `design/` fora do git, porque o repositório é público.~~ Feito. Falta uma cópia de segurança dela.
3. ~~Rodar todos os testes em paralelo e colocá-los no GitHub Actions.~~ Feito. Roda no GitHub a partir do primeiro envio da branch.
4. ~~Publicar a versão `?fatia=1` como prévia.~~ Já estava na `main`.
5. ~~Retirar menções à Copa do Mundo do código.~~ Feito. O README novo já não tinha.
6. ~~Ler e instalar as skills da seção 4.3, só neste projeto.~~ Feito.
7. ~~Criar `docs/DECISOES.md`.~~ Feito.

**Aceite:** branch criada; nove testes verdes aqui e no GitHub; site atual igual ao de hoje.

### Etapa 1. Prova visual

**Objetivo:** provar que o 3D fica melhor e roda bem, antes de investir no resto. **Tamanho:** M. **Depende de:** 0.

1. Montar um projeto mínimo com Vite, TypeScript e Three.js.
2. Preparar no Blender o corpo base e as versões A, B e C de proporção.
3. Criar o material: três tons, sombra fria, contorno de tinta, luz por personagem.
4. Modelar dois visuais completos: o craque padrão e DEUS, seguindo a prancha.
5. Animar seis ações: parado, corrida, pulo, chute, comemoração e lamento.
6. Ligar o atleta à física atual, com o pé encaixado no ponto de contato.
7. Montar uma versão simples de Luzes da Cidade com profundidade e torcida.
8. Colocar rastro, impacto e brilho no chute DEUS.
9. Comparar lado a lado com o jogo atual, na mesma jogada.
10. Medir em WebGPU e com WebGL 2 forçado, aqui e em um celular real.

**Aceite, tudo obrigatório:**

- Você prefere o novo visual na comparação e escolhe a proporção.
- 1080p com no máximo 8,3 ms por quadro nesta máquina.
- 60 quadros por segundo em um celular intermediário, na qualidade baixa.
- O pé chega a até 1,5 px do contato, como a bíblia de arte exige.
- A tabela de nota visual da skill de Three.js dá pelo menos 2 de 3 em personagem, material e luz.
- Vestir uma segunda camisa leva só dados e textura, sem novo modelo.

**Situação em 26/12/2026:** pronta para você avaliar, com dois itens que só você pode fechar.

| Aceite | Resultado |
| --- | --- |
| Preferência e proporção | Aguarda sua escolha |
| 1080p até 8,3 ms | WebGPU: mediana 5,2 ms e 95% até 6,8 ms; na sequência do gol, 95% até 6,5 ms. WebGL 2: mediana 5,7 ms e 95% até 6,6 ms |
| 60 quadros no celular | Falta testar em um aparelho real |
| Pé a até 1,5 px | Erro de 0,000 px em 108 quadros de contato: três proporções, dois lados e três posições no campo |
| Nota visual 2 de 3 | Personagem 2, material 2, luz 2. Nota dada por quem fez, comparando com as imagens da tabela |
| Segunda camisa só com dados | Sim. O rival usa outra camisa com o mesmo modelo |

Os tempos foram medidos com quadros forçados em sequência, porque a janela de teste estava em segundo plano. O atleta vestido tem cerca de 28,6 mil triângulos, acima da meta de 25 mil da seção 10.

**Se falhar:** plano B da seção 3.5. **Risco principal:** o modelo do personagem. É a parte mais difícil de fazer bem por código, e a que mais merece rodadas de revisão.

### Etapa 2. Fundação em TypeScript

**Objetivo:** o jogo atual inteiro no código novo. **Tamanho:** G. **Depende de:** 1.

1. Portar física, chute, poderes e placar para `sim/`.
2. Portar a IA e os quatro rivais.
3. Comparar com o jogo antigo: mesmos comandos, mesmas posições, passo a passo.
4. Trocar os sorteios da física por sorteio com semente e reiniciar as plataformas a cada partida.
5. Calcular a posição entre passos para telas rápidas.
6. Criar a lista de eventos da partida: toque, chute, trave, gol, poder, pouso.
7. Portar carreira, copa, treino, pausa, som e hub.
8. Criar o save novo e a migração.
9. Adicionar controle de videogame e remapeamento.
10. Gravar e reproduzir uma partida inteira.
11. Publicar em um endereço de teste, sem trocar o atual.

**Situação:** feita. Falta só o endereço de teste, que depende da `main`. Ver `DECISOES.md`.

**Aceite:** três partidas de comparação idênticas até a primeira mudança proposital; replay reproduz o mesmo placar; saves antigos abrem sem perda; hub, copa e treino funcionam.

### Etapa 3. Personagem e animação

**Objetivo:** o atleta parecer vivo. **Tamanho:** G. **Depende de:** 1. **Paralelo com:** 4, depois da Etapa 2.

1. Modelo final do corpo, com mãos, rosto e três tipos físicos.
2. Esqueleto com até 70 ossos e controles de animação no Blender.
3. Dez expressões de rosto.
4. As 40 animações da seção 5.4, em quatro lotes: movimento, chutes, poderes e reações.
5. Máquina de estados com transições curtas e prioridade para o comando do jogador.
6. Encaixe do pé no chão e na bola, e olhar que segue a bola.
7. Molas em cabelo, camisa, short e fitas.
8. Contraluz e sombra de contato.
9. Tela de inspeção com todas as animações, velocidades e visuais.
10. Medição automática de pé patinando e de saltos bruscos.

**Situação:** feita, sem a sua aprovação em vídeo. Veja tudo no Estúdio (`?estudio=1`). Medidas em `DECISOES.md`.

**Aceite:** nenhum comando espera uma animação terminar; pé de apoio desliza menos de 1% da altura; nenhuma peça atravessa o corpo nas 40 animações; você aprova os quatro lotes em vídeo.

### Etapa 4. Física e poderes

**Objetivo:** o mesmo jogo, mais gostoso de controlar e com mais variedade. **Tamanho:** G. **Depende de:** 2.

1. Criar o painel de ajuste ao vivo, com botão para alternar entre física atual e nova.
2. Corrida com aceleração, freada, virada, embalo no ar e pouso.
3. Pulo que varia com o tempo do botão.
4. Chute definido por ponto, momento e velocidade do contato, com o mesmo botão.
5. Giro da bola, quique por piso, trave por ponto de toque e cabeceio com embalo.
6. Disputa de corpo e bola presa resolvidas por velocidade.
7. Atualizar a previsão da IA para a física nova e reequilibrar os quatro níveis.
8. Impacto por força: pausa, tremor, som, partículas e vibração do controle.
9. Rede com molas e bola que achata, só no desenho.
10. Refazer visual e som dos 8 poderes atuais.
11. Criar os 12 poderes novos, em três lotes de quatro, cada um com teste próprio.
12. Laboratório de treino para experimentar tudo isso.

**Situação:** feita. Falta você comparar as duas físicas jogando (Treino, Laboratório, aba Física). Medidas em `DECISOES.md`.

**Aceite:** quem conhece o jogo atual joga sem explicação; resposta ao comando em até dois quadros; você prefere a física nova na comparação direta; a ordem de dificuldade se mantém em 1.000 partidas simuladas por nível; nenhum poder leva a mais de 60% de vitórias em equilíbrio de níveis.

### Etapa 5. Vestiário

**Objetivo:** personalização que dá vontade de mostrar. **Tamanho:** G. **Depende de:** 3.

1. Catálogo em dados, com molde, estampa, cores, raridade e forma de abrir.
2. Migrar as 136 peças atuais em lotes: camisas e shorts, cabelos, cabeça, chuteiras, DEUS.
3. Categorias novas da seção 6.3.
4. Tela 3D com giro livre, foco automático na peça e poses.
5. Ver a peça em movimento: correr, chutar e comemorar ali mesmo.
6. Editor de nome, número e escudo.
7. Dez visuais salvos e código para compartilhar.
8. Modo foto com fundo, pose e moldura.
9. Peças bloqueadas mostram como abrir e quanto falta.
10. Teste automático que veste todas as combinações de risco e procura peça atravessada.

**Situação:** feita. São 329 peças em 23 categorias, mais nome, número e escudo. Medidas em `DECISOES.md`.

**Aceite:** todas as peças antigas presentes; troca de peça em até 100 ms; 200 visuais sorteados sem defeito visível; foto em alta resolução.

### Etapa 6. Arenas, luz, câmera e efeitos

**Objetivo:** cada lugar ter identidade e reagir ao jogo. **Tamanho:** G. **Depende de:** 1 e 2. **Paralelo com:** 5.

1. Sistema de arena em dados: cenário, luz, piso, plataformas, regra e som.
2. Refazer Luzes da Cidade, Porto Rubro e Costa Solar.
3. Criar Terrão da Vila, Laje 26, Estação Fantasma, Serra do Vento e Templo do Eclipse.
4. Torcida em grande quantidade, que reage a chance, gol e virada.
5. Câmera nova, replay do gol e zoom do chute com poder.
6. Biblioteca de efeitos: impacto, grama, poeira, faísca, rastro, brilho, eclipse.
7. Três níveis de qualidade, escolhidos sozinhos e ajustáveis.
8. Carregar cada arena só quando for usada.

**Situação:** feita. São dez lugares: os oito do plano, mais Avenida do Carnaval (álbum completo) e Coroa Solar (coleção DEUS). Cada um tem céu, cenário, público, piso, poeira, som e regra próprios, montados por código, sem arquivo para baixar. A regra pode ser desligada na partida livre. Câmera de entrada, de gol e de poder, replay do gol que se pula com qualquer botão, torcida que se levanta na chance e no gol, e qualidade que baixa sozinha quando a imagem atrasa. Falta ver num celular real se a escolha automática acerta, e ver alguém entender a regra de cada arena sem ler nada.

**Aceite:** bola legível em todas, com contraste mínimo de 7 para 1; metas da seção 10; regra da arena entendida sem texto por quem joga pela primeira vez.

### Etapa 7. Carreira

**Objetivo:** motivo para voltar amanhã. **Tamanho:** G. **Depende de:** 4, 5 e 6.

1. Mapa com 8 capítulos e caminho visível até o Eclipse.
2. Os 24 rivais: visual, estilo de IA, falas e desafio próprio.
3. Chefes com uma mudança de comportamento no meio da partida.
4. Estrelas, níveis, fichas, loja e escolha 1 de 3.
5. Contratos da noite, com 20 tipos em vez de 5.
6. Tela de fim de partida com as três metas mais próximas.
7. Histórias em quadrinhos entre capítulos.
8. Copa Eclipse com sorteio de rivais e prêmios próprios.
9. LUA NOVA, SOMBRA e coleção DEUS Lua Nova.
10. Entrada dos poderes novos no sorteio, conforme chefes e níveis.
11. Simulador de economia que roda nos testes.

**Situação:** feita. São 24 rivais em 8 capítulos, com três estrelas cada, mais LUA NOVA (72 estrelas) e SOMBRA (copia quatro hábitos seus). Os oito chefes mudam uma vez no jogo, com aviso na tela. Há 20 contratos, três por noite; fichas, loja, prêmio em cada um dos 50 níveis e escolha 1 de 3 a cada cinco; nove histórias de três quadros desenhadas pelo próprio jogo; copa sorteada entre os rivais já encontrados; e as três metas mais próximas no fim da partida. A tabela de rivais da seção 6.2 foi refeita com o que mediu melhor: onde a fraqueza do plano não dava vantagem de verdade, mudei a fraqueza e a dica. Falta alguém jogar a carreira inteira para dizer se a dificuldade sobe no ritmo certo.

**Aceite:** carreira completa do zero por comandos automáticos; cada rival vence mais quando enfrentado do jeito errado; saves atuais entram no ponto certo; ritmo real a até 20% da tabela da seção 7.

### Etapa 8. Conquistas, álbum e modos

**Objetivo:** variedade e metas longas. **Tamanho:** M. **Depende de:** 7.

1. Conquistas a partir dos eventos da partida, sem código por conquista.
2. Aviso na partida e página com progresso.
3. Álbum do Craque com páginas, figurinhas e prêmios.
4. 1 contra 1 local.
5. Sobrevivência e as oito variações de partida.
6. Os 30 desafios de habilidade.
7. Desafio do dia e Copa da semana, gerados pela data, sem servidor.
8. Avenida do Carnaval e Coroa Solar.
9. Estatísticas da carreira.

**Situação:** feita. São 48 conquistas em oito famílias (23 delas dão peça), com aviso na hora e progresso no álbum; 60 figurinhas em dez páginas, com fotos tiradas pelo próprio jogo; estatísticas; 1 contra 1 no mesmo aparelho por teclado, toque ou controle; Sobrevivência com cinco barras de energia; oito variações que se combinam, entre elas duas bolas e bola gigante; os 30 desafios com três estrelas cada; desafio do dia e Copa da semana sorteados pela data; e o clipe do último gol salvo em vídeo. Um jogador automático cumpriu os 30 desafios só com comandos, e as 48 conquistas fecharam em 36 partidas simuladas mais o estado da carreira. Dois controles foram testados por simulação, não com aparelhos de verdade.

**Aceite:** as 48 conquistas e os 30 desafios podem ser cumpridos em teste; nenhuma depende de sorte pura; dois controles funcionam ao mesmo tempo; virar o dia não quebra o desafio em andamento.

### Etapa 9. Interface, som e primeira hora

**Objetivo:** tudo parecer um só jogo. **Tamanho:** M. **Depende de:** 7. **Paralelo com:** 8.

1. Hub em 3D: seu craque e o próximo rival na arena real.
2. Todas as telas no mesmo sistema visual, navegáveis por controle.
3. Abertura: jogar em até 15 segundos, criar o craque depois do primeiro gol.
4. Tutorial dentro da primeira partida, uma ação por vez.
5. Trilha que muda com placar, tempo e capítulo.
6. Camadas novas de som e torcida por arena.
7. Narração em português, com opção de desligar.
8. Textos preparados para inglês e espanhol.

**Situação:** feita, com partes que só pessoas podem aprovar. Quem abre o jogo pela primeira vez vê um título com um botão, entra na partida contra PIPOCA e aprende andar, chutar, pular e marcar dentro dela, com o relógio parado; o craque é criado depois. São dez temas originais tocados pelo próprio jogo, um por arena, que ganham camadas com a pressão, o placar e os últimos dez segundos; som de ambiente e torcida por arena; narração pela voz do aparelho, com botão para desligar; jogo completo em português, inglês e espanhol; letras na tela para quem usa controle e troca de abas nos botões de cima. As 16 telas foram percorridas por completo só com setas, e conferidas em 1280×720, 812×375 e 375×812. Um jogador que aperta quase ao acaso marca o primeiro gol em até 20 segundos em 90% das vezes. **Falta:** o teste com uma pessoa de verdade, o controle físico na mão e a avaliação de ouvido.

**Aceite:** pessoa nova marca o primeiro gol em até 90 segundos sem ajuda; todas as telas funcionam com teclado, toque e controle; som avaliado de ouvido por você.

### Etapa 10. Polimento e lançamento

**Objetivo:** versão 1.0 pública. **Tamanho:** M. **Depende de:** 8 e 9.

1. Otimização em computador fraco e em dois celulares reais.
2. Acessibilidade: daltonismo, tremor, movimento reduzido, tamanho de texto.
3. Funcionar sem internet depois do primeiro acesso.
4. Teste com 10 pessoas e correção do que travar ou confundir.
5. Revisão de licenças e página de créditos.
6. Trocar o endereço publicado para o jogo novo, com o antigo guardado.
7. Trailer com cenas reais do jogo.
8. Página de apresentação e imagem de compartilhamento.

**Situação:** feita na branch `evolucao`, menos o que depende de pessoas e aparelhos. Entraram alto contraste (cores e formas por jogador, bola contornada, fundo escurecido), tamanho do texto, ritmo da partida, funcionamento sem internet, ícones para instalar, créditos e licenças, trailer de 28 segundos filmado pelo próprio jogo, página `sobre.html` e imagem de compartilhamento. O fluxo de publicação já monta o jogo novo na raiz e o antigo em `/classico/`; só passa a valer quando a `main` receber esta branch. O save da versão atual foi convertido no mesmo endereço do jogo antigo, em servidor local. **Faltam:** dois celulares reais, um computador fraco, o teste com 10 pessoas e o save no endereço real.

**Aceite:** metas da seção 10; nenhum erro grave aberto; saves da versão atual testados no endereço real.

### Etapa 11. Depois do lançamento

**Objetivo:** crescer conforme o interesse real. **Tamanho:** G. Cada item é decidido à parte.

1. Online por convite, com correção de atraso apoiada na simulação previsível.
2. Liga com temporadas.
3. Versão de computador com Tauri e de celular com Capacitor.
4. Pacotes temáticos com rival, arena e coleção.
5. Placar mundial do desafio do dia, que exige servidor e cuidado contra trapaça.
6. Editor de arena.

**Situação:** feitos na branch `evolucao` os itens 1, 2, 4 e 6. Liga de quatro divisões e dez jogos por temporada; editor de arena com código para mandar a um amigo; Pacote Abissal (arena Aquário Real, rival ABISSAL e coleção de oito peças), que se abre subindo na Liga; e 1 contra 1 pela internet por convite, sem servidor do jogo. **Não feitos:** o item 3 pede ferramentas que não estão neste computador (Rust para o Tauri, Android Studio para o Capacitor); enquanto isso, o jogo já pode ser instalado pelo navegador no computador e no celular. O item 5 pede um servidor e uma conta em um serviço, que é decisão do dono do projeto. **Falta testar com gente:** uma partida online entre duas casas, em redes diferentes.

### Etapa 12. Direção de arte

**Situação:** feita na branch `evolucao`. Entraram a pintura nova dos personagens, 18 acabamentos animados, luz de corpo nas peças mais raras, vitrine dos menus com piso espelhado, 375 miniaturas tiradas pelo próprio jogo, menu, carreira, modos, vestiário, ajustes, fim de jogo e placar refeitos, cartão de confronto e tela de carregamento. Medido em 1080p, qualidade alta, neste computador: 4 ms nos menus e 5 a 7 ms na partida (meta 8,3). Primeiro carregamento 7,6 MB (meta 8). Falta olhar em celular de verdade e em computador fraco. As regras estão em `DECISOES.md`.

### Etapa 13. Identidade própria e cabeceio

**Pedido:** auditoria jogando muitas vezes, nome autêntico, menu que não pareça feito por IA, acabamento, física sem atravessar nada e um botão de cabecear com animação e conquistas.

**Feito:** nome Fominha, letra própria, menu no muro de campinho, cartazes, placar de placas, carregamento, ícones, capa e trailer novos; cabeceio em pé, no ar e de peixinho com treino, cinco desafios, seis conquistas, metas e prêmios; corpos sólidos; 15 peças novas, com o uniforme do clube do muro para quem começa; boina refeita. Detalhes e medidas em `docs/DECISOES.md`.

### Etapa 14. Versão realista

**Pedido:** qualidade visual inspirada no Mortal Kombat, algo realista feito no Blender, e abertura e tela de carregamento profissionais.

**Feito na branch `evolucao`:** atleta realista com as 352 peças; onze arenas, túnel e vestiário renderizados no Blender; luz, materiais e câmera novos; torcida em três dimensões fotografada; filme de abertura em tempo real; carregamento; menus, placar, tela de gol e fim de jogo no padrão novo; ícones, capa, trailer e miniaturas refeitos. Como refazer cada parte: `assets-src/real/LEIA-ME.md`. **Falta:** testar em celular de verdade e em computador fraco.

---

### Etapa 15. Polimento

**Pedido:** melhorar fundos, luz, personagens, roupas, personalização e efeitos sonoros, consertar o placar e recomendar os próximos passos visuais.

**Feito na branch `evolucao`:** onze arenas refeitas com gente, arquibancadas e casas detalhadas; festa do gol na torcida; foco de câmera e névoa; motor de som novo; placar novo; dobras no tecido, raiz do cabelo e número do short corrigidos; vestiário com manequim; trailer, capa e miniaturas refeitos.

**Próximos passos possíveis, cada um depende de aprovação:** rostos escaneados; tecido simulado; sons gravados; câmera de replay; teste em celular de verdade.

---

### Etapa 16. Movimento capturado

**Pedido:** movimento de pessoas reais no lugar da animação feita à mão, com acervos livres aprovados antes de baixar.

**Feito na branch `evolucao`:** corrida, saltos, pousos, freada, chutes, comemorações, vitória e defesa, com o acervo da CMU e o pacote de futebol de Anderson Rohr. **Continua à mão:** cabeceios, chute no ar, poderes e as outras comemorações.

---

### Etapa 17. Câmera de cinema

**Feito na branch `evolucao`:** close girando no chute de poder, câmera lenta no gol vista de trás da rede, corte para quem marcou, e replay em dois ou três ângulos, que também vale para o clipe salvo. Funciona no celular em pé e deitado. No online o ritmo não muda.

### Etapa 18. Poderes com efeito de cinema

**Feito na branch `evolucao`:** os 20 poderes ganharam efeitos novos, cada um com forma própria, com fogo e fumaça simulados no Blender, raios, pedras, gelo e luz que atinge o campo e os atletas. As regras dos poderes são as mesmas. Funciona também na reserva WebGL, na qualidade baixa e com "Menos movimento".

## 10. Metas de desempenho e qualidade

| Item | Meta |
| --- | --- |
| Computador de referência (GTX 1650), 1080p | Até 8,3 ms por quadro em 95% dos quadros |
| Celular intermediário | 60 quadros por segundo na qualidade baixa |
| Primeiro carregamento | Até 8 MB |
| Cada arena | Até 5 MB, sob demanda |
| Atleta vestido | Até 115 mil triângulos (Etapa 14; antes, 25 mil) |
| Memória de vídeo | Até 400 MB na qualidade alta |
| Testes automáticos | Até 1 minuto em paralelo |
| Partidas simuladas por versão | 1.000 por nível de dificuldade |

São metas a confirmar na Etapa 1, ainda sem medição do jogo novo.

**Em toda etapa:** testes de regra, comparação de imagem das telas principais, partida completa por comandos automáticos, medição de quadro e uma sessão jogada por você. Até hoje, nenhuma partida de teste foi registrada como jogada por uma pessoa.

---

## 11. Riscos e cuidados legais

| Risco | Chance | O que fazemos |
| --- | --- | --- |
| Modelo do personagem abaixo do desejado | Média | Etapa 1 decide cedo. Alternativas: gerador pago ou artista só para o corpo e o rosto |
| Escopo grande demais | Alta | Cada etapa publica algo jogável. Dá para lançar após a Etapa 7 com menos conteúdo |
| WebGPU instável em algum aparelho | Média | Reserva em WebGL 2 testada desde o início, versão do Three.js travada |
| Física nova tirar o jeito do jogo atual | Média | Comparação direta com a física de hoje, ajuste por item e sua aprovação antes de fixar |
| Vinte poderes confundirem | Média | Entram aos poucos pela carreira, com aviso visual e escolha na partida livre |
| Peça atravessando o corpo | Alta | Regiões escondidas e teste automático de combinações |
| Perda de saves | Baixa | Migração testada e cópia dos dados antigos |

**Caixas de recompensa.** O ECA Digital, Lei 15.211/2025, em vigor desde 17 de março de 2026, proíbe loot boxes em jogos voltados a crianças e adolescentes ou de acesso provável por eles. O plano não usa sorteio pago.

**Marcas.** A FIFA protege termos como "FIFA World Cup 26" e "World Cup". As menções à Copa do Mundo já saíram do projeto. Vale consultar um profissional sobre o nome "Finta 26" antes de um lançamento comercial. Seguem proibidos escudos, bandeiras oficiais, patrocinadores e pessoas reais.

**Repositório público.** Qualquer arquivo enviado pode ser baixado. Só entram assets com licença que permita redistribuir.

---

## 12. Decisões que dependem de você

| # | Decisão | Minha recomendação |
| --- | --- | --- |
| 1 | Migrar para TypeScript e Three.js em 2.5D | Sim, com a Etapa 1 como teste antes do compromisso |
| 2 | Cópia de segurança de `design/` | Repositório privado ou uma pasta na nuvem |
| 3 | Proporção do atleta | Versão B, decidida com imagens na Etapa 1 |
| 4 | Como criar o personagem | Base CC0 remodelada no Blender. Pagar gerador ou artista só se a prova pedir |
| 5 | Física nova | Comparar ligada e desligada na Etapa 4 e fixar só o que você preferir |

---

## 13. Fontes

**Vídeo e skill:** [Motion Studio](https://www.senyo-labs.xyz/motion-studio), [seeconever/motion-studio](https://github.com/seeconever/motion-studio)

**Engines:** [Three.js WebGPURenderer](https://threejs.org/manual/en/webgpurenderer), [Three.js no GitHub](https://github.com/mrdoob/three.js), [three.quarks](https://github.com/Alchemist0823/three.quarks), [Godot: exportar para a web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html), [Unity: web em celular](https://docs.unity3d.com/Manual/web-optimization-mobile.html)

**Arte e movimento:** [Guilty Gear Xrd na GDC](https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The), [estudo sobre sensação de impacto](https://arxiv.org/abs/2208.06155), [estudo sobre game feel](https://arxiv.org/abs/2011.09201)

**Assets:** [Quaternius: personagens](https://quaternius.com/packs/universalbasecharacters.html), [Quaternius: animações](https://quaternius.com/packs/universalanimationlibrary.html), [Mixamo: perguntas sobre licença](https://community.adobe.com/questions-696/mixamo-faq-licensing-royalties-ownership-eula-and-tos-589400)

**Blender:** [conector do Blender no Claude](https://claude.com/connectors/blender), [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills)

**Referência de gênero:** [Head Soccer Wiki: modos](https://headsoccer.wiki.gg/wiki/Beginners_Guide), [requisitos de desbloqueio](https://headsoccer.wiki.gg/wiki/Unlock_Requirements)

**Legal:** [Senado: ECA Digital entra em vigor](https://www12.senado.leg.br/noticias/materias/2026/03/17/eca-digital-para-protecao-on-line-de-criancas-e-adolescentes-entra-em-vigor), [análise sobre jogos eletrônicos](https://www.conjur.com.br/2025-out-22/impactos-do-eca-digital-no-segmento-de-jogos-eletronicos), [marcas da Copa de 2026](https://www.loeb.com/en/insights/passle/2026/05/the-sports-law-playbook-2026-fifa-world-cup-and-unauthorized-marketing)
