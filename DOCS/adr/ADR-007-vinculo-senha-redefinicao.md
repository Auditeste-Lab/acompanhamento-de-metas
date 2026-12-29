# ADR-007 — Vínculo travado, troca de senha e redefinição por e-mail

- **Status:** Accepted
- **Data:** 2026-12-28
- **Altera:** ADR-002 (vínculo), ADR-005 (recuperação de senha) e ADR-006 (e-mail das contas dos colaboradores)

## Contexto

O colaborador podia trocar o próprio nome a qualquer momento, dois usuários podiam ficar com o mesmo nome, não havia troca de senha na tela e, depois de várias senhas erradas, não havia caminho de recuperação.

## Decisão

- O nome do vínculo aceita só letras (acentos inclusive), espaço, apóstrofo ou hífen, com a primeira letra maiúscula. Precisa ser um nome da lista de responsáveis.
- Na primeira confirmação, a tela pergunta: "Seu nome está correto? Não será possível alterar posteriormente."
- Depois de gravado, o próprio usuário não altera o vínculo. O administrador ainda corrige o vínculo de outra pessoa.
- Cada nome fica com um único usuário (`vinculos.nome` único).
- No diálogo do usuário, abaixo do nome, há **Altere sua senha**. A senha nova tem no mínimo 8 caracteres. Depois de salvar, a tela mostra "Senha alterada".
- Após 5 tentativas falhas de login, a tela mostra **Redefinir senha**. O colaborador informa o e-mail `@auditeste.com.br` e recebe um link válido por 1 hora.
- As contas dos colaboradores passam a ter e-mail `{login}@auditeste.com.br` (ex.: `laura.ramos@auditeste.com.br`), necessário para o envio.
- O envio usa SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) e `APP_URL` para montar o link. Sem SMTP, o pedido não revela se o e-mail existe; o link fica só no log do servidor.

## Consequências

- Contas de teste continuam sem e-mail e sem vínculo; a redefinição por e-mail vale para quem tem e-mail Auditeste cadastrado.
- Gestão de usuários na tela continua para depois.
- Sem SMTP em produção, o e-mail de redefinição não sai. As variáveis precisam estar no Railway.
