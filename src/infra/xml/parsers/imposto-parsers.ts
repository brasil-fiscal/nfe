import {
  COFINSProps,
  ICMSEfetivoProps,
  ICMSMonofasicoProps,
  ICMSProps,
  ICMSUFDestProps,
  IIProps,
  IPIProps,
  ISSQNProps,
  PISCOFINSSTProps,
  PISProps
} from '@nfe/domain/entities/Produto';
import { XmlNode, child, int, num, text } from '../xml-reader';

function parseIcmsEfetivo(node: XmlNode): ICMSEfetivoProps | undefined {
  const percentualReducaoBase = num(node, 'pRedBCEfet');
  const baseCalculo = num(node, 'vBCEfet');
  const aliquota = num(node, 'pICMSEfet');
  const valor = num(node, 'vICMSEfet');

  if (
    percentualReducaoBase === undefined &&
    baseCalculo === undefined &&
    aliquota === undefined &&
    valor === undefined
  ) {
    return undefined;
  }

  return {
    percentualReducaoBase: percentualReducaoBase ?? 0,
    baseCalculo: baseCalculo ?? 0,
    aliquota: aliquota ?? 0,
    valor: valor ?? 0
  };
}

function parseIcmsMonofasico(node: XmlNode): ICMSMonofasicoProps | undefined {
  const quantidade = num(node, 'qBCMono');
  const aliquotaAdRem = num(node, 'adRemICMS');
  const valor = num(node, 'vICMSMono');
  const quantidadeRetencao = num(node, 'qBCMonoReten');
  const aliquotaAdRemRetencao = num(node, 'adRemICMSReten');
  const valorRetencao = num(node, 'vICMSMonoReten');
  const percentualReducaoAdRem = num(node, 'pRedAdRem');
  const motivoReducaoAdRem = int(node, 'motRedAdRem');
  const quantidadeRetido = num(node, 'qBCMonoRet');
  const aliquotaAdRemRetido = num(node, 'adRemICMSRet');
  const valorRetido = num(node, 'vICMSMonoRet');
  const valorOperacao = num(node, 'vICMSMonoOp');
  const percentualDiferimento = num(node, 'pDif');
  const valorDiferido = num(node, 'vICMSMonoDif');
  const quantidadeDiferida = num(node, 'qBCMonoDif');
  const aliquotaAdRemDiferida = num(node, 'adRemICMSDif');

  const hasMono =
    quantidade !== undefined ||
    aliquotaAdRem !== undefined ||
    valor !== undefined ||
    quantidadeRetencao !== undefined ||
    quantidadeRetido !== undefined ||
    valorRetido !== undefined;

  if (!hasMono) return undefined;

  return {
    ...(quantidade !== undefined ? { quantidade } : {}),
    ...(aliquotaAdRem !== undefined ? { aliquotaAdRem } : {}),
    ...(valor !== undefined ? { valor } : {}),
    ...(quantidadeRetencao !== undefined ? { quantidadeRetencao } : {}),
    ...(aliquotaAdRemRetencao !== undefined ? { aliquotaAdRemRetencao } : {}),
    ...(valorRetencao !== undefined ? { valorRetencao } : {}),
    ...(percentualReducaoAdRem !== undefined ? { percentualReducaoAdRem } : {}),
    ...(motivoReducaoAdRem !== undefined ? { motivoReducaoAdRem } : {}),
    ...(quantidadeRetido !== undefined ? { quantidadeRetido } : {}),
    ...(aliquotaAdRemRetido !== undefined ? { aliquotaAdRemRetido } : {}),
    ...(valorRetido !== undefined ? { valorRetido } : {}),
    ...(valorOperacao !== undefined ? { valorOperacao } : {}),
    ...(percentualDiferimento !== undefined ? { percentualDiferimento } : {}),
    ...(valorDiferido !== undefined ? { valorDiferido } : {}),
    ...(quantidadeDiferida !== undefined ? { quantidadeDiferida } : {}),
    ...(aliquotaAdRemDiferida !== undefined ? { aliquotaAdRemDiferida } : {})
  };
}

