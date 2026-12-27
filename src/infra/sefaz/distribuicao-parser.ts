import { NFeError } from '@nfe/shared/errors/NFeError';

export type DFeDocumentTipo = 'resNFe' | 'procNFe' | 'resEvento' | 'procEventoNFe' | 'desconhecido';

export type SituacaoResumoNFe = '1' | '2' | '3';

/**
 * Resumo de NF-e retornado pelo servico NFeDistribuicaoDFe (resNFe_v1.01.xsd / NT 2014.002).
 */
export type ResumoNFe = {
  readonly versao?: string;
  readonly chaveAcesso: string;
  readonly cnpj?: string;
  readonly cpf?: string;
  readonly nomeEmitente: string;
  readonly inscricaoEstadual: string;
  readonly dataEmissao: Date;
  readonly dataEmissaoRaw: string;
  readonly tipoOperacao: 0 | 1;
  readonly valorTotal: number;
  readonly digestValue?: string;
  readonly dataRecebimento: Date;
  readonly dataRecebimentoRaw: string;
  readonly protocolo: string;
  readonly situacao: SituacaoResumoNFe;
};

/**
 * Resumo de Evento retornado pelo servico NFeDistribuicaoDFe (resEvento_v1.01.xsd / NT 2014.002).
 */
export type ResumoEvento = {
  readonly versao?: string;
  readonly orgao: string;
  readonly cnpj?: string;
  readonly cpf?: string;
  readonly chaveAcesso: string;
  readonly dataEvento: Date;
  readonly dataEventoRaw: string;
  readonly tipoEvento: string;
  readonly sequencia: number;
  readonly descricao: string;
  readonly dataRecebimento: Date;
  readonly dataRecebimentoRaw: string;
  readonly protocolo: string;
};

/**
 * Classifica o tipo do documento retornado em `docZip` a partir do atributo `schema`
 * (com fallback na tag raiz do XML descompactado).
 */
export function classificarSchemaDFe(schema: string, xml?: string): DFeDocumentTipo {
  const s = (schema ?? '').trim().toLowerCase();
  if (s.startsWith('resnfe')) return 'resNFe';
  if (s.startsWith('procnfe')) return 'procNFe';
  if (s.startsWith('resevento')) return 'resEvento';
  if (s.startsWith('proceventonfe')) return 'procEventoNFe';

  if (xml) {
    const trimmed = xml.replace(/^\uFEFF/, '').trim();
    if (/<(?:[\w-]+:)?resNFe[\s>]/.test(trimmed)) return 'resNFe';
    if (/<(?:[\w-]+:)?(?:nfeProc|procNFe)[\s>]/.test(trimmed)) return 'procNFe';
    if (/<(?:[\w-]+:)?resEvento[\s>]/.test(trimmed)) return 'resEvento';
    if (/<(?:[\w-]+:)?procEventoNFe[\s>]/.test(trimmed)) return 'procEventoNFe';
  }

  return 'desconhecido';
}

/**
 * Parseia um XML `<resNFe>` (resNFe_v1.00 / v1.01) para objeto tipado `ResumoNFe`.
 */
export function parseResNFe(xml: string): ResumoNFe {
  if (!xml || typeof xml !== 'string') {
    throw new NFeError('XML resNFe vazio ou invalido');
  }

  const rootMatch = xml.match(
    /<(?:[\w-]+:)?resNFe(?:\s+([^>]*))?>([\s\S]*?)<\/(?:[\w-]+:)?resNFe>/
  );
  if (!rootMatch) {
    throw new NFeError('XML nao contem elemento raiz <resNFe>');
  }

  const attrs = rootMatch[1] ?? '';
  const inner = rootMatch[2];
  const versao = extractAttribute(attrs, 'versao') ?? undefined;

  const chaveAcesso = requireTag(inner, 'chNFe', 'resNFe');
  const cnpj = extractTagValue(inner, 'CNPJ') ?? undefined;
  const cpf = extractTagValue(inner, 'CPF') ?? undefined;
  if (!cnpj && !cpf) {
    throw new NFeError('XML resNFe sem <CNPJ> ou <CPF> do emitente');
  }

  const nomeEmitente = requireTag(inner, 'xNome', 'resNFe');
  const inscricaoEstadual = extractTagValue(inner, 'IE') ?? '';
  const dataEmissaoRaw = requireTag(inner, 'dhEmi', 'resNFe');
  const dataEmissao = parseIsoDate(dataEmissaoRaw, 'dhEmi', 'resNFe');

  const tpNFRaw = requireTag(inner, 'tpNF', 'resNFe');
  if (tpNFRaw !== '0' && tpNFRaw !== '1') {
    throw new NFeError(`Valor invalido para <tpNF> em resNFe: "${tpNFRaw}"`);
  }
  const tipoOperacao: 0 | 1 = tpNFRaw === '0' ? 0 : 1;

  const vNFRaw = requireTag(inner, 'vNF', 'resNFe');
  const valorTotal = Number(vNFRaw);
  if (!Number.isFinite(valorTotal)) {
    throw new NFeError(`Valor invalido para <vNF> em resNFe: "${vNFRaw}"`);
  }

  const digestValue = extractTagValue(inner, 'digVal') ?? undefined;
  const dataRecebimentoRaw = requireTag(inner, 'dhRecbto', 'resNFe');
  const dataRecebimento = parseIsoDate(dataRecebimentoRaw, 'dhRecbto', 'resNFe');
  const protocolo = requireTag(inner, 'nProt', 'resNFe');

  const situacaoRaw = requireTag(inner, 'cSitNFe', 'resNFe');
  if (situacaoRaw !== '1' && situacaoRaw !== '2' && situacaoRaw !== '3') {
    throw new NFeError(`Valor invalido para <cSitNFe> em resNFe: "${situacaoRaw}"`);
  }

  return {
    ...(versao ? { versao } : {}),
    chaveAcesso,
    ...(cnpj ? { cnpj } : {}),
    ...(cpf ? { cpf } : {}),
    nomeEmitente,
    inscricaoEstadual,
    dataEmissao,
    dataEmissaoRaw,
    tipoOperacao,
    valorTotal,
    ...(digestValue ? { digestValue } : {}),
    dataRecebimento,
    dataRecebimentoRaw,
    protocolo,
    situacao: situacaoRaw
  };
}

