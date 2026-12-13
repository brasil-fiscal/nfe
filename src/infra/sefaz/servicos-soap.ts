import { NFeError } from '@nfe/shared/errors/NFeError';

const NFE_NAMESPACE = 'http://www.portalfiscal.inf.br/nfe';

/** Envelope SOAP 1.2 com `nfeDadosMsg` da operação (e cabeçalho opcional). */
export function soapEnvelope(operacao: string, conteudo: string, cabecalho?: string): string {
  return [
    '<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">',
    cabecalho ? `<soap:Header>${cabecalho}</soap:Header>` : '',
    '<soap:Body>',
    `<nfeDadosMsg xmlns="${NFE_NAMESPACE}/wsdl/${operacao}">`,
    conteudo.replace(/<\?xml[^?]*\?>\s*/g, ''),
    '</nfeDadosMsg>',
    '</soap:Body>',
    '</soap:Envelope>'
  ].join('');
}

/** SOAPAction: namespace do WSDL da operação + método. */
export function soapAction(operacao: string, metodo: string): string {
  return `${NFE_NAMESPACE}/wsdl/${operacao}/${metodo}`;
}

function tag(xml: string, nome: string): string | undefined {
  const m = xml.match(new RegExp(`<${nome}(?:\\s[^>]*)?>([^<]*)</${nome}>`));
  return m ? m[1] : undefined;
}

function blocos(xml: string, nome: string): string[] {
  return xml.match(new RegExp(`<${nome}\\b[^>]*>[\\s\\S]*?</${nome}>`, 'g')) ?? [];
}

function exigirCStat(xml: string, servico: string): string {
  const cStat = tag(xml, 'cStat');
  if (!cStat) throw new NFeError(`Resposta de ${servico} sem cStat`);
  return cStat;
}

// ---------------------------------------------------------------------------
// Status do serviço (NFeStatusServico4)
// ---------------------------------------------------------------------------

export function buildConsStatServ(tpAmb: '1' | '2', cUF: string): string {
  return (
    `<consStatServ versao="4.00" xmlns="${NFE_NAMESPACE}">` +
    `<tpAmb>${tpAmb}</tpAmb><cUF>${cUF}</cUF><xServ>STATUS</xServ></consStatServ>`
  );
}

export type StatusServicoResult = {
  /** 107 = serviço em operação. */
  readonly cStat: string;
  readonly xMotivo: string;
  readonly emOperacao: boolean;
  /** Tempo médio de resposta, em segundos. */
  readonly tempoMedio?: number;
  readonly dataHora?: string;
  /** Previsão de retorno, quando paralisado. */
  readonly previsaoRetorno?: string;
  readonly observacao?: string;
};

export function parseStatusServico(body: string): StatusServicoResult {
  const cStat = exigirCStat(body, 'status do servico');
  const tMed = tag(body, 'tMed');
  return {
    cStat,
    xMotivo: tag(body, 'xMotivo') ?? '',
    emOperacao: cStat === '107',
    tempoMedio: tMed !== undefined ? Number(tMed) : undefined,
    dataHora: tag(body, 'dhRecbto'),
    previsaoRetorno: tag(body, 'dhRetorno'),
    observacao: tag(body, 'xObs')
  };
}

// ---------------------------------------------------------------------------
// Consulta cadastro (CadConsultaCadastro4, leiaute 2.00)
// ---------------------------------------------------------------------------

export type FiltroCadastro =
  | { readonly cnpj: string; readonly ie?: never; readonly cpf?: never }
  | { readonly ie: string; readonly cnpj?: never; readonly cpf?: never }
  | { readonly cpf: string; readonly cnpj?: never; readonly ie?: never };

