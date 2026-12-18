import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { sessoes, usuarios, vinculos } from '../db/schema.js';

export const COOKIE = 'metas_sid';
const DURACAO_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');

export type Usuario = {
  id: string;
  login: string;
  nomeExibicao: string;
  admin: boolean;
  vinculo: string | null;
};

declare module 'fastify' {
  interface FastifyRequest {
    usuario: Usuario | null;
  }
}

export async function criarSessao(db: Db, usuarioId: string) {
  const token = randomBytes(32).toString('base64url');
  await db.insert(sessoes).values({ id: hashToken(token), usuarioId, expiraEm: new Date(Date.now() + DURACAO_MS) });
  return { token, maxAge: DURACAO_MS / 1000 };
}

export async function encerrarSessao(db: Db, token: string | undefined) {
  if (token) await db.delete(sessoes).where(eq(sessoes.id, hashToken(token)));
}

export async function usuarioDaSessao(db: Db, token: string | undefined): Promise<Usuario | null> {
  if (!token) return null;
  const [r] = await db
    .select({ id: usuarios.id, login: usuarios.login, nomeExibicao: usuarios.nomeExibicao, perfil: usuarios.perfil, vinculo: vinculos.nome })
    .from(sessoes)
    .innerJoin(usuarios, eq(usuarios.id, sessoes.usuarioId))
    .leftJoin(vinculos, eq(vinculos.usuarioId, usuarios.id))
    .where(and(eq(sessoes.id, hashToken(token)), gt(sessoes.expiraEm, new Date())));
  if (!r) return null;
  return { id: r.id, login: r.login, nomeExibicao: r.nomeExibicao, admin: r.perfil === 'admin', vinculo: r.vinculo ?? null };
}
