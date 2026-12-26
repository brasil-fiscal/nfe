import {
  ProtocoloNFeParsed,
  SuplementarNFCeParsed,
  TotaisIcmsParsed
} from '@nfe/contracts/XmlParser';
import { CobrancaProps, DuplicataProps, FaturaProps } from '@nfe/domain/entities/Cobranca';
import { DestinatarioProps } from '@nfe/domain/entities/Destinatario';
import { EmitenteProps, IdentificacaoAdicionalProps } from '@nfe/domain/entities/Emitente';
import { EnderecoProps } from '@nfe/domain/entities/Endereco';
import {
  ObservacaoProps,
  ProcessoReferenciadoProps
} from '@nfe/domain/entities/InformacoesAdicionais';
import {
  CompraProps,
  ExportacaoProps,
  IntermediadorProps,
  LocalProps
} from '@nfe/domain/entities/Local';
import {
  AutorizadoXml,
  CompraGovernamentalProps,
  NFeIdentificacao,
  NotaReferenciada,
  ResponsavelTecnico,
  RetencoesTributosProps,
  TotaisServicoProps
} from '@nfe/domain/entities/NFe';
import { FormaPagamentoProps, PagamentoProps } from '@nfe/domain/entities/Pagamento';
import {
  RetencaoTransporteProps,
  TransporteProps,
  VeiculoTranspProps,
  VolumeProps
} from '@nfe/domain/entities/Transporte';
import { ibgeToUf } from '@nfe/shared/constants/sefaz-urls';
import {
  XmlNode,
  attr,
  child,
  children,
  int,
  num,
  parseXmlDate,
  text,
  textOrEmpty
} from '../xml-reader';

function resolveUf(cUF: string | undefined): string {
  if (!cUF) return '';
  return ibgeToUf(cUF) ?? cUF;
}

function parseIdentificacaoAdicional(
  parent: XmlNode | undefined
): IdentificacaoAdicionalProps | undefined {
  const node = child(parent, 'gIdentificacaoAdicional');
  if (!node) return undefined;
  const cpf = text(node, 'CPFAdicional');
  const cnpj = text(node, 'CNPJAdicional');
  if (!cpf && !cnpj) return undefined;
  return {
    ...(cpf !== undefined ? { cpf } : {}),
    ...(cnpj !== undefined ? { cnpj } : {})
  };
}

/** Le um grupo de endereco (`enderEmit` ou `enderDest`). */
export function parseEndereco(node: XmlNode | undefined): EnderecoProps {
  const complemento = text(node, 'xCpl');
  const codigoPais = text(node, 'cPais');
  const pais = text(node, 'xPais');
  const telefone = text(node, 'fone');

  return {
    logradouro: textOrEmpty(node, 'xLgr'),
    numero: textOrEmpty(node, 'nro'),
    ...(complemento !== undefined ? { complemento } : {}),
    bairro: textOrEmpty(node, 'xBairro'),
    codigoMunicipio: textOrEmpty(node, 'cMun'),
    municipio: textOrEmpty(node, 'xMun'),
    uf: textOrEmpty(node, 'UF'),
    cep: textOrEmpty(node, 'CEP'),
    ...(codigoPais !== undefined ? { codigoPais } : {}),
    ...(pais !== undefined ? { pais } : {}),
    ...(telefone !== undefined ? { telefone } : {})
  };
}

