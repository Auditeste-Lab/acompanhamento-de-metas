# Modelo de dados

Quatro entidades. **Metas** e **ações iniciais** são catálogo (vêm do Planejamento Estratégico e mudam pouco). **Ações criadas pelo time**, **check-ins** e **vínculos** são gravados pelos usuários.

## Meta (`metas.json`, 101 registros)

| Campo | Tipo | Exemplo | Observação |
|---|---|---|---|
| `id` | texto | `E02` | Identificador estável |
| `ordem` | número | `26` | Ordem de exibição |
| `area` | texto | `Marketing` | Agrupamento principal |
| `sub` | texto | `Geração de demanda` | Subgrupo (no Comercial e Delivery, o nome da pessoa) |
| `responsavel` | texto | `Laura Ramos e Leandro Parreira` | Uma ou mais pessoas (ver regras de leitura de nomes) |
| `indicador` | texto | `MQLs` | Nome curto da meta |
| `meta` | texto | `240` | Meta como escrita no documento |
| `alvo` | número? | `240` | Valor numérico, quando existe |
| `unidade` | texto? | `R$`, `%`, `x`, `º dia útil` | Vazio = quantidade |
| `direcao` | `max` \| `min`? | `max` | `min` = quanto menor, melhor |
| `ciclo` | texto | `Anual`, `Marco`, `Trimestral`, `Mensal`, `Semanal`, `Contínuo` | Como a meta é acompanhada |
| `prazo` | `T1`–`T4` \| `Ano` | `Ano` | Quando a meta vence |
| `status_pe` | status | `Em andamento` | Status inicial (antes de qualquer check-in) |
| `detalhe` | texto? | | Contexto adicional |
| `fonte` | texto | | Documento de origem |

## Ação (`acoes.json`, 145 registros iniciais)

| Campo | Tipo | Exemplo | Observação |
|---|---|---|---|
| `id` | texto | `E02-T1` | Catálogo: `{meta}-{período}`; criadas pelo time: id gerado |
| `meta_id` | texto | `E02` | |
| `periodo` | `T1`–`T4` \| `Ano` | `T1` | `Ano` = contínua |
| `acao` | texto | `Testes de campanha por serviço…` | O que será feito |
| `alvo` | número? | `60` | Meta do período |
| `unidade` | texto? | `R$` | Herdada da meta quando vazia |
| `responsavel` | texto? | | Quando vazio, vale o da meta |
| `status` | status | `Em andamento` | Status inicial |
| `ordem` | número | | Ordem dentro da meta |
| `por`, `em` | texto | | Só nas criadas pelo time: autor e data |

## Check-in (gravado pelo time; só inclusão, nunca edição)

| Campo | Tipo | Exemplo |
|---|---|---|
| `id` | texto | gerado |
| `ref` | texto | `a:E02-T1` (ação) ou `m:E02` (meta) |
| `tipo` | `a` \| `m` | |
| `meta_id` | texto | `E02` |
| `status` | status | `Em andamento` |
| `realizado` | número? | `40` (valor cheio: R$ 500 mil = `500000`) |
| `feito` | texto | O que foi feito |
| `proximo` | texto | Próximo passo |
| `impedimentos` | texto | Opcional |
| `por` | texto | id do usuário |
| `nome` | texto | Nome vinculado no momento do registro |
| `em` | data-hora ISO 8601 (UTC) | `2027-02-03T14:00:00Z` |

A situação atual de uma meta ou ação = check-in mais recente com aquele `ref`.

## Vínculo (usuário → responsável)

| Campo | Tipo | Observação |
|---|---|---|
| `id` | texto | **= id do usuário** (um vínculo por pessoa) |
| `nome` | texto | Um nome da lista de responsáveis |
| `em` | data-hora | |

## API sugerida

O protótipo usa a interface abaixo (`window.PM_API`). O backend pode ser REST, GraphQL ou tempo real; o importante é cobrir estas operações.

| Operação | Protótipo | Sugestão REST |
|---|---|---|
| Usuário logado e perfil | `user()` → `{id, isAdmin}` | `GET /me` |
| Listar e acompanhar vínculos | `subscribe('vinculos', cb)` | `GET /vinculos` |
| Gravar o próprio vínculo | `set('vinculos', id, row)` | `PUT /vinculos/{meuId}` (admin pode qualquer id) |
| Listar check-ins | `subscribe('checkins', cb)` | `GET /checkins` (ou `?ref=`) |
| Novo check-in | `add('checkins', row)` | `POST /checkins` |
| Listar ações criadas pelo time | `subscribe('acoes', cb)` | `GET /acoes` |
| Nova ação | `add('acoes', row)` | `POST /acoes` |

Validações recomendadas no servidor:
- `por` = usuário autenticado; `em` = hora do servidor.
- Contribuidor só grava check-in ou ação em meta/ação em que é responsável (via vínculo). Admin grava em qualquer uma.
- Contribuidor só grava o próprio vínculo.
- Check-ins não podem ser alterados nem excluídos (histórico auditável).
- `status` ∈ {Não iniciado, Em andamento, Concluído, Atrasado}; `periodo` ∈ {T1, T2, T3, T4, Ano}.

"Tempo real" (`subscribe`) é desejável — os números mudam assim que alguém registra —, mas atualização a cada carregamento de tela também atende.
