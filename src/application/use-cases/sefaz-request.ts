import { CertificateProvider } from '@nfe/contracts/CertificateProvider';
import { SefazTransport } from '@nfe/contracts/SefazTransport';
import { NFeEnvironment } from '@nfe/core/types';
import { SefazEnvironment } from '@nfe/shared/constants/sefaz-urls';
import { extractSoapBody } from '@nfe/infra/sefaz/soap';
import { soapAction, soapEnvelope } from '@nfe/infra/sefaz/servicos-soap';

export type ServicoDeps = {
  readonly certificate: CertificateProvider;
  readonly transport: SefazTransport;
  readonly environment: NFeEnvironment;
};

export type RequisicaoSefaz = {
  readonly url: string;
  /** Operação do WSDL (ex.: NFeStatusServico4). */
  readonly operacao: string;
  /** Método da SOAPAction (ex.: nfeStatusServicoNF). */
  readonly metodo: string;
  /** XML que vai dentro do `nfeDadosMsg`. */
  readonly conteudo: string;
  readonly cabecalho?: string;
};

export const sefazEnv = (env: NFeEnvironment): SefazEnvironment =>
  env === 'homologation' ? 'homologacao' : 'producao';

export const tpAmbDe = (env: NFeEnvironment): '1' | '2' => (env === 'production' ? '1' : '2');

/** Envia ao webservice e devolve o conteúdo do `soap:Body`. */
export async function enviarSefaz(deps: ServicoDeps, req: RequisicaoSefaz): Promise<string> {
  const cert = await deps.certificate.load();
  const response = await deps.transport.send({
    url: req.url,
    soapAction: soapAction(req.operacao, req.metodo),
    xml: soapEnvelope(req.operacao, req.conteudo, req.cabecalho),
    pfx: cert.pfx,
    password: cert.password
  });
  return extractSoapBody(response.xml);
}
