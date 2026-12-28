# Contexto atual do projeto (22/12/2026)

Resumo para retomar o trabalho em uma nova sessão. Detalhes em `00_START_HERE.md`, `adr/` e `roadmap/ROADMAP.md`.

## O que é

Painel interno da Auditeste para acompanhar as 101 metas e 145 ações do Planejamento Estratégico 2027. Todos os usuários logados veem tudo; cada contribuidor altera só as próprias metas; o Administrador altera tudo.

## Onde está

| Item | Local |
|---|---|
| Código | `C:\REPOSITORIO\DASH_METAS` · GitHub `Auditeste-Lab/acompanhamento-de-metas` (privado), branch `main` |
| Produção | https://acompanhamento-de-metas-production.up.railway.app (Railway, workspace Governança, projeto `grand-energy`), deploy automático a cada push na `main` |
| QA local | http://localhost:3000 · Postgres no Docker, porta 5433 |

O foco atual é **somente o ambiente de QA local**. Testes em produção ficaram para depois.

## Como rodar o QA local

```powershell
npm run db:up    # Postgres local (Docker precisa estar aberto)
npm run dev      # http://localhost:3000
npm test         # testes de permissão (banco metas_test)
```

Contas locais (senhas no `.env`, fora do Git): `admin`, `qateste1`, `qateste2`. Cada colaborador do PE tem login próprio, no formato `laura.ramos`, já vinculado ao nome (ADR-006). Novas contas também pelo "Primeiro acesso" da tela de login, só com e-mail `@auditeste.com.br` (ADR-005; domínio em `CADASTRO_DOMINIO`).

## Arquitetura (ADR-001)

- Um serviço: Fastify + Drizzle + PostgreSQL (`src/`), que também serve o front estático (`web/`).
- Front = protótipo original (HTML/CSS/JS) com o adaptador `web/shared/api-http.js` no lugar dos dados de teste.
- Regras de cálculo em `web/shared/core.js`; gestão do administrador em `web/shared/admin.js`.
- Permissões validadas no servidor em `src/rotas/api.ts`; leitura de nomes em `src/domain/pessoas.ts`.
- Mudança de schema: editar `src/db/schema.ts`, rodar `npm run db:generate`; migrations aplicadas na subida.

## Permissões (ADR-002)

| Ação | Contribuidor | Admin |
|---|---|---|
| Ver tudo | Sim | Sim |
| Check-in e nova ação | Só nas próprias metas (via "Quem é você?") | Qualquer |
| Remover ação | Só as que ele criou, nas próprias metas | Qualquer |
| Incluir, editar, remover metas | Só as próprias, sem tirar o próprio nome do responsável (ADR-003) | Qualquer |
| Editar e remover ações do catálogo | Não | Sim |
| Corrigir ou remover check-in | Não | Sim |

Remoções são lógicas. Correções de check-in mantêm autor e data originais e gravam "antes / depois" na tabela `checkin_correcoes`; o histórico mostra "era X, virou Y". Inclusão, edição e remoção de metas gravam "antes / depois" em `meta_historico`; o bloco "Histórico da meta" mostra os valores anteriores, e a Minha área lista as metas removidas.

## Feito até agora

1. Documentação, regras do Cursor, ADRs e roadmap.
2. Servidor, banco, migrations e carga do catálogo.
3. Login com três contas fixas (argon2, sessão em cookie HttpOnly).
4. Visão geral e Minha área com dados reais, atualização a cada 20 segundos.
5. Gestão do administrador (metas, ações, check-ins).
6. Correção de check-in com histórico de valores anteriores.
7. Testes de permissão, cadastro e contas dos colaboradores, incluindo negativos.
8. Deploy no Railway.
9. Contribuidor inclui, edita e remove as próprias metas, com histórico "era / virou" (ADR-003).
10. "Como sua meta será realizada", dependência de uma ou mais áreas (seletor com filtro, também no registro), histórico das ações e valor em R$ com centavos (ADR-004).
11. Tela de login no modelo do Welcome e cadastro no primeiro acesso: e-mail da Auditeste, usuário, senha confirmada e escolha do nome (ADR-005).
12. Contas dos 17 colaboradores, já vinculadas ao próprio nome (ADR-006).

## Próximos passos possíveis

- Front em Vite + React, como no Welcome (exige ADR).
- Atualização em tempo real no lugar do intervalo de 20 segundos.
- Login Microsoft Entra (SSO), quando a TI registrar o aplicativo.
- Validar e limpar os dados de teste em produção antes de uma demo.

## Regras do processo

- Todo commit atualiza `CHANGELOG.md` (seção `[Unreleased]`).
- Toda regra de escrita nova precisa de teste negativo de permissão.
- Secrets nunca versionados (`.env` está no `.gitignore`).
