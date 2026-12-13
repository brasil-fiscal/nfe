import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { XsdSchemaValidator } from '@nfe/infra/schema/XsdSchemaValidator';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { NFeCore } from '@nfe/core/NFeCore';
import { buildInutilizacaoXml, buildCancelamentoXml } from '@nfe/infra/sefaz/evento-soap';
import {
  buildAdmCscNFCe,
  buildConsCad,
  buildConsReciNFe,
  buildConsStatServ,
  parseConsultaCadastro,
  parseRetConsReci,
  protocolarEvento,
  protocolarInutilizacao,
  protocolarNFe
} from '@nfe/infra/sefaz/servicos-soap';
import { getEventoUrl, getSefazUrl, getSvcUrl } from '@nfe/shared/constants/sefaz-urls';
import type { CertificateData } from '@nfe/contracts/CertificateProvider';
import type { SefazTransport } from '@nfe/contracts/SefazTransport';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { DetalheEvento } from '@nfe/infra/sefaz/eventos';
import { generateTestCertificate } from '../../helpers/generate-test-certificate';

const schemasDir = resolve(__dirname, '..', '..', '..', 'schemas');
const NS = 'http://www.portalfiscal.inf.br/nfe';
const CNPJ = '11222333000181';
const CH55 = '51261211222333000181550010000000011000000010';
const CH65 = '51261211222333000181650010000000011000000015';
const CH55_SVC_RS = '51261211222333000181550010000000017000000016';
const PROT = '151260000000001';

function nfe(over: Partial<NFeProps['identificacao']> = {}): NFeProps {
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
      dataEmissao: new Date('2026-12-12T10:00:00'),
      ...over
    },
    emitente: {
      cnpj: CNPJ,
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
    produtos: [
      {
        numero: 1,
        codigo: 'P1',
        descricao: 'Produto Teste',
        ncm: '61091000',
        cfop: '5102',
        unidade: 'UN',
        quantidade: 1,
        valorUnitario: 100,
        valorTotal: 100,
        icms: { origem: 0, csosn: '102' },
        pis: { cst: '49', baseCalculo: 0, aliquota: 0, valor: 0 },
        cofins: { cst: '49', baseCalculo: 0, aliquota: 0, valor: 0 }
      }
    ],
    transporte: { modalidadeFrete: 9 },
    pagamento: { pagamentos: [{ formaPagamento: '01', valor: 100 }] }
  };
}

const soap = (body: string): string =>
  `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body>${body}</soap:Body></soap:Envelope>`;

const retEvento = (ch: string, tp: string, cStat = '135', seq = '1'): string =>
  `<retEvento versao="1.00" xmlns="${NS}"><infEvento><tpAmb>2</tpAmb><verAplic>SVRS2026</verAplic>` +
  `<cOrgao>91</cOrgao><cStat>${cStat}</cStat><xMotivo>Evento registrado e vinculado a NF-e</xMotivo>` +
  `<chNFe>${ch}</chNFe><tpEvento>${tp}</tpEvento><xEvento>Evento</xEvento><nSeqEvento>${seq}</nSeqEvento>` +
  `<dhRegEvento>2026-12-12T10:00:01-03:00</dhRegEvento>${cStat === '135' ? `<nProt>${PROT}</nProt>` : ''}</infEvento></retEvento>`;

const protNFe = (ch: string, cStat = '100'): string =>
  `<protNFe versao="4.00"><infProt><tpAmb>2</tpAmb><verAplic>MT2026</verAplic><chNFe>${ch}</chNFe>` +
  `<dhRecbto>2026-12-12T10:00:01-03:00</dhRecbto><nProt>${PROT}</nProt>` +
  `<digVal>qUqP5cyxm6YcTAhz05Hph5gvu9M=</digVal><cStat>${cStat}</cStat>` +
  '<xMotivo>Autorizado o uso da NF-e</xMotivo></infProt></protNFe>';

type Enviado = { url: string; xml: string; soapAction: string };

