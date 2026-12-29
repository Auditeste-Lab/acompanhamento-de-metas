# Contexto atual do projeto (28/12/2026)

Resumo para retomar o trabalho em uma nova sessão. Detalhes em `00_START_HERE.md`, `adr/` e `roadmap/ROADMAP.md`.

## O que é

Painel interno da Auditeste para acompanhar as 101 metas e 145 ações do Planejamento Estratégico 2027. Todos os usuários logados veem tudo; cada contribuidor altera só as próprias metas; o Administrador altera tudo.

## Onde está

| Item | Local |
|---|---|
| Código | `C:\REPOSITORIO\DASH_METAS` · GitHub `Auditeste-Lab/acompanhamento-de-metas` (privado), branch `main` |
| Produção | https://acompanhamento-de-metas-production.up.railway.app (Railway, workspace Governança, projeto `grand-energy`), deploy automático a cada push na `main` |
| QA local | http://localhost:3000 · Postgres no Docker, porta 5433 |

O QA local e a `main` incluem o ADR-007 (vínculo travado, troca e redefinição de senha) e o ADR-008 (cadastro sem usuário, motivo da exclusão e colaborador da dependência). O deploy de produção segue o push na `main`. As três contas de teste e as 17 contas dos colaboradores valem nos dois ambientes. SMTP no Railway ainda não está configurado; até lá o link de redefinição fica só no log do servidor.

## Como rodar o QA local

```powershell
npm run db:up    # Postgres local (Docker precisa estar aberto)
npm run dev      # http://localhost:3000
npm test         # testes de permissão (banco metas_test)
```

## Contas

### Teste — só para teste, QA local e produção

Senhas no `.env` (local) e nas variáveis `SEED_*` do Railway (produção). Fora do Git.

| Conta | Perfil | Vínculo |
|---|---|---|
| `admin` | Administrador | nenhum |
| `qateste1` | Contribuidor | nenhum |
| `qateste2` | Contribuidor | nenhum |

Essas três contas continuam existindo para testes futuros. Sem vínculo, o contribuidor de teste vê tudo e não grava check-in nem meta (403). Em 28/12/2026 as três entraram em produção, leram as 101 metas e a escrita sem vínculo voltou 403.

### Colaboradores (ADR-006)

Login no formato `laura.ramos`, já vinculado ao nome. E-mail `{login}@auditeste.com.br` para redefinição de senha (ADR-007). Senha inicial: último nome + quantidade de letras do nome completo (`ramos10`); sem sobrenome, o próprio nome (`bruna5`, `fernanda8`). A regra está no ADR-006. A subida cria a conta se faltar e reaplica o vínculo; não redefine senha já gravada.

| Login | Nome | Área |
|---|---|---|
| `alessandra.conti` | Alessandra Conti | Consultoria Estratégica |
| `alexandre.frade` | Alexandre Frade | Governança Técnica |
| `amanda.man` | Amanda Man | Comercial |
| `ana.paula` | Ana Paula | Delivery |
| `bruna` | Bruna | Governança Técnica |
| `bruno.dantas` | Bruno Dantas | Governança Técnica |
| `fabio.antonio` | Fábio Antonio | Comercial |
| `fernanda` | Fernanda | ADM, Financeiro e RH |
| `flavia.ferreira` | Flávia Ferreira | ADM, Financeiro e RH |
| `jose.antonio` | José Antonio | Conselho |
| `laura.ramos` | Laura Ramos | Marketing |
| `leandro.parreira` | Leandro Parreira | Marketing |
| `leticia.silva` | Letícia Silva | ADM, Financeiro e RH |
| `lucas.carvalho` | Lucas Carvalho | Governança Técnica |
| `publio.otero` | Publio Otero | Comercial |
| `rafael.ramos` | Rafael Ramos | Corporativo e Diretoria Executiva |
| `silvia.dangelo` | Sílvia D’Angelo | Delivery |

Sem login: `Governança Técnica` (não é pessoa) e `Analista de RH Pleno (a contratar)`.

### Primeiro acesso (ADR-005)

Na tela de login: e-mail `@auditeste.com.br`, senha e confirmação. Sem campo usuário. Perfil sempre contribuidor. Depois, escolha obrigatória do nome, que vira o login no formato das contas já criadas (ADR-008). Domínio em `CADASTRO_DOMINIO`. Após 5 falhas de login, a tela oferece redefinição por e-mail Auditeste (ADR-007).

## Arquitetura (ADR-001)

