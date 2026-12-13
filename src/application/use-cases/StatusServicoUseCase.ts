import { NFeError } from '@nfe/shared/errors/NFeError';
import { getSefazUrl, getSvcUrl } from '@nfe/shared/constants/sefaz-urls';
import { UF_CODES } from '@nfe/shared/constants/ibge-codes';
import {
  buildConsStatServ,
  parseStatusServico,
  StatusServicoResult
} from '@nfe/infra/sefaz/servicos-soap';
import { enviarSefaz, sefazEnv, ServicoDeps, tpAmbDe } from './sefaz-request';

export type { StatusServicoResult } from '@nfe/infra/sefaz/servicos-soap';

export type StatusServicoInput = {
  readonly uf: string;
  /** 55 (default) ou 65. */
  readonly modelo?: '55' | '65';
  /** Consulta o ambiente de contingência SVC em vez do autorizador normal. */
  readonly svc?: 'SVC-AN' | 'SVC-RS' | true;
  readonly contribuinteExclusivoIbsCbs?: boolean;
};

/** Status do webservice de autorização (NFeStatusServico4): cStat 107 = em operação. */
export class StatusServicoUseCase {
  constructor(private readonly deps: ServicoDeps) { }

  async execute(input: StatusServicoInput): Promise<StatusServicoResult> {
    const cUF = UF_CODES[input.uf];
    if (!cUF) throw new NFeError(`UF desconhecida: ${input.uf}`);
    const env = sefazEnv(this.deps.environment);
    const nfce = input.modelo === '65';
    if (nfce && input.svc) throw new NFeError('Contingencia SVC e so para NF-e (modelo 55)');

    const url = input.svc
      ? getSvcUrl(input.uf, env, 'NFeStatusServico', input.svc === true ? undefined : input.svc)
      : getSefazUrl(
        input.uf,
        env,
        nfce ? 'NFCeStatusServico' : 'NFeStatusServico',
        input.contribuinteExclusivoIbsCbs === true
      );

    const body = await enviarSefaz(this.deps, {
      url,
      operacao: 'NFeStatusServico4',
      metodo: 'nfeStatusServicoNF',
      conteudo: buildConsStatServ(tpAmbDe(this.deps.environment), cUF)
    });
    return parseStatusServico(body);
  }
}
