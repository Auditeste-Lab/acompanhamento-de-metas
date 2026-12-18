# Roadmap

| # | Etapa | Status |
|---|---|---|
| 1 | Decisões de produto (login, permissões, remoção, repositório) | Concluído |
| 2 | Pasta geral: `DOCS/`, regras do Cursor, changelog, ADRs | Concluído |
| 3 | Repositório `Auditeste-Lab/acompanhamento-de-metas` (privado) | Concluído |
| 4 | Servidor + Postgres, migrations e carga de metas/ações | Concluído |
| 5 | Acessos: login com usuário e senha, três contas fixas, sessão, perfis | Concluído |
| 6 | Permissões no servidor + testes negativos | Concluído |
| 7 | Telas Minha área e Visão geral com dados reais + gestão do administrador | Concluído |
| 8 | Deploy no Railway (projeto Governança) com Postgres | Pendente — acesso ao Railway |
| 9 | Front em Vite + React, como no Welcome | Futuro |
| 10 | Login Microsoft Entra (SSO) | Futuro — registro do app pela TI |

## Pendências conhecidas

- Correção de texto de check-in pelo administrador existe na API (`PATCH /api/checkins/:id`), mas ainda não tem tela; hoje o administrador remove o registro e lança outro.
- Atualização automática a cada 20 segundos (sem tempo real).
