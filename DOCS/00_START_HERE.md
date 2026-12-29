# Acompanhamento de Metas 2027 — comece aqui

Painel interno da Auditeste para acompanhar as metas do Planejamento Estratégico 2027.

## Leitura recomendada

0. `CONTEXTO.md` — estado atual do projeto, em uma página
1. `prototipo/README.md` — o que é o produto, telas e identidade visual do handoff
2. `prototipo/REGRAS-DE-NEGOCIO.md` — cálculos, status e permissões do protótipo
3. `prototipo/dados/MODELO-DE-DADOS.md` — entidades e API sugerida
4. `prototipo/01-minha-area/ESPECIFICACAO.md` — primeira tela
5. `prototipo/02-visao-geral/ESPECIFICACAO.md` — segunda tela
6. `adr/` — decisões de arquitetura (valem sobre o texto do protótipo quando divergirem)
7. `roadmap/ROADMAP.md` — etapas e andamento

## Decisões de produto

| Tema | Decisão |
|---|---|
| Login | Usuário (ou e-mail) e senha. Entra/SSO depois |
| Contas de teste | `admin`, `qateste1` e `qateste2` existem no QA local e em produção, só para teste, sem vínculo com nome de responsável (ADR-002) |
| Contas dos colaboradores | Os 17 responsáveis do PE têm login próprio já vinculado ao nome, exceto o analista de RH a contratar (ADR-006) |
| Primeiro acesso | Cadastro com e-mail `@auditeste.com.br` e senha confirmada, sem campo usuário; o nome em "Quem é você?" vira o login (ADR-005, ADR-008) |
| Vínculo e senha | Nome confirmado uma vez, único por usuário; troca de senha na tela; redefinição por e-mail após 5 falhas de login (ADR-007) |
| Leitura | Todo usuário logado vê todas as áreas e todas as metas |
| Escrita | Contribuidor altera só as próprias metas e ações; Administrador inclui, edita e remove tudo |
| Metas | Contribuidor inclui, edita e remove as próprias metas, sem tirar o próprio nome do responsável (ADR-003) |
| Meta e plano | "Como será realizada", dependência de outras áreas, colaborador da dependência e histórico das ações (ADR-004, ADR-008) |
| Remoção da meta | Contribuidor informa o motivo, só com letras (ADR-008) |
| Remoção | Lógica (o histórico fica no banco). Contribuidor remove só ações que criou nas próprias metas |
| Banco | PostgreSQL |
| Hospedagem | Railway, projeto Governança. Produção: https://acompanhamento-de-metas-production.up.railway.app |
| Repositório | `Auditeste-Lab/acompanhamento-de-metas` (privado) |

As regras de cálculo (%, soma, status, leitura de nomes) continuam as de `prototipo/REGRAS-DE-NEGOCIO.md` e `web/shared/core.js`. Permissões e contas vigentes estão nos ADRs 002 a 006.

## Protótipo

`prototipo/` é o pacote de handoff original (HTML/JS puro, dados no `localStorage`). É referência de comportamento, cálculo e visual. Login, contas, cadastro e gestão de metas do produto atual estão nos ADRs, não no README do handoff.
