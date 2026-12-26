import { describe, it } from 'node:test';
import assert from 'node:assert';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { DefaultXmlParser, parseEvento, parseNFe } from '@nfe/infra/xml/DefaultXmlParser';
import { NFe, NFeProps } from '@nfe/domain/entities/NFe';
import { buildCancelamentoXml, buildCartaCorrecaoXml } from '@nfe/infra/sefaz/evento-soap';
import { protocolarEvento, protocolarNFe } from '@nfe/infra/sefaz/servicos-soap';
import { NFeError } from '@nfe/shared/errors/NFeError';

const nfeCompleta: NFeProps = {
  identificacao: {
    naturezaOperacao: 'Venda de mercadoria',
    tipoOperacao: 1,
    destinoOperacao: 2,
    finalidade: 1,
    consumidorFinal: 1,
    presencaComprador: 1,
    uf: 'MT',
    municipio: '5103403',
    serie: 1,
    numero: 1234,
    ambiente: 1,
    modelo: '55',
    tipoImpressao: 1,
    tipoEmissao: 1,
    dataEmissao: new Date('2026-04-28T10:30:00-04:00'),
    dataSaidaEntrada: new Date('2026-04-28T11:00:00-04:00'),
    notasReferenciadas: [
      { tipo: 'nfe', chaveAcesso: '51260411222333000181550010000010001000000012' }
    ]
  },
  emitente: {
    cnpj: '11222333000181',
    razaoSocial: 'Empresa Teste & Cia Ltda',
    nomeFantasia: 'Empresa Teste',
    inscricaoEstadual: '111111111111',
    regimeTributario: 3,
    cnae: '4711302',
    endereco: {
      logradouro: 'Rua Teste',
      numero: '100',
      complemento: 'Sala 2',
      bairro: 'Centro',
      codigoMunicipio: '5103403',
      municipio: 'Cuiaba',
      uf: 'MT',
      cep: '78005000',
      telefone: '6530001111'
    }
  },
  destinatario: {
    cnpj: '22333444000199',
    nome: 'Cliente Destino <Especial> Ltda',
    email: 'fiscal@cliente.com.br',
    indicadorIE: 1,
    inscricaoEstadual: '222222222222',
    endereco: {
      logradouro: 'Av. Paulista',
      numero: '500',
      bairro: 'Bela Vista',
      codigoMunicipio: '3550308',
      municipio: 'Sao Paulo',
      uf: 'SP',
      cep: '01311000'
    }
  },
  produtos: [
    {
      numero: 1,
      codigo: 'PROD001',
      descricao: 'Perfil Aluminio 6m',
      ncm: '76042100',
      cest: '1000100',
      cfop: '6102',
      unidade: 'UN',
      quantidade: 3,
      valorUnitario: 100.5,
      valorTotal: 301.5,
      valorDesconto: 10,
      valorFrete: 15,
      valorSeguro: 2.5,
      outrasDespesas: 4.75,
      ean: 'SEM GTIN',
      pedido: 'PED-900',
      itemPedido: 1,
      icms: {
        origem: 0,
        cst: '00',
        modalidadeBaseCalculo: 3,
        baseCalculo: 313.75,
        aliquota: 12,
        valor: 37.65
      },
      ipi: {
        cst: '50',
        cEnq: '999',
        baseCalculo: 301.5,
        aliquota: 5,
        valor: 15.08
      },
      pis: {
        cst: '01',
        baseCalculo: 301.5,
        aliquota: 1.65,
        valor: 4.97
      },
      cofins: {
        cst: '01',
        baseCalculo: 301.5,
        aliquota: 7.6,
        valor: 22.91
      },
      icmsUfDest: {
        baseCalculo: 313.75,
        aliquotaInterna: 18,
        aliquotaInterestadual: 12,
        percentualPartilha: 100
      },
      informacoesAdicionais: 'Lote especial'
    },
    {
      numero: 2,
      codigo: 'PROD002',
      descricao: 'Fecho Concha Preto',
      ncm: '83024100',
      cfop: '6102',
      unidade: 'PC',
      quantidade: 5,
      valorUnitario: 20,
      valorTotal: 100,
      outrasDespesas: 1.25,
      icms: {
        origem: 0,
        csosn: '102'
      },
      pis: { cst: '49' },
      cofins: { cst: '49' }
    }
  ],
  transporte: {
    modalidadeFrete: 0,
    cnpjTransportadora: '33444555000177',
    nomeTransportadora: 'Transp Rapida Ltda',
    uf: 'MT',
    veiculo: { placa: 'ABC1D23', uf: 'MT', rntc: '12345678' },
    volumes: [
      {
        quantidade: 2,
        especie: 'CAIXA',
        marca: 'GIRO',
        pesoLiquido: 12.5,
        pesoBruto: 14.2,
        lacres: ['LACRE-01', 'LACRE-02']
      }
    ]
  },
  cobranca: {
    fatura: { nFat: 'FAT-1234', vOrig: 430, vDesc: 10, vLiq: 420 },
    duplicatas: [
      { nDup: '001', dVenc: '2026-05-28', vDup: 210 },
      { nDup: '002', dVenc: '2026-06-28', vDup: 210 }
    ]
  },
  pagamento: {
    pagamentos: [
      {
        indicadorPagamento: 1,
        formaPagamento: '03',
        valor: 425,
        tipoIntegracao: 1,
        cnpjCredenciadora: '01027058000191',
        bandeira: '01',
        autorizacao: 'AUT9988'
      }
    ],
    troco: 5
  },
  informacoesFisco: 'Regime especial Art. 10',
  informacoesComplementares: 'Obrigado pela preferencia',
  observacoesContribuinte: [{ campo: 'VENDEDOR', texto: 'CARLOS' }],
  observacoesFisco: [{ campo: 'REGIME', texto: 'PORTARIA 123/2026' }],
  processosReferenciados: [{ numero: 'PROC-7788', origem: 0 }],
  autorizadosXml: [{ cnpj: '44555666000111' }],
  responsavelTecnico: {
    cnpj: '07805905000188',
    contato: 'Suporte',
    email: 'suporte@teste.com.br',
    telefone: '47999999999'
  }
};

