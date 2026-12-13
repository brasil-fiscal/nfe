import { NFeError } from '@nfe/shared/errors/NFeError';

type ServicoBase =
  | 'NFeAutorizacao'
  | 'NFeRetAutorizacao'
  | 'NFeConsultaProtocolo'
  | 'NFeStatusServico'
  | 'RecepcaoEvento'
  | 'NFeInutilizacao'
  | 'NFCeAutorizacao'
  | 'NFCeConsultaProtocolo';

/** Serviços presentes só em parte dos autorizadores. */
type ServicoOpcional =
  | 'NFCeRetAutorizacao'
  | 'NFCeStatusServico'
  | 'NFCeInutilizacao'
  | 'NFCeRecepcaoEvento'
  | 'NFCeCsc'
  | 'NFeConsultaCadastro';

export type SefazService = ServicoBase | ServicoOpcional;

export type SefazEnvironment = 'homologacao' | 'producao';

export type Autorizador =
  | 'AM' | 'BA' | 'GO' | 'MG' | 'MS' | 'MT' | 'PE' | 'PR' | 'RS' | 'SP'
  | 'SVAN' | 'SVRS' | 'SVC-AN' | 'SVC-RS';

/**
 * URLs de um autorizador. Os serviços `NFCe*` só precisam ser preenchidos quando
 * a NFC-e roda em host próprio; ausentes, valem os de NF-e do mesmo autorizador.
 */
type ServiceUrls = {
  readonly [service in ServicoBase]: string;
} & {
  readonly [service in ServicoOpcional]?: string;
};

type AutorizadorUrls = {
  readonly [env in SefazEnvironment]: ServiceUrls;
};

/**
 * Mapeamento de UF para seu autorizador NF-e (mod55).
 * Fonte: Portal Nacional da NFe + nfephp-org/sped-nfe
 */
export const UF_AUTORIZADOR: Record<string, Autorizador> = {
  AC: 'SVRS',
  AL: 'SVRS',
  AM: 'AM',
  AP: 'SVRS',
  BA: 'BA',
  CE: 'SVRS',
  DF: 'SVRS',
  ES: 'SVRS',
  GO: 'GO',
  MA: 'SVAN',
  MG: 'MG',
  MS: 'MS',
  MT: 'MT',
  PA: 'SVRS',
  PB: 'SVRS',
  PE: 'PE',
  PI: 'SVRS',
  PR: 'PR',
  RJ: 'SVRS',
  RN: 'SVRS',
  RO: 'SVRS',
  RR: 'SVRS',
  RS: 'RS',
  SC: 'SVRS',
  SE: 'SVRS',
  SP: 'SP',
  TO: 'SVRS'
};

/**
 * Mapeamento de UF para seu autorizador NFC-e (mod65).
 * Fonte: https://github.com/nfephp-org/sped-nfe/blob/master/storage/autorizadores.json key "65"
 */
export const UF_AUTORIZADOR_NFCE: Record<string, string> = {
  AC: 'SVRS',
  AL: 'SVRS',
  AM: 'AM',
  AP: 'SVRS',
  BA: 'SVRS',
  CE: 'SVRS',
  DF: 'SVRS',
  ES: 'SVRS',
  GO: 'GO',
  MA: 'SVRS',
  MG: 'MG',
  MS: 'MS',
  MT: 'MT',
  PA: 'SVRS',
  PB: 'SVRS',
  PE: 'SVRS',
  PI: 'SVRS',
  PR: 'PR',
  RJ: 'SVRS',
  RN: 'SVRS',
  RO: 'SVRS',
  RR: 'SVRS',
  RS: 'RS',
  SC: 'SVRS',
  SE: 'SVRS',
  SP: 'SP',
  TO: 'SVRS',
  SVRS: 'SVRS'
};

/**
 * URLs dos webservices por autorizador e ambiente.
 * Fonte NF-e: https://github.com/nfephp-org/sped-nfe/blob/master/storage/wsnfe_4.00_mod55.xml
 * Fonte NFC-e: https://github.com/nfephp-org/sped-nfe/blob/master/storage/wsnfe_4.00_mod65.xml
 */
