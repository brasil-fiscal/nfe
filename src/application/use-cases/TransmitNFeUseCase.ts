import { XmlBuilder } from '@nfe/contracts/XmlBuilder';
import { XmlSigner } from '@nfe/contracts/XmlSigner';
import { CertificateProvider } from '@nfe/contracts/CertificateProvider';
import { SefazTransport } from '@nfe/contracts/SefazTransport';
import { NFeProps } from '@nfe/domain/entities/NFe';
import { TransmitResult, NFeEnvironment } from '@nfe/core/types';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import {
  getSefazUrl,
  getSvcUrl,
  SefazEnvironment,
  svcDoTipoEmissao,
  UF_SVC
} from '@nfe/shared/constants/sefaz-urls';
import { NFeError } from '@nfe/shared/errors/NFeError';
import { buildNFCeQRCodeUrl, buildNFCeQRCodeUrlV3, buildInfNFeSupl } from '@nfe/shared/helpers/nfce-qrcode';
import { getNFCeQRCodeUrl, getNFCeConsultaUrl } from '@nfe/shared/constants/nfce-urls';
import {
  buildAutorizacaoEnvelope,
  extractSoapBody,
  parseAutorizacaoResponse,
  SOAP_ACTIONS
} from '@nfe/infra/sefaz/soap';
import { stripAccents } from '@nfe/infra/xml/xml-helper';
import { semIeDoEmitente } from '@nfe/domain/rules/contribuinte-exclusivo-ibscbs';

type TransmitDeps = {
  readonly xmlBuilder: XmlBuilder;
  readonly xmlSigner: XmlSigner;
  readonly certificate: CertificateProvider;
  readonly transport: SefazTransport;
  readonly environment: NFeEnvironment;
  readonly uf: string;
  readonly cIdToken?: string;
  readonly csc?: string;
  /** Versão do QR Code da NFC-e. Default: 2 com CSC; 3 sem CSC ou com emitente CPF. */
  readonly qrCodeVersao?: 2 | 3;
  /** Força a SVRS (NT 2026.007); sem ele, vale a ausência da IE do emitente na NF-e. */
  readonly contribuinteExclusivoIbsCbs?: boolean;
  /**
   * `false` envia com indSinc=0: a SEFAZ devolve um recibo (consultarRecibo). Default true.
   * @deprecated Autorização assíncrona eliminada pela NT 2023.002 v1.02 (produção 05/04/2027).
   */
  readonly sincrono?: boolean;
};

function toSefazEnv(env: NFeEnvironment): SefazEnvironment {
  return env === 'homologation' ? 'homologacao' : 'producao';
}

/**
 * Versão do QR Code da NFC-e: a configurada; senão 3 para emitente CPF (a v2 é
 * rejeitada para pessoa física, regra ZX02-222) ou sem CSC; senão 2.
 */
export function versaoQrCode(configurada: 2 | 3 | undefined, nfe: NFeProps, temCsc: boolean): 2 | 3 {
  if (nfe.emitente?.cpf) return 3;
  if (configurada) return configurada;
  return temCsc ? 2 : 3;
}

export class TransmitNFeUseCase {
  constructor(private readonly deps: TransmitDeps) {}

  async execute(nfe: NFeProps): Promise<TransmitResult> {
    const { xmlBuilder, xmlSigner, certificate, transport, environment, uf, cIdToken, csc } =
      this.deps;

    let xml = xmlBuilder.build(nfe);
    const cert = await certificate.load();
    const modelo = nfe.identificacao.modelo ?? '55';

    // NFC-e: remove acentos do XML antes de assinar.
    // Alguns endpoints NFC-e (ex: MT) rejeitam caracteres acentuados com erro 402.
    if (modelo === '65') {
      xml = stripAccents(xml);
    }

    let signedXml = xmlSigner.sign(xml, cert);

    const sefazEnv = toSefazEnv(environment);
    const service = modelo === '65' ? 'NFCeAutorizacao' : 'NFeAutorizacao';
    const exclusivo = this.deps.contribuinteExclusivoIbsCbs === true || semIeDoEmitente(nfe);
    const svc = svcDoTipoEmissao(nfe.identificacao.tipoEmissao);
    if (svc && modelo === '65') {
      throw new NFeError('Contingencia SVC (tpEmis 6/7) e so para NF-e; NFC-e usa tpEmis 9 (offline)');
    }
    if (svc && UF_SVC[uf] !== svc) {
      const certo = UF_SVC[uf] === 'SVC-AN' ? 6 : 7;
      throw new NFeError(`${uf} usa ${UF_SVC[uf]} na contingencia: informe tipoEmissao ${certo}`);
    }
    const url = svc ? getSvcUrl(uf, sefazEnv, 'NFeAutorizacao', svc) : getSefazUrl(uf, sefazEnv, service, exclusivo);

    // NFC-e: insere infNFeSupl ANTES do envio (apos Signature, antes de </NFe>)
    if (modelo === '65') {
      const versao = versaoQrCode(this.deps.qrCodeVersao, nfe, Boolean(cIdToken && csc));
      signedXml =
        versao === 3
          ? this.insertInfNFeSuplV3(signedXml, nfe, sefazEnv, uf, cert.privateKey)
          : this.insertInfNFeSuplBeforeSend(signedXml, nfe, sefazEnv, uf, cIdToken ?? '', csc ?? '');
    }

    const sincrono = this.deps.sincrono !== false;
    const envelope = buildAutorizacaoEnvelope(signedXml, String(Date.now()).slice(-15), sincrono);

    const response = await transport.send({
      url,
      soapAction: SOAP_ACTIONS.NFeAutorizacao4,
      xml: envelope,
      pfx: cert.pfx,
      password: cert.password
    });

    const body = extractSoapBody(response.xml);
    const result = parseAutorizacaoResponse(body);

    if (result.cStat === '100') {
      const nfeProc = this.buildNfeProc(signedXml, result.xmlProtocolado);

      return {
        autorizada: true,
        protocolo: result.nProt,
        chaveAcesso: result.chNFe ?? '',
        codigoStatus: result.cStat,
        motivo: result.xMotivo,
        xmlProtocolado: nfeProc,
        dataAutorizacao: result.dhRecbto ? new Date(result.dhRecbto) : undefined,
        xmlAssinado: signedXml
      };
    }

    // Lote recebido para processamento assíncrono: devolve o recibo.
    if (result.cStat === '103' && result.nRec) {
      return {
        autorizada: false,
        chaveAcesso: signedXml.match(/Id="NFe([0-9A-Z]{44})"/)?.[1] ?? '',
        codigoStatus: result.cStat,
        motivo: result.xMotivo,
        recibo: result.nRec,
        xmlAssinado: signedXml
      };
    }

    throw new SefazRejectError(result.cStat, result.xMotivo, uf);
  }

