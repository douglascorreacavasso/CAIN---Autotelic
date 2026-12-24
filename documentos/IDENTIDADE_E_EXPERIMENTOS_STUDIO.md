# Identidade do CAIN Studio e mapa da pesquisa experimental

**Atualização documental em 24/12/2026.** Renomeação confirmada pela identidade dos repositórios GitHub, sem trocar seu histórico:

| Projeto | Nome anterior do repositório | Nome atual e URL canônica | ID GitHub | Situação |
|---|---|---|---|---|
| CAIN (original) | `CAIN_Lab` | [`CAIN`](https://github.com/douglascorreacavasso/CAIN) | 1495803565 | Desenvolvimento encerrado; preservar história como referência. |
| CAIN Studio | `CAIN---Autotelic` | [`CAIN-Studio`](https://github.com/douglascorreacavasso/CAIN-Studio) | 1497137136 | Projeto ativo; continuidade de pesquisa e desenvolvimento. |

O nome “Autotelic” ainda pode aparecer como alias histórico e identificador técnico (p.ex. nomes de instaladores, pacotes, sessões, AppId e caminhos no código). Não renomeá-los automaticamente: preservam identidade, compatibilidade e reprodutibilidade. Usar a nova URL para referências e futuros trabalhos. O nome `CAIN_Lab` designa o projeto original somente em documentação histórica. Não misturar motores, resultados, redes ou recibos dos dois projetos.

## Trilha de evidências experimentais do Studio

As referências apontam para os commits originais de cada rodada, não para uma cópia dos resultados. A renomeação não modifica provas, métricas, hashes nem o status de aprovação. O `main` de referência para as rodadas foi `1b84238c52f9089889a7aff6361d980cc3fbe39e`.

| Rodada | Resultado e evidências originais | Escopo/decisão |
|---|---|---|
| R1 | [b1337e49caf7](https://github.com/douglascorreacavasso/CAIN-Studio/tree/b1337e49caf7392376dca84856799ad219532e3c/experimentos/studio-exploracao-r1) | Bancada exploratória opt-in e grafo experimental; rede sombra reprovada na seleção funcional em reserva. |
| R2 | [9a192b2e0752](https://github.com/douglascorreacavasso/CAIN-Studio/tree/9a192b2e0752b8d54ad724af0dad09b4a8061a51/experimentos/studio-exploracao-r2) | Diagnóstico de carga e retenção de criações; hipótese de suporte não aprovada. |
| R3 | [6ca728d2d1d8](https://github.com/douglascorreacavasso/CAIN-Studio/tree/6ca728d2d1d81090339674c7f262745325a64e9f/experimentos/studio-exploracao-r3) | Seleção de âncoras por caminho mínimo reprovada. |
| R4 | [34a820fd7ae8](https://github.com/douglascorreacavasso/CAIN-Studio/tree/34a820fd7ae85a5f1bc4bee5a693c0ac46d809fd/experimentos/studio-exploracao-r4) | Resposta linearizada multirrestrição reprovada frente aos controles. |
| R5 | [729a2aee3a3f](https://github.com/douglascorreacavasso/CAIN-Studio/tree/729a2aee3a3f760c5bdffaf5e663128b78a69614/experimentos/studio-exploracao-r5) | Busca por feedback físico com orçamento equiparado; não demonstrou superioridade adaptativa. |

**Próxima hipótese após R5:** explorar geração de fragmentos, topologia e composição com custo equiparado e casos inéditos, sem relaxar os controles. R1–R5 são candidatas experimentais; resultados negativos permanecem preservados e não equivalem a melhoria neural, homologação física ou aprovação produtiva.

## Documentação corrente

- [README e histórico de versões](../README.md)
- [Relatório consolidado Alpha 10–14](CAIN_V2_CINCO_RODADAS.md)
- [Arquitetura de pesquisa](ARQUITETURA_V2.md)
- [Base científica e procedência](BASE_CIENTIFICA.md)
- [Documentação de base do ecossistema](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE)

Esta atualização é exclusivamente documental. Não houve alteração de código, pesos, artefatos, instalação, dados ou execução de experimento. Os READMEs e arquivos de prova dos commits experimentais anteriores continuam intactos e podem usar os nomes históricos. Não se deve converter registros negativos em evidência positiva.
