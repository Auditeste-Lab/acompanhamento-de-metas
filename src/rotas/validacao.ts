import { z } from 'zod';

export const STATUS = ['Não iniciado', 'Em andamento', 'Concluído', 'Atrasado'] as const;
export const PERIODOS = ['T1', 'T2', 'T3', 'T4', 'Ano'] as const;

const texto = (max: number) => z.string().trim().max(max);
const numero = z.number().finite().nullable();
const areas = z.array(texto(80).min(1)).max(20).transform((l) => [...new Set(l)]);

export const loginBody = z.object({ login: texto(120).min(1), senha: z.string().min(1).max(200) });

export const cadastroBody = z.object({
  email: z.string().trim().toLowerCase().max(120).pipe(z.email()),
  senha: z.string().min(8).max(200),
  confirmacao: z.string().max(200),
}).refine((b) => b.senha === b.confirmacao, { path: ['confirmacao'], message: 'As senhas não conferem.' });

export const remocaoMetaBody = z.object({
  motivo: texto(200).min(1),
});

export const vinculoBody = z.object({ nome: texto(120).min(1) });

export const senhaBody = z.object({
  atual: z.string().min(1).max(200),
  nova: z.string().min(8).max(200),
  confirmacao: z.string().max(200),
}).refine((b) => b.nova === b.confirmacao, { path: ['confirmacao'], message: 'As senhas não conferem.' });

export const redefinirPedidoBody = z.object({
  email: z.string().trim().toLowerCase().max(120).pipe(z.email()),
});

export const redefinirSenhaBody = z.object({
  token: z.string().min(20).max(200),
  senha: z.string().min(8).max(200),
  confirmacao: z.string().max(200),
}).refine((b) => b.senha === b.confirmacao, { path: ['confirmacao'], message: 'As senhas não conferem.' });

export const checkinBody = z.object({
  ref: z.string().regex(/^[am]:[\w-]{1,60}$/),
  status: z.enum(STATUS),
  realizado: numero.optional().default(null),
  feito: texto(800).default(''),
  proximo: texto(600).default(''),
  impedimentos: texto(600).default(''),
});

export const checkinPatch = z.object({
  status: z.enum(STATUS),
  realizado: numero,
  feito: texto(800),
  proximo: texto(600),
  impedimentos: texto(600),
}).partial();

export const acaoBody = z.object({
  meta_id: z.string().min(1).max(60),
  periodo: z.enum(PERIODOS),
  acao: texto(400).min(1),
  alvo: numero.optional().default(null),
});

export const acaoPatch = z.object({
  periodo: z.enum(PERIODOS),
  acao: texto(400).min(1),
  alvo: numero,
  responsavel: texto(200),
  status: z.enum(STATUS),
}).partial();

export const metaBody = z.object({
  area: texto(80).min(1),
  sub: texto(120).default(''),
  responsavel: texto(200).min(1),
  indicador: texto(200).min(1),
  meta: texto(200).min(1),
  alvo: numero.optional().default(null),
  unidade: texto(20).default(''),
  direcao: z.enum(['max', 'min']).default('max'),
  ciclo: texto(40).default('Anual'),
  prazo: z.enum(PERIODOS).default('Ano'),
  status_pe: z.enum(STATUS).default('Não iniciado'),
  detalhe: texto(1000).default(''),
  como_realizar: texto(2000).default(''),
  depende_areas: areas.default([]),
  dependencia: texto(400).default(''),
  depende_pessoa: texto(120).default(''),
});

export const metaPatch = z.object({
  area: texto(80).min(1),
  sub: texto(120),
  responsavel: texto(200).min(1),
  indicador: texto(200).min(1),
  meta: texto(200).min(1),
  alvo: numero,
  unidade: texto(20),
  direcao: z.enum(['max', 'min']),
  ciclo: texto(40),
  prazo: z.enum(PERIODOS),
  status_pe: z.enum(STATUS),
  detalhe: texto(1000),
  como_realizar: texto(2000),
  depende_areas: areas,
  dependencia: texto(400),
  depende_pessoa: texto(120),
}).partial();
