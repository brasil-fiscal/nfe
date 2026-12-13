import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateKeyPairSync, createVerify, createHash } from 'node:crypto';
import { buildNFCeQRCodeUrl, buildNFCeQRCodeUrlV3 } from '@nfe/shared/helpers/nfce-qrcode';
import { versaoQrCode } from '@nfe/application/use-cases/TransmitNFeUseCase';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { CertificateData } from '@nfe/contracts/CertificateProvider';

/** Patterns do qrCode no XSD oficial (PL_010i), ancorados como o libxml faz. */
const xsd = readFileSync(resolve(__dirname, '..', '..', '..', 'schemas', 'leiauteNFe_v4.00.xsd'), 'utf-8');
const bloco = xsd.slice(xsd.indexOf('name="qrCode"'), xsd.indexOf('name="urlChave"'));
const patterns = [...bloco.matchAll(/<xs:pattern value="([^"]+)"\/>/g)].map(
  (m) => new RegExp('^(?:' + m[1].replace(/&amp;/g, '&') + ')$')
);
const valida = (url: string): boolean => patterns.some((p) => p.test(url));

const URL = 'https://homologacao.sefaz.mt.gov.br/nfce/consultanfce';
// Chaves com tpEmis (posição 35) = 1 (online) e = 9 (contingência).
const CH_ONLINE = '51260411222333000181650010000000011123456789';
const CH_OFFLINE = '51260411222333000181650010000000019123456785';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

describe('QR Code da NFC-e conforme o XSD', () => {
  it('existem patterns do qrCode no XSD (v1, v2 e v3)', () => {
    assert.ok(patterns.length >= 4);
  });

  it('v2 online e contingência passam no XSD', () => {
    const base = { urlQRCode: URL, tpAmb: '2' as const, cDest: '', cIdToken: '000001', csc: 'CSC' };
    assert.ok(valida(buildNFCeQRCodeUrl({ ...base, chNFe: CH_ONLINE, tpEmis: 1 })));
    const offline = buildNFCeQRCodeUrl({
      ...base,
      chNFe: CH_OFFLINE,
      tpEmis: 9,
      dhEmi: '2026-12-14T10:00:00-04:00',
      vNF: '10.00',
      digVal: createHash('sha1').update('nfce').digest('base64')
    });
    assert.ok(valida(offline), offline);
  });

  it('v3 online: chave|3|tpAmb, sem CSC', () => {
    const url = buildNFCeQRCodeUrlV3({ urlQRCode: URL, chNFe: CH_ONLINE, tpAmb: '2', tpEmis: 1 });
    assert.equal(url, `${URL}?p=${CH_ONLINE}|3|2`);
    assert.ok(valida(url));
  });

  it('v3 contingência: dia, vNF, destinatário e assinatura RSA-SHA1 verificável', () => {
    const url = buildNFCeQRCodeUrlV3({
      urlQRCode: URL,
      chNFe: CH_OFFLINE,
      tpAmb: '2',
      tpEmis: 9,
      dhEmi: '2026-12-14T10:00:00-04:00',
      vNF: '123.45',
      destinatario: { cpf: '52998224725' },
      chavePrivadaPem: pem
    });
    assert.ok(valida(url), url);
    const p = url.split('?p=')[1].split('|');
    assert.deepEqual(p.slice(0, 7), [CH_OFFLINE, '3', '2', '14', '123.45', '2', '52998224725']);
    const assinado = p.slice(0, 7).join('|');
    assert.equal(createVerify('RSA-SHA1').update(assinado).verify(publicKey, Buffer.from(p[7], 'base64')), true);
  });

  it('v3 contingência: CNPJ, estrangeiro e consumidor não identificado', () => {
    const gerar = (destinatario?: { cnpj?: string; cpf?: string; idEstrangeiro?: string }): string[] =>
      buildNFCeQRCodeUrlV3({
        urlQRCode: URL,
        chNFe: CH_OFFLINE,
        tpAmb: '2',
        tpEmis: 9,
        dhEmi: '2026-12-05T10:00:00-04:00',
        vNF: '10.00',
        destinatario,
        chavePrivadaPem: pem
      })
        .split('?p=')[1]
        .split('|');
    assert.deepEqual(gerar({ cnpj: '11222333000181' }).slice(3, 7), ['05', '10.00', '1', '11222333000181']);
    assert.deepEqual(gerar({ idEstrangeiro: 'X123' }).slice(5, 7), ['3', '']);
    assert.deepEqual(gerar(undefined).slice(5, 7), ['', '']);
  });

  it('v3 contingência sem a chave privada: erro claro', () => {
    assert.throws(
      () => buildNFCeQRCodeUrlV3({ urlQRCode: URL, chNFe: CH_OFFLINE, tpAmb: '2', tpEmis: 9, vNF: '1.00' }),
      /chave privada/
    );
  });

  it('versão padrão: 2 com CSC, 3 sem CSC, sempre 3 para emitente CPF', () => {
    const cnpj = { emitente: { cnpj: '11222333000181' } } as unknown as NFeProps;
    const cpf = { emitente: { cpf: '52998224725' } } as unknown as NFeProps;
    assert.equal(versaoQrCode(undefined, cnpj, true), 2);
    assert.equal(versaoQrCode(undefined, cnpj, false), 3);
    assert.equal(versaoQrCode(3, cnpj, true), 3);
    assert.equal(versaoQrCode(2, cpf, true), 3);
  });
});

describe('TransmitNFeUseCase — NFC-e com QR Code v3', () => {
  it('sem CSC: o XML enviado leva infNFeSupl com qrCode v3', async () => {
    const { TransmitNFeUseCase } = await import('@nfe/application/use-cases/TransmitNFeUseCase');
    let enviado = '';
    const uc = new TransmitNFeUseCase({
      xmlBuilder: { build: (): string => `<NFe><infNFe Id="NFe${CH_ONLINE}"></infNFe><Signature/></NFe>` },
      xmlSigner: { sign: (x: string): string => x },
      certificate: {
        load: async (): Promise<CertificateData> => ({ pfx: Buffer.alloc(0), password: '', notAfter: new Date('2030-01-01'), privateKey: pem, certPem: '' })
      },
      transport: {
        send: async (req): Promise<never> => {
          enviado = req.xml;
          throw new Error('parar');
        }
      },
      environment: 'homologation',
      uf: 'MT'
    });
    const nfce = { identificacao: { modelo: '65', ambiente: 2 }, emitente: { cnpj: '11222333000181' } } as unknown as NFeProps;
    await assert.rejects(() => uc.execute(nfce), /parar/);
    assert.match(enviado, new RegExp(`<qrCode>[^<]*\\?p=${CH_ONLINE}\\|3\\|2</qrCode>`));
  });
});
