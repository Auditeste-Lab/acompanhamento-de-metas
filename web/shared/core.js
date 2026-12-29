/* Núcleo compartilhado: utilidades, regras de negócio, modelo de dados, diálogos e conexão com a API.
   Usado pelas duas telas (Minha área e Visão geral). Depende de api-http.js (PM_API e PM_METAS carregados antes).
   As ações (catálogo e criadas pelo time) chegam todas por subscribe('acoes'), com o campo `extra`. */
(() => {
'use strict';
// ---------- utilidades ----------
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const btn = (cls, txt, fn, label) => { const b = el('button', cls, txt); b.type = 'button'; if (label) b.setAttribute('aria-label', label); if (fn) b.addEventListener('click', fn); return b; };
const bar = (pct, cor) => { const b = el('div', 'bar'); const i = el('i'); i.style.width = Math.max(0, Math.min(100, pct || 0)) + '%'; if (cor) i.style.background = cor; b.append(i); return b; };
const COR = {'Concluído': 'var(--green)', 'Em andamento': 'var(--blue)', 'Atrasado': 'var(--red)', 'Não iniciado': 'var(--gray)'};
const st = (s) => { const e = el('span', 'st', s); e.style.setProperty('--c', COR[s] || 'var(--gray)'); return e; };
const PER = ['T1', 'T2', 'T3', 'T4', 'Ano'];
const PER_NOME = {T1: '1º trimestre', T2: '2º trimestre', T3: '3º trimestre', T4: '4º trimestre', Ano: 'Ano todo'};
const PER_CURTO = {T1: '1º tri', T2: '2º tri', T3: '3º tri', T4: '4º tri', Ano: 'Dez/2027'};
const PER_SUB = {T1: 'jan–mar', T2: 'abr–jun', T3: 'jul–set', T4: 'out–dez', Ano: 'ações contínuas'};
const FIM = {T1: '2027-03-31', T2: '2027-06-30', T3: '2027-09-30', T4: '2027-12-31', Ano: '2027-12-31'};
const hoje = new Date();
const AGORA = hoje.getFullYear() === 2027 ? 'T' + (Math.floor(hoje.getMonth() / 3) + 1) : null;
const HOJE_ISO = hoje.toISOString().slice(0, 10);
const fmt = (v, un) => {
  if (v == null || v === '' || isNaN(v)) return '—';
  v = Number(v);
  if (un === 'R$') {
    if (Math.abs(v) >= 1e6) return 'R$ ' + (v / 1e6).toLocaleString('pt-BR', {maximumFractionDigits: 2}) + ' mi';
    if (Math.abs(v) >= 1e3) return 'R$ ' + (v / 1e3).toLocaleString('pt-BR', {maximumFractionDigits: 1}) + ' mil';
    return 'R$ ' + v.toLocaleString('pt-BR');
  }
  const n = v.toLocaleString('pt-BR', {maximumFractionDigits: 2});
  return un === '%' ? n + '%' : un === 'x' ? n + 'x' : un ? n + un : n;
};
const quando = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', {day: '2-digit', month: 'short'}) + ' · ' + d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}); };
const iniciais = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
const media = (xs) => xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : 0;
const num = (s) => { s = String(s ?? '').trim().replace(',', '.'); return s === '' || isNaN(Number(s)) ? null : Number(s); };
// campo de valor: em R$ usa máscara de real com centavos (digitar 123456 mostra R$ 1.234,56); nas outras unidades, número simples
const BRL = new Intl.NumberFormat('pt-BR', {style: 'currency', currency: 'BRL'});
const mascarar = (inp) => {
  if (inp.dataset.mascara) return;
  inp.dataset.mascara = '1';
  inp.addEventListener('input', () => {
    if (!inp.dataset.brl) return;
    const d = inp.value.replace(/\D/g, '').replace(/^0+/, '');
    inp.value = d ? BRL.format(Number(d) / 100) : '';
  });
};
const prepararValor = (inp, un) => {
  mascarar(inp);
  const brl = un === 'R$';
  inp.dataset.brl = brl ? '1' : '';
  inp.type = brl ? 'text' : 'number';
  inp.inputMode = brl ? 'numeric' : 'decimal';
  inp.placeholder = brl ? 'R$ 0,00' : '';
};
const escreverValor = (inp, v) => { inp.value = v == null || v === '' ? '' : (inp.dataset.brl ? BRL.format(Number(v)) : String(v)); };
const lerValor = (inp) => {
  if (!inp.dataset.brl) return num(inp.value);
  const d = inp.value.replace(/\D/g, '');
  return d ? Number(d) / 100 : null;
};

// ---------- pessoas ----------
const separa = (txt) => String(txt || '').split(/\s+e\s+|\s*·\s*|\s*,\s*|\s*\/\s*/).map((s) => s.trim()).filter(Boolean);
const CANON = (() => {
  const todos = [...new Set(window.PM_METAS.flatMap((m) => separa(m.responsavel)))];
  const completos = todos.filter((n) => n.includes(' '));
  const mapa = new Map();
  todos.forEach((n) => { const alvo = n.includes(' ') ? [n] : completos.filter((c) => c.split(' ').includes(n)); mapa.set(n, alvo.length === 1 ? alvo[0] : n); });
  return mapa;
})();
const canon = (n) => CANON.get(n) || n;
const temPessoa = (txt, nome) => !!nome && separa(txt).some((p) => canon(p) === nome);
const PESSOAS = [...new Set([...CANON.values()])].filter((n) => n !== 'Governança Técnica').sort((a, b) => a.localeCompare(b, 'pt-BR'));

// ---------- estado ----------
const S = {
  api: null, db: null, user: null, uid: null, admin: false, precisaNome: false, conectado: null,
  checkins: [], extras: [], vinculos: {}, meuNome: '',
  f: {area: '', resp: '', prazo: '', status: '', busca: ''},
  vista: 'ano', tri: AGORA || 'T1', abertos: new Set(), fechados: new Set(),
  ref: null, acMeta: null
};

// ---------- modelo ----------
// metas de valor (R$ ou quantidade): o realizado é a soma do que cada ação registra
const somavel = (m) => m.alvo != null && m.direcao !== 'min' && (m.unidade === 'R$' || !m.unidade);
let M = null;
const modelo = () => {
  const ult = new Map();
  [...S.checkins].sort((a, b) => String(a.em).localeCompare(String(b.em))).forEach((c) => ult.set(c.ref, c));
  const metas = new Map();
  window.PM_METAS.forEach((m) => metas.set(m.id, m));
  const todas = S.extras.filter((x) => metas.has(x.meta_id)).map((x, i) => (x.extra ? {...x, ordem: 100000 + i} : x));
  const acoes = todas.map((a) => {
    const m = metas.get(a.meta_id), c = ult.get('a:' + a.id);
    const status = (c && c.status) || a.status || 'Não iniciado';
    const realizado = c && c.realizado != null ? Number(c.realizado) : null;
    const alvo = a.alvo == null || a.alvo === '' ? null : Number(a.alvo);
    const av = status === 'Concluído' ? 100 : (alvo && realizado != null ? Math.round(Math.max(0, Math.min(1, realizado / alvo)) * 100) : 0);
    return {...a, alvo, realizado, status, av, ultimo: c || null, responsavel: a.responsavel || m.responsavel, meta: m, unidade: a.unidade || m.unidade || '', valor: somavel(m)};
  });
  const porMeta = new Map();
  acoes.forEach((a) => { if (!porMeta.has(a.meta_id)) porMeta.set(a.meta_id, []); porMeta.get(a.meta_id).push(a); });
  const ordP = {T1: 1, T2: 2, T3: 3, T4: 4, Ano: 5};
  porMeta.forEach((l) => l.sort((x, y) => (ordP[x.periodo] || 9) - (ordP[y.periodo] || 9) || x.ordem - y.ordem));
  const lista = window.PM_METAS.map((m) => {
    const c = ult.get('m:' + m.id), acs = porMeta.get(m.id) || [];
    const status = (c && c.status) || m.status_pe || 'Não iniciado';
    const alvo = m.alvo == null ? null : Number(m.alvo);
    // metas de valor com plano: o realizado do ano é a soma do realizado de todas as ações
    const dividida = somavel(m) && acs.length > 0;
    const somaReal = dividida && acs.some((a) => a.realizado != null) ? acs.reduce((s, a) => s + (a.realizado || 0), 0) : null;
    const realizado = dividida ? (somaReal != null ? somaReal : (c && c.realizado != null ? Number(c.realizado) : null)) : (c && c.realizado != null ? Number(c.realizado) : null);
    const ok = acs.filter((a) => a.status === 'Concluído').length;
    let av;
    if (status === 'Concluído') av = 1;
    else if (alvo != null && realizado != null) av = m.direcao === 'min' ? (realizado <= alvo ? 1 : alvo / realizado) : (alvo ? realizado / alvo : 0);
    else av = acs.length ? ok / acs.length : 0;
    return {...m, alvo, realizado, dividida, status, av: Math.round(Math.max(0, Math.min(1, av)) * 100), acoes: acs, acOk: ok, ultimo: c || null,
      vencida: status !== 'Concluído' && HOJE_ISO > (FIM[m.prazo] || FIM.Ano)};
  }).sort((a, b) => a.ordem - b.ordem);
  const metaMap = new Map(lista.map((m) => [m.id, m]));
  acoes.forEach((a) => { a.meta = metaMap.get(a.meta_id); });
  M = {metas: lista, acoes, metaMap, acaoMap: new Map(acoes.map((a) => [a.id, a]))};
};
const podeMeta = (m) => S.admin || temPessoa(m.responsavel, S.meuNome);
const podeAcao = (a) => podeMeta(a.meta) || temPessoa(a.responsavel, S.meuNome);
const podeRemoverAcao = (a) => S.admin || (a.extra && a.por === S.uid && podeMeta(a.meta));
const nomeDe = (c) => (c && (c.nome || S.vinculos[c.por])) || 'Alguém';

// cartões de avanço: ano + trimestres
const progCards = (anoSel, triSel, metas, acoes, rotulo, aoAno, aoTri, sel) => {
  const ano = media(metas.map((m) => m.av));
  const a = btn('pg pg-ano', null, aoAno);
  a.append(el('span', 'k', rotulo), el('b', 'v', ano + '%'), bar(ano), el('span', 's', 'Avanço médio de ' + metas.length + (metas.length === 1 ? ' meta' : ' metas')));
  $(anoSel).replaceChildren(a);
  $(triSel).replaceChildren(...['T1', 'T2', 'T3', 'T4'].map((p) => {
    const l = acoes.filter((x) => x.periodo === p), v = media(l.map((x) => x.av)), ok = l.filter((x) => x.status === 'Concluído').length;
    const b = btn('pg' + (p === AGORA ? ' now' : '') + (sel === p ? ' sel' : ''), null, () => aoTri(p));
    if (sel) b.setAttribute('aria-pressed', sel === p);
    const k = el('span', 'k', PER_NOME[p]); if (p === AGORA) k.append(el('em', null, 'atual'));
    b.append(k, el('b', 'v', l.length ? v + '%' : '—'), bar(v), el('span', 's', l.length ? `${ok} de ${l.length} ações · ${PER_SUB[p]}` : 'Sem ações · ' + PER_SUB[p]));
    return b;
  }));
};
// ---------- atualizações ----------
const rotuloRef = (c) => {
  if (c.ref && c.ref.startsWith('a:')) { const a = M.acaoMap.get(c.ref.slice(2)); return a ? {t: a.acao, s: a.meta.indicador + ' · ' + PER_NOME[a.periodo]} : {t: 'Ação', s: ''}; }
  const m = M.metaMap.get(c.meta_id || (c.ref || '').slice(2)); return m ? {t: m.indicador, s: m.area} : {t: 'Meta', s: ''};
};
const blocoTexto = (c) => {
  const dl = el('dl');
  [['O que foi feito', c.feito], ['Próximo passo', c.proximo], ['Impedimentos', c.impedimentos]].forEach(([k, v]) => {
    if (!v) return; const d = el('div'); d.append(el('dt', null, k + ': '), el('dd', null, v)); dl.append(d);
  });
  return dl;
};
const itemFeed = (c) => {
  const li = el('li'), r = rotuloRef(c), nome = nomeDe(c);
  const h = el('div', 'h'); h.append(el('b', null, nome), ' · ' + quando(c.em) + ' · ', st(c.status || '—'));
  const t = el('div', 't', r.t); if (r.s) t.append(el('span', 'h', '  ' + r.s));
  li.append(el('span', 'av2', iniciais(nome)), h, t, blocoTexto(c));
  return li;
};
// ---------- topo: usuário ----------
const renderMe = () => {
  $('#me-av').textContent = S.meuNome ? iniciais(S.meuNome) : '?';
  $('#me-nm').textContent = (S.meuNome ? S.meuNome.split(' ')[0] : (S.admin ? 'Administrador' : 'Quem é você?')) + (S.admin ? ' · Admin' : '');
  $('#me-btn').setAttribute('aria-label', S.meuNome ? 'Você é ' + S.meuNome : 'Escolher quem você é');
};


// render: recalcula o modelo e redesenha a página atual (cada tela registra PM.renderPagina)
const render = () => { modelo(); renderMe(); if (window.PM.renderPagina) window.PM.renderPagina(); };
// ---------- avisos ----------
let toastT;
const aviso = (msg, erro) => { const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', !!erro); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); };
const abrir = (d) => { if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } } };
const fechar = (d) => { if (d.open) { try { d.close(); } catch (e) { d.removeAttribute('open'); } } };
$$('dialog.dlg').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) fechar(d); }));

