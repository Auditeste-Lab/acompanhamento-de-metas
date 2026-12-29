import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import cookie from '@fastify/cookie';
import fstatic from '@fastify/static';
import { and, eq, gt, isNull } from 'drizzle-orm';
import Fastify from 'fastify';
import { criarEnviarEmail, hashToken, novoToken, type EnviarEmail } from './auth/email.js';
import { gerarHash, senhaConfere } from './auth/senha.js';
import { COOKIE, criarSessao, encerrarSessao, usuarioDaSessao } from './auth/sessao.js';
import type { Db } from './db/client.js';
import { loginFalhas, redefinicoesSenha, usuarios } from './db/schema.js';
import { rotasApi } from './rotas/api.js';
import { cadastroBody, loginBody, redefinirPedidoBody, redefinirSenhaBody } from './rotas/validacao.js';

const WEB = fileURLToPath(new URL('../web', import.meta.url));
const LIMITE_FALHAS = 5;
const RESET_MS = 60 * 60 * 1000;

export async function criarApp(db: Db, opts: {
  producao: boolean;
  log?: boolean;
  dominioCadastro?: string;
  appUrl?: string;
  enviarEmail?: EnviarEmail;
}) {
  const dominio = (opts.dominioCadastro ?? 'auditeste.com.br').toLowerCase();
  const appUrl = (opts.appUrl ?? 'http://localhost:3000').replace(/\/$/, '');
  const app = Fastify({
    logger: opts.log === false ? false : { redact: ['req.headers.cookie', 'req.body.senha', 'req.body.confirmacao', 'req.body.atual', 'req.body.nova'] },
    trustProxy: true,
  });
  const enviarEmail = opts.enviarEmail ?? criarEnviarEmail({ log: app.log });

  await app.register(cookie);
  app.decorateRequest('usuario', null);
  app.addHook('onRequest', async (req) => {
    req.usuario = await usuarioDaSessao(db, req.cookies[COOKIE]);
  });

  const opcoesCookie = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: opts.producao };

  const chaveFalha = (login: string) => login.trim().toLowerCase();
  const falhasDe = async (chave: string) => {
    const [r] = await db.select().from(loginFalhas).where(eq(loginFalhas.chave, chave));
    return r?.falhas ?? 0;
  };
  const registrarFalha = async (chave: string) => {
    const atual = await falhasDe(chave);
    const falhas = atual + 1;
    await db.insert(loginFalhas).values({ chave, falhas, atualizadoEm: new Date() })
      .onConflictDoUpdate({ target: loginFalhas.chave, set: { falhas, atualizadoEm: new Date() } });
    return falhas;
  };
  const limparFalhas = async (chave: string) => {
    await db.delete(loginFalhas).where(eq(loginFalhas.chave, chave));
  };

  app.post('/api/login', async (req, reply) => {
    const r = loginBody.safeParse(req.body ?? {});
    const falha = async (chave: string) => {
      const falhas = await registrarFalha(chave);
      return reply.code(401).send({
        erro: 'Usuário ou senha incorretos.',
        redefinir: falhas >= LIMITE_FALHAS,
      });
    };
    if (!r.success) return falha('invalido');
    const id = r.data.login.toLowerCase();
    const [u] = await db.select().from(usuarios).where(id.includes('@') ? eq(usuarios.email, id) : eq(usuarios.login, id));
    if (!u || !(await senhaConfere(u.senhaHash, r.data.senha))) return falha(chaveFalha(id));
    await limparFalhas(chaveFalha(id));
    if (u.email) await limparFalhas(chaveFalha(u.email));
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
        senha: 'A senha deve ter pelo menos 8 caracteres.',
        confirmacao: 'As senhas não conferem.',
      };
      return reply.code(400).send({ erro: msg[campo] ?? 'Dados inválidos.', campo });
    }
    const { email, senha } = r.data;
    if (!email.endsWith('@' + dominio)) {
      return reply.code(400).send({ erro: `Use seu e-mail @${dominio}.`, campo: 'email' });
    }
    const jaExiste = () => reply.code(409).send({ erro: 'Já existe uma conta com esse e-mail.' });
    const [dup] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.email, email));
    if (dup) return jaExiste();
    const id = 'u-' + randomUUID();
    const login = 'tmp-' + randomUUID().replace(/-/g, '').slice(0, 16);
    try {
      await db.insert(usuarios).values({ id, login, email, nomeExibicao: email, perfil: 'contribuidor', senhaHash: await gerarHash(senha) });
    } catch (e) {
      const pg = e as { code?: string; cause?: { code?: string } };
      if ((pg.code ?? pg.cause?.code) === '23505') return jaExiste();
      throw e;
    }
    const s = await criarSessao(db, id);
    reply.setCookie(COOKIE, s.token, { ...opcoesCookie, maxAge: s.maxAge });
    return reply.code(201).send({ id });
  });

  app.post('/api/senha/redefinir', async (req, reply) => {
    const r = redefinirPedidoBody.safeParse(req.body ?? {});
    const generico = { ok: true, mensagem: 'Se o e-mail estiver cadastrado, enviamos o link de redefinição.' };
    if (!r.success) return reply.code(400).send({ erro: 'Informe um e-mail válido.' });
    const email = r.data.email;
    if (!email.endsWith('@' + dominio)) {
      return reply.code(400).send({ erro: `Use seu e-mail @${dominio}.` });
    }
    const [u] = await db.select().from(usuarios).where(eq(usuarios.email, email));
    if (u) {
      const token = novoToken();
      await db.insert(redefinicoesSenha).values({
        id: randomUUID(), usuarioId: u.id, tokenHash: hashToken(token), expiraEm: new Date(Date.now() + RESET_MS),
      });
      const link = `${appUrl}/redefinir.html?token=${encodeURIComponent(token)}`;
      await enviarEmail({
        para: email,
        assunto: 'Redefinição de senha · Acompanhamento de metas',
        texto: `Para redefinir sua senha do painel de metas, abra este link (válido por 1 hora):\n\n${link}\n`,
      });
    }
    return generico;
  });

  app.post('/api/senha/nova', async (req, reply) => {
    const r = redefinirSenhaBody.safeParse(req.body ?? {});
    if (!r.success) {
      const campo = String(r.error.issues[0]?.path[0] ?? '');
      if (campo === 'confirmacao') return reply.code(400).send({ erro: 'As senhas não conferem.' });
      if (campo === 'senha') return reply.code(400).send({ erro: 'A senha deve ter pelo menos 8 caracteres.' });
      return reply.code(400).send({ erro: 'Link inválido ou expirado.' });
    }
    const [row] = await db.select().from(redefinicoesSenha).where(and(
      eq(redefinicoesSenha.tokenHash, hashToken(r.data.token)),
      isNull(redefinicoesSenha.usadoEm),
      gt(redefinicoesSenha.expiraEm, new Date()),
    ));
    if (!row) return reply.code(400).send({ erro: 'Link inválido ou expirado.' });
    await db.update(usuarios).set({ senhaHash: await gerarHash(r.data.senha) }).where(eq(usuarios.id, row.usuarioId));
    await db.update(redefinicoesSenha).set({ usadoEm: new Date() }).where(eq(redefinicoesSenha.id, row.id));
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