export const AUTORIZADOR_URLS: Record<Autorizador, AutorizadorUrls> = {
  AM: {
    homologacao: {
      NFeAutorizacao: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeAutorizacao4',
      NFeRetAutorizacao: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeConsulta4',
      NFeStatusServico: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeStatusServico4',
      RecepcaoEvento: 'https://homnfe.sefaz.am.gov.br/services2/services/RecepcaoEvento4',
      NFeInutilizacao: 'https://homnfe.sefaz.am.gov.br/services2/services/NfeInutilizacao4',
      NFCeAutorizacao: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeAutorizacao4',
      NFCeConsultaProtocolo: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeConsulta4',
      NFCeRecepcaoEvento: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/RecepcaoEvento4',
      NFCeStatusServico: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeStatusServico4',
      NFCeInutilizacao: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeInutilizacao4',
      NFCeRetAutorizacao: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/NfeRetAutorizacao4',
      NFCeCsc: 'https://homnfce.sefaz.am.gov.br/nfce-services/services/CscNFCe'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.sefaz.am.gov.br/services2/services/NfeAutorizacao4',
      NFeRetAutorizacao: 'https://nfe.sefaz.am.gov.br/services2/services/NfeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://nfe.sefaz.am.gov.br/services2/services/NfeConsulta4',
      NFeStatusServico: 'https://nfe.sefaz.am.gov.br/services2/services/NfeStatusServico4',
      RecepcaoEvento: 'https://nfe.sefaz.am.gov.br/services2/services/RecepcaoEvento4',
      NFeInutilizacao: 'https://nfe.sefaz.am.gov.br/services2/services/NfeInutilizacao4',
      NFCeAutorizacao: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeAutorizacao4',
      NFCeConsultaProtocolo: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeConsulta4',
      NFCeRecepcaoEvento: 'https://nfce.sefaz.am.gov.br/nfce-services/services/RecepcaoEvento4',
      NFCeStatusServico: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeStatusServico4',
      NFCeInutilizacao: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeInutilizacao4',
      NFCeRetAutorizacao: 'https://nfce.sefaz.am.gov.br/nfce-services/services/NfeRetAutorizacao4',
      NFCeCsc: 'https://nfce.sefaz.am.gov.br/nfce-services/services/CscNFCe'
    }
  },
  BA: {
    homologacao: {
      NFeAutorizacao: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeAutorizacao4/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
      NFeStatusServico: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeStatusServico4/NFeStatusServico4.asmx',
      RecepcaoEvento: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
      NFeInutilizacao: 'https://hnfe.sefaz.ba.gov.br/webservices/NFeInutilizacao4/NFeInutilizacao4.asmx',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: '',
      NFeConsultaCadastro: 'https://hnfe.sefaz.ba.gov.br/webservices/CadConsultaCadastro4/CadConsultaCadastro4.asmx'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.sefaz.ba.gov.br/webservices/NFeAutorizacao4/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://nfe.sefaz.ba.gov.br/webservices/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://nfe.sefaz.ba.gov.br/webservices/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
      NFeStatusServico: 'https://nfe.sefaz.ba.gov.br/webservices/NFeStatusServico4/NFeStatusServico4.asmx',
      RecepcaoEvento: 'https://nfe.sefaz.ba.gov.br/webservices/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
      NFeInutilizacao: 'https://nfe.sefaz.ba.gov.br/webservices/NFeInutilizacao4/NFeInutilizacao4.asmx',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: '',
      NFeConsultaCadastro: 'https://nfe.sefaz.ba.gov.br/webservices/CadConsultaCadastro4/CadConsultaCadastro4.asmx'
    }
  },
  GO: {
    homologacao: {
      NFeAutorizacao: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeStatusServico4',
      RecepcaoEvento: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeInutilizacao4',
      NFCeAutorizacao: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeAutorizacao4',
      NFCeConsultaProtocolo: 'https://homolog.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4',
      NFCeCsc: 'https://homolog.sefaz.go.gov.br/nfe/services/v2/CscNFCe',
      NFeConsultaCadastro: 'https://homolog.sefaz.go.gov.br/nfe/services/CadConsultaCadastro4'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeStatusServico4',
      RecepcaoEvento: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeInutilizacao4',
      NFCeAutorizacao: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeAutorizacao4',
      NFCeConsultaProtocolo: 'https://nfe.sefaz.go.gov.br/nfe/services/NFeConsultaProtocolo4',
      NFCeCsc: 'https://nfe.sefaz.go.gov.br/nfe/services/v2/CscNFCe',
      NFeConsultaCadastro: 'https://nfe.sefaz.go.gov.br/nfe/services/CadConsultaCadastro4'
    }
  },
  MG: {
    homologacao: {
      NFeAutorizacao: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeStatusServico4',
      RecepcaoEvento: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/NFeInutilizacao4',
      NFCeAutorizacao: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeAutorizacao4',
      NFCeConsultaProtocolo: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeConsultaProtocolo4',
      NFCeRecepcaoEvento: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeRecepcaoEvento4',
      NFCeStatusServico: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeStatusServico4',
      NFCeInutilizacao: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeInutilizacao4',
      NFCeRetAutorizacao: 'https://hnfce.fazenda.mg.gov.br/nfce/services/NFeRetAutorizacao4',
      NFeConsultaCadastro: 'https://hnfe.fazenda.mg.gov.br/nfe2/services/CadConsultaCadastro4'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeStatusServico4',
      RecepcaoEvento: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://nfe.fazenda.mg.gov.br/nfe2/services/NFeInutilizacao4',
      NFCeAutorizacao: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeAutorizacao4',
      NFCeConsultaProtocolo: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeConsultaProtocolo4',
      NFCeRecepcaoEvento: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeRecepcaoEvento4',
      NFCeStatusServico: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeStatusServico4',
      NFCeInutilizacao: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeInutilizacao4',
      NFCeRetAutorizacao: 'https://nfce.fazenda.mg.gov.br/nfce/services/NFeRetAutorizacao4',
      NFeConsultaCadastro: 'https://nfe.fazenda.mg.gov.br/nfe2/services/CadConsultaCadastro4'
    }
  },
  MS: {
    homologacao: {
      NFeAutorizacao: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeStatusServico4',
      RecepcaoEvento: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://hom.nfe.sefaz.ms.gov.br/ws/NFeInutilizacao4',
      NFCeAutorizacao: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeAutorizacao4',
      NFCeConsultaProtocolo: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4',
      NFCeRecepcaoEvento: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4',
      NFCeStatusServico: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeStatusServico4',
      NFCeInutilizacao: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeInutilizacao4',
      NFCeRetAutorizacao: 'https://hom.nfce.sefaz.ms.gov.br/ws/NFeRetAutorizacao4',
      NFeConsultaCadastro: 'https://hom.nfe.sefaz.ms.gov.br/ws/CadConsultaCadastro4'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.sefaz.ms.gov.br/ws/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://nfe.sefaz.ms.gov.br/ws/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://nfe.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://nfe.sefaz.ms.gov.br/ws/NFeStatusServico4',
      RecepcaoEvento: 'https://nfe.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://nfe.sefaz.ms.gov.br/ws/NFeInutilizacao4',
      NFCeAutorizacao: 'https://nfce.sefaz.ms.gov.br/ws/NFeAutorizacao4',
      NFCeConsultaProtocolo: 'https://nfce.sefaz.ms.gov.br/ws/NFeConsultaProtocolo4',
      NFCeRecepcaoEvento: 'https://nfce.sefaz.ms.gov.br/ws/NFeRecepcaoEvento4',
      NFCeStatusServico: 'https://nfce.sefaz.ms.gov.br/ws/NFeStatusServico4',
      NFCeInutilizacao: 'https://nfce.sefaz.ms.gov.br/ws/NFeInutilizacao4',
      NFCeRetAutorizacao: 'https://nfce.sefaz.ms.gov.br/ws/NFeRetAutorizacao4',
      NFeConsultaCadastro: 'https://nfe.sefaz.ms.gov.br/ws/CadConsultaCadastro4'
    }
  },
  MT: {
    homologacao: {
      NFeAutorizacao: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeAutorizacao4',
      NFeRetAutorizacao: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeConsulta4',
      NFeStatusServico: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeStatusServico4',
      RecepcaoEvento: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/RecepcaoEvento4',
      NFeInutilizacao: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/NfeInutilizacao4',
      NFCeAutorizacao: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeAutorizacao4',
      NFCeConsultaProtocolo: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeConsulta4',
      NFCeRecepcaoEvento: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/RecepcaoEvento4',
      NFCeStatusServico: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeStatusServico4',
      NFCeInutilizacao: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeInutilizacao4',
      NFCeRetAutorizacao: 'https://homologacao.sefaz.mt.gov.br/nfcews/services/NfeRetAutorizacao4',
      NFeConsultaCadastro: 'https://homologacao.sefaz.mt.gov.br/nfews/v2/services/CadConsultaCadastro4'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeAutorizacao4',
      NFeRetAutorizacao: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeConsulta4',
      NFeStatusServico: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeStatusServico4',
      RecepcaoEvento: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/RecepcaoEvento4',
      NFeInutilizacao: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/NfeInutilizacao4',
      NFCeAutorizacao: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeAutorizacao4',
      NFCeConsultaProtocolo: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeConsulta4',
      NFCeRecepcaoEvento: 'https://nfce.sefaz.mt.gov.br/nfcews/services/RecepcaoEvento4',
      NFCeStatusServico: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeStatusServico4',
      NFCeInutilizacao: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeInutilizacao4',
      NFCeRetAutorizacao: 'https://nfce.sefaz.mt.gov.br/nfcews/services/NfeRetAutorizacao4',
      NFeConsultaCadastro: 'https://nfe.sefaz.mt.gov.br/nfews/v2/services/CadConsultaCadastro4'
    }
  },
  PE: {
    homologacao: {
      NFeAutorizacao: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeStatusServico4',
      RecepcaoEvento: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/NFeInutilizacao4',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: '',
      NFeConsultaCadastro: 'https://nfehomolog.sefaz.pe.gov.br/nfe-service/services/CadConsultaCadastro4'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeStatusServico4',
      RecepcaoEvento: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/NFeInutilizacao4',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: '',
      NFeConsultaCadastro: 'https://nfe.sefaz.pe.gov.br/nfe-service/services/CadConsultaCadastro4'
    }
  },
  PR: {
    homologacao: {
      NFeAutorizacao: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeStatusServico4',
      RecepcaoEvento: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/NFeInutilizacao4',
      NFCeAutorizacao: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeAutorizacao4',
      NFCeConsultaProtocolo: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeConsultaProtocolo4',
      NFCeRecepcaoEvento: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeRecepcaoEvento4',
      NFCeStatusServico: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeStatusServico4',
      NFCeInutilizacao: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeInutilizacao4',
      NFCeRetAutorizacao: 'https://homologacao.nfce.sefa.pr.gov.br/nfce/NFeRetAutorizacao4',
      NFeConsultaCadastro: 'https://homologacao.nfe.sefa.pr.gov.br/nfe/CadConsultaCadastro4'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.sefa.pr.gov.br/nfe/NFeAutorizacao4',
      NFeRetAutorizacao: 'https://nfe.sefa.pr.gov.br/nfe/NFeRetAutorizacao4',
      NFeConsultaProtocolo: 'https://nfe.sefa.pr.gov.br/nfe/NFeConsultaProtocolo4',
      NFeStatusServico: 'https://nfe.sefa.pr.gov.br/nfe/NFeStatusServico4',
      RecepcaoEvento: 'https://nfe.sefa.pr.gov.br/nfe/NFeRecepcaoEvento4',
      NFeInutilizacao: 'https://nfe.sefa.pr.gov.br/nfe/NFeInutilizacao4',
      NFCeAutorizacao: 'https://nfce.sefa.pr.gov.br/nfce/NFeAutorizacao4',
      NFCeConsultaProtocolo: 'https://nfce.sefa.pr.gov.br/nfce/NFeConsultaProtocolo4',
      NFCeRecepcaoEvento: 'https://nfce.sefa.pr.gov.br/nfce/NFeRecepcaoEvento4',
      NFCeStatusServico: 'https://nfce.sefa.pr.gov.br/nfce/NFeStatusServico4',
      NFCeInutilizacao: 'https://nfce.sefa.pr.gov.br/nfce/NFeInutilizacao4',
      NFCeRetAutorizacao: 'https://nfce.sefa.pr.gov.br/nfce/NFeRetAutorizacao4',
      NFeConsultaCadastro: 'https://nfe.sefa.pr.gov.br/nfe/CadConsultaCadastro4'
    }
  },
  RS: {
    homologacao: {
      NFeAutorizacao: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFeStatusServico: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      RecepcaoEvento: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFeInutilizacao: 'https://nfe-homologacao.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeAutorizacao: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFCeConsultaProtocolo: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFCeRecepcaoEvento: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFCeStatusServico: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      NFCeInutilizacao: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeRetAutorizacao: 'https://nfce-homologacao.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFeConsultaCadastro: 'https://cad.svrs.rs.gov.br/ws/cadconsultacadastro/cadconsultacadastro4.asmx'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://nfe.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://nfe.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFeStatusServico: 'https://nfe.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      RecepcaoEvento: 'https://nfe.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFeInutilizacao: 'https://nfe.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeAutorizacao: 'https://nfce.sefazrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFCeConsultaProtocolo: 'https://nfce.sefazrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFCeRecepcaoEvento: 'https://nfce.sefazrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFCeStatusServico: 'https://nfce.sefazrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      NFCeInutilizacao: 'https://nfce.sefazrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeRetAutorizacao: 'https://nfce.sefazrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFeConsultaCadastro: 'https://cad.svrs.rs.gov.br/ws/cadconsultacadastro/cadconsultacadastro4.asmx'
    }
  },
  SP: {
    homologacao: {
      NFeAutorizacao: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeautorizacao4.asmx',
      NFeRetAutorizacao: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nferetautorizacao4.asmx',
      NFeConsultaProtocolo: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeconsultaprotocolo4.asmx',
      NFeStatusServico: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx',
      RecepcaoEvento: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nferecepcaoevento4.asmx',
      NFeInutilizacao: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/nfeinutilizacao4.asmx',
      NFCeAutorizacao: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeAutorizacao4.asmx',
      NFCeConsultaProtocolo: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeConsultaProtocolo4.asmx',
      NFCeRecepcaoEvento: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/nferecepcaoevento4.asmx',
      NFCeStatusServico: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeStatusServico4.asmx',
      NFCeInutilizacao: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeInutilizacao4.asmx',
      NFCeRetAutorizacao: 'https://homologacao.nfce.fazenda.sp.gov.br/ws/NFeRetAutorizacao4.asmx',
      NFeConsultaCadastro: 'https://homologacao.nfe.fazenda.sp.gov.br/ws/cadconsultacadastro4.asmx'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.fazenda.sp.gov.br/ws/nfeautorizacao4.asmx',
      NFeRetAutorizacao: 'https://nfe.fazenda.sp.gov.br/ws/nferetautorizacao4.asmx',
      NFeConsultaProtocolo: 'https://nfe.fazenda.sp.gov.br/ws/nfeconsultaprotocolo4.asmx',
      NFeStatusServico: 'https://nfe.fazenda.sp.gov.br/ws/nfestatusservico4.asmx',
      RecepcaoEvento: 'https://nfe.fazenda.sp.gov.br/ws/nferecepcaoevento4.asmx',
      NFeInutilizacao: 'https://nfe.fazenda.sp.gov.br/ws/nfeinutilizacao4.asmx',
      NFCeAutorizacao: 'https://nfce.fazenda.sp.gov.br/ws/NFeAutorizacao4.asmx',
      NFCeConsultaProtocolo: 'https://nfce.fazenda.sp.gov.br/ws/NFeConsultaProtocolo4.asmx',
      NFCeRecepcaoEvento: 'https://nfce.fazenda.sp.gov.br/ws/nferecepcaoevento4.asmx',
      NFCeStatusServico: 'https://nfce.fazenda.sp.gov.br/ws/NFeStatusServico4.asmx',
      NFCeInutilizacao: 'https://nfce.fazenda.sp.gov.br/ws/NFeInutilizacao4.asmx',
      NFCeRetAutorizacao: 'https://nfce.fazenda.sp.gov.br/ws/NFeRetAutorizacao4.asmx',
      NFeConsultaCadastro: 'https://nfe.fazenda.sp.gov.br/ws/cadconsultacadastro4.asmx'
    }
  },
  SVAN: {
    homologacao: {
      NFeAutorizacao: 'https://hom.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://hom.sefazvirtual.fazenda.gov.br/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://hom.sefazvirtual.fazenda.gov.br/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
      NFeStatusServico: 'https://hom.sefazvirtual.fazenda.gov.br/NFeStatusServico4/NFeStatusServico4.asmx',
      RecepcaoEvento: 'https://hom.sefazvirtual.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
      NFeInutilizacao: 'https://hom.sefazvirtual.fazenda.gov.br/NFeInutilizacao4/NFeInutilizacao4.asmx',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: ''
    },
    producao: {
      NFeAutorizacao: 'https://www.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://www.sefazvirtual.fazenda.gov.br/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://www.sefazvirtual.fazenda.gov.br/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
      NFeStatusServico: 'https://www.sefazvirtual.fazenda.gov.br/NFeStatusServico4/NFeStatusServico4.asmx',
      RecepcaoEvento: 'https://www.sefazvirtual.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
      NFeInutilizacao: 'https://www.sefazvirtual.fazenda.gov.br/NFeInutilizacao4/NFeInutilizacao4.asmx',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: ''
    }
  },
  SVRS: {
    homologacao: {
      NFeAutorizacao: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFeStatusServico: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      RecepcaoEvento: 'https://nfe-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFeInutilizacao: 'https://nfe-homologacao.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeAutorizacao: 'https://nfce-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFCeConsultaProtocolo: 'https://nfce-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFCeStatusServico: 'https://nfce-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      NFCeInutilizacao: 'https://nfce-homologacao.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeRetAutorizacao: 'https://nfce-homologacao.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFCeRecepcaoEvento: 'https://nfce-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFeConsultaCadastro: 'https://cad-homologacao.svrs.rs.gov.br/ws/cadconsultacadastro/cadconsultacadastro4.asmx'
    },
    producao: {
      NFeAutorizacao: 'https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://nfe.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://nfe.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFeStatusServico: 'https://nfe.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      RecepcaoEvento: 'https://nfe.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFeInutilizacao: 'https://nfe.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeAutorizacao: 'https://nfce.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFCeConsultaProtocolo: 'https://nfce.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFCeStatusServico: 'https://nfce.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      NFCeInutilizacao: 'https://nfce.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeRetAutorizacao: 'https://nfce.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFCeRecepcaoEvento: 'https://nfce.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFeConsultaCadastro: 'https://cad.svrs.rs.gov.br/ws/cadconsultacadastro/cadconsultacadastro4.asmx'
    }
  },
  'SVC-AN': {
    homologacao: {
      NFeAutorizacao: 'https://hom.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://hom.sefazvirtual.fazenda.gov.br/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://hom.sefazvirtual.fazenda.gov.br/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
      NFeStatusServico: 'https://hom.sefazvirtual.fazenda.gov.br/NFeStatusServico4/NFeStatusServico4.asmx',
      RecepcaoEvento: 'https://hom.sefazvirtual.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
      NFeInutilizacao: 'https://hom.sefazvirtual.fazenda.gov.br/NFeInutilizacao4/NFeInutilizacao4.asmx',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: ''
    },
    producao: {
      NFeAutorizacao: 'https://www.sefazvirtual.fazenda.gov.br/NFeAutorizacao4/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://www.sefazvirtual.fazenda.gov.br/NFeRetAutorizacao4/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://www.sefazvirtual.fazenda.gov.br/NFeConsultaProtocolo4/NFeConsultaProtocolo4.asmx',
      NFeStatusServico: 'https://www.sefazvirtual.fazenda.gov.br/NFeStatusServico4/NFeStatusServico4.asmx',
      RecepcaoEvento: 'https://www.sefazvirtual.fazenda.gov.br/NFeRecepcaoEvento4/NFeRecepcaoEvento4.asmx',
      NFeInutilizacao: 'https://www.sefazvirtual.fazenda.gov.br/NFeInutilizacao4/NFeInutilizacao4.asmx',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: ''
    }
  },
  'SVC-RS': {
    homologacao: {
      NFeAutorizacao: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFeStatusServico: 'https://nfe-homologacao.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      RecepcaoEvento: 'https://nfe-homologacao.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFeInutilizacao: 'https://nfe-homologacao.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: ''
    },
    producao: {
      NFeAutorizacao: 'https://nfe.svrs.rs.gov.br/ws/NfeAutorizacao/NFeAutorizacao4.asmx',
      NFeRetAutorizacao: 'https://nfe.svrs.rs.gov.br/ws/NfeRetAutorizacao/NFeRetAutorizacao4.asmx',
      NFeConsultaProtocolo: 'https://nfe.svrs.rs.gov.br/ws/NfeConsulta/NfeConsulta4.asmx',
      NFeStatusServico: 'https://nfe.svrs.rs.gov.br/ws/NfeStatusServico/NfeStatusServico4.asmx',
      RecepcaoEvento: 'https://nfe.svrs.rs.gov.br/ws/recepcaoevento/recepcaoevento4.asmx',
      NFeInutilizacao: 'https://nfe.svrs.rs.gov.br/ws/nfeinutilizacao/nfeinutilizacao4.asmx',
      NFCeAutorizacao: '',
      NFCeConsultaProtocolo: ''
    }
  }
};