/**
 * Le o grupo `imposto/ICMS` (todos os CSTs, CSOSNs, ICMSPart, ICMSST e monofasico).
 */
export function parseIcms(impostoNode: XmlNode | undefined): ICMSProps | undefined {
  const icmsWrapper = child(impostoNode, 'ICMS');
  if (!icmsWrapper || icmsWrapper.children.length === 0) return undefined;

  const inner = icmsWrapper.children[0];
  const orig = (int(inner, 'orig') ?? 0) as ICMSProps['origem'];
  const cst = text(inner, 'CST');
  const csosn = text(inner, 'CSOSN');

  const modBC = int(inner, 'modBC') as ICMSProps['modalidadeBaseCalculo'] | undefined;
  const percentualReducaoBase = num(inner, 'pRedBC');
  const baseCalculo = num(inner, 'vBC');
  const aliquota = num(inner, 'pICMS');
  const valor = num(inner, 'vICMS');

  const baseCalculoFcp = num(inner, 'vBCFCP');
  const aliquotaFcp = num(inner, 'pFCP');
  const valorFcp = num(inner, 'vFCP');

  const modBCST = int(inner, 'modBCST') as ICMSProps['modalidadeBaseCalculoST'] | undefined;
  const percentualMva = num(inner, 'pMVAST');
  const percentualReducaoBaseST = num(inner, 'pRedBCST');
  const baseCalculoST = num(inner, 'vBCST');
  const aliquotaST = num(inner, 'pICMSST');
  const valorST = num(inner, 'vICMSST');

  const baseCalculoFcpST = num(inner, 'vBCFCPST');
  const aliquotaFcpST = num(inner, 'pFCPST');
  const valorFcpST = num(inner, 'vFCPST');

  const baseCalculoSTRetido = num(inner, 'vBCSTRet');
  const aliquotaSTConsumidorFinal = num(inner, 'pST');
  const valorSTRetido = num(inner, 'vICMSSTRet');
  const valorSubstituto = num(inner, 'vICMSSubstituto');

  const baseCalculoFcpSTRetido = num(inner, 'vBCFCPSTRet');
  const aliquotaFcpSTRetido = num(inner, 'pFCPSTRet');
  const valorFcpSTRetido = num(inner, 'vFCPSTRet');

  const valorDesonerado = num(inner, 'vICMSDeson');
  const motivoDesoneracao = int(inner, 'motDesICMS');
  const indDeduz = int(inner, 'indDeduzDeson') as 0 | 1 | undefined;
  const valorStDesonerado = num(inner, 'vICMSSTDeson');
  const motivoStDesoneracao = int(inner, 'motDesICMSST');

  const percentualDiferimento = num(inner, 'pDif');
  const valorOperacao = num(inner, 'vICMSOp');
  const codigoBeneficioReducaoBase = text(inner, 'cBenefRBC');
  const percentualFcpDiferido = num(inner, 'pFCPDif');
  const valorFcpDiferido = num(inner, 'vFCPDif');
  const valorFcpEfetivo = num(inner, 'vFCPEfet');

  const aliquotaCreditoSN = num(inner, 'pCredSN');
  const valorCreditoSN = num(inner, 'vCredICMSSN');

  const percentualBaseOperacaoPropria = num(inner, 'pBCOp');
  const ufSt = text(inner, 'UFST');
  const baseCalculoSTDestino = num(inner, 'vBCSTDest');
  const valorSTDestino = num(inner, 'vICMSSTDest');

  const efetivo = parseIcmsEfetivo(inner);
  const monofasico = parseIcmsMonofasico(inner);

  return {
    origem: orig,
    ...(cst !== undefined ? { cst } : {}),
    ...(csosn !== undefined ? { csosn } : {}),
    ...(aliquota !== undefined ? { aliquota } : {}),
    ...(baseCalculo !== undefined ? { baseCalculo } : {}),
    ...(valor !== undefined ? { valor } : {}),
    ...(modBC !== undefined ? { modalidadeBaseCalculo: modBC } : {}),
    ...(percentualReducaoBase !== undefined ? { percentualReducaoBase } : {}),
    ...(baseCalculoFcp !== undefined ? { baseCalculoFcp } : {}),
    ...(aliquotaFcp !== undefined ? { aliquotaFcp } : {}),
    ...(valorFcp !== undefined ? { valorFcp } : {}),
    ...(modBCST !== undefined ? { modalidadeBaseCalculoST: modBCST } : {}),
    ...(percentualMva !== undefined ? { percentualMva } : {}),
    ...(percentualReducaoBaseST !== undefined ? { percentualReducaoBaseST } : {}),
    ...(baseCalculoST !== undefined ? { baseCalculoST } : {}),
    ...(aliquotaST !== undefined ? { aliquotaST } : {}),
    ...(valorST !== undefined ? { valorST } : {}),
    ...(baseCalculoFcpST !== undefined ? { baseCalculoFcpST } : {}),
    ...(aliquotaFcpST !== undefined ? { aliquotaFcpST } : {}),
    ...(valorFcpST !== undefined ? { valorFcpST } : {}),
    ...(baseCalculoSTRetido !== undefined ? { baseCalculoSTRetido } : {}),
    ...(aliquotaSTConsumidorFinal !== undefined ? { aliquotaSTConsumidorFinal } : {}),
    ...(valorSTRetido !== undefined ? { valorSTRetido } : {}),
    ...(valorSubstituto !== undefined ? { valorSubstituto } : {}),
    ...(baseCalculoFcpSTRetido !== undefined ? { baseCalculoFcpSTRetido } : {}),
    ...(aliquotaFcpSTRetido !== undefined ? { aliquotaFcpSTRetido } : {}),
    ...(valorFcpSTRetido !== undefined ? { valorFcpSTRetido } : {}),
    ...(valorDesonerado !== undefined ? { valorDesonerado } : {}),
    ...(motivoDesoneracao !== undefined ? { motivoDesoneracao } : {}),
    ...(indDeduz !== undefined ? { indicadorDeducaoDesoneracao: indDeduz } : {}),
    ...(valorStDesonerado !== undefined ? { valorStDesonerado } : {}),
    ...(motivoStDesoneracao !== undefined ? { motivoStDesoneracao } : {}),
    ...(percentualDiferimento !== undefined && !monofasico ? { percentualDiferimento } : {}),
    ...(valorOperacao !== undefined ? { valorOperacao } : {}),
    ...(codigoBeneficioReducaoBase !== undefined ? { codigoBeneficioReducaoBase } : {}),
    ...(percentualFcpDiferido !== undefined ? { percentualFcpDiferido } : {}),
    ...(valorFcpDiferido !== undefined ? { valorFcpDiferido } : {}),
    ...(valorFcpEfetivo !== undefined ? { valorFcpEfetivo } : {}),
    ...(aliquotaCreditoSN !== undefined ? { aliquotaCreditoSN } : {}),
    ...(valorCreditoSN !== undefined ? { valorCreditoSN } : {}),
    ...(percentualBaseOperacaoPropria !== undefined ? { percentualBaseOperacaoPropria } : {}),
    ...(ufSt !== undefined ? { ufSt } : {}),
    ...(baseCalculoSTDestino !== undefined ? { baseCalculoSTDestino } : {}),
    ...(valorSTDestino !== undefined ? { valorSTDestino } : {}),
    ...(efetivo ? { efetivo } : {}),
    ...(monofasico ? { monofasico } : {})
  };
}

