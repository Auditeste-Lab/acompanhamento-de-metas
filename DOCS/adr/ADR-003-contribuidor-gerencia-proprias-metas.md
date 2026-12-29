# ADR-003 — Contribuidor inclui, edita e remove as próprias metas, com histórico

- **Status:** Accepted, alterado pelo ADR-008 (motivo da exclusão pelo colaborador)
- **Data:** 2026-12-22
- **Altera:** ADR-002 (linha "Incluir, editar e remover metas e ações do catálogo")

## Contexto

No ADR-002 só o administrador alterava metas. Ao revisar o projeto, decidiu-se que cada responsável cuida das próprias metas: os números e textos mudam ao longo do ano, e o time precisa ver o que estava combinado antes de cada mudança.

## Decisão

| Ação | Contribuidor | Admin |
|---|---|---|
| Incluir meta | Sim, com o próprio nome (vínculo) no responsável | Qualquer |
| Editar meta | Só as que têm o próprio nome no responsável da meta | Qualquer |
| Remover meta (e o plano dela) | Só as que têm o próprio nome no responsável da meta | Qualquer |
| Tirar o próprio nome do responsável (passar a meta a outra pessoa) | Não | Sim |
| Editar ações do catálogo | Não (sem mudança) | Sim |

- Ser responsável só por uma **ação** da meta não dá direito de editar ou remover a meta.
- Contribuidor sem vínculo ("Quem é você?") não altera metas.
- Cada inclusão, edição e remoção grava uma linha em `meta_historico`, na mesma transação da alteração: tipo, valores **antes** e **depois** (todos os campos editáveis da meta), quem e quando (servidor). Edição sem mudança não gera linha.
- Todos os usuários logados leem o histórico (`GET /api/metas/:id/historico`), inclusive de metas removidas (`GET /api/metas-removidas`).
- Na tela: bloco "Histórico da meta" ao abrir uma meta; valores numéricos aparecem formatados ("Valor numérico: era R$ 750 mil, virou R$ 800 mil") e textos entre aspas. A Minha área lista as metas removidas do usuário com o mesmo histórico.

## Consequências

- Permissão validada no servidor (`src/rotas/api.ts`) com testes negativos: meta de outra pessoa, inclusão com outro responsável, transferência, usuário sem vínculo.
- Metas carregadas do PE não têm linha de inclusão; o histórico começa na primeira alteração feita pelo painel.
- Edição de **ações** ainda não guarda antes/depois (só `editado_em`/`editado_por`); fica para um próximo ADR se necessário.
