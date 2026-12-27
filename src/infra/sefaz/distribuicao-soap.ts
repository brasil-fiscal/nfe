import { gunzipSync } from 'node:zlib';
import { NFeError } from '@nfe/shared/errors/NFeError';
import { tagAutor } from '@nfe/infra/sefaz/evento-soap';
import {
  classificarSchemaDFe,
  parseResNFe,
  parseResEvento,
  DFeDocumentTipo,
  ResumoNFe,
  ResumoEvento
} from '@nfe/infra/sefaz/distribuicao-parser';

export type {
  DFeDocumentTipo,
  ResumoNFe,
  ResumoEvento
} from '@nfe/infra/sefaz/distribuicao-parser';

const NFE_NAMESPACE = 'http://www.portalfiscal.inf.br/nfe';
const WSDL_NAMESPACE = `${NFE_NAMESPACE}/wsdl/NFeDistribuicaoDFe`;

export const DISTRIBUICAO_SOAP_ACTION = `${NFE_NAMESPACE}/wsdl/NFeDistribuicaoDFe/nfeDistDFeInteresse`;

function wrapDistDFeEnvelope(
  documento: string,
  cUFAutor: string,
  tpAmb: '1' | '2',
  consultaXml: string
): string {
  return [
    '<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">',
    '<soap:Body>',
    `<nfeDistDFeInteresse xmlns="${WSDL_NAMESPACE}">`,
    '<nfeDadosMsg>',
    `<distDFeInt versao="1.01" xmlns="${NFE_NAMESPACE}">`,
    `<tpAmb>${tpAmb}</tpAmb>`,
    `<cUFAutor>${cUFAutor}</cUFAutor>`,
    tagAutor(documento),
    consultaXml,
    '</distDFeInt>',
    '</nfeDadosMsg>',
    '</nfeDistDFeInteresse>',
    '</soap:Body>',
    '</soap:Envelope>'
  ].join('');
}

/**
 * Monta envelope SOAP para consulta por ultimo NSU (distNSU).
 * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
 */
export function buildDistNSUEnvelope(
  documento: string,
  cUFAutor: string,
  tpAmb: '1' | '2',
  ultNSU: string
): string {
  const nsuPadded = ultNSU.padStart(15, '0');
  return wrapDistDFeEnvelope(
    documento,
    cUFAutor,
    tpAmb,
    `<distNSU><ultNSU>${nsuPadded}</ultNSU></distNSU>`
  );
}

/**
 * Monta envelope SOAP para consulta de um NSU especifico (consNSU).
 * Utilizado para preencher lacunas de NSU faltantes (NT 2014.002).
 * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
 */
export function buildConsNSUEnvelope(
  documento: string,
  cUFAutor: string,
  tpAmb: '1' | '2',
  nsu: string
): string {
  const nsuPadded = nsu.padStart(15, '0');
  return wrapDistDFeEnvelope(
    documento,
    cUFAutor,
    tpAmb,
    `<consNSU><NSU>${nsuPadded}</NSU></consNSU>`
  );
}

/**
 * Monta envelope SOAP para consulta por chave de acesso (consChNFe).
 * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
 */
export function buildConsChNFeEnvelope(
  documento: string,
  cUFAutor: string,
  tpAmb: '1' | '2',
  chNFe: string
): string {
  return wrapDistDFeEnvelope(
    documento,
    cUFAutor,
    tpAmb,
    `<consChNFe><chNFe>${chNFe}</chNFe></consChNFe>`
  );
}

export type DFeDocument = {
  readonly nsu: string;
  readonly schema: string;
  readonly xml: string;
  readonly tipo: DFeDocumentTipo;
  readonly resNFe?: ResumoNFe;
  readonly resEvento?: ResumoEvento;
  readonly erroDescompactacao?: string;
};

