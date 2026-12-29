# ADR-005 — Cadastro no primeiro acesso

- **Status:** Accepted
- **Data:** 2026-12-23
- **Altera:** ADR-002 (deixa de ser "sem cadastro")

## Contexto

Para apresentar o protótipo, cada colaborador precisa entrar com a própria conta, sem depender do administrador para criar usuários e sem esperar o Microsoft Entra. A tela de login segue o modelo do Welcome (formulário à esquerda, apresentação à direita).

## Decisão

- A tela de login ganha o link **"Primeiro acesso? Criar meu acesso"**, com e-mail, senha e confirmação da senha. O usuário nasce depois, em **Quem é você?** (ADR-008).
- `POST /api/cadastro` (sem sessão) valida no servidor:
  - e-mail válido e do domínio da empresa (`CADASTRO_DOMINIO`, padrão `auditeste.com.br`); o domínio é comparado depois do `@`, em minúsculas;
  - senha com pelo menos 8 caracteres e **igual à confirmação**;
  - e-mail já usado (inclusive as contas fixas) → 409.
- A conta nasce sempre como **contribuidor**; perfil e id enviados pelo cliente são ignorados. Senha com hash argon2id, como no ADR-002.
- O cadastro já abre a sessão e leva à etapa **"Quem é você?"**, que grava o vínculo com o nome do responsável (`PUT /api/vinculos/:id`) e gera o usuário de login. A lista vem de `GET /api/pessoas`, que exige sessão, para não expor os nomes a quem não entrou. No primeiro acesso essa etapa é obrigatória (ADR-008).
- O login aceita **usuário ou e-mail** (`usuarios.email`, único, opcional para as contas fixas).
- As contas de teste `admin`, `qateste1` e `qateste2` continuam no QA local e em produção, sem vínculo com nome de responsável.

## Consequências

- Não há confirmação do e-mail: quem conhece o link pode cadastrar qualquer endereço `@auditeste.com.br`. Para o protótipo é aceitável; antes do uso amplo, substituir pelo Microsoft Entra (SSO) ou acrescentar confirmação por e-mail, com novo ADR.
- O 409 revela que um usuário ou e-mail já tem conta. Aceito pela simplicidade; o login continua com a mesma mensagem para usuário inexistente e senha errada.
- Recuperação de senha por e-mail entra no ADR-007.
- Após 5 falhas de login, a tela oferece redefinição de senha (ADR-007).
- Promover alguém a administrador continua fora da tela.