  private buildNfeProc(signedNFe: string, protNFe?: string): string | undefined {
    if (!protNFe) return undefined;
    const nfeContent = signedNFe.replace(/<\?xml[^?]*\?>\s*/g, '');
    return (
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe">' +
      nfeContent +
      protNFe +
      '</nfeProc>'
    );
  }

  /** QR Code v3 (NT 2025.001): sem CSC; na contingência, assinado com a chave do certificado. */
  private insertInfNFeSuplV3(
    signedXml: string,
    nfe: NFeProps,
    sefazEnv: SefazEnvironment,
    uf: string,
    chavePrivadaPem: string
  ): string {
    const chNFe = signedXml.match(/Id="NFe([0-9A-Z]{44})"/)?.[1];
    if (!chNFe) return signedXml;
    const qrCodeUrl = buildNFCeQRCodeUrlV3({
      urlQRCode: getNFCeQRCodeUrl(uf, sefazEnv),
      chNFe,
      tpAmb: String(nfe.identificacao.ambiente ?? 2) as '1' | '2',
      tpEmis: nfe.identificacao.tipoEmissao ?? 1,
      dhEmi: signedXml.match(/<dhEmi>([^<]+)<\/dhEmi>/)?.[1],
      vNF: signedXml.match(/<vNF>([^<]+)<\/vNF>/)?.[1],
      destinatario: nfe.destinatario,
      chavePrivadaPem
    });
    const infNFeSupl = buildInfNFeSupl(qrCodeUrl, getNFCeConsultaUrl(uf, sefazEnv));
    return signedXml.replace('<Signature', infNFeSupl + '<Signature');
  }

  private insertInfNFeSuplBeforeSend(
    signedXml: string,
    nfe: NFeProps,
    sefazEnv: SefazEnvironment,
    uf: string,
    cIdToken: string,
    csc: string
  ): string {
    const idMatch = signedXml.match(/Id="NFe([0-9A-Z]{44})"/);
    if (!idMatch) return signedXml;

    const chNFe = idMatch[1];
    const tpAmb = String(nfe.identificacao.ambiente ?? 2) as '1' | '2';
    const tpEmis = nfe.identificacao.tipoEmissao ?? 1;
    const urlQRCode = getNFCeQRCodeUrl(uf, sefazEnv);
    const urlChave = getNFCeConsultaUrl(uf, sefazEnv);

    const dest = nfe.destinatario;
    const cDest = dest?.cpf ?? dest?.cnpj ?? '';

    const digValMatch = signedXml.match(/<DigestValue>([^<]+)<\/DigestValue>/);
    const dhEmi = signedXml.match(/<dhEmi>([^<]+)<\/dhEmi>/)?.[1] ?? '';
    const vNF = signedXml.match(/<vNF>([^<]+)<\/vNF>/)?.[1] ?? '0.00';
    const vICMS = signedXml.match(/<vICMS>([^<]+)<\/vICMS>/)?.[1] ?? '0.00';

    const qrCodeUrl = buildNFCeQRCodeUrl({
      urlQRCode,
      chNFe,
      tpAmb,
      cDest,
      cIdToken,
      csc,
      tpEmis,
      dhEmi,
      vNF,
      vICMS,
      digVal: digValMatch?.[1]
    });

    const infNFeSupl = buildInfNFeSupl(qrCodeUrl, urlChave);
    // infNFeSupl deve ficar entre </infNFe> e <Signature> conforme schema NFe 4.00
    return signedXml.replace('<Signature', infNFeSupl + '<Signature');
  }
}
