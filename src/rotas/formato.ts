import type { ValoresAcao, ValoresCheckin, ValoresMeta, acoes, checkins, metas } from '../db/schema.js';

// O front (DOCS/prototipo) usa os nomes de campo do MODELO-DE-DADOS.md.

export const metaJson = (m: typeof metas.$inferSelect) => ({
  id: m.id, ordem: m.ordem, area: m.area, sub: m.sub, responsavel: m.responsavel, indicador: m.indicador, meta: m.meta,
  alvo: m.alvo, unidade: m.unidade, direcao: m.direcao, ciclo: m.ciclo, prazo: m.prazo, status_pe: m.statusPe,
  detalhe: m.detalhe, como_realizar: m.comoRealizar, depende_areas: m.dependeAreas, dependencia: m.dependencia,
  depende_pessoa: m.dependePessoa, motivo_remocao: m.motivoRemocao, fonte: m.fonte,
});

export const acaoJson = (a: typeof acoes.$inferSelect) => ({
  id: a.id, meta_id: a.metaId, periodo: a.periodo, acao: a.acao, alvo: a.alvo, unidade: a.unidade,
  responsavel: a.responsavel, status: a.status, ordem: a.ordem, extra: a.extra, por: a.criadoPor, em: a.criadoEm.toISOString(),
});

export const checkinJson = (c: typeof checkins.$inferSelect) => ({
  id: c.id, ref: c.ref, tipo: c.tipo, meta_id: c.metaId, status: c.status, realizado: c.realizado, feito: c.feito,
  proximo: c.proximo, impedimentos: c.impedimentos, por: c.por, nome: c.nome, em: c.em.toISOString(),
  editado_em: c.editadoEm?.toISOString() ?? null,
});

export const valoresMeta = (m: typeof metas.$inferSelect): ValoresMeta => ({
  area: m.area, sub: m.sub, responsavel: m.responsavel, indicador: m.indicador, meta: m.meta, alvo: m.alvo,
  unidade: m.unidade, direcao: m.direcao, ciclo: m.ciclo, prazo: m.prazo, status_pe: m.statusPe, detalhe: m.detalhe,
  como_realizar: m.comoRealizar, depende_areas: m.dependeAreas, dependencia: m.dependencia, depende_pessoa: m.dependePessoa,
});

export const valoresAcao = (a: typeof acoes.$inferSelect): ValoresAcao => ({
  periodo: a.periodo, acao: a.acao, alvo: a.alvo, unidade: a.unidade, responsavel: a.responsavel, status: a.status,
});

export const valoresCheckin = (c: typeof checkins.$inferSelect): ValoresCheckin => ({
  status: c.status, realizado: c.realizado, feito: c.feito, proximo: c.proximo, impedimentos: c.impedimentos,
});
