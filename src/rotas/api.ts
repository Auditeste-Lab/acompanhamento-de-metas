import { randomUUID } from 'node:crypto';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import type { Usuario } from '../auth/sessao.js';
import type { Db } from '../db/client.js';
import { acoes, checkinCorrecoes, checkins, metas, usuarios, vinculos } from '../db/schema.js';
import { criarCanon } from '../domain/pessoas.js';
import { acaoJson, checkinJson, metaJson, valoresCheckin } from './formato.js';
import { acaoBody, acaoPatch, checkinBody, checkinPatch, metaBody, metaPatch, vinculoBody } from './validacao.js';

class ErroHttp extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}
const negado = () => new ErroHttp(403, 'Você não tem permissão para esta alteração.');
const naoEncontrado = () => new ErroHttp(404, 'Registro não encontrado.');

const ler = <T extends z.ZodType>(schema: T, body: unknown): z.infer<T> => {
  const r = schema.safeParse(body ?? {});
  if (!r.success) throw new ErroHttp(400, 'Dados inválidos: ' + r.error.issues.map((i) => i.path.join('.') || i.message).join(', '));
  return r.data;
};
const eu = (req: FastifyRequest) => req.usuario as Usuario;
const exigirAdmin = (u: Usuario) => { if (!u.admin) throw negado(); };

