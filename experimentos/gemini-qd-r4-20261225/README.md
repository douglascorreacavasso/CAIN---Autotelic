# CAIN Studio R4 — two-lane 75/25, reprovado
Uma única nova hipótese corretiva a partir de R3: faixa de utilidade forte, 75%, e fronteira de pesquisa QD 25%, arquivos separados, modelo inverso desligado. Genótipo abstrato, descritores de comportamento e utilidade independentes. Não alterar Alpha14/R1–R3, instalação ou modelo ativo.

## Protocolo
Novo holdout sintético 4 paisagens ×6 novas seeds ×5 braços ×384 oracle, mesmos16 candidatos iniciais. T executa 276 utilidade +92 fronteira post-initial. A hill, B recombinação forte, R random, M QD bruto, T duas faixas. Native: três novas famílias 3/5/6 figuras abstratas em 3D ×4 seeds ×5 braços ×192 oracle, 16 iniciais, T132 utilidade+44 fronteira. CAIN L.create, A.apply, A.check exatos e oracle independente tipo/contagem/raio/limites/folga/objetivo; nenhuma ação externa. Useful niche somente completo e utilidade≥.7; não promover baixa utilidade.
Pré-fixado T melhor médio >= max(A,B)-.01; ≥75% pares dentro .05 maior A/B; úteis médios >= max(A,B)+.5, orçamento igual. Pesquisa visitada/QD/tempo/novos úteis vs união A/B secundários. Sem tuning.

## Sintético: 46.080 avaliações holdout por execução (24 pares)
A primeira execução completou os dados mas falhou serialização NumPy int64 antes de salvar/mostrar resultados. Uma única recuperação determinística autorizada, alteração exclusiva json.dumps default=lambda v:v.item(), critérios/seed/código de busca idênticos. Não observaram resultados da primeira rodada; tempos abaixo da recuperação. São 46.080 avaliações holdout repetidas tecnicamente, não 92.160 experiências distintas. Dev separado 3.840 oracle por execução.
| braço | melhor | cobertura | nichos úteis | QD | tempo médio ms |
|---|---:|---:|---:|---:|---:|
| A |.8875|51.17|16.67|25.96|35.91|
| B |.9085|62.00|18.54|27.23|45.96|
| R |.7055|73.25|.58|7.61|30.62|
| M |.7045|74.00|1.13|9.54|38.08|
| T |.8830|61.29|14.92|25.27|36.89|
2/4 critérios: orçamento e paridade 18/24 passam; utilidade média e nichos úteis falham. T obteve 2.375 células úteis novas vs união A/B por mundo, mas menos úteis totais e menor máximo. Não superar baseline forte.

## Native: 11.520 avaliações, 12 pares (sem repetição)
| braço | melhor | cobertura 3D | nichos úteis | QD | tempo médio ms |
|---|---:|---:|---:|---:|---:|
| A |.79718|47.58|6.17|18.35|10.46|
| B |.79342|63.25|5.92|21.64|10.02|
| R |.61926|78.00|2.00|17.96|7.81|
| M |.62371|80.17|1.58|17.37|8.77|
| T |.78285|63.33|5.83|20.93|9.58|
2/5 critérios: orçamento/oracle passam; utilidade média, pareada (6/12), nichos úteis falham. T melhora frente ao QD bruto, não face ao melhor controle. 1.17 úteis novos vs união A/B por mundo, insuficiente para gate.
Temporal ablation nova: seis trajetórias controladas, descritor completo distingue seis vs dois finais exclusivos, sem prova de ganho utility.

## Decisão
**Reprovado, não integrar/ativar R4.** R3 permanece bancada experimental com source/arquivo de pesquisa separado e inverso desativado por padrão. Arquivo e resultados negativos preservados, no retune/retest native, sem treino/alteração de pesos, sem mudança de instalação. Próxima iteração não autorizada/executada; não vender cobertura como criatividade útil nem generalizar esta amostra.
