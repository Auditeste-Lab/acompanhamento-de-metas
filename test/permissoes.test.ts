import { sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { criarDb } from '../src/db/client.js';
import { migrar } from '../src/db/migrate.js';
import { loginDoNome, senhaDoNome } from '../src/domain/colaboradores.js';
import { semearCatalogo, semearColaboradores, semearContas } from '../src/db/seed.js';

const URL_TESTE = process.env.DATABASE_URL_TEST ?? 'postgres://metas:metas@localhost:5433/metas_test';
const config = {
  DATABASE_URL: URL_TESTE, PORT: 0, NODE_ENV: 'test' as const,
  SEED_ADMIN_PASSWORD: 'admin-teste-123', SEED_QATESTE1_PASSWORD: 'qa1-teste-123', SEED_QATESTE2_PASSWORD: 'qa2-teste-123',
  CADASTRO_DOMINIO: 'auditeste.com.br',
};
const { db, pool } = criarDb(URL_TESTE);
let app: FastifyInstance;
const emails: { para: string; assunto: string; texto: string }[] = [];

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
  await semearColaboradores(db);
  app = await criarApp(db, {
    producao: false, log: false, appUrl: 'http://localhost:3000',
    enviarEmail: async (msg) => { emails.push(msg); },
  });
  admin = await entrar('admin', config.SEED_ADMIN_PASSWORD);
  qa1 = await entrar('qateste1', config.SEED_QATESTE1_PASSWORD);
  qa2 = await entrar('qateste2', config.SEED_QATESTE2_PASSWORD);
});

beforeEach(async () => {
  emails.length = 0;
  await db.execute(sql`delete from redefinicoes_senha; delete from login_falhas;
    delete from checkin_correcoes; delete from checkins; delete from vinculos;
    delete from acao_historico; delete from acoes where extra = true;
    delete from meta_historico; delete from metas where fonte = 'Incluída no painel';
    update metas set removido_em = null, removido_por = null, motivo_remocao = '', como_realizar = '', depende_areas = '{}', dependencia = '', depende_pessoa = '';
    update acoes set removido_em = null, removido_por = null;
    delete from usuarios where email is not null and id ~ '^u-[0-9a-f]{8}-';`);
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

  it('contas de teste entram e a subida remove qualquer vínculo delas', async () => {
    expect((await chamar(admin, 'PUT', '/api/vinculos/u-qateste1', { nome: 'Amanda Man' })).statusCode).toBe(200);
    await semearContas(db, config);
    const me = await chamar(admin, 'GET', '/api/me');
    expect(me.json()).toMatchObject({ login: 'admin', isAdmin: true, vinculo: null });
    const qa = await entrar('qateste1', config.SEED_QATESTE1_PASSWORD);
    expect((await chamar(qa, 'GET', '/api/me')).json()).toMatchObject({ login: 'qateste1', isAdmin: false, vinculo: null });
    expect((await chamar(qa, 'POST', '/api/checkins', checkin('m:F1'))).statusCode).toBe(403);
  });
});

