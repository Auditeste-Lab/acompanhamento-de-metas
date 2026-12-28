// Mesma leitura de nomes do protótipo (DOCS/prototipo/shared/core.js: separa, canon, temPessoa).

export const separa = (txt: string | null | undefined) =>
  String(txt || '').split(/\s+e\s+|\s*·\s*|\s*,\s*|\s*\/\s*/).map((s) => s.trim()).filter(Boolean);

export function criarCanon(responsaveis: string[]) {
  const todos = [...new Set(responsaveis.flatMap(separa))];
  const completos = todos.filter((n) => n.includes(' '));
  const mapa = new Map<string, string>();
  for (const n of todos) {
    const alvo = n.includes(' ') ? [n] : completos.filter((c) => c.split(' ').includes(n));
    mapa.set(n, alvo.length === 1 ? alvo[0] : n);
  }
  const canon = (n: string) => mapa.get(n) || n;
  const temPessoa = (txt: string | null | undefined, nome: string | null | undefined) =>
    !!nome && separa(txt).some((p) => canon(p) === nome);
  const nomes = () => [...new Set(mapa.values())].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  return { canon, temPessoa, nomes };
}
