# CAIN Studio R3 — pesquisa MAP-Elites, Novelty Search e modelo inverso
Proposta fornecida pelo Douglas aplicada em cópia isolada do CAIN Studio, não CAIN original. **A superioridade criativa NÃO foi homologada.** Mapa de pesquisa e descritores integrados como opt-in; nenhuma mudança no padrão nativo, pesos Alpha14/R1/R2 ou instalação. Rede inversa desativada por padrão.

## Diagnóstico da referência
Dez sementes, defaults sem alteração, contagem de cada oracle, incluindo população inicial e candidatos não escolhidos.
| Método | melhor médio | cobertura reportada | cobertura visitada | global >.9 | avaliações/rodada |
|---|---:|---:|---:|---:|---:|
| Utilidade | .64852 |18.6|18.6|0/10|301|
| Genético | .64831 |21.9|21.9|0/10|300|
| Híbrido | .98730 |99.9|99.9|10/10|601|
O resultado original se reproduz, mas híbrido usa ~2x oracle e regra de cobertura reportada difere (retidos vs visitados). Neste caso as duas coberturas e máximo observado coincidem, mas isso não torna comparação justa.

## Benchmark justo, novo (sem tuning)
4 paisagens sintéticas holdout distintas x6 seeds x5 braços x384 oracle, população inicial comum16, 46.080 avaliações. Dev separado, nenhum ajuste após dados. A hill, B recombinação forte, R random, M MAP+novidade, H M+polynomial Ridge inverso após ≥128 observações e ≥32 nichos. Genótipo 4D, comportamento não-linear 2D, utilidade independente. Research archive separado de biblioteca útil (≥.7).
| braço | cobertura média | QD | melhor utilidade | nichos úteis |
|---|---:|---:|---:|---:|
| A |46.625|17.823|.8383|8.50|
| B |59.50|18.586|.8269|8.54|
| R |74.833|7.224|.6706|.54|
| M |80.583|7.890|.6467|.625|
| H |82.708|6.638|.5640|.458|
4/6 critérios: orçamento, ativação inversa, cobertura H-M e MAP cobertura passam; utility H-M e contra forte falham. H 1.96 acertos alvo em 90.5 tentativas médias (~2.16%). Cobertura favorecida às custas da função útil. Não promover.
Contraste/ausência/opostos/deltas: seis trajetórias controladas distinguíveis quanto a velocidade, tendência, acumulação, ausência≠zero e oposição contra referência; final-only só dois valores únicos. Prova de representação, não ganho de utilidade.

## Aplicação nativa CAIN Studio
Core/laboratory Alpha14 exatos: L.create, A.apply, A.check criam quatro formas abstratas; genótipo oito coordenadas, descritor spans x/y + trajetória de A.observe. Oracle geométrico independente checa tipo, contagem, raio, limites, folga e objetivo compacto/equilibrado/espalhado. Não certifica física real.
3 objetivos x4 sementes disjuntas x5 braços x192 (incl16 init), 11.520 native oracle. Pesquisa retém elite por célula e dedup genotype; biblioteca candidata somente geometria completa e utilidade≥.7. H experimental opt-in, mesma fase fria.
| braço | cobertura | nichos úteis | melhor | QD |
|---|---:|---:|---:|---:|
| A |45.50|7.50|.8451|16.648|
| B |55.67|5.08|.8284|16.848|
| R |67.00|1.83|.6978|14.514|
| M |70.67|2.58|.7094|14.546|
| H |76.42|2.08|.6945|15.141|
7/9 gates, utilidade M vs forte e H vs M falham. H ~0.083 acerto alvo/20.25 tentativas (~0.41%). Runtime médio A8.73/B8.70/R6.49/M8.87/H8.53 ms por192 (microbenchmark in-process; não extrapolar ao app). Negative harness chained comparison antes de qualquer eval, corrigida só assertiva; sem retune/holdout repetido. 
Integração R3: página opt-in no Handler desktop real; SQLite pesquisa/boas candidatas separadas, hash de fonte/revisão, resultado/recepção exata após restart, nenhuma promoção automática. 26 verificações HTTP, dois novos pedidos integração (não holdout): M63 nichos/1 candidata/0 inverse; H73/0/27 inverse; total136 pesquisa/1 candidata. Modelo inverso rotulado reprovado e desativado por padrão. Sem peso emitido ou alteração estável. 
## Próximo protocolo (hipótese, não executado)
Duas faixas de orçamento fixo, ex. 75% busca forte de utilidade /25% fronteira QD, arquivo de exploração e elites úteis separados. Compare NEW worlds com orçamento oracle igual, não inferioridade de utilidade e aumento de nichos úteis novos, sem promover baixa utilidade. Descritores temporais testados com ablação independente. Inverse não padrão dada taxa alvo baixa. Não reutilizar holdout atual para tuning.