describe('cadastro no primeiro acesso', () => {
  const novo = { email: 'Joana.Silva@Auditeste.com.br', senha: 'senha-forte-1', confirmacao: 'senha-forte-1' };
  const nomeNovo = 'Analista de RH Pleno (a contratar)';
  const loginNovo = loginDoNome(nomeNovo);
  const cadastrar = (payload: object) => app.inject({ method: 'POST', url: '/api/cadastro', payload });

  it('cria conta de contribuidor, já com sessão, e permite entrar pelo e-mail', async () => {
    const r = await cadastrar({ ...novo, perfil: 'admin', id: 'u-admin', login: 'joana.silva' });
    expect(r.statusCode).toBe(201);
    const c = r.cookies.find((x) => x.name === 'metas_sid')!;
    const me = await chamar({ cookie: `metas_sid=${c.value}` }, 'GET', '/api/me');
    expect(me.json()).toMatchObject({ isAdmin: false, vinculo: null, precisaNome: true });
    expect(me.json().id).not.toBe('u-admin');
    expect(String(me.json().login).startsWith('tmp-')).toBe(true);
    const [u] = (await db.execute(sql`select email, senha_hash from usuarios where email = 'joana.silva@auditeste.com.br'`)).rows as { email: string; senha_hash: string }[];
    expect(u.email).toBe('joana.silva@auditeste.com.br');
    expect(u.senha_hash.startsWith('$argon2id$')).toBe(true);
    await entrar('JOANA.SILVA@auditeste.com.br', novo.senha);
  });

  it('nova conta escolhe o nome, o nome vira o usuário e passa a responder pelas metas dele', async () => {
    const r = await cadastrar(novo);
    const s = { cookie: `metas_sid=${r.cookies.find((x) => x.name === 'metas_sid')!.value}` };
    const nomes = (await chamar(s, 'GET', '/api/pessoas')).json() as string[];
    expect(nomes).toContain('Amanda Man');
    expect(nomes).not.toContain('Governança Técnica');
    const v = await chamar(s, 'PUT', `/api/vinculos/${r.json().id}`, { nome: nomeNovo });
    expect(v.statusCode).toBe(200);
    expect(v.json()).toMatchObject({ nome: nomeNovo, login: loginNovo });
    expect((await chamar(s, 'GET', '/api/me')).json()).toMatchObject({ login: loginNovo, vinculo: nomeNovo, precisaNome: false });
    await entrar(loginNovo, novo.senha);
    const metas = (await chamar(s, 'GET', '/api/metas')).json() as { id: string; responsavel: string }[];
    const dela = metas.find((m) => m.responsavel === nomeNovo);
    expect((await chamar(s, 'POST', '/api/checkins', checkin('m:' + dela!.id))).statusCode).toBe(201);
    expect((await chamar(s, 'POST', '/api/checkins', checkin('m:A01'))).statusCode).toBe(403);
  });

  it('recusa senhas diferentes', async () => {
    const r = await cadastrar({ ...novo, confirmacao: 'outra-senha-1' });
    expect(r.statusCode).toBe(400);
    expect(r.json().campo).toBe('confirmacao');
  });

  it('recusa senha curta e e-mail inválido', async () => {
    expect((await cadastrar({ ...novo, senha: 'curta', confirmacao: 'curta' })).statusCode).toBe(400);
    expect((await cadastrar({ ...novo, email: 'nao-e-email' })).statusCode).toBe(400);
  });

  it('recusa e-mail de fora da Auditeste', async () => {
    for (const email of ['joana@gmail.com', 'joana@auditeste.com.br.evil.com', 'joana@evilauditeste.com.br']) {
      const r = await cadastrar({ ...novo, email });
      expect(r.statusCode).toBe(400);
      expect(r.json().campo).toBe('email');
    }
  });

  it('recusa e-mail já usado, inclusive o das contas dos colaboradores', async () => {
    expect((await cadastrar(novo)).statusCode).toBe(201);
    expect((await cadastrar(novo)).statusCode).toBe(409);
    expect((await cadastrar({ ...novo, email: 'laura.ramos@auditeste.com.br' })).statusCode).toBe(409);
  });

  it('não grava nada quando o cadastro é recusado', async () => {
    await cadastrar({ ...novo, confirmacao: 'diferente-1' });
    await cadastrar({ ...novo, email: 'joana@gmail.com' });
    const r = await app.inject({ method: 'POST', url: '/api/login', payload: { login: novo.email, senha: novo.senha } });
    expect(r.statusCode).toBe(401);
  });

  it('lista de pessoas exige sessão', async () => {
    expect((await chamar(null, 'GET', '/api/pessoas')).statusCode).toBe(401);
  });
});

