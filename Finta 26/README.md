# Finta 26

Futebol arcade 1 × 1 com três arenas e um vestiário de personagens. A versão atual do jogo roda no navegador. Abra o arquivo `index.html` no Brave ou sirva esta pasta em um servidor HTTP local. Não é necessária uma etapa de compilação.

- Use A e D ou as setas para andar, W ou a seta para cima para saltar e Espaço ou J para chutar.
- Personalize o jogador, escolha a dificuldade e marque cinco gols ou termine à frente no placar.
- O navegador guarda um personagem por origem. Use Exportar JSON para levar o perfil para outro endereço ou navegador.
- A arte do jogo web está em `kit.js`, `stadium.js`, `cover.js` e `season.css`. O botão Foto exporta o personagem em PNG de 1024 × 1024 pixels.

## Poderes e partida

Antes de escolher a dificuldade, selecione a arena e a duração. Abra **Como conquistar os 8 poderes** para consultar os efeitos. Acerte o alvo com a bola em um chute direto. Rebotes, cabeçadas, desvios e chutes de adversários separados por até dois passos da física invalidam a coleta.

Gol Gigante e Fortaleza movem o travessão. Barreira bloqueia dois impactos e Bola de Fogo atravessa a defesa. Folha Seca e Gravidade Lunar mudam a trajetória do próximo chute. Bola Elástica aumenta os rebotes até o toque do adversário ou o fim do efeito. Super Salto aumenta a altura do pulo. Cada lado recebe um poder por vez. Todos expiram após o gol.

O placar final conta chutes que acertaram a bola e itens coletados. A posse é a proporção de tempo desde o último toque de cada lado, sem incluir a contagem, a comemoração ou o tempo antes do primeiro toque.

## Rival e raridade DEUS

O rival tem quatro níveis: Fácil, Normal, Difícil e Profissional. Ele vê a bola com atraso e erro de posição conforme o nível, prevê a trajetória com a mesma física da partida e escolhe entre atacar, defender o gol, bloquear, cabecear ou se reposicionar. O rival só chuta virado para o gol adversário e não lê as teclas do jogador. A lógica fica em `ai.js`.

DEUS é a oitava e última raridade, acima de Imortal. A coleção Eclipse Solar segue a prancha em `assets/reference/deus-eclipse-solar.jpg`: halo dourado com sol na frente, cabelo de plasma turquesa com pontas douradas, olhos de eclipse, uniforme preto com emblema solar e costuras de luz, shorts com barra dourada e chuteiras pretas com turquesa. Quem usa qualquer peça DEUS projeta um anel de eclipse no chão. O chute com a coroa tem três fases: na preparação o halo se abre em fitas douradas, no contato dois anéis fecham em volta do tronco e uma explosão de luz sai do pé, e no fim os anéis somem e o halo volta. A bola chutada deixa um rastro turquesa. Nada disso muda a física nem cobre a bola. Com as seis peças, cada gol escurece o estádio com um eclipse.

No vestiário, o botão PROVAR DEUS mostra o conjunto completo e o chute sem salvar. Depois de vencer o PROFISSIONAL, o botão vira VESTIR DEUS e equipa as seis peças com um clique. Salvar, exportar e jogar sempre removem peças bloqueadas. Peças que já estavam num save antigo, criado antes da carreira, continuam liberadas.

## Carreira

Cada partida rende XP: 100 por vitória, 40 por empate e 20 por derrota, mais 15 por gol e 10 por poder coletado. Vitórias seguidas somam 25 XP a mais por vitória, até 100. O total é multiplicado pela dificuldade: 1 no Fácil, 1,3 no Normal, 1,7 no Difícil e 2,2 no Profissional. Os níveis abrem as raridades do vestiário: Épica no nível 2, Lendária no 4, Mítica no 7 e Imortal no 10. DEUS só abre ao vencer o PROFISSIONAL, e esse rival entra em campo vestindo o conjunto DEUS completo. O progresso fica salvo em `finta26-progress`, separado do personagem.

