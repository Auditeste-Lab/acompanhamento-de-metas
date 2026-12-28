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
| 8 | Deploy no Railway (workspace Governança, projeto `grand-energy`) com Postgres | Concluído — https://acompanhamento-de-metas-production.up.railway.app |
| 8b | Correção de registro pelo administrador, com histórico "era / virou" (tabela `checkin_correcoes`) | Concluído |
| 8c | Contribuidor inclui, edita e remove as próprias metas; histórico "era / virou" de cada meta (ADR-003) | Concluído no QA local |
| 8d | "Como será realizada", dependência de outra área e histórico das ações (ADR-004) | Concluído no QA local |
| 8e | Tela de login no modelo do Welcome e cadastro no primeiro acesso com e-mail da Auditeste (ADR-005) | Concluído |
| 8f | Contas de login dos 17 colaboradores, já vinculadas ao próprio nome (ADR-006) | Concluído no QA local e em produção |
| 9 | Front em Vite + React, como no Welcome | Futuro |
| 10 | Login Microsoft Entra (SSO) | Futuro — registro do app pela TI |

## Próximos passos (retomar)

- Validar em produção as três contas (QATeste 1 e 2: só as próprias metas; Admin: tudo) e limpar os registros de teste antes da demo.
- Trocar as senhas das variáveis `SEED_*` do Railway se foram compartilhadas.
- Decidir: front em React; tempo real.

## Pendências conhecidas

- Atualização automática a cada 20 segundos (sem tempo real).
- O registro de teste corrigido em 18/12 no banco local não tem o primeiro "era / virou", porque a tabela de correções ainda não existia.
