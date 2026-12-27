import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classificarSchemaDFe,
  parseResNFe,
  parseResEvento
} from '@nfe/infra/sefaz/distribuicao-parser';
import { NFeError } from '@nfe/shared/errors/NFeError';

const VALID_CHAVE = '51240412345678000195550010000000011234567890';

const SAMPLE_RES_NFE_CNPJ = [
  '<resNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">',
  `<chNFe>${VALID_CHAVE}</chNFe>`,
  '<CNPJ>12345678000195</CNPJ>',
  '<xNome>FORNECEDOR EXEMPLO &amp; CIA LTDA</xNome>',
  '<IE>123456789</IE>',
  '<dhEmi>2026-03-10T14:30:00-03:00</dhEmi>',
  '<tpNF>1</tpNF>',
  '<vNF>1520.45</vNF>',
  '<digVal>abc123XYZ==</digVal>',
  '<dhRecbto>2026-03-10T14:31:05-03:00</dhRecbto>',
  '<nProt>151260000000123</nProt>',
  '<cSitNFe>1</cSitNFe>',
  '</resNFe>'
].join('');

const SAMPLE_RES_NFE_CPF = [
  '<resNFe xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">',
  `<chNFe>${VALID_CHAVE}</chNFe>`,
  '<CPF>12345678909</CPF>',
  '<xNome>PRODUTOR RURAL EXEMPLO</xNome>',
  '<IE>ISENTO</IE>',
  '<dhEmi>2026-03-11T09:00:00-03:00</dhEmi>',
  '<tpNF>0</tpNF>',
  '<vNF>450.00</vNF>',
  '<dhRecbto>2026-03-11T09:01:00-03:00</dhRecbto>',
  '<nProt>151260000000456</nProt>',
  '<cSitNFe>3</cSitNFe>',
  '</resNFe>'
].join('');

const SAMPLE_RES_EVENTO = [
  '<resEvento xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01">',
  '<cOrgao>51</cOrgao>',
  '<CNPJ>12345678000195</CNPJ>',
  `<chNFe>${VALID_CHAVE}</chNFe>`,
  '<dhEvento>2026-03-10T16:00:00-03:00</dhEvento>',
  '<tpEvento>110111</tpEvento>',
  '<nSeqEvento>1</nSeqEvento>',
  '<xEvento>Cancelamento registrado</xEvento>',
  '<dhRecbto>2026-03-10T16:00:12-03:00</dhRecbto>',
  '<nProt>151260000000999</nProt>',
  '</resEvento>'
].join('');