/** Le o grupo `imposto/IPI`. */
export function parseIpi(impostoNode: XmlNode | undefined): IPIProps | undefined {
  const ipi = child(impostoNode, 'IPI');
  if (!ipi) return undefined;

  const inner = child(ipi, 'IPITrib') ?? child(ipi, 'IPINT');
  if (!inner) return undefined;

  const cst = text(inner, 'CST') ?? '';
  const cEnq = text(ipi, 'cEnq');
  const cnpjProdutor = text(ipi, 'CNPJProd');
  const codigoSelo = text(ipi, 'cSelo');
  const quantidadeSelo = int(ipi, 'qSelo');
  const baseCalculo = num(inner, 'vBC');
  const aliquota = num(inner, 'pIPI');
  const quantidade = num(inner, 'qUnid');
  const valorPorUnidade = num(inner, 'vUnid');
  const valor = num(inner, 'vIPI');

  return {
    cst,
    ...(cEnq !== undefined ? { cEnq } : {}),
    ...(cnpjProdutor !== undefined ? { cnpjProdutor } : {}),
    ...(codigoSelo !== undefined ? { codigoSelo } : {}),
    ...(quantidadeSelo !== undefined ? { quantidadeSelo } : {}),
    ...(baseCalculo !== undefined ? { baseCalculo } : {}),
    ...(aliquota !== undefined ? { aliquota } : {}),
    ...(quantidade !== undefined ? { quantidade } : {}),
    ...(valorPorUnidade !== undefined ? { valorPorUnidade } : {}),
    ...(valor !== undefined ? { valor } : {})
  };
}

