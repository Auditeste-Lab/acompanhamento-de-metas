# ADR-001 — Stack e hospedagem

- **Status:** Accepted
- **Data:** 2026-12-18

## Contexto

O protótipo guarda dados no navegador. O produto real precisa de dados compartilhados por toda a empresa, histórico de check-ins imutável e permissão validada no servidor. O time já opera o Welcome com uma stack conhecida no Railway.

## Decisão

| Camada | Escolha |
|---|---|
| Monorepo | npm workspaces (`apps/api`, `apps/web`, `packages/shared`) |
| API | Fastify + TypeScript |
| Banco | PostgreSQL 16 |
| ORM / migrations | Drizzle ORM + drizzle-kit |
| Web | Vite + React + TypeScript |
| Validação | zod (compartilhado em `packages/shared`) |
| Logs | pino |
| Hospedagem | Railway, projeto Governança (serviço web, serviço API, Postgres) |

## Consequências

- Mesma stack do Welcome: reaproveita padrões, scripts e experiência de deploy.
- Sem dado sensível P3 e sem upload de arquivos: não há object storage nem criptografia de aplicação.
- Regras de cálculo ficam em `packages/shared` para a API e a web usarem a mesma implementação.