function parseNotasReferenciadas(ideNode: XmlNode): readonly NotaReferenciada[] | undefined {
  const refs = children(ideNode, 'NFref');
  if (refs.length === 0) return undefined;

  const result: NotaReferenciada[] = [];
  for (const ref of refs) {
    const refNFe = text(ref, 'refNFe');
    if (refNFe) {
      result.push({ tipo: 'nfe', chaveAcesso: refNFe });
      continue;
    }
    const refNFeSig = text(ref, 'refNFeSig');
    if (refNFeSig) {
      result.push({ tipo: 'nfeSigilosa', chaveAcesso: refNFeSig });
      continue;
    }
    const refCTe = text(ref, 'refCTe');
    if (refCTe) {
      result.push({ tipo: 'cte', chaveAcesso: refCTe });
      continue;
    }
    const refNF = child(ref, 'refNF');
    if (refNF) {
      result.push({
        tipo: 'nf',
        uf: resolveUf(text(refNF, 'cUF')),
        anoMes: textOrEmpty(refNF, 'AAMM'),
        cnpj: textOrEmpty(refNF, 'CNPJ'),
        modelo: (text(refNF, 'mod') ?? '01') as '01' | '02',
        serie: int(refNF, 'serie') ?? 0,
        numero: int(refNF, 'nNF') ?? 0
      });
      continue;
    }
    const refNFP = child(ref, 'refNFP');
    if (refNFP) {
      const cnpj = text(refNFP, 'CNPJ');
      const cpf = text(refNFP, 'CPF');
      result.push({
        tipo: 'produtorRural',
        uf: resolveUf(text(refNFP, 'cUF')),
        anoMes: textOrEmpty(refNFP, 'AAMM'),
        ...(cnpj !== undefined ? { cnpj } : {}),
        ...(cpf !== undefined ? { cpf } : {}),
        inscricaoEstadual: textOrEmpty(refNFP, 'IE'),
        modelo: (text(refNFP, 'mod') ?? '04') as '01' | '04',
        serie: int(refNFP, 'serie') ?? 0,
        numero: int(refNFP, 'nNF') ?? 0
      });
      continue;
    }
    const refECF = child(ref, 'refECF');
    if (refECF) {
      result.push({
        tipo: 'ecf',
        modelo: (text(refECF, 'mod') ?? '2D') as '2B' | '2C' | '2D',
        numeroEcf: textOrEmpty(refECF, 'nECF'),
        numeroContadorOrdem: textOrEmpty(refECF, 'nCOO')
      });
    }
  }

  return result.length > 0 ? result : undefined;
}

function parseCompraGovernamental(ideNode: XmlNode): CompraGovernamentalProps | undefined {
  const node = child(ideNode, 'gCompraGov');
  if (!node) return undefined;
  const docs = children(node, 'refDFeAnt')
    .map((c) => c.text)
    .filter((t) => t.length > 0);

  return {
    tipoEnte: (int(node, 'tpEnteGov') ?? 1) as CompraGovernamentalProps['tipoEnte'],
    percentualRedutor: num(node, 'pRedutor') ?? 0,
    tipoOperacao: int(node, 'tpOperGov') ?? 1,
    ...(docs.length > 0 ? { documentosAnteriores: docs } : {})
  };
}

/** Le o grupo `infNFe/ide`. */
export function parseIdentificacao(ideNode: XmlNode): NFeIdentificacao {
  const dataEmissao = parseXmlDate(text(ideNode, 'dhEmi') ?? text(ideNode, 'dEmi'));
  const dataSaidaEntrada = parseXmlDate(text(ideNode, 'dhSaiEnt') ?? text(ideNode, 'dSaiEnt'));
  const dataPrevistaEntrega = parseXmlDate(text(ideNode, 'dPrevEntrega'));
  const dataHoraContingencia = parseXmlDate(text(ideNode, 'dhCont'));
  const justificativaContingencia = text(ideNode, 'xJust');
  const modeloRaw = text(ideNode, 'mod');
  const modelo = modeloRaw === '65' ? '65' : '55';
  const tipoEmissao = int(ideNode, 'tpEmis') as NFeIdentificacao['tipoEmissao'] | undefined;
  const tipoImpressao = int(ideNode, 'tpImp') as NFeIdentificacao['tipoImpressao'] | undefined;
  const ambiente = int(ideNode, 'tpAmb') as 1 | 2 | undefined;
  const indicadorIntermediador = int(ideNode, 'indIntermed') as 0 | 1 | undefined;
  const municipioFatoGeradorIbs = text(ideNode, 'cMunFGIBS');
  const tipoNotaDebito = text(ideNode, 'tpNFDebito');
  const tipoNotaCredito = text(ideNode, 'tpNFCredito');
  const codigoIndicadorOperacao = text(ideNode, 'cIndOp');
  const notasReferenciadas = parseNotasReferenciadas(ideNode);
  const compraGovernamental = parseCompraGovernamental(ideNode);
  const pagAntecipadoNode = child(ideNode, 'gPagAntecipado');
  const pagamentosAntecipados = pagAntecipadoNode
    ? children(pagAntecipadoNode, 'refNFe')
        .map((c) => c.text)
        .filter((t) => t.length > 0)
    : [];

  return {
    naturezaOperacao: textOrEmpty(ideNode, 'natOp'),
    tipoOperacao: (int(ideNode, 'tpNF') ?? 1) as 0 | 1,
    destinoOperacao: (int(ideNode, 'idDest') ?? 1) as 1 | 2 | 3,
    finalidade: (int(ideNode, 'finNFe') ?? 1) as NFeIdentificacao['finalidade'],
    consumidorFinal: (int(ideNode, 'indFinal') ?? 0) as 0 | 1,
    presencaComprador: (int(ideNode, 'indPres') ?? 9) as NFeIdentificacao['presencaComprador'],
    uf: resolveUf(text(ideNode, 'cUF')),
    municipio: textOrEmpty(ideNode, 'cMunFG'),
    serie: int(ideNode, 'serie') ?? 0,
    numero: int(ideNode, 'nNF') ?? 0,
    modelo,
    ...(dataEmissao !== undefined ? { dataEmissao } : {}),
    ...(tipoEmissao !== undefined ? { tipoEmissao } : {}),
    ...(tipoImpressao !== undefined ? { tipoImpressao } : {}),
    ...(ambiente !== undefined ? { ambiente } : {}),
    ...(dataSaidaEntrada !== undefined ? { dataSaidaEntrada } : {}),
    ...(dataPrevistaEntrega !== undefined ? { dataPrevistaEntrega } : {}),
    ...(municipioFatoGeradorIbs !== undefined ? { municipioFatoGeradorIbs } : {}),
    ...(tipoNotaDebito !== undefined ? { tipoNotaDebito } : {}),
    ...(tipoNotaCredito !== undefined ? { tipoNotaCredito } : {}),
    ...(compraGovernamental !== undefined ? { compraGovernamental } : {}),
    ...(indicadorIntermediador !== undefined ? { indicadorIntermediador } : {}),
    ...(codigoIndicadorOperacao !== undefined ? { codigoIndicadorOperacao } : {}),
    ...(dataHoraContingencia !== undefined ? { dataHoraContingencia } : {}),
    ...(justificativaContingencia !== undefined ? { justificativaContingencia } : {}),
    ...(notasReferenciadas !== undefined ? { notasReferenciadas } : {}),
    ...(pagamentosAntecipados.length > 0 ? { pagamentosAntecipados } : {})
  };
}

