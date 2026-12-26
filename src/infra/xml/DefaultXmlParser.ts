import { EventoParsed, NFeParsed, XmlParser } from '@nfe/contracts/XmlParser';
import { NFeProps } from '@nfe/domain/entities/NFe';
import { ProdutoProps } from '@nfe/domain/entities/Produto';
import { NFeError } from '@nfe/shared/errors/NFeError';
import {
  XmlNode,
  attr,
  child,
  children,
  findFirst,
  int,
  num,
  parseXmlDocument,
  text,
  textOrEmpty
} from './xml-reader';
import {
  parseCofins,
  parseII,
  parseIcms,
  parseIcmsUfDest,
  parseIpi,
  parseIssqn,
  parsePis,
  parsePisCofinsSt
} from './parsers/imposto-parsers';
import {
  parseAutXml,
  parseCobranca,
  parseCompra,
  parseDestinatario,
  parseEmitente,
  parseExportacao,
  parseIdentificacao,
  parseInformacoesAdicionais,
  parseIntermediador,
  parseLocal,
  parsePagamento,
  parseProtocolo,
  parseRespTec,
  parseRetencoesTributos,
  parseSuplementar,
  parseTotaisIcms,
  parseTotaisServico,
  parseTransporte
} from './parsers/nota-parsers';
import { parseEventoXml } from './parsers/evento-parser';

function parseProduto(detNode: XmlNode, fallbackIndex: number): ProdutoProps {
  const prod = child(detNode, 'prod');
  if (!prod) {
    throw new NFeError(`XML invalido: item ${fallbackIndex} sem tag <prod>`);
  }

  const imposto = child(detNode, 'imposto');
  const numero = Number.parseInt(attr(detNode, 'nItem') ?? String(fallbackIndex), 10);
  const cest = text(prod, 'CEST');
  const valorDesconto = num(prod, 'vDesc');
  const valorFrete = num(prod, 'vFrete');
  const valorSeguro = num(prod, 'vSeg');
  const outrasDespesas = num(prod, 'vOutro');
  const ean = text(prod, 'cEAN');
  const eanTributavel = text(prod, 'cEANTrib');
  const unidadeTributavel = text(prod, 'uTrib');
  const quantidadeTributavel = num(prod, 'qTrib');
  const valorUnitarioTributavel = num(prod, 'vUnTrib');
  const codigoBarras = text(prod, 'cBarra');
  const codigoBarrasTributavel = text(prod, 'cBarraTrib');
  const nve = children(prod, 'NVE')
    .map((n) => n.text)
    .filter((t) => t.length > 0);
  const indicadorEscala = text(prod, 'indEscala') as 'S' | 'N' | undefined;
  const cnpjFabricante = text(prod, 'CNPJFab');
  const codigoBeneficioFiscal = text(prod, 'cBenef');
  const extipi = text(prod, 'EXTIPI');
  const pedido = text(prod, 'xPed');
  const itemPedido = int(prod, 'nItemPed');
  const fci = text(prod, 'nFCI');
  const valorUnitarioLiquido = num(prod, 'vUnComLiq');
  const valorTotalLiquido = num(prod, 'vProdLiq');
  const atividadeSimplesNacional = text(prod, 'cAtivSN') as
    | ProdutoProps['atividadeSimplesNacional']
    | undefined;
  const tributosAproximados = num(imposto, 'vTotTrib');
  const informacoesAdicionais = text(detNode, 'infAdProd');
  const valorItem = num(detNode, 'vItem');

  const icms = parseIcms(imposto);
  const pis = parsePis(imposto);
  const cofins = parseCofins(imposto);
  const ipi = parseIpi(imposto);
  const ii = parseII(imposto);
  const issqn = parseIssqn(imposto);
  const icmsUfDest = parseIcmsUfDest(imposto);
  const pisSt = parsePisCofinsSt(imposto, 'PISST');
  const cofinsSt = parsePisCofinsSt(imposto, 'COFINSST');

  return {
    numero: Number.isNaN(numero) ? fallbackIndex : numero,
    codigo: textOrEmpty(prod, 'cProd'),
    descricao: textOrEmpty(prod, 'xProd'),
    ncm: textOrEmpty(prod, 'NCM'),
    ...(cest !== undefined ? { cest } : {}),
    cfop: textOrEmpty(prod, 'CFOP'),
    unidade: textOrEmpty(prod, 'uCom'),
    quantidade: num(prod, 'qCom') ?? 0,
    valorUnitario: num(prod, 'vUnCom') ?? 0,
    valorTotal: num(prod, 'vProd') ?? 0,
    ...(valorDesconto !== undefined ? { valorDesconto } : {}),
    ...(valorFrete !== undefined ? { valorFrete } : {}),
    ...(valorSeguro !== undefined ? { valorSeguro } : {}),
    ...(outrasDespesas !== undefined ? { outrasDespesas } : {}),
    ...(ean !== undefined ? { ean } : {}),
    ...(eanTributavel !== undefined ? { eanTributavel } : {}),
    ...(unidadeTributavel !== undefined ? { unidadeTributavel } : {}),
    ...(quantidadeTributavel !== undefined ? { quantidadeTributavel } : {}),
    ...(valorUnitarioTributavel !== undefined ? { valorUnitarioTributavel } : {}),
    ...(codigoBarras !== undefined ? { codigoBarras } : {}),
    ...(codigoBarrasTributavel !== undefined ? { codigoBarrasTributavel } : {}),
    ...(nve.length > 0 ? { nve } : {}),
    ...(indicadorEscala !== undefined ? { indicadorEscala } : {}),
    ...(cnpjFabricante !== undefined ? { cnpjFabricante } : {}),
    ...(codigoBeneficioFiscal !== undefined ? { codigoBeneficioFiscal } : {}),
    ...(extipi !== undefined ? { extipi } : {}),
    ...(valorUnitarioLiquido !== undefined ? { valorUnitarioLiquido } : {}),
    ...(valorTotalLiquido !== undefined ? { valorTotalLiquido } : {}),
    ...(atividadeSimplesNacional !== undefined ? { atividadeSimplesNacional } : {}),
    ...(pedido !== undefined ? { pedido } : {}),
    ...(itemPedido !== undefined ? { itemPedido } : {}),
    ...(fci !== undefined ? { fci } : {}),
    ...(icms !== undefined ? { icms } : {}),
    pis,
    cofins,
    ...(ipi !== undefined ? { ipi } : {}),
    ...(icmsUfDest !== undefined ? { icmsUfDest } : {}),
    ...(ii !== undefined ? { ii } : {}),
    ...(issqn !== undefined ? { issqn } : {}),
    ...(pisSt !== undefined ? { pisSt } : {}),
    ...(cofinsSt !== undefined ? { cofinsSt } : {}),
    ...(tributosAproximados !== undefined ? { tributosAproximados } : {}),
    ...(informacoesAdicionais !== undefined ? { informacoesAdicionais } : {}),
    ...(valorItem !== undefined ? { valorItem } : {})
  };
}

