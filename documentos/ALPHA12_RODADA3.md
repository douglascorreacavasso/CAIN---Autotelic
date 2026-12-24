# CAIN Autotelic V2 — Alpha 12, rodada 3/5 (18/12/2026)

> **Identidade atual (24/12/2026):** este documento pertence ao [CAIN Studio](https://github.com/douglascorreacavasso/CAIN-Studio), projeto ativo anteriormente denominado CAIN Autotelic. É distinto do [CAIN](https://github.com/douglascorreacavasso/CAIN) (antigo CAIN_Lab), cujo desenvolvimento foi encerrado. Nomes de versões, identificadores técnicos, resultados e nomes de artefatos históricos permanecem válidos.

## Alpha 11 homologada
[Windows CI 50287970680](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50287970680/job/155110627526) concluiu com sucesso os testes de motor, compilação, instalação, upgrade da Alpha 10, Chromium/IndexedDB, iniciador raiz e promoção. Commit de fonte f3812a200c7e8ab2a31e4e4bc70c6e94897330a4, commit de distribuição 32004c66232e18e27d124fae3418296b182b0a7a. EXE 14.893.980 bytes; SHA-256 ee9bd3154a570215242522d02a7b77909e41f7a289048038ceb6286b3698daba. [Download/rollback](https://github.com/douglascorreacavasso/CAIN-Studio/releases/download/v2.0.0-alpha.11/CAIN-Autotelic-Setup-x64.exe).

## 1. Busca funcional automática
Botão individual ativa/paralisa uma busca de 12 candidatos a cada 150 ciclos de exploração livre. Ativa as bancadas de geometria e mecânica quando necessário; não interfere em missões ou referências. Resumo persistido, eventos de busca no diário serial/worker, amostras de tentativas reais no replay. Estado e trajetória do agente, malha e bancada viva preservados frente ao controle. Teste de quatro threads reais, 400 ciclos por braço: estados exatos 4/4, quatro eventos de busca automática. Sem promessa de aceleração (custo de IPC e inicialização observado localmente).

## 2. Recombinação parental
O botão **Recombinar pais funcionais** seleciona automaticamente dois mundos distintos, retesta os doadores e usa a geometria do pai de carga, sem construir manualmente uma malha nem sobrescrever a bancada viva do receptor. A/B: seis propostas por braço, quatro iguais, duas individuais ou combinadas. Somente uma combinação vencedora, que mantenha simultaneamente carga e transmissão no nominal e +10% de massa, é submetida aos testes adicionais independentes −10% e +20%. Só entra na biblioteca se passar os quatro, com margem >0,005 frente a A. Guardam-se sementes, ciclos, chaves dos pais e origem da geometria. Exportação, reabertura e reutilização retestada.

Experimento [alpha12-parent.json](experimentos/alpha12-parent.json): 8 mundos (1.350 ciclos de exploração + 1.350 de controle + 150 para verificar pausa = 2.850), 7 pares possíveis, 6 elegíveis. Pai de carga 2417, já conhecido da Alpha 11; um dos sete motores não elegível. A/B controlado, não independente estatisticamente por reutilizar o mesmo pai.

| Métrica | A sem combinação | B com combinação |
| --- | ---: | ---: |
| Pares aprovados | 1/6 | 5/6 |
| Pontuação mínima média | 0,44954 | 1,95532 |
| Combinações robustas arquivadas | — | 4/6 |

Os quatro filhos (motores 1907, 1931, 1949, 2411) passaram quatro cargas e reteste após reabrir. 4 vitórias, 1 empate, 1 perda. Resultado comprova composição em geometria parental conhecida, não transferência a topologia inédita.

## 3. Generalização: resultados negativos preservados
[12 seeds novas](experimentos/alpha12-generalization.json), 3.600 ciclos, 288 ensaios, bibliotecas não vazias nos 12 mundos; dois novos pais de carga 3181 e 3187. Seis pares elegíveis, A aprovou 1, B aprovou 1 (empate), nenhuma combinação arquivada. A família alternativa experimental que preserva os parâmetros passivos do pai e compara 8 tentativas de motor nativo vs 8 de transferência, além das 4 comuns, não melhorou este resultado ([ajuste pós-hoc](experimentos/alpha12-preserved-tuning.json)). Método alternativo não é exposto no botão principal. Em [holdout novo](experimentos/alpha12-preserved-holdout.json) de 16 seeds e 4.800 ciclos, nenhum pai robusto de carga surgiu e, portanto, nenhum par elegível foi ensaiado. Não confundir ausência de casos elegíveis com desempenho zero de uma comparação A/B. A construção de suporte ainda é rara; generalização continua aberta.

## 4. Rede cumulativa protegida
Um segundo classificador 8×8×1 usa replay de candidatos realmente ensaiados. Primeiro treinamento reserva uma janela cronológica de validação com positivos e negativos, fixa suas amostras e nunca as usa em gradientes; valida a proposta sobre essa janela em todas as gerações. Só substitui pesos aceitos se BCE diminuir, preservando pesos e histórico em caso de regressão. Botões de treino e exportação. A rede anterior permanece intacta. Nem a rede antiga nem a protegida controla ações mecânicas.

[Experimento](experimentos/alpha12-guard.json): 3.150 ciclos; 12 validações fixas (ciclo 750), 108 exemplos de três seeds totalmente independentes (49 positivos); holdout nunca usado na seleção. Oito tentativas, seis aceitas, duas rejeitadas com pesos idênticos aos anteriores. Validação de 0,69328 a 0,29299; holdout de 0,69301 a 0,50091. Melhorias de aproximadamente 57,7% e 27,7% no BCE, respectivamente. Reabertura exata em todas as tentativas; restauração rejeita alteração artificial da métrica. Conjunto pequeno, sem certificação de criatividade ou ganho na política. A validação fixa pode sobreajustar; holdout independente deve ser ampliado.

## 5. Professor criativo real
[Prova Alpha 11](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50287970731/job/155110626900): Sketch-RNN @magenta/sketch 0.2.0 executou checkpoint oficial cat.gen.json (SHA-256 54d83b0b790323eb758739d7c685f12e1a68740361f35e451a3e0cee1b577ae9), 104 strokes, 93 segmentos, 37 células de referência. Três seeds pareadas, 200 ciclos por mundo: média sem referência 0,37248, com referência 0,71363. [Dados de log](experimentos/alpha11-sketchrnn-real.json) e [artefato gerado](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50287970731/artifacts/17223495913). Trata-se de imitação visual guiada por saída de modelo real, não absorção de pesos.

A nova matriz opcional executa três checkpoints distintos da mesma arquitetura (cat, bird, flower) por CI, sem incluir dependências ou checkpoints no instalador. Teste offline continua obrigatório. Resultados novos só serão declarados após execução. 

## 6. Distribuição e limites
Alpha 12 candidata: não publicar main antes de Windows, Chromium, upgrade Alpha 11 e teste de guardas. Versões preservadas, sem force-push. Física é modelo PBD aproximado, não validação de segurança de projeto real. Próximas metas: aumentar diversidade de pais de carga, prova de composição para topologias independentes e política aprendida em teste A/B independente; trainer de professor externo não atualiza pesos criativos diretamente.