/** Le o grupo `infNFe/emit`. */
export function parseEmitente(emitNode: XmlNode): EmitenteProps {
  const cnpj = text(emitNode, 'CNPJ');
  const cpf = text(emitNode, 'CPF');
  const nomeFantasia = text(emitNode, 'xFant');
  const inscricaoEstadual = text(emitNode, 'IE');
  const inscricaoEstadualST = text(emitNode, 'IEST');
  const inscricaoMunicipal = text(emitNode, 'IM');
  const cnae = text(emitNode, 'CNAE');
  const regimeIbsCbs = int(emitNode, 'tpRegimeIBSCBS') as EmitenteProps['regimeIbsCbs'] | undefined;
  const inscricaoSuframa = text(emitNode, 'ISUFEmit');
  const identificacaoAdicional = parseIdentificacaoAdicional(emitNode);
  const contranotaNode = child(emitNode, 'gContranotaPR');
  const contranotaProdutorRural = int(contranotaNode, 'cIndOpCN') as
    | EmitenteProps['contranotaProdutorRural']
    | undefined;

  return {
    ...(cnpj !== undefined ? { cnpj } : {}),
    ...(cpf !== undefined ? { cpf } : {}),
    razaoSocial: textOrEmpty(emitNode, 'xNome'),
    ...(nomeFantasia !== undefined ? { nomeFantasia } : {}),
    ...(inscricaoEstadual !== undefined ? { inscricaoEstadual } : {}),
    ...(inscricaoEstadualST !== undefined ? { inscricaoEstadualST } : {}),
    ...(inscricaoMunicipal !== undefined ? { inscricaoMunicipal } : {}),
    regimeTributario: (int(emitNode, 'CRT') ?? 3) as 1 | 2 | 3,
    ...(regimeIbsCbs !== undefined ? { regimeIbsCbs } : {}),
    ...(inscricaoSuframa !== undefined ? { inscricaoSuframa } : {}),
    ...(identificacaoAdicional !== undefined ? { identificacaoAdicional } : {}),
    ...(contranotaProdutorRural !== undefined ? { contranotaProdutorRural } : {}),
    ...(cnae !== undefined ? { cnae } : {}),
    endereco: parseEndereco(child(emitNode, 'enderEmit'))
  };
}

