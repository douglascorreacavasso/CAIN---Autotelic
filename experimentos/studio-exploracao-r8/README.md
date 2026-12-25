# CAIN Studio — R8: descoberta de suporte e montagem preservada

**REPROVADA na viabilidade; comparação não executada.** Recuperação dos artefatos de execução original de 24/12/2026, não uma nova execução. Projeto CAIN Studio, distinto de CAIN original.

- DEV: 2 mundos, 48 propostas, 0 pré-qualificadas, 4 abstenções; 96 chamadas nativas.
- Reserva: 12 mundos, 288 propostas; 6 suportes robustos, 4 selecionados em 2 mundos e 2 excedentes de orçamento. 20 vagas sem suporte distinto pré-qualificado; 4 vagas selecionadas sem motor compatível. Nenhuma montagem compatível, 24 abstenções, 0 pares. Os braços B/H/F não foram executados, portanto não existe taxa de desempenho 0/24 ou comparação.
- 640 chamadas nativas na reserva (634 descoberta e 6 pré-qualificação); total 736. Na retomada, 8/12 checkpoints da reserva reutilizados, sem repetir as sementes concluídas.
- Fixture sintética confirma contrato de preservação e orçamento, não generalização. Gate mínimo de 8 pares em 4 mundos falhou. Não se promoverá, treinará nem reajustará parâmetros sobre esta reserva.

Provas originais preservadas em 27 arquivos. A auditoria foi recontada de forma independente com `python3 audit.py | cmp - AUDITORIA.json` e os sete hashes de congelamento conferem (`sha256sum -c FREEZE.sha256`); nenhum motor foi invocado nessa recuperação. `SHA256SUMS-ORIGINAIS` inventaria os artefatos preservados.

Próxima hipótese independente, ainda não executada: testar disponibilidade de suporte e motor compatível conjuntamente em DEV inédito, sem consultar a reserva R8, congelar o procedimento e só abrir uma nova reserva se houver viabilidade mínima. Não confundir a ausência de montagem com uma derrota de aprendizagem, nem alterar os pesos/redes, instalação ou main.
