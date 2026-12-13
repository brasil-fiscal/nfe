import { CertificateProvider } from '@nfe/contracts/CertificateProvider';
import { SefazTransport } from '@nfe/contracts/SefazTransport';
import { XmlSigner } from '@nfe/contracts/XmlSigner';
import { NFeEnvironment } from '@nfe/core/types';
import { NFeError } from '@nfe/shared/errors/NFeError';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import { getSefazUrl, SefazEnvironment } from '@nfe/shared/constants/sefaz-urls';
import { UF_CODES } from '@nfe/shared/constants/ibge-codes';
import { protocolarInutilizacao, protocolarSePossivel } from '@nfe/infra/sefaz/servicos-soap';
import { extractSoapBody } from '@nfe/infra/sefaz/soap';
import {
  buildInutilizacaoXml,
  wrapInutilizacaoSoapEnvelope,
  parseInutilizacaoResponse,
  INUTILIZACAO_SOAP_ACTION,
  InutilizacaoResult
} from '@nfe/infra/sefaz/evento-soap';
import { CNPJ_FORMATO } from '@nfe/shared/helpers/documento';

export type { InutilizacaoResult } from '@nfe/infra/sefaz/evento-soap';

type InutilizaDeps = {
  readonly certificate: CertificateProvider;
  readonly transport: SefazTransport;
  readonly xmlSigner: XmlSigner;
  readonly environment: NFeEnvironment;
};

type InutilizaInput = {
  readonly cnpj: string;
  readonly uf: string;
  readonly ano: number;
  readonly serie: number;
  readonly numeroInicial: number;
  readonly numeroFinal: number;
  readonly justificativa: string;
  /** 55 (default) ou 65. */
  readonly modelo?: '55' | '65';
};

function toSefazEnv(env: NFeEnvironment): SefazEnvironment {
  return env === 'homologation' ? 'homologacao' : 'producao';
}

/** UFs que eliminaram o serviço de inutilização (NT 2023.002 v1.02, regra I01a). */
export const UFS_SEM_INUTILIZACAO: ReadonlySet<string> = new Set(['AC', 'BA', 'SP']);

export class InutilizaNFeUseCase {
  constructor(private readonly deps: InutilizaDeps) {}

  async execute(input: InutilizaInput): Promise<InutilizacaoResult> {
    this.validate(input);
    if (UFS_SEM_INUTILIZACAO.has(input.uf)) {
      throw new NFeError(
        `Inutilizacao desativada em ${input.uf} desde 11/11/2026 (NT 2023.002 v1.02, Ajustes SINIEF ` +
          '38/2026 e 40/2026): a SEFAZ responde 998 e a numeracao nao usada nao precisa ser inutilizada'
      );
    }

    const { certificate, transport, xmlSigner, environment } = this.deps;
    const cUF = UF_CODES[input.uf];
    if (!cUF) {
      throw new NFeError(`UF desconhecida: ${input.uf}`);
    }

    const tpAmb: '1' | '2' = environment === 'production' ? '1' : '2';
    const ano = String(input.ano).slice(-2);

    const inutXml = buildInutilizacaoXml(
      input.cnpj, cUF, tpAmb, ano,
      String(input.serie),
      String(input.numeroInicial),
      String(input.numeroFinal),
      input.justificativa,
      input.modelo ?? '55'
    );

    const cert = await certificate.load();
    const signedXml = xmlSigner.sign(inutXml, cert);
    const envelope = wrapInutilizacaoSoapEnvelope(signedXml);

    const sefazEnv = toSefazEnv(environment);
    const url = getSefazUrl(
      input.uf,
      sefazEnv,
      input.modelo === '65' ? 'NFCeInutilizacao' : 'NFeInutilizacao'
    );

    const response = await transport.send({
      url,
      soapAction: INUTILIZACAO_SOAP_ACTION,
      xml: envelope,
      pfx: cert.pfx,
      password: cert.password
    });

    const body = extractSoapBody(response.xml);
    const result = parseInutilizacaoResponse(body);

    if (result.cStat === '102') {
      return {
        ...result,
        xmlProtocolado: result.retInutNFe ? protocolarSePossivel(() => protocolarInutilizacao(signedXml, result.retInutNFe!)) : undefined
      };
    }

    throw new SefazRejectError(result.cStat, result.xMotivo, input.uf);
  }

  private validate(input: InutilizaInput): void {
    if (!CNPJ_FORMATO.test(input.cnpj)) {
      throw new NFeError('CNPJ invalido: deve ter 14 posicoes (12 letras maiusculas ou digitos + 2 DVs)');
    }
    if (!input.justificativa || input.justificativa.length < 15) {
      throw new NFeError('Justificativa deve ter no minimo 15 caracteres');
    }
    if (input.numeroInicial > input.numeroFinal) {
      throw new NFeError('Numero inicial deve ser menor ou igual ao numero final');
    }
    if (input.numeroInicial < 1) {
      throw new NFeError('Numero inicial deve ser maior que zero');
    }
  }
}
