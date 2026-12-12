/**
 * Formatos aceitos desde o CNPJ alfanumerico (NT 2026.004): 12 posicoes
 * [0-9A-Z] e 2 DVs numericos; na chave de acesso, o CNPJ do emitente ocupa as
 * posicoes 7 a 20.
 */
export const CNPJ_FORMATO = /^[0-9A-Z]{12}\d{2}$/;
export const CHAVE_ACESSO = /^\d{6}[0-9A-Z]{12}\d{26}$/;

/** Agrupa de 4 em 4 para impressao: 5126 0712 ABC3 ... */
export function formatarChave(chave: string): string {
  return chave.replace(/([0-9A-Z]{4})(?=[0-9A-Z])/g, '$1 ');
}