/** Le o grupo `infNFe/dest` (opcional em NFC-e sem destinatario identificado). */
export function parseDestinatario(destNode: XmlNode | undefined): DestinatarioProps | undefined {
  if (!destNode) return undefined;

  const cnpj = text(destNode, 'CNPJ');
  const cpf = text(destNode, 'CPF');
  const idEstrangeiro = text(destNode, 'idEstrangeiro');
  const email = text(destNode, 'email');
  const inscricaoEstadual = text(destNode, 'IE');
  const inscricaoSuframa = text(destNode, 'ISUF');
  const inscricaoMunicipal = text(destNode, 'IM');
  const enderDest = child(destNode, 'enderDest');
  const cibObra = text(destNode, 'cCIBObra');
  const identificacaoAdicional = parseIdentificacaoAdicional(destNode);

  return {
    ...(cpf !== undefined ? { cpf } : {}),
    ...(cnpj !== undefined ? { cnpj } : {}),
    ...(idEstrangeiro !== undefined ? { idEstrangeiro } : {}),
    nome: textOrEmpty(destNode, 'xNome'),
    ...(email !== undefined ? { email } : {}),
    ...(inscricaoEstadual !== undefined ? { inscricaoEstadual } : {}),
    indicadorIE: (int(destNode, 'indIEDest') ?? 9) as 1 | 2 | 9,
    ...(inscricaoSuframa !== undefined ? { inscricaoSuframa } : {}),
    ...(inscricaoMunicipal !== undefined ? { inscricaoMunicipal } : {}),
    ...(enderDest ? { endereco: parseEndereco(enderDest) } : {}),
    ...(cibObra !== undefined ? { cibObra } : {}),
    ...(identificacaoAdicional !== undefined ? { identificacaoAdicional } : {})
  };
}

/** Le grupo `retirada` ou `entrega` (tipo TLocal). */
export function parseLocal(node: XmlNode | undefined): LocalProps | undefined {
  if (!node) return undefined;

  const cnpj = text(node, 'CNPJ');
  const cpf = text(node, 'CPF');
  const nome = text(node, 'xNome');
  const complemento = text(node, 'xCpl');
  const cep = text(node, 'CEP');
  const codigoPais = text(node, 'cPais');
  const pais = text(node, 'xPais');
  const telefone = text(node, 'fone');
  const email = text(node, 'email');
  const inscricaoEstadual = text(node, 'IE');

  return {
    ...(cnpj !== undefined ? { cnpj } : {}),
    ...(cpf !== undefined ? { cpf } : {}),
    ...(nome !== undefined ? { nome } : {}),
    logradouro: textOrEmpty(node, 'xLgr'),
    numero: textOrEmpty(node, 'nro'),
    ...(complemento !== undefined ? { complemento } : {}),
    bairro: textOrEmpty(node, 'xBairro'),
    codigoMunicipio: textOrEmpty(node, 'cMun'),
    municipio: textOrEmpty(node, 'xMun'),
    uf: textOrEmpty(node, 'UF'),
    ...(cep !== undefined ? { cep } : {}),
    ...(codigoPais !== undefined ? { codigoPais } : {}),
    ...(pais !== undefined ? { pais } : {}),
    ...(telefone !== undefined ? { telefone } : {}),
    ...(email !== undefined ? { email } : {}),
    ...(inscricaoEstadual !== undefined ? { inscricaoEstadual } : {})
  };
}

function parseVeiculo(node: XmlNode | undefined): VeiculoTranspProps | undefined {
  if (!node) return undefined;
  const placa = text(node, 'placa');
  if (!placa) return undefined;
  const uf = text(node, 'UF');
  const rntc = text(node, 'RNTC');
  return {
    placa,
    ...(uf !== undefined ? { uf } : {}),
    ...(rntc !== undefined ? { rntc } : {})
  };
}

function parseRetencaoTransporte(node: XmlNode | undefined): RetencaoTransporteProps | undefined {
  if (!node) return undefined;
  return {
    valorServico: num(node, 'vServ') ?? 0,
    baseCalculoRetencao: num(node, 'vBCRet') ?? 0,
    aliquotaRetencao: num(node, 'pICMSRet') ?? 0,
    valorRetencao: num(node, 'vICMSRet') ?? 0,
    cfop: textOrEmpty(node, 'CFOP'),
    codigoMunicipio: textOrEmpty(node, 'cMunFG')
  };
}