describe('Serviços da SEFAZ — XML contra o XSD', () => {
  const v = new XsdSchemaValidator({ schemasDir });
  const signer = new DefaultXmlSigner();
  let cert: CertificateData;
  before(async () => {
    const { pfx, password } = generateTestCertificate();
    cert = await new A1CertificateProvider(pfx, password).load();
  });

  it('consStatServ, ConsCad (CNPJ, IE, CPF) e consReciNFe', () => {
    assert.deepEqual(v.validate(buildConsStatServ('2', '51'), 'consultaStatus').errors, []);
    for (const f of [{ cnpj: CNPJ }, { ie: '131234567' }, { cpf: '52998224725' }]) {
      assert.deepEqual(v.validate(buildConsCad('MT', f), 'consultaCadastro').errors, []);
    }
    assert.deepEqual(v.validate(buildConsReciNFe('2', '510000012345678'), 'consultaRecibo').errors, []);
  });

  it('inutilização de NFC-e (mod 65) e ProcInutNFe', () => {
    const inut = signer.sign(
      buildInutilizacaoXml(CNPJ, '51', '2', '26', '1', '10', '12', 'Falha no sistema de numeracao', '65'),
      cert
    );
    assert.ok(inut.includes('<mod>65</mod>') && inut.includes(`Id="ID5126${CNPJ}65001000000010000000012"`));
    assert.deepEqual(v.validate(inut, 'inutilizacao').errors, []);
    const ret =
      `<retInutNFe versao="4.00" xmlns="${NS}"><infInut><tpAmb>2</tpAmb><verAplic>MT</verAplic><cStat>102</cStat>` +
      `<xMotivo>Inutilizacao de numero homologado</xMotivo><cUF>51</cUF><ano>26</ano><CNPJ>${CNPJ}</CNPJ><mod>65</mod>` +
      `<serie>1</serie><nNFIni>10</nNFIni><nNFFin>12</nNFFin><dhRecbto>2026-12-12T10:00:00-03:00</dhRecbto>` +
      `<nProt>${PROT}</nProt></infInut></retInutNFe>`;
    assert.deepEqual(v.validate(protocolarInutilizacao(inut, ret), 'procInutNFe').errors, []);
  });

  it('procEventoNFe (cancelamento assinado + retEvento)', () => {
    const ev = signer.sign(
      buildCancelamentoXml(CH55, CNPJ, '51', '2', PROT, 'Cancelamento por erro de digitacao', '2026-12-12T10:00:00-03:00'),
      cert
    );
    assert.deepEqual(v.validate(protocolarEvento(ev, soap(retEvento(CH55, '110111'))), 'procEvento').errors, []);
  });

  it('nfeProc (NF-e assinada + protNFe)', () => {
    const assinada = signer.sign(new DefaultXmlBuilder().build(nfe()), cert);
    const ch = /Id="NFe(\d{44})"/.exec(assinada)![1];
    const proc = protocolarNFe(assinada, protNFe(ch));
    assert.deepEqual(v.validate(proc, 'procNFe').errors, []);
  });

  it('admCscNFCe: revogar leva dadosCsc; sem dados, erro', () => {
    assert.ok(
      buildAdmCscNFCe('2', 3, '11222333', { idCsc: '000001', csc: 'ABC' }).includes(
        '<indOp>3</indOp><raizCNPJ>11222333</raizCNPJ><dadosCsc><idCsc>000001</idCsc><codigoCsc>ABC</codigoCsc></dadosCsc>'
      )
    );
    assert.throws(() => buildAdmCscNFCe('2', 3, '11222333'), /revogar/);
  });
});

