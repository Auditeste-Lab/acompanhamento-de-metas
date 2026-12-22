/* Tela 1 · Minha área: visão pessoal do responsável (avanço do ano e dos trimestres, tarefas do trimestre, minhas metas e meus registros). */
(() => {
'use strict';
const {S, $, $$, el, btn, bar, st, fmt, quando, iniciais, media, COR, PER, PER_NOME, PER_CURTO, PER_SUB, AGORA,
  separa, canon, temPessoa, PESSOAS, podeMeta, podeAcao, nomeDe, progCards, rotuloRef, blocoTexto, itemFeed,
  render, aviso, abrirQuem, abrirCheckin, abrirNovaAcao} = window.PM;
let M;
// ---------- minha área ----------
const minhasMetas = () => M.metas.filter((m) => temPessoa(m.responsavel, S.meuNome) || m.acoes.some((a) => temPessoa(a.responsavel, S.meuNome)));
const minhasAcoes = (ms) => M.acoes.filter((a) => ms.includes(a.meta) && (temPessoa(a.meta.responsavel, S.meuNome) || temPessoa(a.responsavel, S.meuNome)));
const subH = (t, extra) => { const h = el('div', 'sub-h'); h.append(el('h3', null, t)); if (extra) h.append(extra); return h; };
const tarefa = (a) => {
  const b = btn('task', null, () => abrirCheckin('a', a.id), 'Registrar andamento: ' + a.acao);
  const dot = el('span', 'dot'); dot.style.setProperty('--c', COR[a.status]);
  const tx = el('span', 'tx'); tx.append(el('b', null, a.acao), el('small', null, a.meta.indicador + (a.alvo != null ? ' · ' + fmt(a.realizado, a.unidade) + ' de ' + fmt(a.alvo, a.unidade) : (a.valor ? ' · realizado: ' + fmt(a.realizado, a.unidade) : ''))));
  const r = el('span', 'r'); r.append(st(a.status), el('span', 'go', 'Registrar →'));
  b.append(dot, tx, r); return b;
};
const renderMinha = () => {
  const corpo = $('#mh-corpo');
  if (S.admin && !S.meuNome && S.conectado) {
    $('#mh-t').replaceChildren('Minha ', el('em', null, 'área'));
    $('#mh-ano').replaceChildren(); $('#mh-tri').replaceChildren();
    const d = el('div', 'mine-empty');
    d.append(el('p', null, 'Você entrou como Administrador e pode registrar, incluir, editar e remover em qualquer meta pela Visão geral. Para ver uma área pessoal, escolha um nome.'),
      btn('btn btn-g', 'Escolher um nome', abrirQuem));
    corpo.replaceChildren(d); return;
  }
  if (S.conectado === false || !S.meuNome) {
    $('#mh-t').replaceChildren('Minha ', el('em', null, 'área'));
    $('#mh-ano').replaceChildren(); $('#mh-tri').replaceChildren();
    if (S.conectado === false) { corpo.replaceChildren(vazio('Entre com sua conta para ver e atualizar suas metas.')); return; }
    const d = el('div', 'mine-empty');
    d.append(el('p', null, 'Escolha seu nome para ver suas metas, o que está previsto para cada trimestre e registrar o andamento.'), btn('btn btn-g', 'Escolher meu nome', abrirQuem));
    corpo.replaceChildren(d); return;
  }
  $('#mh-t').replaceChildren('Olá, ', el('em', null, S.meuNome.split(' ')[0]));
  const ms = minhasMetas(), as = minhasAcoes(ms);
  S.triMinha = S.triMinha || AGORA || 'T1';
  progCards('#mh-ano', '#mh-tri', ms, as, 'Meu ano', () => { const s = document.getElementById('mh-metas'); if (s) s.scrollIntoView({behavior: 'smooth', block: 'start'}); },
    (p) => { S.triMinha = p; renderMinha(); }, S.triMinha);
  if (!ms.length) { corpo.replaceChildren(vazio('Nenhuma meta tem você como responsável. Confira o nome escolhido no botão do topo.')); return; }
  const out = [];
  // tarefas do trimestre selecionado
  const doTri = as.filter((a) => a.periodo === S.triMinha), anoTodo = as.filter((a) => a.periodo === 'Ano');
  out.push(subH('No ' + PER_NOME[S.triMinha] + ' · ' + PER_SUB[S.triMinha], el('span', 'cnt', doTri.filter((a) => a.status === 'Concluído').length + ' de ' + doTri.length + ' concluídas')));
  const lt = el('div', 'tasks');
  if (doTri.length) doTri.forEach((a) => lt.append(tarefa(a))); else lt.append(el('p', 'vz', 'Nenhuma ação prevista para este trimestre.'));
  out.push(lt);
  if (anoTodo.length) {
    out.push(subH('Ao longo do ano', el('span', 'cnt', anoTodo.length + (anoTodo.length === 1 ? ' ação contínua' : ' ações contínuas'))));
    const la = el('div', 'tasks'); anoTodo.forEach((a) => la.append(tarefa(a))); out.push(la);
  }
  // metas
  const cab = el('span', 'cnt', ms.length + (ms.length === 1 ? ' meta · ' : ' metas · '));
  cab.append(btn('lnk', '+ Nova meta', () => window.PM.abrirMeta(null)));
  const hm = subH('Minhas metas', cab); hm.id = 'mh-metas'; out.push(hm);
  const grid = el('div', 'mine');
  ms.forEach((m) => {
    const c = el('article', 'mc');
    const h = el('div'); h.append(el('span', 'area', m.area), el('h3', null, m.indicador), el('p', 'goal', 'Meta: ' + m.meta + ' · ' + PER_CURTO[m.prazo]));
    const selo = window.PM.seloDependencia(m); if (selo) h.append(selo);
    const r = el('div', 'row'); r.append(st(m.status), el('b', null, m.av + '%'));
    c.append(h, r, bar(m.av, m.status === 'Atrasado' ? 'var(--red)' : null));
    if (m.como_realizar) {
      const p = el('p', 'como'); p.append(el('b', null, 'Como será realizada: '), m.como_realizar);
      if (podeMeta(m)) p.append(' ', btn('lnk', 'Editar', () => window.PM.abrirMeta(m.id, 'como_realizar'), 'Editar como a meta será realizada'));
      c.append(p);
    } else if (podeMeta(m)) {
      c.append(btn('lnk como-add', '+ Descrever como sua meta será realizada', () => window.PM.abrirMeta(m.id, 'como_realizar')));
    }
    const info = el('div', 'row');
    info.append(el('span', null, m.alvo != null ? 'Realizado: ' + fmt(m.realizado, m.unidade) + ' de ' + fmt(m.alvo, m.unidade) + (m.dividida ? ' (soma das ações)' : '') : (m.acoes.length ? `${m.acOk} de ${m.acoes.length} ações concluídas` : 'Sem plano de ação')));
    c.append(info);
    if (m.ultimo) c.append(el('p', 'last', `Último check-in · ${quando(m.ultimo.em)}: ${m.ultimo.feito || m.ultimo.proximo || m.ultimo.status}`));
    const f = el('div', 'mfoot');
    f.append(btn('btn btn-g', 'Registrar andamento', () => abrirCheckin('m', m.id)), btn('lnk', '+ Ação no plano', () => abrirNovaAcao(m.id)));
    if (podeMeta(m)) f.append(btn('lnk', 'Editar meta', () => window.PM.abrirMeta(m.id)));
    c.append(f); grid.append(c);
  });
  out.push(grid);
  // meus registros
  const meus = S.checkins.filter((c) => c.por === S.uid).sort((a, b) => String(b.em).localeCompare(String(a.em))).slice(0, 6);
  out.push(subH('Meus últimos registros'));
  const ul = el('ul', 'feed');
  if (meus.length) meus.forEach((c) => ul.append(itemFeed(c))); else { const li = el('li'); li.style.gridTemplateColumns = '1fr'; li.append(el('p', 'vz', 'Você ainda não registrou nenhum check-in. Clique em uma ação acima para começar.')); ul.append(li); }
  out.push(ul);
  out.push(secaoRemovidas());
  corpo.replaceChildren(...out);
};

// ---------- metas removidas: o histórico continua consultável ----------
// O bloco é o mesmo nó entre as atualizações automáticas, para não fechar o que o usuário abriu.
const remov = {nome: null, aberto: false, lista: el('div', 'mine')};
const remBtn = btn('lnk', 'Mostrar', () => { remov.aberto = !remov.aberto; carregarRemovidas(); });
const remSec = el('div'); remSec.append(subH('Metas removidas', remBtn), remov.lista);
const cardRemovida = (m) => {
  const c = el('article', 'mc');
  const h = el('div'); h.append(el('span', 'area', m.area), el('h3', null, m.indicador), el('p', 'goal', 'Meta: ' + m.meta + ' · removida em ' + quando(m.removido_em)));
  const hist = el('div', 'hist'); hist.hidden = true;
  const b = btn('lnk', 'Ver histórico', () => {
    hist.hidden = !hist.hidden; b.textContent = hist.hidden ? 'Ver histórico' : 'Ocultar histórico';
    if (!hist.hidden) window.PM.carregarHistoricoMeta(hist, m.id, m.fonte !== 'Incluída no painel');
  });
  const f = el('div', 'mfoot'); f.append(b);
  c.append(h, f, hist);
  return c;
};
const carregarRemovidas = async () => {
  remBtn.textContent = remov.aberto ? 'Ocultar' : 'Mostrar';
  if (!remov.aberto) { remov.lista.replaceChildren(); return; }
  remov.lista.replaceChildren(el('p', 'vz', 'Carregando…'));
  try {
    const minhas = (await S.api.metasRemovidas()).filter((m) => temPessoa(m.responsavel, S.meuNome) || m.removido_por === S.uid);
    remov.lista.replaceChildren(...(minhas.length ? minhas.map(cardRemovida) : [el('p', 'vz', 'Nenhuma meta sua foi removida.')]));
  } catch (err) { remov.lista.replaceChildren(el('p', 'vz', 'Não foi possível carregar as metas removidas.')); }
};
const secaoRemovidas = () => {
  if (remov.nome !== S.meuNome) { remov.nome = S.meuNome; remov.aberto = false; carregarRemovidas(); }
  return remSec;
};
const vazio = (t) => { const d = el('div', 'mine-empty'); d.append(el('p', null, t)); return d; };


window.PM.renderPagina = () => { M = window.PM.M; renderMinha(); };
window.PM.aposEscolherNome = () => window.scrollTo({top: 0, behavior: 'smooth'});
window.PM.conectar();
window.PM.render();
})();
