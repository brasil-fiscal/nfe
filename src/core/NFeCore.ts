import { A1CertificateProvider } from '@nfe/infra/certificate/A1CertificateProvider';
import { DefaultXmlBuilder } from '@nfe/infra/xml/DefaultXmlBuilder';
import { DefaultXmlSigner } from '@nfe/infra/xml/DefaultXmlSigner';
import { NodeHttpSefazTransport } from '@nfe/infra/sefaz/NodeHttpSefazTransport';
import { CertificateProvider, CertificateInfo } from '@nfe/contracts/CertificateProvider';
import { parseCertificateInfo } from '@brasil-fiscal/core';
import { XmlBuilder } from '@nfe/contracts/XmlBuilder';
import { XmlSigner } from '@nfe/contracts/XmlSigner';
import { SefazTransport } from '@nfe/contracts/SefazTransport';
import { TransmitNFeUseCase } from '@nfe/application/use-cases/TransmitNFeUseCase';
import { ConsultProtocolUseCase } from '@nfe/application/use-cases/ConsultProtocolUseCase';
import { CancelaNFeUseCase } from '@nfe/application/use-cases/CancelaNFeUseCase';
import { CartaCorrecaoUseCase } from '@nfe/application/use-cases/CartaCorrecaoUseCase';
import { InutilizaNFeUseCase } from '@nfe/application/use-cases/InutilizaNFeUseCase';
import { DistribuicaoDFeUseCase } from '@nfe/application/use-cases/DistribuicaoDFeUseCase';
import { ManifestacaoUseCase } from '@nfe/application/use-cases/ManifestacaoUseCase';
import { GerarDanfeUseCase } from '@nfe/application/use-cases/GerarDanfeUseCase';
import {
  GerarDanfeSimplificadoUseCase,
  DanfeSimplificadoOpcoes
} from '@nfe/application/use-cases/GerarDanfeSimplificadoUseCase';
import {
  StatusServicoUseCase,
  StatusServicoResult
} from '@nfe/application/use-cases/StatusServicoUseCase';
import {
  ConsultaCadastroUseCase,
  ConsultaCadastroInput,
  ConsultaCadastroResult
} from '@nfe/application/use-cases/ConsultaCadastroUseCase';
import {
  ConsultaReciboUseCase,
  ConsultaReciboComProc
} from '@nfe/application/use-cases/ConsultaReciboUseCase';
import { CscUseCase, CscResult } from '@nfe/application/use-cases/CscUseCase';
import { ConsultaGtinUseCase, ConsultaGtinResult } from '@nfe/application/use-cases/ConsultaGtinUseCase';
import type { LoteEventosResult } from '@nfe/application/use-cases/EventoUseCase';
import {
  ValidarNFeRecebidaUseCase,
  ValidacaoNFeRecebida
} from '@nfe/application/use-cases/ValidarNFeRecebidaUseCase';
import {
  EventoUseCase,
  EventoBaseInput,
  EventoEnviado
} from '@nfe/application/use-cases/EventoUseCase';
import * as ev from '@nfe/infra/sefaz/eventos';
import type { ContextoEvento, DetalheEvento } from '@nfe/infra/sefaz/eventos';
import { NFeEnvironment, TransmitResult, ConsultResult } from '@nfe/core/types';
import { NFeError } from '@nfe/shared/errors/NFeError';
import { NFeProps } from '@nfe/domain/entities/NFe';
import type { EventoResult } from '@nfe/application/use-cases/CancelaNFeUseCase';
import type { InutilizacaoResult } from '@nfe/application/use-cases/InutilizaNFeUseCase';
import type { DistribuicaoResult } from '@nfe/application/use-cases/DistribuicaoDFeUseCase';
import type { ManifestacaoResult } from '@nfe/application/use-cases/ManifestacaoUseCase';

export type NFeAmbiente = 'homologacao' | 'producao';

