import { NFeError } from '@nfe/shared/errors/NFeError';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import { getSefazUrl } from '@nfe/shared/constants/sefaz-urls';
import {
  buildAdmCscNFCe,
  CscResult,
  OperacaoCsc,
  parseRetAdmCscNFCe
} from '@nfe/infra/sefaz/servicos-soap';
import { enviarSefaz, sefazEnv, ServicoDeps, tpAmbDe } from './sefaz-request';

export type { CscResult } from '@nfe/infra/sefaz/servicos-soap';

export type CscInput = {
  readonly uf: string;
  /** CNPJ do emitente (a SEFAZ usa a raiz, 8 primeiras posições). */
  readonly cnpj: string;
  readonly operacao: 'consultar' | 'novo' | 'revogar';
  /** Para revogar: o CSC e seu identificador. */
  readonly idCsc?: string;
  readonly csc?: string;
};

const OPERACAO: Record<CscInput['operacao'], OperacaoCsc> = { consultar: 1, novo: 2, revogar: 3 };

/**
 * Administração do CSC da NFC-e (CscNFCe): consultar os ativos, pedir um novo ou
 * revogar. Só algumas UFs oferecem o webservice (as demais, pelo portal).
 */
export class CscUseCase {
  constructor(private readonly deps: ServicoDeps) { }

  async execute(input: CscInput): Promise<CscResult> {
    let url: string;
    try {
      url = getSefazUrl(input.uf, sefazEnv(this.deps.environment), 'NFCeCsc');
    } catch {
      throw new NFeError(`${input.uf} nao oferece webservice de CSC; gere o CSC no portal da SEFAZ`);
    }
    const indOp = OPERACAO[input.operacao];
    if (!indOp) throw new NFeError('CSC: operacao deve ser consultar, novo ou revogar');
    const revogar =
      indOp === 3 ? { idCsc: input.idCsc ?? '', csc: input.csc ?? '' } : undefined;
    if (revogar && (!revogar.idCsc || !revogar.csc)) {
      throw new NFeError('CSC: para revogar, informe idCsc e csc');
    }

    const body = await enviarSefaz(this.deps, {
      url,
      operacao: 'CscNFCe',
      metodo: 'admCscNFCe',
      conteudo: buildAdmCscNFCe(
        tpAmbDe(this.deps.environment),
        indOp,
        (input.cnpj ?? '').substring(0, 8),
        revogar
      )
    });
    const result = parseRetAdmCscNFCe(body);
    if (result.cStat.startsWith('1')) return result;
    throw new SefazRejectError(result.cStat, result.xMotivo, input.uf);
  }
}
