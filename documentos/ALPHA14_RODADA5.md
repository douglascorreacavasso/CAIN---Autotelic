# CAIN Alpha 14 — Rodada 5/5 (experimental)

> **Identidade atual (24/12/2026):** este documento pertence ao [CAIN Studio](https://github.com/douglascorreacavasso/CAIN-Studio), projeto ativo anteriormente denominado CAIN Autotelic. É distinto do [CAIN](https://github.com/douglascorreacavasso/CAIN) (antigo CAIN_Lab), cujo desenvolvimento foi encerrado. Nomes de versões, identificadores técnicos, resultados e nomes de artefatos históricos permanecem válidos.

Autoria e responsabilidade do projeto: Douglas Corrêa Cavasso. Continuidade da Alpha 13. Este incremento não substitui a distribuição homologada enquanto a regressão, Windows, atualização e Chromium não forem aprovados.

## Aprendizagem neural como política

A rede protegida 8→8→1 foi treinada cumulativamente no seed 1907, 1.800 ciclos. Validação fixa desde ciclo 750, 6 atualizações aceitas e 2 recusadas com preservação dos pesos; erro final 0,292985. Pesos congelados antes de avaliar cada conjunto de seeds. A política optativa ordena 24 propostas (sem executar os ensaios), escolhe duas por família (suporte, transmissão, mista) e executa seis avaliações. Controle A: seis primeiras propostas; C: mesma seleção B, mas com a rede não treinada. A rede não decide o arquivamento: o ensaio funcional continua obrigatório. A busca normal não foi alterada intencionalmente; a geração de propostas foi extraída para função auxiliar.

| Ensaio | A controle | B treinada | C não treinada |
|---|---:|---:|---:|
| Replay contrafactual, 12 seeds, 24 janelas, aprovações/144 | 74 | 77 | 72 |
| Replay soma dos melhores por janela | 34,193969 | 32,739857 | 31,916356 |
| Operacional, 12 outras seeds, 24 janelas, aprovações/144 | 74 | 88 | 86 |
| Operacional soma do valor de aprovados | 97,587751 | 117,387264 | 116,022269 |
| Operacional soma dos melhores por janela | 34,438420 | 34,787242 | 34,842691 |

Replay: os 24 candidatos de cada janela foram todos efetivamente ensaiados antes da análise; não mede economia operacional. No ensaio operacional cada braço efetivamente avalia só seis; avaliação nominal e +10%, arquivo pode retestar. As 12 seeds operacionais não foram usadas no replay. A seleção B melhora 14 candidatos sobre A, mas apenas dois sobre C, com melhor soma máxima inferior a C. Não há prova de benefício neural generalizável; todas as aprovações foram transmissão, nenhuma suporte.

Teste verifica geometria e bancada inalteradas, restore, replay de seis amostras e rejeição de registro adulterado. UI oferece botão explícito "Busca neural experimental" após treinamento aceito; pesos permanecem congelados durante busca. Origem da rede é local; rede passada explicitamente no teste é congelada.

- [Replay completo](experimentos/alpha14-policy-offline.json), reproduzir: `node testes/test_alpha14_policy_offline.cjs`.
- [Dados operacionais](experimentos/alpha14-policy-operational.json), reproduzir: `node testes/test_alpha14_policy.cjs`.

## Transferência condicional a receptor independente

24 seeds novas, 300 ciclos cada; 5 foram elegíveis após descoberta nativa de suporte robusto, topologia diferente de ambos doadores externos. Escolha do par por distância de descritores, sem usar o resultado da combinação. O receptor mantém coordenadas, conectividade e ancoragens. A usa doadores individuais e motor nativo; B combina parâmetros passivos do doador de suporte e papéis de atuadores do doador de transmissão. Quatro propostas compartilhadas e oito distintas para cada braço. Somente 5 dos 24 mundos receberam a comparação, 60 candidatos por braço.

| Receptor | A melhor | B melhor | A robusto | B robusto |
|---:|---:|---:|:---:|:---:|
| 4159 | 2,546160 | 2,542537 | sim | sim |
| 4177 | 2,569499 | 2,472555 | sim | sim |
| 4261 | 0 | 0 | não | não |
| 4271 | 2,260804 | 2,242215 | sim | sim |
| 4273 | 2,345394 | 2,267318 | sim | sim |

Os quatro melhores tratamentos B eram combinações e passaram nominal, +10%, -10% e +20% de massa no reteste posterior dos mesmos vencedores. A também passou nesses quatro. Nenhuma combinação superou o controle; sem arquivamento devido à margem de aprovação, e nenhum resultado para 19 receptores inelegíveis. Prova limitada de aplicação da combinação em topologia independente pré-qualificada, não superioridade nem transferência universal. A API permanece experimental, não é uma mudança automática no mundo.

- [Dados completos](experimentos/alpha14-receiver.json); [reteste de estresse](experimentos/alpha14-receiver-stress.json), teste `node testes/test_alpha14_receiver.cjs`.

## Regressão local

[25 baterias Alpha 13](experimentos/alpha13-local-regression.json) e [28 baterias Alpha 14](experimentos/alpha14-local-regression.json), Node 24.24.0 Linux, zero falhas finais. Um erro inicial de infraestrutura no teste do professor (cópia local incompleta sem scripts/) foi corrigido copiando os scripts preservados e repetindo o teste. Os três experimentos Alpha 14 foram repetidos e os JSONs coincidiram exatamente. Chromium local indisponível (wrapper sem binário); a UI requer CI Windows.

## Identidade visual Windows

O ícone original do CAIN representa o núcleo criativo azul-turquesa rodeado pelas descobertas em órbita. O gerador `scripts/build_icon.py` produz PNG e ICO de 16, 24, 32, 48, 64, 128 e 256 px, verificadas localmente por Pillow. CI usa o ICO tanto no executável PyInstaller quanto no instalador Inno Setup, inclui os dois arquivos como evidências e preserva o AppId para atualização. A primeira execução do teste local detectou alfa 2/255 no canto do ícone 16 px devido ao filtro Lanczos; o reteste aceita até 3/255 (praticamente transparente) e passou em todas as resoluções. Instalação ainda depende da CI.

## Estado

Motor de simulação aproximado; não certificação estrutural. Inferência externa Sketch-RNN real em três checkpoints (Alpha 12), fallback offline preservado, sem transferência de pesos do modelo externo. Instalação, atualização Windows, index e manifesto só serão promovidos após CI. Teste manual independente e assinatura digital continuam pendentes. A rodada implementa política experimental, preserva os resultados negativos, e não declara inteligência geral ou autonomia sem limites.