export type NFeCoreConfig = {
  readonly pfx: Buffer;
  readonly senha: string;
  readonly ambiente: NFeAmbiente;
  readonly uf: string;
  readonly xmlBuilder?: XmlBuilder;
  readonly xmlSigner?: XmlSigner;
  readonly transport?: SefazTransport;
  readonly certificate?: CertificateProvider;
  readonly cIdToken?: string;
  readonly csc?: string;
  /**
   * Emitente contribuinte exclusivo do IBS/CBS, sem IE (NT 2026.007): emissão,
   * consulta, cancelamento e CC-e vão para a SVRS. Na emissão, a NF-e sem
   * `emitente.inscricaoEstadual` já é roteada para a SVRS mesmo sem esta opção.
   */
  readonly contribuinteExclusivoIbsCbs?: boolean;
  /**
   * Versão do QR Code da NFC-e (NT 2025.001). Default: 2 quando há `cIdToken` e `csc`;
   * 3 sem CSC. Emitente CPF usa sempre a 3.
   */
  readonly qrCodeVersao?: 2 | 3;
  /**
   * `false` transmite com indSinc=0: a SEFAZ devolve um recibo, consultado depois
   * com `consultarRecibo`. Default: síncrono.
   * @deprecated A NT 2023.002 v1.02 elimina a autorização assíncrona (rejeição 129):
   *   testes até 01/02/2027, produção em 05/04/2027. Use o envio síncrono (default).
   */
  readonly sincrono?: boolean;
};

export type StatusServicoOpcoes = {
  /** UF consultada. Default: a do core. */
  readonly uf?: string;
  readonly modelo?: '55' | '65';
  /** Consulta o SVC da UF (true) ou um SVC específico. */
  readonly svc?: 'SVC-AN' | 'SVC-RS' | true;
};

export type ConsultaReciboOpcoes = {
  readonly modelo?: '55' | '65';
  readonly svc?: 'SVC-AN' | 'SVC-RS';
  /** NF-e assinadas do lote, para devolver o nfeProc das autorizadas. */
  readonly nfesAssinadas?: readonly string[];
};

export type CscOpcoes = {
  readonly cnpj: string;
  readonly operacao: 'consultar' | 'novo' | 'revogar';
  readonly idCsc?: string;
  readonly csc?: string;
};

export type ManifestacaoLoteItem = {
  readonly chaveAcesso: string;
  readonly tipo: ev.TipoManifestacaoEvento;
  readonly justificativa?: string;
};

export type CancelaInput = {
  readonly chaveAcesso: string;
  readonly cnpj: string;
  readonly protocolo: string;
  readonly justificativa: string;
};

export type CartaCorrecaoInput = {
  readonly chaveAcesso: string;
  readonly cnpj: string;
  readonly correcao: string;
  readonly sequencia?: number;
};

export type InutilizaInput = {
  readonly cnpj: string;
  readonly uf?: string;
  readonly ano: number;
  readonly serie: number;
  readonly numeroInicial: number;
  readonly numeroFinal: number;
  readonly justificativa: string;
  /** 55 (default) ou 65. */
  readonly modelo?: '55' | '65';
};

export type ManifestacaoInput = {
  readonly chaveAcesso: string;
  readonly cnpj: string;
  readonly justificativa?: string;
};

type Manifestar = {
  confirmar(input: ManifestacaoInput): Promise<ManifestacaoResult>;
  ciencia(input: ManifestacaoInput): Promise<ManifestacaoResult>;
  desconhecer(input: ManifestacaoInput): Promise<ManifestacaoResult>;
  naoRealizada(input: ManifestacaoInput): Promise<ManifestacaoResult>;
  /** Até 20 manifestações num único envio ao Ambiente Nacional. */
  lote(cnpj: string, itens: readonly ManifestacaoLoteItem[]): Promise<LoteEventosResult>;
};

/** Entrada de um evento tipado: campos do evento + chave, autor e sequência. */
export type EventoInput<T> = T & EventoBaseInput;
type Enviar<T> = (input: EventoInput<T>) => Promise<EventoEnviado>;

/**
 * Eventos da NF-e/NFC-e além de cancelamento, CC-e e manifestação. Cada método
 * escolhe o destino (UF, Ambiente Nacional ou SVRS) e o cOrgao do evento.
 */
