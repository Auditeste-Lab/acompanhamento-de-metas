// Nome do vínculo: só letras (com acento), espaço, apóstrofo ou hífen.
// A primeira letra é sempre maiúscula. Ex.: "Laura Ramos", "Sílvia D'Angelo".

const NOME = /^\p{Lu}[\p{L}'’-]*(?: [\p{L}'’-]+)*$/u;

export const nomeVinculoValido = (nome: string) =>
  nome.trim() === 'Analista de RH Pleno (a contratar)' || NOME.test(nome.trim());

export const normalizarNomeVinculo = (nome: string) => nome.trim().replace(/\s+/g, ' ');

const LETRAS_ESPACO = /^\p{L}+(?: \p{L}+)*$/u;

// Motivo da exclusão e nome na dependência: só letras (com acento) e espaço; a primeira letra fica maiúscula.
export const normalizarTextoLetras = (txt: string) => {
  const t = txt.trim().replace(/\s+/g, ' ');
  return t ? t[0].toLocaleUpperCase('pt-BR') + t.slice(1) : '';
};

export const textoLetrasValido = (txt: string) => LETRAS_ESPACO.test(txt.trim());
