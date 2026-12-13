import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { XsdSchemaValidator } from '@nfe/infra/schema/XsdSchemaValidator';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { NFeCore } from '@nfe/core/NFeCore';
import * as ev from '@nfe/infra/sefaz/eventos';
import { buildEventoXml, ContextoEvento, DetalheEvento } from '@nfe/infra/sefaz/eventos';
import type { CertificateData } from '@nfe/contracts/CertificateProvider';
import type { SefazTransport } from '@nfe/contracts/SefazTransport';
import { generateTestCertificate } from '../../helpers/generate-test-certificate';

const schemasDir = resolve(__dirname, '..', '..', '..', 'schemas');
const CH55 = '51261211222333000181550010000000011000000010';
const CH65 = '51261211222333000181650010000000011000000015';
const CH65_SP_EPEC = '35261211222333000181650010000000014000000012';
const CH_REF = '51261211222333000181550010000000021000000025';
const CNPJ = '11222333000181';
const PROT = '151260000000001';
const HASH = 'qUqP5cyxm6YcTAhz05Hph5gvu9M=';

const ctx = (chave = CH55): ContextoEvento => ({
  cOrgaoAutor: '51',
  verAplic: 'brasil-fiscal/nfe',
  modelo: chave.substring(20, 22),
  chaveAcesso: chave
});

const estoque = [
  { item: 1, valorIbs: 1.5, valorCbs: 8.8, quantidade: 2, unidade: 'UN' },
  { item: 2, valorIbs: 0, valorCbs: 0.01, quantidade: 0.125, unidade: 'KG' }
];
const credito = [{ item: 1, creditoIbs: 10, creditoCbs: 20.5 }];

