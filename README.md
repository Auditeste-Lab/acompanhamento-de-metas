# Acompanhamento de Metas 2027 · Auditeste

Painel interno para acompanhar as metas do Planejamento Estratégico 2027.

Documentação: [`DOCS/00_START_HERE.md`](DOCS/00_START_HERE.md).

## Rodar localmente

Requisitos: Node 20+ e Docker.

```bash
npm install
cp .env.example .env        # preencha as três senhas (mínimo 8 caracteres)
npm run db:up               # Postgres 16 na porta 5433
npm run dev                 # http://localhost:3000
```

Na subida, o servidor aplica as migrations, cria as três contas e carrega as 101 metas e 145 ações na primeira vez.

| Conta | Perfil |
|---|---|
| `admin` | Administrador: inclui, edita e remove tudo |
| `qateste1` | Contribuidor: vê tudo, altera só as próprias metas |
| `qateste2` | Contribuidor: vê tudo, altera só as próprias metas |

## Testes

```bash
docker exec dash_metas-db-1 psql -U metas -d metas -c "CREATE DATABASE metas_test"   # uma vez
npm test
```

Os testes recriam o banco `metas_test` e cobrem as permissões, incluindo os casos negativos.

## Estrutura

```
src/            servidor (Fastify, Drizzle, rotas, login, permissões)
src/db/carga/   catálogo inicial (metas.json, acoes.json)
drizzle/        migrations
web/            front (login, Visão geral, Minha área)
test/           testes de permissão
DOCS/           documentação, ADRs e protótipo original
```

## Deploy (Railway, projeto Governança)

Um serviço ligado a este repositório e um Postgres. Variáveis do serviço:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `NODE_ENV` | `production` |
| `SEED_ADMIN_PASSWORD`, `SEED_QATESTE1_PASSWORD`, `SEED_QATESTE2_PASSWORD` | senhas das contas |

O `railway.json` define `npm start` e o healthcheck em `/saude`.
