/**
 * GTIN (EAN/UPC): 8, 12, 13 ou 14 dígitos com dígito verificador GS1 (módulo 10,
 * pesos 3 e 1 da direita para a esquerda). Regras I03-10/I12-10 da NT 2021.003.
 */

export const SEM_GTIN = 'SEM GTIN';

/** Dígito verificador GS1 para o corpo do GTIN (sem o último dígito). */
export function digitoGtin(corpo: string): number {
  let soma = 0;
  for (let i = 0; i < corpo.length; i++) {
    const d = Number(corpo[corpo.length - 1 - i]);
    soma += i % 2 === 0 ? d * 3 : d;
  }
  return (10 - (soma % 10)) % 10;
}

/** GTIN-8/12/13/14 com dígito verificador correto. "SEM GTIN" não é GTIN. */
export function gtinValido(gtin: string): boolean {
  if (!/^(\d{8}|\d{12,14})$/.test(gtin ?? '')) return false;
  return digitoGtin(gtin.slice(0, -1)) === Number(gtin.slice(-1));
}

/** GTIN com 14 posições (zeros à esquerda), como a SEFAZ normaliza. */
export function normalizarGtin(gtin: string): string {
  return gtin.padStart(14, '0');
}

/**
 * Prefixo GS1 (país/entidade que concedeu o código), pela normalização da
 * NT 2022.001: GTIN-8 → posições 7 a 9; demais → posições 2 a 4. Brasil: 789 e 790.
 */
export function prefixoGs1(gtin: string): string {
  const n = normalizarGtin(gtin);
  return n.startsWith('000000') ? n.substring(6, 9) : n.substring(1, 4);
}

/** "SEM GTIN", vazio ou ausente: produto sem código GTIN. */
export function semGtin(valor: string | undefined): boolean {
  return valor === undefined || valor === '' || valor === SEM_GTIN;
}
