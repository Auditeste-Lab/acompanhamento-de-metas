# Acompanhamento de Metas 2027 — comece aqui

Painel interno da Auditeste para acompanhar as metas do Planejamento Estratégico 2027.

## Leitura recomendada

0. `CONTEXTO.md` — estado atual do projeto, em uma página
1. `prototipo/README.md` — o que é o produto, telas e identidade visual
2. `prototipo/REGRAS-DE-NEGOCIO.md` — cálculos, status e permissões
3. `prototipo/dados/MODELO-DE-DADOS.md` — entidades e API
4. `prototipo/01-minha-area/ESPECIFICACAO.md` — primeira tela a construir
5. `prototipo/02-visao-geral/ESPECIFICACAO.md` — segunda tela
6. `adr/` — decisões de arquitetura
7. `roadmap/ROADMAP.md` — etapas e andamento

## Decisões de produto (18/12/2026)

| Tema | Decisão |
|---|---|
| Login | Protótipo: usuário e senha, três contas fixas (Administrador, QATeste 1, QATeste 2). Entra/SSO depois |
| Leitura | Todo usuário logado vê todas as áreas e todas as metas |
| Escrita | Contribuidor altera só as próprias metas e ações; Administrador inclui, edita e remove tudo |
| Remoção | Lógica (o histórico fica no banco). Contribuidor remove só ações que criou nas próprias metas |
| Banco | PostgreSQL |
| Hospedagem | Railway, projeto Governança |
| Repositório | `Auditeste-Lab/acompanhamento-de-metas` (privado) |

## Protótipo

`prototipo/` é o pacote de handoff original (HTML/JS puro, dados no `localStorage`). É referência de comportamento e visual, não código de produção.
