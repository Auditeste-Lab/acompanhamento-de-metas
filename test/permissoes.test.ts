import { sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { criarDb } from '../src/db/client.js';
import { migrar } from '../src/db/migrate.js';
import { semearCatalogo, semearContas } from '../src/db/seed.js';

const URL_TESTE = process.env.DATABASE_URL_TEST ?? 'postgres://metas:metas@localhost:5433/metas_test';
const config = {
  DATABASE_URL: URL_TESTE, PORT: 0, NODE_ENV: 'test' as const,
  SEED_ADMIN_PASSWORD: 'admin-teste-123', SEED_QATESTE1_PASSWORD: 'qa1-teste-123', SEED_QATESTE2_PASSWORD: 'qa2-teste-123',
};
const { db, pool } = criarDb(URL_TESTE);
let app: FastifyInstance;

const entrar = async (login: string, senha: string) => {
  const r = await app.inject({ method: 'POST', url: '/api/login', payload: { login, senha } });
  expect(r.statusCode).toBe(200);
  const c = r.cookies.find((x) => x.name === 'metas_sid')!;
  return { cookie: `metas_sid=${c.value}` };
};
const chamar = (s: { cookie: string } | null, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, payload?: object) =>
  app.inject({ method, url, payload, headers: s ? { cookie: s.cookie } : {} });

let admin: { cookie: string }, qa1: { cookie: string }, qa2: { cookie: string };

beforeAll(async () => {
  await db.execute(sql`drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;`);
  await migrar(db);
  await semearContas(db, config);
  await semearCatalogo(db);
  app = await criarApp(db, { producao: false, log: false });
  admin = await entrar('admin', config.SEED_ADMIN_PASSWORD);
  qa1 = await entrar('qateste1', config.SEED_QATESTE1_PASSWORD);
  qa2 = await entrar('qateste2', config.SEED_QATESTE2_PASSWORD);
});

beforeEach(async () => {
  await db.execute(sql`delete from checkin_correcoes; delete from checkins; delete from vinculos; delete from acoes where extra = true;
    update metas set removido_em = null, removido_por = null; update acoes set removido_em = null, removido_por = null;`);
  // QATeste 1 responde por Amanda Man (metas F*); QATeste 2 por Rafael Ramos (metas A*)
  expect((await chamar(qa1, 'PUT', '/api/vinculos/u-qateste1', { nome: 'Amanda Man' })).statusCode).toBe(200);
  expect((await chamar(qa2, 'PUT', '/api/vinculos/u-qateste2', { nome: 'Rafael Ramos' })).statusCode).toBe(200);
});

afterAll(async () => {
  await app.close();
  await pool.end();
});

const checkin = (ref: string) => ({ ref, status: 'Em andamento', realizado: 10, feito: 'teste' });

describe('login', () => {
  it('recusa senha errada e não diferencia usuário inexistente', async () => {
    const a = await app.inject({ method: 'POST', url: '/api/login', payload: { login: 'admin', senha: 'errada' } });
    const b = await app.inject({ method: 'POST', url: '/api/login', payload: { login: 'ninguem', senha: 'errada' } });
    expect(a.statusCode).toBe(401);
    expect(b.statusCode).toBe(401);
    expect(a.json()).toEqual(b.json());
  });

  it('exige sessão para ler e escrever', async () => {
    expect((await chamar(null, 'GET', '/api/metas')).statusCode).toBe(401);
    expect((await chamar(null, 'POST', '/api/checkins', checkin('m:F1'))).statusCode).toBe(401);
  });

  it('logout invalida a sessão', async () => {
    const s = await entrar('qateste2', config.SEED_QATESTE2_PASSWORD);
    await chamar(s, 'POST', '/api/logout');
    expect((await chamar(s, 'GET', '/api/me')).statusCode).toBe(401);
  });
});

describe('leitura', () => {
  it('contribuidor vê metas de todas as áreas', async () => {
    const r = await chamar(qa1, 'GET', '/api/metas');
    expect(r.statusCode).toBe(200);
    expect(new Set(r.json().map((m: { area: string }) => m.area)).size).toBeGreaterThan(3);
  });

  it('contribuidor vê check-ins de outras pessoas', async () => {
    await chamar(qa2, 'POST', '/api/checkins', checkin('m:A01'));
    const r = await chamar(qa1, 'GET', '/api/checkins');
    expect(r.json().some((c: { meta_id: string }) => c.meta_id === 'A01')).toBe(true);
  });
});

describe('check-in', () => {
  it('contribuidor registra na própria meta, com autor e hora do servidor', async () => {
    const r = await chamar(qa1, 'POST', '/api/checkins', { ...checkin('m:F1'), por: 'u-admin', nome: 'Outro', em: '2000-01-01T00:00:00Z' });
    expect(r.statusCode).toBe(201);
    expect(r.json()).toMatchObject({ por: 'u-qateste1', nome: 'Amanda Man' });
    expect(r.json().em.startsWith('2000')).toBe(false);
  });

  it('contribuidor não registra em meta de outra pessoa', async () => {
    expect((await chamar(qa1, 'POST', '/api/checkins', checkin('m:A01'))).statusCode).toBe(403);
    expect((await chamar(qa1, 'POST', '/api/checkins', checkin('a:A01-Ano'))).statusCode).toBe(403);
  });

  it('contribuidor sem vínculo não registra', async () => {
    await db.execute(sql`delete from vinculos where usuario_id = 'u-qateste1'`);
    expect((await chamar(qa1, 'POST', '/api/checkins', checkin('m:F1'))).statusCode).toBe(403);
  });

  it('contribuidor não corrige nem remove check-in', async () => {
    const c = (await chamar(qa1, 'POST', '/api/checkins', checkin('m:F1'))).json();
    expect((await chamar(qa1, 'PATCH', `/api/checkins/${c.id}`, { feito: 'x' })).statusCode).toBe(403);
    expect((await chamar(qa1, 'DELETE', `/api/checkins/${c.id}`)).statusCode).toBe(403);
  });

  it('admin registra em qualquer meta, corrige e remove check-in', async () => {
    const c = (await chamar(admin, 'POST', '/api/checkins', checkin('m:A01'))).json();
    expect(c.nome).toBe('Administrador');
    const p = await chamar(admin, 'PATCH', `/api/checkins/${c.id}`, { feito: 'corrigido' });
    expect(p.json()).toMatchObject({ feito: 'corrigido' });
    expect(p.json().editado_em).not.toBeNull();
    expect((await chamar(admin, 'DELETE', `/api/checkins/${c.id}`)).statusCode).toBe(204);
    expect((await chamar(admin, 'GET', '/api/checkins')).json()).toHaveLength(0);
  });

  it('correção do admin mantém autor e hora e ignora campos fora do formulário', async () => {
    const c = (await chamar(qa1, 'POST', '/api/checkins', checkin('m:F1'))).json();
    const p = await chamar(admin, 'PATCH', `/api/checkins/${c.id}`,
      { status: 'Concluído', realizado: 25, proximo: 'novo', por: 'u-admin', nome: 'Outro', em: '2000-01-01T00:00:00Z', ref: 'm:A01' });
    expect(p.statusCode).toBe(200);
    expect(p.json()).toMatchObject({ status: 'Concluído', realizado: 25, proximo: 'novo', feito: 'teste', por: 'u-qateste1', nome: 'Amanda Man', em: c.em, ref: 'm:F1' });
  });

  it('correção parcial não apaga os campos que não vieram', async () => {
    const c = (await chamar(qa1, 'POST', '/api/checkins', { ...checkin('m:F1'), proximo: 'p', impedimentos: 'i' })).json();
    const p = await chamar(admin, 'PATCH', `/api/checkins/${c.id}`, { feito: 'corrigido' });
    expect(p.json()).toMatchObject({ feito: 'corrigido', realizado: 10, proximo: 'p', impedimentos: 'i', status: 'Em andamento' });
  });

  it('cada correção guarda o valor anterior e o novo, e todos os usuários leem', async () => {
    const c = (await chamar(qa1, 'POST', '/api/checkins', { ...checkin('m:F1'), realizado: 300000 })).json();
    await chamar(admin, 'PATCH', `/api/checkins/${c.id}`, { realizado: 350000 });
    await chamar(admin, 'PATCH', `/api/checkins/${c.id}`, { feito: 'texto novo' });
    const r = await chamar(qa2, 'GET', `/api/checkins/${c.id}/correcoes`);
    expect(r.statusCode).toBe(200);
    const lista = r.json();
    expect(lista).toHaveLength(2);
    expect(lista[0]).toMatchObject({ por: 'u-admin', nome: 'Administrador', antes: { realizado: 300000 }, depois: { realizado: 350000 } });
    expect(lista[1]).toMatchObject({ antes: { feito: 'teste', realizado: 350000 }, depois: { feito: 'texto novo', realizado: 350000 } });
  });

  it('correção recusada não gera histórico', async () => {
    const c = (await chamar(qa1, 'POST', '/api/checkins', checkin('m:F1'))).json();
    expect((await chamar(qa1, 'PATCH', `/api/checkins/${c.id}`, { realizado: 1 })).statusCode).toBe(403);
    expect((await chamar(admin, 'PATCH', `/api/checkins/${c.id}`, { status: 'Feito' })).statusCode).toBe(400);
    expect((await chamar(admin, 'GET', `/api/checkins/${c.id}/correcoes`)).json()).toHaveLength(0);
  });

  it('histórico de correções exige login', async () => {
    expect((await chamar(null, 'GET', '/api/checkins/qualquer/correcoes')).statusCode).toBe(401);
  });

  it('rejeita correção com status inválido', async () => {
    const c = (await chamar(qa1, 'POST', '/api/checkins', checkin('m:F1'))).json();
    expect((await chamar(admin, 'PATCH', `/api/checkins/${c.id}`, { status: 'Feito' })).statusCode).toBe(400);
  });

  it('rejeita status inválido', async () => {
    expect((await chamar(qa1, 'POST', '/api/checkins', { ...checkin('m:F1'), status: 'Feito' })).statusCode).toBe(400);
  });
});

describe('ações', () => {
  it('contribuidor cria ação na própria meta e remove a que criou', async () => {
    const a = await chamar(qa1, 'POST', '/api/acoes', { meta_id: 'F1', periodo: 'T1', acao: 'Nova ação', alvo: null });
    expect(a.statusCode).toBe(201);
    expect(a.json()).toMatchObject({ extra: true, por: 'u-qateste1', responsavel: 'Amanda Man' });
    expect((await chamar(qa1, 'DELETE', `/api/acoes/${a.json().id}`)).statusCode).toBe(204);
  });

  it('contribuidor não cria ação em meta de outra pessoa', async () => {
    expect((await chamar(qa1, 'POST', '/api/acoes', { meta_id: 'A01', periodo: 'T1', acao: 'x' })).statusCode).toBe(403);
  });

  it('contribuidor não remove ação do catálogo nem de outra pessoa', async () => {
    expect((await chamar(qa1, 'DELETE', '/api/acoes/F1-T1')).statusCode).toBe(403);
    const a = (await chamar(qa2, 'POST', '/api/acoes', { meta_id: 'A01', periodo: 'T1', acao: 'do qa2' })).json();
    expect((await chamar(qa1, 'DELETE', `/api/acoes/${a.id}`)).statusCode).toBe(403);
  });

  it('contribuidor não edita ação', async () => {
    expect((await chamar(qa1, 'PATCH', '/api/acoes/F1-T1', { acao: 'x' })).statusCode).toBe(403);
  });

  it('admin edita e remove qualquer ação', async () => {
    expect((await chamar(admin, 'PATCH', '/api/acoes/A01-Ano', { acao: 'Editada' })).json()).toMatchObject({ acao: 'Editada' });
    expect((await chamar(admin, 'DELETE', '/api/acoes/A01-Ano')).statusCode).toBe(204);
    const lista = (await chamar(qa1, 'GET', '/api/acoes')).json();
    expect(lista.some((a: { id: string }) => a.id === 'A01-Ano')).toBe(false);
  });
});

describe('metas', () => {
  const nova = { area: 'Teste', responsavel: 'Amanda Man', indicador: 'Meta de teste', meta: '10', alvo: 10 };

  it('contribuidor não inclui, edita nem remove meta, nem a própria', async () => {
    expect((await chamar(qa1, 'POST', '/api/metas', nova)).statusCode).toBe(403);
    expect((await chamar(qa1, 'PATCH', '/api/metas/F1', { meta: 'x' })).statusCode).toBe(403);
    expect((await chamar(qa1, 'DELETE', '/api/metas/F1')).statusCode).toBe(403);
  });

  it('admin inclui, edita e remove meta; remoção leva o plano junto', async () => {
    const m = await chamar(admin, 'POST', '/api/metas', nova);
    expect(m.statusCode).toBe(201);
    expect((await chamar(admin, 'PATCH', `/api/metas/${m.json().id}`, { meta: '20', status_pe: 'Concluído' })).json())
      .toMatchObject({ meta: '20', status_pe: 'Concluído' });
    expect((await chamar(admin, 'DELETE', '/api/metas/F1')).statusCode).toBe(204);
    const acoes = (await chamar(qa1, 'GET', '/api/acoes')).json();
    expect(acoes.some((a: { meta_id: string }) => a.meta_id === 'F1')).toBe(false);
    expect((await chamar(qa1, 'POST', '/api/checkins', checkin('m:F1'))).statusCode).toBe(404);
  });
});

describe('vínculo', () => {
  it('contribuidor não altera o vínculo de outra pessoa', async () => {
    expect((await chamar(qa1, 'PUT', '/api/vinculos/u-qateste2', { nome: 'Amanda Man' })).statusCode).toBe(403);
  });

  it('admin corrige o vínculo de outra pessoa', async () => {
    expect((await chamar(admin, 'PUT', '/api/vinculos/u-qateste2', { nome: 'Amanda Man' })).statusCode).toBe(200);
  });
});
