import { CertificateProvider } from '@nfe/contracts/CertificateProvider';
import { SefazTransport } from '@nfe/contracts/SefazTransport';
import { XmlBuilder } from '@nfe/contracts/XmlBuilder';
import { XmlSigner } from '@nfe/contracts/XmlSigner';
import { SchemaValidator } from '@nfe/contracts/SchemaValidator';

export type NFeEnvironment = 'homologation' | 'production';

export type NFeConfig = {
  readonly certificate: CertificateProvider;
  readonly transport: SefazTransport;
  readonly environment: NFeEnvironment;
  readonly xmlBuilder?: XmlBuilder;
  readonly xmlSigner?: XmlSigner;
  readonly schemaValidator?: SchemaValidator;
};

export type TransmitResult = {
  readonly autorizada: boolean;
  readonly protocolo?: string;
  readonly chaveAcesso: string;
  readonly codigoStatus: string;
  readonly motivo: string;
  readonly xmlProtocolado?: string;
  readonly dataAutorizacao?: Date;
  /** NF-e assinada como foi enviada (com infNFeSupl na NFC-e). */
  readonly xmlAssinado?: string;
  /**
   * Recibo do lote quando a SEFAZ processa de forma assíncrona (cStat 103, ou envio
   * com `sincrono: false`): consulte com `consultarRecibo`.
   */
  readonly recibo?: string;
};

export type ConsultResult = {
  readonly codigoStatus: string;
  readonly motivo: string;
  readonly protocolo?: string;
  readonly dataAutorizacao?: Date;
  /** `<protNFe>` devolvido pela consulta. */
  readonly protNFe?: string;
  /** `nfeProc` montado quando a consulta recebe a NF-e assinada. */
  readonly xmlProtocolado?: string;
  /** `procEventoNFe` dos eventos vinculados (cancelamento, CC-e...), se a SEFAZ os devolver. */
  readonly eventos?: readonly string[];
};