/** Le o grupo `imposto/II`. */
export function parseII(impostoNode: XmlNode | undefined): IIProps | undefined {
  const ii = child(impostoNode, 'II');
  if (!ii) return undefined;

  return {
    baseCalculo: num(ii, 'vBC') ?? 0,
    despesasAduaneiras: num(ii, 'vDespAdu') ?? 0,
    valor: num(ii, 'vII') ?? 0,
    valorIof: num(ii, 'vIOF') ?? 0
  };
}

/** Le o grupo `imposto/PIS`. */
export function parsePis(impostoNode: XmlNode | undefined): PISProps {
  const pis = child(impostoNode, 'PIS');
  const inner = pis?.children[0];
  if (!inner) {
    return { cst: '49' };
  }

  const cst = text(inner, 'CST') ?? '49';
  const baseCalculo = num(inner, 'vBC');
  const aliquota = num(inner, 'pPIS');
  const valor = num(inner, 'vPIS');
  const quantidade = num(inner, 'qBCProd');
  const aliquotaPorUnidade = num(inner, 'vAliqProd');

  return {
    cst,
    ...(baseCalculo !== undefined ? { baseCalculo } : {}),
    ...(aliquota !== undefined ? { aliquota } : {}),
    ...(valor !== undefined ? { valor } : {}),
    ...(quantidade !== undefined ? { quantidade } : {}),
    ...(aliquotaPorUnidade !== undefined ? { aliquotaPorUnidade } : {})
  };
}

/** Le o grupo `imposto/COFINS`. */
export function parseCofins(impostoNode: XmlNode | undefined): COFINSProps {
  const cofins = child(impostoNode, 'COFINS');
  const inner = cofins?.children[0];
  if (!inner) {
    return { cst: '49' };
  }

  const cst = text(inner, 'CST') ?? '49';
  const baseCalculo = num(inner, 'vBC');
  const aliquota = num(inner, 'pCOFINS');
  const valor = num(inner, 'vCOFINS');
  const quantidade = num(inner, 'qBCProd');
  const aliquotaPorUnidade = num(inner, 'vAliqProd');

  return {
    cst,
    ...(baseCalculo !== undefined ? { baseCalculo } : {}),
    ...(aliquota !== undefined ? { aliquota } : {}),
    ...(valor !== undefined ? { valor } : {}),
    ...(quantidade !== undefined ? { quantidade } : {}),
    ...(aliquotaPorUnidade !== undefined ? { aliquotaPorUnidade } : {})
  };
}

