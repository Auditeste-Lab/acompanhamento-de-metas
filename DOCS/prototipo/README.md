# Acompanhamento de metas 2027 · Auditeste

Material de handoff para desenvolvimento. Este pacote traz um **protótipo funcional** (HTML, CSS e JavaScript puro, sem framework) e a especificação de duas telas que serão desenvolvidas separadamente:

| Ordem | Tela | Pasta | Para quem |
|---|---|---|---|
| **1º** | **Minha área** | `01-minha-area/` | Cada colaborador: vê as próprias metas e registra o andamento |
| 2º | Visão geral | `02-visao-geral/` | Toda a empresa: avanço consolidado, áreas, matriz de metas e atualizações |

**Comece pela Minha área.** Ela concentra o fluxo principal (registrar check-in) e é a que o time usa no dia a dia. A Visão geral lê os mesmos dados e pode vir depois.

## Como rodar o protótipo

O protótipo funciona sem backend: um adaptador de teste (`shared/api-mock.js`) guarda os dados no `localStorage` do navegador.

```bash
cd pacote
npx serve .          # ou: python3 -m http.server 8000
```

Abra `01-minha-area/index.html` ou `02-visao-geral/index.html` pelo servidor local (não direto pelo arquivo, para o `localStorage` funcionar igual nas duas telas).

Parâmetros de URL para simular usuários:

| URL | Simula |
|---|---|
| `?usuario=u-leandro` (padrão) | Leandro Parreira, administrador |
| `?usuario=u-amanda` | Amanda Man, contribuidora |
| `?usuario=u-novo` | Primeiro acesso (ainda não escolheu o nome) |
| `?admin=0` ou `?admin=1` | Força o perfil |
| `?limpar=1` | Apaga os dados de teste e recria os exemplos |

## Estrutura

```
pacote/
├── README.md                     este arquivo
├── REGRAS-DE-NEGOCIO.md          cálculos de %, soma de valores, status, permissões
├── 01-minha-area/
│   ├── ESPECIFICACAO.md          layout, componentes, estados, interações, critérios de aceite
│   ├── index.html                protótipo da tela
│   ├── minha-area.js             lógica específica da tela
│   └── prints/                   capturas desktop e mobile
├── 02-visao-geral/
│   ├── ESPECIFICACAO.md
│   ├── index.html
│   ├── visao-geral.js
│   └── prints/
├── shared/                       código comum às duas telas
│   ├── core.js                   regras de negócio, modelo, diálogos (check-in, nova ação, quem é você)
│   ├── dados.js                  metas e ações iniciais (mesmo conteúdo de dados/*.json)
│   ├── api-mock.js               adaptador local de testes (localStorage) — interface da API
│   ├── api-claude.js             referência: adaptador do protótipo hospedado
│   ├── estilo.css                componentes e layout
│   └── marca.css                 fonte Alliance No.1 (subconjunto) e logotipo
└── dados/
    ├── MODELO-DE-DADOS.md        entidades, campos e API sugerida
    ├── metas.json                101 metas do PE 2027
    ├── acoes.json                145 ações do plano por trimestre
    ├── exemplo-checkins.json
    └── exemplo-vinculos.json
```

## Arquitetura do protótipo

- `dados.js` carrega o catálogo fixo (metas e ações do Planejamento Estratégico).
- `api-*.js` expõe `window.PM_API` com 4 métodos (`user`, `subscribe`, `add`, `set`). **Para integrar ao backend real, basta escrever um novo adaptador com a mesma interface** — o restante do código não muda.
- `core.js` junta catálogo + registros do time, calcula status e percentuais (`modelo()`), controla permissões e os diálogos.
- `minha-area.js` e `visao-geral.js` só desenham a tela.

O protótipo é uma referência de comportamento e visual. A stack final fica a critério do time de desenvolvimento.

## Identidade visual

Baseada na landing page de alocação de profissionais da Auditeste.

| Token | Valor | Uso |
|---|---|---|
| `--navy` | `#051f2c` | Fundo principal |
| `--navy-b` | `#083045` | Títulos em fundo claro, degradês |
| `--card` | `#0a2c3e` | Cartões e campos em fundo escuro |
| `--green` | `#78B82B` | Cor da marca, destaques, botão primário |
| `--green-d` | `#4f8a16` | Verde em fundo claro |
| `--off` | `#F5F5F5` | Faixas claras |
| `--blue` | `#5bc0eb` | Status "Em andamento" |
| `--red` | `#ff8a7a` | Status "Atrasado" |
| `--gray` | `#b8c4ca` | Status "Não iniciado" |

- **Fonte:** Alliance No.1 (regular 300–550, bold 600–850). O `marca.css` traz só um subconjunto latino embutido para o protótipo; **use os arquivos oficiais da fonte da marca** no produto final.
- **Logotipo:** embutido em `marca.css` (classe `.pm-logo`). Use o arquivo oficial em alta resolução.
- Responsivo: quebras em 900px e 620px; testado em 1280px e 390px.

## Origem do conteúdo

- Planejamento Estratégico 2027 (apresentação completa e versão revisada de ADM e RH)
- Planejamento Estratégico 2027 · Marketing (versão de 11/12/2026, com metas do 1º trimestre)
- Governança 2027 · Convenção de Líderes (08/12/2026)