// ---------- quem é você ----------
const nomesLivres = () => {
  const usados = new Set(Object.values(S.vinculos || {}));
  return PESSOAS.filter((p) => p === S.meuNome || !usados.has(p));
};
const abrirQuem = () => {
  if (!S.api || !S.uid) { aviso('Entre com sua conta para escolher seu nome.', true); return; }
  const travado = !!S.meuNome;
  $('#quem-sel-w').hidden = travado;
  $('#quem-acts').hidden = travado;
  $('#quem-cancel').hidden = !travado && S.precisaNome;
  $('#quem-fixo').hidden = !travado;
  $('#quem-sub').textContent = travado
    ? 'Seu nome já foi confirmado e não pode ser alterado.'
    : 'Escolha seu nome para ver suas metas e registrar o andamento delas. Você só precisa fazer isso uma vez.';
  if (travado) $('#quem-fixo').textContent = S.meuNome;
  else {
    $('#quem-sel').replaceChildren(new Option('Selecione…', ''), ...nomesLivres().map((p) => new Option(p, p)));
    $('#quem-sel').value = '';
  }
  $('#quem-err').hidden = true;
  $('#senha-err').hidden = true;
  $('#senha-atual').value = ''; $('#senha-nova').value = ''; $('#senha-conf').value = '';
  abrir($('#dlg-quem'));
};
$('#me-btn').addEventListener('click', abrirQuem);
$('#quem-cancel').addEventListener('click', () => { if (S.precisaNome) return; try { localStorage.setItem('pm-quem-adiado', '1'); } catch (e) {} fechar($('#dlg-quem')); });
let nomePendente = '';
$('#form-quem').addEventListener('submit', (e) => {
  e.preventDefault();
  if (S.meuNome) return;
  const nome = $('#quem-sel').value; if (!nome) { $('#quem-sel').focus(); return; }
  nomePendente = nome;
  abrir($('#dlg-confirma'));
});
$('#confirma-nao')?.addEventListener('click', () => fechar($('#dlg-confirma')));
$('#confirma-sim')?.addEventListener('click', async () => {
  const nome = nomePendente; if (!nome) return;
  $('#confirma-sim').disabled = true; $('#quem-save').disabled = true;
  try {
    await S.api.set('vinculos', S.uid, {nome, em: new Date().toISOString()});
    S.meuNome = nome; S.precisaNome = false; fechar($('#dlg-confirma')); fechar($('#dlg-quem')); render();
    aviso('Pronto, ' + nome.split(' ')[0] + '!');
    if (window.PM.aposEscolherNome) window.PM.aposEscolherNome();
  } catch (err) {
    fechar($('#dlg-confirma'));
    $('#quem-err').hidden = false;
    $('#quem-err').textContent = (err && err.message) || 'Não foi possível salvar.';
  }
  $('#confirma-sim').disabled = false; $('#quem-save').disabled = false;
});
$('#senha-save')?.addEventListener('click', async () => {
  const err = $('#senha-err');
  const atual = $('#senha-atual').value, nova = $('#senha-nova').value, confirmacao = $('#senha-conf').value;
  err.hidden = true;
  if (!atual || !nova || !confirmacao) { err.textContent = 'Preencha a senha atual, a nova e a confirmação.'; err.hidden = false; return; }
  if (nova.length < 8) { err.textContent = 'A senha deve ter pelo menos 8 caracteres.'; err.hidden = false; return; }
  if (nova !== confirmacao) { err.textContent = 'As senhas não conferem.'; err.hidden = false; return; }
  $('#senha-save').disabled = true;
  try {
    await S.api.senha({atual, nova, confirmacao});
    fechar($('#dlg-quem'));
    abrir($('#dlg-senha-ok'));
  } catch (e) { err.textContent = (e && e.message) || 'Não foi possível alterar a senha.'; err.hidden = false; }
  $('#senha-save').disabled = false;
});
$('#senha-ok-fechar')?.addEventListener('click', () => fechar($('#dlg-senha-ok')));

