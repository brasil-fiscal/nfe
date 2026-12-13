import { SefazRejectError as SefazRejectErrorBase } from '@brasil-fiscal/core';
import { descreverCStat, tipoCStat, TipoCStat } from '@nfe/shared/constants/cstat';

/**
 * Rejeição ou denegação da SEFAZ com o cStat classificado pela tabela da NF-e.
 * Estende o erro do core: `instanceof` do core continua valendo.
 */
export class SefazRejectError extends SefazRejectErrorBase {
  /** rejeicao, denegacao, indisponivel... (ver `TipoCStat`). */
  readonly tipo: TipoCStat;
  /** Texto do manual para o cStat (quando o código está na tabela). */
  readonly descricao?: string;

  constructor(cStat: string, xMotivo: string, uf?: string) {
    super(cStat, xMotivo, uf);
    this.name = 'SefazRejectError';
    this.tipo = tipoCStat(cStat);
    this.descricao = descreverCStat(cStat)?.mensagem;
  }

  /** Uso denegado: a numeração foi consumida e a nota não pode ser reenviada. */
  get denegada(): boolean {
    return this.tipo === 'denegacao';
  }

  /** Serviço paralisado ou lote ainda em processamento: vale tentar de novo depois. */
  get temporaria(): boolean {
    return this.tipo === 'indisponivel' || this.tipo === 'pendente';
  }
}
