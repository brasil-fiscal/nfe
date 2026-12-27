import { CertificateProvider } from '@nfe/contracts/CertificateProvider';
import { SefazTransport } from '@nfe/contracts/SefazTransport';
import { NFeEnvironment } from '@nfe/core/types';
import { NFeError } from '@nfe/shared/errors/NFeError';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import { UF_CODES } from '@nfe/shared/constants/ibge-codes';
import { getAnUrl, AnEnvironment } from '@nfe/shared/constants/sefaz-an-urls';
import { extractSoapBody } from '@nfe/infra/sefaz/soap';
import {
  buildDistNSUEnvelope,
  buildConsNSUEnvelope,
  buildConsChNFeEnvelope,
  parseDistribuicaoResponse,
  DISTRIBUICAO_SOAP_ACTION,
  DistribuicaoResult
} from '@nfe/infra/sefaz/distribuicao-soap';
import { CHAVE_ACESSO, CNPJ_FORMATO } from '@nfe/shared/helpers/documento';

export type {
  DistribuicaoResult,
  DFeDocument,
  DFeDocumentTipo,
  ResumoNFe,
  ResumoEvento
} from '@nfe/infra/sefaz/distribuicao-soap';

type DistribuicaoDeps = {
  readonly certificate: CertificateProvider;
  readonly transport: SefazTransport;
  readonly environment: NFeEnvironment;
};

function toAnEnv(env: NFeEnvironment): AnEnvironment {
  return env === 'homologation' ? 'homologacao' : 'producao';
}

function toTpAmb(env: NFeEnvironment): '1' | '2' {
  return env === 'production' ? '1' : '2';
}

export class DistribuicaoDFeUseCase {
  constructor(private readonly deps: DistribuicaoDeps) {}

  /**
   * Consulta documentos fiscais a partir de um NSU (distNSU).
   * Retorna ate 50 documentos por chamada. Use ultNSU do resultado para paginar.
   * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
   */
  async consultarPorNSU(
    documento: string,
    uf: string,
    ultNSU: string = '0'
  ): Promise<DistribuicaoResult> {
    this.validateDocumento(documento);
    this.validateNsu(ultNSU);
    const cUFAutor = this.getUfCode(uf);
    const anEnv = toAnEnv(this.deps.environment);
    const tpAmb = toTpAmb(this.deps.environment);

    const url = getAnUrl(anEnv, 'NFeDistribuicaoDFe');
    const envelope = buildDistNSUEnvelope(documento, cUFAutor, tpAmb, ultNSU);

    return this.send(url, envelope, uf);
  }

  /**
   * Consulta um documento fiscal especifico pelo seu NSU (consNSU).
   * Utilizado para preencher lacunas de NSU faltantes (NT 2014.002).
   * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
   */
  async consultarPorNSUEspecifico(
    documento: string,
    uf: string,
    nsu: string
  ): Promise<DistribuicaoResult> {
    this.validateDocumento(documento);
    this.validateNsu(nsu);
    const cUFAutor = this.getUfCode(uf);
    const anEnv = toAnEnv(this.deps.environment);
    const tpAmb = toTpAmb(this.deps.environment);

    const url = getAnUrl(anEnv, 'NFeDistribuicaoDFe');
    const envelope = buildConsNSUEnvelope(documento, cUFAutor, tpAmb, nsu);

    return this.send(url, envelope, uf);
  }

  /**
   * Consulta um documento fiscal especifico pela chave de acesso (consChNFe).
   * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
   */
  async consultarPorChave(
    documento: string,
    uf: string,
    chaveAcesso: string
  ): Promise<DistribuicaoResult> {
    this.validateDocumento(documento);
    this.validateChave(chaveAcesso);
    const cUFAutor = this.getUfCode(uf);
    const anEnv = toAnEnv(this.deps.environment);
    const tpAmb = toTpAmb(this.deps.environment);

    const url = getAnUrl(anEnv, 'NFeDistribuicaoDFe');
    const envelope = buildConsChNFeEnvelope(documento, cUFAutor, tpAmb, chaveAcesso);

    return this.send(url, envelope, uf);
  }

  private async send(url: string, envelope: string, uf: string): Promise<DistribuicaoResult> {
    const cert = await this.deps.certificate.load();

    const response = await this.deps.transport.send({
      url,
      soapAction: DISTRIBUICAO_SOAP_ACTION,
      xml: envelope,
      pfx: cert.pfx,
      password: cert.password
    });

    const body = extractSoapBody(response.xml);
    const result = parseDistribuicaoResponse(body);

    // 137 = nenhum documento, 138 = documentos localizados
    if (result.cStat === '137' || result.cStat === '138') {
      return result;
    }

    throw new SefazRejectError(result.cStat, result.xMotivo, uf);
  }

  private validateDocumento(documento: string): void {
    if (!CNPJ_FORMATO.test(documento) && !/^\d{11}$/.test(documento)) {
      throw new NFeError(
        `CNPJ invalido: deve ter 14 posicoes (12 letras maiusculas ou digitos + 2 DVs) ou CPF com 11 digitos, recebeu "${documento}"`
      );
    }
  }

  private validateNsu(nsu: string): void {
    if (!/^\d{1,15}$/.test(nsu)) {
      throw new NFeError(`NSU invalido: deve conter de 1 a 15 digitos, recebeu "${nsu}"`);
    }
  }

  private validateChave(chave: string): void {
    if (!CHAVE_ACESSO.test(chave)) {
      throw new NFeError(`Chave de acesso invalida: deve ter 44 posicoes, recebeu "${chave}"`);
    }
  }

  private getUfCode(uf: string): string {
    const code = UF_CODES[uf];
    if (!code) {
      throw new NFeError(`UF desconhecida: ${uf}`);
    }
    return code;
  }
}