export function buildConsCad(uf: string, filtro: FiltroCadastro): string {
  let doc: string;
  if (filtro.cnpj !== undefined) {
    if (!/^[0-9A-Z]{12}\d{2}$/.test(filtro.cnpj)) throw new NFeError('Consulta cadastro: CNPJ invalido');
    doc = `<CNPJ>${filtro.cnpj}</CNPJ>`;
  } else if (filtro.cpf !== undefined) {
    if (!/^\d{11}$/.test(filtro.cpf)) throw new NFeError('Consulta cadastro: CPF invalido');
    doc = `<CPF>${filtro.cpf}</CPF>`;
  } else if (filtro.ie !== undefined) {
    if (!/^[0-9]{2,14}$|^ISENTO$/.test(filtro.ie)) throw new NFeError('Consulta cadastro: IE invalida');
    doc = `<IE>${filtro.ie}</IE>`;
  } else {
    throw new NFeError('Consulta cadastro: informe cnpj, ie ou cpf');
  }
  return (
    `<ConsCad versao="2.00" xmlns="${NFE_NAMESPACE}">` +
    `<infCons><xServ>CONS-CAD</xServ><UF>${uf}</UF>${doc}</infCons></ConsCad>`
  );
}

export type ContribuinteCadastro = {
  readonly ie?: string;
  readonly cnpj?: string;
  readonly cpf?: string;
  readonly uf?: string;
  /** 0 não habilitado, 1 habilitado. */
  readonly situacao?: string;
  /** Credenciamento NF-e: 0 não credenciado, 1 credenciado, 2 credenciado com obrigatoriedade total, 3 parcial, 4 a SEFAZ não fornece. */
  readonly credenciamentoNFe?: string;
  readonly credenciamentoCTe?: string;
  readonly nome?: string;
  readonly nomeFantasia?: string;
  readonly regimeApuracao?: string;
  readonly cnae?: string;
  readonly inicioAtividade?: string;
  readonly ultimaSituacao?: string;
  readonly dataBaixa?: string;
  readonly ieUnica?: string;
  readonly ieAtual?: string;
  readonly endereco?: {
    readonly logradouro?: string;
    readonly numero?: string;
    readonly complemento?: string;
    readonly bairro?: string;
    readonly codigoMunicipio?: string;
    readonly municipio?: string;
    readonly cep?: string;
  };
};

export type ConsultaCadastroResult = {
  /** 111 = um contribuinte; 112 = vários. */
  readonly cStat: string;
  readonly xMotivo: string;
  readonly contribuintes: readonly ContribuinteCadastro[];
};

export function parseConsultaCadastro(body: string): ConsultaCadastroResult {
  const infCons = blocos(body, 'infCons')[0] ?? body;
  const cStat = exigirCStat(infCons, 'consulta cadastro');
  const contribuintes = blocos(body, 'infCad').map((c): ContribuinteCadastro => {
    const e = blocos(c, 'ender')[0];
    return {
      ie: tag(c, 'IE'),
      cnpj: tag(c, 'CNPJ'),
      cpf: tag(c, 'CPF'),
      uf: tag(c, 'UF'),
      situacao: tag(c, 'cSit'),
      credenciamentoNFe: tag(c, 'indCredNFe'),
      credenciamentoCTe: tag(c, 'indCredCTe'),
      nome: tag(c, 'xNome'),
      nomeFantasia: tag(c, 'xFant'),
      regimeApuracao: tag(c, 'xRegApur'),
      cnae: tag(c, 'CNAE'),
      inicioAtividade: tag(c, 'dIniAtiv'),
      ultimaSituacao: tag(c, 'dUltSit'),
      dataBaixa: tag(c, 'dBaixa'),
      ieUnica: tag(c, 'IEUnica'),
      ieAtual: tag(c, 'IEAtual'),
      endereco: e
        ? {
          logradouro: tag(e, 'xLgr'),
          numero: tag(e, 'nro'),
          complemento: tag(e, 'xCpl'),
          bairro: tag(e, 'xBairro'),
          codigoMunicipio: tag(e, 'cMun'),
          municipio: tag(e, 'xMun'),
          cep: tag(e, 'CEP')
        }
        : undefined
    };
  });
  return { cStat, xMotivo: tag(infCons, 'xMotivo') ?? '', contribuintes };
}

