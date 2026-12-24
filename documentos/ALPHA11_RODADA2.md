# CAIN Autotelic V2 — Alpha 11, rodada 2/5 (18/12/2026)

> **Identidade atual (24/12/2026):** este documento pertence ao [CAIN Studio](https://github.com/douglascorreacavasso/CAIN-Studio), projeto ativo anteriormente denominado CAIN Autotelic. É distinto do [CAIN](https://github.com/douglascorreacavasso/CAIN) (antigo CAIN_Lab), cujo desenvolvimento foi encerrado. Nomes de versões, identificadores técnicos, resultados e nomes de artefatos históricos permanecem válidos.

## Distribuição anterior fechada

[Windows Alpha 10 aprovado](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50191624081/job/154790161255). O primeiro ensaio Windows falhou por comparação exata de ponto flutuante no bootstrap. Após trocar por tolerância numérica estrita, sem trocar limites funcionais, passou a bateria, compilação, instalação, upgrade Alpha 9, Chromium, iniciador com espaços, publicação e sincronização com main. Commit aprovado b95af8674e480e35c3b4e8d717f844a0bb0dbd8a; promoção b23d77ac9266d502b87e6fd07d2613ce98a938b2. Instalador 14.889.702 bytes, SHA-256 f5c87fc509c1166c1122fb781983443c7d13001bbd7d1291c874ce2872eea390.

## Busca de funções em matéria autônoma

Motor de exploração por parâmetros em componentes de malha gerados pelos mundos, nunca construídos manualmente no experimento. Busca orientada por três famílias de parâmetros (carga, transmissão, mista), 12 propostas por chamada. Dois ensaios por proposta (nominal e +10% massa). Rejeição de candidatos que não melhoram a função da estrutura inicial, memória de 12 itens por mundo, origem com seed/ciclo/candidato, reteste antes de selecionar doadores, persistência do resumo e dos exemplos de treino. Nenhuma alteração da bancada viva. Não repetir a mesma busca no mesmo ciclo.

Oito seeds (1907, 1913, 1931, 1933, 1949, 1951, 2411, 2417), 450 ciclos cada, busca em 150/300/450: 276 candidatos de 288 previstos (faltou componente conectado em uma janela). 135 passaram (48,91%); 3 suportaram carga e 132 transmitiram movimento nos dois ensaios; 0 dupla função. 123 gravações de itens incluindo substituições, 96 itens retidos (12 por agente). Os três itens robustos de carga ficaram em CAIN 2417. Seleção automática de doador de carga 2417/ciclo 150 e doador de transmissão 1907/ciclo 300, com reteste. Não significa inventividade espontânea sem objetivos: a função de avaliação e as famílias de parâmetros foram projetadas pelo desenvolvedor.

## A/B de dois doadores

Dois conjuntos disjuntos de 12 seeds receptoras; 200 ciclos para cada alvo. Por braço, seis candidatos, quatro compartilhados e dois individuais ou combinados. A pontuação é o mínimo de dois ensaios, não uma porcentagem. Mesmas geometrias e estados iniciais dentro de cada comparação, sem mudar a bancada viva. A primeira campanha original usou mapeamento de papéis; a segunda, nova seleção de âncoras baseada em altura e cobertura do grafo, em seeds novas (não comparar diretamente as médias entre campanhas).

| Campanha | A média | B média | B>A / empate / B<A | Candidatos combinados aprovados | Aprovados com ambas as funções | Combinações arquivadas |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Papéis | 1,30946 | 1,36552 | 1 / 7 / 4 | 16/24 | 0 | 0 |
| Âncoras geométricas | 1,10006 | 1,11230 | 2 / 10 / 0 | 11/24 | 0 | 0 |

Observação: uma combinação pode ganhar pontuação sem transferir ambas as funções; não se arquiva combinação de dupla função sem confirmação em ambas as condições e margem >0,005 frente ao controle. O ganho médio não demonstra superioridade geral ou significância estatística; a meta robusta de dupla função permanece aberta. Dados completos em [alpha11-discovery.json](experimentos/alpha11-discovery.json).

## Cumulatividade neural / retenção

Novo replay recebe amostras de busca efetivamente ensaiadas, preserva treinamento manual existente. Ensaio isolado [alpha11-neural-replay.json](experimentos/alpha11-neural-replay.json) compara atualização de pesos com e sem replay de exemplos antigos substituindo metade do lote (igual número de gradientes). Seis seeds, 1.800 ciclos, 96 treino e 48 teste; duas seeds inteiras de holdout. BCE após geração 1: antigo 0,40814, novo 2,20562. Ao final geração 7:

| | Antigo ↓ | Novo ↓ |
| --- | ---: | ---: |
| Sem replay | 0,69654 | 0,67472 |
| Com replay | 0,39543 | 1,20574 |

Pesos idênticos após salvar/retomar em todas as gerações. Replay reduz esquecimento neste ensaio, mas aprende a nova tarefa pior que o controle. O antigo treino tem zero positivos (antigo teste: 2/16), portanto não comprova retenção de habilidades de carga positivas. Rede ainda não decide ações mecânicas.

## Professor externo local

`scripts/creative_teacher.cjs` opcional usa a API de Sketch-RNN da Magenta.js (Apache-2.0; [documentação](https://github.com/magenta/magenta-js/tree/master/sketch)), checkpoint local escolhido explicitamente e servidor temporário em 127.0.0.1; bloqueia requisições de rede não locais durante inferência, exporta JSON stroke-5 com SHA-256 do checkpoint. Não instala nem baixa dependências automaticamente. O app continua nativo se ausente. Botão **Usar traços como referência** converte linhas normalizadas para 8×8 e ativa a avaliação visual existente; não copia pesos nem demonstra transferência neural.

No Windows, a partir da raiz do código-fonte com Node 22 instalado:
```powershell
npm install --no-save --package-lock=false @magenta/sketch@0.2.0 playwright
npx playwright install chromium
Invoke-WebRequest -Uri "https://storage.googleapis.com/quickdraw-models/sketchRNN/models/cat.gen.json" -OutFile cat.gen.json
node scripts/creative_teacher.cjs cat.gen.json professor-cat.json
```
Importe professor-cat.json em "Importar trajetória Sketch-RNN". Use arquivo de saída novo, para não sobrescrever dados. A falta de checkpoint foi testada localmente; nenhuma dependência Magenta/TensorFlow foi instalada no ambiente local. O teste de referência usa uma trajetória fixture declarada, 15 células ocupadas. Workflow independente creative-teacher.yml busca o checkpoint oficial e tenta inferência real, com teste A/B em três seeds. Não declarar aprovação até ler o log real.

## Regressão

13 baterias anteriores em Node 24.24.0 Linux passaram (core, skills, composition, memory, visual, laboratory, knowledge, context, mesh, mechanics, functional, adaptation, alpha10). Mecânica 7.624 ciclos; funcional 7.618; adaptação 8.418; Alpha10 5.200. Novo teste de workers usa quatro threads reais, sem alterar o handler do Worker do navegador: 400 ciclos por braço, estados exatos 4/4. No ensaio local houve overhead (1,476s serial, 2,277s workers, 0,65×), não se promete aceleração. Os testes Chromium/IndexedDB, instalador e atualização Windows devem passar em CI antes da promoção.

Na branch candidata, o index e instalador novos só ficam públicos em main após aprovação automática, com manifesto de SHA-256, proteção contra alteração concorrente e rollback Alpha 10. A prova externa é workflow separado, não requisito do funcionamento offline. O instalador não inclui Magenta, Playwright ou pesos externos. 