export type Eventos = {
  /** Qualquer evento, com o `detEvento` montado por você. */
  enviar(input: EventoBaseInput & { montar: (ctx: ContextoEvento) => DetalheEvento }): Promise<EventoEnviado>;
  /** Até 20 eventos (mesmo destino) num único envio; rejeições vêm por evento. */
  lote(
    inputs: readonly (EventoBaseInput & { montar: (ctx: ContextoEvento) => DetalheEvento })[]
  ): Promise<LoteEventosResult>;
  manifestacao: Enviar<ev.ManifestacaoEventoInput>;
  // Reforma Tributária (NT 2025.002 / 2026.011 / 2026.006)
  pagamentoIntegral: Enviar<ev.PagamentoIntegralInput>;
  importacaoZfmNaoConvertida: Enviar<ev.ImportacaoZfmNaoConvertidaInput>;
  bemNaoInternalizado: Enviar<ev.BemNaoInternalizadoInput>;
  perecimentoFornecedor: Enviar<ev.PerecimentoFornecedorInput>;
  fornecimentoNaoRealizado: Enviar<ev.FornecimentoNaoRealizadoInput>;
  previsaoEntrega: Enviar<ev.PrevisaoEntregaInput>;
  pagamentoAntecipado: Enviar<ev.PagamentoAntecipadoInput>;
  apropriacaoCreditoPresumido: Enviar<ev.ApropriacaoCreditoPresumidoInput>;
  estornoCreditoPresumidoNota: Enviar<ev.EstornoCreditoPresumidoNotaInput>;
  estornoCreditoPresumidoEvento: Enviar<ev.EstornoCreditoPresumidoEventoInput>;
  creditoCbsDevolucao: Enviar<ev.CreditoCbsDevolucaoInput>;
  perecimentoAdquirente: Enviar<ev.PerecimentoAdquirenteInput>;
  aceiteDebitoNotaCredito: Enviar<ev.AceiteInput>;
  aceiteCreditoNotaDebito: Enviar<ev.AceiteInput>;
  imobilizacao: Enviar<ev.ImobilizacaoInput>;
  creditoCombustivel: Enviar<ev.CreditoCombustivelInput>;
  estornoCreditoCombustivel: Enviar<ev.EstornoCreditoCombustivelInput>;
  creditoAtividade: Enviar<ev.CreditoAtividadeInput>;
  estornoCreditoAtividade: Enviar<ev.EstornoCreditoAtividadeInput>;
  estornoCreditoAtividadeAutomatico: Enviar<ev.CreditoAtividadeInput>;
  ibsEntradaAreaIncentivada: Enviar<ev.IbsEntradaAreaIncentivadaInput>;
  participacaoConsorcio: Enviar<ev.ParticipacaoConsorcioInput>;
  estornoCreditoGenerico: Enviar<ev.CreditoAtividadeInput>;
  transferenciaCredito: Enviar<ev.TransferenciaCreditoInput>;
  cancelamentoEvento: Enviar<ev.CancelamentoEventoInput>;
  vinculacaoPagamento: Enviar<ev.VinculacaoPagamentoInput>;
  // Operação
  cancelamentoSubstituicao: Enviar<ev.CancelamentoSubstituicaoInput>;
  comprovanteEntrega: Enviar<ev.ComprovanteEntregaInput>;
  cancelamentoComprovanteEntrega: Enviar<ev.CancelamentoProtocoloEventoInput>;
  insucessoEntrega: Enviar<ev.InsucessoEntregaInput>;
  cancelamentoInsucessoEntrega: Enviar<ev.CancelamentoProtocoloEventoInput>;
  epec: Enviar<ev.EpecInput>;
  atorInteressado: Enviar<ev.AtorInteressadoInput>;
  conciliacaoFinanceira: Enviar<ev.ConciliacaoFinanceiraInput>;
  cancelamentoConciliacaoFinanceira: Enviar<ev.CancelamentoProtocoloEventoInput>;
  pedidoProrrogacao: Enviar<ev.PedidoProrrogacaoInput>;
  cancelamentoProrrogacao: Enviar<ev.CancelamentoProrrogacaoInput>;
};

function toEnvironment(ambiente: NFeAmbiente): NFeEnvironment {
  return ambiente === 'homologacao' ? 'homologation' : 'production';
}

export class NFeCore {
  private readonly certificate: CertificateProvider;
  private readonly xmlBuilder: XmlBuilder;
  private readonly xmlSigner: XmlSigner;
  private readonly transport: SefazTransport;
  private readonly environment: NFeEnvironment;
  private readonly uf: string;
  private readonly cIdToken?: string;
  private readonly csc?: string;
  private readonly contribuinteExclusivoIbsCbs: boolean;
  private readonly qrCodeVersao?: 2 | 3;
  private readonly sincrono: boolean;
  readonly manifestar: Manifestar;
  readonly eventos: Eventos;

