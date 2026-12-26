<div align="center">

<img src=".github/readme/banner.svg" alt="Finta 26: futebol arcade, um contra um" width="100%">

<br>

<p><b>Futebol arcade um contra um, direto no navegador.</b> 24 rivais, 11 arenas, 20 poderes, carreira, copa, liga e um vestiário com 337 peças.</p>

<a href="https://gabrielnovaesdev.github.io/finta-26/"><img src="https://img.shields.io/badge/ver_ao_vivo-gabrielnovaesdev.github.io%2Ffinta--26-ffd257?style=for-the-badge&labelColor=0b0b0c" alt="Ver ao vivo"></a>

<img src="https://img.shields.io/badge/JavaScript-1a1a1c?style=for-the-badge&logo=javascript&logoColor=ffd257" alt="JavaScript">
<img src="https://img.shields.io/badge/Canvas-2D-1a1a1c?style=for-the-badge&labelColor=0b0b0c&logo=html5&logoColor=ffd257" alt="Canvas 2D">
<img src="https://img.shields.io/badge/CSS3-1a1a1c?style=for-the-badge&logo=css&logoColor=ffd257" alt="CSS3">
<img src="https://img.shields.io/badge/F%C3%ADsica-60_Hz-1a1a1c?style=for-the-badge&labelColor=0b0b0c" alt="Física 60 Hz">
<img src="https://img.shields.io/badge/Sem_build-1a1a1c?style=for-the-badge" alt="Sem build">

<br>

<sub>

**[Sobre](#-sobre)** &nbsp;·&nbsp; **[Como jogar](#-como-jogar)** &nbsp;·&nbsp; **[Os oito poderes](#-os-oito-poderes)** &nbsp;·&nbsp; **[O rival](#-o-rival)** &nbsp;·&nbsp; **[Carreira e vestiário](#-carreira-e-vestiário)** &nbsp;·&nbsp; **[Rodando localmente](#-rodando-localmente)** &nbsp;·&nbsp; **[Estrutura](#-estrutura)**

</sub>

</div>

<br>

<a href="https://gabrielnovaesdev.github.io/finta-26/"><img src=".github/readme/preview.webp" alt="Abertura do Finta 26, com o personagem da coleção Eclipse Solar" width="100%"></a>

<br>

## ◆ Sobre

O endereço do jogo abre a **nova versão, em 3D**, descrita em [A nova versão](#-a-nova-versão). A **versão clássica, em 2D**, continua em [/classico/](https://gabrielnovaesdev.github.io/finta-26/classico/), e é dela que falam as seções abaixo. Os comandos são os mesmos nas duas, e quem já jogava leva o progresso para a nova.

**O clássico** é um jogo de futebol arcade, um contra um, que roda direto no navegador. Tem três arenas, oito poderes, um vestiário para montar o seu jogador e uma carreira que libera peças novas. Tudo em **HTML, CSS e JavaScript**, sem biblioteca, sem motor de jogo e sem etapa de build: os personagens e os estádios são desenhados por código.

## ◆ Como jogar

| Tecla | Ação |
| --- | --- |
| `A` `D` ou `←` `→` | Andar |
| `W` ou `↑` | Pular |
| `Espaço` ou `J` | Chutar |

Escolha a arena, a duração e a dificuldade. Vence quem marcar cinco gols ou terminar na frente.

## ◆ Os oito poderes

Os poderes aparecem em campo. Para pegar um, acerte o alvo com a bola em um **chute direto**: rebote, cabeçada e desvio não valem. Cada lado carrega um poder por vez, e todos acabam depois de um gol.

| Poder | Efeito |
| --- | --- |
| **Gol Gigante** | Levanta o travessão do adversário |
| **Fortaleza** | Abaixa o travessão do seu gol |
| **Barreira** | Bloqueia dois impactos |
| **Bola de Fogo** | Atravessa a defesa |
| **Folha Seca** | Muda a curva do próximo chute |
| **Gravidade Lunar** | Muda a queda do próximo chute |
| **Bola Elástica** | Aumenta os rebotes |
| **Super Salto** | Aumenta a altura do pulo |

## ◆ O rival

São quatro níveis: Fácil, Normal, Difícil e Profissional. O rival vê a bola com atraso e com erro, conforme o nível, e prevê a trajetória com a mesma física da partida. A partir daí escolhe entre atacar, defender, bloquear, cabecear ou se reposicionar. Ele não lê as teclas do jogador.

## ◆ Carreira e vestiário

Cada partida rende XP, multiplicado pela dificuldade, e os níveis abrem as raridades do vestiário:

| Raridade | Como abre |
| --- | --- |
| Épica | Nível 2 |
| Lendária | Nível 4 |
| Mítica | Nível 7 |
| Imortal | Nível 10 |
| **DEUS** | Vencer o Profissional |

**DEUS** é a oitava e última raridade. A coleção Eclipse Solar tem halo dourado, cabelo de plasma turquesa e um chute próprio em três fases. Com as seis peças, cada gol escurece o estádio com um eclipse. Nada disso muda a física. No vestiário, **PROVAR DEUS** mostra o conjunto antes de você liberar.

O botão **Foto** exporta o personagem em PNG de 1024 × 1024. O progresso fica salvo no navegador, e **Exportar JSON** leva o perfil para outro lugar.

## ◆ A nova versão

A pasta `finta/` guarda o jogo que está no ar, em 3D: 24 rivais, 11 arenas, 20 poderes, 337 peças, carreira, copa, liga e 1 contra 1 pela internet. O clássico fica em `Finta 26/`.

```bash
cd finta
npm ci
npm run dev     # http://localhost:5226
npm test        # regras, conteúdo e traduções
npm run build   # pasta dist/, pronta para publicar
```

O plano e as decisões estão em `docs/`.

## ◆ Rodando localmente

O clássico não precisa de instalação. Abra `Finta 26/index.html` no navegador, ou sirva a pasta:

```bash
git clone https://github.com/gabrielnovaesdev/finta-26.git
cd finta-26
python3 -m http.server 8000 --directory "Finta 26"   # http://localhost:8000
```

Para conferir as regras (física, poderes, rival e carreira):

```bash
node "Finta 26/tests/todos.cjs"
```

Todo push na `main` roda os testes das duas versões e publica as duas no GitHub Pages.

## ◆ Estrutura

```text
Finta 26/
├── index.html      Telas, menus e campo
├── app.js          Partida, física a 60 Hz e interface
├── ai.js           Rival: visão, previsão e decisões
├── powers.js       Os oito poderes
├── progress.js     XP, níveis e desbloqueios
├── kit.js          Desenho do personagem e das peças
├── wardrobe.js     Vestiário
├── stadium.js      As três arenas
├── cover.js        Arte da abertura
├── sound.js        Sons gerados por código
├── *.css           Estilos
├── assets/         Logotipo e a prancha da coleção Eclipse Solar
└── tests/          Testes das regras
```

O primeiro protótipo, feito no GDevelop com sprites, está guardado na branch [`prototipo-gdevelop`](https://github.com/gabrielnovaesdev/finta-26/tree/prototipo-gdevelop).

<br>

---

<div align="center">

<sub>Feito por <a href="https://github.com/gabrielnovaesdev"><b>Gabriel Novaes</b></a> &nbsp;·&nbsp; <a href="https://linkedin.com/in/gabrielnovaesdev">LinkedIn</a> &nbsp;·&nbsp; <a href="https://www.instagram.com/gb__novaes/">Instagram</a> &nbsp;·&nbsp; <a href="https://gabrielnovaesdev.vercel.app/">Portfólio</a></sub>

</div>