/** Le o grupo `infNFe/transp`. */
export function parseTransporte(transpNode: XmlNode | undefined): TransporteProps {
  const modalidadeFrete = (int(transpNode, 'modFrete') ?? 9) as TransporteProps['modalidadeFrete'];
  if (!transpNode) {
    return { modalidadeFrete };
  }

  const transporta = child(transpNode, 'transporta');
  const cnpjTransportadora = text(transporta, 'CNPJ');
  const cpfTransportadora = text(transporta, 'CPF');
  const nomeTransportadora = text(transporta, 'xNome');
  const inscricaoEstadual = text(transporta, 'IE');
  const endereco = text(transporta, 'xEnder');
  const municipio = text(transporta, 'xMun');
  const uf = text(transporta, 'UF');
  const retencao = parseRetencaoTransporte(child(transpNode, 'retTransp'));
  const veiculo = parseVeiculo(child(transpNode, 'veicTransp'));
  const reboques = children(transpNode, 'reboque')
    .map(parseVeiculo)
    .filter((v): v is VeiculoTranspProps => v !== undefined);
  const vagao = text(transpNode, 'vagao');
  const balsa = text(transpNode, 'balsa');
  const volumes: VolumeProps[] = children(transpNode, 'vol').map((vol) => {
    const quantidade = int(vol, 'qVol');
    const especie = text(vol, 'esp');
    const marca = text(vol, 'marca');
    const numeracao = text(vol, 'nVol');
    const pesoLiquido = num(vol, 'pesoL');
    const pesoBruto = num(vol, 'pesoB');
    const lacres = children(vol, 'lacres')
      .map((l) => text(l, 'nLacre'))
      .filter((n): n is string => n !== undefined);

    return {
      ...(quantidade !== undefined ? { quantidade } : {}),
      ...(especie !== undefined ? { especie } : {}),
      ...(marca !== undefined ? { marca } : {}),
      ...(numeracao !== undefined ? { numeracao } : {}),
      ...(pesoLiquido !== undefined ? { pesoLiquido } : {}),
      ...(pesoBruto !== undefined ? { pesoBruto } : {}),
      ...(lacres.length > 0 ? { lacres } : {})
    };
  });

  return {
    modalidadeFrete,
    ...(cnpjTransportadora !== undefined ? { cnpjTransportadora } : {}),
    ...(cpfTransportadora !== undefined ? { cpfTransportadora } : {}),
    ...(nomeTransportadora !== undefined ? { nomeTransportadora } : {}),
    ...(inscricaoEstadual !== undefined ? { inscricaoEstadual } : {}),
    ...(endereco !== undefined ? { endereco } : {}),
    ...(municipio !== undefined ? { municipio } : {}),
    ...(uf !== undefined ? { uf } : {}),
    ...(retencao !== undefined ? { retencao } : {}),
    ...(veiculo !== undefined ? { veiculo } : {}),
    ...(reboques.length > 0 ? { reboques } : {}),
    ...(vagao !== undefined ? { vagao } : {}),
    ...(balsa !== undefined ? { balsa } : {}),
    ...(volumes.length > 0 ? { volumes } : {})
  };
}

/** Le o grupo `infNFe/cobr`. */
export function parseCobranca(cobrNode: XmlNode | undefined): CobrancaProps | undefined {
  if (!cobrNode) return undefined;

  const fatNode = child(cobrNode, 'fat');
  let fatura: FaturaProps | undefined;
  if (fatNode) {
    const nFat = text(fatNode, 'nFat');
    const vOrig = num(fatNode, 'vOrig');
    const vDesc = num(fatNode, 'vDesc');
    const vLiq = num(fatNode, 'vLiq');
    fatura = {
      ...(nFat !== undefined ? { nFat } : {}),
      ...(vOrig !== undefined ? { vOrig } : {}),
      ...(vDesc !== undefined ? { vDesc } : {}),
      ...(vLiq !== undefined ? { vLiq } : {})
    };
  }

  const duplicatas: DuplicataProps[] = children(cobrNode, 'dup').map((dup) => ({
    nDup: textOrEmpty(dup, 'nDup'),
    dVenc: textOrEmpty(dup, 'dVenc'),
    vDup: num(dup, 'vDup') ?? 0
  }));

  if (!fatura && duplicatas.length === 0) return undefined;

  return {
    ...(fatura !== undefined ? { fatura } : {}),
    ...(duplicatas.length > 0 ? { duplicatas } : {})
  };
}

