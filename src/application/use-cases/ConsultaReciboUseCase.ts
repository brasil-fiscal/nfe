import { NFeError } from '@nfe/shared/errors/NFeError';
import { getSefazUrl, getSvcUrl } from '@nfe/shared/constants/sefaz-urls';
import {
  buildConsReciNFe,
  ConsultaReciboResult,
  parseRetConsReci,
  protocolarNFe,
  protocolarSePossivel
} from '@nfe/infra/sefaz/servicos-soap';
import { enviarSefaz, sefazEnv, ServicoDeps, tpAmbDe } from './sefaz-request';

export type { ConsultaReciboResult, ProtocoloNFe } from '@nfe/infra/sefaz/servicos-soap';

export type ConsultaReciboInput = {
  readonly recibo: string;
  readonly uf: string;
  readonly modelo?: '55' | '65';
  /** Lote enviado à contingência SVC. */
  readonly svc?: 'SVC-AN' | 'SVC-RS';
  readonly contribuinteExclusivoIbsCbs?: boolean;
  /**
   * NF-e assinadas do lote: as autorizadas (cStat 100/150) voltam protocoladas
   * (`nfeProc`) em `xmlProtocolado`, por chave.
   */
  readonly nfesAssinadas?: readonly string[];
};

export type ConsultaReciboComProc = ConsultaReciboResult & {
  readonly xmlProtocolado: Readonly<Record<string, string>>;
};

const AUTORIZADA = new Set(['100', '150']);

/** Resultado de um lote assíncrono (NFeRetAutorizacao4). */
export class ConsultaReciboUseCase {
  constructor(private readonly deps: ServicoDeps) { }

  async execute(input: ConsultaReciboInput): Promise<ConsultaReciboComProc> {
    const env = sefazEnv(this.deps.environment);
    if (input.svc && input.modelo === '65') throw new NFeError('Contingencia SVC e so para NF-e');
    const url = input.svc
      ? getSvcUrl(input.uf, env, 'NFeRetAutorizacao', input.svc)
      : getSefazUrl(
        input.uf,
        env,
        input.modelo === '65' ? 'NFCeRetAutorizacao' : 'NFeRetAutorizacao',
        input.contribuinteExclusivoIbsCbs === true
      );

    const body = await enviarSefaz(this.deps, {
      url,
      operacao: 'NFeRetAutorizacao4',
      metodo: 'nfeRetAutorizacaoLote',
      conteudo: buildConsReciNFe(tpAmbDe(this.deps.environment), input.recibo)
    });
    const result = parseRetConsReci(body);

    const xmlProtocolado: Record<string, string> = {};
    for (const p of result.protocolos) {
      if (!AUTORIZADA.has(p.cStat)) continue;
      const nfe = input.nfesAssinadas?.find((x) => x.includes(`Id="NFe${p.chaveAcesso}"`));
      const proc = nfe ? protocolarSePossivel(() => protocolarNFe(nfe, p.xml)) : undefined;
      if (proc) xmlProtocolado[p.chaveAcesso] = proc;
    }
    return { ...result, xmlProtocolado };
  }
}
