import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { parseNFeXml } from '@nfe/infra/danfe/xml-parser';
import { DanfeGenerator } from '@nfe/infra/danfe/DanfeGenerator';
import { SAMPLE_NFE_XML } from './sample-nfe';
import { SAMPLE_NFE_RTC_XML } from './sample-nfe-rtc';

/** Linhas de texto do PDF (pdfkit grava fontes padrão em hex WinAnsi, em streams deflate). */
function textoDoPdf(pdf: Buffer): string[] {
  const s = pdf.toString('latin1');
  const linhas: string[] = [];
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const ini = m.index + m[0].length;
    let conteudo: string;
    try {
      conteudo = inflateSync(pdf.subarray(ini, s.indexOf('endstream', ini))).toString('latin1');
    } catch {
      continue;
    }
    for (const tj of conteudo.match(/\[[^\]]*\]\s*TJ/g) ?? []) {
      const hex = (tj.match(/<([0-9a-f]+)>/g) ?? []).map((h) => h.slice(1, -1)).join('');
      linhas.push(Buffer.from(hex, 'hex').toString('latin1'));
    }
  }
  return linhas;
}

describe('DANFE — NT 2026.010 (IBS/CBS/IS)', () => {
  const d = parseNFeXml(SAMPLE_NFE_RTC_XML);

  it('emitente: CRT', () => {
    assert.equal(d.emitente.crt, '3');
  });

  it('totais IBS/CBS/IS, incluindo monofasia', () => {
    assert.deepEqual(d.totais.ibsCbs, {
      valorCbs: '14.40',
      valorIbsUf: '1.60',
      valorIbsMun: '0.00',
      valorIs: '25.00',
      monofasico: { valorIbs: '3.00', valorCbs: '7.00', valorIbsRetencao: '0.00', valorCbsRetencao: '0.00' }
    });
    assert.equal(d.totais.valorFcp, '12.34');
    assert.equal(d.totais.bcIcmsMono, undefined); // ausente do XML: não vira 0,00
  });

  it('item com gRed: imprime a alíquota efetiva', () => {
    const i = d.produtos[0].ibsCbs!;
    assert.equal(i.cClassTrib, '200001');
    assert.equal(i.baseCalculo, '1500.00');
    assert.equal(i.aliqIbsUf, '0.04');
    assert.equal(i.aliqCbs, '0.36');
    assert.equal(i.valorCbs, '5.40');
    assert.equal(d.produtos[0].is, undefined);
  });

  it('item sem gRed: alíquota vigente; Imposto Seletivo do item', () => {
    const i = d.produtos[1].ibsCbs!;
    assert.equal(i.aliqIbsUf, '0.10');
    assert.equal(i.aliqCbs, '0.90');
    assert.deepEqual(d.produtos[1].is, {
      baseCalculo: '1000.00',
      aliquota: '2.50',
      quantidade: '5.0000',
      unidade: 'UN',
      aliquotaEspecifica: undefined,
      valor: '25.00'
    });
  });

  it('grupo IS não é confundido com ISSQN', () => {
    const issqn = SAMPLE_NFE_XML.replace(
      '</COFINS>\n</imposto>',
      '</COFINS>\n<ISSQN><vBC>10.00</vBC><vAliq>2.00</vAliq><vISSQN>0.20</vISSQN></ISSQN>\n</imposto>'
    );
    assert.equal(parseNFeXml(issqn).produtos[0].is, undefined);
  });

  it('NF-e sem grupos da reforma: sem bloco IBS/CBS/IS nem linha por item', () => {
    const antiga = parseNFeXml(SAMPLE_NFE_XML);
    assert.equal(antiga.totais.ibsCbs, undefined);
    assert.equal(antiga.produtos[0].ibsCbs, undefined);
  });

  it('PDF: bloco de totais, CRT, campo reservado e linha de tributos do item', async () => {
    const texto = textoDoPdf(await new DanfeGenerator().generate(d));
    assert.ok(texto.includes('TOTAL DO IBS / CBS / IS'));
    assert.ok(texto.includes('VALOR DO IMPOSTO SELETIVO'));
    assert.ok(texto.includes('VALOR DO IBS MONOFASICO'));
    assert.ok(texto.includes('3 - REGIME NORMAL'));
    assert.ok(texto.includes('TIPO DE REGIME DE APURACAO DO IBS E DA CBS'));
    assert.ok(texto.includes('VALOR DO FCP'));
    assert.ok(texto.some((l) => l.startsWith('cClassTrib 200001') && l.includes('CBS 0,36% 5,40')));
    assert.ok(texto.some((l) => l.includes('IS BC 1.000,00 2,50% = 25,00')));
  });

  it('PDF de NF-e antiga: sem os blocos novos, sem FCP zerado', async () => {
    const semCrt = SAMPLE_NFE_XML.replace(/<CRT>\d<\/CRT>/, '');
    const texto = textoDoPdf(await new DanfeGenerator().generate(parseNFeXml(semCrt)));
    assert.ok(!texto.includes('TOTAL DO IBS / CBS / IS'));
    assert.ok(!texto.includes('VALOR DO FCP'));
    assert.ok(!texto.includes('CODIGO DO REGIME TRIBUTARIO'));
    assert.ok(!texto.some((l) => l.startsWith('cClassTrib')));
  });

  it('sem gMono: linha de monofasia suprimida', async () => {
    const semMono = SAMPLE_NFE_RTC_XML.replace(/<gMono>[\s\S]*?<\/gMono>/, '');
    const texto = textoDoPdf(await new DanfeGenerator().generate(parseNFeXml(semMono)));
    assert.ok(texto.includes('TOTAL DO IBS / CBS / IS'));
    assert.ok(!texto.includes('VALOR DO IBS MONOFASICO'));
  });

  it('item monofásico no leiaute anterior (nota antiga): ad rem, sem "%"', async () => {
    const mono = SAMPLE_NFE_RTC_XML.replace(
      /<gIBSCBS>[\s\S]*?<\/gIBSCBS><\/IBSCBS>/,
      '<gIBSCBSMono><gMonoPadrao><qBCMono>10.0000</qBCMono><adRemIBS>0.1234</adRemIBS>' +
        '<adRemCBS>0.5000</adRemCBS><vIBSMono>1.23</vIBSMono><vCBSMono>5.00</vCBSMono></gMonoPadrao>' +
        '<vTotIBSMonoItem>1.23</vTotIBSMonoItem><vTotCBSMonoItem>5.00</vTotCBSMonoItem></gIBSCBSMono></IBSCBS>'
    );
    const dm = parseNFeXml(mono);
    assert.deepEqual(dm.produtos[0].ibsCbsMono?.ibs, {
      modalidade: 'adRem',
      padrao: { base: '10.0000', aliquota: '0.1234', valor: '1.23' },
      retencao: undefined,
      retidoAnteriormente: undefined
    });
    assert.equal(dm.produtos[0].ibsCbsMono?.cbs?.padrao?.aliquota, '0.5000');
    const texto = textoDoPdf(await new DanfeGenerator().generate(dm));
    const linha = texto.find((l) => l.includes('IBS MONOF.'));
    assert.ok(linha, 'linha monofásica no PDF');
    assert.match(linha!, /IBS MONOF\. BC 10,0000 CX x R\$ 0,1234\/CX = 1,23/);
    assert.match(linha!, /CBS MONOF\. BC 10,0000 CX x R\$ 0,5000\/CX = 5,00/);
    assert.ok(!linha!.includes('%'));
  });

  it('item monofásico no leiaute da NT 2025.002 v1.50: IBS ad valorem e CBS ad rem', async () => {
    const mono = SAMPLE_NFE_RTC_XML.replace(
      /<gIBSCBS>[\s\S]*?<\/gIBSCBS><\/IBSCBS>/,
      '<gIBSCBSMono><gIBSMonoAdValorem><gMonoPadrao><vBCMono>1000.00</vBCMono><pAliqMonoUF>0.0500</pAliqMonoUF>' +
        '<vIBSMonoUF>0.50</vIBSMonoUF><pAliqMonoMun>0.0500</pAliqMonoMun><vIBSMonoMun>0.50</vIBSMonoMun>' +
        '<vIBSMono>1.00</vIBSMono></gMonoPadrao><gMonoRet><vIBSMonoRet>0.40</vIBSMonoRet></gMonoRet></gIBSMonoAdValorem>' +
        '<gCBSMonoAdRem><gMonoReten><qBCMonoReten>20.0000</qBCMonoReten><adRemCBSReten>0.3000</adRemCBSReten>' +
        '<vCBSMonoReten>6.00</vCBSMonoReten></gMonoReten></gCBSMonoAdRem>' +
        '<vTotIBSMonoItem>1.00</vTotIBSMonoItem><vTotCBSMonoItem>6.00</vTotCBSMonoItem></gIBSCBSMono></IBSCBS>'
    );
    const dm = parseNFeXml(mono);
    assert.deepEqual(dm.produtos[0].ibsCbsMono?.ibs, {
      modalidade: 'adValorem',
      padrao: { base: '1000.00', aliquotaUf: '0.0500', aliquotaMun: '0.0500', valor: '1.00' },
      retencao: undefined,
      retidoAnteriormente: '0.40'
    });
    assert.deepEqual(dm.produtos[0].ibsCbsMono?.cbs, {
      modalidade: 'adRem',
      padrao: undefined,
      retencao: { base: '20.0000', aliquota: '0.3000', valor: '6.00' },
      retidoAnteriormente: undefined
    });
    const texto = textoDoPdf(await new DanfeGenerator().generate(dm));
    const linha = texto.find((l) => l.includes('IBS MONOF.'))!;
    assert.match(linha, /IBS MONOF\. BC 1\.000,00 UF 0,05% MUN 0,05% = 1,00 ; RETIDO ANT\. 0,40/);
    assert.match(linha, /CBS MONOF\. RETENCAO 20,0000 CX x R\$ 0,3000\/CX = 6,00/);
  });

  it('IS específico (ad rem) junto com ad valorem (v1.10, item 4.5)', async () => {
    const adRem = SAMPLE_NFE_RTC_XML.replace('<pIS>2.50</pIS>', '<pIS>2.50</pIS><adRemIS>1.5000</adRemIS>');
    const di = parseNFeXml(adRem);
    assert.equal(di.produtos[1].is?.aliquotaEspecifica, '1.5000');
    const texto = textoDoPdf(await new DanfeGenerator().generate(di));
    assert.ok(texto.some((l) => l.includes('IS BC 1.000,00 2,50% + 5,0000 UN x R$ 1,5000/UN = 25,00')));
  });

  it('vNFTot informado: é o valor total da nota exibido (v1.10, item 4.11)', async () => {
    const comTot = SAMPLE_NFE_RTC_XML.replace('</IBSCBSTot>', '</IBSCBSTot><vNFTot>2541.00</vNFTot>');
    const dt = parseNFeXml(comTot);
    assert.equal(dt.totais.valorTotalComTributos, '2541.00');
    assert.equal(dt.totais.valorNfe, '2500.00');
    const texto = textoDoPdf(await new DanfeGenerator().generate(dt));
    assert.ok(texto.includes('2.541,00'));
  });

  it('IS de nota anterior ao PL_010i (pISEspec) continua lido', () => {
    const antigo = SAMPLE_NFE_RTC_XML.replace('<pIS>2.50</pIS>', '<pIS>2.50</pIS><pISEspec>0.7500</pISEspec>');
    assert.equal(parseNFeXml(antigo).produtos[1].is?.aliquotaEspecifica, '0.7500');
  });
});
