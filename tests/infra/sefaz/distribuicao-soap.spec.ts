import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import {
  buildDistNSUEnvelope,
  buildConsNSUEnvelope,
  buildConsChNFeEnvelope,
  parseDistribuicaoResponse,
  decompressDocZip
} from '@nfe/infra/sefaz/distribuicao-soap';

describe('distribuicao-soap', () => {
  describe('buildDistNSUEnvelope', () => {
    it('deve gerar envelope SOAP com distNSU', () => {
      const envelope = buildDistNSUEnvelope('12345678000195', '51', '2', '0');

      assert.ok(envelope.includes('<distDFeInt versao="1.01"'));
      assert.ok(envelope.includes('<tpAmb>2</tpAmb>'));
      assert.ok(envelope.includes('<cUFAutor>51</cUFAutor>'));
      assert.ok(envelope.includes('<CNPJ>12345678000195</CNPJ>'));
      assert.ok(envelope.includes('<ultNSU>000000000000000</ultNSU>'));
      assert.ok(envelope.includes('NFeDistribuicaoDFe'));
    });

    it('deve preencher ultNSU com zeros a esquerda', () => {
      const envelope = buildDistNSUEnvelope('12345678000195', '51', '2', '42');
      assert.ok(envelope.includes('<ultNSU>000000000000042</ultNSU>'));
    });

    it('deve manter ultNSU com 15 digitos se ja completo', () => {
      const envelope = buildDistNSUEnvelope('12345678000195', '51', '1', '000000000012345');
      assert.ok(envelope.includes('<ultNSU>000000000012345</ultNSU>'));
    });

    it('deve emitir tag <CPF> quando documento tiver 11 digitos', () => {
      const envelope = buildDistNSUEnvelope('12345678909', '51', '2', '0');
      assert.ok(envelope.includes('<CPF>12345678909</CPF>'));
      assert.ok(!envelope.includes('<CNPJ>'));
    });
  });

  describe('buildConsNSUEnvelope', () => {
    it('deve gerar envelope SOAP com consNSU e preencher NSU com 15 digitos', () => {
      const envelope = buildConsNSUEnvelope('12345678000195', '51', '2', '75');

      assert.ok(envelope.includes('<distDFeInt versao="1.01"'));
      assert.ok(envelope.includes('<CNPJ>12345678000195</CNPJ>'));
      assert.ok(envelope.includes('<consNSU><NSU>000000000000075</NSU></consNSU>'));
    });

    it('deve aceitar CPF em buildConsNSUEnvelope', () => {
      const envelope = buildConsNSUEnvelope('12345678909', '51', '1', '1');
      assert.ok(envelope.includes('<CPF>12345678909</CPF>'));
      assert.ok(envelope.includes('<consNSU><NSU>000000000000001</NSU></consNSU>'));
    });
  });

  describe('buildConsChNFeEnvelope', () => {
    it('deve gerar envelope SOAP com consChNFe', () => {
      const chave = '51240412345678000195550010000000011234567890';
      const envelope = buildConsChNFeEnvelope('12345678000195', '51', '2', chave);

      assert.ok(envelope.includes('<consChNFe>'));
      assert.ok(envelope.includes(`<chNFe>${chave}</chNFe>`));
      assert.ok(envelope.includes('<tpAmb>2</tpAmb>'));
    });
  });

  describe('decompressDocZip', () => {
    it('deve descompactar GZip base64 para XML', () => {
      const xml = '<resNFe><chNFe>123</chNFe></resNFe>';
      const compressed = gzipSync(Buffer.from(xml, 'utf-8'));
      const base64 = compressed.toString('base64');

      const result = decompressDocZip(base64);
      assert.equal(result, xml);
    });
  });

  describe('parseDistribuicaoResponse', () => {
    function makeDocZip(nsu: string, schema: string, xml: string): string {
      const compressed = gzipSync(Buffer.from(xml, 'utf-8'));
      const base64 = compressed.toString('base64');
      return `<docZip NSU="${nsu}" schema="${schema}">${base64}</docZip>`;
    }

    it('deve parsear resposta com documentos (cStat 138)', () => {
      const doc1 = makeDocZip('000000000000001', 'resNFe_v1.01.xsd', '<resNFe>doc1</resNFe>');
      const doc2 = makeDocZip('000000000000002', 'procNFe_v4.00.xsd', '<procNFe>doc2</procNFe>');

      const body = [
        '<retDistDFeInt xmlns="http://www.portalfiscal.inf.br/nfe">',
        '<cStat>138</cStat>',
        '<xMotivo>Documento localizado</xMotivo>',
        '<ultNSU>000000000000002</ultNSU>',
        '<maxNSU>000000000000050</maxNSU>',
        '<loteDistDFeInt>',
        doc1,
        doc2,
        '</loteDistDFeInt>',
        '</retDistDFeInt>'
      ].join('');

      const result = parseDistribuicaoResponse(body);

      assert.equal(result.cStat, '138');
      assert.equal(result.xMotivo, 'Documento localizado');
      assert.equal(result.ultNSU, '000000000000002');
      assert.equal(result.maxNSU, '000000000000050');
      assert.equal(result.documentos.length, 2);
      assert.equal(result.documentos[0].nsu, '000000000000001');
      assert.equal(result.documentos[0].schema, 'resNFe_v1.01.xsd');
      assert.equal(result.documentos[0].xml, '<resNFe>doc1</resNFe>');
      assert.equal(result.documentos[1].nsu, '000000000000002');
      assert.equal(result.documentos[1].xml, '<procNFe>doc2</procNFe>');
    });

    it('deve parsear resposta sem documentos (cStat 137)', () => {
      const body = [
        '<retDistDFeInt>',
        '<cStat>137</cStat>',
        '<xMotivo>Nenhum documento localizado</xMotivo>',
        '<ultNSU>000000000000000</ultNSU>',
        '<maxNSU>000000000000000</maxNSU>',
        '</retDistDFeInt>'
      ].join('');

      const result = parseDistribuicaoResponse(body);

      assert.equal(result.cStat, '137');
      assert.equal(result.documentos.length, 0);
    });

    it('deve lancar erro se resposta sem cStat', () => {
      assert.throws(() => parseDistribuicaoResponse('<retDistDFeInt></retDistDFeInt>'), {
        message: /sem cStat/
      });
    });

    it('deve incluir ultNSU e maxNSU padrao quando ausentes', () => {
      const body = '<retDistDFeInt><cStat>137</cStat></retDistDFeInt>';
      const result = parseDistribuicaoResponse(body);

      assert.equal(result.ultNSU, '000000000000000');
      assert.equal(result.maxNSU, '000000000000000');
    });

    it('deve extrair tpAmb, verAplic, dhResp e parsear resNFe/resEvento automaticamente', () => {
      const resNFeXml = [
        '<resNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">',
        '<chNFe>51240412345678000195550010000000011234567890</chNFe>',
        '<CNPJ>12345678000195</CNPJ>',
        '<xNome>EMPRESA EXEMPLO LTDA</xNome>',
        '<IE>123456789</IE>',
        '<dhEmi>2026-03-10T10:00:00-03:00</dhEmi>',
        '<tpNF>1</tpNF>',
        '<vNF>999.90</vNF>',
        '<dhRecbto>2026-03-10T10:01:00-03:00</dhRecbto>',
        '<nProt>151260000000111</nProt>',
        '<cSitNFe>1</cSitNFe>',
        '</resNFe>'
      ].join('');
      const resEventoXml = [
        '<resEvento xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">',
        '<cOrgao>51</cOrgao>',
        '<CNPJ>12345678000195</CNPJ>',
        '<chNFe>51240412345678000195550010000000011234567890</chNFe>',
        '<dhEvento>2026-03-10T11:00:00-03:00</dhEvento>',
        '<tpEvento>210210</tpEvento>',
        '<nSeqEvento>1</nSeqEvento>',
        '<xEvento>Ciencia da Operacao</xEvento>',
        '<dhRecbto>2026-03-10T11:00:05-03:00</dhRecbto>',
        '<nProt>151260000000222</nProt>',
        '</resEvento>'
      ].join('');

      const b64NFe = gzipSync(Buffer.from(resNFeXml, 'utf-8')).toString('base64');
      const b64Ev = gzipSync(Buffer.from(resEventoXml, 'utf-8')).toString('base64');

      // Testa atributos invertidos (schema antes de NSU), aspas simples e quebra de linha no base64
      const body = [
        '<retDistDFeInt xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">',
        '<tpAmb>1</tpAmb>',
        '<verAplic>1.7.0</verAplic>',
        '<cStat>138</cStat>',
        '<xMotivo>Documento(s) localizado(s)</xMotivo>',
        '<dhResp>2026-03-10T12:00:00-03:00</dhResp>',
        '<ultNSU>000000000000010</ultNSU>',
        '<maxNSU>000000000000010</maxNSU>',
        '<loteDistDFeInt>',
        `<docZip schema='resNFe_v1.01.xsd' NSU='000000000000009'>\n${b64NFe}\n</docZip>`,
        `<docZip schema="resEvento_v1.01.xsd">${b64Ev}</docZip>`,
        '</loteDistDFeInt>',
        '</retDistDFeInt>'
      ].join('');

      const result = parseDistribuicaoResponse(body);

      assert.equal(result.tpAmb, '1');
      assert.equal(result.verAplic, '1.7.0');
      assert.equal(result.dhResp, '2026-03-10T12:00:00-03:00');
      assert.equal(result.documentos.length, 2);

      assert.equal(result.documentos[0].nsu, '000000000000009');
      assert.equal(result.documentos[0].tipo, 'resNFe');
      assert.equal(result.documentos[0].resNFe?.valorTotal, 999.9);
      assert.equal(result.documentos[0].resNFe?.nomeEmitente, 'EMPRESA EXEMPLO LTDA');

      assert.equal(result.documentos[1].nsu, '');
      assert.equal(result.documentos[1].tipo, 'resEvento');
      assert.equal(result.documentos[1].resEvento?.tipoEvento, '210210');
      assert.equal(result.documentos[1].resEvento?.descricao, 'Ciencia da Operacao');
    });

    it('deve preencher erroDescompactacao quando docZip estiver corrompido', () => {
      const body = [
        '<retDistDFeInt>',
        '<cStat>138</cStat>',
        '<xMotivo>Documento localizado</xMotivo>',
        '<loteDistDFeInt>',
        '<docZip NSU="000000000000001" schema="procNFe_v4.00.xsd">NAO_E_GZIP</docZip>',
        '</loteDistDFeInt>',
        '</retDistDFeInt>'
      ].join('');

      const result = parseDistribuicaoResponse(body);
      assert.equal(result.documentos.length, 1);
      assert.equal(result.documentos[0].tipo, 'procNFe');
      assert.ok(result.documentos[0].erroDescompactacao);
    });
  });
});
