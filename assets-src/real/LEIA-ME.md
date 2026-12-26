# Versão realista (Etapa 14): como refazer cada parte

Tudo roda no Blender 5.2 sem abrir janela (`blender -b --factory-startup -P programa.py -- ...`) ou no Python. O material de base (MakeHuman, MPFB e Poly Haven, todos CC0) fica em `material-baixado/`, fora do git, e será apagado no fim do projeto. Sem ele, estes programas não rodam; o que o jogo usa já está em `finta/public/`.

| Parte | Programas, em ordem | Vai para |
| --- | --- | --- |
| Atleta e roupas | `corpo.py` (sem `--factory-startup`, usa o MPFB), `base.py`, `roupa.py` (short primeiro, depois as camisas), `montar.py atleta` e `montar.py roupas` | `public/assets/atleta.glb`, `roupas.glb` |
| Cabelos, cabeça, costas | `cabelo.py cabelos`, `cabeca.py cabeca`, `cabeca.py costas` | `public/assets/` |
| Pele, fios e malha | `pele.py`, `fios.py`, `malha.py` | `public/texturas/` |
| Gente das arenas | `plateia.py` (18 pessoas em dois gestos, salva `trabalho/plateia.blend`) | usada por `kit.py` |
| Arenas e túnel | `kit.py` (peças, gente e luz), `arenas.py <saída> <lugar> [largura] [amostras] [camadas, ex.: 012]`, `gravar.py`, `folha2.py` para conferir | `public/texturas/<lugar>_0.webp` (longe), `_1.webp` (perto, calmo), `_2.webp` (perto, festa do gol); `public/lugares/` são fotos tiradas no jogo |
| Pisos | `chao.py` | `public/texturas/chao_*.webp` |
| Nome, medalha e arte do carregamento | `letreiro.py`, `vestir.py`, `capa.py` | `public/img/` |
| Movimento capturado | `movimento/fbx.py` no Blender para o pacote de futebol (FBX), depois `movimento/gerar.py` (usa `bvh.py` e `corpo.py`; `movimento/ver.py` desenha as tomadas para escolher o trecho) | `src/render/captado.ts` |
| Só para olhar | `luz.py`, `olhar.py`, `folha.py` | nada |

- Render grande falha na placa GTX 1650: usar `FOMINHA_CPU=1`.
- Os nomes das peças e dos ossos são os que o jogo procura; `clavL` e `clavR` são novos. Os GLB usam compressão Draco.
- Expressões do rosto: pisca, sorri, grita, raiva, triste. A cor do vértice guarda sombra (r), ponta do cabelo ou raiz (g).
- Depois de mudar uma peça, refazer as miniaturas: `node tools/miniaturas.ts http://localhost:5226/ <categorias>`.
