import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { XsdSchemaValidator } from '@nfe/infra/schema/XsdSchemaValidator';
import { TransmitNFeUseCase } from '@nfe/application/use-cases/TransmitNFeUseCase';
import { NFeCore } from '@nfe/core/NFeCore';
import { getSefazUrl } from '@nfe/shared/constants/sefaz-urls';
import { nfeSchema } from '@nfe/domain/schemas/nfe-schema';
import { validarRegrasIbsCbsExclusivo } from '@nfe/domain/rules/contribuinte-exclusivo-ibscbs';
import type { CertificateData, CertificateProvider } from '@nfe/contracts/CertificateProvider';
import type { SefazTransport } from '@nfe/contracts/SefazTransport';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { ProdutoProps } from '@nfe/domain/entities/Produto';
import { generateTestCertificate } from '../helpers/generate-test-certificate';

const schemasDir = resolve(__dirname, '..', '..', 'schemas');
const SVRS_HOMOLOG = 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx';

const produto: ProdutoProps = {
  numero: 1,
  codigo: 'IMOB01',
  descricao: 'Veiculo do ativo imobilizado',
  ncm: '87032310',
  cfop: '5551',
  unidade: 'UN',
  quantidade: 1,
  valorUnitario: 50000,
  valorTotal: 50000,
  pis: { cst: '01', baseCalculo: 50000, aliquota: 0, valor: 0 },
  cofins: { cst: '01', baseCalculo: 50000, aliquota: 0, valor: 0 },
  ibsCbs: { cst: '000', cClassTrib: '000001', ibsUf: { aliquota: 0.1 }, ibsMun: { aliquota: 0 }, cbs: { aliquota: 0.9 } }
};

/** Prestador de serviço (só ISS) vendendo bem do ativo: CNPJ sem IE. */
function nfeSemIe(over: Partial<NFeProps> = {}, prod: Partial<ProdutoProps> = {}): NFeProps {
  return {
    identificacao: {
      naturezaOperacao: 'Venda de ativo imobilizado',
      tipoOperacao: 1,
      destinoOperacao: 1,
      finalidade: 1,
      consumidorFinal: 1,
      presencaComprador: 9,
      uf: 'MT',
      municipio: '5103403',
      serie: 1,
      numero: 1,
      dataEmissao: new Date('2026-12-12T10:00:00')
    },
    emitente: {
      cnpj: '11222333000181',
      razaoSocial: 'Consultoria Exemplo Ltda',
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
      cpf: '52998224725',
      nome: 'Comprador Exemplo',
      indicadorIE: 9,
      endereco: {
        logradouro: 'Av. do CPA',
        numero: '500',
        bairro: 'Centro',
        codigoMunicipio: '5103403',
        municipio: 'Cuiaba',
        uf: 'MT',
        cep: '78050970'
      }
    },
    produtos: [{ ...produto, ...prod }],
    transporte: { modalidadeFrete: 9 },
    pagamento: { pagamentos: [{ formaPagamento: '01', valor: 50000 }] },
    ...over
  };
}

const ICMS = { origem: 0 as const, cst: '00', baseCalculo: 100, aliquota: 17, valor: 17 };