describe('distribuicao-parser', () => {
  describe('classificarSchemaDFe', () => {
    it('deve classificar todos os schemas oficiais da NT 2014.002', () => {
      assert.equal(classificarSchemaDFe('resNFe_v1.01.xsd'), 'resNFe');
      assert.equal(classificarSchemaDFe('procNFe_v4.00.xsd'), 'procNFe');
      assert.equal(classificarSchemaDFe('resEvento_v1.01.xsd'), 'resEvento');
      assert.equal(classificarSchemaDFe('procEventoNFe_v1.00.xsd'), 'procEventoNFe');
      assert.equal(classificarSchemaDFe('outro_v1.00.xsd'), 'desconhecido');
    });

    it('deve usar fallback pela tag raiz do XML quando schema ausente', () => {
      assert.equal(classificarSchemaDFe('', '<resNFe><chNFe/></resNFe>'), 'resNFe');
      assert.equal(classificarSchemaDFe('', '<nfeProc versao="4.00"></nfeProc>'), 'procNFe');
      assert.equal(classificarSchemaDFe('', '<resEvento></resEvento>'), 'resEvento');
      assert.equal(classificarSchemaDFe('', '<procEventoNFe></procEventoNFe>'), 'procEventoNFe');
    });
  });

  describe('parseResNFe', () => {
    it('deve parsear resNFe completo com emitente CNPJ e desescapar entidades XML', () => {
      const res = parseResNFe(SAMPLE_RES_NFE_CNPJ);

      assert.equal(res.versao, '1.01');
      assert.equal(res.chaveAcesso, VALID_CHAVE);
      assert.equal(res.cnpj, '12345678000195');
      assert.equal(res.cpf, undefined);
      assert.equal(res.nomeEmitente, 'FORNECEDOR EXEMPLO & CIA LTDA');
      assert.equal(res.inscricaoEstadual, '123456789');
      assert.equal(res.tipoOperacao, 1);
      assert.equal(res.valorTotal, 1520.45);
      assert.equal(res.digestValue, 'abc123XYZ==');
      assert.equal(res.protocolo, '151260000000123');
      assert.equal(res.situacao, '1');
      assert.equal(res.dataEmissaoRaw, '2026-03-10T14:30:00-03:00');
      assert.ok(res.dataEmissao instanceof Date);
      assert.equal(res.dataRecebimentoRaw, '2026-03-10T14:31:05-03:00');
      assert.ok(res.dataRecebimento instanceof Date);
    });

    it('deve parsear resNFe com emitente CPF e sem digVal', () => {
      const res = parseResNFe(SAMPLE_RES_NFE_CPF);

      assert.equal(res.cpf, '12345678909');
      assert.equal(res.cnpj, undefined);
      assert.equal(res.nomeEmitente, 'PRODUTOR RURAL EXEMPLO');
      assert.equal(res.tipoOperacao, 0);
      assert.equal(res.valorTotal, 450);
      assert.equal(res.digestValue, undefined);
      assert.equal(res.situacao, '3');
    });

    it('deve lancar NFeError quando nao contem <resNFe> ou faltam campos obrigatorios', () => {
      assert.throws(() => parseResNFe('<outro/>'), NFeError);
      assert.throws(() => parseResNFe('<resNFe><xNome>TESTE</xNome></resNFe>'), NFeError);
      assert.throws(
        () => parseResNFe(SAMPLE_RES_NFE_CNPJ.replace('<CNPJ>12345678000195</CNPJ>', '')),
        { message: /CNPJ.*CPF/ }
      );
      assert.throws(
        () =>
          parseResNFe(SAMPLE_RES_NFE_CNPJ.replace('<cSitNFe>1</cSitNFe>', '<cSitNFe>9</cSitNFe>')),
        { message: /cSitNFe/ }
      );
    });
  });

  describe('parseResEvento', () => {
    it('deve parsear resEvento completo com CNPJ', () => {
      const ev = parseResEvento(SAMPLE_RES_EVENTO);

      assert.equal(ev.versao, '1.01');
      assert.equal(ev.orgao, '51');
      assert.equal(ev.cnpj, '12345678000195');
      assert.equal(ev.cpf, undefined);
      assert.equal(ev.chaveAcesso, VALID_CHAVE);
      assert.equal(ev.tipoEvento, '110111');
      assert.equal(ev.sequencia, 1);
      assert.equal(ev.descricao, 'Cancelamento registrado');
      assert.equal(ev.protocolo, '151260000000999');
      assert.ok(ev.dataEvento instanceof Date);
      assert.ok(ev.dataRecebimento instanceof Date);
    });

    it('deve parsear resEvento com CPF e sequencia > 1', () => {
      const xmlCpf = SAMPLE_RES_EVENTO.replace(
        '<CNPJ>12345678000195</CNPJ>',
        '<CPF>12345678909</CPF>'
      )
        .replace('<tpEvento>110111</tpEvento>', '<tpEvento>110110</tpEvento>')
        .replace('<nSeqEvento>1</nSeqEvento>', '<nSeqEvento>3</nSeqEvento>');

      const ev = parseResEvento(xmlCpf);
      assert.equal(ev.cpf, '12345678909');
      assert.equal(ev.cnpj, undefined);
      assert.equal(ev.tipoEvento, '110110');
      assert.equal(ev.sequencia, 3);
    });

    it('deve lancar NFeError quando XML invalido ou faltam campos obrigatorios', () => {
      assert.throws(() => parseResEvento('<resNFe/>'), NFeError);
      assert.throws(
        () => parseResEvento(SAMPLE_RES_EVENTO.replace('<nProt>151260000000999</nProt>', '')),
        { message: /nProt/ }
      );
    });
  });
});
