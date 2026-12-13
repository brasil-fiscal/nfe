import { createHash, createVerify, X509Certificate } from 'node:crypto';
import { canonicalize } from '@brasil-fiscal/core';

const NFE_NS = 'http://www.portalfiscal.inf.br/nfe';
const DSIG_NS = 'http://www.w3.org/2000/09/xmldsig#';

export type AssinaturaVerificada = {
  /** Digest e SignatureValue conferem com o conteúdo e com o certificado do XML. */
  readonly valida: boolean;
  /** Motivo quando `valida` é false. */
  readonly motivo?: string;
  /** DigestValue declarado na assinatura (é o `digVal` do protocolo). */
  readonly digestValue?: string;
  /** Id do elemento assinado (ex.: NFe5126...). */
  readonly id?: string;
  readonly certificado?: {
    readonly titular: string;
    /** CNPJ ou CPF extraído do titular (padrão ICP-Brasil "NOME:documento"). */
    readonly documento?: string;
    readonly validoDe: Date;
    readonly validoAte: Date;
  };
};

function primeiro(xml: string, re: RegExp): string | undefined {
  return re.exec(xml)?.[1];
}

/**
 * C14N para verificação: o `canonicalize` do core cobre o XML que a lib gera; XML
 * de terceiros pode trazer espaço antes de `>`/`/>` (ex.: `<Tag Algorithm="x" />`),
 * que a C14N descarta.
 */
function c14n(xml: string): string {
  return canonicalize(xml.replace(/<([A-Za-z][^<>]*?)\s+(\/?)>/g, '<$1$2>'));
}

/** Garante a declaração de namespace herdada no elemento raiz do trecho (C14N). */
function comNamespace(trecho: string, tagName: string, ns: string): string {
  const abre = new RegExp(`^<${tagName}\\b([^>]*)>`).exec(trecho);
  if (!abre || /\sxmlns="/.test(abre[1])) return trecho;
  return trecho.replace(new RegExp(`^<${tagName}\\b`), `<${tagName} xmlns="${ns}"`);
}

/**
 * Verifica a assinatura XMLDSig (RSA-SHA1, C14N) de um documento da NF-e:
 * recalcula o digest do elemento referenciado e confere o SignatureValue com a
 * chave pública do certificado embutido. Não valida a cadeia ICP-Brasil.
 *
 * @param elemento Elemento assinado. Default `infNFe`; use `infEvento`/`infInut`
 *   para eventos e inutilização.
 */
export function verificarAssinatura(xml: string, elemento = 'infNFe'): AssinaturaVerificada {
  const assinado = new RegExp(`<${elemento}\\b[^>]*>[\\s\\S]*?</${elemento}>`).exec(xml)?.[0];
  if (!assinado) return { valida: false, motivo: `<${elemento}> nao encontrado` };
  const id = primeiro(assinado, /\sId="([^"]+)"/);
  const assinatura = /<Signature\b[\s\S]*?<\/Signature>/.exec(xml)?.[0];
  if (!assinatura) return { valida: false, motivo: 'XML sem assinatura', id };

  const signedInfo = /<SignedInfo\b[\s\S]*?<\/SignedInfo>/.exec(assinatura)?.[0];
  const uri = primeiro(assinatura, /<Reference\b[^>]*URI="#?([^"]*)"/);
  const digestValue = primeiro(assinatura, /<DigestValue>([^<]+)<\/DigestValue>/)?.trim();
  const signatureValue = primeiro(assinatura, /<SignatureValue[^>]*>([^<]+)<\/SignatureValue>/);
  const x509 = primeiro(assinatura, /<X509Certificate>([^<]+)<\/X509Certificate>/);
  if (!signedInfo || !digestValue || !signatureValue || !x509) {
    return { valida: false, motivo: 'Assinatura incompleta', id, digestValue };
  }

  let certificado: AssinaturaVerificada['certificado'];
  let cert: X509Certificate;
  try {
    cert = new X509Certificate(Buffer.from(x509.replace(/\s/g, ''), 'base64'));
    const titular = primeiro(cert.subject, /CN=([^\n]+)/) ?? cert.subject;
    certificado = {
      titular,
      documento: primeiro(titular, /:(\d{11}|\d{14})\s*$/),
      validoDe: new Date(cert.validFrom),
      validoAte: new Date(cert.validTo)
    };
  } catch {
    return { valida: false, motivo: 'Certificado da assinatura ilegivel', id, digestValue };
  }

  const base = { id, digestValue, certificado };
  if (uri !== id) return { ...base, valida: false, motivo: `Assinatura referencia #${uri}, nao #${id}` };

  const ns = primeiro(xml, /<NFe\b[^>]*\sxmlns="([^"]+)"/) ?? NFE_NS;
  const digest = createHash('sha1')
    .update(c14n(comNamespace(assinado, elemento, ns)))
    .digest('base64');
  if (digest !== digestValue) {
    return { ...base, valida: false, motivo: 'Conteudo alterado depois da assinatura (digest diverge)' };
  }

  const ok = createVerify('RSA-SHA1')
    .update(c14n(comNamespace(signedInfo, 'SignedInfo', DSIG_NS)))
    .verify(cert.publicKey, signatureValue.replace(/\s/g, ''), 'base64');
  if (!ok) return { ...base, valida: false, motivo: 'SignatureValue nao confere com o certificado' };
  return { ...base, valida: true };
}
