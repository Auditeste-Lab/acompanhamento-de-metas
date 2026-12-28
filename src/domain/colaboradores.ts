// Contas fixas dos colaboradores do PE 2027 (ADR-006).
// Login: nome em minúsculas, sem acento, com ponto (ex.: laura.ramos).
// Senha: último nome + quantidade de letras do nome completo (ex.: ramos10).
// Sem sobrenome: o próprio nome + a quantidade de letras (ex.: bruna5).

export const FORA_DO_LOGIN = new Set(['Governança Técnica', 'Analista de RH Pleno (a contratar)']);

const semMarca = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/['’]/g, '');

export const loginDoNome = (nome: string) =>
  semMarca(nome).toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');

export const senhaDoNome = (nome: string) => {
  const partes = nome.trim().split(/\s+/);
  const base = partes.length > 1 ? partes[partes.length - 1] : partes[0];
  const letras = semMarca(nome).replace(/[^A-Za-z]/g, '').length;
  return semMarca(base).toLowerCase().replace(/[^a-z0-9]/g, '') + String(letras);
};

export const idDoLogin = (login: string) => 'u-' + login;