/** Eventos com XSD no pacote PL_010i: XML montado + chave. */
function casosComXsd(): [string, DetalheEvento, string][] {
  return [
    ['112110', ev.pagamentoIntegral({}, ctx()), CH55],
    ['112110 destinatário', ev.pagamentoIntegral({ tipoAutor: 2 }, ctx()), CH55],
    ['112120', ev.importacaoZfmNaoConvertida({ itens: estoque }, ctx()), CH55],
    [
      '112130',
      ev.perecimentoFornecedor({ itens: estoque.map((i) => ({ ...i, estornoIbs: 1, estornoCbs: 2 })) }, ctx()),
      CH55
    ],
    ['112140', ev.fornecimentoNaoRealizado({ itens: estoque }, ctx()), CH55],
    ['112150', ev.previsaoEntrega({ dataPrevista: '2027-02-28' }, ctx()), CH55],
    [
      '211110',
      ev.apropriacaoCreditoPresumido(
        {
          itens: [
            { item: 1, baseCalculo: 100, codigo: '01', ibs: { aliquota: 1, valor: 1 }, cbs: { aliquota: 2.5, valor: 2.5 } },
            { item: 3, baseCalculo: 50, codigo: '02', cbs: { aliquota: 1, valor: 0.5 } }
          ]
        },
        ctx()
      ),
      CH55
    ],
    ['211122', ev.creditoCbsDevolucao({ itens: [{ item: 1, creditoCbs: 9.25 }] }, ctx()), CH55],
    ['211124', ev.perecimentoAdquirente({ itens: estoque }, ctx()), CH55],
    ['211128', ev.aceiteDebitoNotaCredito({ aceito: true }, ctx()), CH55],
    ['211130', ev.imobilizacao({ itens: estoque }, ctx()), CH55],
    ['211134', ev.aceiteCreditoNotaDebito({ aceito: false }, ctx()), CH55],
    ['211140', ev.creditoCombustivel({ itens: estoque }, ctx()), CH55],
    ['211150', ev.creditoAtividade({ itens: credito }, ctx()), CH55],
    ['212110', ev.transferenciaCredito({ tributo: 'IBS', aceito: true }, ctx()), CH55],
    ['212120', ev.transferenciaCredito({ tributo: 'CBS', aceito: false }, ctx()), CH55],
    [
      '110001',
      ev.cancelamentoEvento({ tpEventoCancelado: '112120', sequenciaCancelada: 3, protocoloEvento: PROT }, ctx()),
      CH55
    ],
    [
      '110112',
      ev.cancelamentoSubstituicao(
        { protocolo: PROT, justificativa: 'Emitida em duplicidade com outra NFC-e', chaveSubstituta: CH_REF },
        ctx(CH65)
      ),
      CH65
    ],
    [
      '110130',
      ev.comprovanteEntrega(
        {
          dataEntrega: new Date('2026-12-10T15:00:00-03:00'),
          documentoRecebedor: '52998224725',
          nomeRecebedor: 'Recebedor & Filhos',
          local: { latitude: -15.601234, longitude: -56.097891 },
          imagem: Buffer.from('foto do canhoto'),
          dataHash: new Date('2026-12-10T15:00:00-03:00')
        },
        ctx()
      ),
      CH55
    ],
    ['110131', ev.cancelamentoComprovanteEntrega({ protocoloEvento: PROT }, ctx()), CH55],
    [
      '110192',
      ev.insucessoEntrega(
        {
          dataTentativa: new Date('2026-12-10T15:00:00-03:00'),
          tentativa: 2,
          motivo: 4,
          justificativa: 'Portaria fechada no horario comercial',
          hash: HASH
        },
        ctx()
      ),
      CH55
    ],
    ['110193', ev.cancelamentoInsucessoEntrega({ protocoloEvento: PROT }, ctx()), CH55],
    [
      '110140 NF-e',
      ev.epec(
        {
          dataEmissao: new Date('2026-12-10T15:00:00-03:00'),
          tipoOperacao: 1,
          ieEmitente: '131234567',
          destinatario: { uf: 'SP', cnpj: '12ABC34501DE35', inscricaoEstadual: '123456789012' },
          valorTotal: 1000,
          valorIcms: 170,
          valorIcmsSt: 0
        },
        ctx()
      ),
      CH55
    ],
    [
      '110140 NFC-e',
      ev.epec(
        {
          dataEmissao: new Date('2026-12-10T15:00:00-03:00'),
          tipoOperacao: 1,
          ieEmitente: '111222333444',
          destinatario: { uf: 'SP', cpf: '52998224725' },
          valorTotal: 50,
          valorIcms: 9
        },
        ctx(CH65_SP_EPEC)
      ),
      CH65_SP_EPEC
    ],
    ['110150', ev.atorInteressado({ tipoAutor: 1, cnpj: CNPJ, permiteSubcontratados: true }, ctx()), CH55],
    ['110150 sem condição', ev.atorInteressado({ tipoAutor: 2, cpf: '52998224725' }, ctx()), CH55],
    [
      '110750',
      ev.conciliacaoFinanceira(
        {
          pagamentos: [
            {
              indicador: 0,
              forma: '03',
              valor: 100,
              data: '2026-12-10',
              pagador: { cnpj: CNPJ, uf: 'MT', bandeira: '01', autorizacao: 'AUT123' },
              recebedor: { cnpj: CNPJ, uf: 'MT' }
            },
            { forma: '99', descricao: 'Permuta', valor: 1, data: new Date('2026-12-11T12:00:00') }
          ]
        },
        ctx()
      ),
      CH55
    ],
    ['110751', ev.cancelamentoConciliacaoFinanceira({ protocoloEvento: PROT }, ctx()), CH55],
    [
      '111500',
      ev.pedidoProrrogacao({ prazo: 1, protocolo: PROT, itens: [{ item: 1, quantidade: 10 }] }),
      CH55
    ],
    [
      '111501',
      ev.pedidoProrrogacao({ prazo: 2, protocolo: PROT, itens: [{ item: 4, quantidade: 1.5 }] }),
      CH55
    ],
    [
      '111502',
      ev.cancelamentoProrrogacao({ prazo: 1, idPedido: `ID111500${CH55}01`, protocolo: PROT }),
      CH55
    ],
    [
      '111503',
      ev.cancelamentoProrrogacao({ prazo: 2, idPedido: `ID111501${CH55}01`, protocolo: PROT }),
      CH55
    ]
  ];
}

