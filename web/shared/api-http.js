/* Adaptador da API real (mesma interface do protótipo: user, subscribe, add, set) + inicialização da tela.
   Uso: <script src="../shared/api-http.js" data-scripts="../shared/core.js,../shared/admin.js,tela.js"></script>
   Carrega usuário e dados antes de core.js, porque o core lê PM_METAS ao iniciar. */
(() => {
  'use strict';
  const URLS = {metas: '/api/metas', acoes: '/api/acoes', checkins: '/api/checkins', vinculos: '/api/vinculos'};
  const req = async (method, url, body) => {
    const r = await fetch(url, {method, credentials: 'same-origin', headers: body ? {'Content-Type': 'application/json'} : {}, body: body ? JSON.stringify(body) : undefined});
    if (r.status === 401) { location.replace('/login.html'); throw new Error('Sessão expirada.'); }
    if (!r.ok) { let msg = 'Não foi possível concluir.'; try { msg = (await r.json()).erro || msg; } catch (e) {} const err = new Error(msg); err.status = r.status; throw err; }
    return r.status === 204 ? null : r.json();
  };
  const cache = {}, subs = {};
  const avisar = (c) => (subs[c] || []).forEach((cb) => cb(cache[c]));
  const atualizar = async (c) => {
    cache[c] = await req('GET', URLS[c]);
    if (c === 'metas') window.PM_METAS = cache[c];
    avisar(c);
  };
  const tudo = () => Promise.all(Object.keys(URLS).map((c) => atualizar(c).catch(() => {})));
  let me = null;

  window.PM_API = {
    user: async () => me && {id: me.id, isAdmin: me.isAdmin, nome: me.nome, precisaNome: !!me.precisaNome},
    subscribe: (c, cb) => {
      (subs[c] = subs[c] || []).push(cb);
      if (cache[c]) setTimeout(() => cb(cache[c]), 0); else atualizar(c).catch(() => {});
      return () => { subs[c] = subs[c].filter((f) => f !== cb); };
    },
    add: async (c, row) => { const r = await req('POST', URLS[c], row); await atualizar(c); return r && r.id; },
    set: async (c, id, row) => { await req('PUT', URLS[c] + '/' + encodeURIComponent(id), row); await atualizar(c); },
    update: async (c, id, patch) => { const r = await req('PATCH', URLS[c] + '/' + encodeURIComponent(id), patch); await tudo(); return r; },
    remove: async (c, id, body) => { await req('DELETE', URLS[c] + '/' + encodeURIComponent(id), body); await tudo(); },
    correcoes: (checkinId) => req('GET', URLS.checkins + '/' + encodeURIComponent(checkinId) + '/correcoes'),
    historicoMeta: (metaId) => req('GET', URLS.metas + '/' + encodeURIComponent(metaId) + '/historico'),
    historicoAcao: (acaoId) => req('GET', URLS.acoes + '/' + encodeURIComponent(acaoId) + '/historico'),
    metasRemovidas: () => req('GET', '/api/metas-removidas'),
    refresh: tudo,
    senha: (body) => req('POST', '/api/senha', body),
    sair: async () => { try { await req('POST', '/api/logout'); } finally { location.replace('/login.html'); } }
  };

  const carregar = (src) => new Promise((ok, falha) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => falha(new Error('Falha ao carregar ' + src));
    document.body.append(s);
  });
  const scripts = (document.currentScript.dataset.scripts || '').split(',').map((s) => s.trim()).filter(Boolean);

  (async () => {
    me = await req('GET', '/api/me');
    await tudo();
    window.PM_METAS = cache.metas || [];
    for (const s of scripts) await carregar(s);
    setInterval(() => { if (!document.hidden) tudo(); }, 20000);
  })().catch((e) => { if (e && e.message !== 'Sessão expirada.') console.error(e); });
})();
