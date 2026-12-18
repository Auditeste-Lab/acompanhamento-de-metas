# Regras de negócio

Valem para as duas telas. Implementação de referência: `shared/core.js` (funções `modelo`, `somavel`, `podeMeta`, `podeAcao`).

## Conceitos

- **Meta**: resultado esperado de uma área para 2027 (ex.: "Pipeline originado por Marketing · R$ 3 milhões"). Catálogo fixo em `dados/metas.json`.
- **Ação**: o que será feito para atingir a meta, em um **período** (`T1`, `T2`, `T3`, `T4` ou `Ano` = contínua o ano todo). Pode ter meta própria do período (`alvo`). Catálogo inicial em `dados/acoes.json`; usuários podem criar novas.
- **Check-in**: registro de andamento feito por uma pessoa em uma meta ou ação. Nunca é editado nem apagado: cada novo check-in se soma ao histórico, e o **mais recente** define a situação atual.
- **Vínculo**: liga o usuário logado a um nome da lista de responsáveis ("Quem é você?").

## Períodos

| Código | Nome | Fim do período |
|---|---|---|
| T1 | 1º trimestre (jan–mar) | 31/03/2027 |
| T2 | 2º trimestre (abr–jun) | 30/06/2027 |
| T3 | 3º trimestre (jul–set) | 30/09/2027 |
| T4 | 4º trimestre (out–dez) | 31/12/2027 |
| Ano | Ano todo / ações contínuas | 31/12/2027 |

- **Trimestre atual**: em 2027, o trimestre da data de hoje recebe o selo "atual". Fora de 2027, nenhum recebe, e a Minha área abre no 1º trimestre.
- **Prazo vencido**: uma meta não concluída cujo prazo já passou mostra o selo "Prazo vencido".

## Status

`Não iniciado` · `Em andamento` · `Concluído` · `Atrasado` (cores na tabela de tokens do README).

- **Status atual de uma meta ou ação** = status do check-in mais recente dela. Sem check-in, vale o status inicial do catálogo (`status_pe` nas metas, `status` nas ações).

## Valor realizado

### Metas de valor (somáveis)

Uma meta é **somável** quando tem `alvo` numérico, `direcao` diferente de `min` e `unidade` igual a `R$` ou vazia (quantidade). Exemplos: pipeline, contratos, MQLs, propostas, alocações.

- **Toda ação** de uma meta somável tem o campo "Valor realizado nesta ação" no check-in, mesmo sem `alvo` próprio.
- **Realizado da meta** = soma do realizado atual (último check-in) de **todas as ações** dela. Se nenhuma ação tiver valor ainda, usa o realizado do último check-in da própria meta (se houver).
- Quando a meta somável tem ações, o check-in **da meta** não pede valor (só status e textos), para não contar duas vezes.
- Exemplo: Marketing registra MQLs no 1º tri = 40 → meta anual de MQLs mostra "40 / 240 · 17%".

### Metas não somáveis

Percentuais (EBITDA, margem, renovação, turnover), cobertura de pipeline (`x`) e prazos em dias úteis. O valor é registrado direto no check-in da meta.

- `direcao: "min"` (quanto menor, melhor; ex.: turnover, fechamento até o 10º dia útil).

## Percentuais (avanço)

Todos arredondados para inteiro e limitados entre 0% e 100%.

**Avanço de uma ação**
- Concluída → 100%
- Com `alvo` e realizado → realizado ÷ alvo
- Demais casos → 0%

**Avanço de uma meta**
1. Concluída → 100%
2. Com `alvo` e realizado → realizado ÷ alvo; se `direcao = min`: 100% quando realizado ≤ alvo, senão alvo ÷ realizado
3. Sem valor, com plano de ação → ações concluídas ÷ total de ações
4. Demais casos → 0%

**% do ano** = média do avanço das metas consideradas.
**% do trimestre** = média do avanço das ações daquele trimestre.

| Onde | Metas / ações consideradas |
|---|---|
| Visão geral | Todas |
| Minha área | Só as do usuário (ver "Minhas metas" abaixo) |
| Cartão de área | As da área |

## Minhas metas

Uma meta é do usuário quando o nome vinculado aparece no `responsavel` da meta **ou** no `responsavel` de alguma ação dela. Uma ação é do usuário quando ele é responsável pela meta ou pela ação.

**Leitura de nomes** (`separa` e `canon` em `core.js`): o campo `responsavel` pode ter várias pessoas, separadas por " e ", " · ", "," ou "/". Apelidos são unificados ao nome completo quando há um único nome completo correspondente (ex.: "Lucas" → "Lucas Carvalho").

## Permissões

| Perfil | Pode |
|---|---|
| Visitante sem login | Nada (pede login) |
| Contribuidor | Ver tudo; registrar check-in **só nas próprias metas e ações**; criar ações nas próprias metas; escolher o próprio nome |
| Administrador (gestor) | Tudo do contribuidor, em **qualquer** meta; corrigir o vínculo de outra pessoa |

- Em metas que não são suas, o contribuidor vê o botão "Histórico" (leitura) no lugar de "Registrar".
- No protótipo, a restrição "só as próprias metas" é aplicada na interface. **No backend real, valide também no servidor**: comparar o nome vinculado ao usuário com o responsável da meta ou ação.
- O nome do autor fica gravado em cada check-in (`nome`) e o identificador em `por`.

## Primeiro acesso

1. Usuário logado sem vínculo → abre automaticamente o diálogo "Quem é você?" com a lista de responsáveis.
2. "Agora não" adia a pergunta (fica guardado no navegador); o botão do topo permite escolher depois.
3. Escolhido o nome, a Minha área passa a mostrar as metas dele.
