import { CertificateProvider } from '@nfe/contracts/CertificateProvider';
import { SefazTransport } from '@nfe/contracts/SefazTransport';
import { ConsultResult, NFeEnvironment } from '@nfe/core/types';
import { NFeError } from '@nfe/shared/errors/NFeError';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import {
  getSefazUrl,
  getSvcUrl,
  ibgeToUf,
  SefazEnvironment,
  svcDoTipoEmissao
} from '@nfe/shared/constants/sefaz-urls';
import { protocolarNFe, protocolarSePossivel } from '@nfe/infra/sefaz/servicos-soap';
import {
  buildConsultaEnvelope,
  extractSoapBody,
  parseConsultaResponse,
  SOAP_ACTIONS
} from '@nfe/infra/sefaz/soap';
import { CHAVE_ACESSO } from '@nfe/shared/helpers/documento';

type ConsultDeps = {
  readonly certificate: CertificateProvider;
  readonly transport: SefazTransport;
  readonly environment: NFeEnvironment;
  /** Emitente sem IE (NT 2026.007): eventos e consulta vão para a SVRS. */
  readonly contribuinteExclusivoIbsCbs?: boolean;
};

function toSefazEnv(env: NFeEnvironment): SefazEnvironment {
  return env === 'homologation' ? 'homologacao' : 'producao';
}

const SITUACOES = new Set(['100', '101', '110', '150', '151', '155', '301', '302']);

export class ConsultProtocolUseCase {
  constructor(private readonly deps: ConsultDeps) {}

  /**
   * @param nfeAssinada NF-e assinada (opcional): com ela e a nota autorizada, a
   *   consulta devolve o `nfeProc` em `xmlProtocolado` (recupera o XML de uma
   *   transmissão cuja resposta se perdeu).
   */
  async execute(chaveAcesso: string, nfeAssinada?: string): Promise<ConsultResult> {
    this.validateChave(chaveAcesso);

    const { certificate, transport, environment } = this.deps;
    const uf = ibgeToUf(chaveAcesso.substring(0, 2));
    const sefazEnv = toSefazEnv(environment);
    const tpAmb: '1' | '2' = environment === 'production' ? '1' : '2';

    // NFC-e vai ao autorizador da NFC-e; NF-e emitida em SVC (tpEmis 6/7), ao SVC.
    const modelo = chaveAcesso.substring(20, 22);
    const svc = modelo === '55' ? svcDoTipoEmissao(chaveAcesso.charAt(34)) : undefined;
    const url = svc
      ? getSvcUrl(uf, sefazEnv, 'NFeConsultaProtocolo', svc)
      : getSefazUrl(
        uf,
        sefazEnv,
        modelo === '65' ? 'NFCeConsultaProtocolo' : 'NFeConsultaProtocolo',
        this.deps.contribuinteExclusivoIbsCbs === true
      );
    const envelope = buildConsultaEnvelope(chaveAcesso, tpAmb);

    const cert = await certificate.load();

    const response = await transport.send({
      url,
      soapAction: SOAP_ACTIONS.NFeConsultaProtocolo4,
      xml: envelope,
      pfx: cert.pfx,
      password: cert.password
    });

    const body = extractSoapBody(response.xml);
    const result = parseConsultaResponse(body);

    // 100/150 autorizada (150 fora do prazo), 101/151/155 cancelada, 110/301/302 denegada.
    if (SITUACOES.has(result.cStat)) {
      const autorizada = result.cStat === '100' || result.cStat === '150';
      return {
        codigoStatus: result.cStat,
        motivo: result.xMotivo,
        protocolo: result.nProt,
        dataAutorizacao: result.dhRecbto ? new Date(result.dhRecbto) : undefined,
        protNFe: result.protNFe,
        xmlProtocolado:
          autorizada && nfeAssinada && result.protNFe
            ? protocolarSePossivel(() => protocolarNFe(nfeAssinada, result.protNFe!))
            : undefined,
        eventos: result.eventos
      };
    }

    throw new SefazRejectError(result.cStat, result.xMotivo, uf);
  }

  private validateChave(chave: string): void {
    if (!CHAVE_ACESSO.test(chave)) {
      throw new NFeError(
        `Chave de acesso invalida: deve ter 44 posicoes, recebeu "${chave}"`
      );
    }
  }
}