describe('Eventos da NF-e/NFC-e — XML contra o XSD de cada evento', () => {
  const validator = new XsdSchemaValidator({ schemasDir });
  const signer = new DefaultXmlSigner();
  let cert: CertificateData;

  before(async () => {
    const { pfx, password } = generateTestCertificate();
    cert = await new A1CertificateProvider(pfx, password).load();
  });

  function montar(d: DetalheEvento, chave: string, seq = 1): string {
    return buildEventoXml({
      chNFe: chave,
      autor: CNPJ,
      cOrgao: '92',
      tpAmb: '2',
      nSeqEvento: d.nSeqEvento ?? seq,
      dhEvento: '2026-12-12T10:00:00-03:00',
      detalhe: d
    });
  }

  for (const [nome, detalhe, chave] of casosComXsd()) {
    it(`${nome}: parte geral e detEvento válidos`, () => {
      const r = validator.validateEvento(signer.sign(montar(detalhe, chave), cert));
      assert.deepEqual(r.errors, []);
      assert.equal(r.detEventoSemSchema, false, 'o XSD específico não foi usado');
      assert.equal(r.valid, true);
    });
  }

  it('o validador pega erro no detEvento (XSD específico de fato aplicado)', () => {
    const d = ev.previsaoEntrega({ dataPrevista: '2027-02-28' }, ctx());
    const errado = { ...d, corpo: d.corpo.replace('<tpAutor>1</tpAutor>', '<tpAutor>2</tpAutor>') };
    const r = validator.validateEvento(signer.sign(montar(errado, CH55), cert));
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'tpAutor'), JSON.stringify(r.errors));
  });

  it('Id = ID + tpEvento + chave + sequência; 110001 usa a sequência do evento cancelado', () => {
    const d = ev.cancelamentoEvento({ tpEventoCancelado: '211124', sequenciaCancelada: 7, protocoloEvento: PROT }, ctx());
    const xml = montar(d, CH55);
    assert.ok(xml.includes(`Id="ID110001${CH55}07"`));
    assert.ok(xml.includes('<nSeqEvento>7</nSeqEvento>'));
    assert.ok(xml.includes('<tpEventoAut>211124</tpEventoAut>'));
  });

  it('hash do comprovante: base64(sha1(chave + base64(imagem)))', () => {
    assert.equal(ev.hashComprovante(CH55, Buffer.from('foto')).length, 28);
    const a = ev.hashComprovante(CH55, Buffer.from('foto'));
    assert.notEqual(a, ev.hashComprovante(CH_REF, Buffer.from('foto')));
    const esperado = createHash('sha1').update(CH55 + Buffer.from('foto').toString('base64')).digest('base64');
    assert.equal(a, esperado);
  });
});

