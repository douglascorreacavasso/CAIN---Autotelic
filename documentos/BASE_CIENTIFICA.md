# Base científica e procedência — teste 8

> **Identidade atual (24/12/2026):** este documento pertence ao [CAIN Studio](https://github.com/douglascorreacavasso/CAIN-Studio), projeto ativo anteriormente denominado CAIN Autotelic. É distinto do [CAIN](https://github.com/douglascorreacavasso/CAIN) (antigo CAIN_Lab), cujo desenvolvimento foi encerrado. Nomes de versões, identificadores técnicos, resultados e nomes de artefatos históricos permanecem válidos.

## Implementado
- Primitive (Michael Fogleman, 2016, https://github.com/fogleman/primitive): aproximação visual por primitivas e comparação de candidatos. Implementação independente em CAIN, não port do código Go.
- Huang, Heng, Zhou (2019), Learning to Paint, https://arxiv.org/abs/1903.04411: experiência com posições e cores; CAIN usa busca local, não a rede neural nem os pesos do artigo.
- Base real de E. Alpaydin e C. Kaynak (1998), UCI Optical Recognition of Handwritten Digits, DOI https://doi.org/10.24432/C50P49, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Fonte local scikit-learn 1.8.0 load_digits (1797 amostras de 8x8). Seleção sem consultar rótulos: normalizar pixels pela soma; primeira amostra mais próxima da média; depois selecionar a mais distante do conjunto por distância euclidiana mínima. Índices: 424,1626,1308,447,734,194,1595,1259,527,1311,1078,1264. Codificação 0–g em base 17; normalização por 16. Os 12 mapas são referências iniciais, não pesos pré-treinados nem experiências de IA importadas.
- Mapas espaciais 8x8 com contraste contra borda e matiz local; projeção frontal x/y com densidade aproximada das primitivas, interseção de distribuições normalizadas e concordância de matiz. Não é renderização exata, segmentação ou compreensão de objetos. Quatro de doze candidatas podem usar posição/cor amostrada da referência, sem receita de figura. Exploração aleatória continua. Alterações de ambiente não ganham bônus visual diretamente. Sequências recursivas não são adotadas se degradarem demais a semelhança.
- Novas sessões começam com a base científica habilitada na interface, alternando exemplos a cada 200 ciclos sem referências próprias; sessões anteriores preservam dados e podem habilitar manualmente. Imagens antigas sem mapa precisam ser reenviadas. Texto continua usando descritores anteriores.
## Pesquisa para próximas rodadas (não implementada)
- Forestier et al., IMGEP, JMLR 2022: https://www.jmlr.org/beta/papers/v23/21-0808.html (currículo por progresso).
- Lehman & Stanley, Novelty Search, 2011: https://pubmed.ncbi.nlm.nih.gov/20868264/ ; MAP-Elites/QD: https://docs.pyribs.org/en/latest/ (diversidade e qualidade).
- DreamCoder: https://doi.org/10.1098/rsta.2022.0050 (abstrações reutilizáveis).
- POET: https://arxiv.org/abs/1901.01753 (experimentos e transferência entre ambientes).
- Quick Draw: https://github.com/googlecreativelab/quickdraw-dataset (CC BY 4.0, download indisponível nesta execução; não incorporado).
## Validação
testes/test_visual.js compara 12 referências reais com controle sem mapa, mesma semente e 500 ciclos por condição. Métrica interna, mesmas referências utilizadas no teste e no motor (não generalização); número de passos físicos e custo podem diferir. A comparação não demonstra superioridade de mercado nem criatividade aberta. Não há modelo neuronal pré-treinado incorporado. Quatro mundos e transferência posterior não foram implementados nesta etapa.

## Pré-calibração adicional (não habilitada)
Em `experimentos/prior-visual.json` estão os resultados de 6.000 ciclos com 12 referências públicas, agregando as estimativas finais das 23 classes de ação. Em 8 imagens distintas, primeiras 100 iterações de cada execução de 250 ciclos, a média foi 0,6142 sem prior contra 0,6216 com prior, com vitória em apenas 4 de 8 amostras. A evidência é fraca; não ativamos esse prior no motor. A base visual inicial e a busca por semelhança permanecem. Não são pesos de outra IA.