/** Le o grupo `infNFe/pag`. */
export function parsePagamento(pagNode: XmlNode | undefined): PagamentoProps {
  if (!pagNode) {
    return { pagamentos: [] };
  }

  const pagamentos: FormaPagamentoProps[] = children(pagNode, 'detPag').map((detPag) => {
    const indicadorPagamento = int(detPag, 'indPag') as 0 | 1 | undefined;
    const descricao = text(detPag, 'xPag');
    const dataPagamento = parseXmlDate(text(detPag, 'dPag'));
    const cnpjPagador = text(detPag, 'CNPJPag');
    const ufPagador = text(detPag, 'UFPag');
    const card = child(detPag, 'card');
    const tipoIntegracao = int(card, 'tpIntegra') as 1 | 2 | undefined;
    const cnpjCredenciadora = text(card, 'CNPJ');
    const bandeira = text(card, 'tBand');
    const autorizacao = text(card, 'cAut');
    const cnpjRecebedor = text(card, 'CNPJReceb');
    const idTerminalPagamento = text(card, 'idTermPag');

    return {
      formaPagamento: textOrEmpty(detPag, 'tPag'),
      valor: num(detPag, 'vPag') ?? 0,
      ...(indicadorPagamento !== undefined ? { indicadorPagamento } : {}),
      ...(descricao !== undefined ? { descricao } : {}),
      ...(dataPagamento !== undefined ? { dataPagamento } : {}),
      ...(cnpjPagador !== undefined ? { cnpjPagador } : {}),
      ...(ufPagador !== undefined ? { ufPagador } : {}),
      ...(tipoIntegracao !== undefined ? { tipoIntegracao } : {}),
      ...(cnpjCredenciadora !== undefined ? { cnpjCredenciadora } : {}),
      ...(bandeira !== undefined ? { bandeira } : {}),
      ...(autorizacao !== undefined ? { autorizacao } : {}),
      ...(cnpjRecebedor !== undefined ? { cnpjRecebedor } : {}),
      ...(idTerminalPagamento !== undefined ? { idTerminalPagamento } : {})
    };
  });

  const troco = num(pagNode, 'vTroco');

  return {
    pagamentos,
    ...(troco !== undefined ? { troco } : {})
  };
}

export type InformacoesAdicionaisParsed = {
  readonly informacoesFisco?: string;
  readonly informacoesComplementares?: string;
  readonly observacoesContribuinte?: readonly ObservacaoProps[];
  readonly observacoesFisco?: readonly ObservacaoProps[];
  readonly processosReferenciados?: readonly ProcessoReferenciadoProps[];
};

/** Le o grupo `infNFe/infAdic` (incluindo `obsCont`, `obsFisco` e `procRef`). */
export function parseInformacoesAdicionais(
  infAdicNode: XmlNode | undefined
): InformacoesAdicionaisParsed {
  if (!infAdicNode) return {};

  const informacoesFisco = text(infAdicNode, 'infAdFisco');
  const informacoesComplementares = text(infAdicNode, 'infCpl');

  const observacoesContribuinte: ObservacaoProps[] = children(infAdicNode, 'obsCont').map((o) => ({
    campo: attr(o, 'xCampo') ?? '',
    texto: textOrEmpty(o, 'xTexto')
  }));

  const observacoesFisco: ObservacaoProps[] = children(infAdicNode, 'obsFisco').map((o) => ({
    campo: attr(o, 'xCampo') ?? '',
    texto: textOrEmpty(o, 'xTexto')
  }));

  const processosReferenciados: ProcessoReferenciadoProps[] = children(infAdicNode, 'procRef').map(
    (p) => {
      const tipoAto = text(p, 'tpAto');
      return {
        numero: textOrEmpty(p, 'nProc'),
        origem: (int(p, 'indProc') ?? 9) as ProcessoReferenciadoProps['origem'],
        ...(tipoAto !== undefined ? { tipoAto } : {})
      };
    }
  );

  return {
    ...(informacoesFisco !== undefined ? { informacoesFisco } : {}),
    ...(informacoesComplementares !== undefined ? { informacoesComplementares } : {}),
    ...(observacoesContribuinte.length > 0 ? { observacoesContribuinte } : {}),
    ...(observacoesFisco.length > 0 ? { observacoesFisco } : {}),
    ...(processosReferenciados.length > 0 ? { processosReferenciados } : {})
  };
}

