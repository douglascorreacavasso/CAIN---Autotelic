# CAIN Alpha 15 — candidata de composição multimodal (R1)
Base preservada: Alpha14 main `1b84238c52f9089889a7aff6361d980cc3fbe39e`, checkout local com HEAD e hashes Git correspondentes. O histórico Alpha10 corrigiu quatro agentes 1913,1931,1949,1933 (0→3→10 itens), Alpha12 demonstrou recombinação parental em ensaio específico; Alpha14 não demonstrou superioridade de dois doadores em receptor independente. Esta rodada enfrenta outra lacuna: combinar características de modalidades diferentes, enquanto a alimentação original tratava áudio por metadados. Não altera core.js, laboratory.js, política padrão, memória, instalador ou release anterior.

## Método
API experimental opt-in `programa/motores/multimodal.js` (Node ou scripts browser), chama os motores reais CAIN: A.visualFromPixels, L.create, A.apply, A.check, L.restore. Entrada `cain-composition-input/1` estrita, visual RGBA 16×16, áudio PCM mono 1024 amostras a 8kHz (sintético, não voz), brief técnico JSON fictício (6–8 objetos, raio máximo .32–.48, min. 2–4 tipos, formato native-lab-world). Imagem → cor e distribuição; áudio → envelope RMS em 8 janelas e zero-crossing aproximado, não interpretação fonética ou musical. Brief é estrutura declarativa, não entendimento de documento arbitrário. Sem eval, execução de arquivos, modelo externo, ingestão pessoal ou upload. 
Busca procedural com transformação de posição/profundidade, tipo, escala e cor em mundo vazio separado; x ordenado por slots, diversidade de formas, raio/quantidade e não interpenetração pelo núcleo. O avaliador lê o mundo materializado (não copia score do doador): consistência visual (hue e distribuição), áudio (RMS convertido em raio e padrão de tipos correspondente ao zero-crossing com fase livre), novidade como distância RMS de descritores para *ambas* projeções sintéticas dos doadores. Critério candidato: visual>=.70, áudio>=.70, novidade>=.12 e validade geométrica/brief. Score=min(visual, audio)×(.8+.2×min(1,novelty)).
Pré-fixado: A: 12 propostas, alternando um doador visual ou áudio; B: 12 combinando ambos; C: 12 sem descritores doadores. Mesma métrica e orçamento. 12 seeds desenvolvimento, 32 holdout independentes (novos padrões/frequências/cores, nenhuma seed repetida), sem treino ou seleção de hiperparâmetros posterior. Gate holdout: B mundos aprovados >= A, score médio melhor em .02, novidade média >=.12, >=60% vitórias pareadas. Origem e receipt separados do mundo nativo; não aumentar ciclos/descobertas do agente (zero). Seleção de melhor cena entre tentativas, não evolução de uma política neural.

## Resultados reais
| Holdout 32 mundos | A um doador | B ambos | C aleatório |
|---|---:|---:|---:|
| Tentativas |384|384|384|
| Válidas / distintas em descritor quantizado |373|384|363|
| Passaram critério combinado |31|369|3|
| Mundos com >=1 solução |20|32|3|
| Melhor score médio |0,608455|0,808242|0,557596|
| Novidade média do melhor |0,264202|0,211992|0,305943|
| Fidelidade visual média |0,768709|0,960227|0,668066|
| Fidelidade áudio média |0,908699|0,967648|0,664376|
32/32 vitórias pareadas B; gate passou. Desenvolvimento A 10/144, B130/144, C2/144; B11/12 mundos; uma perda pareada preservada. Não confundir vantagem em objetivo combinatório deliberadamente construído de canais separados com criatividade espontânea ou motor generalizável. A novidade média reduziu de .264→.212, apesar de cumprir .12; C tem mais novidade mas baixa fidelidade. A busca ainda usa slots e somente quatro primitivas, não cria topologia arbitrária, música, semântica, imagem fotorrealista nem dupla função física; não é um progresso comprovado sobre política neural Alpha14 ou uma IAG. Não promover automaticamente. Próxima etapa: novos objetivos composicionais não separáveis, ablação canal a canal e avaliação visual humana/funcional independente. 

## Reproduzir e experimentar
`node testes/test_multimodal.cjs`. Para salvar dados, defina variável CAIN_PROOF para pasta isolada E: ou ambiente de teste. A rota experimenta 44 pares e 1584 tentativas nativas (528 por braço), verifica imutabilidade, determinismo, entradas inválidas, silêncio, orçamento, restore, geometria e contadores. O arquivo `experimentos/alpha15-multimodal/example-native-lab.json` é o formato nativo schema2, abrível como backup no Multiverso CAIN por escolha explícita (salve sua sessão antes; não substitua automaticamente). Proveniência em example-receipt.json. Arquivos cases-0…5 preservam resultados de todas tentativas em colunas, campos ausentes null; não contêm dados pessoais. 
Regressões antes da alteração: test_core.js, test_laboratory.js, test_alpha10.js, 3/3 passaram Windows Node 24.17.0 em checkout isolado E: idêntico. Não há instalador novo, teste manual de UI nem versão distribuída nesta rodada. 