// ---------- check-in ----------
const abrirCheckin = (tipo, id) => {
  const m = tipo === 'm' ? M.metaMap.get(id) : M.acaoMap.get(id)?.meta; if (!m) return;
  const a = tipo === 'a' ? M.acaoMap.get(id) : null;
  S.ref = {tipo, id, meta: m.id};
  const pode = a ? podeAcao(a) : podeMeta(m);
  $('#ci-area').textContent = m.area + (a ? ' · ' + PER_NOME[a.periodo] : '');
  $('#ci-t').textContent = a ? a.acao : m.indicador;
  $('#ci-sub').textContent = a ? 'Meta: ' + m.indicador + ' (' + m.meta + ')' : 'Meta: ' + m.meta + ' · ' + m.ciclo + ' · ' + PER_CURTO[m.prazo] + ' · ' + m.responsavel + (m.dividida ? '. O realizado é a soma dos valores registrados em cada ação do plano.' : '');
  $('#ci-ro').hidden = pode; $('#ci-campos').hidden = !pode; $('#ci-save').hidden = !pode;
  const alvo = a ? a.alvo : m.alvo, un = a ? a.unidade : m.unidade;
  const campoValor = a ? (alvo != null || a.valor) : (alvo != null && !m.dividida);
  $('#ci-real-w').hidden = !campoValor;
  $('#ci-real-l').textContent = a && a.valor ? 'Valor realizado nesta ação' : 'Realizado até agora';
  $('#ci-un').textContent = alvo != null ? '(meta: ' + fmt(alvo, un) + (m.direcao === 'min' && !a ? ', quanto menor, melhor' : '') + ')' : (a && a.valor ? (un === 'R$' ? '(em R$, soma na meta de ' + fmt(m.alvo, un) + ')' : '(soma na meta de ' + fmt(m.alvo, un) + ')') : '');
  $('#ci-status').value = (a || m).status;
  prepararValor($('#ci-real'), un); escreverValor($('#ci-real'), (a || m).realizado);
  ['#ci-feito', '#ci-prox', '#ci-imp'].forEach((s) => { $(s).value = ''; });
  $('#ci-err').hidden = true;
  const ref = tipo + ':' + id;
  const hist = S.checkins.filter((c) => c.ref === ref).sort((x, y) => String(y.em).localeCompare(String(x.em)));
  $('#ci-hist').replaceChildren(...(hist.length ? hist.map((c) => {
    const it = el('div', 'it'); const h = el('span', 'h'); h.append(nomeDe(c) + ' · ' + quando(c.em) + ' · ', st(c.status || '—'));
    if (c.realizado != null) h.append(' · realizado ' + fmt(c.realizado, un));
    it.append(h, blocoTexto(c));
    if (c.editado_em) it.append(linkCorrecoes(c, un));
    if (S.admin) {
      const acts = el('div', 'it-acts');
      if (window.PM.abrirCorrigirCheckin) acts.append(btn('lnk', 'Corrigir registro', () => window.PM.abrirCorrigirCheckin(c, {un, valor: campoValor}), 'Corrigir este registro do histórico'));
      acts.append(btn('lnk lnk-del', 'Remover registro', () => removerCheckin(c), 'Remover este registro do histórico'));
      it.append(acts);
    }
    return it;
  }) : [el('p', 'vz', 'Nenhum registro ainda.')]));
  carregarHistorico(histMeta, tipo, id, a ? !a.extra : m.fonte !== 'Incluída no painel');
  depEditor.hidden = true; renderCiInfo(m);
  if (window.PM.aoAbrirCheckin) window.PM.aoAbrirCheckin(tipo, id);
  abrir($('#dlg-ci'));
};
// ---------- correções do check-in: "era X, virou Y" ----------
const CAMPOS_CORRECAO = [['status', 'Status'], ['realizado', 'Realizado'], ['feito', 'O que foi feito'], ['proximo', 'Próximo passo'], ['impedimentos', 'Impedimentos']];
const valorCorrecao = (k, v, un) => k === 'realizado' ? fmt(v, un) : (v ? '“' + v + '”' : '(vazio)');
const blocoCorrecoes = (lista, un) => {
  const box = el('div', 'corr');
  if (!lista.length) box.append(el('span', 'corr-it', 'Corrigido antes de o painel guardar os valores anteriores.'));
  lista.forEach((x) => {
    const d = el('div', 'corr-it');
    d.append(el('span', 'h', 'Corrigido por ' + x.nome + ' · ' + quando(x.em)));
    const mud = CAMPOS_CORRECAO.filter(([k]) => (x.antes[k] ?? null) !== (x.depois[k] ?? null));
    if (!mud.length) d.append(el('span', null, 'Sem mudança nos valores.'));
    mud.forEach(([k, rot]) => {
      const p = el('span'); p.append(el('b', null, rot + ': '), 'era ' + valorCorrecao(k, x.antes[k], un) + ', virou ' + valorCorrecao(k, x.depois[k], un)); d.append(p);
    });
    box.append(d);
  });
  return box;
};
const linkCorrecoes = (c, un) => {
  const w = el('div', 'corr-w');
  const b = btn('lnk', 'Corrigido · ver o que mudou', async () => {
    b.disabled = true;
    try { const lista = await S.api.correcoes(c.id); b.remove(); w.append(blocoCorrecoes(lista, un)); }
    catch (err) { b.disabled = false; aviso(err.message, true); }
  }, 'Ver as correções deste registro');
  w.append(b);
  return w;
};
// ---------- histórico de metas e ações: inclusão, edições ("era X, virou Y") e remoção ----------
const HIST = {
  meta: {
    nome: 'meta',
    campos: [['indicador', 'Indicador'], ['meta', 'Meta'], ['alvo', 'Valor numérico'], ['unidade', 'Unidade'], ['direcao', 'Direção'],
      ['responsavel', 'Responsável'], ['area', 'Área'], ['sub', 'Subgrupo'], ['ciclo', 'Ciclo'], ['prazo', 'Prazo'], ['status_pe', 'Status'],
      ['detalhe', 'Detalhe'], ['como_realizar', 'Como será realizada'], ['depende_areas', 'Depende das áreas'], ['dependencia', 'Dependência'], ['depende_pessoa', 'Colaborador da dependência']],
    resumo: ['indicador', 'meta', 'alvo', 'responsavel', 'prazo', 'depende_areas', 'dependencia', 'depende_pessoa']
  },
  acao: {
    nome: 'ação',
    campos: [['acao', 'Ação'], ['periodo', 'Período'], ['alvo', 'Meta do período'], ['unidade', 'Unidade'], ['responsavel', 'Responsável'], ['status', 'Status']],
    resumo: ['acao', 'periodo', 'alvo', 'responsavel']
  }
};
const valorHist = (k, v, un) => {
  if (Array.isArray(v)) return v.length ? v.join(', ') : '(nenhuma)';
  if (k === 'alvo') return fmt(v, un);
  if (k === 'direcao') return v === 'min' ? 'quanto menor, melhor' : 'quanto maior, melhor';
  if (k === 'prazo' || k === 'periodo') return PER_NOME[v] || v || '(vazio)';
  return v ? '“' + v + '”' : '(vazio)';
};
const TIPO_HIST = {inclusao: 'incluída', edicao: 'editada', remocao: 'removida'};
const itemHistorico = (x) => {
  const def = HIST[x.entidade || 'meta'];
  const it = el('div', 'it');
  const titulo = (x.entidade === 'acao' ? 'Ação ' + TIPO_HIST[x.tipo] : TIPO_HIST[x.tipo][0].toUpperCase() + TIPO_HIST[x.tipo].slice(1));
  it.append(el('span', 'h', titulo + ' por ' + x.nome + ' · ' + quando(x.em)));
  const corpo = el('div', 'corr');
  if (x.tipo === 'edicao') {
    const igual = (p, q) => JSON.stringify(p ?? '') === JSON.stringify(q ?? '');
    def.campos.filter(([k]) => !igual(x.antes[k], x.depois[k])).forEach(([k, rot]) => {
      const p = el('span', 'corr-it'); p.append(el('b', null, rot + ': '), 'era ' + valorHist(k, x.antes[k], x.antes.unidade) + ', virou ' + valorHist(k, x.depois[k], x.depois.unidade));
      corpo.append(p);
    });
  } else {
    const v = x.tipo === 'remocao' ? x.antes : x.depois;
    corpo.append(el('span', 'corr-it', (x.tipo === 'remocao' ? 'Como a ' + def.nome + ' estava ao ser removida:' : 'Como a ' + def.nome + ' foi incluída:')));
    def.resumo.filter((k) => v[k] != null && v[k] !== '' && !(Array.isArray(v[k]) && !v[k].length)).forEach((k) => {
      const p = el('span', 'corr-it'); p.append(el('b', null, def.campos.find(([c]) => c === k)[1] + ': '), valorHist(k, v[k], v.unidade)); corpo.append(p);
    });
    if (x.tipo === 'remocao' && x.depois && x.depois.motivo_remocao) {
      const p = el('span', 'corr-it'); p.append(el('b', null, 'Motivo: '), '“' + x.depois.motivo_remocao + '”'); corpo.append(p);
    }
  }
  it.append(corpo);
  return it;
};
// Preenche `box` com o histórico da meta (com as ações dela) ou de uma ação. `doCatalogo`: veio da carga do PE.
const carregarHistorico = async (box, tipo, id, doCatalogo) => {
  const titulo = tipo === 'a' ? 'Histórico da ação' : 'Histórico da meta';
  const chave = tipo + ':' + id;
  box.replaceChildren(el('h4', null, titulo), el('p', 'vz', 'Carregando…'));
  box.dataset.ref = chave;
  try {
    const lista = await (tipo === 'a' ? S.api.historicoAcao(id) : S.api.historicoMeta(id));
    if (box.dataset.ref !== chave) return;
    const vazio = doCatalogo ? 'Nenhuma alteração. Está como veio do Planejamento Estratégico.' : 'Nenhuma alteração registrada.';
    box.replaceChildren(el('h4', null, titulo), ...(lista.length ? lista.map(itemHistorico) : [el('p', 'vz', vazio)]));
  } catch (err) {
    if (box.dataset.ref === chave) box.replaceChildren(el('h4', null, titulo), el('p', 'vz', 'Não foi possível carregar o histórico.'));
  }
};
const carregarHistoricoMeta = (box, metaId, doCatalogo) => carregarHistorico(box, 'm', metaId, doCatalogo);
const histMeta = el('div', 'hist'); histMeta.id = 'ci-hist-meta';
$('#form-ci').append(histMeta);

