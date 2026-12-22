/* Tela 2 · Visão geral: avanço da empresa (ano e trimestres), status, áreas, matriz de metas (metas do ano e plano por trimestre) e atualizações do time. */
(() => {
'use strict';
const {S, $, $$, el, btn, bar, st, fmt, quando, iniciais, media, COR, PER, PER_NOME, PER_CURTO, PER_SUB, AGORA,
  separa, canon, temPessoa, PESSOAS, podeMeta, podeAcao, nomeDe, progCards, rotuloRef, blocoTexto, itemFeed,
  render, aviso, abrirQuem, abrirCheckin, abrirNovaAcao} = window.PM;
let M;
const irPara = (id) => { const s = document.getElementById(id); if (s) s.scrollIntoView({behavior: 'smooth', block: 'start'}); };
const renderHero = () => {
  progCards('#prog-ano', '#prog-tri', M.metas, M.acoes, 'Ano 2027', () => { setVista('ano'); irPara('metas'); }, (p) => { S.tri = p; setVista('tri'); irPara('metas'); });
  const cont = (s) => M.metas.filter((m) => m.status === s).length;
  $('#chips').replaceChildren(...[['Concluído', 'concluídas'], ['Em andamento', 'em andamento'], ['Atrasado', 'atrasadas'], ['Não iniciado', 'não iniciadas']].map(([s, r]) => {
    const n = cont(s), b = btn('', null, () => { S.f.status = s; aplicarFiltros(); setVista('ano'); irPara('metas'); });
    b.style.setProperty('--c', COR[s]); b.append(el('b', null, String(n)), ' ' + (n === 1 ? r.replace(/s$/, '') : r));
    return b;
  }));
};

// ---------- áreas ----------
const respArea = (ms) => {
  const nomes = [...new Set(ms.flatMap((m) => separa(m.responsavel).map(canon)))];
  return nomes.length > 3 ? nomes.slice(0, 3).join(' · ') + ` e mais ${nomes.length - 3}` : nomes.join(' · ');
};
const renderAreas = () => {
  const areas = [...new Set(M.metas.map((m) => m.area))];
  $('#areas').replaceChildren(...areas.map((area) => {
    const ms = M.metas.filter((m) => m.area === area), v = media(ms.map((m) => m.av));
    const c = btn('ac', null, () => { S.f.area = area; aplicarFiltros(); setVista('ano'); irPara('metas'); });
    const row = el('div', 'row'); const pct = el('span', 'pct', v + '%'); pct.append(el('small', null, 'no ano')); row.append(el('h3', null, area), pct);
    const qs = el('div', 'qs');
    ['T1', 'T2', 'T3', 'T4'].forEach((p) => {
      const l = M.acoes.filter((a) => a.meta.area === area && a.periodo === p), x = media(l.map((a) => a.av));
      const s = el('span'); s.append(el('small', null, PER_CURTO[p]), el('b', null, l.length ? x + '%' : '—'), bar(l.length ? x : 0)); qs.append(s);
    });
    c.append(row, bar(v), qs, el('span', 'who', respArea(ms)));
    return c;
  }));
};

// ---------- filtros ----------
const filtraMeta = (m) => { const f = S.f, q = f.busca.trim().toLowerCase();
  return (!f.area || m.area === f.area) && (!f.resp || temPessoa(m.responsavel, f.resp)) && (!f.prazo || m.prazo === f.prazo) && (!f.status || m.status === f.status)
    && (!q || (m.indicador + ' ' + m.meta + ' ' + m.responsavel + ' ' + (m.sub || '')).toLowerCase().includes(q)); };
const filtraAcao = (a) => { const f = S.f, q = f.busca.trim().toLowerCase();
  return (!f.area || a.meta.area === f.area) && (!f.resp || temPessoa(a.responsavel + ' · ' + a.meta.responsavel, f.resp)) && (!f.status || a.status === f.status)
    && (!q || (a.acao + ' ' + a.meta.indicador + ' ' + a.responsavel).toLowerCase().includes(q)); };
const montarFiltros = () => {
  const areas = [...new Set(window.PM_METAS.map((m) => m.area))];
  $('#f-area').replaceChildren(new Option('Todas', ''), ...areas.map((a) => new Option(a, a)));
  $('#f-resp').replaceChildren(new Option('Todos', ''), ...PESSOAS.map((p) => new Option(p, p)));
  [['#f-area', 'area'], ['#f-resp', 'resp'], ['#f-prazo', 'prazo'], ['#f-status', 'status']].forEach(([s, k]) => $(s).addEventListener('change', (e) => { S.f[k] = e.target.value; aplicarFiltros(); }));
  $('#f-busca').addEventListener('input', (e) => { S.f.busca = e.target.value; aplicarFiltros(true); });
  $('#f-limpar').addEventListener('click', () => { S.f = {area: '', resp: '', prazo: '', status: '', busca: ''}; aplicarFiltros(); });
};
const aplicarFiltros = (digitando) => {
  const f = S.f;
  $('#f-area').value = f.area; $('#f-resp').value = f.resp; $('#f-prazo').value = f.prazo; $('#f-status').value = f.status;
  if (!digitando) $('#f-busca').value = f.busca;
  $('#f-limpar').disabled = !(f.area || f.resp || f.prazo || f.status || f.busca.trim());
  renderTabela(); renderTri();
};
const setVista = (v) => {
  S.vista = v;
  $$('.tab').forEach((t) => { const on = t.dataset.vista === v; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
  $('#vista-ano').hidden = v !== 'ano'; $('#vista-tri').hidden = v !== 'tri'; $('#f-prazo-w').hidden = v !== 'ano';
  renderTri();
};

// ---------- tabela (metas do ano) ----------
const cardAcao = (a, comMeta) => {
  const c = btn('act', null, () => abrirCheckin('a', a.id), (podeAcao(a) ? 'Registrar andamento: ' : 'Ver histórico: ') + a.acao);
  c.style.setProperty('--c', COR[a.status]);
  if (comMeta) c.append(el('span', 'mt', a.meta.indicador));
  c.append(el('span', null, a.acao));
  const ft = el('span', 'ft'); ft.append(st(a.status));
  if (a.alvo != null) ft.append(el('span', null, fmt(a.realizado, a.unidade) + ' / ' + fmt(a.alvo, a.unidade)));
  else if (a.valor) ft.append(el('span', null, 'Realizado: ' + fmt(a.realizado, a.unidade)));
  c.append(ft);
  if (comMeta) c.append(el('span', 'rs', a.responsavel));
  if (a.ultimo && (a.ultimo.feito || a.ultimo.proximo)) c.append(el('span', 'lt', '“' + (a.ultimo.feito || a.ultimo.proximo) + '” — ' + nomeDe(a.ultimo)));
  return c;
};
const renderTabela = () => {
  const tb = $('#tabela'), rows = M.metas.filter(filtraMeta);
  $('#contagem').textContent = rows.length === M.metas.length ? `Mostrando todas as ${rows.length} metas` : `Mostrando ${rows.length} de ${M.metas.length} metas`;
  if (!rows.length) { const tr = el('tr'), td = el('td', 'empty', 'Nenhuma meta com esses filtros.'); td.colSpan = 6; tr.append(td); tb.replaceChildren(tr); return; }
  const out = []; let grupo = null;
  rows.forEach((m) => {
    const g = m.area + ' · ' + m.sub;
    if (g !== grupo) {
      grupo = g; const n = rows.filter((x) => x.area + ' · ' + x.sub === g).length;
      const tr = el('tr', 'grp'), td = el('td'); td.colSpan = 6;
      const b = btn('grp-btn', null, () => { S.fechados.has(g) ? S.fechados.delete(g) : S.fechados.add(g); renderTabela(); });
      b.setAttribute('aria-expanded', !S.fechados.has(g));
      b.append(el('span', 'chev', '▾'), el('span', null, m.sub && m.sub !== m.area ? `${m.area} · ${m.sub}` : m.area), el('span', 'ct', n + (n === 1 ? ' meta' : ' metas')));
      td.append(b); tr.append(td); out.push(tr);
    }
    if (S.fechados.has(g)) return;
    const tr = el('tr');
    const c1 = el('td', 'ind'); const t = el('b', null, m.indicador);
    if (temPessoa(m.responsavel, S.meuNome)) t.append(el('span', 'mine-tag', 'minha'));
    c1.append(t, el('small', null, 'Meta: ' + m.meta));
    const selo = window.PM.seloDependencia(m); if (selo) c1.append(selo);
    const c3 = el('td'); c3.append(el('span', 'tag', m.ciclo), ' ', el('span', 'tag cy', PER_CURTO[m.prazo]));
    if (m.vencida) c3.append(el('br'), el('span', 'tag late', 'Prazo vencido'));
    const c4 = el('td', 'avc'); const t4 = el('div', 't');
    t4.append(el('span', null, m.alvo != null ? fmt(m.realizado, m.unidade) + ' / ' + fmt(m.alvo, m.unidade) : (m.status === 'Concluído' ? 'Entregue' : (m.acoes.length ? `${m.acOk}/${m.acoes.length} ações` : 'Sem plano'))), el('b', null, m.av + '%'));
    c4.append(t4, bar(m.av, m.status === 'Atrasado' ? 'var(--red)' : null));
    const c5 = el('td'); c5.append(st(m.status));
    const c6 = el('td'); const cx = el('div', 'cell-acts');
    cx.append(btn('lnk', podeMeta(m) ? 'Registrar' : 'Histórico', () => abrirCheckin('m', m.id), (podeMeta(m) ? 'Registrar andamento: ' : 'Ver histórico: ') + m.indicador));
    const aberto = S.abertos.has(m.id);
    const pb = btn('pill', aberto ? 'Fechar plano' : (m.acoes.length ? `Plano · ${m.acoes.length}` : (podeMeta(m) ? '+ Criar plano' : 'Sem plano')), () => { aberto ? S.abertos.delete(m.id) : S.abertos.add(m.id); renderTabela(); });
    pb.setAttribute('aria-expanded', aberto); if (!m.acoes.length && !podeMeta(m)) pb.disabled = true;
    cx.append(pb); c6.append(cx);
    tr.append(c1, el('td', 'resp', m.responsavel), c3, c4, c5, c6); out.push(tr);
    if (aberto) {
      const trp = el('tr', 'plan'), td = el('td'); td.colSpan = 6;
      const h = el('div', 'plan-h'); h.append(el('span', null, 'O que será feito em cada período'));
      if (podeMeta(m)) h.append(btn('lnk', '+ Adicionar ação', () => abrirNovaAcao(m.id)));
      const grid = el('div', 'tlg');
      PER.forEach((p) => {
        const col = el('div', 'col' + (p === AGORA ? ' now' : '')); const h4 = el('h4', null, PER_NOME[p]); h4.append(el('small', null, ' · ' + PER_SUB[p])); col.append(h4);
        const l = m.acoes.filter((a) => a.periodo === p);
        if (!l.length) col.append(el('span', 'vz', 'Nada previsto'));
        l.forEach((a) => col.append(cardAcao(a, false)));
        grid.append(col);
      });
      td.append(h, grid); trp.append(td); out.push(trp);
    }
  });
  tb.replaceChildren(...out);
};

// ---------- plano por trimestre ----------
const renderTri = () => {
  if (S.vista !== 'tri') return;
  $('#tri-chips').replaceChildren(...PER.map((p) => {
    const l = M.acoes.filter((a) => a.periodo === p), v = media(l.map((a) => a.av)), ok = l.filter((a) => a.status === 'Concluído').length;
    const b = btn('tc' + (S.tri === p ? ' on' : ''), null, () => { S.tri = p; renderTri(); });
    b.setAttribute('aria-pressed', S.tri === p);
    b.append(el('span', 'k', PER_NOME[p]), el('span', 'n', l.length ? v + '%' : '—'), bar(v), el('span', 's', `${ok} de ${l.length} ações concluídas`));
    return b;
  }));
  const rows = M.acoes.filter((a) => a.periodo === S.tri && filtraAcao(a));
  const out = [el('p', 'count-row', S.tri === 'Ano' ? `${rows.length} ações contínuas, acompanhadas ao longo do ano` : `${rows.length} ações previstas para o ${PER_NOME[S.tri]} (${PER_SUB[S.tri]})`)];
  if (!rows.length) out.push(el('p', 'empty', 'Nenhuma ação para este período com esses filtros.'));
  const grupos = new Map(); rows.forEach((a) => { if (!grupos.has(a.meta.area)) grupos.set(a.meta.area, []); grupos.get(a.meta.area).push(a); });
  grupos.forEach((l, area) => {
    const g = el('section'); const h = el('div', 'bg-h'); h.append(el('h3', null, area), el('span', null, l.length + (l.length === 1 ? ' ação' : ' ações')));
    const grid = el('div', 'bl'); l.forEach((a) => grid.append(cardAcao(a, true))); g.append(h, grid); out.push(g);
  });
  $('#tri-board').replaceChildren(...out);
};

const renderFeed = () => {
  const ul = $('#feed');
  if (S.conectado === false) { ul.replaceChildren(el('li', 'vz', 'Entre com sua conta para ver as atualizações.')); return; }
  const l = [...S.checkins].sort((a, b) => String(b.em).localeCompare(String(a.em))).slice(0, 12);
  if (!l.length) { const li = el('li'); li.style.gridTemplateColumns = '1fr'; li.append(el('p', 'vz', S.conectado ? 'Nenhum check-in ainda. Abra uma das suas metas e registre o primeiro andamento.' : 'Carregando…')); ul.replaceChildren(li); return; }
  ul.replaceChildren(...l.map(itemFeed));
};


// ---------- navegação interna ----------
$$('.tab').forEach((t) => t.addEventListener('click', () => setVista(t.dataset.vista)));
$('#recolher').addEventListener('click', () => { M.metas.forEach((m) => S.fechados.add(m.area + ' · ' + m.sub)); renderTabela(); });
$('#expandir').addEventListener('click', () => { S.fechados.clear(); renderTabela(); });

const renderGestao = () => {
  const head = $('#metas .head');
  if ((S.admin || S.meuNome) && !$('#nova-meta')) { const b = btn('btn btn-g', '+ Nova meta', () => window.PM.abrirMeta(null)); b.id = 'nova-meta'; head.append(b); }
};

window.PM.renderPagina = () => { M = window.PM.M; renderHero(); renderAreas(); renderTabela(); renderTri(); renderFeed(); renderGestao(); };
montarFiltros();
window.PM.conectar();
window.PM.render();
})();
