import { describe, it } from 'node:test';
import assert from 'node:assert';
import { produtoSchema } from '@nfe/domain/schemas/produto-schema';

const base = {
  numero: 1, codigo: 'P1', descricao: 'Item', ncm: '61091000', cfop: '5102',
  unidade: 'UN', quantidade: 1, valorUnitario: 10, valorTotal: 10,
  icms: { origem: 0, cst: '00', aliquota: 18, baseCalculo: 10, valor: 1.8 },
  pis: { cst: '01' }, cofins: { cst: '01' },
};

describe('produtoSchema IBS/CBS', () => {
  it('aceita produto sem ibsCbs (retrocompat)', () => {
    assert.doesNotThrow(() => produtoSchema.parse(base));
  });
  it('aceita produto com ibsCbs válido', () => {
    const withIbs = { ...base, ibsCbs: { cst: '000', cClassTrib: '000001', pIBSUF: 0.01, pIBSMun: 0, pCBS: 0.9 } };
    const parsed = produtoSchema.parse(withIbs);
    assert.strictEqual(parsed.ibsCbs.cst, '000');
    assert.strictEqual(parsed.ibsCbs.pCBS, 0.9);
  });
});

describe('produtoSchema — NT 2026.005 / 2026.008', () => {
  it('preserva valor líquido, cAtivSN, ICMS previsto e gTribSN (z.object descartaria chaves desconhecidas)', () => {
    const parsed = produtoSchema.parse({
      ...base,
      valorUnitarioLiquido: 9,
      valorTotalLiquido: 9,
      atividadeSimplesNacional: '01',
      icmsPrevistoPagamentoAntecipado: 1.5,
      ibsCbs: { cst: '000', cClassTrib: '000001', simplesNacional: { cbs: { aliquota: 1, valor: 0.1 } } }
    });
    assert.strictEqual(parsed.valorUnitarioLiquido, 9);
    assert.strictEqual(parsed.valorTotalLiquido, 9);
    assert.strictEqual(parsed.atividadeSimplesNacional, '01');
    assert.strictEqual(parsed.icmsPrevistoPagamentoAntecipado, 1.5);
    assert.strictEqual(parsed.ibsCbs?.simplesNacional?.cbs.valor, 0.1);
  });
});