describe('DefaultXmlParser', () => {
  const builder = new DefaultXmlBuilder();
  const parser = new DefaultXmlParser();

  it('deve fazer round-trip completo de NFe gerada pelo DefaultXmlBuilder', () => {
    const xml = builder.build(nfeCompleta);
    const parsed = parser.parseNFe(xml);

    assert.strictEqual(parsed.versao, '4.00');
    assert.strictEqual(parsed.chaveAcesso.length, 44);

    // Identificacao
    assert.strictEqual(parsed.nfe.identificacao.naturezaOperacao, 'Venda de mercadoria');
    assert.strictEqual(parsed.nfe.identificacao.uf, 'MT');
    assert.strictEqual(parsed.nfe.identificacao.municipio, '5103403');
    assert.strictEqual(parsed.nfe.identificacao.serie, 1);
    assert.strictEqual(parsed.nfe.identificacao.numero, 1234);
    assert.strictEqual(parsed.nfe.identificacao.modelo, '55');
    assert.strictEqual(parsed.nfe.identificacao.ambiente, 1);
    assert.strictEqual(parsed.nfe.identificacao.notasReferenciadas?.length, 1);
    assert.deepStrictEqual(parsed.nfe.identificacao.notasReferenciadas?.[0], {
      tipo: 'nfe',
      chaveAcesso: '51260411222333000181550010000010001000000012'
    });

    // Emitente e destinatario com unescape de entidades XML
    assert.strictEqual(parsed.nfe.emitente.cnpj, '11222333000181');
    assert.strictEqual(parsed.nfe.emitente.razaoSocial, 'Empresa Teste & Cia Ltda');
    assert.strictEqual(parsed.nfe.emitente.endereco.complemento, 'Sala 2');
    assert.strictEqual(parsed.nfe.destinatario?.cnpj, '22333444000199');
    assert.strictEqual(parsed.nfe.destinatario?.nome, 'Cliente Destino <Especial> Ltda');

    // Produtos (incluindo outrasDespesas / vOutro por item)
    assert.strictEqual(parsed.nfe.produtos.length, 2);
    const p1 = parsed.nfe.produtos[0];
    assert.strictEqual(p1.numero, 1);
    assert.strictEqual(p1.codigo, 'PROD001');
    assert.strictEqual(p1.quantidade, 3);
    assert.strictEqual(p1.valorUnitario, 100.5);
    assert.strictEqual(p1.valorTotal, 301.5);
    assert.strictEqual(p1.valorDesconto, 10);
    assert.strictEqual(p1.valorFrete, 15);
    assert.strictEqual(p1.valorSeguro, 2.5);
    assert.strictEqual(p1.outrasDespesas, 4.75);
    assert.strictEqual(p1.pedido, 'PED-900');
    assert.strictEqual(p1.itemPedido, 1);
    assert.strictEqual(p1.icms?.cst, '00');
    assert.strictEqual(p1.icms?.baseCalculo, 313.75);
    assert.strictEqual(p1.icms?.aliquota, 12);
    assert.strictEqual(p1.icms?.valor, 37.65);
    assert.strictEqual(p1.ipi?.cst, '50');
    assert.strictEqual(p1.ipi?.valor, 15.08);
    assert.strictEqual(p1.pis.cst, '01');
    assert.strictEqual(p1.pis.valor, 4.97);
    assert.strictEqual(p1.cofins.cst, '01');
    assert.strictEqual(p1.cofins.valor, 22.91);
    assert.strictEqual(p1.icmsUfDest?.aliquotaInterna, 18);
    assert.strictEqual(p1.informacoesAdicionais, 'Lote especial');

    const p2 = parsed.nfe.produtos[1];
    assert.strictEqual(p2.outrasDespesas, 1.25);
    assert.strictEqual(p2.icms?.csosn, '102');

    // Totais
    assert.strictEqual(parsed.totais.valorProdutos, 401.5);
    assert.strictEqual(parsed.totais.valorDesconto, 10);
    assert.strictEqual(parsed.totais.outrasDespesas, 6);
    assert.strictEqual(parsed.totais.valorIpi, 15.08);

    // Transporte, cobranca, pagamento
    assert.strictEqual(parsed.nfe.transporte.modalidadeFrete, 0);
    assert.strictEqual(parsed.nfe.transporte.veiculo?.placa, 'ABC1D23');
    assert.deepStrictEqual(parsed.nfe.transporte.volumes?.[0]?.lacres, ['LACRE-01', 'LACRE-02']);
    assert.strictEqual(parsed.nfe.cobranca?.fatura?.nFat, 'FAT-1234');
    assert.strictEqual(parsed.nfe.cobranca?.duplicatas?.length, 2);
    assert.strictEqual(parsed.nfe.pagamento.pagamentos[0]?.autorizacao, 'AUT9988');
    assert.strictEqual(parsed.nfe.pagamento.troco, 5);

    // Informacoes adicionais (infAdFisco, infCpl, obsCont, obsFisco, procRef)
    assert.strictEqual(parsed.nfe.informacoesFisco, 'Regime especial Art. 10');
    assert.strictEqual(parsed.nfe.informacoesComplementares, 'Obrigado pela preferencia');
    assert.deepStrictEqual(parsed.nfe.observacoesContribuinte, [
      { campo: 'VENDEDOR', texto: 'CARLOS' }
    ]);
    assert.deepStrictEqual(parsed.nfe.observacoesFisco, [
      { campo: 'REGIME', texto: 'PORTARIA 123/2026' }
    ]);
    assert.deepStrictEqual(parsed.nfe.processosReferenciados, [{ numero: 'PROC-7788', origem: 0 }]);
    assert.deepStrictEqual(parsed.nfe.autorizadosXml, [{ cnpj: '44555666000111' }]);
    assert.strictEqual(parsed.nfe.responsavelTecnico?.cnpj, '07805905000188');

    // Entidade de dominio instanciavel diretamente a partir do resultado
    const entity = new NFe(parsed.nfe);
    assert.strictEqual(entity.produtos.length, 2);
  });

  it('deve ler nfeProc de NFC-e (modelo 65) sem destinatario com protNFe e infNFeSupl', () => {
    const nfceProps: NFeProps = {
      identificacao: {
        naturezaOperacao: 'VENDA AO CONSUMIDOR',
        tipoOperacao: 1,
        destinoOperacao: 1,
        finalidade: 1,
        consumidorFinal: 1,
        presencaComprador: 1,
        uf: 'CE',
        municipio: '2304400',
        serie: 1,
        numero: 799,
        ambiente: 1,
        modelo: '65',
        tipoImpressao: 4,
        dataEmissao: new Date('2026-12-23T14:22:00-03:00')
      },
      emitente: nfeCompleta.emitente,
      produtos: [nfeCompleta.produtos[1]],
      transporte: { modalidadeFrete: 9 },
      pagamento: { pagamentos: [{ formaPagamento: '17', valor: 101.25 }] }
    };

    const xmlSemSupl = builder.build(nfceProps);
    const xmlComSupl = xmlSemSupl.replace(
      '</NFe>',
      '<infNFeSupl>' +
        '<qrCode><![CDATA[https://nfce.sefaz.ce.gov.br/qrcode?p=123&v=2]]></qrCode>' +
        '<urlChave>https://nfce.sefaz.ce.gov.br/consulta</urlChave>' +
        '</infNFeSupl></NFe>'
    );
    const chave = /Id="NFe(\d{44})"/.exec(xmlComSupl)?.[1] ?? '';
    const protXml =
      '<protNFe versao="4.00">' +
      '<infProt>' +
      '<tpAmb>1</tpAmb>' +
      '<verAplic>SVRS2026</verAplic>' +
      `<chNFe>${chave}</chNFe>` +
      '<dhRecbto>2026-12-23T14:22:05-03:00</dhRecbto>' +
      '<nProt>223260139999999</nProt>' +
      '<digVal>abc123==</digVal>' +
      '<cStat>100</cStat>' +
      '<xMotivo>Autorizado o uso da NF-e</xMotivo>' +
      '</infProt></protNFe>';

    const nfeProcXml = protocolarNFe(xmlComSupl, protXml);
    const parsed = parseNFe(nfeProcXml);

    assert.strictEqual(parsed.chaveAcesso, chave);
    assert.strictEqual(parsed.nfe.identificacao.modelo, '65');
    assert.strictEqual(parsed.nfe.identificacao.uf, 'CE');
    assert.strictEqual(parsed.nfe.destinatario, undefined);
    assert.strictEqual(parsed.protocolo?.codigoStatus, '100');
    assert.strictEqual(parsed.protocolo?.numeroProtocolo, '223260139999999');
    assert.strictEqual(parsed.protocolo?.digestValue, 'abc123==');
    assert.strictEqual(parsed.suplementar?.qrCode, 'https://nfce.sefaz.ce.gov.br/qrcode?p=123&v=2');
    assert.strictEqual(parsed.suplementar?.urlChave, 'https://nfce.sefaz.ce.gov.br/consulta');
  });

  it('deve ler XML com prefixos de namespace', () => {
    const xml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<nfe:nfeProc xmlns:nfe="http://www.portalfiscal.inf.br/nfe" versao="4.00">' +
      '<nfe:NFe><nfe:infNFe versao="4.00" Id="NFe23261204618482000107650010000007991978039050">' +
      '<nfe:ide><nfe:cUF>23</nfe:cUF><nfe:natOp>VENDA</nfe:natOp><nfe:mod>65</nfe:mod>' +
      '<nfe:serie>1</nfe:serie><nfe:nNF>799</nfe:nNF><nfe:dhEmi>2026-12-23T15:00:00-03:00</nfe:dhEmi>' +
      '<nfe:tpNF>1</nfe:tpNF><nfe:idDest>1</nfe:idDest><nfe:cMunFG>2304400</nfe:cMunFG>' +
      '<nfe:finNFe>1</nfe:finNFe><nfe:indFinal>1</nfe:indFinal><nfe:indPres>1</nfe:indPres></nfe:ide>' +
      '<nfe:emit><nfe:CNPJ>04618482000107</nfe:CNPJ><nfe:xNome>EMPRESA CE</nfe:xNome>' +
      '<nfe:enderEmit><nfe:xLgr>RUA A</nfe:xLgr><nfe:nro>1</nfe:nro><nfe:xBairro>CENTRO</nfe:xBairro>' +
      '<nfe:cMun>2304400</nfe:cMun><nfe:xMun>FORTALEZA</nfe:xMun><nfe:UF>CE</nfe:UF><nfe:CEP>60000000</nfe:CEP>' +
      '</nfe:enderEmit><nfe:CRT>3</nfe:CRT></nfe:emit>' +
      '<nfe:det nItem="1"><nfe:prod><nfe:cProd>SKU1</nfe:cProd><nfe:xProd>ITEM A &amp; B</nfe:xProd>' +
      '<nfe:NCM>83024100</nfe:NCM><nfe:CFOP>5102</nfe:CFOP><nfe:uCom>UN</nfe:uCom>' +
      '<nfe:qCom>2.0000</nfe:qCom><nfe:vUnCom>25.00</nfe:vUnCom><nfe:vProd>50.00</nfe:vProd>' +
      '<nfe:vOutro>9.00</nfe:vOutro></nfe:prod><nfe:imposto>' +
      '<nfe:ICMS><nfe:ICMS00><nfe:orig>0</nfe:orig><nfe:CST>00</nfe:CST><nfe:vBC>59.00</nfe:vBC>' +
      '<nfe:pICMS>20.00</nfe:pICMS><nfe:vICMS>11.80</nfe:vICMS></nfe:ICMS00></nfe:ICMS>' +
      '<nfe:PIS><nfe:PISNT><nfe:CST>07</nfe:CST></nfe:PISNT></nfe:PIS>' +
      '<nfe:COFINS><nfe:COFINSNT><nfe:CST>07</nfe:CST></nfe:COFINSNT></nfe:COFINS>' +
      '</nfe:imposto></nfe:det>' +
      '<nfe:total><nfe:ICMSTot><nfe:vProd>50.00</nfe:vProd><nfe:vOutro>9.00</nfe:vOutro>' +
      '<nfe:vNF>59.00</nfe:vNF></nfe:ICMSTot></nfe:total>' +
      '<nfe:transp><nfe:modFrete>9</nfe:modFrete></nfe:transp>' +
      '<nfe:pag><nfe:detPag><nfe:tPag>01</nfe:tPag><nfe:vPag>59.00</nfe:vPag></nfe:detPag></nfe:pag>' +
      '</nfe:infNFe></nfe:NFe></nfe:nfeProc>';

    const parsed = parseNFe(xml);
    assert.strictEqual(parsed.chaveAcesso, '23261204618482000107650010000007991978039050');
    assert.strictEqual(parsed.nfe.produtos[0]?.descricao, 'ITEM A & B');
    assert.strictEqual(parsed.nfe.produtos[0]?.outrasDespesas, 9);
    assert.strictEqual(parsed.totais.valorNota, 59);
  });

  it('deve ler procEventoNFe de cancelamento (110111) com xJust, nProt e retEvento', () => {
    const chave = '23261204618482000107650010000007991978039050';
    const eventoXml = buildCancelamentoXml(
      chave,
      '04618482000107',
      '23',
      '1',
      '223260139939827',
      'Erro de digitacao no caixa',
      '2026-12-23T16:10:00-03:00'
    );
    const retEventoXml =
      '<retEvento versao="1.00">' +
      '<infEvento>' +
      '<tpAmb>1</tpAmb>' +
      '<verAplic>SVRS2026</verAplic>' +
      '<cOrgao>23</cOrgao>' +
      '<cStat>135</cStat>' +
      '<xMotivo>Evento registrado e vinculado a NF-e</xMotivo>' +
      `<chNFe>${chave}</chNFe>` +
      '<tpEvento>110111</tpEvento>' +
      '<xEvento>Cancelamento</xEvento>' +
      '<nSeqEvento>1</nSeqEvento>' +
      '<dhRegEvento>2026-12-23T16:10:02-03:00</dhRegEvento>' +
      '<nProt>223260140000111</nProt>' +
      '</infEvento></retEvento>';

    const procEvento = protocolarEvento(eventoXml, retEventoXml);
    const parsed = parseEvento(procEvento);

    assert.strictEqual(parsed.id, `ID110111${chave}01`);
    assert.strictEqual(parsed.codigoOrgao, '23');
    assert.strictEqual(parsed.ambiente, 1);
    assert.strictEqual(parsed.cnpj, '04618482000107');
    assert.strictEqual(parsed.chaveAcesso, chave);
    assert.strictEqual(parsed.tipoEvento, '110111');
    assert.strictEqual(parsed.sequencia, 1);
    assert.strictEqual(parsed.detalhe.descricao, 'Cancelamento');
    assert.strictEqual(parsed.detalhe.numeroProtocolo, '223260139939827');
    assert.strictEqual(parsed.detalhe.justificativa, 'Erro de digitacao no caixa');
    assert.strictEqual(parsed.retorno?.codigoStatus, '135');
    assert.strictEqual(parsed.retorno?.numeroProtocolo, '223260140000111');
    assert.ok(parsed.retorno?.dataRegistro instanceof Date);
  });

  it('deve ler evento avulso de Carta de Correcao (110110) sem retEvento', () => {
    const chave = '51260411222333000181550010000012341000000015';
    const cceXml = buildCartaCorrecaoXml(
      chave,
      '11222333000181',
      '51',
      '2',
      'Corrige endereco de entrega para Rua B, 200',
      2,
      '2026-04-28T15:00:00-04:00'
    );

    const parsed = parser.parseEvento(cceXml);
    assert.strictEqual(parsed.tipoEvento, '110110');
    assert.strictEqual(parsed.sequencia, 2);
    assert.strictEqual(parsed.detalhe.descricao, 'Carta de Correcao');
    assert.strictEqual(parsed.detalhe.correcao, 'Corrige endereco de entrega para Rua B, 200');
    assert.ok((parsed.detalhe.condicaoUso ?? '').includes('Carta de Correcao'));
    assert.strictEqual(parsed.retorno, undefined);
  });

  it('deve lancar NFeError para XML invalido ou incompleto', () => {
    assert.throws(() => parseNFe(''), NFeError);
    assert.throws(() => parseNFe('<NFe><infNFe></NFe>'), NFeError);
    assert.throws(() => parseNFe('<NFe><infNFe Id="NFe123"><ide/></infNFe></NFe>'), NFeError);
    assert.throws(
      () => parseEvento('<evento><infEvento><chNFe>123</chNFe></infEvento></evento>'),
      NFeError
    );
  });
});