Para conferir as regras da versão web, execute `node tests/match.cjs` nesta pasta. Os testes rodam isolados do armazenamento do navegador.

## Recursos do editor

O arquivo `project.json` mantém a estrutura de recursos do GDevelop. Os sprites do editor são independentes dos desenhos vetoriais da versão web. As notas abaixo documentam a estrutura original do editor.

---

## 🚀 Novidades do Tema Copa do Mundo 2026

1. **Tema Visual Futebolístico e UI Copa 2026**:
   - As paletas neon clássicas foram substituídas por Verde e Ouro, remetendo ao clima vibrante do maior torneio de futebol do mundo.
   - Textos e branding atualizados para "Copa do Mundo 2026".
2. **Novos Sprites das Seleções**:
   - Expansão de itens de 6 para 10 em todas as categorias.
   - Roupas baseadas nas camisas das 10 seleções (Brasil, Argentina, França, Portugal, Inglaterra, Espanha, Uruguai, Croácia, EUA, México).
   - Chuteiras coloridas e chapéus/acessórios temáticos de torcedores.
3. **Sistema de Profundidade Dividida do Cabelo (Split-Hair Depth System)**:
   - Z-order sorting dinâmico inteligente que reposiciona mechas frontais e traseiras conforme a visão de frente, lado ou costas.
4. **Showroom de Exposição Premium**:
   - Grid luminoso com *spotlights* para apresentar os jogadores em estilo "Cabine de Uniforme".
   - Partículas dinâmicas e sombras animadas que reagem em sincronia.
5. **Zoom e Parallax**:
   - Controle deslizante (Zoom) para inspecionar as camisas, e mouse parallax para criar um feeling 3D da carta do jogador.
6. **Tri-Canvas Screenshot Exporter**:
   - Sistema de exportação de PNG que tira foto do jogador pronto (como se fosse um card da Copa) com fidelidade absoluta.

---

## 📂 Estrutura de Pastas do Projeto

O projeto está organizado na seguinte estrutura limpa e profissional:

```text
/Finta 26
├── index.html                   # Estrutura HTML5 do Companion Premium com showroom e filtros SVG
├── styles.css                   # Estilização CSS v3.0 (Z-index Stack, Neon Showroom, Particles, Animations)
├── app.js                       # Lógica JS v3.0 (Dynamic Hair Sorting, Zoom, Parallax, Tri-Canvas Screenshot)
├── project.json                 # Arquivo de Projeto do GDevelop 5 (Catalogado com as novas 36 variações de cabelo)
└── /assets
    ├── /logo
    │   └── logo_finta.png # Logotipo oficial premium da Finta 26 (512x128)
    ├── /backgrounds
    │   └── space_bg.png         # Fundo espacial neon animado (1280x720)
    ├── /sfx
    │   ├── click.wav            # Som de clique padrão
    │   ├── success.wav          # Som harmônico de sucesso ao salvar
    │   ├── random.wav           # Som de varredura ao randomizar
    │   └── reset.wav            # Som descendente ao resetar
    └── /sprites
        ├── /wings               # 10 Estilos de asas ou capas de bandeira (Frente, Lado, Costas)
        ├── /body                # 10 Tons de pele / corpos de alta definição (Frente, Lado, Costas)
        ├── /hair                # 60 sprites de cabelo em split-depth (Split Front/Back, Frente, Lado, Costas)
        ├── /eyes                # 10 Estilos de olhos (Frente, Lado, Costas transparentes)
        ├── /mouth               # 10 Expressões de boca (Frente, Lado, Costas transparentes)
        ├── /clothes             # 10 Modelos de camisas de seleções (Frente, Lado, Costas)
        ├── /shoes               # 10 Chuteiras de cores diferentes (Frente, Lado, Costas)
        ├── /hats                # 10 Chapéus e gorros de torcedores (Frente, Lado, Costas)
        └── /accessories         # 10 Acessórios de rosto/corpo temáticos (Frente, Lado, Costas)
```

---

## 🎮 Como Abrir e Executar o Playable Companion

