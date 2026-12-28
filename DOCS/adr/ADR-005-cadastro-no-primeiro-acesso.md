# ADR-005 — Cadastro no primeiro acesso

- **Status:** Accepted
- **Data:** 2026-12-23
- **Altera:** ADR-002 (deixa de ser "sem cadastro")

## Contexto

Para apresentar o protótipo, cada colaborador precisa entrar com a própria conta, sem depender do administrador para criar usuários e sem esperar o Microsoft Entra. A tela de login segue o modelo do Welcome (formulário à esquerda, apresentação à direita).

## Decisão

- A tela de login ganha o link **"Primeiro acesso? Criar meu acesso"**, com e-mail, usuário, senha e confirmação da senha.
- `POST /api/cadastro` (sem sessão) valida no servidor:
  - e-mail válido e do domínio da empresa (`CADASTRO_DOMINIO`, padrão `auditeste.com.br`); o domínio é comparado depois do `@`, em minúsculas;
  - usuário com 3 a 40 caracteres (`a-z`, `0-9`, `.`, `-`, `_`), gravado em minúsculas;
  - senha com pelo menos 8 caracteres e **igual à confirmação**;
  - usuário ou e-mail já usados (inclusive as contas fixas) → 409.
- A conta nasce sempre como **contribuidor**; perfil e id enviados pelo cliente são ignorados. Senha com hash argon2id, como no ADR-002.
- O cadastro já abre a sessão e leva à etapa **"Quem é você?"**, que grava o vínculo com o nome do responsável (`PUT /api/vinculos/:id`). A lista vem de `GET /api/pessoas`, que exige sessão, para não expor os nomes a quem não entrou. A etapa pode ser pulada; o diálogo "Quem é você?" continua no topo das telas.
- O login aceita **usuário ou e-mail** (`usuarios.email`, único, opcional para as contas fixas).
- As contas fixas `admin`, `qateste1` e `qateste2` continuam.

## Consequências

- Não há confirmação do e-mail: quem conhece o link pode cadastrar qualquer endereço `@auditeste.com.br`. Para o protótipo é aceitável; antes do uso amplo, substituir pelo Microsoft Entra (SSO) ou acrescentar confirmação por e-mail, com novo ADR.
- O 409 revela que um usuário ou e-mail já tem conta. Aceito pela simplicidade; o login continua com a mesma mensagem para usuário inexistente e senha errada.
- Sem recuperação de senha nesta versão; o administrador resolve casos pontuais direto no banco.
- Sem limite de tentativas no cadastro e no login; avaliar junto com o SSO.
- Promover alguém a administrador continua fora da tela.
