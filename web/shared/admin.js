/* Gestão: incluir, editar e remover metas (responsável e administrador), editar ações (administrador)
   e remover ação criada pelo próprio contribuidor. A permissão é validada também no servidor (DOCS/adr/ADR-002 e ADR-003). */
(() => {
'use strict';
const {S, $, el, btn, aviso, abrir, fechar, erroForm, PESSOAS, PER_NOME, podeMeta, podeRemoverAcao, num} = window.PM;
const STATUS = ['Não iniciado', 'Em andamento', 'Concluído', 'Atrasado'];
const PRAZOS = [['T1', '1º trimestre'], ['T2', '2º trimestre'], ['T3', '3º trimestre'], ['T4', '4º trimestre'], ['Ano', 'Ano (dez/2027)']];
const CICLOS = ['Anual', 'Trimestral', 'Mensal', 'Semanal', 'Marco', 'Contínuo'];

const opcoes = (lista) => lista.map((o) => Array.isArray(o) ? new Option(o[1], o[0]) : new Option(o, o));
const campo = (id, rotulo, ctl) => { const d = el('div', 'fg'); const l = el('label', null, rotulo); l.htmlFor = id; ctl.id = id; d.append(l, ctl); return d; };
const input = (tipo) => { const i = el('input'); i.type = tipo || 'text'; if (tipo === 'number') { i.step = 'any'; i.inputMode = 'decimal'; } return i; };
const select = (lista) => { const s = el('select'); s.append(...opcoes(lista)); return s; };
const lista = (id, valores) => { const d = el('datalist'); d.id = id; d.append(...valores.map((v) => new Option(v))); return d; };
const linha = (cls, ...filhos) => { const d = el('div', cls); d.append(...filhos); return d; };

// ---------- diálogo da meta ----------
const dm = el('dialog', 'dlg'); dm.setAttribute('aria-labelledby', 'mt-t');
const fm = el('form', 'card'); fm.noValidate = true;
const f = {
  area: input(), sub: input(), indicador: input(), meta: input(), alvo: input('number'), unidade: input(),
  direcao: select([['max', 'Quanto maior, melhor'], ['min', 'Quanto menor, melhor']]), ciclo: select(CICLOS), prazo: select(PRAZOS),
  responsavel: input(), status_pe: select(STATUS), detalhe: el('textarea'),
  como_realizar: el('textarea'), dependencia: input(), depende_pessoa: input()
};
f.como_realizar.maxLength = 2000; f.dependencia.maxLength = 400; f.depende_pessoa.maxLength = 120;
f.como_realizar.placeholder = 'Passos, entregas e rotina de acompanhamento que levam ao resultado';
f.dependencia.placeholder = 'Ex.: previsão de vendas do Comercial até o dia 5';
f.depende_pessoa.placeholder = 'Nome do colaborador';
const depAreas = window.PM.seletorAreas();
const ajustarDependencia = () => { const ok = !!depAreas.valor().length; f.dependencia.disabled = !ok; f.depende_pessoa.disabled = !ok; };
depAreas.el.addEventListener('change', ajustarDependencia);
const campoAreas = el('div', 'fg');
const lblAreas = el('span', 'lbl', 'Depende de outra área? Selecione uma ou mais');
campoAreas.append(lblAreas, depAreas.el);
f.area.setAttribute('list', 'mt-areas'); f.responsavel.setAttribute('list', 'mt-pessoas'); f.unidade.setAttribute('list', 'mt-unidades');
f.unidade.placeholder = 'vazio = quantidade';
const mtTitulo = el('h2', null, 'Nova meta'); mtTitulo.id = 'mt-t';
const mtPerfil = el('p', 'eyebrow', 'Administrador');
const mtNota = el('p', 'nota', 'Cada alteração fica no histórico da meta, com o valor anterior.');
const mtErr = el('p', 'err'); mtErr.id = 'mt-err'; mtErr.hidden = true;
const mtSalvar = btn('btn btn-g', 'Salvar meta'); mtSalvar.type = 'submit';
fm.append(
  linha(null, mtPerfil, mtTitulo, mtNota),
  linha('two', campo('mt-area', 'Área', f.area), campo('mt-sub', 'Subgrupo', f.sub)),
  campo('mt-ind', 'Indicador', f.indicador),
  linha('two', campo('mt-meta', 'Meta (como escrita no PE)', f.meta), campo('mt-resp', 'Responsável', f.responsavel)),
  linha('three', campo('mt-alvo', 'Valor numérico', f.alvo), campo('mt-un', 'Unidade', f.unidade), campo('mt-dir', 'Direção', f.direcao)),
  linha('three', campo('mt-ciclo', 'Ciclo', f.ciclo), campo('mt-prazo', 'Prazo', f.prazo), campo('mt-st', 'Status inicial', f.status_pe)),
  campo('mt-det', 'Detalhe', f.detalhe),
  campo('mt-como', 'Como sua meta será realizada', f.como_realizar),
  campoAreas, campo('mt-dep', 'Qual a dependência', f.dependencia), campo('mt-dep-pessoa', 'Colaborador da área dependente', f.depende_pessoa),
  mtErr,
  linha('acts', btn('btn btn-o', 'Cancelar', () => fechar(dm)), mtSalvar),
  lista('mt-areas', [...new Set(window.PM_METAS.map((m) => m.area))]), lista('mt-pessoas', PESSOAS), lista('mt-unidades', ['R$', '%', 'x', 'º dia útil'])
);
dm.append(fm); document.body.append(dm);
dm.addEventListener('click', (e) => { if (e.target === dm) fechar(dm); });
let metaEditando = null;

const abrirMeta = (id, foco) => {
  const m = id ? window.PM.M.metaMap.get(id) : null;
  if (!S.admin && !S.meuNome) { aviso('Escolha seu nome no topo da página para incluir ou editar suas metas.', true); return; }
  if (m && !podeMeta(m)) return;
  metaEditando = m ? m.id : null;
  mtTitulo.textContent = m ? 'Editar meta' : 'Nova meta';
  mtPerfil.textContent = S.admin ? 'Administrador' : 'Sua meta';
  Object.entries(f).forEach(([k, c]) => { c.value = m ? (m[k] ?? '') : ''; });
  depAreas.definir(m ? m.depende_areas : [], m ? m.area : null);
  ajustarDependencia();
  if (!m) { f.direcao.value = 'max'; f.ciclo.value = 'Anual'; f.prazo.value = 'Ano'; f.status_pe.value = 'Não iniciado'; if (!S.admin) f.responsavel.value = S.meuNome; }
  else f.status_pe.value = window.PM_METAS.find((x) => x.id === m.id)?.status_pe || 'Não iniciado';
  mtErr.hidden = true; abrir(dm); (f[foco] || f.area).focus();
};
fm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const obrig = ['area', 'indicador', 'meta', 'responsavel'].find((k) => !f[k].value.trim());
  if (obrig) { f[obrig].focus(); return; }
  if (!S.admin && !window.PM.temPessoa(f.responsavel.value, S.meuNome)) {
    mtErr.textContent = 'Mantenha seu nome no responsável. Para passar a meta a outra pessoa, fale com o administrador.'; mtErr.hidden = false; f.responsavel.focus(); return;
  }
  const body = {};
  Object.entries(f).forEach(([k, c]) => { body[k] = k === 'alvo' ? num(c.value) : c.value.trim(); });
  body.depende_areas = depAreas.valor().filter((a) => a !== body.area);
  if (!body.depende_areas.length) { body.dependencia = ''; body.depende_pessoa = ''; }
  mtSalvar.disabled = true;
  try {
    if (metaEditando) await S.api.update('metas', metaEditando, body); else await S.api.add('metas', body);
    fechar(dm); fechar($('#dlg-ci')); aviso(metaEditando ? 'Meta atualizada.' : 'Meta incluída.');
  } catch (err) { erroForm('#mt-err', err); }
  mtSalvar.disabled = false;
});

