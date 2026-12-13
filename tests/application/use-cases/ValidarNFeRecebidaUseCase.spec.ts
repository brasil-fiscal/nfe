import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { canonicalize } from '@brasil-fiscal/core';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { verificarAssinatura } from '@nfe/infra/xml/verificar-assinatura';
import { ValidarNFeRecebidaUseCase } from '@nfe/application/use-cases/ValidarNFeRecebidaUseCase';
import { protocolarNFe } from '@nfe/infra/sefaz/servicos-soap';
import { parseConsultaResponse } from '@nfe/infra/sefaz/soap';
import { NFeCore } from '@nfe/core/NFeCore';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import { SefazRejectError as SefazRejectErrorCore } from '@brasil-fiscal/core';
import { descreverCStat, tipoCStat, codigosCStat } from '@nfe/shared/constants/cstat';
import type { ConsultResult } from '@nfe/core/types';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { SefazTransport } from '@nfe/contracts/SefazTransport';
import { generateTestCertificate } from '../../helpers/generate-test-certificate';

const CNPJ = '11222333000181';
const PROT = '151260000000001';

function nota(cnpj = CNPJ): NFeProps {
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
      numero: 7,
      dataEmissao: new Date('2026-12-12T10:00:00')
    },
    emitente: {
      cnpj,
      razaoSocial: 'Fornecedor Teste Ltda',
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

const protNFe = (ch: string, digVal: string, cStat = '100'): string =>
  `<protNFe versao="4.00"><infProt><tpAmb>2</tpAmb><verAplic>MT</verAplic><chNFe>${ch}</chNFe>` +
  `<dhRecbto>2026-12-12T10:00:01-03:00</dhRecbto><nProt>${PROT}</nProt><digVal>${digVal}</digVal>` +
  `<cStat>${cStat}</cStat><xMotivo>Autorizado o uso da NF-e</xMotivo></infProt></protNFe>`;

const digest = (xml: string): string => /<DigestValue>([^<]+)</.exec(xml)![1];
const chave = (xml: string): string => /Id="NFe(\d{44})"/.exec(xml)![1];

describe('verificarAssinatura', () => {
  let assinada: string;
  before(async () => {
    const { pfx, password } = generateTestCertificate({ cn: `FORNECEDOR TESTE LTDA:${CNPJ}` });
    const cert = await new A1CertificateProvider(pfx, password).load();
    assinada = new DefaultXmlSigner().sign(new DefaultXmlBuilder().build(nota()), cert);
  });

  it('assinatura da lib é válida e traz o documento do titular', () => {
    const r = verificarAssinatura(assinada);
    assert.equal(r.valida, true, r.motivo);
    assert.equal(r.certificado?.documento, CNPJ);
    assert.equal(r.digestValue, digest(assinada));
  });

  it('qualquer alteração no infNFe invalida o digest', () => {
    const r = verificarAssinatura(assinada.replace('<vNF>100.00</vNF>', '<vNF>10.00</vNF>'));
    assert.equal(r.valida, false);
    assert.match(r.motivo ?? '', /digest diverge/);
  });

  it('conteúdo alterado com DigestValue recalculado: falha no SignatureValue', () => {
    const alterada = assinada.replace('<vNF>100.00</vNF>', '<vNF>10.00</vNF>');
    const inf = /<infNFe\b[\s\S]*?<\/infNFe>/.exec(alterada)![0]
      .replace('<infNFe ', '<infNFe xmlns="http://www.portalfiscal.inf.br/nfe" ');
    const novoDigest = createHash('sha1').update(canonicalize(inf)).digest('base64');
    const r = verificarAssinatura(alterada.replace(digest(alterada), novoDigest));
    assert.equal(r.valida, false);
    assert.match(r.motivo ?? '', /SignatureValue/);
  });

  it('XML de terceiro com espaço antes de "/>" no SignedInfo continua verificável', () => {
    const comEspaco = assinada.replace(
      /(<(?:CanonicalizationMethod|SignatureMethod|Transform|DigestMethod) Algorithm="[^"]+")\/>/g,
      '$1 />'
    );
    assert.notEqual(comEspaco, assinada);
    assert.equal(verificarAssinatura(comEspaco).valida, true);
  });

  it('sem assinatura ou com Reference para outro Id', () => {
    assert.match(verificarAssinatura(assinada.replace(/<Signature[\s\S]*<\/Signature>/, '')).motivo ?? '', /sem assinatura/);
    const outroId = assinada.replace(/URI="#NFe(\d)/, 'URI="#NFe9');
    assert.match(verificarAssinatura(outroId).motivo ?? '', /referencia/);
  });
});

describe('ValidarNFeRecebidaUseCase', () => {
  let assinada: string;
  let proc: string;
  before(async () => {
    const { pfx, password } = generateTestCertificate({ cn: `FORNECEDOR TESTE LTDA:${CNPJ}` });
    const cert = await new A1CertificateProvider(pfx, password).load();
    assinada = new DefaultXmlSigner().sign(new DefaultXmlBuilder().build(nota()), cert);
    proc = protocolarNFe(assinada, protNFe(chave(assinada), digest(assinada)));
  });

  const consulta =
    (r: Partial<ConsultResult> | Error) =>
      async (): Promise<ConsultResult> => {
        if (r instanceof Error) throw r;
        return { codigoStatus: '100', motivo: 'Autorizado o uso da NF-e', protocolo: PROT, ...r };
      };

  it('nfeProc íntegro e autorizado na SEFAZ: válida', async () => {
    const uc = new ValidarNFeRecebidaUseCase({
      consultarProtocolo: consulta({ protNFe: protNFe(chave(assinada), digest(assinada)) })
    });
    const r = await uc.execute({ xml: proc });
    assert.deepEqual(r.problemas, []);
    assert.equal(r.valida, true);
    assert.equal(r.sefaz?.situacao, 'autorizada');
    assert.equal(r.chaveAcesso, chave(assinada));
  });

  it('cancelada depois de recebida', async () => {
    const uc = new ValidarNFeRecebidaUseCase({
      consultarProtocolo: consulta({ codigoStatus: '101', motivo: 'Cancelamento de NF-e homologado' })
    });
    const r = await uc.execute({ xml: proc });
    assert.equal(r.valida, false);
    assert.equal(r.sefaz?.situacao, 'cancelada');
  });

  it('SEFAZ autorizou outro conteúdo (digVal diferente): adulteração re-assinada', async () => {
    const uc = new ValidarNFeRecebidaUseCase({
      consultarProtocolo: consulta({ protNFe: protNFe(chave(assinada), 'AAAAAAAAAAAAAAAAAAAAAAAAAAA=') })
    });
    const r = await uc.execute({ xml: proc });
    assert.ok(r.problemas.some((p) => p.includes('diverge do autorizado na SEFAZ')), r.problemas.join());
  });

  it('protocolo do XML de outro conteúdo, conteúdo alterado e nota inexistente', async () => {
    const outroProt = protocolarNFe(assinada, protNFe(chave(assinada), 'BBBBBBBBBBBBBBBBBBBBBBBBBBB='));
    const off = new ValidarNFeRecebidaUseCase({ consultarProtocolo: consulta({}) });
    const a = await off.execute({ xml: outroProt, consultarSefaz: false });
    assert.ok(a.problemas.some((p) => p.includes('digVal diverge')));
    const b = await off.execute({ xml: proc.replace('<vNF>100.00</vNF>', '<vNF>1.00</vNF>'), consultarSefaz: false });
    assert.ok(b.problemas.some((p) => p.startsWith('Assinatura invalida')));
    const inexistente = new ValidarNFeRecebidaUseCase({
      consultarProtocolo: consulta(new SefazRejectError('217', 'NF-e nao consta na base de dados da SEFAZ'))
    });
    const c = await inexistente.execute({ xml: proc });
    assert.equal(c.sefaz?.situacao, 'inexistente');
    assert.equal(c.valida, false);
  });

  it('sem consulta: nfeProc íntegro é válido; NF-e sem protocolo não', async () => {
    const off = new ValidarNFeRecebidaUseCase({ consultarProtocolo: consulta(new Error('nao chamar')) });
    assert.equal((await off.execute({ xml: proc, consultarSefaz: false })).valida, true);
    const semProt = await off.execute({ xml: assinada, consultarSefaz: false });
    assert.ok(semProt.problemas.some((p) => p.includes('sem protocolo')));
  });

  it('certificado de outro CNPJ (raiz diferente) que não o emitente', async () => {
    const { pfx, password } = generateTestCertificate({ cn: 'OUTRA EMPRESA:99888777000166' });
    const cert = await new A1CertificateProvider(pfx, password).load();
    const x = new DefaultXmlSigner().sign(new DefaultXmlBuilder().build(nota()), cert);
    const r = await new ValidarNFeRecebidaUseCase({ consultarProtocolo: consulta({}) }).execute({
      xml: x,
      consultarSefaz: false
    });
    assert.ok(r.problemas.some((p) => p.includes('nao e do emitente')), r.problemas.join());
  });

  it('erro de rede não vira "inválida": propaga', async () => {
    const uc = new ValidarNFeRecebidaUseCase({ consultarProtocolo: consulta(new Error('ECONNRESET')) });
    await assert.rejects(() => uc.execute({ xml: proc }), /ECONNRESET/);
  });

  it('core.validarNFeRecebida consulta a SEFAZ pela chave do XML', async () => {
    const urls: string[] = [];
    const ch = chave(assinada);
    const transport: SefazTransport = {
      send: async (req) => {
        urls.push(req.url);
        return {
          xml:
            '<soap:Envelope><soap:Body><retConsSitNFe><cStat>100</cStat><xMotivo>Autorizado</xMotivo>' +
            `${protNFe(ch, digest(assinada))}</retConsSitNFe></soap:Body></soap:Envelope>`
        } as Awaited<ReturnType<SefazTransport['send']>>;
      }
    };
    const { pfx, password } = generateTestCertificate();
    const cert = await new A1CertificateProvider(pfx, password).load();
    const core = NFeCore.create({
      pfx: Buffer.from('x'),
      senha: 'x',
      ambiente: 'homologacao',
      uf: 'MT',
      transport,
      certificate: { load: async () => cert }
    });
    const r = await core.validarNFeRecebida(proc);
    assert.equal(r.valida, true, r.problemas.join());
    assert.equal(urls.length, 1);
  });
});

describe('Consulta de protocolo: situação atual vem do retConsSitNFe', () => {
  it('cancelada (101) mesmo com o protNFe 100 da autorização', () => {
    const r = parseConsultaResponse(
      '<retConsSitNFe><tpAmb>2</tpAmb><cStat>101</cStat><xMotivo>Cancelamento de NF-e homologado</xMotivo>' +
        `<chNFe>1</chNFe>${protNFe('1', 'x')}<procEventoNFe><retEvento><infEvento><cStat>135</cStat></infEvento></retEvento></procEventoNFe></retConsSitNFe>`
    );
    assert.equal(r.cStat, '101');
    assert.equal(r.xMotivo, 'Cancelamento de NF-e homologado');
    assert.equal(r.nProt, PROT);
    assert.equal(r.eventos?.length, 1);
  });
});

describe('Tabela de cStat', () => {
  it('classifica sucesso, pendente, indisponível, denegação e rejeição', () => {
    assert.equal(tipoCStat('100'), 'sucesso');
    assert.equal(tipoCStat(135), 'sucesso');
    assert.equal(tipoCStat('105'), 'pendente');
    assert.equal(tipoCStat('108'), 'indisponivel');
    assert.equal(tipoCStat('302'), 'denegacao');
    assert.equal(tipoCStat('539'), 'rejeicao');
    assert.equal(tipoCStat('8888'), 'rejeicao');
  });

  it('descrições do MOC e das NTs recentes, sem prefixo', () => {
    assert.equal(descreverCStat('204')?.mensagem, 'Duplicidade de NF-e [nRec:999999999999999]');
    assert.equal(descreverCStat(1354)?.mensagem, 'Evento não disponível');
    assert.equal(descreverCStat('301')?.mensagem, 'Irregularidade fiscal do emitente');
    assert.equal(descreverCStat('abc'), undefined);
    assert.ok(codigosCStat().length > 900);
    for (const c of codigosCStat()) {
      const m = descreverCStat(c)!.mensagem;
      assert.ok(!/^Rejei|^Uso Denegado:/.test(m) && m.split('[').length === m.split(']').length, `${c}: ${m}`);
    }
  });

  it('SefazRejectError traz tipo e descrição e continua sendo o erro do core', () => {
    const e = new SefazRejectError('110', 'Uso Denegado', 'MT');
    assert.equal(e.denegada, true);
    assert.equal(e.temporaria, false);
    assert.equal(e.descricao, 'Uso Denegado');
    assert.ok(e instanceof SefazRejectErrorCore);
    assert.equal(new SefazRejectError('108', 'Paralisado').temporaria, true);
  });
});
