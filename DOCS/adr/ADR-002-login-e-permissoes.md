# ADR-002 — Login e permissões (protótipo de apresentação)

- **Status:** Accepted, alterado pelo ADR-003 (metas), pelo ADR-005 (cadastro no primeiro acesso), pelo ADR-006 (contas dos colaboradores) e pelo ADR-007 (vínculo, senha e redefinição)
- **Data:** 2026-12-18

## Contexto

A primeira versão será apresentada como protótipo, sem depender de terceiros (TI, Microsoft Entra). A visibilidade é total; a escrita é restrita ao responsável, com um administrador que pode tudo.

## Decisão

- Login com **usuário e senha** próprios da aplicação. Senhas com hash **argon2**.
- Sessão server-side com cookie HttpOnly, Secure (em produção), SameSite=Lax.
- Três contas de **teste**, criadas na subida da aplicação no QA local e em produção. Servem só para teste e ficam sem vínculo com nome de responsável. Senhas vêm de variáveis de ambiente, nunca versionadas:

| Conta | Perfil | Variável da senha |
|---|---|---|
| `admin` (Administrador) | `admin` | `SEED_ADMIN_PASSWORD` |
| `qateste1` (QATeste 1) | `contribuidor` | `SEED_QATESTE1_PASSWORD` |
| `qateste2` (QATeste 2) | `contribuidor` | `SEED_QATESTE2_PASSWORD` |

- Sem cadastro, convite ou recuperação de senha nesta versão. *(Cadastro no primeiro acesso incluído pelo ADR-005; recuperação de senha por e-mail no ADR-007; convite continua fora.)*
- Vínculo usuário → nome de responsável, escolhido no primeiro acesso ("Quem é você?").

| Ação | Contribuidor | Admin |
|---|---|---|
| Ver metas, ações e check-ins de todas as áreas | Sim | Sim |
| Registrar check-in | Só nas próprias metas/ações | Qualquer |
| Criar ação | Só nas próprias metas | Qualquer |
| Remover ação criada pelo time | Só nas próprias metas | Qualquer |
| Incluir, editar e remover metas | Só as próprias, com histórico (ADR-003) | Sim |
| Editar e remover ações do catálogo | Não | Sim |
| Corrigir ou remover check-in | Não | Sim |
| Definir vínculo | Só o próprio | Qualquer |

## Consequências

- Toda rota de escrita valida permissão no servidor e tem teste negativo.
- Remoções são lógicas (`removido_em`, `removido_por`): somem da tela, mas o histórico fica no banco.
- Correção de check-in pelo admin não muda autor nem data do registro. Cada correção grava, em `checkin_correcoes`, os valores anteriores e os novos, quem corrigiu e quando. Todos os usuários logados leem esse histórico.
- **Futuro:** substituir o login próprio por Microsoft Entra ID (SSO) com um novo ADR, mantendo a tabela de permissões.
