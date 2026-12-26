# Decisões do Finta 26

A mais recente fica em cima. Cada decisão diz o que foi escolhido e por quê.

## 26/12/2026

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
