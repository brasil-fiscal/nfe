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
  readonly manifestar: Manifestar;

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
        manifestacaoUseCase.naoRealizada(input)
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
      qrCodeVersao: this.qrCodeVersao
    });
    return useCase.execute(nfeComAmbiente);
  }

  async consultarProtocolo(chaveAcesso: string): Promise<ConsultResult> {
    const useCase = new ConsultProtocolUseCase({
      certificate: this.certificate,
      transport: this.transport,
      environment: this.environment,
      contribuinteExclusivoIbsCbs: this.contribuinteExclusivoIbsCbs
    });
    return useCase.execute(chaveAcesso);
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

  async distribuicaoPorNSU(
    cnpj: string,
    ultNSU?: string
  ): Promise<DistribuicaoResult> {
    const useCase = new DistribuicaoDFeUseCase({
      certificate: this.certificate,
      transport: this.transport,
      environment: this.environment
    });
    return useCase.consultarPorNSU(cnpj, this.uf, ultNSU);
  }

  async distribuicaoPorChave(
    cnpj: string,
    chaveAcesso: string
  ): Promise<DistribuicaoResult> {
    const useCase = new DistribuicaoDFeUseCase({
      certificate: this.certificate,
      transport: this.transport,
      environment: this.environment
    });
    return useCase.consultarPorChave(cnpj, this.uf, chaveAcesso);
  }

  async danfe(xmlAutorizado: string): Promise<Buffer> {
    const useCase = new GerarDanfeUseCase();
    return useCase.execute(xmlAutorizado);
  }
}
