import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { XsdSchemaValidator } from '@nfe/infra/schema/XsdSchemaValidator';
import { buildCancelamentoXml, buildCartaCorrecaoXml } from '@nfe/infra/sefaz/evento-soap';
import { emitenteSchema } from '@nfe/domain/schemas/emitente-schema';
import type { CertificateData } from '@nfe/contracts/CertificateProvider';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import { generateTestCertificate } from '../../helpers/generate-test-certificate';

const schemasDir = resolve(__dirname, '..', '..', '..', 'schemas');
const endereco = {
  logradouro: 'Estrada Rural',
  numero: 'SN',
  bairro: 'Zona Rural',
  codigoMunicipio: '5103403',
  municipio: 'Cuiaba',
  uf: 'MT',
  cep: '78005000'
};

function nfeProdutorRural(): NFeProps {
  return {
    identificacao: {
      naturezaOperacao: 'Venda de producao rural',
      tipoOperacao: 1,
      destinoOperacao: 1,
      finalidade: 1,
      consumidorFinal: 0,
      presencaComprador: 1,
      uf: 'MT',
      municipio: '5103403',
      serie: 920,
      numero: 7,
      dataEmissao: new Date('2026-12-14T10:00:00')
    },
    emitente: { cpf: '52998224725', razaoSocial: 'Joao Produtor', inscricaoEstadual: '131234567', regimeTributario: 3, endereco },
    produtos: [
      {
        numero: 1,
        codigo: 'SOJA',
        descricao: 'Soja em graos',
        ncm: '12019000',
        cfop: '5101',
        unidade: 'SC',
        quantidade: 10,
        valorUnitario: 100,
        valorTotal: 1000,
        icms: { origem: 0, cst: '41' },
        pis: { cst: '08' },
        cofins: { cst: '08' }
      }
    ],
    transporte: { modalidadeFrete: 9 },
    pagamento: { pagamentos: [{ formaPagamento: '90', valor: 0 }] }
  } as NFeProps;
}

describe('Emitente pessoa física (CPF)', () => {
  let cert: CertificateData;
  before(async () => {
    const { pfx, password } = generateTestCertificate();
    cert = await new A1CertificateProvider(pfx, password).load();
  });

  it('emit/CPF e chave de acesso com o CPF completado com zeros, válida no XSD', () => {
    const xml = new DefaultXmlBuilder().build(nfeProdutorRural());
    assert.ok(xml.includes('<emit><CPF>52998224725</CPF><xNome>'));
    const chave = xml.match(/Id="NFe(\d{44})"/)![1];
    assert.equal(chave.slice(6, 20), '00052998224725');
    const r = new XsdSchemaValidator({ schemasDir }).validate(new DefaultXmlSigner().sign(xml, cert));
    assert.deepEqual(r.errors, []);
  });

  it('CNPJ e CPF juntos, ou nenhum: erro', () => {
    const n = nfeProdutorRural();
    assert.throws(() => new DefaultXmlBuilder().build({ ...n, emitente: { ...n.emitente, cnpj: '11222333000181' } }), /só um dos dois/);
    assert.throws(() => new DefaultXmlBuilder().build({ ...n, emitente: { ...n.emitente, cpf: undefined } }), /só um dos dois/);
    assert.throws(() => emitenteSchema.parse({ ...n.emitente, cnpj: '11222333000181' }));
  });

  it('eventos de cancelamento e CC-e com autor CPF', () => {
    const ch = '51261200052998224725550010000000071000000017';
    assert.ok(buildCancelamentoXml(ch, '52998224725', '51', '2', '151260000000001', 'Cancelamento por erro', '2026-12-14T10:00:00-04:00').includes('<CPF>52998224725</CPF>'));
    assert.ok(buildCartaCorrecaoXml(ch, '52998224725', '51', '2', 'Correcao do endereco', 1, '2026-12-14T10:00:00-04:00').includes('<CPF>52998224725</CPF>'));
    assert.ok(buildCancelamentoXml(ch, '11222333000181', '51', '2', '151260000000001', 'Cancelamento por erro', '2026-12-14T10:00:00-04:00').includes('<CNPJ>11222333000181</CNPJ>'));
  });
});
