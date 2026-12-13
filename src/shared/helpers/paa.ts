import { createPrivateKey, createPublicKey, createSign } from 'node:crypto';

export type AssinaturaPAA = {
  /** PAASignature/SignatureValue (base64). */
  readonly assinatura: string;
  /** RSAKeyValue/Modulus (base64). */
  readonly modulo: string;
  /** RSAKeyValue/Exponent (base64). */
  readonly expoente: string;
};

/**
 * Assinatura do Provedor de Assinatura e Autorização (grupo infPAA): o atributo
 * Id da NF-e ("NFe" + chave) em bytes, assinado com RSA-SHA1 pela chave privada
 * do emitente, mais a chave pública no formato RSAKeyValue.
 */
export function assinaturaPAA(idNFe: string, chavePrivadaPem: string): AssinaturaPAA {
  const chave = createPrivateKey(chavePrivadaPem);
  const assinatura = createSign('RSA-SHA1').update(Buffer.from(idNFe, 'utf-8')).sign(chave).toString('base64');
  const jwk = createPublicKey(chave).export({ format: 'jwk' }) as { n: string; e: string };
  const b64 = (b64url: string): string => Buffer.from(b64url, 'base64url').toString('base64');
  return { assinatura, modulo: b64(jwk.n), expoente: b64(jwk.e) };
}
