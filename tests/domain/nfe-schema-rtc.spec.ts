import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { emitenteSchema } from '@nfe/domain/schemas/emitente-schema';
import { nfeSchema } from '@nfe/domain/schemas/nfe-schema';

const endereco = {
  logradouro: 'Rua Teste',
  numero: '100',
  bairro: 'Centro',
  codigoMunicipio: '5103403',
  municipio: 'Cuiaba',
  uf: 'MT',
  cep: '78005000'
};

describe('schemas zod — campos das NTs 2026.005 e 2026.006', () => {
  it('emitente preserva regimeIbsCbs (tpRegimeIBSCBS)', () => {
    const e = emitenteSchema.parse({
      cnpj: '11222333000181',
      razaoSocial: 'Empresa',
      inscricaoEstadual: '131234567',
      regimeTributario: 1,
      regimeIbsCbs: 1,
      endereco
    });
    assert.equal(e.regimeIbsCbs, 1);
    assert.throws(() => emitenteSchema.parse({ ...e, regimeIbsCbs: 5 }));
  });

  it('nfeSchema valida e preserva vinculacaoPagamentos (gPgtoVinc)', () => {
    const vinc = nfeSchema.shape.vinculacaoPagamentos;
    const ok = vinc.parse([{ idTransacao: 'B1', meioPagamento: '15', cnpjRecebedor: '11222333000181', cnpjBasePsp: '00000000' }]);
    assert.deepEqual(ok, [{ idTransacao: 'B1', meioPagamento: '15', cnpjRecebedor: '11222333000181', cnpjBasePsp: '00000000' }]);
    assert.throws(() => vinc.parse([{ idTransacao: 'B1', meioPagamento: '1', cnpjRecebedor: '11222333000181', cnpjBasePsp: '00000000' }]));
  });
});
