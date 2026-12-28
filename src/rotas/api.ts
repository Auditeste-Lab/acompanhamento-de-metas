import { randomUUID } from 'node:crypto';
import { and, asc, desc, eq, isNotNull, isNull, sql, type SQL } from 'drizzle-orm';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { z } from 'zod';
import type { Usuario } from '../auth/sessao.js';
import type { Db, Tx } from '../db/client.js';
import { acaoHistorico, acoes, checkinCorrecoes, checkins, metaHistorico, metas, usuarios, vinculos } from '../db/schema.js';
import { criarCanon } from '../domain/pessoas.js';
import { acaoJson, checkinJson, metaJson, valoresAcao, valoresCheckin, valoresMeta } from './formato.js';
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

  const historicoAcoes = async (filtro: SQL) => {
    const rs = await db
      .select({ h: acaoHistorico, nome: usuarios.nomeExibicao, vinculo: vinculos.nome })
      .from(acaoHistorico)
      .innerJoin(usuarios, eq(usuarios.id, acaoHistorico.por))
      .leftJoin(vinculos, eq(vinculos.usuarioId, acaoHistorico.por))
      .where(filtro)
      .orderBy(desc(acaoHistorico.em));
    return rs.map(({ h, nome, vinculo }) => ({
      id: h.id, entidade: 'acao' as const, acao_id: h.acaoId, tipo: h.tipo, antes: h.antes, depois: h.depois,
      por: h.por, nome: vinculo || nome, em: h.em.toISOString(),
    }));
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

  app.get('/api/pessoas', async () => (await pessoas()).nomes().filter((n) => n !== 'Governança Técnica'));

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
    const a = await db.transaction(async (tx) => {
      const agora = new Date();
      const [nova] = await tx.insert(acoes).values({
        id: 'x-' + randomUUID().slice(0, 12), metaId: m.id, periodo: b.periodo, acao: b.acao, alvo: b.alvo,
        unidade: m.unidade, responsavel: u.vinculo || m.responsavel, status: 'Não iniciado', extra: true,
        criadoPor: u.id, criadoEm: agora,
      }).returning();
      await tx.insert(acaoHistorico).values({ id: randomUUID(), acaoId: nova.id, metaId: m.id, tipo: 'inclusao', antes: null, depois: valoresAcao(nova), por: u.id, em: agora });
      return nova;
    });
    return reply.code(201).send(acaoJson(a));
  });

  app.patch<{ Params: { id: string } }>('/api/acoes/:id', async (req) => {
    const u = eu(req);
    exigirAdmin(u);
    const b = ler(acaoPatch, req.body);
    return db.transaction(async (tx) => {
      const [atual] = await tx.select().from(acoes).where(and(eq(acoes.id, req.params.id), isNull(acoes.removidoEm))).for('update');
      if (!atual) throw naoEncontrado();
      const agora = new Date();
      const [a] = await tx.update(acoes).set({ ...b, editadoEm: agora, editadoPor: u.id }).where(eq(acoes.id, atual.id)).returning();
      const antes = valoresAcao(atual), depois = valoresAcao(a);
      if (JSON.stringify(antes) !== JSON.stringify(depois)) {
        await tx.insert(acaoHistorico).values({ id: randomUUID(), acaoId: a.id, metaId: a.metaId, tipo: 'edicao', antes, depois, por: u.id, em: agora });
      }
      return acaoJson(a);
    });
  });

  app.delete<{ Params: { id: string } }>('/api/acoes/:id', async (req, reply) => {
    const u = eu(req);
    const a = await acaoAtiva(req.params.id);
    if (!u.admin) {
      const m = await metaAtiva(a.metaId);
      if (!a.extra || a.criadoPor !== u.id || !(await podeMeta(u, m))) throw negado();
    }
    await db.transaction(async (tx) => {
      const agora = new Date();
      const r = await tx.update(acoes).set({ removidoEm: agora, removidoPor: u.id })
        .where(and(eq(acoes.id, a.id), isNull(acoes.removidoEm))).returning({ id: acoes.id });
      if (!r.length) throw naoEncontrado();
      await tx.insert(acaoHistorico).values({ id: randomUUID(), acaoId: a.id, metaId: a.metaId, tipo: 'remocao', antes: valoresAcao(a), depois: null, por: u.id, em: agora });
    });
    return reply.code(204).send();
  });

  app.get<{ Params: { id: string } }>('/api/acoes/:id/historico', async (req) =>
    (await historicoAcoes(eq(acaoHistorico.acaoId, req.params.id))));

  // ---------- metas (responsável e admin, DOCS/adr/ADR-003) ----------
  // O contribuidor não pode deixar a meta sem o próprio nome no responsável (não transfere a meta para outra pessoa).
  const continuaDono = async (u: Usuario, responsavel: string) => {
    if (u.admin) return true;
    const rs = await db.select({ r: metas.responsavel }).from(metas).where(isNull(metas.removidoEm));
    return criarCanon([...rs.map((x) => x.r), responsavel]).temPessoa(responsavel, u.vinculo);
  };
  // A dependência só aceita áreas que existem no painel.
  const exigirAreas = async (lista: string[]) => {
    if (!lista.length) return;
    const rs = await db.selectDistinct({ a: metas.area }).from(metas).where(isNull(metas.removidoEm));
    const validas = new Set(rs.map((x) => x.a));
    const invalidas = lista.filter((a) => !validas.has(a));
    if (invalidas.length) throw new ErroHttp(400, 'Área desconhecida: ' + invalidas.join(', '));
  };
  const metaParaAlterar = async (tx: Tx, id: string) => {
    const [m] = await tx.select().from(metas).where(and(eq(metas.id, id), isNull(metas.removidoEm))).for('update');
    if (!m) throw naoEncontrado();
    return m;
  };

  app.post('/api/metas', async (req, reply) => {
    const u = eu(req);
    const b = ler(metaBody, req.body);
    if (!(await continuaDono(u, b.responsavel))) throw negado();
    await exigirAreas(b.depende_areas);
    const m = await db.transaction(async (tx) => {
      const [{ max }] = await tx.select({ max: sql<number>`coalesce(max(${metas.ordem}), 0)::int` }).from(metas);
      const [nova] = await tx.insert(metas).values({
        id: 'M-' + randomUUID().slice(0, 8), ordem: max + 1, area: b.area, sub: b.sub, responsavel: b.responsavel,
        indicador: b.indicador, meta: b.meta, alvo: b.alvo, unidade: b.unidade, direcao: b.direcao, ciclo: b.ciclo,
        prazo: b.prazo, statusPe: b.status_pe, detalhe: b.detalhe, comoRealizar: b.como_realizar,
        dependeAreas: b.depende_areas, dependencia: b.depende_areas.length ? b.dependencia : '', fonte: 'Incluída no painel',
      }).returning();
      await tx.insert(metaHistorico).values({ id: randomUUID(), metaId: nova.id, tipo: 'inclusao', antes: null, depois: valoresMeta(nova), por: u.id, em: new Date() });
      return nova;
    });
    return reply.code(201).send(metaJson(m));
  });

  app.patch<{ Params: { id: string } }>('/api/metas/:id', async (req) => {
    const u = eu(req);
    const { status_pe, como_realizar, depende_areas, dependencia, ...b } = ler(metaPatch, req.body);
    return db.transaction(async (tx) => {
      const atual = await metaParaAlterar(tx, req.params.id);
      if (!(await podeMeta(u, atual))) throw negado();
      if (b.responsavel !== undefined && !(await continuaDono(u, b.responsavel))) throw negado();
      if (depende_areas) await exigirAreas(depende_areas);
      const agora = new Date();
      const areas = depende_areas ?? atual.dependeAreas;
      const [m] = await tx.update(metas)
        .set({
          ...b,
          ...(status_pe ? { statusPe: status_pe } : {}),
          ...(como_realizar !== undefined ? { comoRealizar: como_realizar } : {}),
          dependeAreas: areas,
          // sem área, não há dependência a descrever
          dependencia: areas.length ? (dependencia ?? atual.dependencia) : '',
          editadoEm: agora, editadoPor: u.id,
        })
        .where(eq(metas.id, atual.id)).returning();
      const antes = valoresMeta(atual), depois = valoresMeta(m);
      if (JSON.stringify(antes) !== JSON.stringify(depois)) {
        await tx.insert(metaHistorico).values({ id: randomUUID(), metaId: m.id, tipo: 'edicao', antes, depois, por: u.id, em: agora });
      }
      return metaJson(m);
    });
  });

  app.delete<{ Params: { id: string } }>('/api/metas/:id', async (req, reply) => {
    const u = eu(req);
    await db.transaction(async (tx) => {
      const m = await metaParaAlterar(tx, req.params.id);
      if (!(await podeMeta(u, m))) throw negado();
      const agora = new Date();
      await tx.update(metas).set({ removidoEm: agora, removidoPor: u.id }).where(eq(metas.id, m.id));
      await tx.update(acoes).set({ removidoEm: agora, removidoPor: u.id }).where(and(eq(acoes.metaId, m.id), isNull(acoes.removidoEm)));
      await tx.insert(metaHistorico).values({ id: randomUUID(), metaId: m.id, tipo: 'remocao', antes: valoresMeta(m), depois: null, por: u.id, em: agora });
    });
    return reply.code(204).send();
  });

  // Histórico de uma meta, inclusive removida, com as alterações das ações dela: todos os usuários logados leem.
  app.get<{ Params: { id: string } }>('/api/metas/:id/historico', async (req) => {
    const rs = await db
      .select({ h: metaHistorico, nome: usuarios.nomeExibicao, vinculo: vinculos.nome })
      .from(metaHistorico)
      .innerJoin(usuarios, eq(usuarios.id, metaHistorico.por))
      .leftJoin(vinculos, eq(vinculos.usuarioId, metaHistorico.por))
      .where(eq(metaHistorico.metaId, req.params.id));
    const daMeta = rs.map(({ h, nome, vinculo }) => ({
      id: h.id, entidade: 'meta' as const, tipo: h.tipo, antes: h.antes, depois: h.depois, por: h.por, nome: vinculo || nome, em: h.em.toISOString(),
    }));
    const dasAcoes = await historicoAcoes(eq(acaoHistorico.metaId, req.params.id));
    return [...daMeta, ...dasAcoes].sort((x, y) => y.em.localeCompare(x.em));
  });

  // Metas removidas, com quem removeu e quando, para consultar o histórico depois da remoção.
  app.get('/api/metas-removidas', async () =>
    (await db.select().from(metas).where(isNotNull(metas.removidoEm)).orderBy(desc(metas.removidoEm)))
      .map((m) => ({ ...metaJson(m), removido_em: m.removidoEm!.toISOString(), removido_por: m.removidoPor })));
}