/**
 * Mapeamento reverso: codigo IBGE da UF → sigla da UF.
 */
const IBGE_TO_UF: Record<string, string> = {
  '12': 'AC', '27': 'AL', '13': 'AM', '16': 'AP', '29': 'BA',
  '23': 'CE', '53': 'DF', '32': 'ES', '52': 'GO', '21': 'MA',
  '31': 'MG', '50': 'MS', '51': 'MT', '15': 'PA', '25': 'PB',
  '26': 'PE', '22': 'PI', '41': 'PR', '33': 'RJ', '24': 'RN',
  '11': 'RO', '14': 'RR', '43': 'RS', '42': 'SC', '28': 'SE',
  '35': 'SP', '17': 'TO'
};

/** Serviço de NF-e equivalente, usado quando a NFC-e divide o host com a NF-e. */
const NFCE_PARA_NFE: Partial<Record<SefazService, SefazService>> = {
  NFCeAutorizacao: 'NFeAutorizacao',
  NFCeRetAutorizacao: 'NFeRetAutorizacao',
  NFCeConsultaProtocolo: 'NFeConsultaProtocolo',
  NFCeStatusServico: 'NFeStatusServico',
  NFCeInutilizacao: 'NFeInutilizacao',
  NFCeRecepcaoEvento: 'RecepcaoEvento'
};