describe('Eventos da NT 2026.011 sem XSD publicado — leiaute da NT', () => {
  it('112124: indInternalizacao 0 e gTribRegular na ordem da NT', () => {
    const d = ev.bemNaoInternalizado(
      {
        itens: [
          {
            item: 1,
            cst: '000',
            cClassTrib: '000001',
            aliquotaIbsUf: 0.1,
            valorIbsUf: 1,
            aliquotaIbsMun: 0,
            valorIbsMun: 0,
            aliquotaCbs: 0.9,
            valorCbs: 9
          }
        ]
      },
      ctx()
    );
    assert.equal(
      d.corpo,
      '<cOrgaoAutor>51</cOrgaoAutor><tpAutor>1</tpAutor><verAplic>brasil-fiscal/nfe</verAplic>' +
        '<indInternalizacao>0</indInternalizacao><gTribRegular nItem="1"><CSTReg>000</CSTReg>' +
        '<cClassTribReg>000001</cClassTribReg><pAliqEfetRegIBSUF>0.1000</pAliqEfetRegIBSUF>' +
        '<vTribRegIBSUF>1.00</vTribRegIBSUF><pAliqEfetRegIBSMun>0.0000</pAliqEfetRegIBSMun>' +
        '<vTribRegIBSMun>0.00</vTribRegIBSMun><pAliqEfetRegCBS>0.9000</pAliqEfetRegCBS>' +
        '<vTribRegCBS>9.00</vTribRegCBS></gTribRegular>'
    );
    assert.equal(d.destino, 'SVRS');
  });

  it('112160: gRefNFe por chave dentro de cada item', () => {
    const d = ev.pagamentoAntecipado({ itens: [{ item: 2, chavesNFe: [CH_REF, CH55] }] }, ctx());
    assert.ok(
      d.corpo.endsWith(
        `<gPagAntecipado nItem="2"><gRefNFe><refNFe>${CH_REF}</refNFe></gRefNFe>` +
          `<gRefNFe><refNFe>${CH55}</refNFe></gRefNFe></gPagAntecipado>`
      )
    );
  });

  it('211114 / 211118: estorno de crédito presumido (via evento leva idEvento)', () => {
    const itens = [{ item: 1, valorIbs: 1, valorCbs: 2 }];
    const g = '<gCredPresOper nItem="1"><vCredPresIBS>1.00</vCredPresIBS><vCredPresCBS>2.00</vCredPresCBS></gCredPresOper>';
    assert.ok(ev.estornoCreditoPresumidoNota({ itens }, ctx()).corpo.endsWith('</verAplic>' + g));
    const id = `ID211110${CH55}01`;
    const d = ev.estornoCreditoPresumidoEvento({ itens, idEvento: id }, ctx());
    assert.ok(d.corpo.endsWith(`<idEvento>${id}</idEvento>${g}`));
    assert.ok(d.corpo.includes('<tpAutor>2</tpAutor>'));
  });

  it('211144 / 211154 / 211158 / 211190: estornos com idEvento quando a NT pede', () => {
    const id = `ID211140${CH55}01`;
    assert.ok(ev.estornoCreditoCombustivel({ idEvento: id, itens: estoque }, ctx()).corpo.includes(`<idEvento>${id}</idEvento><gConsumoComb nItem="1">`));
    assert.ok(ev.estornoCreditoAtividade({ idEvento: id, itens: credito }, ctx()).corpo.includes(`<idEvento>${id}</idEvento><gCredito nItem="1">`));
    assert.ok(!ev.estornoCreditoAtividadeAutomatico({ itens: credito }, ctx()).corpo.includes('idEvento'));
    assert.equal(ev.estornoCreditoGenerico({ itens: credito }, ctx()).tpEvento, '211190');
  });

  it('211170: gTribIBS com vBC, CST e alíquotas efetivas', () => {
    const d = ev.ibsEntradaAreaIncentivada(
      {
        itens: [
          { item: 1, baseCalculo: 100, cst: '000', cClassTrib: '000001', aliquotaIbsUf: 0.07, valorIbsUf: 0.07, aliquotaIbsMun: 0.03, valorIbsMun: 0.03 }
        ]
      },
      ctx()
    );
    assert.ok(
      d.corpo.includes(
        '<indInternalizacao>0</indInternalizacao><gTribIBS nItem="1"><vBC>100.00</vBC><CST>000</CST>' +
          '<cClassTrib>000001</cClassTrib><pAliqEfetIBSUF>0.0700</pAliqEfetIBSUF><vTribIBSUF>0.07</vTribIBSUF>' +
          '<pAliqEfetIBSMun>0.0300</pAliqEfetIBSMun><vTribIBSMun>0.03</vTribIBSMun></gTribIBS>'
      )
    );
  });

  it('211180: um ente por ocorrência, nOcor sequencial', () => {
    const d = ev.participacaoConsorcio(
      { participacoes: [{ uf: '51', percentual: 40 }, { municipio: '5103403', percentual: 35 }, { uniao: true, percentual: 25 }] },
      ctx()
    );
    assert.ok(
      d.corpo.endsWith(
        '<gPercParticipacao nOcor="1"><cUFEnteGov>51</cUFEnteGov><pParticipacao>40.0000</pParticipacao></gPercParticipacao>' +
          '<gPercParticipacao nOcor="2"><cMunEnteGov>5103403</cMunEnteGov><pParticipacao>35.0000</pParticipacao></gPercParticipacao>' +
          '<gPercParticipacao nOcor="3"><cUniao>91</cUniao><pParticipacao>25.0000</pParticipacao></gPercParticipacao>'
      )
    );
    assert.throws(() => ev.participacaoConsorcio({ participacoes: [{ uf: '51', uniao: true, percentual: 1 }] }, ctx()), /só um ente/);
  });

  it('110300: vinculação de pagamento (NT 2026.006)', () => {
    const d = ev.vinculacaoPagamento(
      { protocolo: PROT, idTransacao: 'PIX&1', meioPagamento: '17', cnpjRecebedor: '11.222.333/0001-81', cnpjBasePsp: '00000000' },
      ctx()
    );
    assert.equal(d.descEvento, 'Vinculação Pagamento');
    assert.ok(
      d.corpo.endsWith(
        `<nProt>${PROT}</nProt><gPgto idTransacao="PIX&amp;1"><tpMeioPgto>17</tpMeioPgto>` +
          '<CNPJReceb>11222333000181</CNPJReceb><CNPJBasePSP>00000000</CNPJBasePSP></gPgto>'
      )
    );
  });
});