// ---------- dependência de outra área e "como será realizada" ----------
const areasDe = (m) => (m && m.depende_areas) || [];
const seloDependencia = (m) => {
  const areas = areasDe(m);
  if (!areas.length) return null;
  const d = el('span', 'dep');
  d.append(el('b', null, 'Depende de ' + areas.join(' · ')));
  if (m.dependencia) d.append(el('span', null, m.dependencia));
  if (m.depende_pessoa) d.append(el('span', null, 'Com ' + m.depende_pessoa));
  return d;
};
// Seletor de áreas com filtro e escolha múltipla (diálogo da meta e registro).
const seletorAreas = () => {
  const box = el('div', 'sel-areas');
  const chips = el('div', 'sel-chips');
  const filtro = el('input'); filtro.type = 'search'; filtro.placeholder = 'Filtrar áreas…'; filtro.setAttribute('aria-label', 'Filtrar áreas');
  const lista = el('div', 'sel-lista'); lista.setAttribute('role', 'group'); lista.setAttribute('aria-label', 'Áreas');
  let todas = [], marcadas = new Set();
  const mudou = () => { desenharChips(); box.dispatchEvent(new Event('change')); };
  const desenharChips = () => chips.replaceChildren(...(marcadas.size
    ? todas.filter((a) => marcadas.has(a)).map((a) => btn('chip', a + ' ×', () => { marcadas.delete(a); desenharLista(); mudou(); }, 'Tirar ' + a))
    : [el('span', 'vz', 'Nenhuma área selecionada')]));
  const desenharLista = () => {
    const q = filtro.value.trim().toLowerCase();
    const vis = todas.filter((a) => !q || a.toLowerCase().includes(q));
    lista.replaceChildren(...(vis.length ? vis.map((a) => {
      const l = el('label', 'sel-op'), c = el('input'); c.type = 'checkbox'; c.checked = marcadas.has(a);
      c.addEventListener('change', () => { c.checked ? marcadas.add(a) : marcadas.delete(a); mudou(); });
      l.append(c, a); return l;
    }) : [el('span', 'vz', 'Nenhuma área com esse nome')]));
  };
  filtro.addEventListener('input', desenharLista);
  filtro.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
  box.append(chips, filtro, lista);
  return {
    el: box,
    valor: () => todas.filter((a) => marcadas.has(a)),
    // `propria`: área da meta, que não aparece como dependência
    definir: (sel, propria) => {
      todas = [...new Set([...window.PM_METAS.map((m) => m.area), ...(sel || [])])].filter((a) => a && a !== propria).sort((a, b) => a.localeCompare(b, 'pt-BR'));
      marcadas = new Set((sel || []).filter((a) => todas.includes(a)));
      filtro.value = ''; desenharChips(); desenharLista();
    }
  };
};

