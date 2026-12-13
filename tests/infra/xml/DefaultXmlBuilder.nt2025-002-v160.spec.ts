import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { generateKeyPairSync, createPublicKey, createVerify } from 'node:crypto';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { XsdSchemaValidator } from '@nfe/infra/schema/XsdSchemaValidator';
import type { CertificateData } from '@nfe/contracts/CertificateProvider';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { ProdutoProps } from '@nfe/domain/entities/Produto';
import { generateTestCertificate } from '../../helpers/generate-test-certificate';
import { DECLARACAO_PAGAMENTO_FORNECEDOR } from '@nfe/domain/entities/IbsCbs';

const schemasDir = resolve(__dirname, '..', '..', '..', 'schemas');
const CHAVE = '51261211222333000181550010000000011000000010';

const produtoBase: ProdutoProps = {
  numero: 1,
  codigo: 'P1',
  descricao: 'Produto Teste',
  ncm: '61091000',
  cfop: '5102',
  unidade: 'UN',
  quantidade: 1,
  valorUnitario: 100,
  valorTotal: 100,
  icms: { origem: 0, cst: '00', baseCalculo: 100, aliquota: 17, valor: 17 },
  pis: { cst: '01', baseCalculo: 100, aliquota: 1.65, valor: 1.65 },
  cofins: { cst: '01', baseCalculo: 100, aliquota: 7.6, valor: 7.6 },
  ibsCbs: { cst: '000', cClassTrib: '000001', ibsUf: { aliquota: 0.1 }, ibsMun: { aliquota: 0 }, cbs: { aliquota: 0.9 } }
};

function nfe(prod: Partial<ProdutoProps> = {}, over: Partial<NFeProps> = {}): NFeProps {
  return {
    identificacao: {
      naturezaOperacao: 'Venda',
      tipoOperacao: 1,
      destinoOperacao: 1,
      finalidade: 1,
      consumidorFinal: 0,
      presencaComprador: 1,
      uf: 'MT',
      municipio: '5103403',
      serie: 1,
      numero: 1,
      dataEmissao: new Date('2026-12-14T10:00:00')
    },
    emitente: {
      cnpj: '11222333000181',
      razaoSocial: 'Empresa Teste Ltda',
      inscricaoEstadual: '131234567',
      regimeTributario: 3,
      endereco: {
        logradouro: 'Rua Teste',
        numero: '100',
        bairro: 'Centro',
        codigoMunicipio: '5103403',
        municipio: 'Cuiaba',
        uf: 'MT',
        cep: '78005000'
      }
    },
    destinatario: {
      cnpj: '11222333000181',
      nome: 'Cliente Ltda',
      indicadorIE: 9,
      endereco: {
        logradouro: 'Av. Brasil',
        numero: '1',
        bairro: 'Centro',
        codigoMunicipio: '5103403',
        municipio: 'Cuiaba',
        uf: 'MT',
        cep: '78005000'
      }
    },
    produtos: [{ ...produtoBase, ...prod }],
    transporte: { modalidadeFrete: 9 },
    pagamento: { pagamentos: [{ formaPagamento: '01', valor: 100 }] },
    ...over
  };
}