describe('URLs: NFC-e pelo autorizador da NFC-e e contingência SVC', () => {
  it('NFC-e de BA, PE e MA (SVRS na NFC-e) transmite e cancela na SVRS', () => {
    for (const uf of ['BA', 'PE', 'MA']) {
      assert.equal(getSefazUrl(uf, 'producao', 'NFCeAutorizacao'), 'https://nfce.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx');
      assert.ok(getEventoUrl(uf, 'producao', '65').startsWith('https://nfce.svrs.rs.gov.br/ws/recepcaoevento'));
    }
    assert.ok(getSefazUrl('BA', 'producao', 'NFeAutorizacao').includes('sefaz.ba.gov.br'));
  });

  it('evento de NFC-e das UFs da SVRS vai para o host de NFC-e', () => {
    assert.equal(getEventoUrl('CE', 'homologacao', '65'), 'https://nfce-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx');
    assert.equal(getEventoUrl('CE', 'homologacao', '55'), 'https://nfe-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx');
  });

  it('status, inutilização e recibo de NFC-e em host próprio; GO divide o host com a NF-e', () => {
    assert.equal(getSefazUrl('MT', 'producao', 'NFCeStatusServico'), 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeStatusServico4');
    assert.equal(getSefazUrl('MT', 'producao', 'NFCeInutilizacao'), 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeInutilizacao4');
    assert.equal(getSefazUrl('SP', 'producao', 'NFCeRetAutorizacao'), 'https://nfce.fazenda.sp.gov.br/ws/NFeRetAutorizacao4.asmx');
    assert.equal(getSefazUrl('GO', 'producao', 'NFCeStatusServico'), getSefazUrl('GO', 'producao', 'NFeStatusServico'));
  });

  it('SVC: SVC-RS para MT, BA, PR...; SVC-AN para SP, MG, RS...', () => {
    for (const uf of ['AM', 'BA', 'GO', 'MA', 'MS', 'MT', 'PE', 'PR']) {
      assert.ok(getSvcUrl(uf, 'producao', 'NFeAutorizacao').includes('svrs.rs.gov.br'), uf);
    }
    for (const uf of ['SP', 'MG', 'RS', 'CE', 'RJ']) {
      assert.ok(getSvcUrl(uf, 'producao', 'NFeAutorizacao').includes('sefazvirtual.fazenda.gov.br'), uf);
    }
  });

  it('consulta cadastro e CSC: só onde há webservice', () => {
    assert.ok(getSefazUrl('MT', 'producao', 'NFeConsultaCadastro').includes('CadConsultaCadastro4'));
    assert.throws(() => getSefazUrl('AM', 'producao', 'NFeConsultaCadastro'), /nao configurado/);
    assert.ok(getSefazUrl('AM', 'producao', 'NFCeCsc').endsWith('/CscNFCe'));
    assert.throws(() => getSefazUrl('MT', 'producao', 'NFCeCsc'), /nao configurado/);
  });
});

describe('NFeCore — serviços', () => {
  let cert: CertificateData;
  before(async () => {
    const { pfx, password } = generateTestCertificate();
    cert = await new A1CertificateProvider(pfx, password).load();
  });

  function core(
    responder: (req: Enviado) => string,
    extra: { uf?: string; sincrono?: boolean; assinar?: boolean } = {}
  ): { core: NFeCore; enviados: Enviado[] } {
    const enviados: Enviado[] = [];
    const transport: SefazTransport = {
      send: async (req) => {
        const e = { url: req.url, xml: req.xml, soapAction: req.soapAction };
        enviados.push(e);
        return { xml: soap(responder(e)) } as Awaited<ReturnType<SefazTransport['send']>>;
      }
    };
    const c = NFeCore.create({
      pfx: Buffer.from('x'),
      senha: 'x',
      ambiente: 'homologacao',
      uf: extra.uf ?? 'MT',
      transport,
      certificate: { load: async () => cert },
      ...(extra.assinar ? {} : { xmlSigner: { sign: (x: string): string => x } }),
      sincrono: extra.sincrono
    });
    return { core: c, enviados };
  }

  it('statusServico: NF-e, NFC-e e SVC', async () => {
    const ret = '<retConsStatServ versao="4.00"><tpAmb>2</tpAmb><cStat>107</cStat><xMotivo>Servico em Operacao</xMotivo><cUF>51</cUF><dhRecbto>2026-12-12T10:00:00-03:00</dhRecbto><tMed>1</tMed></retConsStatServ>';
    const { core: c, enviados } = core(() => ret);
    const r = await c.statusServico();
    assert.equal(r.emOperacao, true);
    assert.equal(r.tempoMedio, 1);
    await c.statusServico({ modelo: '65' });
    await c.statusServico({ svc: true });
    assert.ok(enviados[0].url.includes('homologacao.sefaz.mt.gov.br/nfews'));
    assert.ok(enviados[1].url.includes('/nfcews/'));
    assert.ok(enviados[2].url.includes('nfe-homologacao.svrs.rs.gov.br'));
    assert.ok(enviados[0].xml.includes('<consStatServ versao="4.00"') && enviados[0].xml.includes('<cUF>51</cUF>'));
    assert.equal(enviados[0].soapAction, `${NS}/wsdl/NFeStatusServico4/nfeStatusServicoNF`);
    const parado = core(() => ret.replace('107', '108')).core;
    assert.equal((await parado.statusServico()).emOperacao, false);
  });

  it('consultarCadastro: cabeçalho, método por autorizador, MT com nfeDadosMsg duplo e parse', async () => {
    const ret =
      '<retConsCad versao="2.00"><infCons><verAplic>MT</verAplic><cStat>111</cStat><xMotivo>Consulta cadastro com uma ocorrencia</xMotivo>' +
      `<UF>MT</UF><CNPJ>${CNPJ}</CNPJ><dhCons>2026-12-12T10:00:00-03:00</dhCons><cUF>51</cUF>` +
      `<infCad><IE>131234567</IE><CNPJ>${CNPJ}</CNPJ><UF>MT</UF><cSit>1</cSit><indCredNFe>1</indCredNFe><indCredCTe>4</indCredCTe>` +
      '<xNome>EMPRESA TESTE</xNome><ender><xLgr>RUA A</xLgr><nro>10</nro><xBairro>CENTRO</xBairro><cMun>5103403</cMun><xMun>CUIABA</xMun><CEP>78005000</CEP></ender></infCad>' +
      '</infCons></retConsCad>';
    const { core: c, enviados } = core(() => ret);
    const r = await c.consultarCadastro({ uf: 'MT', cnpj: CNPJ });
    assert.equal(r.contribuintes.length, 1);
    assert.equal(r.contribuintes[0].nome, 'EMPRESA TESTE');
    assert.equal(r.contribuintes[0].endereco?.municipio, 'CUIABA');
    assert.ok(enviados[0].xml.includes('<nfeDadosMsg xmlns="http://www.portalfiscal.inf.br/nfe/wsdl/CadConsultaCadastro4"><nfeDadosMsg><ConsCad'));
    assert.ok(enviados[0].xml.includes('<soap:Header><nfeCabecMsg') && enviados[0].xml.includes('<versaoDados>2.00</versaoDados>'));
    assert.ok(enviados[0].soapAction.endsWith('/consultaCadastro'));
    await c.consultarCadastro({ uf: 'PR', ie: '1234567890' });
    assert.ok(enviados[1].soapAction.endsWith('/consultaCadastro4'));
    assert.ok(!enviados[1].xml.includes('<nfeDadosMsg><ConsCad'));
    await assert.rejects(() => c.consultarCadastro({ uf: 'AM', cnpj: CNPJ }), /nao oferece/);
    const rej = core(() => ret.replace('<cStat>111</cStat>', '<cStat>259</cStat>')).core;
    await assert.rejects(() => rej.consultarCadastro({ uf: 'MT', cnpj: CNPJ }), (e: Error) => e.message.includes('259'));
  });

  it('transmissão assíncrona: indSinc 0, recibo e consultarRecibo com nfeProc', async () => {
    let nfeEnviada = '';
    const { core: c, enviados } = core(
      (req) => {
        if (req.xml.includes('<enviNFe')) {
          nfeEnviada = /<NFe[\s\S]*<\/NFe>/.exec(req.xml)![0];
          return '<retEnviNFe versao="4.00"><cStat>103</cStat><xMotivo>Lote recebido com sucesso</xMotivo><infRec><nRec>510000012345678</nRec><tMed>1</tMed></infRec></retEnviNFe>';
        }
        const ch = /Id="NFe(\d{44})"/.exec(nfeEnviada)![1];
        return `<retConsReciNFe versao="4.00"><tpAmb>2</tpAmb><nRec>510000012345678</nRec><cStat>104</cStat><xMotivo>Lote processado</xMotivo>${protNFe(ch)}</retConsReciNFe>`;
      },
      { sincrono: false, assinar: true }
    );
    const t = await c.transmitir(nfe());
    assert.equal(t.autorizada, false);
    assert.equal(t.recibo, '510000012345678');
    assert.ok(enviados[0].xml.includes('<indSinc>0</indSinc>'));
    assert.ok(t.xmlAssinado?.includes('<Signature'));
    const r = await c.consultarRecibo(t.recibo!, { nfesAssinadas: [t.xmlAssinado!] });
    assert.equal(r.cStat, '104');
    assert.equal(r.protocolos[0].cStat, '100');
    assert.ok(enviados[1].url.includes('NfeRetAutorizacao4'));
    assert.ok(enviados[1].xml.includes('<consReciNFe versao="4.00"'));
    const proc = r.xmlProtocolado[t.chaveAcesso];
    assert.ok(proc, 'nfeProc da autorizada');
    assert.deepEqual(new XsdSchemaValidator({ schemasDir }).validate(proc, 'procNFe').errors, []);
  });

  it('contingência SVC: tpEmis 7 em MT vai ao SVC-RS; tpEmis 6 em MT é erro; NFC-e não usa SVC', async () => {
    const { core: c, enviados } = core(() => '<retEnviNFe><cStat>999</cStat><xMotivo>x</xMotivo></retEnviNFe>');
    const cont = { tipoEmissao: 7, dataHoraContingencia: new Date('2026-12-12T09:00:00'), justificativaContingencia: 'SEFAZ MT fora do ar no momento' };
    await assert.rejects(() => c.transmitir(nfe(cont as Partial<NFeProps['identificacao']>)), /999/);
    assert.ok(enviados[0].url.startsWith('https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao'));
    assert.ok(enviados[0].xml.includes('<tpEmis>7</tpEmis>'));
    await assert.rejects(
      () => c.transmitir(nfe({ ...cont, tipoEmissao: 6 } as Partial<NFeProps['identificacao']>)),
      /SVC-RS na contingencia: informe tipoEmissao 7/
    );
    await assert.rejects(
      () => c.transmitir(nfe({ ...cont, modelo: '65' } as Partial<NFeProps['identificacao']>)),
      /so para NF-e/
    );
  });

  it('consultarProtocolo: NFC-e no host de NFC-e, chave SVC no SVC, denegada volta e nfeProc', async () => {
    const respostas: Record<string, string> = {
      [CH65]: `<retConsSitNFe><cStat>100</cStat><xMotivo>ok</xMotivo>${protNFe(CH65)}</retConsSitNFe>`,
      [CH55_SVC_RS]: `<retConsSitNFe><cStat>100</cStat><xMotivo>ok</xMotivo>${protNFe(CH55_SVC_RS)}</retConsSitNFe>`,
      [CH55]: `<retConsSitNFe><cStat>110</cStat><xMotivo>Uso Denegado</xMotivo>${protNFe(CH55, '110')}</retConsSitNFe>`
    };
    const { core: c, enviados } = core((req) => respostas[/<chNFe>(\d+)</.exec(req.xml)![1]]);
    const a = await c.consultarProtocolo(CH65, `<NFe xmlns="${NS}"><infNFe Id="NFe${CH65}"/></NFe>`);
    assert.ok(enviados[0].url.includes('/nfcews/'));
    assert.ok(a.xmlProtocolado?.includes('<nfeProc') && a.xmlProtocolado.includes('<protNFe'));
    await c.consultarProtocolo(CH55_SVC_RS);
    assert.ok(enviados[1].url.includes('nfe-homologacao.svrs.rs.gov.br'));
    const d = await c.consultarProtocolo(CH55);
    assert.equal(d.codigoStatus, '110');
    assert.ok(d.protNFe?.includes('<cStat>110</cStat>'));
    assert.equal(d.xmlProtocolado, undefined);
  });

  it('inutilizar NFC-e: URL de NFC-e, mod 65 e ProcInutNFe', async () => {
    const ret =
      `<retInutNFe versao="4.00"><infInut><tpAmb>2</tpAmb><verAplic>MT</verAplic><cStat>102</cStat><xMotivo>Homologado</xMotivo>` +
      `<cUF>51</cUF><dhRecbto>2026-12-12T10:00:00-03:00</dhRecbto><nProt>${PROT}</nProt></infInut></retInutNFe>`;
    const { core: c, enviados } = core(() => ret, { assinar: true });
    const r = await c.inutilizar({ cnpj: CNPJ, ano: 2026, serie: 1, numeroInicial: 5, numeroFinal: 5, justificativa: 'Numeracao pulada pelo sistema', modelo: '65' });
    assert.ok(enviados[0].url.includes('/nfcews/services/NfeInutilizacao4'));
    assert.ok(enviados[0].xml.includes('<mod>65</mod>'));
    assert.deepEqual(new XsdSchemaValidator({ schemasDir }).validate(r.xmlProtocolado!, 'procInutNFe').errors, []);
  });

  it('cancelar devolve o procEventoNFe válido no XSD', async () => {
    const { core: c } = core(() => `<retEnvEvento><cStat>128</cStat>${retEvento(CH55, '110111')}</retEnvEvento>`, { assinar: true });
    const r = await c.cancelar({ chaveAcesso: CH55, cnpj: CNPJ, protocolo: PROT, justificativa: 'Cancelamento por erro de digitacao' });
    assert.deepEqual(new XsdSchemaValidator({ schemasDir }).validate(r.xmlProtocolado!, 'procEvento').errors, []);
  });

  it('manifestação em lote: um envEvento, resultado por nota, rejeição não derruba o lote', async () => {
    const CH2 = '35261299888777000166550010000000021000000025';
    const { core: c, enviados } = core(() =>
      `<retEnvEvento><idLote>1</idLote><tpAmb>2</tpAmb><verAplic>AN</verAplic><cOrgao>91</cOrgao><cStat>128</cStat><xMotivo>Lote de evento processado</xMotivo>` +
      retEvento(CH2, '210210', '573') +
      retEvento(CH55, '210210') +
      '</retEnvEvento>'
    );
    const r = await c.manifestar.lote(CNPJ, [
      { chaveAcesso: CH55, tipo: 'ciencia' },
      { chaveAcesso: CH2, tipo: 'ciencia' }
    ]);
    assert.equal(enviados.length, 1);
    assert.equal((enviados[0].xml.match(/<evento /g) ?? []).length, 2);
    assert.ok(enviados[0].url.includes('hom1.nfe.fazenda.gov.br'));
    assert.equal(r.eventos[0].registrado, true);
    assert.equal(r.eventos[0].tpEvento, '210210');
    assert.equal(r.eventos[1].registrado, false);
    assert.equal(r.eventos[1].cStat, '573');
    await assert.rejects(
      () => c.manifestar.lote(CNPJ, Array.from({ length: 21 }, () => ({ chaveAcesso: CH55, tipo: 'ciencia' as const }))),
      /1 a 20/
    );
  });

  it('lote com destinos diferentes é recusado antes do envio', async () => {
    const { core: c, enviados } = core(() => '');
    const montarAn = (): DetalheEvento => ({ tpEvento: '210210', descEvento: 'Ciencia da Operacao', destino: 'AN', corpo: '' });
    await assert.rejects(
      () =>
        c.eventos.lote([
          { chaveAcesso: CH55, autor: CNPJ, montar: montarAn },
          { chaveAcesso: CH55, autor: CNPJ, montar: (): DetalheEvento => ({ ...montarAn(), destino: 'SVRS' }) }
        ]),
      /mesmo autorizador/
    );
    assert.equal(enviados.length, 0);
  });

  it('gerenciarCsc: AM tem webservice; MT não', async () => {
    const { core: c, enviados } = core(
      () => '<retAdmCscNFCe versao="1.00"><tpAmb>2</tpAmb><indOp>1</indOp><cStat>150</cStat><xMotivo>Consulta realizada</xMotivo><dadosCsc><idCsc>000001</idCsc><codigoCsc>ABCDEF</codigoCsc></dadosCsc></retAdmCscNFCe>',
      { uf: 'AM' }
    );
    const r = await c.gerenciarCsc({ cnpj: CNPJ, operacao: 'consultar' });
    assert.deepEqual(r.cscs, [{ idCsc: '000001', csc: 'ABCDEF' }]);
    assert.ok(enviados[0].url.endsWith('/CscNFCe'));
    assert.ok(enviados[0].xml.includes('<raizCNPJ>11222333</raizCNPJ>'));
    assert.equal(enviados[0].soapAction, `${NS}/wsdl/CscNFCe/admCscNFCe`);
    const mt = core(() => '').core;
    await assert.rejects(() => mt.gerenciarCsc({ cnpj: CNPJ, operacao: 'novo' }), /portal da SEFAZ/);
  });
});

describe('parsers', () => {
  it('cadastro com várias ocorrências e recibo em processamento', () => {
    const cad = parseConsultaCadastro(
      '<retConsCad><infCons><cStat>112</cStat><xMotivo>varias</xMotivo><infCad><IE>1</IE><cSit>1</cSit></infCad><infCad><IE>2</IE><cSit>0</cSit></infCad></infCons></retConsCad>'
    );
    assert.deepEqual(cad.contribuintes.map((x) => x.ie), ['1', '2']);
    const rec = parseRetConsReci('<retConsReciNFe><cStat>105</cStat><xMotivo>Lote em processamento</xMotivo><tMed>3</tMed></retConsReciNFe>');
    assert.equal(rec.cStat, '105');
    assert.equal(rec.tempoMedio, 3);
    assert.deepEqual(rec.protocolos, []);
  });
});
