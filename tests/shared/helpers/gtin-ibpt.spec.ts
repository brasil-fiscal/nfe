import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { XsdSchemaValidator } from '@nfe/infra/schema/XsdSchemaValidator';
import { NFeCore } from '@nfe/core/NFeCore';
import { produtoSchema } from '@nfe/domain/schemas/produto-schema';
import { gtinValido, prefixoGs1, digitoGtin } from '@nfe/shared/helpers/gtin';
import { TabelaIbpt, calcularTributosAproximados, aplicarTributosAproximados } from '@nfe/shared/helpers/ibpt';
import { buildConsGTIN } from '@nfe/infra/sefaz/servicos-soap';
import type { CertificateData } from '@nfe/contracts/CertificateProvider';
import type { SefazTransport } from '@nfe/contracts/SefazTransport';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { ProdutoProps } from '@nfe/domain/entities/Produto';
import { generateTestCertificate } from '../../helpers/generate-test-certificate';

const schemasDir = resolve(__dirname, '..', '..', '..', 'schemas');
const GTIN = '7894900011517';
const GTIN_CX = '17894900011514';

const produto: ProdutoProps = {
  numero: 1,
  codigo: 'P1',
  descricao: 'Refrigerante lata',
  ncm: '22021000',
  cfop: '5102',
  unidade: 'UN',
  quantidade: 2,
  valorUnitario: 50,
  valorTotal: 100,
  icms: { origem: 0, csosn: '102' },
  pis: { cst: '49', baseCalculo: 0, aliquota: 0, valor: 0 },
  cofins: { cst: '49', baseCalculo: 0, aliquota: 0, valor: 0 }
};

