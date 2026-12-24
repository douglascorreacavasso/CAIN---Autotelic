# CAIN Alpha 13 — Rodada 4/5

> **Identidade atual (24/12/2026):** este documento pertence ao [CAIN Studio](https://github.com/douglascorreacavasso/CAIN-Studio), projeto ativo anteriormente denominado CAIN Autotelic. É distinto do [CAIN](https://github.com/douglascorreacavasso/CAIN) (antigo CAIN_Lab), cujo desenvolvimento foi encerrado. Nomes de versões, identificadores técnicos, resultados e nomes de artefatos históricos permanecem válidos.

Autor e responsável pelo projeto: Douglas Corrêa Cavasso. Objetivo: aprofundar a descoberta autônoma e verificar a capacidade de produzir novas topologias funcionais. Experimentos com motor de massas e molas aproximado; não certificação física.

## Estado de distribuição

A Alpha 12 foi homologada em CI Windows e Chromium, incluindo atualização a partir da Alpha 11, preservação da sessão e verificação de SHA-256.
- [CI Alpha 12](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50378445790)
- [Instalador Alpha 12 (rollback)](https://github.com/douglascorreacavasso/CAIN-Studio/releases/download/v2.0.0-alpha.12/CAIN-Autotelic-Setup-x64.exe)
- SHA-256: 18df1e4a2fa34eab2d45265951e7189cd6eea7f4eac9038b7c0df1401c2c4d5e.

A Alpha 13 é candidata até CI aprovar motor, compilação, instalação, atualização, interface e promoção sincronizada. Não substitua manualmente arquivos da instalação. Faça backup das sessões exportando JSON antes de atualizar. A Alpha 12 permanece disponível.

## Descoberta autônoma de suporte

16 seeds novas, 300 ciclos por mundo (4.800 ciclos por conjunto), até 12 candidatos por janela a cada 150 ciclos. A mantém descoberta de componentes completos; B usa fragmentos conectados da geometria já produzida pela própria malha (4–8 nós), com pelo menos dois nós de carga. Mesmos seeds e orçamento nominal. Aprovação exige carga em condição nominal e +10%.

- A: 0/16 mundos com biblioteca de suporte; B: 3/16 (3643, 3677, 3719).
- 16/16 produziram doadores de transmissão.
- Seis pares suporte/transmissão; A aprovou 1, B aprovou 3. Dois filhos de combinação foram efetivamente arquivados, em dois pais de suporte novos (3643 + 3613; 3677 + 3607). Ambos passaram nas quatro condições de massa: nominal, +10%, −10%, +20%.
- A geometria vem do pai de suporte, não de receptor independente. A autonomia é a geração e seleção do candidato dentro do algoritmo programado, não consciência ou inteligência geral.

[Dados completos e origem das provas](experimentos/alpha13-fragments.json). Reproduzir: `node testes/test_alpha13_fragments.cjs`.

## Evolução do filho de dupla função

Seis filhos pré-qualificados, 12 propostas por braço. A muda rigidez sem alterar conectividade; B adiciona ou remove aresta não motorizada e preserva conectividade. Aceitação exige dupla função nas quatro condições de massa, pelo menos dois nós de carga, nota não inferior ao original em mais de 0,05 e impressão digital topológica distinta dos dois pais e do filho anterior. O contraste topológico é conservador (contagem de nós, arestas e graus), não isomorfismo completo. Todos os seis vencedores adicionaram aresta.

| Suporte | Transmissão | Melhor A | Melhor B |
|---:|---:|---:|---:|
| 2417 | 1907 | 2,172821 | 2,223367 |
| 2417 | 1931 | 2,465138 | 2,593328 |
| 2417 | 1949 | 2,159831 | 2,238003 |
| 2417 | 2411 | 2,411835 | 2,434343 |
| 3643 | 3613 | 2,539797 | 2,539814 |
| 3677 | 3607 | 2,292106 | 2,547277 |

A: 71/72 propostas aprovadas; B: 54/72 aprovadas, 6/6 melhores candidatos arquivados. Todos os seis filhos evoluídos superaram a nota do melhor controle, mas o número de linhagens é pequeno e quatro têm o mesmo pai de suporte; não concluir superioridade geral a partir deste ensaio.

A nova origem preserva pais, chave do filho anterior, geração, operação e quatro medições. Testes verificam reteste, reaproveitamento, restore e rejeição de dados de origem adulterados. A interface inclui ativação/desativação da busca automática, busca manual e evolução da topologia; o mundo vivo não é modificado pelos ensaios.

[Dados completos](experimentos/alpha13-evolution.json). Reproduzir: `node testes/test_alpha13_evolution.cjs`.

## Controle negativo — receptor independente

16 seeds novas com topologia distinta dos pais, seleção apenas por descritores geométricos, seis candidatos por braço. Aprovação de pelo menos uma função: A 14/16, B 14/16. Média A 1,182482 → B 1,188536. B selecionou combinação em dois casos. Nenhuma dupla função robusta. A generalização independente permanece não demonstrada.

[Dados completos](experimentos/alpha13-novel-transfer.json). Reproduzir: `node testes/test_alpha13_novel_transfer.cjs`.

## Inferência criativa externa real (Alpha 12)

[CI de três checkpoints Sketch-RNN](https://github.com/douglascorreacavasso/CAIN-Studio/actions/runs/50378445640). Cat 137 traços / 126 segmentos; bird 53 / 52; flower 105 / 102. Três seeds pareadas por checkpoint, melhora na métrica visual em 9/9. Cat média 0,364402→0,629201; bird 0,162508→0,495561; flower 0,271629→0,722888. Flower teve falha inicial de checkout e êxito na repetição do job. [Logs extraídos](experimentos/alpha12-sketchrnn-real.json). São três checkpoints da mesma arquitetura, não três arquiteturas; CAIN observa a saída, não transfere os pesos do professor. Fallback local permanece separado da inferência comprovada.

## Próxima rodada

Aprendizagem como política de seleção (controle A/B, seeds independentes); generalização para receptor independente; manter instalação, atualização e regressão. Homologação em computador Windows independente e assinatura digital próprias ainda pendentes.