/** Contingência SVC de cada UF (NF-e modelo 55): tpEmis 6 = SVC-AN, 7 = SVC-RS. */
export const UF_SVC: Record<string, 'SVC-AN' | 'SVC-RS'> = {
  AC: 'SVC-AN', AL: 'SVC-AN', AM: 'SVC-RS', AP: 'SVC-AN', BA: 'SVC-RS', CE: 'SVC-AN',
  DF: 'SVC-AN', ES: 'SVC-AN', GO: 'SVC-RS', MA: 'SVC-RS', MG: 'SVC-AN', MS: 'SVC-RS',
  MT: 'SVC-RS', PA: 'SVC-AN', PB: 'SVC-AN', PE: 'SVC-RS', PI: 'SVC-AN', PR: 'SVC-RS',
  RJ: 'SVC-AN', RN: 'SVC-AN', RO: 'SVC-AN', RR: 'SVC-AN', RS: 'SVC-AN', SC: 'SVC-AN',
  SE: 'SVC-AN', SP: 'SVC-AN', TO: 'SVC-AN'
};

/** Autorizador que atende a UF no serviço pedido. */
function autorizadorDe(
  uf: string,
  service: SefazService,
  contribuinteExclusivoIbsCbs: boolean
): Autorizador {
  // NFC-e tem mapa próprio (BA, MA e PE, p.ex., são SVRS na NFC-e).
  if (service.startsWith('NFCe')) {
    const nfce = UF_AUTORIZADOR_NFCE[uf] as Autorizador | undefined;
    if (!nfce) throw new NFeError(`UF desconhecida: ${uf}`);
    return nfce;
  }
  // NT 2026.007 (regras C17-11 e 1P10-40): emitente sem IE, exclusivo do IBS/CBS,
  // é autorizado (NF-e e eventos) somente pela SVRS, qualquer que seja a UF.
  const autorizador = contribuinteExclusivoIbsCbs ? 'SVRS' : UF_AUTORIZADOR[uf];
  if (!autorizador) throw new NFeError(`UF desconhecida: ${uf}`);
  return autorizador;
}

