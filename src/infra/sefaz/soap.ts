import { NFeError } from '@nfe/shared/errors/NFeError';

const NFE_NAMESPACE = 'http://www.portalfiscal.inf.br/nfe';

type SoapService = 'NFeAutorizacao4' | 'NFeConsultaProtocolo4';

const WSDL_NAMESPACE: Record<SoapService, string> = {
  NFeAutorizacao4: `${NFE_NAMESPACE}/wsdl/NFeAutorizacao4`,
  NFeConsultaProtocolo4: `${NFE_NAMESPACE}/wsdl/NFeConsultaProtocolo4`
};

export const SOAP_ACTIONS: Record<SoapService, string> = {
  NFeAutorizacao4: `${NFE_NAMESPACE}/wsdl/NFeAutorizacao4/nfeAutorizacaoLote`,
  NFeConsultaProtocolo4: `${NFE_NAMESPACE}/wsdl/NFeConsultaProtocolo4/nfeConsultaNF`
};

/**
 * Monta envelope SOAP para envio sincrono de NFe (NFeAutorizacao4).
 */
export function buildAutorizacaoEnvelope(
  signedNFeXml: string | readonly string[],
  idLote: string = '1',
  sincrono = true
): string {
  const lista = typeof signedNFeXml === 'string' ? [signedNFeXml] : signedNFeXml;
  const innerXml = lista.map((x) => x.replace(/<\?xml[^?]*\?>\s*/g, '')).join('');

  return [
    '<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">',
    '<soap:Body>',
    `<nfeDadosMsg xmlns="${WSDL_NAMESPACE.NFeAutorizacao4}">`,
    `<enviNFe versao="4.00" xmlns="${NFE_NAMESPACE}">`,
    `<idLote>${idLote}</idLote>`,
    `<indSinc>${sincrono ? 1 : 0}</indSinc>`,
    innerXml,
    '</enviNFe>',
    '</nfeDadosMsg>',
    '</soap:Body>',
    '</soap:Envelope>'
  ].join('');
}

/**
 * Monta envelope SOAP para consulta de protocolo (NFeConsultaProtocolo4).
 */
export function buildConsultaEnvelope(
  chaveAcesso: string,
  tpAmb: '1' | '2'
): string {
  return [
    '<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">',
    '<soap:Body>',
    `<nfeDadosMsg xmlns="${WSDL_NAMESPACE.NFeConsultaProtocolo4}">`,
    `<consSitNFe versao="4.00" xmlns="${NFE_NAMESPACE}">`,
    `<tpAmb>${tpAmb}</tpAmb>`,
    '<xServ>CONSULTAR</xServ>',
    `<chNFe>${chaveAcesso}</chNFe>`,
    '</consSitNFe>',
    '</nfeDadosMsg>',
    '</soap:Body>',
    '</soap:Envelope>'
  ].join('');
}

/**
 * Extrai o conteudo dentro de <soap12:Body> ou <soapenv:Body>.
 */
export function extractSoapBody(soapXml: string): string {
  const match = soapXml.match(/<(?:soap12|soapenv|soap):Body[^>]*>([\s\S]*?)<\/(?:soap12|soapenv|soap):Body>/i);
  if (!match) {
    throw new NFeError('Resposta SOAP invalida: Body nao encontrado');
  }
  return match[1].trim();
}

export type AutorizacaoResult = {
  readonly cStat: string;
  readonly xMotivo: string;
  readonly nProt?: string;
  readonly dhRecbto?: string;
  readonly chNFe?: string;
  readonly xmlProtocolado?: string;
  /** Recibo do lote, quando processado de forma assíncrona (cStat 103). */
  readonly nRec?: string;
};

/**
 * Parseia a resposta de NFeAutorizacao4.
 * Extrai campos do <protNFe> dentro de <retEnviNFe>.
 */
export function parseAutorizacaoResponse(body: string): AutorizacaoResult {
  const cStatLote = extractTag(body, 'cStat');
  if (!cStatLote) {
    throw new NFeError('Resposta da SEFAZ sem cStat');
  }

  // cStat do lote (nivel retEnviNFe)
  // 104 = Lote processado — verificar protNFe individual
  if (cStatLote !== '104') {
    return {
      cStat: cStatLote,
      xMotivo: extractTag(body, 'xMotivo') ?? 'Motivo desconhecido',
      nRec: extractTag(body, 'nRec') ?? undefined
    };
  }

  // Extrai protNFe
  const protNFe = body.match(/<protNFe[^>]*>([\s\S]*?)<\/protNFe>/);
  if (!protNFe) {
    throw new NFeError('Resposta da SEFAZ sem protNFe');
  }

  const proto = protNFe[1];
  return {
    cStat: extractTag(proto, 'cStat') ?? cStatLote,
    xMotivo: extractTag(proto, 'xMotivo') ?? 'Motivo desconhecido',
    nProt: extractTag(proto, 'nProt') ?? undefined,
    dhRecbto: extractTag(proto, 'dhRecbto') ?? undefined,
    chNFe: extractTag(proto, 'chNFe') ?? undefined,
    xmlProtocolado: protNFe[0] ? `<protNFe versao="4.00">${proto}</protNFe>` : undefined
  };
}

export type ConsultaResult = {
  readonly cStat: string;
  readonly xMotivo: string;
  readonly nProt?: string;
  readonly dhRecbto?: string;
  /** `<protNFe>` completo, quando a SEFAZ o devolve. */
  readonly protNFe?: string;
  /** `procEventoNFe` vinculados à NF-e. */
  readonly eventos?: readonly string[];
};

/**
 * Parseia a resposta de NFeConsultaProtocolo4.
 * Extrai campos do <retConsSitNFe>.
 */
export function parseConsultaResponse(body: string): ConsultaResult {
  const protNFe = body.match(/<protNFe[^>]*>([\s\S]*?)<\/protNFe>/);

  // A situação atual é o cStat do retConsSitNFe, que vem antes do protNFe: numa
  // NF-e cancelada ele é 101, enquanto o protNFe guarda o 100 da autorização.
  const cabecalho = body
    .replace(/<protNFe\b[\s\S]*?<\/protNFe>/g, '')
    .replace(/<procEventoNFe\b[\s\S]*?<\/procEventoNFe>/g, '')
    .replace(/<retCancNFe\b[\s\S]*?<\/retCancNFe>/g, '');
  const cStat = extractTag(cabecalho, 'cStat') ?? (protNFe ? extractTag(protNFe[1], 'cStat') : null);
  if (!cStat) {
    throw new NFeError('Resposta de consulta sem cStat');
  }
  const prot = protNFe ? protNFe[1] : cabecalho;

  return {
    cStat,
    xMotivo: extractTag(cabecalho, 'xMotivo') ?? extractTag(prot, 'xMotivo') ?? 'Motivo desconhecido',
    nProt: extractTag(prot, 'nProt') ?? undefined,
    dhRecbto: extractTag(prot, 'dhRecbto') ?? undefined,
    protNFe: body.match(/<protNFe\b[\s\S]*?<\/protNFe>/)?.[0],
    eventos: body.match(/<procEventoNFe\b[\s\S]*?<\/procEventoNFe>/g) ?? undefined
  };
}

function extractTag(xml: string, tag: string): string | null {
  const match = xml.match(new RegExp(`<${tag}>([^<]*)</${tag}>`));
  return match ? match[1] : null;
}