describe('contas dos colaboradores', () => {
  it('monta login e senha a partir do nome', () => {
    expect(loginDoNome('Laura Ramos')).toBe('laura.ramos');
    expect(senhaDoNome('Alexandre Frade')).toBe('frade14');
    expect(loginDoNome('Sílvia D’Angelo')).toBe('silvia.dangelo');
    expect(senhaDoNome('Sílvia D’Angelo')).toBe('dangelo13');
    expect(senhaDoNome('Bruna')).toBe('bruna5');
    expect(senhaDoNome('Fernanda')).toBe('fernanda8');
  });

  it('entra já vinculado ao próprio nome e só altera as metas dele', async () => {
    await db.execute(sql`delete from vinculos`);
    await semearColaboradores(db);
    const s = await entrar('laura.ramos', senhaDoNome('Laura Ramos'));
    const me = await chamar(s, 'GET', '/api/me');
    expect(me.json()).toMatchObject({ login: 'laura.ramos', isAdmin: false, vinculo: 'Laura Ramos', nome: 'Laura Ramos' });
    const metas = (await chamar(s, 'GET', '/api/metas')).json() as { id: string; responsavel: string; area: string }[];
    const dela = metas.find((m) => m.responsavel.includes('Laura Ramos'));
    const outra = metas.find((m) => m.responsavel.includes('Rafael Ramos'));
    expect(dela?.area).toBe('Marketing');
    expect((await chamar(s, 'POST', '/api/checkins', checkin('m:' + dela!.id))).statusCode).toBe(201);
    expect((await chamar(s, 'POST', '/api/checkins', checkin('m:' + outra!.id))).statusCode).toBe(403);
  });

  it('não cria login para o analista a contratar nem para a Governança Técnica', async () => {
    const r = await app.inject({ method: 'POST', url: '/api/login', payload: { login: 'analista.de.rh.pleno.a.contratar', senha: 'qualquer1' } });
    expect(r.statusCode).toBe(401);
    const g = await app.inject({ method: 'POST', url: '/api/login', payload: { login: 'governanca.tecnica', senha: 'qualquer1' } });
    expect(g.statusCode).toBe(401);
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

  it('inclusão, edição e remoção de ação guardam os valores anteriores', async () => {
    const a = (await chamar(qa1, 'POST', '/api/acoes', { meta_id: 'F1', periodo: 'T1', acao: 'Fechar 3 contratos', alvo: 3 })).json();
    await chamar(admin, 'PATCH', `/api/acoes/${a.id}`, { alvo: 5, acao: 'Fechar 5 contratos' });
    expect((await chamar(qa1, 'DELETE', `/api/acoes/${a.id}`)).statusCode).toBe(204);
    const h = (await chamar(qa2, 'GET', `/api/acoes/${a.id}/historico`)).json();
    expect(h.map((x: { tipo: string }) => x.tipo)).toEqual(['remocao', 'edicao', 'inclusao']);
    expect(h[1]).toMatchObject({ antes: { alvo: 3, acao: 'Fechar 3 contratos' }, depois: { alvo: 5, acao: 'Fechar 5 contratos' }, por: 'u-admin' });
    expect(h[0]).toMatchObject({ antes: { alvo: 5 }, depois: null, por: 'u-qateste1', nome: 'Amanda Man' });
    const daMeta = (await chamar(qa2, 'GET', '/api/metas/F1/historico')).json();
    expect(daMeta.filter((x: { entidade: string }) => x.entidade === 'acao')).toHaveLength(3);
  });

  it('edição de ação recusada não gera histórico', async () => {
    expect((await chamar(qa1, 'PATCH', '/api/acoes/F1-T1', { alvo: 1 })).statusCode).toBe(403);
    expect((await chamar(qa1, 'DELETE', '/api/acoes/F1-T1')).statusCode).toBe(403);
    expect((await chamar(admin, 'GET', '/api/acoes/F1-T1/historico')).json()).toHaveLength(0);
    expect((await chamar(null, 'GET', '/api/acoes/F1-T1/historico')).statusCode).toBe(401);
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

  const historico = async (id: string) => (await chamar(qa2, 'GET', `/api/metas/${id}/historico`)).json();

  it('contribuidor inclui meta em que é responsável e a inclusão entra no histórico', async () => {
    const r = await chamar(qa1, 'POST', '/api/metas', nova);
    expect(r.statusCode).toBe(201);
    const h = await historico(r.json().id);
    expect(h).toHaveLength(1);
    expect(h[0]).toMatchObject({ tipo: 'inclusao', antes: null, depois: { alvo: 10, meta: '10' }, por: 'u-qateste1', nome: 'Amanda Man' });
  });

  it('contribuidor não inclui meta com outro responsável', async () => {
    expect((await chamar(qa1, 'POST', '/api/metas', { ...nova, responsavel: 'Rafael Ramos' })).statusCode).toBe(403);
  });

  it('contribuidor sem vínculo não inclui, edita nem remove meta', async () => {
    await db.execute(sql`delete from vinculos where usuario_id = 'u-qateste1'`);
    expect((await chamar(qa1, 'POST', '/api/metas', nova)).statusCode).toBe(403);
    expect((await chamar(qa1, 'PATCH', '/api/metas/F1', { meta: 'x' })).statusCode).toBe(403);
    expect((await chamar(qa1, 'DELETE', '/api/metas/F1', { motivo: 'Meta duplicada' })).statusCode).toBe(403);
  });

  it('contribuidor edita a própria meta e o histórico guarda o valor e o texto anteriores', async () => {
    const m = (await chamar(qa1, 'POST', '/api/metas', { ...nova, unidade: 'R$', alvo: 750000, meta: 'R$ 750 mil' })).json();
    const p = await chamar(qa1, 'PATCH', `/api/metas/${m.id}`, { alvo: 800000, meta: 'R$ 800 mil' });
    expect(p.statusCode).toBe(200);
    expect(p.json()).toMatchObject({ alvo: 800000, meta: 'R$ 800 mil' });
    const [ed] = await historico(m.id);
    expect(ed).toMatchObject({ tipo: 'edicao', antes: { alvo: 750000, meta: 'R$ 750 mil', unidade: 'R$' }, depois: { alvo: 800000, meta: 'R$ 800 mil' }, por: 'u-qateste1' });
  });

  it('edição sem mudança não gera histórico', async () => {
    const m = (await chamar(qa1, 'POST', '/api/metas', nova)).json();
    expect((await chamar(qa1, 'PATCH', `/api/metas/${m.id}`, { meta: '10' })).statusCode).toBe(200);
    expect(await historico(m.id)).toHaveLength(1);
  });

  it('contribuidor não edita nem remove meta de outra pessoa', async () => {
    expect((await chamar(qa1, 'PATCH', '/api/metas/A01', { meta: 'x' })).statusCode).toBe(403);
    expect((await chamar(qa1, 'DELETE', '/api/metas/A01', { motivo: 'Meta duplicada' })).statusCode).toBe(403);
    expect(await historico('A01')).toHaveLength(0);
  });

  it('contribuidor não transfere a própria meta para outra pessoa', async () => {
    const m = (await chamar(qa1, 'POST', '/api/metas', nova)).json();
    expect((await chamar(qa1, 'PATCH', `/api/metas/${m.id}`, { responsavel: 'Rafael Ramos' })).statusCode).toBe(403);
    expect(await historico(m.id)).toHaveLength(1);
    expect((await chamar(qa1, 'PATCH', `/api/metas/${m.id}`, { responsavel: 'Amanda Man e Rafael Ramos' })).statusCode).toBe(200);
  });

  it('contribuidor remove a própria meta e o histórico guarda o que ela era', async () => {
    expect((await chamar(qa1, 'DELETE', '/api/metas/F1')).statusCode).toBe(400);
    expect((await chamar(qa1, 'DELETE', '/api/metas/F1', { motivo: 'meta 2' })).statusCode).toBe(400);
    expect((await chamar(qa1, 'DELETE', '/api/metas/F1', { motivo: 'meta duplicada no planejamento' })).statusCode).toBe(204);
    const metas = (await chamar(qa2, 'GET', '/api/metas')).json();
    expect(metas.some((m: { id: string }) => m.id === 'F1')).toBe(false);
    const [rem] = await historico('F1');
    expect(rem).toMatchObject({ tipo: 'remocao', por: 'u-qateste1', antes: { responsavel: 'Amanda Man' }, depois: { motivo_remocao: 'Meta duplicada no planejamento' } });
    const removidas = (await chamar(qa2, 'GET', '/api/metas-removidas')).json();
    expect(removidas.find((m: { id: string }) => m.id === 'F1')).toMatchObject({ removido_por: 'u-qateste1', motivo_remocao: 'Meta duplicada no planejamento' });
    expect((await chamar(qa1, 'PATCH', '/api/metas/F1', { meta: 'x' })).statusCode).toBe(404);
  });

  it('responsável descreve como a meta será realizada e o texto anterior fica no histórico', async () => {
    await chamar(qa1, 'PATCH', '/api/metas/F1', { como_realizar: 'Revisão mensal de margem' });
    const p = await chamar(qa1, 'PATCH', '/api/metas/F1', { como_realizar: 'Revisão quinzenal de margem por cliente' });
    expect(p.json()).toMatchObject({ como_realizar: 'Revisão quinzenal de margem por cliente' });
    const [ed] = await historico('F1');
    expect(ed).toMatchObject({ tipo: 'edicao', antes: { como_realizar: 'Revisão mensal de margem' }, depois: { como_realizar: 'Revisão quinzenal de margem por cliente' } });
  });

  it('responsável marca dependência de mais de uma área; sem área, a descrição é limpa', async () => {
    expect((await chamar(qa1, 'PATCH', '/api/metas/F1', { depende_areas: ['Comercial'], dependencia: 'Previsão de vendas até o dia 5' })).statusCode).toBe(400);
    expect((await chamar(qa1, 'PATCH', '/api/metas/F1', { depende_areas: ['Comercial'], dependencia: 'Previsão', depende_pessoa: 'Laura 2' })).statusCode).toBe(400);
    const p = await chamar(qa1, 'PATCH', '/api/metas/F1', { depende_areas: ['Comercial', 'Marketing', 'Comercial'], dependencia: 'Previsão de vendas até o dia 5', depende_pessoa: 'amanda man' });
    expect(p.statusCode).toBe(200);
    expect(p.json()).toMatchObject({ depende_areas: ['Comercial', 'Marketing'], dependencia: 'Previsão de vendas até o dia 5', depende_pessoa: 'Amanda man' });
    const q = await chamar(qa1, 'PATCH', '/api/metas/F1', { depende_areas: [] });
    expect(q.json()).toMatchObject({ depende_areas: [], dependencia: '', depende_pessoa: '' });
    const [ed] = await historico('F1');
    expect(ed).toMatchObject({ antes: { depende_areas: ['Comercial', 'Marketing'], dependencia: 'Previsão de vendas até o dia 5', depende_pessoa: 'Amanda man' }, depois: { depende_areas: [], dependencia: '', depende_pessoa: '' } });
    const n = await chamar(qa1, 'POST', '/api/metas', { ...nova, dependencia: 'sem área', depende_pessoa: 'Amanda Man' });
    expect(n.json()).toMatchObject({ depende_areas: [], dependencia: '', depende_pessoa: '' });
  });

  it('rejeita dependência de área que não existe', async () => {
    expect((await chamar(qa1, 'PATCH', '/api/metas/F1', { depende_areas: ['Área inventada'] })).statusCode).toBe(400);
    expect((await chamar(qa1, 'POST', '/api/metas', { ...nova, depende_areas: ['Área inventada'] })).statusCode).toBe(400);
    expect(await historico('F1')).toHaveLength(0);
  });

  it('contribuidor não altera como será realizada nem a dependência de meta de outra pessoa', async () => {
    expect((await chamar(qa1, 'PATCH', '/api/metas/A01', { como_realizar: 'x' })).statusCode).toBe(403);
    expect((await chamar(qa1, 'PATCH', '/api/metas/A01', { depende_areas: ['Comercial'], dependencia: 'x' })).statusCode).toBe(403);
    expect((await chamar(qa2, 'GET', '/api/metas')).json().find((m: { id: string }) => m.id === 'A01'))
      .toMatchObject({ como_realizar: '', depende_areas: [], depende_pessoa: '' });
  });

  it('histórico e metas removidas exigem login', async () => {
    expect((await chamar(null, 'GET', '/api/metas/F1/historico')).statusCode).toBe(401);
    expect((await chamar(null, 'GET', '/api/metas-removidas')).statusCode).toBe(401);
  });

  it('admin inclui, edita e remove meta; remoção leva o plano junto', async () => {
    const m = await chamar(admin, 'POST', '/api/metas', nova);
    expect(m.statusCode).toBe(201);
    expect((await chamar(admin, 'PATCH', `/api/metas/${m.json().id}`, { meta: '20', status_pe: 'Concluído' })).json())
      .toMatchObject({ meta: '20', status_pe: 'Concluído' });
    expect((await historico(m.json().id)).map((h: { tipo: string }) => h.tipo)).toEqual(['edicao', 'inclusao']);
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
    expect((await chamar(admin, 'PUT', '/api/vinculos/u-qateste2', { nome: 'Bruna' })).statusCode).toBe(200);
  });

  it('depois do primeiro vínculo o próprio usuário não altera o nome', async () => {
    expect((await chamar(qa1, 'PUT', '/api/vinculos/u-qateste1', { nome: 'Bruna' })).statusCode).toBe(403);
  });

  it('não permite dois usuários com o mesmo nome', async () => {
    await db.execute(sql`delete from vinculos where usuario_id = 'u-qateste2'`);
    expect((await chamar(qa2, 'PUT', '/api/vinculos/u-qateste2', { nome: 'Amanda Man' })).statusCode).toBe(409);
  });

  it('recusa nome com número ou primeira letra minúscula', async () => {
    await db.execute(sql`delete from vinculos where usuario_id = 'u-qateste2'`);
    expect((await chamar(qa2, 'PUT', '/api/vinculos/u-qateste2', { nome: 'amanda Man' })).statusCode).toBe(400);
    expect((await chamar(qa2, 'PUT', '/api/vinculos/u-qateste2', { nome: 'Amanda 2' })).statusCode).toBe(400);
  });
});

describe('senha', () => {
  it('altera a senha do usuário logado', async () => {
    const r = await chamar(qa1, 'POST', '/api/senha', { atual: config.SEED_QATESTE1_PASSWORD, nova: 'nova-senha-1', confirmacao: 'nova-senha-1' });
    expect(r.statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/api/login', payload: { login: 'qateste1', senha: 'nova-senha-1' } })).statusCode).toBe(200);
    await chamar(qa1, 'POST', '/api/senha', { atual: 'nova-senha-1', nova: config.SEED_QATESTE1_PASSWORD, confirmacao: config.SEED_QATESTE1_PASSWORD });
  });

  it('recusa troca com senha atual errada', async () => {
    expect((await chamar(qa1, 'POST', '/api/senha', { atual: 'errada', nova: 'nova-senha-1', confirmacao: 'nova-senha-1' })).statusCode).toBe(400);
  });

  it('depois de 5 falhas o login pede redefinição e o e-mail recebe o link', async () => {
    await db.execute(sql`delete from vinculos`);
    await semearColaboradores(db);
    for (let i = 0; i < 4; i++) {
      const r = await app.inject({ method: 'POST', url: '/api/login', payload: { login: 'laura.ramos', senha: 'errada' } });
      expect(r.statusCode).toBe(401);
      expect(r.json().redefinir).toBeFalsy();
    }
    const quinta = await app.inject({ method: 'POST', url: '/api/login', payload: { login: 'laura.ramos', senha: 'errada' } });
    expect(quinta.statusCode).toBe(401);
    expect(quinta.json().redefinir).toBe(true);
    const pedido = await app.inject({ method: 'POST', url: '/api/senha/redefinir', payload: { email: 'laura.ramos@auditeste.com.br' } });
    expect(pedido.statusCode).toBe(200);
    expect(emails).toHaveLength(1);
    expect(emails[0].para).toBe('laura.ramos@auditeste.com.br');
    const token = new URL(emails[0].texto.split('\n').find((l) => l.startsWith('http'))!).searchParams.get('token');
    const nova = await app.inject({ method: 'POST', url: '/api/senha/nova', payload: { token, senha: 'senha-nova-9', confirmacao: 'senha-nova-9' } });
    expect(nova.statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/api/login', payload: { login: 'laura.ramos', senha: 'senha-nova-9' } })).statusCode).toBe(200);
    const { gerarHash } = await import('../src/auth/senha.js');
    await db.execute(sql`update usuarios set senha_hash = ${await gerarHash(senhaDoNome('Laura Ramos'))} where login = 'laura.ramos'`);
  });

  it('redefinição com e-mail de fora da Auditeste é recusada', async () => {
    expect((await app.inject({ method: 'POST', url: '/api/senha/redefinir', payload: { email: 'laura@gmail.com' } })).statusCode).toBe(400);
  });
});
