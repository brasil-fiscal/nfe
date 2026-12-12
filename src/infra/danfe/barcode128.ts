/**
 * Code 128 da chave de acesso. Chave so com digitos sai em Code 128C (pares de
 * digitos, como sempre); chave com CNPJ alfanumerico sai em Code 128A (um
 * simbolo por caractere), conforme a NT 2026.004.
 */

// Patterns Code128: cada simbolo tem 6 elementos (3 barras + 3 espacos)
// Valor = indice no array
export const PATTERNS: readonly (readonly number[])[] = [
  [2,1,2,2,2,2],[2,2,2,1,2,2],[2,2,2,2,2,1],[1,2,1,2,2,3],[1,2,1,3,2,2],
  [1,3,1,2,2,2],[1,2,2,2,1,3],[1,2,2,3,1,2],[1,3,2,2,1,2],[2,2,1,2,1,3],
  [2,2,1,3,1,2],[2,3,1,2,1,2],[1,1,2,2,3,2],[1,2,2,1,3,2],[1,2,2,2,3,1],
  [1,1,3,2,2,2],[1,2,3,1,2,2],[1,2,3,2,2,1],[2,2,3,2,1,1],[2,2,1,1,3,2],
  [2,2,1,2,3,1],[2,1,3,2,1,2],[2,2,3,1,1,2],[3,1,2,1,3,1],[3,1,1,2,2,2],
  [3,2,1,1,2,2],[3,2,1,2,2,1],[3,1,2,2,1,2],[3,2,2,1,1,2],[3,2,2,2,1,1],
  [2,1,2,1,2,3],[2,1,2,3,2,1],[2,3,2,1,2,1],[1,1,1,3,2,3],[1,3,1,1,2,3],
  [1,3,1,3,2,1],[1,1,2,3,1,3],[1,3,2,1,1,3],[1,3,2,3,1,1],[2,1,1,3,1,3],
  [2,3,1,1,1,3],[2,3,1,3,1,1],[1,1,2,1,3,3],[1,1,2,3,3,1],[1,3,2,1,3,1],
  [1,1,3,1,2,3],[1,1,3,3,2,1],[1,3,3,1,2,1],[3,1,3,1,2,1],[2,1,1,3,3,1],
  [2,3,1,1,3,1],[2,1,3,1,1,3],[2,1,3,3,1,1],[2,1,3,1,3,1],[3,1,1,1,2,3],
  [3,1,1,3,2,1],[3,3,1,1,2,1],[3,1,2,1,1,3],[3,1,2,3,1,1],[3,3,2,1,1,1],
  [3,1,4,1,1,1],[2,2,1,4,1,1],[4,3,1,1,1,1],[1,1,1,2,2,4],[1,1,1,4,2,2],
  [1,2,1,1,2,4],[1,2,1,4,2,1],[1,4,1,1,2,2],[1,4,1,2,2,1],[1,1,2,2,1,4],
  [1,1,2,4,1,2],[1,2,2,1,1,4],[1,2,2,4,1,1],[1,4,2,1,1,2],[1,4,2,2,1,1],
  [2,4,1,2,1,1],[2,2,1,1,1,4],[4,1,3,1,1,1],[2,4,1,1,1,2],[1,3,4,1,1,1],
  [1,1,1,2,4,2],[1,2,1,1,4,2],[1,2,1,2,4,1],[1,1,4,2,1,2],[1,2,4,1,1,2],
  [1,2,4,2,1,1],[4,1,1,2,1,2],[4,2,1,1,1,2],[4,2,1,2,1,1],[2,1,2,1,4,1],
  [2,1,4,1,2,1],[4,1,2,1,2,1],[1,1,1,1,4,3],[1,1,1,3,4,1],[1,3,1,1,4,1],
  [1,1,4,1,1,3],[1,1,4,3,1,1],[4,1,1,1,1,3],[4,1,1,3,1,1],[1,1,3,1,4,1],
  [1,1,4,1,3,1],[3,1,1,1,4,1],[4,1,1,1,3,1],[2,1,1,4,1,2],[2,1,1,2,1,4],
  [2,1,1,2,3,2],[2,3,3,1,1,1,2]
];

const START_CODE_A = 103;
const START_CODE_C = 105;
const STOP_CODE = 106;

export type BarcodeBar = {
  readonly x: number;
  readonly width: number;
  readonly isBar: boolean;
};

/**
 * Codifica uma string numerica (deve ter comprimento par) em Code128C.
 * Retorna array de barras com posicao x e largura.
 */
export function encodeCode128C(digits: string): readonly BarcodeBar[] {
  if (digits.length % 2 !== 0) {
    throw new Error('Code128C requer numero par de digitos');
  }

  const values: number[] = [START_CODE_C];

  for (let i = 0; i < digits.length; i += 2) {
    values.push(parseInt(digits.substring(i, i + 2), 10));
  }

  return barras(values);
}

/**
 * Code 128A: digitos, letras maiusculas e pontuacao ASCII 32 a 95, valor = codigo - 32.
 */
export function encodeCode128A(texto: string): readonly BarcodeBar[] {
  const values: number[] = [START_CODE_A];
  for (const c of texto) {
    const codigo = c.charCodeAt(0);
    if (codigo < 32 || codigo > 95) {
      throw new Error(`Caractere fora do Code 128A: ${c}`);
    }
    values.push(codigo - 32);
  }
  return barras(values);
}

/** Chave de acesso: 128C se so tiver digitos, 128A se tiver letra (CNPJ alfanumerico). */
export function encodeChaveAcesso(chave: string): readonly BarcodeBar[] {
  return /^\d+$/.test(chave) ? encodeCode128C(chave) : encodeCode128A(chave);
}

/** Acrescenta checksum e stop e converte os valores em barras. */
function barras(simbolos: number[]): readonly BarcodeBar[] {
  const values = [...simbolos];
  let checksum = values[0];
  for (let i = 1; i < values.length; i++) {
    checksum += values[i] * i;
  }
  values.push(checksum % 103);
  values.push(STOP_CODE);

  const bars: BarcodeBar[] = [];
  let x = 0;
  const unit = 1;

  for (const value of values) {
    const pattern = PATTERNS[value];
    for (let j = 0; j < pattern.length; j++) {
      const width = pattern[j] * unit;
      bars.push({ x, width, isBar: j % 2 === 0 });
      x += width;
    }
  }

  return bars;
}

/**
 * Retorna a largura total do barcode em unidades.
 */
export function getBarcodeWidth(bars: readonly BarcodeBar[]): number {
  if (bars.length === 0) return 0;
  const last = bars[bars.length - 1];
  return last.x + last.width;
}
