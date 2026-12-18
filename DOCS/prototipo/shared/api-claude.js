/* Referência: adaptador usado no protótipo hospedado no Claude (artifact com banco de dados).
   Não é necessário para o desenvolvimento; mostra como a mesma interface foi atendida.
   Regras de acesso usadas no protótipo:
     checkins: leitura todos · escrita contribuidores
     acoes:    leitura todos · escrita contribuidores
     vinculos: leitura todos · escrita admin; cada usuário escreve só o próprio documento (vinculos/{id do usuário}) */
(() => {
  let dbP = null, userP = null;
  const db = () => (dbP = dbP || (window.claude?.use?.('db') ?? Promise.resolve(null)));
  const usr = () => (userP = userP || (window.claude?.use?.('user') ?? Promise.resolve(null)));
  window.PM_API = {
    user: async () => { const u = await usr(); if (!u) return null; return {id: await u.id(), isAdmin: !!(await u.canEdit())}; },
    subscribe: (c, cb) => { db().then((d) => d && d.collection(c).onSnapshot((snap) => cb(snap.docs.map((x) => ({id: x.id, ...x.data()}))), () => {})); },
    add: async (c, row) => { const d = await db(); const r = await d.collection(c).add(row); return r && r.id; },
    set: async (c, id, row) => { const d = await db(); await d.doc(c + '/' + id).set(row); }
  };
})();