const ciInfo = el('div', 'ci-info'); ciInfo.id = 'ci-info';
$('#ci-sub').after(ciInfo);
const depSel = seletorAreas();
const depTxt = el('input'); depTxt.id = 'ci-dep-txt'; depTxt.maxLength = 400; depTxt.placeholder = 'Ex.: previsão de vendas do Comercial até o dia 5';
depTxt.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
const depPessoa = el('input'); depPessoa.id = 'ci-dep-pessoa'; depPessoa.maxLength = 120; depPessoa.placeholder = 'Nome do colaborador';
depPessoa.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
const depErr = el('p', 'err'); depErr.id = 'ci-dep-err'; depErr.hidden = true;
const depEditor = el('div', 'dep-editor'); depEditor.hidden = true;
const depLbl = el('label', null, 'Qual a dependência'); depLbl.htmlFor = 'ci-dep-txt';
const depPessoaLbl = el('label', null, 'Colaborador da área dependente'); depPessoaLbl.htmlFor = 'ci-dep-pessoa';
const depSalvar = btn('btn btn-g', 'Salvar dependência');
const depTxtW = el('div', 'fg'); depTxtW.append(depLbl, depTxt);
const depPessoaW = el('div', 'fg'); depPessoaW.append(depPessoaLbl, depPessoa);
const depActs = el('div', 'acts'); depActs.append(btn('btn btn-o', 'Cancelar', () => { depEditor.hidden = true; }), depSalvar);
depEditor.append(el('b', null, 'De quais áreas a meta depende?'), depSel.el, depTxtW, depPessoaW, depErr, depActs);
const ajustarDepTxt = () => { const ok = !!depSel.valor().length; depTxt.disabled = !ok; depPessoa.disabled = !ok; };
depSel.el.addEventListener('change', ajustarDepTxt);
let depMeta = null;
const abrirEditorDep = (m) => {
  depMeta = m.id; depSel.definir(areasDe(m), m.area); depTxt.value = m.dependencia || ''; depPessoa.value = m.depende_pessoa || '';
  ajustarDepTxt(); depErr.hidden = true; depEditor.hidden = false;
};
depSalvar.addEventListener('click', async () => {
  const areas = depSel.valor();
  depSalvar.disabled = true;
  try {
    await S.api.update('metas', depMeta, {depende_areas: areas, dependencia: areas.length ? depTxt.value.trim() : '', depende_pessoa: areas.length ? depPessoa.value.trim() : ''});
    depEditor.hidden = true; aviso(areas.length ? 'Dependência salva.' : 'Dependência removida.');
    const m = M.metaMap.get(depMeta); if (m) renderCiInfo(m);
    if (S.ref) carregarHistorico(histMeta, S.ref.tipo, S.ref.id, false);
  } catch (err) { erroForm('#ci-dep-err', err); }
  depSalvar.disabled = false;
});
const renderCiInfo = (m) => {
  const linha = el('div', 'dep-linha');
  const selo = seloDependencia(m); if (selo) linha.append(selo);
  if (podeMeta(m)) linha.append(btn('lnk', areasDe(m).length ? 'Editar dependência' : '+ Depende de outra área', () => abrirEditorDep(m)));
  const out = [];
  if (linha.childNodes.length) out.push(linha);
  out.push(depEditor);
  if (m.como_realizar) { const p = el('p', 'como'); p.append(el('b', null, 'Como será realizada: '), m.como_realizar); out.push(p); }
  ciInfo.replaceChildren(...out);
};

