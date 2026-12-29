# Roadmap

| # | Etapa | Status |
|---|---|---|
| 1 | Decisões de produto (login, permissões, remoção, repositório) | Concluído |
| 2 | Pasta geral: `DOCS/`, regras do Cursor, changelog, ADRs | Concluído |
| 3 | Repositório `Auditeste-Lab/acompanhamento-de-metas` (privado) | Concluído |
| 4 | Servidor + Postgres, migrations e carga de metas/ações | Concluído |
| 5 | Acessos: login com usuário e senha, contas de teste, sessão, perfis | Concluído |
| 6 | Permissões no servidor + testes negativos | Concluído |
| 7 | Telas Minha área e Visão geral com dados reais + gestão do administrador | Concluído |
| 8 | Deploy no Railway (workspace Governança, projeto `grand-energy`) com Postgres | Concluído — https://acompanhamento-de-metas-production.up.railway.app |
| 8b | Correção de registro pelo administrador, com histórico "era / virou" (tabela `checkin_correcoes`) | Concluído |
| 8c | Contribuidor inclui, edita e remove as próprias metas; histórico "era / virou" de cada meta (ADR-003) | Concluído no QA local e em produção |
| 8d | "Como será realizada", dependência de outra área e histórico das ações (ADR-004) | Concluído no QA local e em produção |
| 8e | Tela de login no modelo do Welcome e cadastro no primeiro acesso com e-mail da Auditeste (ADR-005) | Concluído |
| 8f | Contas de login dos 17 colaboradores, já vinculadas ao próprio nome (ADR-006) | Concluído no QA local e em produção |
| 8g | Contas de teste `admin`, `qateste1` e `qateste2` disponíveis em produção, sem vínculo | Concluído |
| 8h | Vínculo travado, nome único, troca de senha e redefinição por e-mail (ADR-007) | Concluído no QA local; entra em produção no deploy da `main` |
| 8i | Cadastro sem usuário, motivo da exclusão e colaborador da dependência (ADR-008) | Concluído no QA local; entra em produção no deploy da `main` |
| 9 | Front em Vite + React, como no Welcome | Futuro |
| 10 | Login Microsoft Entra (SSO) | Futuro — registro do app pela TI |

## Próximos passos (retomar)

- Gestão de usuários na tela.
- Configurar SMTP no Railway para o e-mail de redefinição.
- Decidir: front em React; tempo real; SSO.

## Pendências conhecidas

- Atualização automática a cada 20 segundos (sem tempo real).
- Contas de teste permanecem em produção para QA futuro; ficam sem vínculo com nome de responsável.
- A meta temporária usada na validação de 28/12/2026 em produção foi removida logicamente e continua no histórico.