- Um serviço: Fastify + Drizzle + PostgreSQL (`src/`), que também serve o front estático (`web/`).
- Front = protótipo original (HTML/CSS/JS) com o adaptador `web/shared/api-http.js` no lugar dos dados de teste.
- Regras de cálculo em `web/shared/core.js`; gestão do administrador em `web/shared/admin.js`.
- Permissões validadas no servidor em `src/rotas/api.ts`; leitura de nomes em `src/domain/pessoas.ts`.
- Contas dos colaboradores em `src/domain/colaboradores.ts`; seed em `src/db/seed.ts`.
- Mudança de schema: editar `src/db/schema.ts`, rodar `npm run db:generate`; migrations aplicadas na subida.

## Permissões (ADR-002, alterado pelos ADR-003 a 007)

| Ação | Contribuidor | Admin |
|---|---|---|
| Ver tudo | Sim | Sim |
| Check-in e nova ação | Só nas próprias metas (via vínculo) | Qualquer |
| Remover ação | Só as que ele criou, nas próprias metas | Qualquer |
| Incluir, editar, remover metas | Só as próprias, sem tirar o próprio nome do responsável (ADR-003) | Qualquer |
| Como será realizada e dependência | Só nas próprias metas (ADR-004) | Qualquer |
| Editar e remover ações do catálogo | Não | Sim |
| Corrigir ou remover check-in | Não | Sim |

Remoções são lógicas. Correções de check-in mantêm autor e data originais e gravam "antes / depois" em `checkin_correcoes`. Inclusão, edição e remoção de metas gravam `meta_historico`; de ações, `acao_historico`. A Minha área lista as metas removidas.

## Feito até agora

1. Documentação, regras do Cursor, ADRs e roadmap.
2. Servidor, banco, migrations e carga do catálogo.
3. Login com usuário e senha (argon2, sessão em cookie HttpOnly).
4. Visão geral e Minha área com dados reais, atualização a cada 20 segundos.
5. Gestão do administrador (metas, ações, check-ins).
6. Correção de check-in com histórico de valores anteriores.
7. Testes de permissão, cadastro e contas dos colaboradores, incluindo negativos.
8. Deploy no Railway.
9. Contribuidor inclui, edita e remove as próprias metas, com histórico "era / virou" (ADR-003, roadmap 8c). Validado em produção em 28/12/2026.
10. "Como sua meta será realizada", dependência de uma ou mais áreas, histórico das ações e valor em R$ com centavos (ADR-004, roadmap 8d). Validado em produção em 28/12/2026.
11. Tela de login no modelo do Welcome e cadastro no primeiro acesso (ADR-005).
12. Contas dos 17 colaboradores, já vinculadas ao próprio nome (ADR-006), no QA local e em produção.
13. Contas de teste `admin`, `qateste1` e `qateste2` ativas em produção, sem vínculo.
14. Vínculo travado após a primeira confirmação, nome único, troca de senha e redefinição por e-mail após 5 falhas (ADR-007).
15. Cadastro sem usuário, motivo na exclusão da própria meta e colaborador da área dependente (ADR-008).

Os pontos 8, 9 e 10 da sessão de 22/12 (dependência de outra área, "Como será realizada" e histórico de alterações) já estão no produto pelo ADR-004, no QA local e em produção.

## Validação de produção em 28/12/2026

- Login `admin`, `qateste1`, `qateste2` e `laura.ramos`.
- Catálogo: 101 metas, 145 ações, 0 check-ins, 17 vínculos (só colaboradores).
- Campos `como_realizar`, `depende_areas` e `dependencia` presentes na API.
- `qateste1` e `qateste2` veem as 101 metas; escrita sem vínculo retorna 403.
- Laura inclui a própria meta, edita "como será realizada" e dependência, vê o histórico "era / virou", cria ação com histórico e recebe 403 na meta de outra pessoa.
- A meta temporária da validação foi removida logicamente. O catálogo ativo voltou a 101 metas e 0 check-ins.

## Próximos passos possíveis

- Gestão de usuários na tela (fica para depois).
- Configurar SMTP no Railway para o e-mail de redefinição sair em produção.
- Front em Vite + React, como no Welcome (exige ADR).
- Atualização em tempo real no lugar do intervalo de 20 segundos.
- Login Microsoft Entra (SSO), quando a TI registrar o aplicativo.

## Regras do processo

- Todo commit atualiza `CHANGELOG.md` (seção `[Unreleased]`).
- Toda regra de escrita nova precisa de teste negativo de permissão.
- Secrets nunca versionados (`.env` está no `.gitignore`).
