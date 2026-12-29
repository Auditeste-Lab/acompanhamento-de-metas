# ADR-006 — Contas fixas dos colaboradores

- **Status:** Accepted
- **Data:** 2026-12-28
- **Altera:** ADR-002 e ADR-005 (além das três contas de teste e do primeiro acesso)

## Contexto

O painel já tem os responsáveis das metas, mas só existiam as contas de teste `admin`, `qateste1` e `qateste2`. Cada colaborador precisa entrar com o próprio login, já ligado ao nome e às metas dele. Ainda não há e-mail de todos para o primeiro acesso.

## Decisão

- Na subida, a aplicação cria uma conta de **contribuidor** para cada responsável do catálogo, exceto `Governança Técnica` e `Analista de RH Pleno (a contratar)`.
- Login: nome em minúsculas, sem acento, com ponto (`laura.ramos`).
- Senha inicial: último nome + quantidade de letras do nome completo (`frade14`). Sem sobrenome, usa o próprio nome (`bruna5`). A senha continua gravada com argon2.
- A conta nasce sem e-mail e já vinculada ao nome canônico do responsável. A área vem das metas desse nome; não há campo de área no usuário.
- Contas já existentes com o mesmo login não têm a senha redefinida na subida. O vínculo com o nome é reaplicado.
- As contas de teste `admin`, `qateste1` e `qateste2` continuam no QA local e em produção, só para teste e sem vínculo com nome. O primeiro acesso (ADR-005) continua disponível.

## Consequências

- A senha inicial é previsível. Serve para o protótipo; antes do uso amplo, trocar por convite, e-mail ou Microsoft Entra, com novo ADR.
- Recuperação de senha por e-mail Auditeste entra no ADR-007.
- Cada nome fica com um único usuário (ADR-007); as contas semeadas já nascem com o nome certo.
