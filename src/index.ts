// Core
export { NFeCore } from './core/NFeCore';
export type {
  NFeCoreConfig,
  NFeAmbiente,
  CancelaInput,
  CartaCorrecaoInput,
  InutilizaInput,
  ManifestacaoInput,
  Eventos,
  EventoInput,
  StatusServicoOpcoes,
  ConsultaReciboOpcoes,
  CscOpcoes,
  ManifestacaoLoteItem
} from './core/NFeCore';
export { EventoUseCase, resolverDestino } from './application/use-cases/EventoUseCase';
export type {
  EventoBaseInput,
  EventoEnviado,
  EventoDoLote,
  LoteEventosResult
} from './application/use-cases/EventoUseCase';
export { StatusServicoUseCase } from './application/use-cases/StatusServicoUseCase';
export { ConsultaCadastroUseCase } from './application/use-cases/ConsultaCadastroUseCase';
export type { ConsultaCadastroInput } from './application/use-cases/ConsultaCadastroUseCase';
export { ConsultaReciboUseCase } from './application/use-cases/ConsultaReciboUseCase';
export type { ConsultaReciboComProc } from './application/use-cases/ConsultaReciboUseCase';
export { CscUseCase } from './application/use-cases/CscUseCase';
export { ConsultaGtinUseCase, URL_CONSULTA_GTIN } from './application/use-cases/ConsultaGtinUseCase';
export { gtinValido, digitoGtin, normalizarGtin, prefixoGs1, SEM_GTIN } from './shared/helpers/gtin';
export {
  TabelaIbpt,
  calcularTributosAproximados,
  aplicarTributosAproximados
} from './shared/helpers/ibpt';
export type { AliquotasIbpt, TributosAproximados, TributosItem } from './shared/helpers/ibpt';
export { ValidarNFeRecebidaUseCase } from './application/use-cases/ValidarNFeRecebidaUseCase';
export type {
  ValidacaoNFeRecebida,
  SituacaoNFe
} from './application/use-cases/ValidarNFeRecebidaUseCase';
export { verificarAssinatura } from './infra/xml/verificar-assinatura';
export type { AssinaturaVerificada } from './infra/xml/verificar-assinatura';
export * from './infra/sefaz/servicos-soap';
export * from './infra/sefaz/eventos';
export type { NFeConfig, NFeEnvironment, TransmitResult, ConsultResult } from './core/types';

// Domain entities
export { NFe } from './domain/entities/NFe';
export type {
  NFeProps,
  NFeIdentificacao,
  NotaReferenciada,
  AutorizadoXml,
  ResponsavelTecnico,
  CompraGovernamentalProps,
  TotaisServicoProps,
  RetencoesTributosProps,
  VinculacaoPagamentoProps,
  ProvedorAssinaturaProps
} from './domain/entities/NFe';
export type { EmitenteProps, IdentificacaoAdicionalProps } from './domain/entities/Emitente';
export type { DestinatarioProps } from './domain/entities/Destinatario';
export type { EnderecoProps } from './domain/entities/Endereco';
export type {
  ProdutoProps,
  ICMSProps,
  ICMSEfetivoProps,
  ICMSMonofasicoProps,
  ICMSUFDestProps,
  IIProps,
  ISSQNProps,
  PISCOFINSSTProps,
  ImpostoSeletivoProps,
  PISProps,
  COFINSProps,
  IPIProps
} from './domain/entities/Produto';
export type {
  AdicaoImportacaoProps,
  DeclaracaoImportacaoProps,
  ExportacaoIndiretaProps,
  DetalheExportacaoProps,
  RastroProps,
  CreditoPresumidoProps,
  VeiculoNovoProps,
  MedicamentoProps,
  ArmamentoProps,
  CideProps,
  EncerranteProps,
  OrigemCombustivelProps,
  CombustivelProps,
  ProdutoNFFProps,
  EmbalagemProps,
  ImpostoDevolvidoProps,
  DFeReferenciadoProps,
  ObservacaoItemProps,
  IdentificacaoProdutoProps
} from './domain/entities/ProdutoDetalhes';
export type {
  IBSCBSProps,
  DiferimentoIbsCbsProps,
  ReducaoIbsCbsProps,
  EnteTributanteProps,
  TributacaoRegularProps,
  TributacaoCompraGovProps,
  MonofasiaPadraoProps,
  MonofasiaRetencaoProps,
  MonofasiaDiferimentoProps,
  MonofasiaIbsCbsProps,
  TransferenciaCreditoProps,
  AjusteCompetenciaProps,
  EstornoCreditoProps,
  CreditoPresumidoEnteProps,
  CreditoPresumidoOperacaoProps,
  CreditoPresumidoZfmProps,
  MonofasiaAdRemProps,
  MonofasiaIbsAdValoremProps,
  MonofasiaCbsAdValoremProps,
  MonofasiaBiocombustivelProps,
  TributacaoSimplesNacionalProps
} from './domain/entities/IbsCbs';
export {
  DECLARACAO_PAGAMENTO_FORNECEDOR,
  DECLARACAO_PAGAMENTO_FORNECEDOR_SEM_ACENTO
} from './domain/entities/IbsCbs';
export { assinaturaPAA } from './shared/helpers/paa';
export type { AssinaturaPAA } from './shared/helpers/paa';
export { validarRegrasIbsCbsExclusivo, validarPagamentoAntecipado } from './domain/rules/contribuinte-exclusivo-ibscbs';
export type {
  LocalProps,
  AvulsaProps,
  IntermediadorProps,
  ExportacaoProps,
  CompraProps
} from './domain/entities/Local';
export type {
  ObservacaoProps,
  ProcessoReferenciadoProps,
  FornecimentoDiarioProps,
  DeducaoCanaProps,
  CanaProps,
  DefensivoProps,
  GuiaTransitoProps,
  AgropecuarioProps
} from './domain/entities/InformacoesAdicionais';
export type {
  TransporteProps,
  VolumeProps,
  VeiculoTranspProps,
  RetencaoTransporteProps
} from './domain/entities/Transporte';
export type { PagamentoProps, FormaPagamentoProps } from './domain/entities/Pagamento';
export type { CobrancaProps, FaturaProps, DuplicataProps } from './domain/entities/Cobranca';

