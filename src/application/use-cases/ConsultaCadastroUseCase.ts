import { NFeError } from '@nfe/shared/errors/NFeError';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import { getSefazUrl, UF_AUTORIZADOR } from '@nfe/shared/constants/sefaz-urls';
import { UF_CODES } from '@nfe/shared/constants/ibge-codes';
import {
  buildConsCad,
  ConsultaCadastroResult,
  FiltroCadastro,
  parseConsultaCadastro
} from '@nfe/infra/sefaz/servicos-soap';
import { enviarSefaz, sefazEnv, ServicoDeps } from './sefaz-request';

export type { ConsultaCadastroResult, ContribuinteCadastro } from '@nfe/infra/sefaz/servicos-soap';

export type ConsultaCadastroInput = FiltroCadastro & {
  /** UF do contribuinte consultado. */
  readonly uf: string;
};

/** Método da SOAPAction de cada autorizador (o WSDL não é o mesmo em todos). */
const METODO_CADASTRO4 = new Set(['MG', 'PE', 'PR', 'RS', 'SVRS']);

/**
 * Consulta cadastro de contribuinte do ICMS (CadConsultaCadastro4): situação, IE,
 * endereço e credenciamento na NF-e. Nem toda UF oferece o serviço.
 */
export class ConsultaCadastroUseCase {
  constructor(private readonly deps: ServicoDeps) { }

  async execute(input: ConsultaCadastroInput): Promise<ConsultaCadastroResult> {
    const cUF = UF_CODES[input.uf];
    if (!cUF) throw new NFeError(`UF desconhecida: ${input.uf}`);
    const autorizador = UF_AUTORIZADOR[input.uf];
    let url: string;
    try {
      url = getSefazUrl(input.uf, sefazEnv(this.deps.environment), 'NFeConsultaCadastro');
    } catch {
      throw new NFeError(`${input.uf} nao oferece o webservice de consulta cadastro`);
    }

    const consCad = buildConsCad(input.uf, input);
    const body = await enviarSefaz(this.deps, {
      url,
      operacao: 'CadConsultaCadastro4',
      metodo: METODO_CADASTRO4.has(autorizador) ? 'consultaCadastro4' : 'consultaCadastro',
      // MT espera o ConsCad dentro de um segundo nfeDadosMsg (comportamento do WS de MT).
      conteudo: input.uf === 'MT' ? `<nfeDadosMsg>${consCad}</nfeDadosMsg>` : consCad,
      cabecalho:
        '<nfeCabecMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/CadConsultaCadastro4">' +
        `<cUF>${cUF}</cUF><versaoDados>2.00</versaoDados></nfeCabecMsg>`
    });

    const result = parseConsultaCadastro(body);
    if (result.cStat === '111' || result.cStat === '112') return result;
    throw new SefazRejectError(result.cStat, result.xMotivo, input.uf);
  }
}