describe('NT 2026.007 — contribuinte exclusivo do IBS/CBS (emitente sem IE)', () => {
  let cert: CertificateData;
  before(async () => {
    const { pfx, password } = generateTestCertificate();
    cert = await new A1CertificateProvider(pfx, password).load();
  });

  it('gera NF-e sem emit/IE e sem ICMS, válida no XSD PL_010i', () => {
    const xml = new DefaultXmlBuilder().build(nfeSemIe());
    assert.ok(!/<emit>[\s\S]*<IE>/.test(xml.split('</emit>')[0]));
    assert.ok(!xml.includes('<ICMS>'));
    assert.ok(xml.includes('<IBSCBS>'));
    const r = new XsdSchemaValidator({ schemasDir }).validate(new DefaultXmlSigner().sign(xml, cert));
    assert.deepEqual(r.errors, []);
  });

  it('regras de validação (C17-42, C18-50, N01-10, UB12-11)', () => {
    const casos: [string, NFeProps][] = [
      ['C17-42', nfeSemIe({ identificacao: { ...nfeSemIe().identificacao, modelo: '65' } })],
      ['C18-50', nfeSemIe({ emitente: { ...nfeSemIe().emitente, inscricaoEstadualST: '123456789' } })],
      ['N01-10', nfeSemIe({}, { icms: ICMS })],
      ['UB12-11', nfeSemIe({}, { ibsCbs: undefined })]
    ];
    for (const [regra, nfe] of casos) {
      const erros = validarRegrasIbsCbsExclusivo(nfe);
      assert.ok(erros.some((e) => e.includes(regra)), `${regra}: ${erros.join(' | ')}`);
      assert.throws(() => new DefaultXmlBuilder().build(nfe), new RegExp(regra));
    }
  });

  it('devolução (finNFe=4) e nota de crédito tipo 03 podem trazer ICMS sem IE', () => {
    const devol = nfeSemIe({ identificacao: { ...nfeSemIe().identificacao, finalidade: 4 } }, { icms: ICMS });
    assert.deepEqual(validarRegrasIbsCbsExclusivo(devol), []);
    const credito = nfeSemIe(
      { identificacao: { ...nfeSemIe().identificacao, tipoNotaCredito: '03' } },
      { icms: ICMS }
    );
    assert.deepEqual(validarRegrasIbsCbsExclusivo(credito), []);
  });

  it('com IE, ICMS (ou ISSQN) continua obrigatório (B25-90)', () => {
    const comIe = nfeSemIe({ emitente: { ...nfeSemIe().emitente, inscricaoEstadual: '131234567' } });
    assert.throws(() => new DefaultXmlBuilder().build(comIe), /B25-90/);
  });

  it('IPI sem ICMS: erro claro (o leiaute só aceita IPI junto do ICMS)', () => {
    const comIpi = nfeSemIe({}, { ipi: { cst: '50', codigoEnquadramento: '999', baseCalculo: 100, aliquota: 5, valor: 5 } } as Partial<ProdutoProps>);
    assert.throws(() => new DefaultXmlBuilder().build(comIpi), /IPI e II exigem o grupo ICMS/);
  });

  it('o schema zod aponta as mesmas regras', () => {
    const r = nfeSchema.safeParse(nfeSemIe({}, { icms: ICMS }));
    assert.equal(r.success, false);
    assert.ok(JSON.stringify(r.error?.issues).includes('N01-10'));
  });

  it('URL: sem IE vai para a SVRS em qualquer UF (C17-11)', () => {
    assert.equal(getSefazUrl('MT', 'homologacao', 'NFeAutorizacao', true), SVRS_HOMOLOG);
    assert.notEqual(getSefazUrl('MT', 'homologacao', 'NFeAutorizacao'), SVRS_HOMOLOG);
  });

  it('emissão: NF-e sem IE é enviada à SVRS mesmo sem a opção no core', async () => {
    const urls: string[] = [];
    const transport: SefazTransport = {
      send: async (req) => {
        urls.push(req.url);
        throw new Error('parar aqui');
      }
    };
    const certificate: CertificateProvider = { load: async () => cert };
    const uc = new TransmitNFeUseCase({
      xmlBuilder: { build: (): string => '<NFe/>' },
      xmlSigner: { sign: (x: string): string => x },
      certificate,
      transport,
      environment: 'homologation',
      uf: 'MT'
    });
    await assert.rejects(() => uc.execute(nfeSemIe()), /parar aqui/);
    const comIe = nfeSemIe({ emitente: { ...nfeSemIe().emitente, inscricaoEstadual: '131234567' } });
    await assert.rejects(() => uc.execute(comIe), /parar aqui/);
    assert.equal(urls[0], SVRS_HOMOLOG);
    assert.notEqual(urls[1], SVRS_HOMOLOG);
  });

  it('core com contribuinteExclusivoIbsCbs: consulta, cancelamento e CC-e na SVRS (1P10-40)', async () => {
    const urls: string[] = [];
    const transport: SefazTransport = {
      send: async (req) => {
        urls.push(req.url);
        throw new Error('parar aqui');
      }
    };
    const core = NFeCore.create({
      pfx: Buffer.from('x'),
      senha: 'x',
      ambiente: 'homologacao',
      uf: 'MT',
      transport,
      certificate: { load: async () => cert },
      xmlSigner: { sign: (x: string) => x },
      contribuinteExclusivoIbsCbs: true
    });
    const chave = '51261211222333000181550010000000011000000010';
    await assert.rejects(() => core.consultarProtocolo(chave), /parar aqui/);
    await assert.rejects(
      () => core.cancelar({ chaveAcesso: chave, cnpj: '11222333000181', protocolo: '151260000000001', justificativa: 'Cancelamento por erro de digitacao' }),
      /parar aqui/
    );
    await assert.rejects(
      () => core.cartaCorrecao({ chaveAcesso: chave, cnpj: '11222333000181', correcao: 'Correcao do endereco do destinatario' }),
      /parar aqui/
    );
    assert.ok(urls.length === 3 && urls.every((u) => u.includes('nfe-homologacao.svrs.rs.gov.br')), urls.join('\n'));
  });
});