  private constructor(config: NFeCoreConfig) {
    this.certificate = config.certificate ?? new A1CertificateProvider(config.pfx, config.senha);
    this.xmlBuilder = config.xmlBuilder ?? new DefaultXmlBuilder();
    this.xmlSigner = config.xmlSigner ?? new DefaultXmlSigner();
    this.transport = config.transport ?? new NodeHttpSefazTransport();
    this.environment = toEnvironment(config.ambiente);
    this.uf = config.uf;
    this.cIdToken = config.cIdToken;
    this.csc = config.csc;
    this.contribuinteExclusivoIbsCbs = config.contribuinteExclusivoIbsCbs === true;
    this.qrCodeVersao = config.qrCodeVersao;
    this.sincrono = config.sincrono !== false;

    const manifestacaoUseCase = new ManifestacaoUseCase({
      certificate: this.certificate,
      transport: this.transport,
      xmlSigner: this.xmlSigner,
      environment: this.environment
    });

    this.manifestar = {
      confirmar: (input: ManifestacaoInput): Promise<ManifestacaoResult> =>
        manifestacaoUseCase.confirmar(input),
      ciencia: (input: ManifestacaoInput): Promise<ManifestacaoResult> =>
        manifestacaoUseCase.ciencia(input),
      desconhecer: (input: ManifestacaoInput): Promise<ManifestacaoResult> =>
        manifestacaoUseCase.desconhecer(input),
      naoRealizada: (input: ManifestacaoInput): Promise<ManifestacaoResult> =>
        manifestacaoUseCase.naoRealizada(input),
      lote: (cnpj: string, itens: readonly ManifestacaoLoteItem[]): Promise<LoteEventosResult> =>
        this.eventos.lote(
          itens.map((i) => ({
            chaveAcesso: i.chaveAcesso,
            autor: cnpj,
            montar: (): DetalheEvento => ev.manifestacao(i)
          }))
        )
    };
    this.eventos = this.criarEventos();
  }

  private criarEventos(): Eventos {
    const useCase = new EventoUseCase({
      certificate: this.certificate,
      transport: this.transport,
      xmlSigner: this.xmlSigner,
      environment: this.environment,
      uf: this.uf,
      contribuinteExclusivoIbsCbs: this.contribuinteExclusivoIbsCbs
    });
    const de =
      <T>(montar: (i: T, ctx: ContextoEvento) => DetalheEvento): Enviar<T> =>
        (input: EventoInput<T>): Promise<EventoEnviado> =>
          useCase.execute({ ...input, montar: (ctx) => montar(input, ctx) });
    return {
      enviar: (input) => useCase.execute(input),
      lote: (inputs) => useCase.executeLote(inputs),
      manifestacao: de(ev.manifestacao),
      pagamentoIntegral: de(ev.pagamentoIntegral),
      importacaoZfmNaoConvertida: de(ev.importacaoZfmNaoConvertida),
      bemNaoInternalizado: de(ev.bemNaoInternalizado),
      perecimentoFornecedor: de(ev.perecimentoFornecedor),
      fornecimentoNaoRealizado: de(ev.fornecimentoNaoRealizado),
      previsaoEntrega: de(ev.previsaoEntrega),
      pagamentoAntecipado: de(ev.pagamentoAntecipado),
      apropriacaoCreditoPresumido: de(ev.apropriacaoCreditoPresumido),
      estornoCreditoPresumidoNota: de(ev.estornoCreditoPresumidoNota),
      estornoCreditoPresumidoEvento: de(ev.estornoCreditoPresumidoEvento),
      creditoCbsDevolucao: de(ev.creditoCbsDevolucao),
      perecimentoAdquirente: de(ev.perecimentoAdquirente),
      aceiteDebitoNotaCredito: de(ev.aceiteDebitoNotaCredito),
      aceiteCreditoNotaDebito: de(ev.aceiteCreditoNotaDebito),
      imobilizacao: de(ev.imobilizacao),
      creditoCombustivel: de(ev.creditoCombustivel),
      estornoCreditoCombustivel: de(ev.estornoCreditoCombustivel),
      creditoAtividade: de(ev.creditoAtividade),
      estornoCreditoAtividade: de(ev.estornoCreditoAtividade),
      estornoCreditoAtividadeAutomatico: de(ev.estornoCreditoAtividadeAutomatico),
      ibsEntradaAreaIncentivada: de(ev.ibsEntradaAreaIncentivada),
      participacaoConsorcio: de(ev.participacaoConsorcio),
      estornoCreditoGenerico: de(ev.estornoCreditoGenerico),
      transferenciaCredito: de(ev.transferenciaCredito),
      cancelamentoEvento: de(ev.cancelamentoEvento),
      vinculacaoPagamento: de(ev.vinculacaoPagamento),
      cancelamentoSubstituicao: de(ev.cancelamentoSubstituicao),
      comprovanteEntrega: de(ev.comprovanteEntrega),
      cancelamentoComprovanteEntrega: de(ev.cancelamentoComprovanteEntrega),
      insucessoEntrega: de(ev.insucessoEntrega),
      cancelamentoInsucessoEntrega: de(ev.cancelamentoInsucessoEntrega),
      epec: de(ev.epec),
      atorInteressado: de(ev.atorInteressado),
      conciliacaoFinanceira: de(ev.conciliacaoFinanceira),
      cancelamentoConciliacaoFinanceira: de(ev.cancelamentoConciliacaoFinanceira),
      pedidoProrrogacao: de(ev.pedidoProrrogacao),
      cancelamentoProrrogacao: de(ev.cancelamentoProrrogacao)
    };
  }