Para testar a cabine de customização premium diretamente no seu navegador:
1. Navegue até a pasta do projeto: `Finta 26`.
2. Dê um clique duplo no arquivo **`index.html`** para abri-lo no Chrome, Edge, Firefox ou Opera.
3. **Divirta-se!** A cabine carregará todos os sprites de forma local, permitindo rotacionar o personagem em 3 direções, escolher cores personalizadas para o cabelo com o sistema split de profundidade automática, testar o Zoom, ver as partículas flutuando, randomizar a aparência, exportar/importar arquivos JSON e baixar uma imagem PNG transparente perfeita do avatar.

---

## 🛠️ Como Abrir no GDevelop 5

O projeto está totalmente catalogado e pronto para a engine GDevelop 5:
1. Abra o **GDevelop 5** no seu computador.
2. Na tela inicial, clique em **"Abrir um Projeto"** (Open a Project).
3. Selecione o arquivo **`project.json`** localizado na pasta do projeto:
   `Finta 26\project.json`.
4. A engine carregará automaticamente o catálogo completo dos sprites, as variáveis globais configuradas (`SelectedWings`, `SelectedView`, etc.) e os novos objetos.

### Divisão de Objetos de Cabelo (GDevelop 5):
O objeto antigo de cabelo foi dividido em dois objetos de sprite no layout para espelhar o comportamento do motor Web:
- **`AvatarHairBack`**: Representa as mechas de trás do cabelo.
- **`AvatarHairFront`**: Representa as mechas da frente do cabelo.

### Pilha de Camadas Dinâmica (Z-Order Stack v3.0):

Para garantir que não haja erros de sobreposição de imagem nas três direções, posicione os objetos na seguinte ordem Z-Index dentro da cena do GDevelop:

**Quando a vista for FRENTE (`front`) ou LADO (`side`):**
1. `AvatarWings` (Z: 1) - Asas (atrás de tudo)
2. `AvatarHairBack` (Z: 2) - Cabelo Traseiro
3. `AvatarBody` (Z: 3) - Corpo base do avatar
4. `AvatarHairFront` (Z: 4) - Cabelo Frontal (franja/laterais que cobrem a testa)
5. `AvatarEyes` (Z: 5) - Olhos
6. `AvatarMouth` (Z: 6) - Boca
7. `AvatarClothes` (Z: 7) - Roupas
8. `AvatarShoes` (Z: 8) - Sapatos
9. `AvatarAccessory` (Z: 9) - Acessório (óculos/máscaras)
10. `AvatarHat` (Z: 10) - Chapéu / Elmo (no topo da cabeça)

**Quando a vista for COSTAS (`back`):**
1. Ocultar o objeto `AvatarHairFront` (`AvatarHairFront.Hide()`)
2. Alterar o Z-Index dos seguintes elementos para:
   - `AvatarBody` (Z: 2)
   - `AvatarClothes` (Z: 5)
   - `AvatarShoes` (Z: 6)
   - `AvatarHairBack` (Z: 7) - Agora renderizado NA FRENTE do corpo para cobrir as costas
   - `AvatarWings` (Z: 8) - Asas ficam por cima do cabelo traseiro se abertas
   - `AvatarAccessory` (Z: 9)
   - `AvatarHat` (Z: 10)

Essa lógica de reordenação dinâmica de Z-Order está configurada por meio de eventos condicionais no arquivo de projeto do GDevelop.

---

## 🎨 Especificações dos Sprites de Alta Qualidade

Todos os sprites foram estruturados em uma base matemática simétrica em canvas transparentes de **256x256 pixels**:
- **Alinhamento do Corpo**: O tronco, a cabeça e os membros estão perfeitamente centralizados nas visões de Frente, Lado e Costas.
- **Ocultação Traseira Natural**: Para evitar que olhos e boca flutuem ou causem bugs visuais na visão de costas (`back`), os respectivos sprites das costas para olhos (`eyes_X_back.png`) e boca (`mouth_X_back.png`) são **imagens transparentes em branco**, ocultando as características faciais do avatar automaticamente ao virar de costas.
