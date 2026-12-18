import argon2 from 'argon2';

export const gerarHash = (senha: string) => argon2.hash(senha, { type: argon2.argon2id });

export async function senhaConfere(hash: string, senha: string) {
  try {
    return await argon2.verify(hash, senha);
  } catch {
    return false;
  }
}