describe('NT 2025.002 v1.60 — campos do PL_010i', () => {
  const builder = new DefaultXmlBuilder();
  const validator = new XsdSchemaValidator({ schemasDir });
  const signer = new DefaultXmlSigner();
  let cert: CertificateData;

  function validar(n: NFeProps): string {
    const xml = builder.build(n);
    assert.deepEqual(validator.validate(signer.sign(xml, cert)).errors, []);
    return xml;
  }

  before(async () => {
    const { pfx, password } = generateTestCertificate();
    cert = await new A1CertificateProvider(pfx, password).load();
  });

  it('ide: cIndOp e gCompraGov com tpEnteGov 4 e refDFeAnt', () => {
    const base = nfe();
    const xml = validar({
      ...base,
      identificacao: {
        ...base.identificacao,
        codigoIndicadorOperacao: '010104',
        compraGovernamental: { tipoEnte: 4, percentualRedutor: 10, tipoOperacao: 1, documentosAnteriores: [CHAVE] }
      }
    });
    assert.ok(xml.includes('<indIntermed>0</indIntermed><cIndOp>010104</cIndOp><procEmi>'));
    assert.ok(xml.includes('<tpEnteGov>4</tpEnteGov>'));
    assert.ok(xml.includes(`<tpOperGov>1</tpOperGov><refDFeAnt>${CHAVE}</refDFeAnt></gCompraGov>`));
  });

  it('finNFe 6 (nota de débito) com tpNFDebito', () => {
    const base = nfe();
    const xml = validar({ ...base, identificacao: { ...base.identificacao, finalidade: 6, tipoNotaDebito: '04' } });
    assert.ok(xml.includes('<finNFe>6</finNFe><tpNFDebito>04</tpNFDebito>'));
  });

  it('emit: ISUFEmit, gIdentificacaoAdicional e gContranotaPR', () => {
    const base = nfe();
    const xml = validar({
      ...base,
      emitente: {
        ...base.emitente,
        inscricaoSuframa: '123456789',
        identificacaoAdicional: { cpf: '529.982.247-25' },
        contranotaProdutorRural: 2
      }
    });
    assert.ok(
      xml.includes(
        '<CRT>3</CRT><ISUFEmit>123456789</ISUFEmit><gIdentificacaoAdicional><CPFAdicional>52998224725</CPFAdicional>' +
          '</gIdentificacaoAdicional><gContranotaPR><cIndOpCN>2</cIndOpCN></gContranotaPR></emit>'
      )
    );
  });

  it('dest: cCIBObra e gIdentificacaoAdicional', () => {
    const base = nfe();
    const xml = validar({
      ...base,
      destinatario: { ...base.destinatario!, cibObra: '900123456789', identificacaoAdicional: { cpf: '52998224725' } }
    });
    assert.ok(xml.includes('<cCIBObra>900123456789</cCIBObra><gIdentificacaoAdicional><CPFAdicional>52998224725'));
  });

  it('identificacaoAdicional com cpf e cnpj juntos: erro', () => {
    const base = nfe();
    assert.throws(
      () => builder.build({ ...base, emitente: { ...base.emitente, identificacaoAdicional: { cpf: '52998224725', cnpj: '11222333000181' } } }),
      /só um dos dois/
    );
  });

  it('prod: nDPI após o EXTIPI, indBemMovelUsado 2 e identProd no lugar dos grupos específicos', () => {
    const xml = validar(
      nfe({
        extipi: '01',
        numeroDPI: '202600000000017',
        bemMovelUsado: 2,
        identificacaoProduto: { tipo: '04', codigo: '356938035643809', automotor: 0 }
      })
    );
    assert.ok(xml.includes('<EXTIPI>01</EXTIPI><nDPI>202600000000017</nDPI><CFOP>'));
    assert.ok(xml.includes('<indBemMovelUsado>2</indBemMovelUsado>'));
    assert.ok(
      xml.includes(
        '<identProd><tpIdentProd>04</tpIdentProd><cIdentProd>356938035643809</cIdentProd>' +
          '<indAutomotor>0</indAutomotor></identProd>'
      )
    );
  });

  it('bemMovelUsado true continua saindo como 1', () => {
    assert.ok(validar(nfe({ bemMovelUsado: true })).includes('<indBemMovelUsado>1</indBemMovelUsado>'));
  });

  it('IBS/CBS: gRedBC, pDevTrib, indTransicao408 e gALCZFMCBS', () => {
    const xml = validar(
      nfe({
        bemMovelUsado: 2,
        ibsCbs: {
          cst: '000',
          cClassTrib: '000001',
          reducaoBaseCalculo: { valorIbs: 10, valorCbs: 20 },
          transicaoArt408: true,
          ibsUf: { aliquota: 0.1, tributoDevolvido: 0.05, percentualDevolucao: 50 },
          ibsMun: { aliquota: 0 },
          cbs: { aliquota: 0.9, tributoDevolvido: 0.1, percentualDevolucao: 20 },
          cbsAreaIncentivada: { tipo: 2, processoSuframa: '12345/2026', aliquotaEfetivaRegular: 0.9, valorRegular: 0.9 }
        }
      })
    );
    assert.ok(xml.includes('<vBC>100.00</vBC><gRedBC><vRedBCIBS>10.00</vRedBCIBS><vRedBCCBS>20.00</vRedBCCBS></gRedBC><gIBSUF>'));
    assert.ok(xml.includes('<gDevTrib><pDevTrib>50.0000</pDevTrib><vDevTrib>0.05</vDevTrib></gDevTrib>'));
    assert.ok(xml.includes('<gCBS><pCBS>0.9000</pCBS><indTransicao408>1</indTransicao408><gDevTrib><pDevTrib>20.0000</pDevTrib>'));
    assert.ok(
      xml.includes(
        '<gALCZFMCBS><tpALCZFMCBS>2</tpALCZFMCBS><nProcSuframa>12345/2026</nProcSuframa>' +
          '<pAliqEfetRegCBS>0.9000</pAliqEfetRegCBS><vTribRegCBS>0.90</vTribRegCBS></gALCZFMCBS><vCBS>'
      )
    );
  });

  it('gEstornoCred com dPerda e gCredPresOper com xDecPag', () => {
    const xml = validar(
      nfe({
        ibsCbs: {
          ...produtoBase.ibsCbs!,
          estornoCredito: { valorIbs: 1, valorCbs: 2, dataPerda: '2026-12-10' },
          creditoPresumido: {
            baseCalculo: 100,
            codigo: '01',
            declaracaoPagamento: DECLARACAO_PAGAMENTO_FORNECEDOR,
            ibs: { percentual: 1, valor: 1 }
          }
        }
      })
    );
    assert.ok(xml.includes('<vCBSEstCred>2.00</vCBSEstCred><dPerda>2026-12-10</dPerda></gEstornoCred>'));
    assert.ok(xml.includes('<cCredPres>01</cCredPres><xDecPag>Declaro, para fins'));
  });

  it('det: vários DFeReferenciado com indRefPerda e gPagAntecipado do item (grupo VD)', () => {
    const base = nfe({
      dfeReferenciado: [
        { chaveAcesso: CHAVE, numeroItem: 1, tributoPerda: 1 },
        { chaveAcesso: CHAVE, numeroItem: 2, tributoPerda: 3 }
      ],
      pagamentosAntecipados: [CHAVE]
    });
    const xml = validar({ ...base, identificacao: { ...base.identificacao, finalidade: 6, tipoNotaDebito: '07' } });
    assert.ok(
      xml.includes(
        `<DFeReferenciado><chaveAcesso>${CHAVE}</chaveAcesso><nItem>1</nItem><indRefPerda>1</indRefPerda></DFeReferenciado>` +
          `<DFeReferenciado><chaveAcesso>${CHAVE}</chaveAcesso><nItem>2</nItem><indRefPerda>3</indRefPerda></DFeReferenciado>` +
          `<gPagAntecipado><gRefNFe><refNFe>${CHAVE}</refNFe></gRefNFe></gPagAntecipado></det>`
      )
    );
  });

  it('infPAA no fim do infNFe', () => {
    const xml = validar(
      nfe({}, { provedorAssinatura: { cnpj: '11222333000181', assinatura: 'QUJD', modulo: 'AQAB', expoente: 'AQAB' } })
    );
    assert.ok(
      xml.includes(
        '<infPAA><CNPJPAA>11222333000181</CNPJPAA><PAASignature><SignatureValue>QUJD</SignatureValue>' +
          '<RSAKeyValue><Modulus>AQAB</Modulus><Exponent>AQAB</Exponent></RSAKeyValue></PAASignature></infPAA></infNFe>'
      )
    );
  });

  it('infPAA com a chave do emitente: assina o Id gerado (RSA-SHA1) e publica a chave', () => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
    const xml = validar(nfe({}, { provedorAssinatura: { cnpj: '11222333000181', chavePrivadaEmitente: pem } }));
    const id = xml.match(/<infNFe[^>]*Id="([^"]+)"/)![1];
    const sig = xml.match(/<SignatureValue>([^<]+)<\/SignatureValue>/)![1];
    const n = xml.match(/<Modulus>([^<]+)<\/Modulus>/)![1];
    const e = xml.match(/<Exponent>([^<]+)<\/Exponent>/)![1];
    const pub = createPublicKey({
      key: { kty: 'RSA', n: Buffer.from(n, 'base64').toString('base64url'), e: Buffer.from(e, 'base64').toString('base64url') },
      format: 'jwk'
    });
    assert.equal(createVerify('RSA-SHA1').update(id).verify(pub, Buffer.from(sig, 'base64')), true);
    assert.equal(createVerify('RSA-SHA1').update(id + 'x').verify(pub, Buffer.from(sig, 'base64')), false);
  });

  it('infPAA sem chave nem assinatura: erro claro', () => {
    assert.throws(() => builder.build(nfe({}, { provedorAssinatura: { cnpj: '11222333000181' } })), /chavePrivadaEmitente/);
  });
});
