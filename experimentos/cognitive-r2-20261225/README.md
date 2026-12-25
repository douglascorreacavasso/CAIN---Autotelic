# CAIN Studio — R2 rede funcional 8→8→1 (reprovada)
Uma única nova bateria pré-registrada; não reconstrução Alpha14 nem alteração do candidato R1. Fonte nativa laboratório SHA256 eb488366866eebba1969a01944adedaac1341d4977123b57d0a5e161c351888c; script ea7fe1fbed2ba5ec73fc79290f216cb96219acbe7fd5340a7ef934cb99777df9; prereg 9b5d8869ca6c4cf931a63827be287efa6aab284a421d096d3687fe0adff22fef. Treino nativo L.neuralTrain com 96 ensaios de oito mundos novos; dev 72 ensaios/seis mundos; holdout oito mundos novos de topologias de alvo distintas (vetadas duplicatas antes de medir), 48 ensaios por braço. Rede inicial seed 64001; uma atualização native, geração1; freeze hash 35bb85ca34ac0039668ae9118a917b2256655a1a9f08fdd83e6897f3ba18638c. BCE dev .6920306→.6771141; sem tuning, holdout nunca usado para treino.

A: descoberta nativa primeiras seis propostas. B: guia treinada ordena24 propostas e ensaia seis. C: mesma shortlist guia, pesos iniciais não treinados, seis ensaios. Igual orçamento de ensaios, não de propostas pontuadas; alternância de ordem. O oracle independente recomputou aceitação e valor dos dados de ensaio nativo, verificou requisitos necessários de suporte/transmissão, geometria inalterada e restore exato; não é segundo simulador físico.

| Métrica | A | B | C |
|---|---:|---:|---:|
| Aprovados /48 |27|25|26|
| Soma melhor por mundo |11.1292|11.3249|11.2204|
| Soma de valores aprovados |34.7627|31.7481|33.2331|
| p50 ms |335.714|316.730|329.779|
| p95 (máximo) ms |396.296|414.261|424.361|

5/6 critérios: dev BCE, melhor soma, p50 <=1.10*A, independência, oracle passam; qualidade principal (B ≥3 aprovações acima de A e C) falha. **Reprovado, nenhum peso promovido e nenhum reteste/ajuste no holdout.** Modelo novo/recibos guardados localmente, sem publicação de pesos. Alpha14, R1, instalação e dados anteriores intactos.
Pequena coorte sintética, sem prova ampla de criatividade, inteligência ou eficácia neural generalizável. Pipeline cognitivo R1 continua parcial; quatro fábricas e prova nativa limitadas, não integrado ao modelo ativo.
