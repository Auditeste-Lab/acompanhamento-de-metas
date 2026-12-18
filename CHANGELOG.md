# Changelog

Todas as mudanças relevantes do **Acompanhamento de Metas** são documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## Política

- **Todo commit** deve atualizar este arquivo (seção `[Unreleased]`).
- Categorias: `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`.

## [Unreleased]

### Added

- Login com usuário e senha e três contas: Administrador, QATeste 1 e QATeste 2
- Visão geral e Minha área com os dados do banco: 101 metas e 145 ações do PE 2027, atualizadas a cada 20 segundos
- Check-in, nova ação e "Quem é você?" gravados no servidor, com autor e hora definidos pelo servidor
- Contribuidor registra e cria ações só nas próprias metas, e remove as ações que ele mesmo criou
- Administrador inclui, edita e remove metas e ações e remove registros do histórico
- Remoções guardam quem removeu e quando; o item some da tela, mas fica no banco
- Testes de permissão no servidor, incluindo os casos negativos
- Configuração de deploy no Railway com healthcheck em `/saude`; aplicação publicada no workspace Governança com Postgres
- Documentação inicial em `DOCS/`: ponto de partida, roadmap e decisões de stack, login e permissões
- Decisão de acesso para o protótipo: três contas fixas (Administrador, QATeste 1, QATeste 2); o Administrador inclui, edita e remove tudo
- Protótipo de handoff movido para `DOCS/prototipo/`
- Regras do projeto para o Cursor em `.cursor/rules/`
