# Roadmap

| # | Etapa | Status |
|---|---|---|
| 1 | Decisões de produto (login, permissões, remoção, repositório) | Concluído |
| 2 | Pasta geral: `DOCS/`, regras do Cursor, changelog, ADRs | Concluído |
| 3 | Repositório `Auditeste-Lab/acompanhamento-de-metas` (privado) | Pendente — `gh auth login` |
| 4 | Esqueleto: monorepo, API, web, Postgres, migrations e carga de metas/ações | Pendente |
| 5 | Deploy no Railway (projeto Governança) com Postgres | Pendente |
| 6 | Acessos: login Microsoft Entra, sessão, perfis | Pendente — registro do app no Entra (TI) |
| 7 | Permissões no servidor + testes negativos | Pendente |
| 8 | Tela Minha área | Pendente |
| 9 | Tela Visão geral | Pendente |

## Dependências externas

- **GitHub:** login no `gh` com acesso à organização Auditeste-Lab.
- **Railway:** acesso ao projeto Governança.
- **Microsoft Entra:** registro de aplicativo no tenant Auditeste (client id, tenant id, client secret, URLs de redirecionamento local e Railway).
- **Administradores:** lista inicial de e-mails com perfil de administrador.
