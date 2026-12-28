import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import cookie from '@fastify/cookie';
import fstatic from '@fastify/static';
import { eq, or } from 'drizzle-orm';
import Fastify from 'fastify';
import { gerarHash, senhaConfere } from './auth/senha.js';
import { COOKIE, criarSessao, encerrarSessao, usuarioDaSessao } from './auth/sessao.js';
import type { Db } from './db/client.js';
import { usuarios } from './db/schema.js';
import { rotasApi } from './rotas/api.js';
import { cadastroBody, loginBody } from './rotas/validacao.js';

const WEB = fileURLToPath(new URL('../web', import.meta.url));

export async function criarApp(db: Db, opts: { producao: boolean; log?: boolean; dominioCadastro?: string }) {
  const dominio = (opts.dominioCadastro ?? 'auditeste.com.br').toLowerCase();
  const app = Fastify({
    logger: opts.log === false ? false : { redact: ['req.headers.cookie', 'req.body.senha', 'req.body.confirmacao'] },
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
    const id = r.data.login.toLowerCase();
    const [u] = await db.select().from(usuarios).where(id.includes('@') ? eq(usuarios.email, id) : eq(usuarios.login, id));
    if (!u || !(await senhaConfere(u.senhaHash, r.data.senha))) return falha();
    const s = await criarSessao(db, u.id);
    reply.setCookie(COOKIE, s.token, { ...opcoesCookie, maxAge: s.maxAge });
    return { ok: true };
  });

  app.post('/api/cadastro', async (req, reply) => {
    const r = cadastroBody.safeParse(req.body ?? {});
    if (!r.success) {
      const campo = String(r.error.issues[0]?.path[0] ?? '');
      const msg: Record<string, string> = {
        email: 'Informe um e-mail válido.',
        login: 'Usuário deve ter de 3 a 40 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.',
        senha: 'A senha deve ter pelo menos 8 caracteres.',
        confirmacao: 'As senhas não conferem.',
      };
      return reply.code(400).send({ erro: msg[campo] ?? 'Dados inválidos.', campo });
    }
    const { email, login, senha } = r.data;
    if (!email.endsWith('@' + dominio)) {
      return reply.code(400).send({ erro: `Use seu e-mail @${dominio}.`, campo: 'email' });
    }
    const jaExiste = () => reply.code(409).send({ erro: 'Já existe uma conta com esse usuário ou e-mail.' });
    const [dup] = await db.select({ id: usuarios.id }).from(usuarios).where(or(eq(usuarios.login, login), eq(usuarios.email, email)));
    if (dup) return jaExiste();
    const id = 'u-' + randomUUID();
    try {
      await db.insert(usuarios).values({ id, login, email, nomeExibicao: login, perfil: 'contribuidor', senhaHash: await gerarHash(senha) });
    } catch (e) {
      const pg = e as { code?: string; cause?: { code?: string } };
      if ((pg.code ?? pg.cause?.code) === '23505') return jaExiste();
      throw e;
    }
    const s = await criarSessao(db, id);
    reply.setCookie(COOKIE, s.token, { ...opcoesCookie, maxAge: s.maxAge });
    return reply.code(201).send({ id, login });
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
