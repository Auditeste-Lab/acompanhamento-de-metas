# ADR-008 — Cadastro sem usuário, motivo da exclusão e colaborador da dependência

- **Status:** Accepted
- **Data:** 2026-12-28
- **Altera:** ADR-003 (remoção da própria meta), ADR-004 (dependência) e ADR-005 (primeiro acesso)

## Contexto

No primeiro acesso o colaborador ainda não tem usuário de login. A exclusão da própria meta não pedia o motivo. A dependência de outra área não dizia com quem está a tarefa.

## Decisão

- **Criar meu acesso** pede só e-mail `@auditeste.com.br`, senha e confirmação. O campo Usuário some dessa tela; o login continua aceitando usuário ou e-mail.
- Depois do cadastro, **Quem é você?** é obrigatório. O nome escolhido vira o usuário, no mesmo formato das contas já criadas (`laura.ramos`).
- Quando o colaborador remove a própria meta, informa o motivo. O texto aceita só letras (com acento) e espaço; a primeira letra fica maiúscula. O motivo entra no histórico da meta.
- Abaixo de **Qual a dependência** há o campo **Colaborador da área dependente**: texto livre, só letras e espaço. Sem área marcada, o campo é limpo.
- A porcentagem do cartão da meta, do ano e dos períodos permanece a de `REGRAS-DE-NEGOCIO.md`.

## Consequências

- Contas de teste e as 17 contas já criadas não mudam de usuário.
- O administrador continua removendo meta sem o campo de motivo.
- Permissão da exclusão e da dependência segue no servidor, com teste negativo.
