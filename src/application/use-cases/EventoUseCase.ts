import { CertificateProvider } from '@nfe/contracts/CertificateProvider';
import { SefazTransport } from '@nfe/contracts/SefazTransport';
import { XmlSigner } from '@nfe/contracts/XmlSigner';
import { NFeEnvironment } from '@nfe/core/types';
import { NFeError } from '@nfe/shared/errors/NFeError';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import {
  getEventoUrl,
  getSefazUrl,
  ibgeToUf,
  SefazEnvironment,
  UF_AUTORIZADOR_NFCE
} from '@nfe/shared/constants/sefaz-urls';
import { getAnUrl } from '@nfe/shared/constants/sefaz-an-urls';
import { UF_CODES } from '@nfe/shared/constants/ibge-codes';
import { extractSoapBody } from '@nfe/infra/sefaz/soap';
import { formatDate } from '@nfe/infra/xml/xml-helper';
import {
  wrapEventoSoapEnvelope,
  parseEventoResponse,
  EventoResult
} from '@nfe/infra/sefaz/evento-soap';
import {
  buildEventoXml,
  ContextoEvento,
  DestinoEvento,
  DetalheEvento
} from '@nfe/infra/sefaz/eventos';
import { CHAVE_ACESSO, CNPJ_FORMATO } from '@nfe/shared/helpers/documento';
import { protocolarEvento, protocolarSePossivel } from '@nfe/infra/sefaz/servicos-soap';

const NFE_NAMESPACE = 'http://www.portalfiscal.inf.br/nfe';

/** EPEC da NFC-e: só SP autoriza, em WS próprio (operação RecepcaoEvento). */
const EPEC_NFCE_SP: Record<SefazEnvironment, string> = {
  homologacao: 'https://homologacao.nfce.epec.fazenda.sp.gov.br/EPECws/RecepcaoEPEC.asmx',
  producao: 'https://nfce.epec.fazenda.sp.gov.br/EPECws/RecepcaoEPEC.asmx'
};

/** Versão do aplicativo informada nos eventos que pedem `verAplic`. */
export const VER_APLIC_PADRAO = 'brasil-fiscal/nfe';

type EventoDeps = {
  readonly certificate: CertificateProvider;
  readonly transport: SefazTransport;
  readonly xmlSigner: XmlSigner;
  readonly environment: NFeEnvironment;
  /** UF da empresa autora (cOrgaoAutor quando o input não traz `ufAutor`). */
  readonly uf: string;
  readonly contribuinteExclusivoIbsCbs?: boolean;
};

/** Campos comuns a todo evento enviado pelo core. */
export type EventoBaseInput = {
  readonly chaveAcesso: string;
  /** CNPJ ou CPF do autor do evento (o titular do certificado). */
  readonly autor: string;
  /** nSeqEvento (1 a 99). Default 1. */
  readonly sequencia?: number;
  /** UF do autor (cOrgaoAutor). Default: a UF configurada no core. */
  readonly ufAutor?: string;
  /** verAplic. Default: 'brasil-fiscal/nfe'. */
  readonly versaoAplicativo?: string;
  /** dhEvento. Default: agora. */
  readonly dataHora?: Date;
};

export type Destino = {
  readonly url: string;
  readonly cOrgao: string;
  readonly operacao: string;
};

/**
 * URL, cOrgao e operação SOAP de cada destino de evento. O cOrgao segue a
 * tabela estendida do IBGE: 91 Ambiente Nacional, 92 SVRS.
 */