/** Le `imposto/PISST` ou `imposto/COFINSST`. */
export function parsePisCofinsSt(
  impostoNode: XmlNode | undefined,
  tagName: 'PISST' | 'COFINSST'
): PISCOFINSSTProps | undefined {
  const node = child(impostoNode, tagName);
  if (!node) return undefined;

  const isPis = tagName === 'PISST';
  const baseCalculo = num(node, 'vBC');
  const aliquota = num(node, isPis ? 'pPIS' : 'pCOFINS');
  const quantidade = num(node, 'qBCProd');
  const aliquotaPorUnidade = num(node, 'vAliqProd');
  const valor = num(node, isPis ? 'vPIS' : 'vCOFINS') ?? 0;
  const compoeTotal = int(node, isPis ? 'indSomaPISST' : 'indSomaCOFINSST') as 0 | 1 | undefined;

  return {
    ...(baseCalculo !== undefined ? { baseCalculo } : {}),
    ...(aliquota !== undefined ? { aliquota } : {}),
    ...(quantidade !== undefined ? { quantidade } : {}),
    ...(aliquotaPorUnidade !== undefined ? { aliquotaPorUnidade } : {}),
    valor,
    ...(compoeTotal !== undefined ? { compoeTotal } : {})
  };
}

/** Le o grupo `imposto/ISSQN`. */
export function parseIssqn(impostoNode: XmlNode | undefined): ISSQNProps | undefined {
  const node = child(impostoNode, 'ISSQN');
  if (!node) return undefined;

  const valorDeducao = num(node, 'vDeducao');
  const outrasRetencoes = num(node, 'vOutro');
  const descontoIncondicionado = num(node, 'vDescIncond');
  const descontoCondicionado = num(node, 'vDescCond');
  const valorRetido = num(node, 'vISSRet');
  const codigoServico = text(node, 'cServico');
  const codigoMunicipio = text(node, 'cMun');
  const codigoPais = text(node, 'cPais');
  const numeroProcesso = text(node, 'nProcesso');

  return {
    baseCalculo: num(node, 'vBC') ?? 0,
    aliquota: num(node, 'vAliq') ?? 0,
    valor: num(node, 'vISSQN') ?? 0,
    codigoMunicipioFatoGerador: text(node, 'cMunFG') ?? '',
    itemListaServicos: text(node, 'cListServ') ?? '',
    ...(valorDeducao !== undefined ? { valorDeducao } : {}),
    ...(outrasRetencoes !== undefined ? { outrasRetencoes } : {}),
    ...(descontoIncondicionado !== undefined ? { descontoIncondicionado } : {}),
    ...(descontoCondicionado !== undefined ? { descontoCondicionado } : {}),
    ...(valorRetido !== undefined ? { valorRetido } : {}),
    exigibilidade: (int(node, 'indISS') ?? 1) as ISSQNProps['exigibilidade'],
    ...(codigoServico !== undefined ? { codigoServico } : {}),
    ...(codigoMunicipio !== undefined ? { codigoMunicipio } : {}),
    ...(codigoPais !== undefined ? { codigoPais } : {}),
    ...(numeroProcesso !== undefined ? { numeroProcesso } : {}),
    incentivoFiscal: (int(node, 'indIncentivo') ?? 2) as 1 | 2
  };
}

/** Le o grupo `imposto/ICMSUFDest` (DIFAL EC 87/2015). */
export function parseIcmsUfDest(impostoNode: XmlNode | undefined): ICMSUFDestProps | undefined {
  const node = child(impostoNode, 'ICMSUFDest');
  if (!node) return undefined;

  const baseCalculo = num(node, 'vBCUFDest');
  const baseCalculoFcp = num(node, 'vBCFCPUFDest');
  const aliquotaFcp = num(node, 'pFCPUFDest');
  const aliquotaInterna = num(node, 'pICMSUFDest') ?? 0;
  const aliquotaInterestadual = (num(node, 'pICMSInter') ?? 12) as 4 | 7 | 12;
  const percentualPartilha = num(node, 'pICMSInterPart');

  return {
    ...(baseCalculo !== undefined ? { baseCalculo } : {}),
    ...(baseCalculoFcp !== undefined ? { baseCalculoFcp } : {}),
    ...(aliquotaFcp !== undefined ? { aliquotaFcp } : {}),
    aliquotaInterna,
    aliquotaInterestadual,
    ...(percentualPartilha !== undefined ? { percentualPartilha } : {})
  };
}
