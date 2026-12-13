import { createHash, createSign } from 'node:crypto';

export type NFCeQRCodeParams = {
  readonly urlQRCode: string;
  readonly chNFe: string;
  readonly tpAmb: '1' | '2';
  readonly cDest: string;
  readonly cIdToken: string;
  readonly csc: string;
  /** Campos obrigatorios apenas para contingencia offline (tpEmis=9) */
  readonly dhEmi?: string;
  readonly vNF?: string;
  readonly vICMS?: string;
  readonly digVal?: string;
  readonly tpEmis?: number;
};

/**
 * Gera a URL do QR Code v2 da NFC-e.
 *
 * Online (tpEmis != 9):
 *   ?p={chNFe}|2|{tpAmb}|{cDest}|{cHashQRCode}
 *   cHashQRCode = SHA1({chNFe}|2|{tpAmb}|{cIdToken}{CSC})
 *
 * Offline (tpEmis = 9):
 *   ?p={chNFe}|2|{tpAmb}|{dhEmi_hex}|{vNF}|{digVal_hex}|{cIdToken}|{cHashQRCode}
 *   cHashQRCode = SHA1({chNFe}|2|{tpAmb}|{dhEmi_hex}|{vNF}|{digVal_hex}|{cIdToken}{CSC})
 */
export function buildNFCeQRCodeUrl(params: NFCeQRCodeParams): string {
  const nVersao = '2';
  const isOffline = params.tpEmis === 9;

  if (isOffline) {
    return buildOfflineQRCode(params, nVersao);
  }

  return buildOnlineQRCode(params, nVersao);
}

function buildOnlineQRCode(params: NFCeQRCodeParams, nVersao: string): string {
  const cIdTokenNum = String(Number(params.cIdToken));

  const payload =
    params.chNFe + '|' +
    nVersao + '|' +
    params.tpAmb + '|' +
    cIdTokenNum;

  const hashInput = payload + params.csc;
  const cHashQRCode = createHash('sha1').update(hashInput).digest('hex').toUpperCase();

  return params.urlQRCode + '?p=' + payload + '|' + cHashQRCode;
}

function buildOfflineQRCode(params: NFCeQRCodeParams, nVersao: string): string {
  // 4º parâmetro: dia da data de emissão com 2 dígitos (Manual do DANFE NFC-e e
  // pattern do XSD), não o dhEmi inteiro.
  const digValHex = toHex(params.digVal ?? '');

  const payload =
    params.chNFe + '|' +
    nVersao + '|' +
    params.tpAmb + '|' +
    diaDaEmissao(params.dhEmi ?? '') + '|' +
    params.vNF + '|' +
    digValHex + '|' +
    String(Number(params.cIdToken));

  const hashInput = payload + params.csc;
  const cHashQRCode = createHash('sha1').update(hashInput).digest('hex').toUpperCase();

  return params.urlQRCode + '?p=' + payload + '|' + cHashQRCode;
}

/**
 * Monta o bloco <infNFeSupl> com qrCode e urlChave.
 * Inserido apos </infNFe> e antes de <Signature>.
 */
export function buildInfNFeSupl(qrCodeUrl: string, urlChave: string): string {
  return (
    '<infNFeSupl>' +
    `<qrCode>${qrCodeUrl}</qrCode>` +
    `<urlChave>${urlChave}</urlChave>` +
    '</infNFeSupl>'
  );
}

function toHex(value: string): string {
  return Buffer.from(value, 'utf-8').toString('hex');
}

/** "2026-12-14T10:00:00-04:00" → "14". */
function diaDaEmissao(dhEmi: string): string {
  return dhEmi.slice(8, 10);
}

export type NFCeQRCodeV3Params = {
  readonly urlQRCode: string;
  readonly chNFe: string;
  readonly tpAmb: '1' | '2';
  readonly tpEmis?: number;
  /** Só na contingência (tpEmis = 9): */
  readonly dhEmi?: string;
  readonly vNF?: string;
  readonly destinatario?: { readonly cnpj?: string; readonly cpf?: string; readonly idEstrangeiro?: string };
  /** Chave privada do certificado que assina a NFC-e (PEM); exigida na contingência. */
  readonly chavePrivadaPem?: string;
};

/**
 * QR Code v3 da NFC-e (NT 2025.001, Manual do DANFE NFC-e 6.1, item 4.4). Dispensa o CSC.
 *
 * Online:      ?p={chave}|3|{tpAmb}
 * Contingência: ?p={chave}|3|{tpAmb}|{dia}|{vNF}|{tpIdDest}|{idDest}|{assinatura}
 * A assinatura é RSA-SHA1 (base64) dos parâmetros 1 a 7 com os separadores,
 * feita com o mesmo certificado da NFC-e. tpIdDest: 1 CNPJ, 2 CPF, 3 estrangeiro;
 * destinatário estrangeiro ou não identificado deixa os campos vazios.
 */
export function buildNFCeQRCodeUrlV3(params: NFCeQRCodeV3Params): string {
  const base = `${params.chNFe}|3|${params.tpAmb}`;
  if (params.tpEmis !== 9) return `${params.urlQRCode}?p=${base}`;

  if (!params.chavePrivadaPem) {
    throw new Error('QR Code v3 em contingência exige a chave privada do certificado para a assinatura');
  }
  const d = params.destinatario;
  const tpIdDest = d?.cnpj ? '1' : d?.cpf ? '2' : d?.idEstrangeiro ? '3' : '';
  const idDest = d?.cnpj ?? d?.cpf ?? '';
  const payload = `${base}|${diaDaEmissao(params.dhEmi ?? '')}|${params.vNF ?? '0.00'}|${tpIdDest}|${idDest}`;
  const assinatura = createSign('RSA-SHA1').update(payload, 'utf-8').sign(params.chavePrivadaPem).toString('base64');
  return `${params.urlQRCode}?p=${payload}|${assinatura}`;
}