function nfe(prods: Partial<ProdutoProps>[]): NFeProps {
  return {
    identificacao: {
      naturezaOperacao: 'Venda',
      tipoOperacao: 1,
      destinoOperacao: 1,
      finalidade: 1,
      consumidorFinal: 1,
      presencaComprador: 1,
      uf: 'MT',
      municipio: '5103403',
      serie: 1,
      numero: 1,
      dataEmissao: new Date('2026-12-12T10:00:00')
    },
    emitente: {
      cnpj: '11222333000181',
      razaoSocial: 'Empresa Teste Ltda',
      inscricaoEstadual: '131234567',
      regimeTributario: 1,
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
    produtos: prods.map((p, i) => ({ ...produto, numero: i + 1, codigo: `P${i + 1}`, ...p })),
    transporte: { modalidadeFrete: 9 },
    pagamento: { pagamentos: [{ formaPagamento: '01', valor: 100 * prods.length }] }
  };
}

describe('GTIN', () => {
  it('dígito verificador GS1 em GTIN-8, 12, 13 e 14', () => {
    for (const g of [GTIN, '78935761', '012345678905', GTIN_CX]) assert.ok(gtinValido(g), g);
    for (const g of ['7894900011518', '1234567', '789490001151', 'SEM GTIN', '78949000115170']) {
      assert.equal(gtinValido(g), false, g);
    }
    assert.equal(digitoGtin('789490001151'), 7);
  });

  it('prefixo GS1 pela normalização da NT 2022.001', () => {
    assert.equal(prefixoGs1(GTIN), '789');
    assert.equal(prefixoGs1('78935761'), '789');
    assert.equal(prefixoGs1(GTIN_CX), '789');
    assert.equal(prefixoGs1('012345678905'), '001');
  });

  it('zod recusa cEAN/cEANTrib com DV inválido e aceita SEM GTIN', () => {
    assert.equal(produtoSchema.safeParse({ ...produto, ean: GTIN, eanTributavel: 'SEM GTIN' }).success, true);
    const r = produtoSchema.safeParse({ ...produto, ean: '7894900011518' });
    assert.equal(r.success, false);
    assert.ok(JSON.stringify(r.error?.issues).includes('I03-10'));
    assert.equal(produtoSchema.safeParse({ ...produto, eanTributavel: '123' }).success, false);
  });
});

describe('Builder: GTIN e unidade tributável', () => {
  const builder = new DefaultXmlBuilder();
  const validator = new XsdSchemaValidator({ schemasDir });
  let cert: CertificateData;
  before(async () => {
    const { pfx, password } = generateTestCertificate();
    cert = await new A1CertificateProvider(pfx, password).load();
  });
  const valida = (n: NFeProps): string => {
    const xml = builder.build(n);
    assert.deepEqual(validator.validate(new DefaultXmlSigner().sign(xml, cert)).errors, []);
    return xml;
  };

  it('mesma unidade: cEANTrib herda o cEAN (evita a rejeição 885)', () => {
    const xml = valida(nfe([{ ean: GTIN }]));
    assert.ok(xml.includes(`<cEAN>${GTIN}</cEAN>`) && xml.includes(`<cEANTrib>${GTIN}</cEANTrib>`));
  });

  it('sem GTIN: SEM GTIN nos dois', () => {
    const xml = valida(nfe([{}]));
    assert.ok(xml.includes('<cEAN>SEM GTIN</cEAN>') && xml.includes('<cEANTrib>SEM GTIN</cEANTrib>'));
  });

  it('unidade tributável própria: uTrib, qTrib e vUnTrib (vProd / qTrib)', () => {
    const xml = valida(
      nfe([{ ean: GTIN_CX, eanTributavel: GTIN, unidade: 'CX', quantidade: 2, valorUnitario: 50, unidadeTributavel: 'UN', quantidadeTributavel: 24 }])
    );
    assert.ok(
      xml.includes(
        `<cEANTrib>${GTIN}</cEANTrib><uTrib>UN</uTrib><qTrib>24.0000</qTrib><vUnTrib>4.1666666667</vUnTrib>`
      ),
      xml.slice(xml.indexOf('<cEANTrib>'), xml.indexOf('<indTot>'))
    );
    assert.ok(xml.includes('<uCom>CX</uCom><qCom>2.0000</qCom>'));
  });

  it('regras da NT 2021.003 com o código no erro', () => {
    assert.throws(() => builder.build(nfe([{ ean: '7894900011518' }])), /I03-10 \(611\)/);
    assert.throws(() => builder.build(nfe([{ ean: GTIN, eanTributavel: '7894900011518' }])), /I12-10 \(612\)/);
    assert.throws(
      () => builder.build(nfe([{ ean: GTIN_CX, unidade: 'CX', unidadeTributavel: 'UN', quantidadeTributavel: 24 }])),
      /I12-30 \(885\)/
    );
    assert.throws(() => builder.build(nfe([{ eanTributavel: GTIN }])), /I12-40 \(886\)/);
    assert.throws(() => builder.build(nfe([{ unidade: 'CX', unidadeTributavel: 'UN' }])), /quantidadeTributavel/);
  });
});

describe('Consulta GTIN (CCG)', () => {
  it('consGTIN válido no XSD', () => {
    const v = new XsdSchemaValidator({ schemasDir });
    assert.deepEqual(v.validate(buildConsGTIN(GTIN), 'consultaGTIN').errors, []);
    assert.throws(() => buildConsGTIN('123'), /8, 12, 13 ou 14/);
  });

  it('core.consultarGtin: SVRS, parse de NCM/CEST e rejeição', async () => {
    const { pfx, password } = generateTestCertificate();
    const cert = await new A1CertificateProvider(pfx, password).load();
    const enviados: { url: string; xml: string; soapAction: string }[] = [];
    let resposta =
      '<retConsGTIN versao="1.00"><verAplic>SVRS</verAplic><cStat>9490</cStat><xMotivo>Consulta realizada com sucesso</xMotivo>' +
      `<dhResp>2026-12-12T10:00:00-03:00</dhResp><GTIN>${GTIN}</GTIN><tpGTIN>13</tpGTIN><xProd>REFRIGERANTE LATA 350ML</xProd>` +
      '<NCM>22021000</NCM><CEST>0300700</CEST><CEST>0300800</CEST></retConsGTIN>';
    const transport: SefazTransport = {
      send: async (req) => {
        enviados.push({ url: req.url, xml: req.xml, soapAction: req.soapAction });
        return { xml: `<soap:Envelope><soap:Body>${resposta}</soap:Body></soap:Envelope>` } as Awaited<ReturnType<SefazTransport['send']>>;
      }
    };
    const core = NFeCore.create({ pfx: Buffer.from('x'), senha: 'x', ambiente: 'producao', uf: 'MT', transport, certificate: { load: async () => cert } });
    const r = await core.consultarGtin(GTIN);
    assert.equal(r.ncm, '22021000');
    assert.deepEqual(r.cest, ['0300700', '0300800']);
    assert.equal(r.descricao, 'REFRIGERANTE LATA 350ML');
    assert.equal(enviados[0].url, 'https://dfe-servico.svrs.rs.gov.br/ws/ccgConsGTIN/ccgConsGTIN.asmx');
    assert.ok(enviados[0].xml.includes(`<consGTIN versao="1.00" xmlns="http://www.portalfiscal.inf.br/nfe"><GTIN>${GTIN}</GTIN>`));
    resposta = '<retConsGTIN><cStat>9494</cStat><xMotivo>GTIN inexistente no CCG</xMotivo></retConsGTIN>';
    await assert.rejects(() => core.consultarGtin(GTIN), (e: Error) => e.message.includes('9494'));
  });
});

describe('Tabela IBPT (Lei 12.741/2012)', () => {
  const csv =
    '﻿codigo;ex;tipo;descricao;nacionalfederal;importadosfederal;estadual;municipal;vigenciainicio;vigenciafim;chave;versao;fonte\r\n' +
    '22021000;;0;Refrigerantes;13.45;15.45;17.00;0.00;01/12/2026;31/12/2026;A1B2C3;26.2.A;IBPT/empresometro.com.br\r\n' +
    '22021000;01;0;Refrigerantes ex 01;10,00;12,00;17,00;0,00;01/12/2026;31/12/2026;A1B2C3;26.2.A;IBPT/empresometro.com.br\r\n' +
    '61091000;;0;Camisetas;10.00;20.00;12.00;1.00;01/12/2026;31/12/2026;A1B2C3;26.2.A;IBPT/empresometro.com.br\r\n';
  const tabela = TabelaIbpt.fromCsv(csv);

  it('lê o CSV (BOM, CRLF, ponto ou vírgula decimal, exceção)', () => {
    assert.equal(tabela.tamanho, 3);
    assert.equal(tabela.buscar('2202.10.00')?.federalNacional, 13.45);
    assert.equal(tabela.buscar('22021000', '01')?.federalNacional, 10);
    assert.equal(tabela.buscar('22021000', '99')?.federalNacional, 13.45);
    assert.throws(() => TabelaIbpt.fromCsv('codigo;ex\n1;2'), /sem as colunas/);
  });

  it('por item: desconto abate a base; origem importada usa a alíquota de importados', () => {
    const t = calcularTributosAproximados(
      nfe([
        { valorDesconto: 10 },
        { ncm: '61091000', icms: { origem: 1, csosn: '102' } },
        { ncm: '99999999' }
      ]).produtos,
      tabela
    );
    // item 1: base 90 → 12,105 + 15,30 ; item 2: base 100 importado → 20 + 12 + 1
    assert.deepEqual(t.porItem[0], { item: 1, federal: 12.11, estadual: 15.3, municipal: 0, total: 27.41 });
    assert.deepEqual(t.porItem[1], { item: 2, federal: 20, estadual: 12, municipal: 1, total: 33 });
    assert.deepEqual(t.itensSemAliquota, [3]);
    assert.equal(t.total, 60.41);
    assert.equal(t.texto, 'Trib aprox R$ 32,11 Federal, R$ 27,30 Estadual e R$ 1,00 Municipal Fonte: IBPT/empresometro.com.br A1B2C3');
  });

  it('aplicar: vTotTrib no item e no total, texto no infCpl, XML válido', async () => {
    const { pfx, password } = generateTestCertificate();
    const cert = await new A1CertificateProvider(pfx, password).load();
    const n = aplicarTributosAproximados({ ...nfe([{}, { ncm: '61091000' }]), informacoesComplementares: 'Pedido 123' }, tabela);
    const xml = new DefaultXmlBuilder().build(n);
    assert.deepEqual(new XsdSchemaValidator({ schemasDir }).validate(new DefaultXmlSigner().sign(xml, cert)).errors, []);
    assert.ok(xml.includes('<vTotTrib>30.45</vTotTrib>') && xml.includes('<vTotTrib>23.00</vTotTrib>'));
    assert.ok(xml.includes('<vTotTrib>53.45</vTotTrib></ICMSTot>'), 'total');
    assert.ok(xml.includes('<infCpl>Pedido 123 Trib aprox R$ 23,45 Federal'));
  });
});