const removerCheckin = async (c) => {
  if (!confirm('Remover este registro do histórico? Ele deixa de contar no avanço.')) return;
  try { await S.api.remove('checkins', c.id); fechar($('#dlg-ci')); aviso('Registro removido.'); }
  catch (err) { aviso(err.message, true); }
};
const erroForm = (sel, err) => { const p = $(sel); p.textContent = err && err.status && err.status < 500 ? err.message : 'Não foi salvo. Tente de novo em instantes.'; p.hidden = false; };
$('#ci-cancel').addEventListener('click', () => fechar($('#dlg-ci')));
$('#form-ci').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!S.ref || !S.api) { $('#ci-err').hidden = false; return; }
  const feito = $('#ci-feito').value.trim(), proximo = $('#ci-prox').value.trim(), imp = $('#ci-imp').value.trim();
  const row = {ref: S.ref.tipo + ':' + S.ref.id, tipo: S.ref.tipo, meta_id: S.ref.meta, status: $('#ci-status').value,
    realizado: $('#ci-real-w').hidden ? null : lerValor($('#ci-real')), feito: feito.slice(0, 800), proximo: proximo.slice(0, 600), impedimentos: imp.slice(0, 600),
    por: S.uid || '', nome: S.meuNome || '', em: new Date().toISOString()};
  $('#ci-save').disabled = true;
  try { await S.api.add('checkins', row); fechar($('#dlg-ci')); aviso('Check-in salvo e visível para o time.'); }
  catch (err) { erroForm('#ci-err', err); }
  $('#ci-save').disabled = false;
});