  static create(config: NFeCoreConfig): NFeCore {
    return new NFeCore(config);
  }

  /**
   * Dados do certificado configurado: titular, CNPJ/CPF, emissor, validade e
   * quantos dias faltam para vencer.
   */
  async certificado(): Promise<CertificateInfo> {
    const cert = await this.certificate.load();
    return cert.info ?? parseCertificateInfo(cert.certPem);
  }

  async transmitir(nfe: NFeProps): Promise<TransmitResult> {
    const ambiente = (nfe.identificacao?.ambiente ?? (this.environment === 'production' ? 1 : 2)) as 1 | 2;
    const modelo = nfe.identificacao.modelo ?? '55';
    // CSC só é exigido no QR Code v2 (NT 2025.001: a v3 dispensa o CSC).
    if (modelo === '65' && this.qrCodeVersao === 2 && !nfe.emitente?.cpf && (!this.cIdToken || !this.csc)) {
      throw new NFeError('cIdToken e csc sao obrigatorios para o QR Code v2 da NFC-e (modelo 65)');
    }
    const nfeComAmbiente: NFeProps = {
      ...nfe,
      identificacao: {
        ...nfe.identificacao,
        ambiente
      }
    };

    const useCase = new TransmitNFeUseCase({
      xmlBuilder: this.xmlBuilder,
      xmlSigner: this.xmlSigner,
      certificate: this.certificate,
      transport: this.transport,
      environment: this.environment,
      uf: this.uf,
      cIdToken: this.cIdToken,
      csc: this.csc,
      contribuinteExclusivoIbsCbs: this.contribuinteExclusivoIbsCbs,
      qrCodeVersao: this.qrCodeVersao,
      sincrono: this.sincrono
    });
    return useCase.execute(nfeComAmbiente);
  }

  private servicoDeps(): { certificate: CertificateProvider; transport: SefazTransport; environment: NFeEnvironment } {
    return { certificate: this.certificate, transport: this.transport, environment: this.environment };
  }

  /** Status do webservice de autorização (cStat 107 = em operação). */
  async statusServico(opcoes: StatusServicoOpcoes = {}): Promise<StatusServicoResult> {
    return new StatusServicoUseCase(this.servicoDeps()).execute({
      uf: opcoes.uf ?? this.uf,
      modelo: opcoes.modelo,
      svc: opcoes.svc,
      contribuinteExclusivoIbsCbs: this.contribuinteExclusivoIbsCbs
    });
  }

  /** Consulta cadastro de contribuinte (por CNPJ, IE ou CPF) na UF informada. */
  async consultarCadastro(input: ConsultaCadastroInput): Promise<ConsultaCadastroResult> {
    return new ConsultaCadastroUseCase(this.servicoDeps()).execute(input);
  }

  /** Resultado de um lote assíncrono (recibo devolvido pela transmissão). */
  async consultarRecibo(recibo: string, opcoes: ConsultaReciboOpcoes = {}): Promise<ConsultaReciboComProc> {
    return new ConsultaReciboUseCase(this.servicoDeps()).execute({
      recibo,
      uf: this.uf,
      contribuinteExclusivoIbsCbs: this.contribuinteExclusivoIbsCbs,
      ...opcoes
    });
  }

  /**
   * Confere uma NF-e recebida: assinatura, certificado do emitente, protocolo do
   * XML e situação atual na SEFAZ (com `consultarSefaz: false`, só o offline).
   */
  async validarNFeRecebida(
    xml: string,
    opcoes: { readonly consultarSefaz?: boolean } = {}
  ): Promise<ValidacaoNFeRecebida> {
    return new ValidarNFeRecebidaUseCase({
      consultarProtocolo: (chave) => this.consultarProtocolo(chave)
    }).execute({ xml, consultarSefaz: opcoes.consultarSefaz });
  }