// Contracts (re-exported from @brasil-fiscal/core)
export type {
  CertificateProvider,
  CertificateData,
  CertificateInfo,
  SefazTransport,
  SefazRequest,
  SefazResponse,
  XmlSigner,
  SchemaValidator,
  ValidationResult,
  ValidationError
} from '@brasil-fiscal/core';
export type { XmlBuilder } from './contracts/XmlBuilder';
export type {
  XmlParser,
  NFeParsed,
  ProtocoloNFeParsed,
  TotaisIcmsParsed,
  SuplementarNFCeParsed,
  EventoParsed,
  EventoDetalheParsed,
  EventoRetornoParsed
} from './contracts/XmlParser';

// Infrastructure (re-exported from @brasil-fiscal/core)
export {
  A1CertificateProvider,
  DefaultXmlSigner,
  NodeHttpSefazTransport
} from '@brasil-fiscal/core';
export { DefaultXmlBuilder } from './infra/xml/DefaultXmlBuilder';
export { DefaultXmlParser, parseNFe, parseEvento } from './infra/xml/DefaultXmlParser';
export { XsdSchemaValidator } from './infra/schema/XsdSchemaValidator';
export type {
  SchemaDocument,
  XsdSchemaValidatorOptions
} from './infra/schema/XsdSchemaValidator';

// Use cases
export { TransmitNFeUseCase } from './application/use-cases/TransmitNFeUseCase';
export { ConsultProtocolUseCase } from './application/use-cases/ConsultProtocolUseCase';
export { DistribuicaoDFeUseCase } from './application/use-cases/DistribuicaoDFeUseCase';
export type { DistribuicaoResult, DFeDocument } from './application/use-cases/DistribuicaoDFeUseCase';
export { CancelaNFeUseCase } from './application/use-cases/CancelaNFeUseCase';
export type { EventoResult } from './application/use-cases/CancelaNFeUseCase';
export { CartaCorrecaoUseCase } from './application/use-cases/CartaCorrecaoUseCase';
export { InutilizaNFeUseCase, UFS_SEM_INUTILIZACAO } from './application/use-cases/InutilizaNFeUseCase';
export type { InutilizacaoResult } from './application/use-cases/InutilizaNFeUseCase';
export { ManifestacaoUseCase } from './application/use-cases/ManifestacaoUseCase';
export type { ManifestacaoResult, TipoManifestacao } from './application/use-cases/ManifestacaoUseCase';
export { GerarDanfeUseCase } from './application/use-cases/GerarDanfeUseCase';
export { GerarDanfeSimplificadoUseCase } from './application/use-cases/GerarDanfeSimplificadoUseCase';
export type {
  DanfeSimplificadoOpcoes,
  FormatoDanfeSimplificado
} from './application/use-cases/GerarDanfeSimplificadoUseCase';
export type { DanfeData } from './application/use-cases/GerarDanfeUseCase';
export { GerarCupomUseCase } from './application/use-cases/GerarCupomUseCase';
export type { CupomData } from './application/use-cases/GerarCupomUseCase';

// SEFAZ URLs
export {
  getSefazUrl,
  getSvcUrl,
  getEventoUrl,
  svcDoTipoEmissao,
  ibgeToUf,
  UF_AUTORIZADOR,
  UF_AUTORIZADOR_NFCE,
  UF_SVC,
  AUTORIZADOR_URLS
} from './shared/constants/sefaz-urls';
export type { SefazService, SefazEnvironment, Autorizador } from './shared/constants/sefaz-urls';
export { getAnUrl } from './shared/constants/sefaz-an-urls';
export type { AnService, AnEnvironment } from './shared/constants/sefaz-an-urls';

// Tabelas IBGE
export {
  UF_CODES,
  MUNICIPIOS,
  PAISES,
  CODIGO_PAIS_BRASIL,
  getMunicipio,
  getUfDoMunicipio,
  findCodigoMunicipio,
  getMunicipiosDaUf,
  getPais
} from './shared/constants/ibge-codes';

// Certificado
export { certInfo } from '@brasil-fiscal/core';

// NFC-e
export { buildNFCeQRCodeUrl, buildInfNFeSupl } from './shared/helpers/nfce-qrcode';
export type { NFCeQRCodeParams } from './shared/helpers/nfce-qrcode';
export { getNFCeQRCodeUrl, getNFCeConsultaUrl } from './shared/constants/nfce-urls';
export type { NFCeEnvironment } from './shared/constants/nfce-urls';

// Errors
export { NFeError } from './shared/errors/NFeError';
export { SefazRejectError } from './shared/errors/SefazRejectError';
export { DFeError, SchemaValidationError, CertificateError } from '@brasil-fiscal/core';
export { descreverCStat, tipoCStat, codigosCStat } from './shared/constants/cstat';
export type { CStatInfo, TipoCStat } from './shared/constants/cstat';
export type { FieldError } from '@brasil-fiscal/core';
