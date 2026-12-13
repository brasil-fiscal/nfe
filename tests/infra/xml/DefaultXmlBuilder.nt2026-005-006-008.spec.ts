import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { XsdSchemaValidator } from '@nfe/infra/schema/XsdSchemaValidator';
import type { CertificateData } from '@nfe/contracts/CertificateProvider';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { ProdutoProps } from '@nfe/domain/entities/Produto';
import { generateTestCertificate } from '../../helpers/generate-test-certificate';

const schemasDir = resolve(__dirname, '..', '..', '..', 'schemas');

const produtoBase: ProdutoProps = {
  numero: 1,
  codigo: 'P1',
  descricao: 'Produto Teste',
  ncm: '61091000',
  cfop: '5102',
  unidade: 'UN',
  quantidade: 2,
  valorUnitario: 50,
  valorTotal: 100,
  icms: { origem: 0, csosn: '102' },
  pis: { cst: '49', baseCalculo: 0, aliquota: 0, valor: 0 },
  cofins: { cst: '49', baseCalculo: 0, aliquota: 0, valor: 0 },
  ibsCbs: { cst: '000', cClassTrib: '000001', ibsUf: { aliquota: 0.1 }, ibsMun: { aliquota: 0 }, cbs: { aliquota: 0.9 } }
};

function nfe(prods: Partial<ProdutoProps>[], over: Partial<NFeProps> = {}): NFeProps {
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
      dataEmissao: new Date('2026-12-14T10:00:00')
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
    produtos: prods.map((p, i) => ({ ...produtoBase, numero: i + 1, codigo: `P${i + 1}`, ...p })),
    transporte: { modalidadeFrete: 9 },
    pagamento: { pagamentos: [{ formaPagamento: '01', valor: 100 * prods.length }] },
    ...over
  };
}

