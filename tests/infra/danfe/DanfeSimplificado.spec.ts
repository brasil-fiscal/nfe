import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GerarDanfeSimplificadoUseCase } from '@nfe/application/use-cases/GerarDanfeSimplificadoUseCase';
import { SAMPLE_NFE_XML } from './sample-nfe';
import { textoDoPdf } from '../../helpers/texto-pdf';

const uc = new GerarDanfeSimplificadoUseCase();
const tamanhoPagina = (pdf: Buffer): number[] => {
  const m = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(pdf.toString('latin1'))!;
  return [Number(m[1]), Number(m[2])];
};

describe('DANFE Simplificado (MOC Anexo II 3.11)', () => {
  it('campos obrigatórios: título, chave, protocolo, emitente, NF-e, destinatário, itens e total', async () => {
    const pdf = await uc.execute(SAMPLE_NFE_XML);
    assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
    const t = textoDoPdf(pdf);
    const tem = (s: string): boolean => t.some((l) => l.includes(s));
    for (const s of ['DANFE SIMPLIFICADO', 'CHAVE DE ACESSO', 'PROTOCOLO DE AUTORIZACAO DE USO', 'EMITENTE', 'DADOS DA NF-E', 'DESTINATARIO / REMETENTE', 'PRODUTOS / SERVICOS', 'VALOR TOTAL DA NOTA']) {
      assert.ok(tem(s), s);
    }
    assert.ok(tem('5124 0412 3456 7800 0195 5500 1000 0000 0112 3456 7890'), 'chave formatada');
    assert.ok(tem('1 - SAIDA') && tem('SERIE 1'));
    assert.ok(!tem('ETIQUETA'));
  });

  it('cabe numa página só (bobina), inclusive com muitos itens e na largura mínima', async () => {
    const paginas = (pdf: Buffer): number => (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
    const item = /<det nItem="1">[\s\S]*?<\/det>/.exec(SAMPLE_NFE_XML)![0];
    const muitos = SAMPLE_NFE_XML.replace(item, Array.from({ length: 30 }, (_, i) => item.replace('nItem="1"', `nItem="${i + 1}"`)).join(''));
    assert.equal(paginas(await uc.execute(SAMPLE_NFE_XML)), 1);
    assert.equal(paginas(await uc.execute(muitos, { larguraMm: 55 })), 1);
    assert.equal(paginas(await uc.execute(SAMPLE_NFE_XML, { formato: 'etiqueta', larguraMm: 55 })), 1);
  });

  it('papel: 80 mm por padrão, largura configurável, mínimo 55 mm', async () => {
    assert.ok(Math.abs(tamanhoPagina(await uc.execute(SAMPLE_NFE_XML))[0] - 226.77) < 0.1);
    assert.ok(Math.abs(tamanhoPagina(await uc.execute(SAMPLE_NFE_XML, { larguraMm: 58 }))[0] - 164.41) < 0.1);
    await assert.rejects(() => uc.execute(SAMPLE_NFE_XML, { larguraMm: 50 }), /55 mm/);
  });

  it('não é admitido em EPEC nem em formulário de segurança', async () => {
    for (const tp of ['4', '5']) {
      await assert.rejects(() => uc.execute(SAMPLE_NFE_XML.replace('<tpEmis>1</tpEmis>', `<tpEmis>${tp}</tpEmis>`)), /nao e admitido/);
    }
  });

  it('exige o XML autorizado (com protocolo)', async () => {
    const semProt = SAMPLE_NFE_XML.replace(/<protNFe[\s\S]*<\/protNFe>/, '');
    await assert.rejects(() => uc.execute(semProt), /sem protocolo/);
  });
});

describe('DANFE Simplificado – Etiqueta (NT 2020.004)', () => {
  it('sem itens, com a IE do destinatário quando existir', async () => {
    const t = textoDoPdf(await uc.execute(SAMPLE_NFE_XML, { formato: 'etiqueta' }));
    const tem = (s: string): boolean => t.some((l) => l.includes(s));
    assert.ok(tem('DANFE SIMPLIFICADO - ETIQUETA'));
    assert.ok(!tem('PRODUTOS / SERVICOS'));
    assert.ok(tem('VALOR TOTAL DA NOTA'));
  });

  it('valor total pode ser suprimido (§ 15-A)', async () => {
    const t = textoDoPdf(await uc.execute(SAMPLE_NFE_XML, { formato: 'etiqueta', ocultarValorTotal: true }));
    assert.ok(!t.some((l) => l.includes('VALOR TOTAL DA NOTA')));
  });

  it('EPEC: exige e imprime o protocolo do evento', async () => {
    const epec = SAMPLE_NFE_XML.replace('<tpEmis>1</tpEmis>', '<tpEmis>4</tpEmis>').replace(/<protNFe[\s\S]*<\/protNFe>/, '');
    await assert.rejects(() => uc.execute(epec, { formato: 'etiqueta' }), /protocoloEpec/);
    const t = textoDoPdf(await uc.execute(epec, { formato: 'etiqueta', protocoloEpec: '891260000000001' }));
    assert.ok(t.some((l) => l.includes('PROTOCOLO DE AUTORIZACAO DO EPEC')));
    assert.ok(t.some((l) => l.includes('891260000000001')));
  });
});