// ---------- nova ação ----------
const abrirNovaAcao = (metaId) => {
  const m = M.metaMap.get(metaId); if (!m || !podeMeta(m)) return;
  S.acMeta = metaId; $('#ac-meta').textContent = m.area + ' · ' + m.indicador;
  $('#ac-per').value = S.tri; $('#ac-alvo').value = ''; $('#ac-txt').value = ''; $('#ac-err').hidden = true; abrir($('#dlg-ac'));
};
$('#ac-cancel').addEventListener('click', () => fechar($('#dlg-ac')));
$('#form-ac').addEventListener('submit', async (e) => {
  e.preventDefault();
  const m = M.metaMap.get(S.acMeta), txt = $('#ac-txt').value.trim();
  if (!m || !S.api) { $('#ac-err').hidden = false; return; }
  if (!txt) { $('#ac-txt').focus(); return; }
  $('#ac-save').disabled = true;
  try {
    await S.api.add('acoes', {meta_id: m.id, periodo: $('#ac-per').value, acao: txt.slice(0, 400), alvo: num($('#ac-alvo').value), unidade: m.unidade || '',
      responsavel: S.meuNome || m.responsavel, status: 'Não iniciado', por: S.uid || '', em: new Date().toISOString()});
    S.abertos.add(m.id); fechar($('#dlg-ac')); render(); aviso('Ação adicionada ao plano.');
  } catch (err) { erroForm('#ac-err', err); }
  $('#ac-save').disabled = false;
});