describe('NT 2026.005 / 2026.006 / 2026.008 (produção em 14/12/2026)', () => {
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

  describe('NT 2026.008 — valor líquido', () => {
    it('vUnComLiq + vProdLiq após o vProd e vProdLiqTot antes do ICMSTot', () => {
      const xml = validar(
        nfe([
          { valorUnitarioLiquido: 45.5 },
          { valorUnitarioLiquido: 40, valorTotalLiquido: 79.99 }
        ])
      );
      assert.ok(xml.includes('<vProd>100.00</vProd><vUnComLiq>45.5000000000</vUnComLiq><vProdLiq>91.00</vProdLiq>'));
      assert.ok(xml.includes('<vProdLiq>79.99</vProdLiq>'));
      assert.ok(xml.includes('<total><vProdLiqTot>170.99</vProdLiqTot><ICMSTot>'));
    });

    it('sem valor líquido: nada muda', () => {
      const xml = validar(nfe([{}]));
      assert.ok(!xml.includes('vProdLiq'));
    });

    it('vProdLiq sem o unitário: erro claro', () => {
      assert.throws(() => builder.build(nfe([{ valorTotalLiquido: 90 }])), /vUnComLiq/);
    });

    it('ICMS previsto no pagamento antecipado (tpNFDebito 06) substitui o grupo do ICMS', () => {
      const n = nfe([{ icms: undefined, icmsPrevistoPagamentoAntecipado: 12.34 }]);
      const xml = validar({ ...n, identificacao: { ...n.identificacao, tipoNotaDebito: '06' } });
      assert.ok(xml.includes('<ICMS><ICMSPrevistoPagtoAntecip><vICMSPrevisto>12.34</vICMSPrevisto></ICMSPrevistoPagtoAntecip></ICMS>'));
    });

    it('ICMS previsto fora do pagamento antecipado, em NFC-e ou junto com icms: erro', () => {
      assert.throws(() => builder.build(nfe([{ icms: undefined, icmsPrevistoPagamentoAntecipado: 1 }])), /NB01-20/);
      const n = nfe([{ icms: undefined, icmsPrevistoPagamentoAntecipado: 1 }]);
      const nfce = { ...n, identificacao: { ...n.identificacao, modelo: '65' as const, tipoNotaDebito: '06' } };
      assert.throws(() => builder.build(nfce), /NB01-10/);
      const ambos = { ...nfe([{ icmsPrevistoPagamentoAntecipado: 1 }]) };
      const comDebito = { ...ambos, identificacao: { ...ambos.identificacao, tipoNotaDebito: '06' } };
      assert.throws(() => builder.build(comDebito), /não os dois/);
    });
  });

  describe('NT 2026.005 — Simples Nacional', () => {
    it('tpRegimeIBSCBS após o CRT e cAtivSN no item', () => {
      const n = nfe([{ atividadeSimplesNacional: '01' }]);
      const xml = validar({ ...n, emitente: { ...n.emitente, regimeIbsCbs: 1 } });
      assert.ok(xml.includes('<CRT>1</CRT><tpRegimeIBSCBS>1</tpRegimeIBSCBS>'));
      assert.ok(xml.includes('<cAtivSN>01</cAtivSN>'));
    });

    it('gTribSN no item e no total (soma dos itens)', () => {
      const sn = (ibs: number, cbs: number): ProdutoProps['ibsCbs'] => ({
        cst: '000',
        cClassTrib: '000001',
        simplesNacional: { ibs: { aliquota: 0.5, valor: ibs }, cbs: { aliquota: 1.2, valor: cbs } }
      });
      const xml = validar(nfe([{ ibsCbs: sn(0.5, 1.2) }, { ibsCbs: sn(0.25, 0.6) }]));
      assert.ok(
        xml.includes(
          '<gTribSN><gIBSSN><pIBSSN>0.5000</pIBSSN><vIBSSN>0.50</vIBSSN></gIBSSN>' +
            '<gCBSSN><pCBSSN>1.2000</pCBSSN><vCBSSN>1.20</vCBSSN></gCBSSN></gTribSN>'
        )
      );
      assert.ok(xml.includes('<gTribSN><vIBSSN>0.75</vIBSSN><vCBSSN>1.80</vCBSSN></gTribSN></IBSCBSTot>'));
    });

    it('gTribSN só com CBS (excesso de sublimite)', () => {
      const xml = validar(
        nfe([{ ibsCbs: { ...produtoBase.ibsCbs!, simplesNacional: { cbs: { aliquota: 0, valor: 0 } } } }])
      );
      assert.ok(xml.includes('<gTribSN><gCBSSN><pCBSSN>0.0000</pCBSSN>'));
      assert.ok(xml.includes('<gTribSN><vIBSSN>0.00</vIBSSN><vCBSSN>0.00</vCBSSN></gTribSN>'));
    });

    it('nenhum item com gTribSN: total sem gTribSN (regra W59h-20)', () => {
      const xml = validar(nfe([{}]));
      assert.ok(!xml.includes('gTribSN'));
    });
  });

  describe('NT 2026.006 — vinculação com a transação de pagamento', () => {
    it('gPgtoVinc depois do infIntermed, com nPag e idTransacao como atributos', () => {
      const xml = validar(
        nfe([{}], {
          vinculacaoPagamentos: [
            { idTransacao: 'BOLETO-0001', meioPagamento: '15', cnpjRecebedor: '11.222.333/0001-81', cnpjBasePsp: '00000000' },
            { numero: 7, idTransacao: 'PIX&123', meioPagamento: '17', cnpjRecebedor: '12ABC34501DE35', cnpjBasePsp: '12ABC345' }
          ]
        })
      );
      assert.ok(
        xml.includes(
          '<gPgtoVinc><gPgto nPag="1" idTransacao="BOLETO-0001"><tpMeioPgto>15</tpMeioPgto>' +
            '<CNPJReceb>11222333000181</CNPJReceb><CNPJBasePSP>00000000</CNPJBasePSP></gPgto>' +
            '<gPgto nPag="7" idTransacao="PIX&amp;123">'
        )
      );
      assert.ok(xml.indexOf('</pag>') < xml.indexOf('<gPgtoVinc>'));
    });
  });
});