export function resolverDestino(
  destino: DestinoEvento,
  chaveAcesso: string,
  env: SefazEnvironment,
  contribuinteExclusivoIbsCbs = false
): Destino {
  const cUF = chaveAcesso.substring(0, 2);
  const uf = ibgeToUf(cUF);
  const modelo = chaveAcesso.substring(20, 22);
  const op = 'NFeRecepcaoEvento4';
  const svrs = (): Destino => ({ url: getSefazUrl(uf, env, 'RecepcaoEvento', true), cOrgao: '92', operacao: op });
  const an = (): Destino => ({ url: getAnUrl(env, 'RecepcaoEvento'), cOrgao: '91', operacao: op });
  const daUf = (): string => getEventoUrl(uf, env, modelo, contribuinteExclusivoIbsCbs);

  switch (destino) {
    case 'AN':
      return an();
    case 'SVRS':
      return svrs();
    case 'UF':
      return { url: daUf(), cOrgao: cUF, operacao: op };
    case 'ECONF':
      if (modelo !== '65') return svrs();
      return { url: daUf(), cOrgao: UF_AUTORIZADOR_NFCE[uf] === 'SVRS' ? '92' : cUF, operacao: op };
    case 'EPEC':
      if (modelo !== '65') return an();
      if (uf !== 'SP') throw new NFeError('EPEC de NFC-e só é autorizado por SP');
      return { url: EPEC_NFCE_SP[env], cOrgao: cUF, operacao: 'RecepcaoEvento' };
  }
}

/** Evento já montado + dados do autor, pronto para enviar. */
export type EnviarEventoInput = EventoBaseInput & {
  readonly montar: (ctx: ContextoEvento) => DetalheEvento;
};

export type EventoEnviado = EventoResult & {
  /** `<evento>` assinado, como foi enviado. */
  readonly xml: string;
};

/** Resultado de um evento dentro do lote: registrado (135/136) ou rejeitado. */
export type EventoDoLote = EventoEnviado & { readonly registrado: boolean };

export type LoteEventosResult = {
  /** 128 = lote processado. */
  readonly cStat: string;
  readonly xMotivo: string;
  /** Na ordem dos eventos enviados. */
  readonly eventos: readonly EventoDoLote[];
};

/**
 * Envia qualquer evento da NF-e/NFC-e: monta a parte geral, assina, escolhe o
 * destino (UF, AN, SVRS) e devolve o retorno (135/136 = registrado).
 */
export class EventoUseCase {
  constructor(private readonly deps: EventoDeps) { }

  async execute(input: EnviarEventoInput): Promise<EventoEnviado> {
    const { xml, destino } = this.preparar(input);
    const { response, signed } = await this.enviar([xml], destino);
    const result = parseEventoResponse(extractSoapBody(response));
    if (result.cStat === '135' || result.cStat === '136') {
      return {
        ...result,
        xml: signed[0],
        xmlProtocolado: result.retEvento ? protocolarSePossivel(() => protocolarEvento(signed[0], result.retEvento!)) : undefined
      };
    }
    throw new SefazRejectError(result.cStat, result.xMotivo, ibgeToUf(input.chaveAcesso.substring(0, 2)));
  }

