# Changelog

Todas as mudanças relevantes do **Acompanhamento de Metas** são documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## Política

- **Todo commit** deve atualizar este arquivo (seção `[Unreleased]`).
- Categorias: `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`.

## [Unreleased]

### Changed

- Primeiro acesso: **Criar meu acesso** pede só e-mail e senha; o usuário nasce em **Quem é você?**, no mesmo formato das contas já criadas (ADR-008)
- Colaborador que remove a própria meta informa o motivo, só com letras (ADR-008)
- Documentação atualizada: 17 contas dos colaboradores, primeiro acesso, contas de teste no QA local e em produção, e 8c/8d validados em produção
- Na subida, as contas de teste `admin`, `qateste1` e `qateste2` perdem qualquer vínculo com nome de responsável
- O nome em "Quem é você?" só pode ser confirmado uma vez; dois usuários não podem ter o mesmo nome (ADR-007)
- Contas dos colaboradores passam a ter e-mail `{login}@auditeste.com.br` para redefinição de senha

### Added

- Campo **Colaborador da área dependente**, abaixo de **Qual a dependência** (ADR-008)
- Troca de senha no diálogo do usuário, com o aviso "Senha alterada"
- Após 5 tentativas falhas de login, opção "Redefinir senha" com link enviado ao e-mail Auditeste
- Contas de login para os 17 colaboradores do PE, já vinculadas ao próprio nome (ADR-006)
- Tela de login no modelo do Welcome, com mostrar e ocultar senha e entrada por usuário ou e-mail
- Primeiro acesso: o colaborador cria o próprio acesso com e-mail `@auditeste.com.br`, usuário, senha e confirmação da senha (as duas precisam ser iguais), e em seguida escolhe o nome dele na lista de responsáveis (ADR-005)
- Contribuidor inclui, edita e remove as próprias metas (ADR-003); não pode tirar o próprio nome do responsável
- Histórico de cada meta: inclusão, edição e remoção guardam os valores anteriores e os novos, com quem alterou e quando
- Bloco "Histórico da meta" ao abrir uma meta, com "Valor numérico: era R$ 750 mil, virou R$ 800 mil" e o mesmo para textos
- Minha área: "+ Nova meta", "Editar meta" nos cartões e a lista "Metas removidas" com o histórico de cada uma
- Visão geral: "+ Nova meta" também para o contribuidor
- Campo "Como sua meta será realizada", editável pelo responsável e pelo administrador, visível no cartão da meta e no registro (ADR-004)
- Dependência de outras áreas: a meta indica de quais áreas depende e, ao lado, qual a dependência, em destaque na Minha área, na Visão geral e no registro
- Seletor de áreas com filtro e escolha de mais de uma área, no diálogo da meta e no registro (inclusive nas metas já estipuladas no PE, pelo "+ Depende de outra área")
- Valor realizado em R$ com máscara de real e centavos (ex.: R$ 350.750,50) no registro e na correção do registro
- Histórico das ações do plano: inclusão, edição e remoção guardam os valores anteriores; o registro de uma ação mostra o "Histórico da ação" e o histórico da meta inclui as alterações das ações dela

- Login com usuário e senha e três contas: Administrador, QATeste 1 e QATeste 2
- Visão geral e Minha área com os dados do banco: 101 metas e 145 ações do PE 2027, atualizadas a cada 20 segundos
- Check-in, nova ação e "Quem é você?" gravados no servidor, com autor e hora definidos pelo servidor
- Contribuidor registra e cria ações só nas próprias metas, e remove as ações que ele mesmo criou
- Administrador inclui, edita e remove metas e ações e remove registros do histórico
- Remoções guardam quem removeu e quando; o item some da tela, mas fica no banco
- Administrador corrige um registro do histórico pela tela "Corrigir registro"; autor e data do registro continuam os originais
- Cada correção guarda o valor anterior e o novo; no histórico, "Corrigido · ver o que mudou" mostra, por exemplo, "Realizado: era R$ 300 mil, virou R$ 350 mil", com quem corrigiu e quando
- Testes de permissão no servidor, incluindo os casos negativos
- Configuração de deploy no Railway com healthcheck em `/saude`; aplicação publicada no workspace Governança com Postgres
- Documentação inicial em `DOCS/`: ponto de partida, roadmap e decisões de stack, login e permissões
- `DOCS/CONTEXTO.md`: estado atual do projeto em uma página, para retomar em uma nova sessão
- Decisão de acesso para o protótipo: três contas fixas (Administrador, QATeste 1, QATeste 2); o Administrador inclui, edita e remove tudo
- Protótipo de handoff movido para `DOCS/prototipo/`
- Regras do projeto para o Cursor em `.cursor/rules/`

### Fixed

- Correção parcial de um registro não apaga mais os campos que não foram enviados (antes, corrigir só o texto zerava o valor realizado)