// ---------- diálogo da ação ----------
const da = el('dialog', 'dlg'); da.setAttribute('aria-labelledby', 'ae-t');
const fa = el('form', 'card'); fa.noValidate = true;
const g = {periodo: select(PRAZOS.map(([v]) => [v, PER_NOME[v]])), alvo: input('number'), acao: el('textarea'), responsavel: input(), status: select(STATUS)};
g.responsavel.setAttribute('list', 'mt-pessoas'); g.responsavel.placeholder = 'vazio = responsável da meta';
const aeMeta = el('p', 'eyebrow', '—');
const aeErr = el('p', 'err'); aeErr.id = 'ae-err'; aeErr.hidden = true;
const aeSalvar = btn('btn btn-g', 'Salvar ação'); aeSalvar.type = 'submit';
const aeTitulo = el('h2', null, 'Editar ação'); aeTitulo.id = 'ae-t';
fa.append(
  linha(null, aeMeta, aeTitulo),
  linha('two', campo('ae-per', 'Período', g.periodo), campo('ae-alvo', 'Meta do período', g.alvo)),
  campo('ae-txt', 'O que será feito', g.acao),
  linha('two', campo('ae-resp', 'Responsável', g.responsavel), campo('ae-st', 'Status inicial', g.status)),
  aeErr,
  linha('acts', btn('btn btn-o', 'Cancelar', () => fechar(da)), aeSalvar)
);
da.append(fa); document.body.append(da);
da.addEventListener('click', (e) => { if (e.target === da) fechar(da); });
let acaoEditando = null;

