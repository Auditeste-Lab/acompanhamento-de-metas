# Tela 1 · Minha área

**Prioridade: desenvolver primeiro.**

Espaço pessoal de cada colaborador. Responde a três perguntas: *como estou no ano e no trimestre?*, *o que tenho para fazer agora?* e *como registro o que fiz?*

- Protótipo: `index.html` + `minha-area.js` (+ `../shared/`)
- Regras de cálculo e permissão: `../REGRAS-DE-NEGOCIO.md`
- Capturas: `prints/`

## Estrutura

### 1. Barra superior (fixa)
- Logotipo Auditeste.
- Seletor de telas em formato de abas: **Visão geral** | **Minha área** (ativa).
- Botão do usuário: círculo com as iniciais e o primeiro nome. Administradores mostram "· Admin". Ao clicar, abre "Quem é você?" para trocar o vínculo.
- Avisos de confirmação (toast) aparecem logo abaixo da barra, à direita, por cerca de 3 s.

### 2. Cabeçalho pessoal (fundo azul-marinho)
- Linha de apoio "MINHA ÁREA" e título "Olá, {primeiro nome}" (nome em verde).
- **Cartão "Meu ano"** (verde, destaque): % do ano, barra de progresso, "Avanço médio de N metas". Ao clicar, rola até "Minhas metas".
- **4 cartões de trimestre**: nome, % do trimestre, barra, "X de Y ações · jan–mar". O trimestre atual recebe o selo "atual".
  - Os cartões são **selecionáveis**: o selecionado fica com borda verde e define o trimestre mostrado na lista de tarefas abaixo. O padrão é o trimestre atual (ou o 1º).

### 3. Lista de tarefas do trimestre (fundo claro)
- Título "No {trimestre} · {meses}" e, à direita, "X de Y concluídas".
- Uma linha por ação do usuário no trimestre selecionado:
  - Ponto colorido com o status.
  - Texto da ação em destaque.
  - Abaixo, em cinza: nome da meta e, se houver valor, "{realizado} de {alvo}" ou "realizado: {valor}".
  - À direita: status e o link "Registrar →".
  - A linha inteira abre o **check-in da ação**.
- Sem ações no trimestre: mensagem "Nenhuma ação prevista para este trimestre."

### 4. Ao longo do ano
- Mesma lista, com as ações contínuas (`periodo = Ano`). Só aparece se houver alguma.

### 5. Minhas metas
- Grade de cartões (3 colunas no desktop, 1 no celular). Cada cartão traz:
  - Área (rótulo verde), nome da meta e "Meta: {meta} · {prazo}".
  - Status e % de avanço, com barra (vermelha se atrasada).
  - "Realizado: {valor} de {alvo}" (com "(soma das ações)" nas metas somáveis) ou "X de Y ações concluídas".
  - Último check-in (data e texto de "o que foi feito"), se houver.
  - Botão primário **Registrar andamento** (check-in da meta) e link **+ Ação no plano**.

### 6. Meus últimos registros
- Os 6 check-ins mais recentes feitos pelo usuário: iniciais, nome, data e hora, status, título da meta ou ação e os textos preenchidos.
- Vazio: "Você ainda não registrou nenhum check-in. Clique em uma ação acima para começar."

## Diálogos (compartilhados com a Visão geral)

### Check-in (meta ou ação)
| Campo | Regra |
|---|---|
| Cabeçalho | Área e período · título da ação ou meta · linha de contexto (meta, prazo, responsável) |
| Status | Lista com os 4 status; vem preenchido com o status atual |
| Valor realizado | Só aparece quando há valor a registrar (ver regras). Rótulo "Valor realizado nesta ação" ou "Realizado até agora", com a dica da meta ("meta: R$ 750 mil") ou "soma na meta de R$ 3 mi". Aceita vírgula decimal. **Valor cheio**: R$ 500 mil = 500000 |
| O que foi feito | Texto (até 800 caracteres) |
| Próximo passo | Texto (até 600) |
| Impedimentos | Texto opcional (até 600) |
| Histórico | Lista dos check-ins anteriores daquela meta ou ação, do mais novo ao mais antigo |

- Sem permissão: os campos e o botão Salvar somem e aparece o aviso "Você pode ver o histórico, mas só o responsável por esta meta registra o andamento."
- Salvar cria um **novo** check-in; o diálogo fecha e aparece o toast "Check-in salvo e visível para o time."
- Erro ao salvar: mensagem no próprio diálogo, sem fechar.

### Nova ação
- Período (1º a 4º trimestre ou Ano todo; padrão = trimestre selecionado), meta do período (opcional) e "O que será feito" (obrigatório, até 400 caracteres).
- Só para quem pode editar a meta. Toast: "Ação adicionada ao plano."

### Quem é você?
- Lista de responsáveis em ordem alfabética. "Confirmar" grava o vínculo; "Agora não" adia.

## Estados

| Situação | Comportamento |
|---|---|
| Sem login | Título "Minha área", cartões vazios e mensagem para entrar com a conta |
| Logado sem vínculo | Mensagem e botão "Escolher meu nome"; o diálogo abre sozinho na primeira visita |
| Vínculo sem metas | "Nenhuma meta tem você como responsável. Confira o nome escolhido no botão do topo." |
| Carregando | O catálogo já aparece; os registros chegam em seguida |
| Atualização em tempo real | Check-ins de outras pessoas atualizam os números sem recarregar |

## Responsivo
- ≤ 900px: cartão do ano ocupa a linha inteira; trimestres em 2 colunas.
- ≤ 620px: tarefas quebram em 2 linhas (status e "Registrar" abaixo do texto); diálogos com campos empilhados; o botão do usuário mostra só as iniciais.

## Critérios de aceite
1. Usuário vinculado vê só as suas metas e ações (pelo responsável da meta ou da ação).
2. % do ano e de cada trimestre batem com as regras do documento de regras de negócio.
3. Clicar num trimestre troca a lista de tarefas sem recarregar a página.
4. Registrar um valor numa ação de meta somável atualiza o realizado e o % da meta, do trimestre e do ano.
5. Um check-in salvo aparece no histórico do diálogo e em "Meus últimos registros".
6. Contribuidor não consegue registrar em meta de outra pessoa (validar também no servidor).
7. Primeiro acesso pede o nome; o vínculo vale nas próximas visitas e em outros dispositivos.
8. Funciona em 390px de largura sem rolagem horizontal.
