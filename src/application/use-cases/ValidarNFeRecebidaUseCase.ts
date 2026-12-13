import { ConsultResult } from '@nfe/core/types';
import { SefazRejectError } from '@nfe/shared/errors/SefazRejectError';
import { AssinaturaVerificada, verificarAssinatura } from '@nfe/infra/xml/verificar-assinatura';

/** Situação da NF-e segundo a SEFAZ. */
export type SituacaoNFe = 'autorizada' | 'cancelada' | 'denegada' | 'inexistente' | 'outra';

export type ValidacaoNFeRecebida = {
  /** Assinatura íntegra, protocolo deste XML e (se consultada) autorizada na SEFAZ. */
  readonly valida: boolean;
  readonly chaveAcesso?: string;
  /** Motivos pelos quais `valida` é false (vazio quando válida). */
  readonly problemas: readonly string[];
  readonly assinatura: AssinaturaVerificada;
  /** Protocolo de autorização contido no XML (nfeProc). */
  readonly protocoloXml?: {
    readonly numero?: string;
    readonly cStat?: string;
    readonly digVal?: string;
  };
  /** Resultado da consulta à SEFAZ (ausente com `consultarSefaz: false`). */
  readonly sefaz?: {
    readonly situacao: SituacaoNFe;
    readonly codigoStatus: string;
    readonly motivo: string;
    readonly protocolo?: string;
  };
};

export type ValidarNFeRecebidaInput = {
  /** NF-e (`<NFe>`) ou `nfeProc`, como recebido do fornecedor. */
  readonly xml: string;
  /** Consulta a situação atual na SEFAZ. Default true. */
  readonly consultarSefaz?: boolean;
};

type Deps = {
  readonly consultarProtocolo: (chave: string) => Promise<ConsultResult>;
};

const tag = (xml: string | undefined, nome: string): string | undefined =>
  xml ? new RegExp(`<${nome}>([^<]*)</${nome}>`).exec(xml)?.[1] : undefined;

function situacao(cStat: string): SituacaoNFe {
  if (cStat === '100' || cStat === '150') return 'autorizada';
  if (cStat === '101' || cStat === '151' || cStat === '155') return 'cancelada';
  if (cStat === '110' || cStat === '301' || cStat === '302' || cStat === '303') return 'denegada';
  return 'outra';
}

/**
 * Confere uma NF-e recebida: assinatura XMLDSig íntegra, certificado do emitente,
 * protocolo de autorização correspondente a este XML (digVal = DigestValue) e a
 * situação atual na SEFAZ (cancelada depois? o XML autorizado é este mesmo?).
 * Não valida a cadeia do certificado ICP-Brasil.
 */
export class ValidarNFeRecebidaUseCase {
  constructor(private readonly deps: Deps) { }

  async execute(input: ValidarNFeRecebidaInput): Promise<ValidacaoNFeRecebida> {
    const problemas: string[] = [];
    const xml = input.xml;
    const assinatura = verificarAssinatura(xml);
    if (!assinatura.valida) problemas.push(`Assinatura invalida: ${assinatura.motivo}`);

    const chaveAcesso = assinatura.id?.replace(/^NFe/, '') ?? /Id="NFe([0-9A-Z]{44})"/.exec(xml)?.[1];

    // Certificado do emitente: mesma raiz de CNPJ (regra 213) ou o mesmo CPF.
    const emit = /<emit>([\s\S]*?)<\/emit>/.exec(xml)?.[1];
    const docEmit = tag(emit, 'CNPJ') ?? tag(emit, 'CPF');
    const docCert = assinatura.certificado?.documento;
    if (docEmit && docCert) {
      const mesmo =
        docEmit.length === 14 && docCert.length === 14
          ? docEmit.substring(0, 8) === docCert.substring(0, 8)
          : docEmit === docCert;
      if (!mesmo) problemas.push(`Certificado da assinatura (${docCert}) nao e do emitente (${docEmit})`);
    }

    // Protocolo do próprio XML (nfeProc).
    const prot = /<protNFe\b[\s\S]*?<\/protNFe>/.exec(xml)?.[0];
    const protocoloXml = prot
      ? { numero: tag(prot, 'nProt'), cStat: tag(prot, 'cStat'), digVal: tag(prot, 'digVal') }
      : undefined;
    if (prot) {
      if (tag(prot, 'chNFe') !== chaveAcesso) problemas.push('Protocolo do XML e de outra chave de acesso');
      if (protocoloXml?.cStat !== '100' && protocoloXml?.cStat !== '150') {
        problemas.push(`Protocolo do XML nao e de autorizacao (cStat ${protocoloXml?.cStat})`);
      }
      if (protocoloXml?.digVal && assinatura.digestValue && protocoloXml.digVal !== assinatura.digestValue) {
        problemas.push('Protocolo do XML nao corresponde a este conteudo (digVal diverge)');
      }
    } else if (input.consultarSefaz === false) {
      problemas.push('XML sem protocolo de autorizacao (nao e nfeProc) e sem consulta a SEFAZ');
    }

    let sefaz: ValidacaoNFeRecebida['sefaz'];
    if (input.consultarSefaz !== false && chaveAcesso) {
      try {
        const r = await this.deps.consultarProtocolo(chaveAcesso);
        sefaz = {
          situacao: situacao(r.codigoStatus),
          codigoStatus: r.codigoStatus,
          motivo: r.motivo,
          protocolo: r.protocolo
        };
        const digValSefaz = tag(r.protNFe, 'digVal');
        if (digValSefaz && assinatura.digestValue && digValSefaz !== assinatura.digestValue) {
          problemas.push('XML diverge do autorizado na SEFAZ (digVal diferente)');
        }
        if (protocoloXml?.numero && r.protocolo && protocoloXml.numero !== r.protocolo) {
          problemas.push(`Protocolo do XML (${protocoloXml.numero}) difere do da SEFAZ (${r.protocolo})`);
        }
      } catch (e) {
        if (!(e instanceof SefazRejectError)) throw e;
        sefaz = {
          situacao: e.cStat === '217' ? 'inexistente' : 'outra',
          codigoStatus: e.cStat,
          motivo: e.xMotivo
        };
      }
      if (sefaz.situacao !== 'autorizada') {
        problemas.push(`NF-e ${sefaz.situacao} na SEFAZ: [${sefaz.codigoStatus}] ${sefaz.motivo}`);
      }
    }

    return {
      valida: problemas.length === 0,
      chaveAcesso,
      problemas,
      assinatura,
      protocoloXml,
      sefaz
    };
  }
}