  /** GTIN no Cadastro Centralizado de GTIN (descrição, NCM e CEST do dono da marca). */
  async consultarGtin(gtin: string): Promise<ConsultaGtinResult> {
    return new ConsultaGtinUseCase(this.servicoDeps()).execute(gtin);
  }

  /** Administração do CSC da NFC-e (consultar, novo, revogar), nas UFs com webservice. */
  async gerenciarCsc(opcoes: CscOpcoes): Promise<CscResult> {
    return new CscUseCase(this.servicoDeps()).execute({ uf: this.uf, ...opcoes });
  }

  /**
   * Situação da NF-e na SEFAZ. Com a NF-e assinada, devolve também o `nfeProc`
   * quando ela está autorizada.
   */
  async consultarProtocolo(chaveAcesso: string, nfeAssinada?: string): Promise<ConsultResult> {
    const useCase = new ConsultProtocolUseCase({
      certificate: this.certificate,
      transport: this.transport,
      environment: this.environment,
      contribuinteExclusivoIbsCbs: this.contribuinteExclusivoIbsCbs
    });
    return useCase.execute(chaveAcesso, nfeAssinada);
  }

  async cancelar(input: CancelaInput): Promise<EventoResult> {
    const useCase = new CancelaNFeUseCase({
      certificate: this.certificate,
      transport: this.transport,
      xmlSigner: this.xmlSigner,
      environment: this.environment,
      contribuinteExclusivoIbsCbs: this.contribuinteExclusivoIbsCbs
    });
    return useCase.execute(input);
  }

  async cartaCorrecao(input: CartaCorrecaoInput): Promise<EventoResult> {
    const useCase = new CartaCorrecaoUseCase({
      certificate: this.certificate,
      transport: this.transport,
      xmlSigner: this.xmlSigner,
      environment: this.environment,
      contribuinteExclusivoIbsCbs: this.contribuinteExclusivoIbsCbs
    });
    return useCase.execute(input);
  }

  async inutilizar(input: InutilizaInput): Promise<InutilizacaoResult> {
    const useCase = new InutilizaNFeUseCase({
      certificate: this.certificate,
      transport: this.transport,
      xmlSigner: this.xmlSigner,
      environment: this.environment
    });
    return useCase.execute({
      ...input,
      uf: input.uf ?? this.uf
    });
  }

  /**
   * Consulta documentos fiscais a partir de um NSU (distNSU).
   * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
   */
  async distribuicaoPorNSU(documento: string, ultNSU?: string): Promise<DistribuicaoResult> {
    const useCase = new DistribuicaoDFeUseCase({
      certificate: this.certificate,
      transport: this.transport,
      environment: this.environment
    });
    return useCase.consultarPorNSU(documento, this.uf, ultNSU);
  }

  /**
   * Consulta um documento fiscal especifico pelo seu NSU (consNSU).
   * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
   */
  async distribuicaoPorNSUEspecifico(documento: string, nsu: string): Promise<DistribuicaoResult> {
    const useCase = new DistribuicaoDFeUseCase({
      certificate: this.certificate,
      transport: this.transport,
      environment: this.environment
    });
    return useCase.consultarPorNSUEspecifico(documento, this.uf, nsu);
  }

  /**
   * Consulta um documento fiscal especifico pela chave de acesso (consChNFe).
   * Aceita CNPJ (14 posicoes) ou CPF (11 digitos).
   */
  async distribuicaoPorChave(documento: string, chaveAcesso: string): Promise<DistribuicaoResult> {
    const useCase = new DistribuicaoDFeUseCase({
      certificate: this.certificate,
      transport: this.transport,
      environment: this.environment
    });
    return useCase.consultarPorChave(documento, this.uf, chaveAcesso);
  }

  /**
   * DANFE Simplificado (operações fora do estabelecimento) ou, com
   * `formato: 'etiqueta'`, o DANFE Simplificado – Etiqueta (NT 2020.004).
   */
  async danfeSimplificado(xmlAutorizado: string, opcoes: DanfeSimplificadoOpcoes = {}): Promise<Buffer> {
    return new GerarDanfeSimplificadoUseCase().execute(xmlAutorizado, opcoes);
  }

  async danfe(xmlAutorizado: string): Promise<Buffer> {
    const useCase = new GerarDanfeUseCase();
    return useCase.execute(xmlAutorizado);
  }
}