describe('Eventos — validações de entrada', () => {
  it('rejeita itens vazios, nItem repetido ou fora de 1..990', () => {
    assert.throws(() => ev.creditoAtividade({ itens: [] }, ctx()), /de 1 a 990/);
    assert.throws(() => ev.creditoAtividade({ itens: [...credito, ...credito] }, ctx()), /duplicado/);
    assert.throws(() => ev.creditoAtividade({ itens: [{ ...credito[0], item: 991 }] }, ctx()), /1 a 990/);
  });

  it('110001 só cancela os eventos da enumeração do XSD', () => {
    assert.throws(
      () => ev.cancelamentoEvento({ tpEventoCancelado: '211128', sequenciaCancelada: 1, protocoloEvento: PROT }, ctx()),
      /não cancela/
    );
  });

  it('cancelamento por substituição só em NFC-e; insucesso motivo 4 exige justificativa', () => {
    assert.throws(
      () => ev.cancelamentoSubstituicao({ protocolo: PROT, justificativa: 'Justificativa valida', chaveSubstituta: CH_REF }, ctx()),
      /modelo 65/
    );
    assert.throws(
      () => ev.insucessoEntrega({ dataTentativa: new Date(), motivo: 4, hash: HASH }, ctx()),
      /motivo 4/
    );
  });

  it('ator interessado: tpAutorizacao sempre presente (AN rejeita sem ele, 827)', () => {
    assert.ok(ev.atorInteressado({ tipoAutor: 1, cpf: '52998224725' }, ctx()).corpo.endsWith('</autXML><tpAutorizacao>0</tpAutorizacao>'));
    assert.ok(ev.atorInteressado({ tipoAutor: 1, cpf: '52998224725', permiteSubcontratados: true }, ctx()).corpo.includes('<tpAutorizacao>1</tpAutorizacao><xCondUso>'));
  });

  it('comprovante sem imagem nem hash: erro claro', () => {
    assert.throws(
      () => ev.comprovanteEntrega({ dataEntrega: new Date(), documentoRecebedor: '123', nomeRecebedor: 'Fulano' }, ctx()),
      /imagem ou o hash/
    );
  });
});

