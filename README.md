# Acompanhamento de Metas 2027 · Auditeste

Painel interno para acompanhar as metas do Planejamento Estratégico 2027.

Documentação: [`DOCS/00_START_HERE.md`](DOCS/00_START_HERE.md). Estado atual: [`DOCS/CONTEXTO.md`](DOCS/CONTEXTO.md).

Produção: https://acompanhamento-de-metas-production.up.railway.app

## Rodar localmente

Requisitos: Node 20+ e Docker.

```bash
npm install
cp .env.example .env        # preencha as senhas das três contas de teste (mínimo 8 caracteres)
npm run db:up               # Postgres 16 na porta 5433
npm run dev                 # http://localhost:3000
```

Na subida, o servidor aplica as migrations, garante as contas e carrega as 101 metas e 145 ações na primeira vez.

## Contas

### Teste (QA local e produção)

Estas três contas existem nos dois ambientes e servem só para teste. Ficam sem vínculo com nome de responsável.

| Conta | Perfil |
|---|---|
| `admin` | Administrador: inclui, edita e remove tudo |
| `qateste1` | Contribuidor de teste: vê tudo; só altera metas se alguém vincular um nome |
| `qateste2` | Contribuidor de teste: vê tudo; só altera metas se alguém vincular um nome |

As senhas vêm de `SEED_ADMIN_PASSWORD`, `SEED_QATESTE1_PASSWORD` e `SEED_QATESTE2_PASSWORD`. No QA local ficam no `.env`. Em produção, nas variáveis do Railway. Nunca versionar.

### Colaboradores (ADR-006)

Cada responsável do PE, exceto o analista de RH a contratar, tem login próprio já vinculado ao nome. Formato: `laura.ramos`. A senha inicial segue a regra do ADR-006 (último nome + quantidade de letras do nome completo). O e-mail da conta é `{login}@auditeste.com.br`, usado na redefinição de senha.

| Login | Nome | Área das metas |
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

O login `Governança Técnica` não é pessoa. `Analista de RH Pleno (a contratar)` ainda não tem conta.

### Primeiro acesso (ADR-005)

Na tela de login, **Primeiro acesso? Criar meu acesso** abre o cadastro: e-mail `@auditeste.com.br`, senha e confirmação. Não há campo usuário. A conta nasce como contribuidor. Em seguida a pessoa escolhe o nome na lista de responsáveis, e esse nome vira o usuário de login. O login aceita usuário ou e-mail.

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
| `SEED_ADMIN_PASSWORD`, `SEED_QATESTE1_PASSWORD`, `SEED_QATESTE2_PASSWORD` | senhas das três contas de teste |
| `CADASTRO_DOMINIO` | `auditeste.com.br` (padrão) |
| `APP_URL` | URL pública do painel, para o link de redefinição |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | envio do e-mail de redefinição |

Na subida em produção o servidor também cria as 17 contas dos colaboradores, se ainda não existirem, e reaplica o vínculo com o nome. As senhas já gravadas dos colaboradores permanecem.

O `railway.json` define `npm start` e o healthcheck em `/saude`.
