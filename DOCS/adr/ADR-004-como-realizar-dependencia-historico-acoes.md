# ADR-004 — "Como será realizada", dependência de outra área e histórico das ações

- **Status:** Accepted, alterado pelo ADR-008 (colaborador da área dependente)
- **Data:** 2026-12-22
- **Complementa:** ADR-003

## Contexto

Pontos 8, 9 e 10 da lista de 22/12: o responsável precisa descrever como vai atingir a meta, marcar quando ela depende de outra área (e de quê), e toda mudança de números precisa guardar o valor anterior, inclusive nas ações do plano.

## Decisão

- **Como será realizada** (`metas.como_realizar`, até 2000 caracteres): texto livre da meta, editado pelo responsável da meta e pelo admin (mesma regra do ADR-003).
- **Dependência de outras áreas** (`metas.depende_areas`, lista, + `metas.dependencia`, até 400 caracteres): uma ou mais áreas por meta e a descrição do que é preciso delas. O servidor só aceita áreas que existem no painel e remove repetidas; sem área, a descrição é limpa. Mesma permissão da meta.
- A escolha das áreas usa um seletor com filtro e marcação múltipla (a área da própria meta não aparece), no diálogo da meta e no registro (check-in) da meta ou de uma ação dela — assim as metas já estipuladas no PE também recebem a dependência sem abrir a edição completa.
- Na tela, a dependência aparece em destaque âmbar — "Depende de *Área A · Área B*" e, ao lado, a dependência — na Minha área, na Visão geral e no registro.
- Campos de valor em R$ (realizado no registro e na correção) usam máscara de real com centavos; os demais seguem numéricos.
- Os três campos entram no histórico da meta (`meta_historico`), com "era / virou".
- **Histórico das ações** (`acao_historico`): inclusão, edição e remoção de ação gravam antes/depois, quem e quando, na mesma transação. Edição sem mudança não gera linha.
- `GET /api/acoes/:id/historico` devolve o histórico de uma ação; `GET /api/metas/:id/historico` devolve o da meta junto com o das ações dela (campo `entidade`: `meta` ou `acao`), para que ações removidas continuem consultáveis.

## Consequências

- Permissões não mudam: editar ação segue só com o admin; incluir e remover ação extra seguem com o responsável (ADR-002).
- A descrição da dependência é uma só para todas as áreas marcadas; se cada área precisar de descrição própria, revisar em um novo ADR.
- A troca de `depende_area` (texto) por `depende_areas` (lista) foi feita em duas migrations (0004 copia os dados e converte o histórico, 0005 remove a coluna antiga).
- Ações removidas junto com a meta não geram linha própria; a remoção aparece no histórico da meta.