function urlDoAutorizador(
  autorizador: Autorizador,
  environment: SefazEnvironment,
  service: SefazService
): string {
  const urls = AUTORIZADOR_URLS[autorizador]?.[environment];
  if (!urls) throw new NFeError(`SEFAZ nao configurada para o autorizador ${autorizador}`);
  const equivalente = NFCE_PARA_NFE[service];
  const url = urls[service] || (equivalente ? urls[equivalente] : undefined);
  if (!url) {
    throw new NFeError(`Servico ${service} nao configurado para ${autorizador} em ${environment}`);
  }
  return url;
}

/**
 * Retorna a URL do webservice da SEFAZ para a UF, ambiente e servico informados.
 * Serviços `NFCe*` seguem o autorizador da NFC-e da UF.
 */
export function getSefazUrl(
  uf: string,
  environment: SefazEnvironment,
  service: SefazService,
  contribuinteExclusivoIbsCbs = false
): string {
  return urlDoAutorizador(autorizadorDe(uf, service, contribuinteExclusivoIbsCbs), environment, service);
}

/**
 * URL no ambiente de contingência SVC (SVC-AN ou SVC-RS) da UF. Só NF-e (mod 55).
 * Com `svc`, força o ambiente; sem ele, usa o da UF.
 */
export function getSvcUrl(
  uf: string,
  environment: SefazEnvironment,
  service: SefazService,
  svc?: 'SVC-AN' | 'SVC-RS'
): string {
  const autorizador = svc ?? UF_SVC[uf];
  if (!autorizador) throw new NFeError(`UF desconhecida: ${uf}`);
  return urlDoAutorizador(autorizador, environment, service);
}