  /**
   * Envia até 20 eventos num único `envEvento` (ex.: manifestação de várias notas).
   * Todos precisam ter o mesmo destino. Rejeições individuais não lançam erro:
   * cada evento volta com `registrado` e seu cStat.
   */
  async executeLote(inputs: readonly EnviarEventoInput[]): Promise<LoteEventosResult> {
    if (!inputs.length || inputs.length > 20) {
      throw new NFeError('Lote de eventos: informe de 1 a 20 eventos');
    }
    const preparados = inputs.map((i) => this.preparar(i));
    const d = preparados[0].destino;
    if (preparados.some((p) => p.destino.url !== d.url || p.destino.cOrgao !== d.cOrgao)) {
      throw new NFeError('Lote de eventos: todos os eventos precisam ir para o mesmo autorizador');
    }
    const { response, signed } = await this.enviar(preparados.map((p) => p.xml), d);
    const body = extractSoapBody(response);
    const cabecalho = body.replace(/<retEvento\b[\s\S]*?<\/retEvento>/g, '');
    const cStat = /<cStat>([^<]*)<\/cStat>/.exec(cabecalho)?.[1];
    if (!cStat) throw new NFeError('Resposta de lote de eventos sem cStat');
    const xMotivo = /<xMotivo>([^<]*)<\/xMotivo>/.exec(cabecalho)?.[1] ?? '';
    if (cStat !== '128') throw new SefazRejectError(cStat, xMotivo);

    const rets = body.match(/<retEvento\b[\s\S]*?<\/retEvento>/g) ?? [];
    const eventos = signed.map((xml): EventoDoLote => {
      const ch = /<chNFe>([^<]+)<\/chNFe>/.exec(xml)?.[1];
      const tp = /<tpEvento>([^<]+)<\/tpEvento>/.exec(xml)?.[1];
      const seq = /<nSeqEvento>([^<]+)<\/nSeqEvento>/.exec(xml)?.[1];
      const ret = rets.find(
        (r) =>
          r.includes(`<chNFe>${ch}</chNFe>`) &&
          r.includes(`<tpEvento>${tp}</tpEvento>`) &&
          (!r.includes('<nSeqEvento>') || r.includes(`<nSeqEvento>${seq}</nSeqEvento>`))
      );
      if (!ret) {
        return { cStat: '', xMotivo: 'Sem retorno da SEFAZ para este evento', xml, registrado: false };
      }
      const r = parseEventoResponse(ret);
      const registrado = r.cStat === '135' || r.cStat === '136';
      return {
        ...r,
        xml,
        registrado,
        xmlProtocolado: registrado ? protocolarSePossivel(() => protocolarEvento(xml, ret)) : undefined
      };
    });
    return { cStat, xMotivo, eventos };
  }

  private preparar(input: EnviarEventoInput): { xml: string; destino: Destino } {
    if (!CHAVE_ACESSO.test(input.chaveAcesso ?? '')) {
      throw new NFeError('Chave de acesso invalida: deve ter 44 posicoes');
    }
    if (!CNPJ_FORMATO.test(input.autor ?? '') && !/^\d{11}$/.test(input.autor ?? '')) {
      throw new NFeError('Autor invalido: informe CNPJ (14 posicoes) ou CPF (11 digitos)');
    }
    const ufAutor = input.ufAutor ?? this.deps.uf;
    const cOrgaoAutor = UF_CODES[ufAutor];
    if (!cOrgaoAutor) throw new NFeError(`UF do autor desconhecida: ${ufAutor}`);

    const detalhe = input.montar({
      cOrgaoAutor,
      verAplic: input.versaoAplicativo ?? VER_APLIC_PADRAO,
      modelo: input.chaveAcesso.substring(20, 22),
      chaveAcesso: input.chaveAcesso
    });

    const { environment } = this.deps;
    const env: SefazEnvironment = environment === 'homologation' ? 'homologacao' : 'producao';
    const destino = resolverDestino(
      detalhe.destino,
      input.chaveAcesso,
      env,
      this.deps.contribuinteExclusivoIbsCbs === true
    );

    const eventoXml = buildEventoXml({
      chNFe: input.chaveAcesso,
      autor: input.autor,
      cOrgao: destino.cOrgao,
      tpAmb: environment === 'production' ? '1' : '2',
      nSeqEvento: detalhe.nSeqEvento ?? input.sequencia ?? 1,
      dhEvento: formatDate(input.dataHora ?? new Date()),
      detalhe
    });
    return { xml: eventoXml, destino };
  }

  private async enviar(
    eventos: readonly string[],
    destino: Destino
  ): Promise<{ response: string; signed: string[] }> {
    const cert = await this.deps.certificate.load();
    const signed = eventos.map((x) =>
      this.deps.xmlSigner.sign(x, cert).replace(/<\?xml[^?]*\?>\s*/g, '')
    );
    const response = await this.deps.transport.send({
      url: destino.url,
      soapAction: `${NFE_NAMESPACE}/wsdl/${destino.operacao}/nfeRecepcaoEvento`,
      xml: wrapEventoSoapEnvelope(signed.join(''), destino.operacao),
      pfx: cert.pfx,
      password: cert.password
    });
    return { response: response.xml, signed };
  }
}
