/* Adaptador de API para desenvolvimento local (sem backend).
   Guarda tudo no localStorage do navegador e simula o usuário logado.
   Parâmetros de URL para testar:
     ?usuario=u-leandro   (padrão; Leandro Parreira, admin)
     ?usuario=u-amanda    (Amanda Man, contribuidora)
     ?usuario=u-novo      (primeiro acesso: ainda não escolheu o nome)
     ?admin=0|1           (força o perfil)
     ?limpar=1            (apaga os dados de teste e recria os exemplos)
   Interface que o backend real deve oferecer (ver dados/MODELO-DE-DADOS.md):
     user()                      -> Promise<{id, isAdmin}>
     subscribe(colecao, cb)      -> cb(rows[]) agora e a cada mudança; colecao: 'vinculos' | 'checkins' | 'acoes'
     add(colecao, row)           -> Promise<id>
     set(colecao, id, row)       -> Promise<void> */
(() => {
  const q = new URLSearchParams(location.search);
  const PREF = 'pm-mock-';
  const EXEMPLO = {
    vinculos: [{id: 'u-leandro', nome: 'Leandro Parreira', em: '2027-01-05T12:00:00Z'}, {id: 'u-amanda', nome: 'Amanda Man', em: '2027-01-05T12:00:00Z'}],
    checkins: [
      {id: 'ex1', ref: 'a:E02-T1', tipo: 'a', meta_id: 'E02', status: 'Em andamento', realizado: 22, feito: 'Testes de Google Ads em QA SAP e IA', proximo: 'Medir o custo por lead e propor verba', impedimentos: '', por: 'u-leandro', nome: 'Leandro Parreira', em: '2027-02-03T14:00:00Z'},
      {id: 'ex2', ref: 'a:E01-T1', tipo: 'a', meta_id: 'E01', status: 'Em andamento', realizado: 180000, feito: 'Duas oportunidades de Squads abertas no CRM', proximo: 'Campanha para contas de grande porte', impedimentos: 'Verba de mídia ainda não aprovada', por: 'u-leandro', nome: 'Leandro Parreira', em: '2027-02-10T15:30:00Z'},
      {id: 'ex3', ref: 'a:F1-T1', tipo: 'a', meta_id: 'F1', status: 'Em andamento', realizado: 300000, feito: 'Contrato DASA assinado', proximo: 'Negociação Obramax', impedimentos: '', por: 'u-amanda', nome: 'Amanda Man', em: '2027-02-12T11:00:00Z'}
    ],
    acoes: []
  };
  if (q.get('limpar') === '1') Object.keys(EXEMPLO).forEach((c) => localStorage.removeItem(PREF + c));
  const ler = (c) => { try { const v = JSON.parse(localStorage.getItem(PREF + c)); if (Array.isArray(v)) return v; } catch (e) {} localStorage.setItem(PREF + c, JSON.stringify(EXEMPLO[c] || [])); return [...(EXEMPLO[c] || [])]; };
  const gravar = (c, rows) => { localStorage.setItem(PREF + c, JSON.stringify(rows)); avisar(c); };
  const subs = {};
  const avisar = (c) => (subs[c] || []).forEach((cb) => cb(ler(c)));
  window.addEventListener('storage', (e) => { if (e.key && e.key.startsWith(PREF)) avisar(e.key.slice(PREF.length)); });
  const uid = q.get('usuario') || 'u-leandro';
  const isAdmin = q.has('admin') ? q.get('admin') === '1' : uid === 'u-leandro';
  window.PM_API = {
    user: async () => ({id: uid, isAdmin}),
    subscribe: (c, cb) => { (subs[c] = subs[c] || []).push(cb); setTimeout(() => cb(ler(c)), 30); return () => { subs[c] = subs[c].filter((f) => f !== cb); }; },
    add: async (c, row) => { const id = Math.random().toString(36).slice(2, 12); gravar(c, [...ler(c), {...row, id}]); return id; },
    set: async (c, id, row) => { gravar(c, [...ler(c).filter((r) => r.id !== id), {...row, id}]); }
  };
})();
