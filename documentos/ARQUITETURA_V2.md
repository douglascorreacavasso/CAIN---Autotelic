# CAIN Autotelic 2.0 — arquitetura de pesquisa (alfa 1)

> **Identidade atual (24/12/2026):** este documento pertence ao [CAIN Studio](https://github.com/douglascorreacavasso/CAIN-Studio), projeto ativo anteriormente denominado CAIN Autotelic. É distinto do [CAIN](https://github.com/douglascorreacavasso/CAIN) (antigo CAIN_Lab), cujo desenvolvimento foi encerrado. Nomes de versões, identificadores técnicos, resultados e nomes de artefatos históricos permanecem válidos.

**Decisão de versão:** 2.0 representa mudança de arquitetura e interface; alfa 1 significa que o produto ainda não foi homologado. O Teste 7 permanece o instalador aprovado. O modo original e os dados de usuário não são apagados.

## Seis pilares e desenho da interface
1. Criatividade autônoma: mundo físico limitado, exploração livre e metas internas preservadas.
2. Influência perceptiva: mapas de posição e cor sem rótulos; referência frontal e futura manipulação direta da imagem como material.
3. Aprendizagem recursiva: sequências descobertas, retestadas, recuperadas; futuro: abstração contextual e generalização.
4. Multiverso opcional: 1 / 4 / 8 / 16 mundos, grade 2×2, 4×2 e 4×4, identificação, execução independente, referências comuns/individuais, pausa individual/coletiva, lote de 100 ciclos, exportação por mundo. A alfa usa tempo intercalado no mesmo processo; não promete 16 threads ou GPU.
5. Memória comparativa: arquivo inspirado em MAP-Elites (4×4×4 células de quantidade, diversidade e dispersão; qualidade por missão/referência quando disponível); relatórios separados. Comparar condições equivalentes. Não transferir memórias entre agentes nesta etapa.
6. Evolução observável: palco, avatar, painel de indicadores, avaliação transparente, PNG, JSON e backup completo.
 
Tela original mantém estímulos em fila, feedback, operações, memória e palco. Botão Multiverso abre área própria; grade de mundos e barra global de missões e relatórios. Interfaces são síntese funcional, não cópia pixel a pixel das telas dos projetos.

## Professor independente
Missão de preencher área dentro de contorno plano no plano XY próximo de z=0. Triângulo, círculo e quadrado. Região fixa em coordenadas absolutas desde início; alterar dimensão da sala não muda a região avaliada. Máscara 32×32 com aproximações explícitas das quatro primitivas. Cobertura = área alvo ocupada/área alvo; precisão = ocupação dentro/ocupação total medida, com estimativa para objetos fora da janela. Exige cobertura >=75% e precisão >=80%, geometria válida e 3 ciclos consecutivos. 1, 3, 5 ou 10 soluções; rearmar só após queda substancial e diferença de distribuição de tipos (L1 >=0,5). Uma mesma criação não conta dez vezes. Feedback positivo automático é registrado na avaliação quando validado; não confundir com feedback humano. A métrica não prova volume 3D ou criatividade geral. Missão opcional; modo livre não precisa cumprir objetivos do professor. Futuro: máscaras de imagem, desenho livre, contornos em vez de preenchimento, 3D por voxels, estabilidade e testes funcionais. Professor não deve inserir a solução no mundo.

## Integração científica
- Primitive / Learning to Paint: aproximação perceptiva e ensaios geométricos; mapa espacial já existente.
- IMGEP / MAGELLAN: escolher metas por progresso; a alfa mantém o motor anterior; currículo adaptativo futuro.
- MAP-Elites / pyribs: inspiração para memória comparativa com diversidade; implementação independente simplificada, não a biblioteca pyribs.
- DreamCoder: inspiração para abstrações e reutilização, sem importar pesos.
- POET: mundos isolados e comparação; transferência futura em sandboxes.
- Meta DINOv2-S/14, https://github.com/facebookresearch/dinov2 (pesos e código Apache-2.0); conversão ONNX https://huggingface.co/onnx-community/dinov2-small-ONNX, arquivo model_quantized.onnx, SHA256 7cfc69bd1874d20b9dbecdab057f21aeac7b90c2f560bd0fb66af86c78024f62. Adaptador local opcional: baixa explicitamente, verifica checksum, extrai tokens espaciais sem classificação, transforma contraste dos descritores e cor em referência 8×8. Não é treino de pesos nem modelo criador. Dependências isoladas em requirements-models.txt; não incluídas ainda no instalador. Interface multiverso importa JSON do adaptador como referência. Sem internet durante inferência. Não enviar fotos pessoais ao GitHub.
- OpenCLIP/CLIP e outros encoders, redes de políticas e modelos de composição: candidatos a estudo; não misturar pesos de arquiteturas incompatíveis. Medir melhoria sobre baseline antes de ativar. Dataset UCI anterior preservado.
 
## Execução do adaptador (desenvolvimento)
Python 3.12 em ambiente virtual; pip install -r requirements-models.txt
python scripts/modelo_dino.py --install --self-test
python scripts/modelo_dino.py --image foto.png --output referencia.json
Importe referencia.json no campo Imagem comum ou Referência individual do multiverso. A inferência real será verificada em CI separado. O ambiente de desenvolvimento desta rodada não conseguiu resolver huggingface.co, portanto os pesos não foram executados localmente.
 
## Critérios de evolução
Comparar por mesmo número de ações primitivas, mesmas referências, sementes, tempo/recursos e controles; relatar também qualidade fora da métrica otimizada, repetição da gravidade, cobertura/precisão e diversidade de soluções. Manter conjunto de imagens inéditas separado da calibração. Missões 3D, uso direto de imagens como material editável, treino neural próprio, mistura de agentes, transferência de operações entre mundos e currículo por progresso ficam para etapas posteriores. Sem alegação de superioridade de mercado. 

### Avaliação automática de referência
Na ausência de missão pendente, o professor visual registra uma validação por referência quando a similaridade interna é >=0,70 por três ciclos com pelo menos cinco corpos. Feedback positivo somente em modo autotélico; o controle aleatório recebe avaliação sem recompensa. Não é análise semântica, nem prova de mimetismo perfeito. Revisar limiares com imagens inéditas. Um arquivo de referência é uma influência perceptiva, não ainda um plano material editável.

### Modelos criativos candidatos com checkpoints publicados
Learning to Paint (https://github.com/hzwer/ICCV2019-LearningToPaint): actor e renderer treinados, código MIT; verificar licença dos pesos separadamente e converter as ações de pincel para propostas geométricas seguras. Sketch-RNN (https://github.com/magenta/magenta-js/tree/master/sketch): modelos de traços vetoriais pré-treinados, úteis para propostas de curvas e formas novas; requer verificação de licença dos checkpoints e avaliação sem depender dos nomes das classes. DreamCoder (https://github.com/mlb2251/dreamcoder): checkpoints e bibliotecas aprendidas por domínio, transferir abstrações declarativas após verificação. Nenhum desses três pesos criativos foi instalado nesta alfa. Evitar carregar pickle arbitrário; usar formatos de pesos e conversões auditáveis.

## Alfa 2 — busca experimental
O professor utiliza a mesma métrica de preenchimento para avaliar propostas em sandboxes com física; propostas genéricas amostram células ainda vazias, não uma receita de triângulo. A autonomia livre continua sem essa política. Penaliza vazamento e mudanças ambientais; reuso de sequências compara ganhos da tarefa com alternativa de mesmo horizonte. Missões de estrela, silhueta de mapa importado, esfera e cubo volumétricos. Resolução 32² plana e 12³ volumétrica, aproximações geométricas, não CAD exato. Cobertura mínima volumétrica inicial 45%, precisão 80%; valores são parâmetros experimentais, não preenchimento completo. No ensaio semente 31, quatro missões planas concluídas em até 500 ciclos; ambas volumétricas pendentes após 1000 ciclos. Não prova generalização nem dez soluções distintas. A imagem ainda não é material editável; integração direta neural, currículo e transferência permanecem em desenvolvimento.

## Alfa 2 — relatório de execução
- Motor: 57.000 ciclos de regressão de núcleo, habilidades, composição, memória e percepção; 3.200 ciclos de isolamento e redimensionamento de 16 mundos. Testes de sintaxe e vínculos HTML/JS aprovados no ambiente V8. A compilação e a interface Chromium/Windows passaram no run 49573285896 (commit c5dba42).
- Missões semente 31: triângulo 435 ciclos, círculo 445, quadrado 72, estrela 84; esfera e cubo volumétricos pendentes aos 1.000. Triângulo em sementes 17, 29, 47: 358, 396, 452 ciclos, respectivamente; todos aprovados. Missão de 10 soluções triangulares: cinco distintas validadas em 3.000 ciclos, corretamente pendente. Silhueta UCI semente 93: concluída em 231 ciclos. São ensaios com orientação do avaliador e candidatos amostrados de região vazia, não invenção espontânea em modo livre.
- Curso opcional sequencial: avança apenas após a missão ser aprovada. Primeiro avanço validado após 435 ciclos. Não é ainda currículo adaptativo por progresso no sentido do MAGELLAN.
- Material de imagem: amostra real RGBA 16×16, fragmentos 4×4 ligados aos corpos existentes, seleção estocástica e rotação. Camada visual, não geometria sólida; não altera colisões. 400 ciclos de teste: 133 propostas, 102 mudanças aceitas, 29 corpos vinculados; restauração determinística aprovada. Não é edição de fotografia em resolução original, pintura neural ou criação de novas primitivas.
- DINOv2: ponte HTTP local /perceive com consentimento via checkbox, execução de helper fixo sem shell, limitação de tamanho, origem e tempo. Pacote Windows separado para não aumentar instalador principal; inferência quantizada já validada no executável auxiliar. O primeiro empacotamento falhou na constante de diretório do Inno Setup e foi corrigido. A nova CI verifica instalação e ponte. Os demais checkpoints criativos continuam candidatos, não integrados.
- Não houve download direto do GitHub no contêiner de desenvolvimento devido a DNS; os testes JS executaram o código do conector GitHub em V8, e os testes de interface real ocorreram no runner Windows. Não afirmar execução de oito horas, superioridade de mercado, treinamento neural próprio nem transferência/coabitação de agentes. O modo original mantém dados separados.