/**
 * Implementacao padrao de `XmlParser` sem dependencias externas.
 * Deserializa XMLs de NFe, NFC-e (`nfeProc` ou `NFe`) e Eventos (`procEventoNFe` ou `evento`)
 * para as entidades de dominio da biblioteca.
 */
export class DefaultXmlParser implements XmlParser {
  parseNFe(xml: string): NFeParsed {
    const root = parseXmlDocument(xml);
    const nfeNode = findFirst(root, 'NFe');
    const infNFe = child(nfeNode, 'infNFe');

    if (!nfeNode || !infNFe) {
      throw new NFeError('XML invalido: tag <NFe>/<infNFe> nao encontrada');
    }

    const rawId = attr(infNFe, 'Id') ?? '';
    const chaveAcesso = rawId.replace(/^NFe/i, '');
    if (chaveAcesso.length !== 44) {
      throw new NFeError('XML invalido: chave de acesso nao encontrada em infNFe[@Id]');
    }

    const ideNode = child(infNFe, 'ide');
    const emitNode = child(infNFe, 'emit');
    if (!ideNode || !emitNode) {
      throw new NFeError('XML invalido: grupos obrigatorios <ide> ou <emit> ausentes');
    }

    const versao = attr(infNFe, 'versao') ?? '4.00';
    const identificacao = parseIdentificacao(ideNode);
    const emitente = parseEmitente(emitNode);
    const destinatario = parseDestinatario(child(infNFe, 'dest'));
    const retirada = parseLocal(child(infNFe, 'retirada'));
    const entrega = parseLocal(child(infNFe, 'entrega'));
    const autorizadosXml = parseAutXml(infNFe);
    const produtos = children(infNFe, 'det').map((det, idx) => parseProduto(det, idx + 1));
    const totalNode = child(infNFe, 'total');
    const totais = parseTotaisIcms(totalNode);
    const totaisServico = parseTotaisServico(totalNode);
    const retencoesTributos = parseRetencoesTributos(totalNode);
    const valorTotalNota = num(totalNode, 'vNFTot');
    const transporte = parseTransporte(child(infNFe, 'transp'));
    const cobranca = parseCobranca(child(infNFe, 'cobr'));
    const pagamento = parsePagamento(child(infNFe, 'pag'));
    const intermediador = parseIntermediador(child(infNFe, 'infIntermed'));
    const infAdic = parseInformacoesAdicionais(child(infNFe, 'infAdic'));
    const exportacao = parseExportacao(child(infNFe, 'exporta'));
    const compra = parseCompra(child(infNFe, 'compra'));
    const responsavelTecnico = parseRespTec(child(infNFe, 'infRespTec'));
    const protocolo = parseProtocolo(findFirst(root, 'protNFe'));
    const suplementar = parseSuplementar(child(nfeNode, 'infNFeSupl'));

    const nfe: NFeProps = {
      identificacao,
      emitente,
      ...(destinatario !== undefined ? { destinatario } : {}),
      produtos,
      transporte,
      ...(cobranca !== undefined ? { cobranca } : {}),
      pagamento,
      ...(infAdic.informacoesComplementares !== undefined
        ? { informacoesComplementares: infAdic.informacoesComplementares }
        : {}),
      ...(infAdic.informacoesFisco !== undefined
        ? { informacoesFisco: infAdic.informacoesFisco }
        : {}),
      ...(infAdic.observacoesContribuinte !== undefined
        ? { observacoesContribuinte: infAdic.observacoesContribuinte }
        : {}),
      ...(infAdic.observacoesFisco !== undefined
        ? { observacoesFisco: infAdic.observacoesFisco }
        : {}),
      ...(infAdic.processosReferenciados !== undefined
        ? { processosReferenciados: infAdic.processosReferenciados }
        : {}),
      ...(autorizadosXml !== undefined ? { autorizadosXml } : {}),
      ...(responsavelTecnico !== undefined ? { responsavelTecnico } : {}),
      ...(retirada !== undefined ? { retirada } : {}),
      ...(entrega !== undefined ? { entrega } : {}),
      ...(intermediador !== undefined ? { intermediador } : {}),
      ...(exportacao !== undefined ? { exportacao } : {}),
      ...(compra !== undefined ? { compra } : {}),
      ...(totaisServico !== undefined ? { totaisServico } : {}),
      ...(retencoesTributos !== undefined ? { retencoesTributos } : {}),
      ...(valorTotalNota !== undefined ? { valorTotalNota } : {})
    };

    const codigoNumerico = text(ideNode, 'cNF');
    const digitoVerificador = text(ideNode, 'cDV');
    const processoEmissao = text(ideNode, 'procEmi');
    const versaoProcesso = text(ideNode, 'verProc');

    return {
      versao,
      chaveAcesso,
      nfe,
      totais,
      ...(protocolo !== undefined ? { protocolo } : {}),
      ...(suplementar !== undefined ? { suplementar } : {}),
      ...(codigoNumerico !== undefined ? { codigoNumerico } : {}),
      ...(digitoVerificador !== undefined ? { digitoVerificador } : {}),
      ...(processoEmissao !== undefined ? { processoEmissao } : {}),
      ...(versaoProcesso !== undefined ? { versaoProcesso } : {})
    };
  }

  parseEvento(xml: string): EventoParsed {
    return parseEventoXml(xml);
  }
}

const defaultParser = new DefaultXmlParser();

/** Le um XML de NFe ou NFC-e (`nfeProc` ou `NFe`) usando o `DefaultXmlParser`. */
export function parseNFe(xml: string): NFeParsed {
  return defaultParser.parseNFe(xml);
}

/** Le um XML de evento (`procEventoNFe` ou `evento`) usando o `DefaultXmlParser`. */
export function parseEvento(xml: string): EventoParsed {
  return defaultParser.parseEvento(xml);
}