const abrirEditarAcao = (id) => {
  const a = window.PM.M.acaoMap.get(id); if (!a) return;
  const orig = S.extras.find((x) => x.id === id) || a;
  acaoEditando = id;
  aeMeta.textContent = a.meta.area + ' · ' + a.meta.indicador;
  g.periodo.value = orig.periodo; g.alvo.value = orig.alvo ?? ''; g.acao.value = orig.acao; g.responsavel.value = orig.responsavel || ''; g.status.value = orig.status || 'Não iniciado';
  aeErr.hidden = true; abrir(da); g.acao.focus();
};
fa.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!g.acao.value.trim()) { g.acao.focus(); return; }
  aeSalvar.disabled = true;
  try {
    await S.api.update('acoes', acaoEditando, {periodo: g.periodo.value, alvo: num(g.alvo.value), acao: g.acao.value.trim(), responsavel: g.responsavel.value.trim(), status: g.status.value});
    fechar(da); fechar($('#dlg-ci')); aviso('Ação atualizada.');
  } catch (err) { erroForm('#ae-err', err); }
  aeSalvar.disabled = false;
});

// ---------- diálogo de correção do check-in ----------
const dc = el('dialog', 'dlg'); dc.setAttribute('aria-labelledby', 'cc-t');
const fc = el('form', 'card'); fc.noValidate = true;
const h = {status: select(STATUS), realizado: input('number'), feito: el('textarea'), proximo: el('textarea'), impedimentos: el('textarea')};
h.feito.maxLength = 800; h.proximo.maxLength = 600; h.impedimentos.maxLength = 600;
const ccQuem = el('p', 'eyebrow', '—');
const ccTitulo = el('h2', null, 'Corrigir registro'); ccTitulo.id = 'cc-t';
const ccReal = campo('cc-real', 'Realizado', h.realizado);
const ccErr = el('p', 'err'); ccErr.id = 'cc-err'; ccErr.hidden = true;
const ccSalvar = btn('btn btn-g', 'Salvar correção'); ccSalvar.type = 'submit';
fc.append(
  linha(null, ccQuem, ccTitulo, el('p', 'nota', 'Autor e data do registro não mudam; ele passa a aparecer como corrigido.')),
  linha('two', campo('cc-st', 'Status', h.status), ccReal),
  campo('cc-feito', 'O que foi feito', h.feito),
  campo('cc-prox', 'Próximo passo', h.proximo),
  campo('cc-imp', 'Impedimentos', h.impedimentos),
  ccErr,
  linha('acts', btn('btn btn-o', 'Cancelar', () => fechar(dc)), ccSalvar)
);
dc.append(fc); document.body.append(dc);
dc.addEventListener('click', (e) => { if (e.target === dc) fechar(dc); });
let checkinEditando = null;

const abrirCorrigirCheckin = (c, {un, valor}) => {
  checkinEditando = c.id;
  ccQuem.textContent = window.PM.nomeDe(c) + ' · ' + window.PM.quando(c.em);
  ccReal.hidden = !valor && c.realizado == null;
  ccReal.querySelector('label').textContent = 'Realizado' + (un ? ' (' + un + ')' : '');
  h.status.value = c.status || 'Não iniciado';
  window.PM.prepararValor(h.realizado, un); window.PM.escreverValor(h.realizado, c.realizado);
  h.feito.value = c.feito || ''; h.proximo.value = c.proximo || ''; h.impedimentos.value = c.impedimentos || '';
  ccErr.hidden = true; abrir(dc); h.feito.focus();
};
fc.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {status: h.status.value, feito: h.feito.value.trim(), proximo: h.proximo.value.trim(), impedimentos: h.impedimentos.value.trim()};
  if (!ccReal.hidden) body.realizado = window.PM.lerValor(h.realizado);
  ccSalvar.disabled = true;
  try { await S.api.update('checkins', checkinEditando, body); fechar(dc); fechar($('#dlg-ci')); aviso('Registro corrigido.'); }
  catch (err) { erroForm('#cc-err', err); }
  ccSalvar.disabled = false;
});