/** Le `infNFe/total/ICMSTot`. */
export function parseTotaisIcms(totalNode: XmlNode | undefined): TotaisIcmsParsed {
  const icmsTot = child(totalNode, 'ICMSTot');
  const valorFcpUfDest = num(icmsTot, 'vFCPUFDest');
  const valorIcmsUfDest = num(icmsTot, 'vICMSUFDest');
  const valorIcmsUfRemet = num(icmsTot, 'vICMSUFRemet');
  const valorTributosAproximados = num(icmsTot, 'vTotTrib');

  return {
    baseCalculoIcms: num(icmsTot, 'vBC') ?? 0,
    valorIcms: num(icmsTot, 'vICMS') ?? 0,
    valorIcmsDesonerado: num(icmsTot, 'vICMSDeson') ?? 0,
    ...(valorFcpUfDest !== undefined ? { valorFcpUfDest } : {}),
    ...(valorIcmsUfDest !== undefined ? { valorIcmsUfDest } : {}),
    ...(valorIcmsUfRemet !== undefined ? { valorIcmsUfRemet } : {}),
    valorFcp: num(icmsTot, 'vFCP') ?? 0,
    baseCalculoSt: num(icmsTot, 'vBCST') ?? 0,
    valorSt: num(icmsTot, 'vST') ?? 0,
    valorFcpSt: num(icmsTot, 'vFCPST') ?? 0,
    valorFcpStRetido: num(icmsTot, 'vFCPSTRet') ?? 0,
    valorProdutos: num(icmsTot, 'vProd') ?? 0,
    valorFrete: num(icmsTot, 'vFrete') ?? 0,
    valorSeguro: num(icmsTot, 'vSeg') ?? 0,
    valorDesconto: num(icmsTot, 'vDesc') ?? 0,
    valorII: num(icmsTot, 'vII') ?? 0,
    valorIpi: num(icmsTot, 'vIPI') ?? 0,
    valorIpiDevolvido: num(icmsTot, 'vIPIDevol') ?? 0,
    valorPis: num(icmsTot, 'vPIS') ?? 0,
    valorCofins: num(icmsTot, 'vCOFINS') ?? 0,
    outrasDespesas: num(icmsTot, 'vOutro') ?? 0,
    valorNota: num(icmsTot, 'vNF') ?? 0,
    ...(valorTributosAproximados !== undefined ? { valorTributosAproximados } : {})
  };
}

/** Le `infNFe/total/ISSQNtot`. */
export function parseTotaisServico(totalNode: XmlNode | undefined): TotaisServicoProps | undefined {
  const iss = child(totalNode, 'ISSQNtot');
  if (!iss) return undefined;

  const dataCompetencia = parseXmlDate(text(iss, 'dCompet')) ?? new Date(0);
  const valorServicos = num(iss, 'vServ');
  const baseCalculo = num(iss, 'vBC');
  const valorIss = num(iss, 'vISS');
  const valorPis = num(iss, 'vPIS');
  const valorCofins = num(iss, 'vCOFINS');
  const valorDeducao = num(iss, 'vDeducao');
  const outrasRetencoes = num(iss, 'vOutro');
  const descontoIncondicionado = num(iss, 'vDescIncond');
  const descontoCondicionado = num(iss, 'vDescCond');
  const valorIssRetido = num(iss, 'vISSRet');
  const regimeTributacao = int(iss, 'cRegTrib');

  return {
    ...(valorServicos !== undefined ? { valorServicos } : {}),
    ...(baseCalculo !== undefined ? { baseCalculo } : {}),
    ...(valorIss !== undefined ? { valorIss } : {}),
    ...(valorPis !== undefined ? { valorPis } : {}),
    ...(valorCofins !== undefined ? { valorCofins } : {}),
    dataCompetencia,
    ...(valorDeducao !== undefined ? { valorDeducao } : {}),
    ...(outrasRetencoes !== undefined ? { outrasRetencoes } : {}),
    ...(descontoIncondicionado !== undefined ? { descontoIncondicionado } : {}),
    ...(descontoCondicionado !== undefined ? { descontoCondicionado } : {}),
    ...(valorIssRetido !== undefined ? { valorIssRetido } : {}),
    ...(regimeTributacao !== undefined ? { regimeTributacao } : {})
  };
}

/** Le `infNFe/total/retTrib`. */
export function parseRetencoesTributos(
  totalNode: XmlNode | undefined
): RetencoesTributosProps | undefined {
  const ret = child(totalNode, 'retTrib');
  if (!ret) return undefined;

  const valorRetidoPis = num(ret, 'vRetPIS');
  const valorRetidoCofins = num(ret, 'vRetCOFINS');
  const valorRetidoCsll = num(ret, 'vRetCSLL');
  const baseCalculoIrrf = num(ret, 'vBCIRRF');
  const valorIrrf = num(ret, 'vIRRF');
  const baseCalculoRetencaoPrevidencia = num(ret, 'vBCRetPrev');
  const valorRetencaoPrevidencia = num(ret, 'vRetPrev');

  return {
    ...(valorRetidoPis !== undefined ? { valorRetidoPis } : {}),
    ...(valorRetidoCofins !== undefined ? { valorRetidoCofins } : {}),
    ...(valorRetidoCsll !== undefined ? { valorRetidoCsll } : {}),
    ...(baseCalculoIrrf !== undefined ? { baseCalculoIrrf } : {}),
    ...(valorIrrf !== undefined ? { valorIrrf } : {}),
    ...(baseCalculoRetencaoPrevidencia !== undefined ? { baseCalculoRetencaoPrevidencia } : {}),
    ...(valorRetencaoPrevidencia !== undefined ? { valorRetencaoPrevidencia } : {})
  };
}

