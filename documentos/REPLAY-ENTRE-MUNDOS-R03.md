# CAIN Alpha 14 — replay seletivo entre mundos (candidata R03)

Adaptação experimental para a **criatividade mecânica** do laboratório. Usa `compareIndependentReceiver` existente e suas duas estratégias reais de ensaio: controle nativo (motores nativos ou transferência individual, conforme Alpha 14) e recombinação de dois doadores. Usa o mesmo orçamento de 12 candidatos por braço e o mesmo receptor. Não altera a política neural existente, não arquiva nenhuma malha, não escreve saves, não muda mundos e não toca no instalador.

## Como reproduzir

- `node testes/test_replay_entre_mundos_smoke.cjs`: controle com topologias do experimento anterior; avalia opt-in, rejeição de seed de doador, limite de retenção, replay reprodutível e imutabilidade.
- `node testes/test_replay_entre_mundos_r03.cjs`: cria mundos no motor real, avança 300 ciclos por seed e testa as malhas funcionalmente. Pode demorar. Saída da execução em [JSON](experimentos/replay-entre-mundos-r03.json).

A memória guarda só evidências pareadas, por seed receptora, dois doadores e faixa de semelhança geométrica. O peso do par é amortecido pela amostra (`n/(n+4)`) e a média global dá o mesmo peso a cada par. Há limite por mundo, doador e total. A política só opta por combinar se superar a margem e houver grupos de evidência suficientes. A capacidade e os pesos existentes da rede Alpha 14 não são modificados. Não é treinamento de uma nova rede. A exportação serve para análise; não há troca automática entre processos.

## Resultado

- 12 mundos de treino; 2 elegíveis. 24 mundos de reserva, todos ausentes do treino; 8 elegíveis. A reserva também trocou ambos os doadores. Os mundos excluídos por falta de suporte ou topologia computável não contam como êxito.
- Soma do valor funcional dos melhores candidatos na reserva: **controle nativo 11,791010**, **sempre combinar 6,750064**, **seletivo 11,791010** (0 combinações). São oito receptores, não oito seeds de treino; as notas de reserva nunca alimentaram a memória. O seletivo não superou o nativo, por isso fica no laboratório.
- A comparação foi com malhas geradas no CAIN e ensaios físicos do simulador existente, não com criatividade humana, manufatura ou certificação de estruturas. A amostra de treino positiva é insuficiente para validar uma promoção.

A candidata não adiciona controle na interface nem modifica a produção. As baterias originais `test_core.js`, `test_composition.js`, `test_laboratory.js` e `test_neural_replay.cjs` foram reexecutadas e passaram. `test_adaptation.js` excedeu 50 s em execução concorrente; sem conclusão para essa bateria naquele corte. Sem homologação Windows.
