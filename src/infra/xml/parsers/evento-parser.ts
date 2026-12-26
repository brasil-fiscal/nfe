import { EventoDetalheParsed, EventoParsed, EventoRetornoParsed } from '@nfe/contracts/XmlParser';
import { NFeError } from '@nfe/shared/errors/NFeError';
import {
  XmlNode,
  attr,
  child,
  findFirst,
  int,
  parseXmlDate,
  parseXmlDocument,
  text,
  textOrEmpty
} from '../xml-reader';

function parseEventoDetalhe(detEventoNode: XmlNode | undefined): EventoDetalheParsed {
  const numeroProtocolo = text(detEventoNode, 'nProt');
  const justificativa = text(detEventoNode, 'xJust');
  const correcao = text(detEventoNode, 'xCorrecao');
  const condicaoUso = text(detEventoNode, 'xCondUso');

  return {
    descricao: textOrEmpty(detEventoNode, 'descEvento'),
    ...(numeroProtocolo !== undefined ? { numeroProtocolo } : {}),
    ...(justificativa !== undefined ? { justificativa } : {}),
    ...(correcao !== undefined ? { correcao } : {}),
    ...(condicaoUso !== undefined ? { condicaoUso } : {})
  };
}

function parseEventoRetorno(retEventoNode: XmlNode | undefined): EventoRetornoParsed | undefined {
  const infEvento = child(retEventoNode, 'infEvento');
  if (!infEvento) return undefined;

  const ambiente = int(infEvento, 'tpAmb') as 1 | 2 | undefined;
  const versaoAplicativo = text(infEvento, 'verAplic');
  const codigoOrgao = text(infEvento, 'cOrgao');
  const chaveAcesso = text(infEvento, 'chNFe');
  const tipoEvento = text(infEvento, 'tpEvento');
  const descricaoEvento = text(infEvento, 'xEvento');
  const sequencia = int(infEvento, 'nSeqEvento');
  const dataRegistro = parseXmlDate(text(infEvento, 'dhRegEvento'));
  const numeroProtocolo = text(infEvento, 'nProt');

  return {
    ...(ambiente !== undefined ? { ambiente } : {}),
    ...(versaoAplicativo !== undefined ? { versaoAplicativo } : {}),
    ...(codigoOrgao !== undefined ? { codigoOrgao } : {}),
    codigoStatus: textOrEmpty(infEvento, 'cStat'),
    motivo: textOrEmpty(infEvento, 'xMotivo'),
    ...(chaveAcesso !== undefined ? { chaveAcesso } : {}),
    ...(tipoEvento !== undefined ? { tipoEvento } : {}),
    ...(descricaoEvento !== undefined ? { descricaoEvento } : {}),
    ...(sequencia !== undefined ? { sequencia } : {}),
    ...(dataRegistro !== undefined ? { dataRegistro } : {}),
    ...(numeroProtocolo !== undefined ? { numeroProtocolo } : {})
  };
}

/**
 * Le um XML de evento de NFe/NFC-e (`procEventoNFe`, `envEvento` ou `evento`).
 * Suporta cancelamento (110111), Carta de Correcao (110110), manifestacao (2102xx)
 * e demais eventos do leiaute SEFAZ.
 */
export function parseEventoXml(xml: string): EventoParsed {
  const root = parseXmlDocument(xml);
  const eventoNode = findFirst(root, 'evento');
  const infEvento = child(eventoNode, 'infEvento');

  if (!eventoNode || !infEvento) {
    throw new NFeError('XML de evento invalido: tag <evento>/<infEvento> nao encontrada');
  }

  const chaveAcesso = text(infEvento, 'chNFe');
  if (!chaveAcesso || chaveAcesso.length !== 44) {
    throw new NFeError('XML de evento invalido: chNFe ausente ou diferente de 44 digitos');
  }

  const id = attr(infEvento, 'Id');
  const versao = attr(eventoNode, 'versao') ?? attr(root, 'versao') ?? '1.00';
  const cnpj = text(infEvento, 'CNPJ');
  const cpf = text(infEvento, 'CPF');
  const versaoEvento = text(infEvento, 'verEvento');
  const retEventoNode = findFirst(root, 'retEvento');
  const retorno = parseEventoRetorno(retEventoNode);

  return {
    ...(id !== undefined ? { id } : {}),
    versao,
    codigoOrgao: textOrEmpty(infEvento, 'cOrgao'),
    ambiente: (int(infEvento, 'tpAmb') ?? 2) as 1 | 2,
    ...(cnpj !== undefined ? { cnpj } : {}),
    ...(cpf !== undefined ? { cpf } : {}),
    chaveAcesso,
    dataEvento: parseXmlDate(text(infEvento, 'dhEvento')) ?? new Date(0),
    tipoEvento: textOrEmpty(infEvento, 'tpEvento'),
    sequencia: int(infEvento, 'nSeqEvento') ?? 1,
    ...(versaoEvento !== undefined ? { versaoEvento } : {}),
    detalhe: parseEventoDetalhe(child(infEvento, 'detEvento')),
    ...(retorno !== undefined ? { retorno } : {})
  };
}