// ---------- conexão com a API ----------
const conectar = async () => {
  const api = window.PM_API;
  if (!api) { S.conectado = false; render(); return; }
  S.api = api;
  try { const u = await api.user(); if (u) { S.uid = u.id; S.admin = !!u.isAdmin; S.precisaNome = !!u.precisaNome; } } catch (e) {}
  S.conectado = true;
  let perguntou = false;
  api.subscribe('vinculos', (rows) => {
    S.vinculos = {}; rows.forEach((v) => { if (v && v.nome) S.vinculos[v.id] = v.nome; });
    S.meuNome = (S.uid && S.vinculos[S.uid]) || '';
    render();
    let adiado = false; try { adiado = localStorage.getItem('pm-quem-adiado') === '1'; } catch (e) {}
    if (!perguntou && !S.meuNome && S.uid && (!adiado || S.precisaNome) && !S.admin) { perguntou = true; abrirQuem(); }
  });
  api.subscribe('metas', () => render());
  api.subscribe('checkins', (rows) => { S.checkins = rows; render(); });
  api.subscribe('acoes', (rows) => { S.extras = rows; render(); });
  render();
};

window.PM = {
  S, get M() { return M; }, $, $$, el, btn, bar, st, fmt, quando, iniciais, media, num, COR, PER, PER_NOME, PER_CURTO, PER_SUB, AGORA,
  separa, canon, temPessoa, PESSOAS, podeMeta, podeAcao, podeRemoverAcao, nomeDe, progCards, rotuloRef, blocoTexto, itemFeed,
  render, aviso, abrir, fechar, erroForm, abrirQuem, abrirCheckin, abrirNovaAcao, conectar, carregarHistorico, carregarHistoricoMeta, seloDependencia, seletorAreas, prepararValor, escreverValor, lerValor
};
$('#sair-btn')?.addEventListener('click', () => window.PM_API && window.PM_API.sair());
})();