/**
 * Parseia um XML `<resEvento>` (resEvento_v1.00 / v1.01) para objeto tipado `ResumoEvento`.
 */
export function parseResEvento(xml: string): ResumoEvento {
  if (!xml || typeof xml !== 'string') {
    throw new NFeError('XML resEvento vazio ou invalido');
  }

  const rootMatch = xml.match(
    /<(?:[\w-]+:)?resEvento(?:\s+([^>]*))?>([\s\S]*?)<\/(?:[\w-]+:)?resEvento>/
  );
  if (!rootMatch) {
    throw new NFeError('XML nao contem elemento raiz <resEvento>');
  }

  const attrs = rootMatch[1] ?? '';
  const inner = rootMatch[2];
  const versao = extractAttribute(attrs, 'versao') ?? undefined;

  const orgao = requireTag(inner, 'cOrgao', 'resEvento');
  const cnpj = extractTagValue(inner, 'CNPJ') ?? undefined;
  const cpf = extractTagValue(inner, 'CPF') ?? undefined;
  if (!cnpj && !cpf) {
    throw new NFeError('XML resEvento sem <CNPJ> ou <CPF> do autor/emitente');
  }

  const chaveAcesso = requireTag(inner, 'chNFe', 'resEvento');
  const dataEventoRaw = requireTag(inner, 'dhEvento', 'resEvento');
  const dataEvento = parseIsoDate(dataEventoRaw, 'dhEvento', 'resEvento');
  const tipoEvento = requireTag(inner, 'tpEvento', 'resEvento');

  const seqRaw = requireTag(inner, 'nSeqEvento', 'resEvento');
  const sequencia = Number.parseInt(seqRaw, 10);
  if (!Number.isInteger(sequencia) || sequencia < 1) {
    throw new NFeError(`Valor invalido para <nSeqEvento> em resEvento: "${seqRaw}"`);
  }

  const descricao = requireTag(inner, 'xEvento', 'resEvento');
  const dataRecebimentoRaw = requireTag(inner, 'dhRecbto', 'resEvento');
  const dataRecebimento = parseIsoDate(dataRecebimentoRaw, 'dhRecbto', 'resEvento');
  const protocolo = requireTag(inner, 'nProt', 'resEvento');

  return {
    ...(versao ? { versao } : {}),
    orgao,
    ...(cnpj ? { cnpj } : {}),
    ...(cpf ? { cpf } : {}),
    chaveAcesso,
    dataEvento,
    dataEventoRaw,
    tipoEvento,
    sequencia,
    descricao,
    dataRecebimento,
    dataRecebimentoRaw,
    protocolo
  };
}

function requireTag(xml: string, tagName: string, contexto: string): string {
  const val = extractTagValue(xml, tagName);
  if (val === null || val === '') {
    throw new NFeError(`XML ${contexto} sem campo obrigatorio <${tagName}>`);
  }
  return val;
}

function extractTagValue(xml: string, tagName: string): string | null {
  const regex = new RegExp(
    `<(?:[\\w-]+:)?${tagName}(?:\\s[^>]*)?>([^<]*)</(?:[\\w-]+:)?${tagName}>`
  );
  const match = xml.match(regex);
  return match ? unescapeXml(match[1].trim()) : null;
}

function extractAttribute(attrs: string, name: string): string | null {
  const regex = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`);
  const match = attrs.match(regex);
  if (!match) return null;
  return unescapeXml(match[1] ?? match[2] ?? '');
}

function parseIsoDate(raw: string, campo: string, contexto: string): Date {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw new NFeError(`Data invalida para <${campo}> em ${contexto}: "${raw}"`);
  }
  return date;
}

function unescapeXml(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}
