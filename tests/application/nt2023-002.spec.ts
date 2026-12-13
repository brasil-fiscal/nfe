import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { NFeCore } from '@nfe/core/NFeCore';
import { descreverCStat } from '@nfe/shared/constants/cstat';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { SefazTransport } from '@nfe/contracts/SefazTransport';

const endereco = {
  logradouro: 'Estrada Rural',
  numero: 'SN',
  bairro: 'Zona Rural',
  codigoMunicipio: '5103403',
  municipio: 'Cuiaba',
  uf: 'MT',
  cep: '78005000'
};

function nfeCpf(serie: number, tipoEmissao?: 1 | 3): NFeProps {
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
      serie,
      numero: 7,
      tipoEmissao,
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
        pis: { cst: '08', baseCalculo: 0, aliquota: 0, valor: 0 },
        cofins: { cst: '08', baseCalculo: 0, aliquota: 0, valor: 0 }
      }
    ],
    transporte: { modalidadeFrete: 9 },
    pagamento: { pagamentos: [{ formaPagamento: '01', valor: 1000 }] }
  } as NFeProps;
}

describe('NT 2023.002 v1.02', () => {
  it('emitente CPF: série fora de 890-899 / 910-969 é recusada (C02a-10, 495)', () => {
    const b = new DefaultXmlBuilder();
    for (const s of [1, 889, 900, 909, 970]) assert.throws(() => b.build(nfeCpf(s)), /C02a-10/, `serie ${s}`);
    for (const s of [890, 899, 910, 920, 969]) assert.doesNotThrow(() => b.build(nfeCpf(s)), `serie ${s}`);
    assert.doesNotThrow(() => b.build(nfeCpf(1, 3)), 'NFF (tpEmis 3) é exceção');
  });

  it('inutilização desativada no AC, na BA e em SP: erro antes do envio', async () => {
    const enviados: string[] = [];
    const transport: SefazTransport = {
      send: async (req): Promise<never> => {
        enviados.push(req.url);
        throw new Error('parar');
      }
    };
    for (const uf of ['AC', 'BA', 'SP']) {
      const core = NFeCore.create({ pfx: Buffer.from('x'), senha: 'x', ambiente: 'homologacao', uf, transport, xmlSigner: { sign: (x: string): string => x }, certificate: { load: async () => ({}) as never } });
      await assert.rejects(
        () => core.inutilizar({ cnpj: '11222333000181', ano: 2026, serie: 1, numeroInicial: 1, numeroFinal: 1, justificativa: 'Numeracao pulada pelo sistema' }),
        /desativada em/
      );
    }
    assert.equal(enviados.length, 0);
    const mt = NFeCore.create({ pfx: Buffer.from('x'), senha: 'x', ambiente: 'homologacao', uf: 'MT', transport, xmlSigner: { sign: (x: string): string => x }, certificate: { load: async () => ({}) as never } });
    await assert.rejects(
      () => mt.inutilizar({ cnpj: '11222333000181', ano: 2026, serie: 1, numeroInicial: 1, numeroFinal: 1, justificativa: 'Numeracao pulada pelo sistema' }),
      /parar/
    );
  });

  it('cStat da regra DA e da NT 2026.007 entram na tabela (coluna "Rej." do MOC)', () => {
    assert.equal(descreverCStat('129')?.mensagem, 'A autorização deve ser solicitada de forma síncrona');
    assert.equal(descreverCStat('764')?.tipo, 'rejeicao');
    assert.equal(descreverCStat('998')?.mensagem, 'Serviço Desativado');
    assert.ok(descreverCStat('156')?.mensagem.includes('contribuinte exclusivo'));
  });

  it('sincrono está marcado como obsoleto no core', () => {
    const src = readFileSync(resolve(__dirname, '..', '..', 'src', 'core', 'NFeCore.ts'), 'utf-8');
    const bloco = src.slice(src.indexOf('readonly qrCodeVersao?: 2 | 3;'), src.indexOf('readonly sincrono?: boolean;'));
    assert.ok(bloco.includes('@deprecated') && bloco.includes('05/04/2027'));
  });
});
