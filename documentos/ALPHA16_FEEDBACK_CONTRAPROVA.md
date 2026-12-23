# CAIN Autotelic — contraprova de feedback criativo (Alpha16 pesquisa isolada)
**Congelado; não promover.** Base candidata Alpha15 `be656cd54ad7f0f2cfcbf164460cce0945cdfebe`. Main/Alpha14 e instalador preservados. Foco de desenvolvimento futuro passa para CAIN_Lab Studio conforme nova direção. Este experimento já havia terminado; não iniciar novas rodadas no Autotelic.

## Desafio
4 famílias com restrições concorrentes: compactação (span e folga), alternância de profundidade, equilíbrio de centro e raios adjacentes/folga. 2 imagens e 2 áudios sintéticos, um distractor em cada modalidade; oráculo alvo não é fornecido diretamente ao gerador. Terceiro doador topológico autoral, projetado em mundo nativo para comparação; brief declarativo. Sem dados pessoais, rede/modelo externo, execução de arquivos ou políticas automáticas. A compara melhores propostas single visual/áudio/topologia; B usa a exata geração de dois doadores Alpha15 (API opt-in de uma proposta; orçamento sem torneios ocultos); C 4 combinações iniciais e 8 mutações com seleção por score/novidade anterior, layout e reparo geométrico limitado. 12 candidatos por braço; três projeções de referência compartilhadas por tarefa, não contam como propostas. Todo candidato materializado por A.apply e L.restore nativos; nenhum contador de ciclo/descoberta falsificado. Avalia validade física aproximada, restrições, utilidade min(visual,audio,topologia) e distância para três projeções doadoras (descritor de pares, cor, tipo, raio) e diversidade média entre propostas. Não é prova semântica/autonomia criativa.
12 desenvolvimento + 40 holdout com seeds distintas, não retunadas. Gate pré-fixado: C score >=melhor controle+.03, >=60% vitórias pareadas, resultados por família não inferiores, novidade >=.10 e não >.03 abaixo melhor controle, diversidade >=80% da melhor base, variedade de assinaturas >=85%. 
## Resultado holdout
| Medida | A single | B Alpha15 | C feedback |
|---|---:|---:|---:|
| Tentativas |480|480|480|
| Materializações tentadas |3372|3372|3372|
| Geometrias válidas |468|462|470|
| Viáveis restrições |192|64|468|
| Critério combinado |34|29|318|
| Mundos aprovados |17/40|7/40|39/40|
| Score médio melhor |0,558887|0,536355|0,793193|
| Utilidade |0,668334|0,753259|0,947053|
| Novidade |0,265498|0,193989|0,187849|
| Diversidade média |0,313160|0,231608|0,204428|
38/40 vitórias, todas as quatro famílias melhoraram viabilidade; gate qualidade e famílias passou, **novidade e diversidade falharam**. Não promover. C constrói usando terceiro doador e reparo, portanto a comparação A/B/C isolada não prova benefício do feedback. Queda de novidade anterior Alpha15 .264→.212 permanece registrada, e o novo gate explicitamente penaliza essa fragilidade. O custo de reparo adicional não é igual a tempo de CPU; contagem de materializações igual e tempo total por tarefa em evidência.
## Ablação que já havia sido executada antes da mudança de foco
32 seeds inteiramente novas. C e D open-loop têm *as mesmas quatro primeiras propostas*, mesmo gerador, reparo e mutações; D gira pais iniciais sem ler score. 384 ensaios/2676 materializações/48672 checagens de pares de reparo por braço. C 247 passes vs D196, ambos 30/32 mundos; score 0,785820 vs0,781809 (diferença .004011 <.02 pre-fixado), novidade .188648 vs.182219, diversidade .215110 vs.231764, apenas18/32 vitórias (<60%). Gate **reprovado**. Não atribuir a melhoria de viabilidade ao feedback: maior parte pode vir da construção com terceiro doador e reparo. Abertura para Lab deve priorizar originalidade, críticos independentes e ablação, não replicar automaticamente este gerador.
## Artefatos
`testes/test_multimodal_feedback.cjs` e `testes/test_multimodal_feedback_ablation.cjs` reproduzem as rodadas; CAIN_PROOF aponta pasta isolada de evidência. Arquivos summary e cases contêm resultados de todas as propostas em colunas, recusas e parâmetros, sem dados pessoais. 10 checks de sanidade (layout/oráculo inválidos, determinismo, imutabilidade, orçamento, contagem, geometria/restore, ciclo intacto, seeds disjuntas). A API adicional proposeNative não altera experiment Alpha15; núcleo e laboratório originais intactos. Sem nova bateria de instalação/UI/release. Não retomar este candidato enquanto foco é CAIN_Lab Studio.