/** SVC indicado pelo tpEmis da nota (6 SVC-AN, 7 SVC-RS); `undefined` fora da SVC. */
export function svcDoTipoEmissao(tpEmis: number | string | undefined): 'SVC-AN' | 'SVC-RS' | undefined {
  const t = String(tpEmis ?? '');
  return t === '6' ? 'SVC-AN' : t === '7' ? 'SVC-RS' : undefined;
}

/**
 * Retorna a URL do webservice de RecepcaoEvento (cancelamento, CCe, manifestacao)
 * para a UF/ambiente, escolhendo o endpoint correto conforme o modelo do documento.
 *
 * NFC-e (mod65) vai para o autorizador da NFC-e da UF (BA, MA e PE sao SVRS), no
 * host de NFC-e quando ele existe — enviar no endpoint de NF-e (mod55) gera
 * rejeicao 450 "Modelo da NF-e diferente de 55".
 */
export function getEventoUrl(
  uf: string,
  environment: SefazEnvironment,
  modelo: string,
  contribuinteExclusivoIbsCbs = false
): string {
  if (modelo === '65') return getSefazUrl(uf, environment, 'NFCeRecepcaoEvento');
  return getSefazUrl(uf, environment, 'RecepcaoEvento', contribuinteExclusivoIbsCbs);
}

/**
 * Converte codigo IBGE (2 digitos) para sigla da UF.
 */
export function ibgeToUf(codigoIbge: string): string {
  const uf = IBGE_TO_UF[codigoIbge];
  if (!uf) {
    throw new NFeError(`Codigo IBGE de UF desconhecido: ${codigoIbge}`);
  }
  return uf;
}
