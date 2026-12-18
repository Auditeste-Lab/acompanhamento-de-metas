# ADR-001 — Stack e hospedagem

- **Status:** Accepted (revisado em 2026-12-18 para a versão de apresentação)
- **Data:** 2026-12-18

## Contexto

O protótipo guarda dados no navegador. O produto real precisa de dados compartilhados por toda a empresa, histórico de check-ins e permissão validada no servidor. A primeira versão precisa estar no ar no mesmo dia, com o visual do protótipo aprovado.

## Decisão

| Camada | Escolha |
|---|---|
| Servidor | Node 20+, **Fastify** + TypeScript, executado com `tsx` |
| Banco | **PostgreSQL 16** |
| ORM / migrations | **Drizzle ORM** + drizzle-kit (migrations aplicadas na subida) |
| Validação | **zod** |
| Senhas | **argon2id** |
| Front (v0) | HTML, CSS e JS do protótipo em `web/`, servidos pelo próprio Fastify. Só o adaptador de dados mudou (`web/shared/api-http.js`) |
| Hospedagem | Railway, projeto Governança: **um serviço** (API + front) + Postgres |

## Consequências

- Um serviço só: mesmo domínio para front e API, cookie de sessão sem CORS.
- O visual e as regras de cálculo do protótipo ficam idênticos (`web/shared/core.js`).
- A permissão é validada no servidor (`src/rotas/api.ts`), com a mesma leitura de nomes do protótipo (`src/domain/pessoas.ts`).
- **Futuro:** migrar o front para Vite + React em `apps/web`, como no Welcome, quando o produto sair da fase de apresentação. Exige ADR novo.
