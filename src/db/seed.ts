import { readFile } from 'node:fs/promises';
import { sql } from 'drizzle-orm';
import { gerarHash, senhaConfere } from '../auth/senha.js';
import type { Config } from '../config.js';
import type { Db } from './client.js';
import { acoes, metas, usuarios } from './schema.js';

type MetaJson = {
  id: string; ordem: number; area: string; sub?: string; responsavel: string; indicador: string; meta: string;
  alvo?: number | null; unidade?: string | null; direcao?: 'max' | 'min' | null; ciclo?: string; prazo?: string;
  status_pe?: string; detalhe?: string | null; fonte?: string;
};
type AcaoJson = {
  id: string; meta_id: string; periodo: string; acao: string; alvo?: number | null; unidade?: string | null;
  responsavel?: string | null; status?: string; ordem?: number;
};

const ler = async <T>(arq: string): Promise<T> =>
  JSON.parse(await readFile(new URL(`./carga/${arq}`, import.meta.url), 'utf8')) as T;

export const CONTAS = [
  { id: 'u-admin', login: 'admin', nomeExibicao: 'Administrador', perfil: 'admin', senha: 'SEED_ADMIN_PASSWORD' },
  { id: 'u-qateste1', login: 'qateste1', nomeExibicao: 'QATeste 1', perfil: 'contribuidor', senha: 'SEED_QATESTE1_PASSWORD' },
  { id: 'u-qateste2', login: 'qateste2', nomeExibicao: 'QATeste 2', perfil: 'contribuidor', senha: 'SEED_QATESTE2_PASSWORD' },
] as const;

export async function semearContas(db: Db, config: Config) {
  for (const c of CONTAS) {
    const senha = config[c.senha];
    const [atual] = await db.select().from(usuarios).where(sql`${usuarios.id} = ${c.id}`);
    if (!atual) {
      await db.insert(usuarios).values({ id: c.id, login: c.login, nomeExibicao: c.nomeExibicao, perfil: c.perfil, senhaHash: await gerarHash(senha) });
    } else if (!(await senhaConfere(atual.senhaHash, senha))) {
      await db.update(usuarios).set({ senhaHash: await gerarHash(senha) }).where(sql`${usuarios.id} = ${c.id}`);
    }
  }
}

export async function semearCatalogo(db: Db) {
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(metas);
  if (total > 0) return false;
  const ms = await ler<MetaJson[]>('metas.json');
  const as = await ler<AcaoJson[]>('acoes.json');
  await db.transaction(async (tx) => {
    await tx.insert(metas).values(ms.map((m) => ({
      id: m.id, ordem: m.ordem, area: m.area, sub: m.sub ?? '', responsavel: m.responsavel, indicador: m.indicador, meta: m.meta,
      alvo: m.alvo ?? null, unidade: m.unidade ?? '', direcao: m.direcao ?? 'max', ciclo: m.ciclo ?? 'Anual', prazo: m.prazo ?? 'Ano',
      statusPe: m.status_pe ?? 'Não iniciado', detalhe: m.detalhe ?? '', fonte: m.fonte ?? '',
    })));
    await tx.insert(acoes).values(as.map((a) => ({
      id: a.id, metaId: a.meta_id, periodo: a.periodo, acao: a.acao, alvo: a.alvo ?? null, unidade: a.unidade ?? '',
      responsavel: a.responsavel ?? '', status: a.status ?? 'Não iniciado', ordem: a.ordem ?? 0, extra: false,
    })));
  });
  return true;
}
