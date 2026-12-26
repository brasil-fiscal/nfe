import { NFeProps } from '@nfe/domain/entities/NFe';

/**
 * Protocolo de autorizacao da NFe/NFC-e (grupo `protNFe/infProt`).
 */
export type ProtocoloNFeParsed = {
  readonly ambiente: 1 | 2;
  readonly versaoAplicativo: string;
  readonly chaveAcesso: string;
  readonly dataRecebimento: Date;
  readonly numeroProtocolo: string;
  readonly digestValue?: string;
  readonly codigoStatus: string;
  readonly motivo: string;
};

/**
 * Totais de ICMS da nota lidos diretamente do grupo `total/ICMSTot`.
 */
export type TotaisIcmsParsed = {
  readonly baseCalculoIcms: number;
  readonly valorIcms: number;
  readonly valorIcmsDesonerado: number;
  readonly valorFcpUfDest?: number;
  readonly valorIcmsUfDest?: number;
  readonly valorIcmsUfRemet?: number;
  readonly valorFcp: number;
  readonly baseCalculoSt: number;
  readonly valorSt: number;
  readonly valorFcpSt: number;
  readonly valorFcpStRetido: number;
  readonly valorProdutos: number;
  readonly valorFrete: number;
  readonly valorSeguro: number;
  readonly valorDesconto: number;
  readonly valorII: number;
  readonly valorIpi: number;
  readonly valorIpiDevolvido: number;
  readonly valorPis: number;
  readonly valorCofins: number;
  readonly outrasDespesas: number;
  readonly valorNota: number;
  readonly valorTributosAproximados?: number;
};

/**
 * Informacoes suplementares da NFC-e (grupo `infNFeSupl`).
 */
export type SuplementarNFCeParsed = {
  readonly qrCode: string;
  readonly urlChave: string;
};

/**
 * Resultado completo da leitura de um XML de NFe ou NFC-e (`nfeProc` ou `NFe`).
 */
export type NFeParsed = {
  readonly versao: string;
  readonly chaveAcesso: string;
  readonly nfe: NFeProps;
  readonly totais: TotaisIcmsParsed;
  readonly protocolo?: ProtocoloNFeParsed;
  readonly suplementar?: SuplementarNFCeParsed;
  readonly codigoNumerico?: string;
  readonly digitoVerificador?: string;
  readonly processoEmissao?: string;
  readonly versaoProcesso?: string;
};

/**
 * Detalhe especifico do evento (grupo `infEvento/detEvento`).
 */
export type EventoDetalheParsed = {
  readonly descricao: string;
  /** nProt — protocolo da NFe/NFC-e no evento de cancelamento (110111). */
  readonly numeroProtocolo?: string;
  /** xJust — justificativa no cancelamento ou manifestacao. */
  readonly justificativa?: string;
  /** xCorrecao — texto da Carta de Correcao (110110). */
  readonly correcao?: string;
  /** xCondUso — condicao de uso da Carta de Correcao. */
  readonly condicaoUso?: string;
};

/**
 * Retorno homologado pela SEFAZ no evento (grupo `retEvento/infEvento`).
 */
export type EventoRetornoParsed = {
  readonly ambiente?: 1 | 2;
  readonly versaoAplicativo?: string;
  readonly codigoOrgao?: string;
  readonly codigoStatus: string;
  readonly motivo: string;
  readonly chaveAcesso?: string;
  readonly tipoEvento?: string;
  readonly descricaoEvento?: string;
  readonly sequencia?: number;
  readonly dataRegistro?: Date;
  readonly numeroProtocolo?: string;
};

/**
 * Resultado da leitura de um XML de evento (`procEventoNFe` ou `evento`).
 */
export type EventoParsed = {
  readonly id?: string;
  readonly versao: string;
  readonly codigoOrgao: string;
  readonly ambiente: 1 | 2;
  readonly cnpj?: string;
  readonly cpf?: string;
  readonly chaveAcesso: string;
  readonly dataEvento: Date;
  readonly tipoEvento: string;
  readonly sequencia: number;
  readonly versaoEvento?: string;
  readonly detalhe: EventoDetalheParsed;
  readonly retorno?: EventoRetornoParsed;
};

/**
 * Contrato plugavel para leitura (deserializacao) de XMLs de NFe, NFC-e e Eventos.
 */
export interface XmlParser {
  parseNFe(xml: string): NFeParsed;
  parseEvento(xml: string): EventoParsed;
}