export type DistribuicaoResult = {
  readonly tpAmb?: '1' | '2';
  readonly verAplic?: string;
  readonly cStat: string;
  readonly xMotivo: string;
  readonly dhResp?: string;
  readonly ultNSU: string;
  readonly maxNSU: string;
  readonly documentos: readonly DFeDocument[];
};

/**
 * Parseia a resposta do servico NFeDistribuicaoDFe (retDistDFeInt_v1.01.xsd).
 */
export function parseDistribuicaoResponse(body: string): DistribuicaoResult {
  const cStat = extractTag(body, 'cStat');
  if (!cStat) {
    throw new NFeError('Resposta de distribuicao sem cStat');
  }

  const tpAmbRaw = extractTag(body, 'tpAmb');
  const tpAmb: '1' | '2' | undefined = tpAmbRaw === '1' || tpAmbRaw === '2' ? tpAmbRaw : undefined;
  const verAplic = extractTag(body, 'verAplic') ?? undefined;
  const dhResp = extractTag(body, 'dhResp') ?? undefined;
  const xMotivo = extractTag(body, 'xMotivo') ?? 'Motivo desconhecido';
  const ultNSU = extractTag(body, 'ultNSU') ?? '000000000000000';
  const maxNSU = extractTag(body, 'maxNSU') ?? '000000000000000';

  const documentos: DFeDocument[] = [];
  const docZipRegex = /<(?:[\w-]+:)?docZip\b([^>]*)>([\s\S]*?)<\/(?:[\w-]+:)?docZip>/g;
  let match: RegExpExecArray | null;

  while ((match = docZipRegex.exec(body)) !== null) {
    const attrs = match[1] ?? '';
    const nsu = extractAttr(attrs, 'NSU') ?? '';
    const schema = extractAttr(attrs, 'schema') ?? '';
    const base64Content = match[2].replace(/\s+/g, '');

    try {
      const xml = decompressDocZip(base64Content);
      const tipo = classificarSchemaDFe(schema, xml);
      let resNFe: ResumoNFe | undefined;
      let resEvento: ResumoEvento | undefined;

      if (tipo === 'resNFe') {
        try {
          resNFe = parseResNFe(xml);
        } catch {
          // XML parcial ou fora do padrao resNFe completo: preserva xml bruto
        }
      } else if (tipo === 'resEvento') {
        try {
          resEvento = parseResEvento(xml);
        } catch {
          // XML parcial ou fora do padrao resEvento completo: preserva xml bruto
        }
      }

      documentos.push({
        nsu,
        schema,
        xml,
        tipo,
        ...(resNFe ? { resNFe } : {}),
        ...(resEvento ? { resEvento } : {})
      });
    } catch (err) {
      const erroDescompactacao = err instanceof Error ? err.message : String(err);
      documentos.push({
        nsu,
        schema,
        xml: `<erro>Falha ao descompactar documento NSU ${nsu}</erro>`,
        tipo: classificarSchemaDFe(schema),
        erroDescompactacao
      });
    }
  }

  return {
    ...(tpAmb ? { tpAmb } : {}),
    ...(verAplic ? { verAplic } : {}),
    cStat,
    xMotivo,
    ...(dhResp ? { dhResp } : {}),
    ultNSU,
    maxNSU,
    documentos
  };
}

/**
 * Descompacta um docZip (base64 + GZip) para XML.
 */
export function decompressDocZip(base64Content: string): string {
  const buffer = Buffer.from(base64Content.replace(/\s+/g, ''), 'base64');
  const decompressed = gunzipSync(buffer);
  return decompressed.toString('utf-8');
}

function extractTag(xml: string, tag: string): string | null {
  const match = xml.match(new RegExp(`<(?:[\\w-]+:)?${tag}>([^<]*)</(?:[\\w-]+:)?${tag}>`));
  return match ? match[1] : null;
}

function extractAttr(attrs: string, name: string): string | null {
  const match = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`));
  if (!match) return null;
  return match[1] ?? match[2] ?? '';
}
