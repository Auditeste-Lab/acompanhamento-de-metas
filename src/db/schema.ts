import { boolean, doublePrecision, index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const usuarios = pgTable('usuarios', {
  id: text('id').primaryKey(),
  login: text('login').notNull().unique(),
  email: text('email').unique(),
  nomeExibicao: text('nome_exibicao').notNull(),
  senhaHash: text('senha_hash').notNull(),
  perfil: text('perfil', { enum: ['admin', 'contribuidor'] }).notNull(),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const sessoes = pgTable('sessoes', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull().references(() => usuarios.id, { onDelete: 'cascade' }),
  expiraEm: timestamp('expira_em', { withTimezone: true }).notNull(),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

const remocao = {
  removidoEm: timestamp('removido_em', { withTimezone: true }),
  removidoPor: text('removido_por'),
};
const edicao = {
  editadoEm: timestamp('editado_em', { withTimezone: true }),
  editadoPor: text('editado_por'),
};

export const metas = pgTable('metas', {
  id: text('id').primaryKey(),
  ordem: doublePrecision('ordem').notNull(),
  area: text('area').notNull(),
  sub: text('sub').notNull().default(''),
  responsavel: text('responsavel').notNull(),
  indicador: text('indicador').notNull(),
  meta: text('meta').notNull(),
  alvo: doublePrecision('alvo'),
  unidade: text('unidade').notNull().default(''),
  direcao: text('direcao', { enum: ['max', 'min'] }).notNull().default('max'),
  ciclo: text('ciclo').notNull().default('Anual'),
  prazo: text('prazo').notNull().default('Ano'),
  statusPe: text('status_pe').notNull().default('Não iniciado'),
  detalhe: text('detalhe').notNull().default(''),
  comoRealizar: text('como_realizar').notNull().default(''),
  dependeAreas: text('depende_areas').array().notNull().default([]),
  dependencia: text('dependencia').notNull().default(''),
  dependePessoa: text('depende_pessoa').notNull().default(''),
  motivoRemocao: text('motivo_remocao').notNull().default(''),
  fonte: text('fonte').notNull().default(''),
  ...edicao,
  ...remocao,
});

export const acoes = pgTable('acoes', {
  id: text('id').primaryKey(),
  metaId: text('meta_id').notNull().references(() => metas.id),
  periodo: text('periodo').notNull(),
  acao: text('acao').notNull(),
  alvo: doublePrecision('alvo'),
  unidade: text('unidade').notNull().default(''),
  responsavel: text('responsavel').notNull().default(''),
  status: text('status').notNull().default('Não iniciado'),
  ordem: doublePrecision('ordem').notNull().default(0),
  extra: boolean('extra').notNull().default(false),
  criadoPor: text('criado_por'),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  ...edicao,
  ...remocao,
}, (t) => [index('acoes_meta_idx').on(t.metaId)]);

export const checkins = pgTable('checkins', {
  id: text('id').primaryKey(),
  ref: text('ref').notNull(),
  tipo: text('tipo', { enum: ['a', 'm'] }).notNull(),
  metaId: text('meta_id').notNull().references(() => metas.id),
  status: text('status').notNull(),
  realizado: doublePrecision('realizado'),
  feito: text('feito').notNull().default(''),
  proximo: text('proximo').notNull().default(''),
  impedimentos: text('impedimentos').notNull().default(''),
  por: text('por').notNull().references(() => usuarios.id),
  nome: text('nome').notNull(),
  em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
  ...edicao,
  ...remocao,
}, (t) => [index('checkins_ref_idx').on(t.ref)]);

export type ValoresCheckin = {
  status: string;
  realizado: number | null;
  feito: string;
  proximo: string;
  impedimentos: string;
};

export const checkinCorrecoes = pgTable('checkin_correcoes', {
  id: text('id').primaryKey(),
  checkinId: text('checkin_id').notNull().references(() => checkins.id),
  antes: jsonb('antes').$type<ValoresCheckin>().notNull(),
  depois: jsonb('depois').$type<ValoresCheckin>().notNull(),
  por: text('por').notNull().references(() => usuarios.id),
  em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('checkin_correcoes_checkin_idx').on(t.checkinId)]);

export type ValoresMeta = {
  area: string;
  sub: string;
  responsavel: string;
  indicador: string;
  meta: string;
  alvo: number | null;
  unidade: string;
  direcao: string;
  ciclo: string;
  prazo: string;
  status_pe: string;
  detalhe: string;
  como_realizar: string;
  depende_areas: string[];
  dependencia: string;
  depende_pessoa: string;
  motivo_remocao?: string;
};

export const metaHistorico = pgTable('meta_historico', {
  id: text('id').primaryKey(),
  metaId: text('meta_id').notNull().references(() => metas.id),
  tipo: text('tipo', { enum: ['inclusao', 'edicao', 'remocao'] }).notNull(),
  antes: jsonb('antes').$type<ValoresMeta>(),
  depois: jsonb('depois').$type<ValoresMeta>(),
  por: text('por').notNull().references(() => usuarios.id),
  em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('meta_historico_meta_idx').on(t.metaId)]);

export type ValoresAcao = {
  periodo: string;
  acao: string;
  alvo: number | null;
  unidade: string;
  responsavel: string;
  status: string;
};

export const acaoHistorico = pgTable('acao_historico', {
  id: text('id').primaryKey(),
  acaoId: text('acao_id').notNull().references(() => acoes.id),
  metaId: text('meta_id').notNull().references(() => metas.id),
  tipo: text('tipo', { enum: ['inclusao', 'edicao', 'remocao'] }).notNull(),
  antes: jsonb('antes').$type<ValoresAcao>(),
  depois: jsonb('depois').$type<ValoresAcao>(),
  por: text('por').notNull().references(() => usuarios.id),
  em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('acao_historico_acao_idx').on(t.acaoId), index('acao_historico_meta_idx').on(t.metaId)]);

export const vinculos = pgTable('vinculos', {
  usuarioId: text('usuario_id').primaryKey().references(() => usuarios.id, { onDelete: 'cascade' }),
  nome: text('nome').notNull().unique(),
  em: timestamp('em', { withTimezone: true }).notNull().defaultNow(),
});

export const loginFalhas = pgTable('login_falhas', {
  chave: text('chave').primaryKey(),
  falhas: integer('falhas').notNull().default(0),
  atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const redefinicoesSenha = pgTable('redefinicoes_senha', {
  id: text('id').primaryKey(),
  usuarioId: text('usuario_id').notNull().references(() => usuarios.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiraEm: timestamp('expira_em', { withTimezone: true }).notNull(),
  usadoEm: timestamp('usado_em', { withTimezone: true }),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});
