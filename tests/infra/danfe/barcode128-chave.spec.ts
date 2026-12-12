import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { encodeChaveAcesso, PATTERNS } from '@nfe/infra/danfe/barcode128';
import type { BarcodeBar } from '@nfe/infra/danfe/barcode128';

/** Le as barras de volta para os valores Code 128 (6 elementos por simbolo; o stop tem 7). */
function decodificar(barras: readonly BarcodeBar[]): number[] {
  const larguras = barras.map((b) => b.width);
  const valores: number[] = [];
  let i = 0;
  while (i < larguras.length) {
    const resto = larguras.slice(i);
    const v = PATTERNS.findIndex(
      (p) => p.length <= resto.length && p.every((w, j) => w === resto[j])
    );
    assert.ok(v >= 0, `simbolo invalido na posicao ${i}`);
    valores.push(v);
    i += PATTERNS[v].length;
  }
  return valores;
}

function checksum(valores: number[]): number {
  return valores.reduce((s, v, i) => s + v * (i === 0 ? 1 : i), 0) % 103;
}

describe('encodeChaveAcesso', () => {
  it('chave so com digitos continua em Code 128C (pares de digitos)', () => {
    const chave = '51260911222333000181570010000001231123456780';
    const v = decodificar(encodeChaveAcesso(chave));
    assert.equal(v[0], 105, 'start C');
    assert.deepEqual(v.slice(1, 23), chave.match(/\d\d/g)!.map(Number));
    assert.equal(v[23], checksum(v.slice(0, 23)));
    assert.equal(v[24], 106, 'stop');
  });

  it('chave com CNPJ alfanumerico sai em Code 128A (um simbolo por caractere)', () => {
    const chave = '51260912ABC34501DE35570010000001231123456780';
    const v = decodificar(encodeChaveAcesso(chave));
    assert.equal(v[0], 103, 'start A');
    assert.deepEqual(
      v.slice(1, 45),
      [...chave].map((c) => c.charCodeAt(0) - 32)
    );
    assert.equal(v[45], checksum(v.slice(0, 45)));
    assert.equal(v[46], 106, 'stop');
  });

  it('caractere fora do Code 128A e recusado', () => {
    assert.throws(() => encodeChaveAcesso('51260912abc34501DE35570010000001231123456780'));
  });
});