// ---------------------------------------------------------------------------
// Consulta recibo (NFeRetAutorizacao4)
// ---------------------------------------------------------------------------

export function buildConsReciNFe(tpAmb: '1' | '2', nRec: string): string {
  if (!/^\d{15}$/.test(nRec ?? '')) throw new NFeError('Recibo invalido: deve ter 15 digitos');
  return (
    `<consReciNFe versao="4.00" xmlns="${NFE_NAMESPACE}">` +
    `<tpAmb>${tpAmb}</tpAmb><nRec>${nRec}</nRec></consReciNFe>`
  );
}

export type ProtocoloNFe = {
  readonly chaveAcesso: string;
  readonly cStat: string;
  readonly xMotivo: string;
  readonly protocolo?: string;
  readonly dataRecebimento?: string;
  /** `<protNFe>` como veio da SEFAZ. */
  readonly xml: string;
};

export type ConsultaReciboResult = {
  /** 104 = lote processado; 105 = em processamento; 106 = lote não localizado. */
  readonly cStat: string;
  readonly xMotivo: string;
  readonly recibo?: string;
  readonly tempoMedio?: number;
  readonly protocolos: readonly ProtocoloNFe[];
};

export function parseProtNFe(xml: string): ProtocoloNFe {
  return {
    chaveAcesso: tag(xml, 'chNFe') ?? '',
    cStat: exigirCStat(xml, 'protNFe'),
    xMotivo: tag(xml, 'xMotivo') ?? '',
    protocolo: tag(xml, 'nProt'),
    dataRecebimento: tag(xml, 'dhRecbto'),
    xml
  };
}

export function parseRetConsReci(body: string): ConsultaReciboResult {
  // No retConsReciNFe o cabeçalho (cStat, xMotivo, tMed) vem antes dos protNFe.
  const tMed = tag(body, 'tMed');
  return {
    cStat: exigirCStat(body, 'consulta recibo'),
    xMotivo: tag(body, 'xMotivo') ?? '',
    recibo: tag(body, 'nRec'),
    tempoMedio: tMed !== undefined ? Number(tMed) : undefined,
    protocolos: blocos(body, 'protNFe').map(parseProtNFe)
  };
}

// ---------------------------------------------------------------------------
// Administração do CSC da NFC-e (CscNFCe, leiaute 1.00)
// ---------------------------------------------------------------------------

/** 1 consultar CSC ativos; 2 solicitar novo; 3 revogar. */
export type OperacaoCsc = 1 | 2 | 3;

export function buildAdmCscNFCe(
  tpAmb: '1' | '2',
  indOp: OperacaoCsc,
  raizCnpj: string,
  revogar?: { readonly idCsc: string; readonly csc: string }
): string {
  if (![1, 2, 3].includes(indOp)) throw new NFeError('CSC: operacao deve ser 1, 2 ou 3');
  if (!/^[0-9A-Z]{8}$/.test(raizCnpj ?? '')) throw new NFeError('CSC: raiz do CNPJ invalida (8 posicoes)');
  if (indOp === 3 && !revogar) throw new NFeError('CSC: para revogar, informe idCsc e csc');
  const dados =
    indOp === 3 && revogar
      ? `<dadosCsc><idCsc>${revogar.idCsc}</idCsc><codigoCsc>${revogar.csc}</codigoCsc></dadosCsc>`
      : '';
  return (
    `<admCscNFCe versao="1.00" xmlns="${NFE_NAMESPACE}">` +
    `<tpAmb>${tpAmb}</tpAmb><indOp>${indOp}</indOp><raizCNPJ>${raizCnpj}</raizCNPJ>${dados}</admCscNFCe>`
  );
}

export type CscResult = {
  readonly cStat: string;
  readonly xMotivo: string;
  readonly cscs: readonly { readonly idCsc: string; readonly csc: string }[];
};