export async function rotasApi(app: FastifyInstance, db: Db) {
  app.setErrorHandler((err: Error & { statusCode?: number }, _req, reply) => {
    if (err instanceof ErroHttp) return reply.code(err.status).send({ erro: err.message });
    if (err.statusCode && err.statusCode < 500) return reply.code(err.statusCode).send({ erro: err.message });
    app.log.error(err);
    return reply.code(500).send({ erro: 'Erro interno. Tente de novo em instantes.' });
  });

  app.addHook('preHandler', async (req: FastifyRequest, reply: FastifyReply) => {
    if (!req.usuario) return reply.code(401).send({ erro: 'Entre com sua conta.' });
  });

  // ---------- permissões (DOCS/adr/ADR-002) ----------
  const pessoas = async () => {
    const rs = await db.select({ r: metas.responsavel }).from(metas).where(isNull(metas.removidoEm));
    return criarCanon(rs.map((x) => x.r));
  };
  const metaAtiva = async (id: string) => {
    const [m] = await db.select().from(metas).where(and(eq(metas.id, id), isNull(metas.removidoEm)));
    if (!m) throw naoEncontrado();
    return m;
  };
  const acaoAtiva = async (id: string) => {
    const [a] = await db.select().from(acoes).where(and(eq(acoes.id, id), isNull(acoes.removidoEm)));
    if (!a) throw naoEncontrado();
    return a;
  };
  const podeMeta = async (u: Usuario, m: typeof metas.$inferSelect) =>
    u.admin || (await pessoas()).temPessoa(m.responsavel, u.vinculo);
  const podeAcao = async (u: Usuario, a: typeof acoes.$inferSelect, m: typeof metas.$inferSelect) => {
    if (u.admin) return true;
    const { temPessoa } = await pessoas();
    return temPessoa(m.responsavel, u.vinculo) || temPessoa(a.responsavel, u.vinculo);
  };

  // ---------- leitura (todos os usuários logados) ----------
  app.get('/api/me', async (req) => {
    const u = eu(req);
    return { id: u.id, login: u.login, nome: u.nomeExibicao, isAdmin: u.admin, vinculo: u.vinculo };
  });

  app.get('/api/metas', async () =>
    (await db.select().from(metas).where(isNull(metas.removidoEm)).orderBy(asc(metas.ordem))).map(metaJson));

  app.get('/api/acoes', async () =>
    (await db.select().from(acoes).where(isNull(acoes.removidoEm)).orderBy(asc(acoes.criadoEm), asc(acoes.ordem))).map(acaoJson));

  app.get('/api/checkins', async () =>
    (await db.select().from(checkins).where(isNull(checkins.removidoEm)).orderBy(asc(checkins.em))).map(checkinJson));

  app.get('/api/vinculos', async () =>
    (await db.select().from(vinculos)).map((v) => ({ id: v.usuarioId, nome: v.nome, em: v.em.toISOString() })));

  // ---------- vínculo ----------
  app.put<{ Params: { id: string } }>('/api/vinculos/:id', async (req) => {
    const u = eu(req);
    if (req.params.id !== u.id) exigirAdmin(u);
    const { nome } = ler(vinculoBody, req.body);
    const [alvo] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.id, req.params.id));
    if (!alvo) throw naoEncontrado();
    await db.insert(vinculos).values({ usuarioId: alvo.id, nome, em: new Date() })
      .onConflictDoUpdate({ target: vinculos.usuarioId, set: { nome, em: new Date() } });
    return { id: alvo.id, nome };
  });

  // ---------- check-ins ----------
  app.post('/api/checkins', async (req, reply) => {
    const u = eu(req);
    const b = ler(checkinBody, req.body);
    const tipo = b.ref[0] as 'a' | 'm';
    const alvoId = b.ref.slice(2);
    let metaId: string;
    if (tipo === 'a') {
      const a = await acaoAtiva(alvoId);
      const m = await metaAtiva(a.metaId);
      if (!(await podeAcao(u, a, m))) throw negado();
      metaId = m.id;
    } else {
      const m = await metaAtiva(alvoId);
      if (!(await podeMeta(u, m))) throw negado();
      metaId = m.id;
    }
    const [c] = await db.insert(checkins).values({
      id: randomUUID(), ref: b.ref, tipo, metaId, status: b.status, realizado: b.realizado,
      feito: b.feito, proximo: b.proximo, impedimentos: b.impedimentos,
      por: u.id, nome: u.vinculo || u.nomeExibicao, em: new Date(),
    }).returning();
    return reply.code(201).send(checkinJson(c));
  });

  app.patch<{ Params: { id: string } }>('/api/checkins/:id', async (req) => {
    const u = eu(req);
    exigirAdmin(u);
    const b = ler(checkinPatch, req.body);
    return db.transaction(async (tx) => {
      const [atual] = await tx.select().from(checkins)
        .where(and(eq(checkins.id, req.params.id), isNull(checkins.removidoEm))).for('update');
      if (!atual) throw naoEncontrado();
      const agora = new Date();
      const [c] = await tx.update(checkins).set({ ...b, editadoEm: agora, editadoPor: u.id })
        .where(eq(checkins.id, atual.id)).returning();
      await tx.insert(checkinCorrecoes).values({
        id: randomUUID(), checkinId: c.id, antes: valoresCheckin(atual), depois: valoresCheckin(c), por: u.id, em: agora,
      });
      return checkinJson(c);
    });
  });

  app.get<{ Params: { id: string } }>('/api/checkins/:id/correcoes', async (req) => {
    const rs = await db
      .select({ c: checkinCorrecoes, nome: usuarios.nomeExibicao })
      .from(checkinCorrecoes)
      .innerJoin(usuarios, eq(usuarios.id, checkinCorrecoes.por))
      .where(eq(checkinCorrecoes.checkinId, req.params.id))
      .orderBy(asc(checkinCorrecoes.em));
    return rs.map(({ c, nome }) => ({ id: c.id, antes: c.antes, depois: c.depois, por: c.por, nome, em: c.em.toISOString() }));
  });

  app.delete<{ Params: { id: string } }>('/api/checkins/:id', async (req, reply) => {
    const u = eu(req);
    exigirAdmin(u);
    const r = await db.update(checkins).set({ removidoEm: new Date(), removidoPor: u.id })
      .where(and(eq(checkins.id, req.params.id), isNull(checkins.removidoEm))).returning({ id: checkins.id });
    if (!r.length) throw naoEncontrado();
    return reply.code(204).send();
  });

  // ---------- ações ----------
  app.post('/api/acoes', async (req, reply) => {
    const u = eu(req);
    const b = ler(acaoBody, req.body);
    const m = await metaAtiva(b.meta_id);
    if (!(await podeMeta(u, m))) throw negado();
    const [a] = await db.insert(acoes).values({
      id: 'x-' + randomUUID().slice(0, 12), metaId: m.id, periodo: b.periodo, acao: b.acao, alvo: b.alvo,
      unidade: m.unidade, responsavel: u.vinculo || m.responsavel, status: 'Não iniciado', extra: true,
      criadoPor: u.id, criadoEm: new Date(),
    }).returning();
    return reply.code(201).send(acaoJson(a));
  });

  app.patch<{ Params: { id: string } }>('/api/acoes/:id', async (req) => {
    const u = eu(req);
    exigirAdmin(u);
    const b = ler(acaoPatch, req.body);
    await acaoAtiva(req.params.id);
    const [a] = await db.update(acoes).set({ ...b, editadoEm: new Date(), editadoPor: u.id })
      .where(eq(acoes.id, req.params.id)).returning();
    return acaoJson(a);
  });

  app.delete<{ Params: { id: string } }>('/api/acoes/:id', async (req, reply) => {
    const u = eu(req);
    const a = await acaoAtiva(req.params.id);
    if (!u.admin) {
      const m = await metaAtiva(a.metaId);
      if (!a.extra || a.criadoPor !== u.id || !(await podeMeta(u, m))) throw negado();
    }
    await db.update(acoes).set({ removidoEm: new Date(), removidoPor: u.id }).where(eq(acoes.id, a.id));
    return reply.code(204).send();
  });

  // ---------- metas (só admin altera) ----------
  app.post('/api/metas', async (req, reply) => {
    const u = eu(req);
    exigirAdmin(u);
    const b = ler(metaBody, req.body);
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${metas.ordem}), 0)::int` }).from(metas);
    const [m] = await db.insert(metas).values({
      id: 'M-' + randomUUID().slice(0, 8), ordem: max + 1, area: b.area, sub: b.sub, responsavel: b.responsavel,
      indicador: b.indicador, meta: b.meta, alvo: b.alvo, unidade: b.unidade, direcao: b.direcao, ciclo: b.ciclo,
      prazo: b.prazo, statusPe: b.status_pe, detalhe: b.detalhe, fonte: 'Incluída no painel',
    }).returning();
    return reply.code(201).send(metaJson(m));
  });

  app.patch<{ Params: { id: string } }>('/api/metas/:id', async (req) => {
    const u = eu(req);
    exigirAdmin(u);
    const { status_pe, ...b } = ler(metaPatch, req.body);
    await metaAtiva(req.params.id);
    const [m] = await db.update(metas)
      .set({ ...b, ...(status_pe ? { statusPe: status_pe } : {}), editadoEm: new Date(), editadoPor: u.id })
      .where(eq(metas.id, req.params.id)).returning();
    return metaJson(m);
  });

  app.delete<{ Params: { id: string } }>('/api/metas/:id', async (req, reply) => {
    const u = eu(req);
    exigirAdmin(u);
    const m = await metaAtiva(req.params.id);
    const agora = new Date();
    await db.transaction(async (tx) => {
      await tx.update(metas).set({ removidoEm: agora, removidoPor: u.id }).where(eq(metas.id, m.id));
      await tx.update(acoes).set({ removidoEm: agora, removidoPor: u.id }).where(and(eq(acoes.metaId, m.id), isNull(acoes.removidoEm)));
    });
    return reply.code(204).send();
  });
}
