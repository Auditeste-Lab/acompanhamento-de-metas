import { fileURLToPath } from 'node:url';
import cookie from '@fastify/cookie';
import fstatic from '@fastify/static';
import { eq } from 'drizzle-orm';
import Fastify from 'fastify';
import { senhaConfere } from './auth/senha.js';
import { COOKIE, criarSessao, encerrarSessao, usuarioDaSessao } from './auth/sessao.js';
import type { Db } from './db/client.js';
import { usuarios } from './db/schema.js';
import { rotasApi } from './rotas/api.js';
import { loginBody } from './rotas/validacao.js';

const WEB = fileURLToPath(new URL('../web', import.meta.url));

export async function criarApp(db: Db, opts: { producao: boolean; log?: boolean }) {
  const app = Fastify({
    logger: opts.log === false ? false : { redact: ['req.headers.cookie', 'req.body.senha'] },
    trustProxy: true,
  });

  await app.register(cookie);
  app.decorateRequest('usuario', null);
  app.addHook('onRequest', async (req) => {
    req.usuario = await usuarioDaSessao(db, req.cookies[COOKIE]);
  });

  const opcoesCookie = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: opts.producao };

  app.post('/api/login', async (req, reply) => {
    const r = loginBody.safeParse(req.body ?? {});
    const falha = () => reply.code(401).send({ erro: 'Usuário ou senha incorretos.' });
    if (!r.success) return falha();
    const [u] = await db.select().from(usuarios).where(eq(usuarios.login, r.data.login.toLowerCase()));
    if (!u || !(await senhaConfere(u.senhaHash, r.data.senha))) return falha();
    const s = await criarSessao(db, u.id);
    reply.setCookie(COOKIE, s.token, { ...opcoesCookie, maxAge: s.maxAge });
    return { ok: true };
  });

  app.post('/api/logout', async (req, reply) => {
    await encerrarSessao(db, req.cookies[COOKIE]);
    reply.clearCookie(COOKIE, opcoesCookie);
    return { ok: true };
  });

  app.get('/saude', async () => ({ ok: true }));

  await app.register(async (api) => rotasApi(api, db));

  await app.register(fstatic, { root: WEB, index: ['index.html'] });
  app.get('/', async (req, reply) => reply.redirect(req.usuario ? '/visao-geral/' : '/login.html'));

  return app;
}
