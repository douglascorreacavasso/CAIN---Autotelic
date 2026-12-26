# CAIN Studio – R5, criatividade útil multidomínio (candidato)

Nova bancada de protótipos com briefs tipados: interfaces de layout, níveis 2D jogáveis por conectividade e fluxos de trabalho acíclicos. Constrói candidatos, aplica critérios explícitos e preserva a melhor utilidade; retém alternativas distintas somente quando viáveis e próximas à utilidade da melhor. Exporta alternativa JSON e esboço SVG. Memória operacional por domínio/estratégia, deduplicada e persistente; orientação por experiência experimental e desligada por padrão.

## Evidências e limites
- 1.152 avaliações de desenvolvimento; 4.608 avaliações de holdout com 48 pares de briefs/seeds, orçamento igual 48 por braço. 368 alternativas de portfólio verificadas por verificador independente de retângulos, BFS e DAG. Não é teste de estética ou de importação em PLAYER/CIS.
- Portfólio: diversidade média 0,11455 -> 0,14120, mesma melhor utilidade do pool; média das alternativas 0,89672 -> 0,88788, desconto limitado por critério explícito. Resultado não prova criatividade universal e não implica ganho de velocidade.
- Guia de memória: 0,90886 -> 0,91697 melhor utilidade média (+0,00811), mas falha critério pré-fixado de ganho e reduz candidatas viáveis distintas; não promover. Negativas preservadas. Nenhum retreino/reteste de holdout.
- Handler desktop real em Edge, três previews, memória após reload, erro inválido rejeitado, sem erros JS. EXE isolado: self-test e teste das três bancadas aprovados, 180 avaliações e três experiências persistidas.
- Core, laboratório original, pesos e sessão preservados. Candidato não é nova release estável. Dados artificiais próprios; nenhuma imagem privada ou referência visual externa foi publicada.

Executar node testes/test_creative_briefs_r5.cjs caminho.json e python testes/verify_creative_constraints_r5.py caminho.json. Pre-registro local anotado no recibo documentos/experimentos/creative-briefs-r5.json.
