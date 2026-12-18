# Acompanhamento de Metas 2027 — comece aqui

Painel interno da Auditeste para acompanhar as metas do Planejamento Estratégico 2027.

## Leitura recomendada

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
| Login | Microsoft Entra ID (SSO corporativo), sem senha própria |
| Leitura | Todo usuário logado vê todas as áreas e todas as metas |
| Escrita | Responsável altera as próprias metas e ações; administrador altera qualquer uma |
| Remoção | Só ações criadas pelo time; metas do PE e histórico de check-ins ficam intactos |
| Banco | PostgreSQL |
| Hospedagem | Railway, projeto Governança |
| Repositório | `Auditeste-Lab/acompanhamento-de-metas` (privado) |

## Protótipo

`prototipo/` é o pacote de handoff original (HTML/JS puro, dados no `localStorage`). É referência de comportamento e visual, não código de produção.
