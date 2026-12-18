# ADR-002 — Login Microsoft Entra e permissões

- **Status:** Accepted
- **Data:** 2026-12-18

## Contexto

Todos os usuários são colaboradores Auditeste com conta corporativa Microsoft. A visibilidade é total; a escrita é restrita ao responsável.

## Decisão

- Login exclusivamente via **Microsoft Entra ID** (OpenID Connect, fluxo authorization code + PKCE no servidor), restrito ao tenant Auditeste.
- Sessão server-side com cookie HttpOnly, Secure, SameSite=Lax.
- Usuário criado no primeiro login a partir do `oid` e e-mail do Entra.
- Perfis: `contribuidor` (padrão) e `admin`. Administradores iniciais definidos por variável de ambiente (`ADMIN_EMAILS`).
- Vínculo usuário → nome de responsável, escolhido no primeiro acesso ("Quem é você?").

| Ação | Contribuidor | Admin |
|---|---|---|
| Ver metas, ações e check-ins de todas as áreas | Sim | Sim |
| Registrar check-in | Só nas próprias metas/ações | Qualquer |
| Criar ação | Só nas próprias metas | Qualquer |
| Remover ação criada pelo time | Só nas próprias metas | Qualquer |
| Remover meta do PE ou ação do catálogo | Não | Não |
| Editar ou apagar check-in | Não | Não |
| Definir vínculo | Só o próprio | Qualquer |

## Consequências

- Depende de registro de aplicativo no Entra pela TI (client id, tenant id, secret, redirect URIs).
- Toda rota de escrita valida permissão no servidor e tem teste negativo.
- Remoção de ação criada pelo time é lógica (`removida_em`), preservando os check-ins já feitos nela.
