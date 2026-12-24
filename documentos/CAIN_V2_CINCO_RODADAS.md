# CAIN V2 — Relatório consolidado das cinco rodadas de desenvolvimento

> **Identidade atual (24/12/2026):** este documento pertence ao [CAIN Studio](https://github.com/douglascorreacavasso/CAIN-Studio), projeto ativo anteriormente denominado CAIN Autotelic. É distinto do [CAIN](https://github.com/douglascorreacavasso/CAIN) (antigo CAIN_Lab), cujo desenvolvimento foi encerrado. Nomes de versões, identificadores técnicos, resultados e nomes de artefatos históricos permanecem válidos.

Responsável: Douglas Corrêa Cavasso. Data: 19/12/2026. O CAIN é laboratório experimental de criação computacional e descoberta funcional em geometria/massas e molas. Não é inteligência geral nem física certificada.

| Rodada | Versão | Avanço e evidência |
|---|---|---|
| 1 | Alpha 10 | Alpha 9 aprovada [Windows](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50054912561/job/154310534870). Bootstrap com 23 previsores, seis operações e três estruturas retestadas de dois doadores nativos. Seeds 1913, 1931, 1933, 1949: 0→3→10 itens cada em 700 ciclos. A/B 12 seeds: sem dupla função; BCE teste 0,69265→0,35877, rede persistida. |
| 2 | Alpha 11 | 276 candidatos, 135 aprovados, 96 retidos; dois doadores nativos autônomos, 24 alvos independentes ainda sem dupla função robusta. Inferência real Sketch-RNN cat, 104 traços/93 segmentos. |
| 3 | Alpha 12 | Recombinação parental: A 1/6 vs B 5/6, quatro filhos arquivados, quatro condições de massa; média 0,44954→1,95532. Rede protegida 6 aceites/2 rejeições; holdout independente BCE 0,693008→0,500907. Três checkpoints externos reais (cat, bird, flower), 9/9 testes de observação visual melhoraram. [CI Windows](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50378445790) e [instalador](https://github.com/douglascorreacavasso/CAIN-Studio/releases/download/v2.0.0-alpha.12/CAIN-Autotelic-Setup-x64.exe) aprovados. |
| 4 | Alpha 13 | 16 seeds, 384 candidatos por braço; suporte A 0/16 B 3/16; recombinação A 1/6 B 3/6, dois novos filhos arquivados. Evolução 6/6 filhos com topologia nova e dupla função robusta. Transferência independente inicial 0/16 dupla função. 25 baterias locais aprovadas. [CI candidata](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50562944144). |
| 5 | Alpha 14 experimental | Política neural operacional A 74/144 B 88/144 C não treinada 86/144; efeito pequeno da aprendizagem sobre C. Receptor independente pré-qualificado: 5 elegíveis/24; A e B quatro robustos, nenhum ganho B. 28 baterias locais aprovadas; três novos ensaios repetidos com resultados idênticos. |

## Limites e próximos passos

- A base opcional corrige os quatro seeds antes vazios, não garante biblioteca não vazia para todo mundo futuro sem bootstrap.
- O resultado da Alpha 12/13 prova combinação em cenário experimental de recombinação parental. A Alpha 14 mostra capacidade condicional em topologia independente pré-qualificada, mas não superioridade sobre controle.
- Os checkpoints Sketch-RNN são da mesma arquitetura. Observação de saídas, não transferência de pesos do professor; o fallback é motor nativo.
- A rede funcional é pequena e o treino usa replay de ensaios. O ganho do controle treinado sobre a rede não treinada é pequeno e não representa criatividade geral. Apenas transmissão foi aprovada no ensaio de política.
- A versão distribuída no main permanece a última com homologação real. O fluxo CI verifica Windows, atualização, Chromium, SHA-256, iniciador, publicação e promove código/instalador/index/manifesto juntos. Não declarar Alpha 13/14 publicada antes de confirmação da CI e do manifesto.
- Assinatura digital própria do EXE e teste manual em outro computador permanecem pendentes.

Documentação detalhada: [Alpha 10](ALPHA10_RODADA1.md), [Alpha 11](ALPHA11_RODADA2.md), [Alpha 12](ALPHA12_RODADA3.md), [Alpha 13](ALPHA13_RODADA4.md), [Alpha 14](ALPHA14_RODADA5.md).
