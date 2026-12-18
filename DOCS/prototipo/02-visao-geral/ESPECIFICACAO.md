# Tela 2 · Visão geral

**Prioridade: desenvolver depois da Minha área.** Usa os mesmos dados, regras e diálogos.

Painel da empresa: avanço consolidado, por área e por meta, com o plano de cada trimestre e as atualizações do time.

- Protótipo: `index.html` + `visao-geral.js` (+ `../shared/`)
- Regras: `../REGRAS-DE-NEGOCIO.md`
- Capturas: `prints/`

## Estrutura

### 1. Barra superior
Igual à Minha área, com a aba **Visão geral** ativa.

### 2. Cabeçalho (fundo azul-marinho)
- "VISÃO GERAL · PLANEJAMENTO ESTRATÉGICO 2027" e o título "Acompanhamento de metas".
- **Cartão "Ano 2027"** (verde): % médio de todas as metas. Ao clicar, rola até a matriz de metas.
- **4 cartões de trimestre**: % médio das ações do trimestre e "X de Y ações". Ao clicar, abre a aba "Plano por trimestre" naquele trimestre.
- **Etiquetas de status**: contagem de metas concluídas, em andamento, atrasadas e não iniciadas. Ao clicar, filtra a matriz por aquele status.

### 3. Avanço das áreas
- Um cartão por área (3 colunas): nome, % no ano com barra, % de cada trimestre (mini barras) e responsáveis (até 3 nomes + "e mais N").
- Ao clicar, filtra a matriz pela área.

### 4. Todas as metas
**Abas**
- **Metas do ano**: tabela agrupada por área e subárea.
- **Plano por trimestre**: ações de um período.

**Filtros** (valem para as duas abas): Área, Responsável, Prazo (só na aba "Metas do ano"), Status e Busca livre (meta, ação ou pessoa). "Limpar" fica desativado sem filtro ativo.

**Aba "Metas do ano"**
- Contagem ("Mostrando X de 101 metas") e os links "Recolher grupos" e "Expandir grupos".
- Linha de grupo (área · subárea) recolhível, com a quantidade de metas.
- Colunas:
  - **Meta**: nome, selo "minha" quando é do usuário, e "Meta: …".
  - **Responsável**
  - **Ciclo · prazo**: etiquetas, mais "Prazo vencido" quando for o caso.
  - **Avanço**: "realizado / alvo" ou "X/Y ações", %, e barra.
  - **Status**
  - **Ações**: "Registrar" (ou "Histórico" sem permissão) e o botão "Plano · N".
- "Plano · N" expande uma linha com 5 colunas (1º a 4º trimestre e Ano todo), com os cartões de ação de cada período. A coluna do trimestre atual fica destacada. Cada cartão abre o check-in da ação. Quem pode editar a meta vê "+ Adicionar ação" (ou "+ Criar plano" se não houver ações).

**Aba "Plano por trimestre"**
- 5 botões de período (1º a 4º trimestre e Ano todo), cada um com % e "X de Y ações concluídas".
- Ações do período agrupadas por área, em cartões com: nome da meta, ação, status, valor (se houver), responsável e o último comentário.

### 5. Últimas atualizações
- Os 12 check-ins mais recentes do time: iniciais, autor, data e hora, status, título e textos (o que foi feito, próximo passo, impedimentos).

### 6. Rodapé
- Fontes dos dados e a explicação curta de como o % do ano e do trimestre é calculado.

## Responsivo
- ≤ 900px: áreas em 2 colunas; filtros em 3; plano da meta em 2 colunas.
- ≤ 620px: a tabela vira lista de blocos (sem cabeçalho); áreas e plano em 1 coluna; filtros em 2.

## Critérios de aceite
1. % do ano, dos trimestres e das áreas seguem as regras de negócio e se atualizam com novos check-ins.
2. Filtros combinam entre si e valem nas duas abas.
3. Clicar em trimestre, status ou área leva à matriz já filtrada ou posicionada.
4. Permissões iguais às da Minha área ("Registrar" × "Histórico").
5. A tabela de 101 metas continua fluida com os grupos abertos.