/** Le `protNFe/infProt` (quando o XML e um `nfeProc` protocolado). */
export function parseProtocolo(protNode: XmlNode | undefined): ProtocoloNFeParsed | undefined {
  const infProt = child(protNode, 'infProt');
  if (!infProt) return undefined;

  const digestValue = text(infProt, 'digVal');
  return {
    ambiente: (int(infProt, 'tpAmb') ?? 2) as 1 | 2,
    versaoAplicativo: textOrEmpty(infProt, 'verAplic'),
    chaveAcesso: textOrEmpty(infProt, 'chNFe'),
    dataRecebimento: parseXmlDate(text(infProt, 'dhRecbto')) ?? new Date(0),
    numeroProtocolo: textOrEmpty(infProt, 'nProt'),
    ...(digestValue !== undefined ? { digestValue } : {}),
    codigoStatus: textOrEmpty(infProt, 'cStat'),
    motivo: textOrEmpty(infProt, 'xMotivo')
  };
}

/** Le `NFe/infNFeSupl` (QR Code e URL de consulta de NFC-e). */
export function parseSuplementar(suplNode: XmlNode | undefined): SuplementarNFCeParsed | undefined {
  if (!suplNode) return undefined;
  const qrCode = textOrEmpty(suplNode, 'qrCode');
  const urlChave = textOrEmpty(suplNode, 'urlChave');
  if (!qrCode && !urlChave) return undefined;
  return { qrCode, urlChave };
}

/** Le os grupos `infNFe/autXML`. */
export function parseAutXml(infNFeNode: XmlNode): readonly AutorizadoXml[] | undefined {
  const nodes = children(infNFeNode, 'autXML');
  if (nodes.length === 0) return undefined;
  return nodes.map((n) => {
    const cnpj = text(n, 'CNPJ');
    const cpf = text(n, 'CPF');
    return {
      ...(cnpj !== undefined ? { cnpj } : {}),
      ...(cpf !== undefined ? { cpf } : {})
    };
  });
}

/** Le `infNFe/infRespTec`. */
export function parseRespTec(node: XmlNode | undefined): ResponsavelTecnico | undefined {
  if (!node) return undefined;
  const idCSRT = text(node, 'idCSRT');
  return {
    cnpj: textOrEmpty(node, 'CNPJ'),
    contato: textOrEmpty(node, 'xContato'),
    email: textOrEmpty(node, 'email'),
    telefone: textOrEmpty(node, 'fone'),
    ...(idCSRT !== undefined ? { idCSRT } : {})
  };
}

/** Le `infNFe/infIntermed`. */
export function parseIntermediador(node: XmlNode | undefined): IntermediadorProps | undefined {
  if (!node) return undefined;
  return {
    cnpj: textOrEmpty(node, 'CNPJ'),
    identificadorVendedor: textOrEmpty(node, 'idCadIntTran')
  };
}

/** Le `infNFe/exporta`. */
export function parseExportacao(node: XmlNode | undefined): ExportacaoProps | undefined {
  if (!node) return undefined;
  const localDespacho = text(node, 'xLocDespacho');
  return {
    ufSaida: textOrEmpty(node, 'UFSaidaPais'),
    localExportacao: textOrEmpty(node, 'xLocExporta'),
    ...(localDespacho !== undefined ? { localDespacho } : {})
  };
}

/** Le `infNFe/compra`. */
export function parseCompra(node: XmlNode | undefined): CompraProps | undefined {
  if (!node) return undefined;
  const notaEmpenho = text(node, 'xNEmp');
  const pedido = text(node, 'xPed');
  const contrato = text(node, 'xCont');
  if (!notaEmpenho && !pedido && !contrato) return undefined;
  return {
    ...(notaEmpenho !== undefined ? { notaEmpenho } : {}),
    ...(pedido !== undefined ? { pedido } : {}),
    ...(contrato !== undefined ? { contrato } : {})
  };
}
