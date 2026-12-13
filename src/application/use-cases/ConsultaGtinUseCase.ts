import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import {
  buildConsGTIN,
  ConsultaGtinResult,
  parseRetConsGTIN
} from '@nfe/infra/sefaz/servicos-soap';
import { enviarSefaz, ServicoDeps } from './sefaz-request';

export type { ConsultaGtinResult } from '@nfe/infra/sefaz/servicos-soap';

/** Único endpoint publicado na NT 2022.001 (produção, na SVRS). */
export const URL_CONSULTA_GTIN = 'https://dfe-servico.svrs.rs.gov.br/ws/ccgConsGTIN/ccgConsGTIN.asmx';

/**
 * Consulta o GTIN no Cadastro Centralizado de GTIN (CCG): descrição, NCM e CEST
 * cadastrados pelo dono da marca. Exige certificado de emitente de NF-e/NFC-e.
 */
export class ConsultaGtinUseCase {
  constructor(private readonly deps: ServicoDeps) { }

  async execute(gtin: string): Promise<ConsultaGtinResult> {
    const body = await enviarSefaz(this.deps, {
      url: URL_CONSULTA_GTIN,
      operacao: 'ccgConsGtin',
      metodo: 'ccgConsGTIN',
      conteudo: buildConsGTIN(gtin)
    });
    const result = parseRetConsGTIN(body);
    if (result.cStat === '9490') return result;
    throw new SefazRejectError(result.cStat, result.xMotivo);
  }
}