export function parseRetAdmCscNFCe(body: string): CscResult {
  return {
    cStat: exigirCStat(body, 'CSC'),
    xMotivo: tag(body, 'xMotivo') ?? '',
    cscs: blocos(body, 'dadosCsc').map((d) => ({ idCsc: tag(d, 'idCsc') ?? '', csc: tag(d, 'codigoCsc') ?? '' }))
  };
}

// ---------------------------------------------------------------------------
// Protocolação: junta o documento assinado com o retorno da SEFAZ
// ---------------------------------------------------------------------------

const semDeclaracao = (xml: string): string => xml.replace(/<\?xml[^?]*\?>\s*/g, '').trim();

function bloco(xml: string, nome: string, contexto: string): string {
  const b = blocos(semDeclaracao(xml), nome)[0];
  if (!b) throw new NFeError(`${contexto}: <${nome}> nao encontrado`);
  return b;
}

/** `nfeProc`: NF-e assinada + `protNFe`. */
export function protocolarNFe(nfeAssinada: string, protNFe: string): string {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    `<nfeProc versao="4.00" xmlns="${NFE_NAMESPACE}">` +
    bloco(nfeAssinada, 'NFe', 'nfeProc') +
    bloco(protNFe, 'protNFe', 'nfeProc') +
    '</nfeProc>'
  );
}

/** `procEventoNFe`: evento assinado + `retEvento`. */
export function protocolarEvento(eventoAssinado: string, retEvento: string): string {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    `<procEventoNFe versao="1.00" xmlns="${NFE_NAMESPACE}">` +
    bloco(eventoAssinado, 'evento', 'procEventoNFe') +
    bloco(retEvento, 'retEvento', 'procEventoNFe') +
    '</procEventoNFe>'
  );
}

/** `ProcInutNFe`: pedido de inutilização assinado + `retInutNFe`. */
export function protocolarInutilizacao(inutAssinada: string, retInutNFe: string): string {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    `<ProcInutNFe versao="4.00" xmlns="${NFE_NAMESPACE}">` +
    bloco(inutAssinada, 'inutNFe', 'ProcInutNFe') +
    bloco(retInutNFe, 'retInutNFe', 'ProcInutNFe') +
    '</ProcInutNFe>'
  );
}

/**
 * Protocolação que nunca derruba o envio: se o XML assinado ou o retorno não
 * tiverem o bloco esperado, o documento continua autorizado/registrado e só o
 * `xmlProtocolado` fica ausente.
 */
export function protocolarSePossivel(montar: () => string): string | undefined {
  try {
    return montar();
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Consulta GTIN no Cadastro Centralizado de GTIN (ccgConsGTIN, NT 2022.001)
// ---------------------------------------------------------------------------

export function buildConsGTIN(gtin: string): string {
  if (!/^(\d{8}|\d{12,14})$/.test(gtin ?? '')) {
    throw new NFeError('Consulta GTIN: informe GTIN de 8, 12, 13 ou 14 digitos');
  }
  return `<consGTIN versao="1.00" xmlns="${NFE_NAMESPACE}"><GTIN>${gtin}</GTIN></consGTIN>`;
}

export type ConsultaGtinResult = {
  /** 9490 = consulta realizada. */
  readonly cStat: string;
  readonly xMotivo: string;
  readonly gtin?: string;
  /** 8, 12, 13 ou 14. */
  readonly tipo?: string;
  readonly descricao?: string;
  readonly ncm?: string;
  readonly cest: readonly string[];
};

export function parseRetConsGTIN(body: string): ConsultaGtinResult {
  return {
    cStat: exigirCStat(body, 'consulta GTIN'),
    xMotivo: tag(body, 'xMotivo') ?? '',
    gtin: tag(body, 'GTIN'),
    tipo: tag(body, 'tpGTIN'),
    descricao: tag(body, 'xProd'),
    ncm: tag(body, 'NCM'),
    cest: (body.match(/<CEST>(\d{7})<\/CEST>/g) ?? []).map((c) => c.replace(/<\/?CEST>/g, ''))
  };
}