// ---------- remoções ----------
const dlgMotivo = el('dialog', 'dlg'); dlgMotivo.setAttribute('aria-labelledby', 'mot-t');
const formMotivo = el('form', 'card'); formMotivo.noValidate = true;
const motTitulo = el('h2', null, 'Motivo da exclusão'); motTitulo.id = 'mot-t';
const motSub = el('p', 'sub');
const motCampo = input(); motCampo.id = 'mot-txt'; motCampo.maxLength = 200; motCampo.placeholder = 'Ex.: Meta duplicada no planejamento';
const motErr = el('p', 'err'); motErr.hidden = true;
const motSalvar = btn('btn btn-g', 'Remover meta'); motSalvar.type = 'submit';
formMotivo.append(motTitulo, motSub, campo('mot-txt', 'Motivo (somente letras)', motCampo), motErr,
  linha('acts', btn('btn btn-o', 'Cancelar', () => fechar(dlgMotivo)), motSalvar));
dlgMotivo.append(formMotivo); document.body.append(dlgMotivo);
dlgMotivo.addEventListener('click', (e) => { if (e.target === dlgMotivo) fechar(dlgMotivo); });
let metaRemovendo = null;
formMotivo.addEventListener('submit', async (e) => {
  e.preventDefault();
  const motivo = motCampo.value.trim();
  if (!motivo) { motErr.textContent = 'Informe o motivo da exclusão.'; motErr.hidden = false; motCampo.focus(); return; }
  motSalvar.disabled = true;
  try { await S.api.remove('metas', metaRemovendo, {motivo}); fechar(dlgMotivo); fechar($('#dlg-ci')); aviso('Meta removida.'); }
  catch (err) { motErr.textContent = err && err.message ? err.message : 'Não foi possível remover.'; motErr.hidden = false; }
  motSalvar.disabled = false;
});
const removerMeta = async (m) => {
  if (!S.admin) {
    metaRemovendo = m.id; motSub.textContent = `A meta "${m.indicador}" e o plano de ações dela deixam de aparecer. O histórico guarda o motivo.`;
    motCampo.value = ''; motErr.hidden = true; abrir(dlgMotivo); motCampo.focus(); return;
  }
  if (!confirm(`Remover a meta "${m.indicador}" e o plano de ações dela? Ela deixa de aparecer no painel; o histórico guarda como ela estava.`)) return;
  try { await S.api.remove('metas', m.id); fechar($('#dlg-ci')); aviso('Meta removida.'); } catch (err) { aviso(err.message, true); }
};
const removerAcao = async (a) => {
  if (!confirm(`Remover a ação "${a.acao}" do plano?`)) return;
  try { await S.api.remove('acoes', a.id); fechar($('#dlg-ci')); aviso('Ação removida.'); } catch (err) { aviso(err.message, true); }
};

// ---------- barra de gestão dentro do check-in ----------
const barra = el('div', 'adm'); barra.id = 'ci-adm';
$('#form-ci').firstElementChild.after(barra);
window.PM.aoAbrirCheckin = (tipo, id) => {
  barra.replaceChildren();
  const m = tipo === 'm' ? window.PM.M.metaMap.get(id) : null;
  if (m && podeMeta(m)) {
    barra.append(el('b', null, 'Gestão da meta'), btn('lnk', 'Editar meta', () => abrirMeta(m.id)), btn('lnk lnk-del', 'Remover meta', () => removerMeta(m)));
  }
  if (tipo === 'a') {
    const a = window.PM.M.acaoMap.get(id);
    if (S.admin) barra.append(el('b', null, 'Gestão da ação'), btn('lnk', 'Editar ação', () => abrirEditarAcao(a.id)));
    if (podeRemoverAcao(a)) { if (!S.admin) barra.append(el('b', null, 'Ação criada por você')); barra.append(btn('lnk lnk-del', 'Remover ação', () => removerAcao(a))); }
  }
};

Object.assign(window.PM, {abrirMeta, removerMeta, abrirEditarAcao, abrirCorrigirCheckin});
})();