describe('core.eventos — destino, cOrgao e cOrgaoAutor', () => {
  let cert: CertificateData;
  before(async () => {
    const { pfx, password } = generateTestCertificate();
    cert = await new A1CertificateProvider(pfx, password).load();
  });

  type Enviado = { url: string; xml: string; soapAction: string };
  function core(uf = 'MT'): { core: NFeCore; enviados: Enviado[] } {
    const enviados: Enviado[] = [];
    const transport: SefazTransport = {
      send: async (req) => {
        enviados.push({ url: req.url, xml: req.xml, soapAction: req.soapAction });
        const ch = /<chNFe>([^<]+)</.exec(req.xml)?.[1];
        return {
          xml:
            '<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body>' +
            `<retEnvEvento><retEvento versao="1.00"><infEvento><cStat>135</cStat><xMotivo>Evento registrado</xMotivo>` +
            `<chNFe>${ch}</chNFe><nProt>${PROT}</nProt></infEvento></retEvento></retEnvEvento></soap:Body></soap:Envelope>`
        } as Awaited<ReturnType<SefazTransport['send']>>;
      }
    };
    const c = NFeCore.create({
      pfx: Buffer.from('x'),
      senha: 'x',
      ambiente: 'homologacao',
      uf,
      transport,
      certificate: { load: async () => cert },
      xmlSigner: { sign: (x: string) => x }
    });
    return { core: c, enviados };
  }
  const cOrgao = (xml: string): string | undefined => /<cOrgao>(\d+)<\/cOrgao>/.exec(xml)?.[1];

  it('RTC vai para a SVRS com cOrgao 92; cOrgaoAutor vem da UF do core', async () => {
    const { core: c, enviados } = core('GO');
    const r = await c.eventos.previsaoEntrega({ chaveAcesso: CH55, autor: CNPJ, dataPrevista: '2027-01-10' });
    assert.equal(r.cStat, '135');
    assert.ok(r.xml.startsWith('<evento'));
    assert.ok(enviados[0].url.includes('nfe-homologacao.svrs.rs.gov.br'), enviados[0].url);
    assert.equal(cOrgao(enviados[0].xml), '92');
    assert.ok(enviados[0].xml.includes('<cOrgaoAutor>52</cOrgaoAutor>'));
    assert.ok(enviados[0].soapAction.endsWith('/wsdl/NFeRecepcaoEvento4/nfeRecepcaoEvento'));
  });

  it('211122 e o 110001 que o cancela vão para o Ambiente Nacional (cOrgao 91)', async () => {
    const { core: c, enviados } = core();
    await c.eventos.creditoCbsDevolucao({ chaveAcesso: CH55, autor: CNPJ, itens: [{ item: 1, creditoCbs: 1 }] });
    await c.eventos.cancelamentoEvento({
      chaveAcesso: CH55,
      autor: CNPJ,
      tpEventoCancelado: '211122',
      sequenciaCancelada: 1,
      protocoloEvento: PROT
    });
    await c.eventos.cancelamentoEvento({
      chaveAcesso: CH55,
      autor: CNPJ,
      tpEventoCancelado: '211124',
      sequenciaCancelada: 2,
      protocoloEvento: PROT
    });
    assert.ok(enviados[0].url.startsWith('https://hom1.nfe.fazenda.gov.br/NFeRecepcaoEvento4'));
    assert.equal(cOrgao(enviados[0].xml), '91');
    assert.equal(cOrgao(enviados[1].xml), '91');
    assert.equal(cOrgao(enviados[2].xml), '92');
    assert.ok(enviados[2].xml.includes(`Id="ID110001${CH55}02"`));
  });

  it('comprovante de entrega, insucesso e ator interessado: Ambiente Nacional', async () => {
    const { core: c, enviados } = core();
    await c.eventos.atorInteressado({ chaveAcesso: CH55, autor: CNPJ, tipoAutor: 1, cpf: '52998224725' });
    await c.eventos.cancelamentoComprovanteEntrega({ chaveAcesso: CH55, autor: CNPJ, protocoloEvento: PROT });
    assert.ok(enviados.every((e) => cOrgao(e.xml) === '91' && e.url.includes('hom1.nfe.fazenda.gov.br')));
  });

  it('cancelamento por substituição e prorrogação: autorizadora da UF', async () => {
    const { core: c, enviados } = core();
    await c.eventos.cancelamentoSubstituicao({
      chaveAcesso: CH65,
      autor: CNPJ,
      protocolo: PROT,
      justificativa: 'Emitida em duplicidade com outra NFC-e',
      chaveSubstituta: CH_REF
    });
    await c.eventos.pedidoProrrogacao({ chaveAcesso: CH55, autor: CNPJ, prazo: 1, protocolo: PROT, itens: [{ item: 1, quantidade: 1 }] });
    assert.equal(cOrgao(enviados[0].xml), '51');
    assert.equal(cOrgao(enviados[1].xml), '51');
    assert.ok(enviados.every((e) => !e.url.includes('svrs') && !e.url.includes('fazenda.gov.br')), enviados.map((e) => e.url).join());
  });

  it('ECONF: NF-e na SVRS (92); NFC-e no WS da UF', async () => {
    const { core: c, enviados } = core();
    const pagamentos = [{ forma: '01', valor: 1, data: '2026-12-10' }];
    await c.eventos.conciliacaoFinanceira({ chaveAcesso: CH55, autor: CNPJ, pagamentos });
    await c.eventos.conciliacaoFinanceira({ chaveAcesso: CH65, autor: CNPJ, pagamentos });
    assert.ok(enviados[0].url.includes('svrs'));
    assert.equal(cOrgao(enviados[0].xml), '92');
    assert.ok(!enviados[1].url.includes('svrs'));
    assert.equal(cOrgao(enviados[1].xml), '51');
  });

  it('EPEC: NF-e no AN; NFC-e no EPEC de SP com operação RecepcaoEvento; outra UF dá erro', async () => {
    const { core: c, enviados } = core('SP');
    const base = {
      autor: CNPJ,
      dataEmissao: new Date('2026-12-10T15:00:00-03:00'),
      tipoOperacao: 1 as const,
      ieEmitente: '111222333444',
      destinatario: { uf: 'SP', cpf: '52998224725' },
      valorTotal: 10,
      valorIcms: 1
    };
    await c.eventos.epec({ ...base, chaveAcesso: CH55 });
    await c.eventos.epec({ ...base, chaveAcesso: CH65_SP_EPEC });
    assert.equal(cOrgao(enviados[0].xml), '91');
    assert.ok(enviados[1].url.includes('nfce.epec.fazenda.sp.gov.br'));
    assert.equal(cOrgao(enviados[1].xml), '35');
    assert.ok(enviados[1].xml.includes('/wsdl/RecepcaoEvento">'));
    assert.ok(enviados[1].soapAction.endsWith('/wsdl/RecepcaoEvento/nfeRecepcaoEvento'));
    await assert.rejects(() => c.eventos.epec({ ...base, chaveAcesso: CH65 }), /só é autorizado por SP/);
  });

  it('rejeição da SEFAZ vira SefazRejectError', async () => {
    const transport: SefazTransport = {
      send: async () =>
        ({
          xml: '<soap:Envelope><soap:Body><retEvento><infEvento><cStat>1354</cStat><xMotivo>Rejeição: Evento não disponível</xMotivo></infEvento></retEvento></soap:Body></soap:Envelope>'
        }) as Awaited<ReturnType<SefazTransport['send']>>
    };
    const c = NFeCore.create({
      pfx: Buffer.from('x'),
      senha: 'x',
      ambiente: 'homologacao',
      uf: 'MT',
      transport,
      certificate: { load: async () => cert },
      xmlSigner: { sign: (x: string) => x }
    });
    await assert.rejects(
      () => c.eventos.pagamentoIntegral({ chaveAcesso: CH55, autor: CNPJ }),
      (e: Error) => e.message.includes('1354')
    );
  });
});
