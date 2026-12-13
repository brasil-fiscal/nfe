import { createHash } from 'node:crypto';
import { escapeXml, formatDate, formatDateOnly } from '@nfe/infra/xml/xml-helper';
import { tagAutor } from '@nfe/infra/sefaz/evento-soap';
import { NFeError } from '@nfe/shared/errors/NFeError';

const NFE_NAMESPACE = 'http://www.portalfiscal.inf.br/nfe';

/**
 * Onde o evento é autorizado:
 * - `UF`: autorizadora da UF da chave (SVRS se contribuinte exclusivo do IBS/CBS);
 * - `AN`: Ambiente Nacional (cOrgao 91);
 * - `SVRS`: SEFAZ Virtual do RS (cOrgao 92), eventos da Reforma Tributária;
 * - `ECONF`: NF-e na SVRS; NFC-e no WS de eventos da UF (NT 2024.002);
 * - `EPEC`: NF-e no AN; NFC-e no EPEC de SP (únicos autorizadores de EPEC).
 */
export type DestinoEvento = 'UF' | 'AN' | 'SVRS' | 'ECONF' | 'EPEC';

/** Parte específica de um evento, pronta para entrar no `<detEvento>`. */
export type DetalheEvento = {
  readonly tpEvento: string;
  readonly descEvento: string;
  readonly destino: DestinoEvento;
  /** Tags do `detEvento` depois do `descEvento`, já escapadas. */
  readonly corpo: string;
  /** Sequência imposta pelo evento (ex.: 110001 usa a do evento cancelado). */
  readonly nSeqEvento?: number;
};

/** Dados do autor que vão no `detEvento` (cOrgaoAutor e verAplic). */
export type ContextoEvento = {
  readonly cOrgaoAutor: string;
  readonly verAplic: string;
  /** Modelo da chave (55/65): alguns leiautes mudam com ele (EPEC). */
  readonly modelo: string;
  readonly chaveAcesso: string;
};

export type EventoXmlParams = {
  readonly chNFe: string;
  readonly autor: string;
  readonly cOrgao: string;
  readonly tpAmb: '1' | '2';
  readonly nSeqEvento: number;
  readonly dhEvento: string;
  readonly detalhe: DetalheEvento;
};

/**
 * Monta o `<evento>` (parte geral do MOC 5.8) com qualquer `detEvento` — SEM
 * envelope SOAP. Precisa ser assinado antes de ir ao `envEvento`.
 */
export function buildEventoXml(p: EventoXmlParams): string {
  const seq = p.nSeqEvento;
  if (!Number.isInteger(seq) || seq < 1 || seq > 99) {
    throw new NFeError(`nSeqEvento deve ser inteiro de 1 a 99 (recebido ${seq})`);
  }
  const { tpEvento, descEvento, corpo } = p.detalhe;
  return [
    `<evento versao="1.00" xmlns="${NFE_NAMESPACE}">`,
    `<infEvento Id="ID${tpEvento}${p.chNFe}${String(seq).padStart(2, '0')}">`,
    `<cOrgao>${p.cOrgao}</cOrgao>`,
    `<tpAmb>${p.tpAmb}</tpAmb>`,
    tagAutor(p.autor),
    `<chNFe>${p.chNFe}</chNFe>`,
    `<dhEvento>${p.dhEvento}</dhEvento>`,
    `<tpEvento>${tpEvento}</tpEvento>`,
    `<nSeqEvento>${seq}</nSeqEvento>`,
    '<verEvento>1.00</verEvento>',
    '<detEvento versao="1.00">',
    `<descEvento>${descEvento}</descEvento>`,
    corpo,
    '</detEvento>',
    '</infEvento>',
    '</evento>'
  ].join('');
}

// ---------------------------------------------------------------------------
// Formatação e validação dos campos
// ---------------------------------------------------------------------------

function t(nome: string, valor: string | number): string {
  return `<${nome}>${valor}</${nome}>`;
}

function valor(n: number, campo: string): string {
  if (!Number.isFinite(n) || n < 0 || n >= 1e13) {
    throw new NFeError(`${campo}: valor inválido (${n})`);
  }
  return n.toFixed(2);
}

function quantidade(n: number, campo: string): string {
  if (!Number.isFinite(n) || n < 0 || n >= 1e11) {
    throw new NFeError(`${campo}: quantidade inválida (${n})`);
  }
  return n.toFixed(4);
}

function percentual(n: number, campo: string): string {
  if (!Number.isFinite(n) || n < 0 || n >= 1000) {
    throw new NFeError(`${campo}: percentual inválido (${n})`);
  }
  return n.toFixed(4);
}

function texto(s: string, min: number, max: number, campo: string): string {
  const v = (s ?? '').trim();
  if (v.length < min || v.length > max) {
    throw new NFeError(`${campo}: deve ter de ${min} a ${max} caracteres`);
  }
  return escapeXml(v);
}

function digitos(s: string, tamanhos: number[], campo: string): string {
  if (!tamanhos.some((n) => new RegExp(`^\\d{${n}}$`).test(s ?? ''))) {
    throw new NFeError(`${campo}: deve ter ${tamanhos.join(' ou ')} dígitos`);
  }
  return s;
}

const protocolo = (s: string, campo = 'Protocolo'): string => digitos(s, [15, 17], campo);

function chave(s: string, campo: string): string {
  if (!/^\d{6}[0-9A-Z]{12}\d{26}$/.test(s ?? '')) {
    throw new NFeError(`${campo}: chave de acesso inválida`);
  }
  return s;
}

function cnpj(s: string, campo: string): string {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(s ?? '')) throw new NFeError(`${campo}: CNPJ inválido`);
  return s;
}

function data(d: Date | string, campo: string): string {
  const v = d instanceof Date ? formatDateOnly(d) : d;
  if (!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v ?? '')) {
    throw new NFeError(`${campo}: data inválida (AAAA-MM-DD)`);
  }
  return v;
}

const dataHora = (d: Date): string => formatDate(d);

function idEvento(s: string): string {
  if (!/^ID\d{6}\d{6}[0-9A-Z]{12}\d{26}\d{2}$/.test(s ?? '')) {
    throw new NFeError('idEvento: deve ser "ID" + tpEvento + chave + nSeqEvento (54 posições)');
  }
  return s;
}

/** Garante 1..max ocorrências, nItem 1..990 sem repetição. */
function itens<T extends { readonly item: number }>(lista: readonly T[], grupo: string, max = 990): readonly T[] {
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > max) {
    throw new NFeError(`${grupo}: informe de 1 a ${max} itens`);
  }
  const vistos = new Set<number>();
  for (const { item } of lista) {
    if (!Number.isInteger(item) || item < 1 || item > 990) {
      throw new NFeError(`${grupo}: nItem deve ser inteiro de 1 a 990 (recebido ${item})`);
    }
    if (vistos.has(item)) throw new NFeError(`${grupo}: nItem ${item} duplicado`);
    vistos.add(item);
  }
  return lista;
}

/** cOrgaoAutor + tpAutor + verAplic, nessa ordem (comum aos eventos com autor). */
function autor(ctx: ContextoEvento, tpAutor?: string): string {
  return t('cOrgaoAutor', ctx.cOrgaoAutor) + (tpAutor ? t('tpAutor', tpAutor) : '') + t('verAplic', escapeXml(ctx.verAplic));
}

function detalhe(tpEvento: string, descEvento: string, destino: DestinoEvento, corpo: string): DetalheEvento {
  return { tpEvento, descEvento, destino, corpo };
}

// ---------------------------------------------------------------------------
// Entradas compartilhadas
// ---------------------------------------------------------------------------

/** Valores de IBS e CBS de um item (`nItem` = `det/@nItem` da nota). */
export type ItemIbsCbs = {
  readonly item: number;
  readonly valorIbs: number;
  readonly valorCbs: number;
};

/** Item com controle de estoque (quantidade e unidade). */
export type ItemIbsCbsEstoque = ItemIbsCbs & {
  readonly quantidade: number;
  readonly unidade: string;
};

/** Valores de crédito de IBS e CBS de um item. */
export type ItemCredito = {
  readonly item: number;
  readonly creditoIbs: number;
  readonly creditoCbs: number;
};

export type TipoAutorEmpresa = 1 | 2;

function grupoEstoque(
  g: string,
  q: string,
  u: string,
  lista: readonly ItemIbsCbsEstoque[],
  extraEstoque?: (i: ItemIbsCbsEstoque) => string
): string {
  return itens(lista, g)
    .map(
      (i) =>
        `<${g} nItem="${i.item}">` +
        t('vIBS', valor(i.valorIbs, `${g}.vIBS`)) +
        t('vCBS', valor(i.valorCbs, `${g}.vCBS`)) +
        '<gControleEstoque>' +
        t(q, quantidade(i.quantidade, `${g}.${q}`)) +
        t(u, texto(i.unidade, 1, 6, `${g}.${u}`)) +
        (extraEstoque ? extraEstoque(i) : '') +
        '</gControleEstoque>' +
        `</${g}>`
    )
    .join('');
}

function grupoCredito(g: string, ibs: string, cbs: string, lista: readonly ItemCredito[]): string {
  return itens(lista, g)
    .map(
      (i) =>
        `<${g} nItem="${i.item}">` +
        t(ibs, valor(i.creditoIbs, `${g}.${ibs}`)) +
        t(cbs, valor(i.creditoCbs, `${g}.${cbs}`)) +
        `</${g}>`
    )
    .join('');
}

function tpAutorEmpresa(tp: TipoAutorEmpresa | undefined): string {
  const v = tp ?? 1;
  if (v !== 1 && v !== 2) throw new NFeError('tpAutor: informe 1 (emitente) ou 2 (destinatário)');
  return String(v);
}

function aceite(aceito: boolean): string {
  if (typeof aceito !== 'boolean') throw new NFeError('indAceitacao: informe aceito true/false');
  return t('indAceitacao', aceito ? '1' : '0');
}

// ---------------------------------------------------------------------------
// Eventos da Reforma Tributária (NT 2025.002 / NT 2026.011) — SVRS, só NF-e
// ---------------------------------------------------------------------------

/** 112110 — pagamento integral para liberar crédito presumido do adquirente. */
export type PagamentoIntegralInput = { readonly tipoAutor?: TipoAutorEmpresa };
export function pagamentoIntegral(i: PagamentoIntegralInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '112110',
    'Informação de efetivo pagamento integral para liberar crédito presumido do adquirente',
    'SVRS',
    autor(ctx, tpAutorEmpresa(i.tipoAutor)) + t('indQuitacao', '1')
  );
}

/** 112120 — importação em ALC/ZFM não convertida em isenção. */
export type ImportacaoZfmNaoConvertidaInput = { readonly itens: readonly ItemIbsCbsEstoque[] };
export function importacaoZfmNaoConvertida(
  i: ImportacaoZfmNaoConvertidaInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '112120',
    'Importação em ALC/ZFM não convertida em isenção',
    'SVRS',
    autor(ctx, '1') + grupoEstoque('gConsumo', 'qtde', 'unidade', i.itens)
  );
}

/** Item do 112124: tributação regular do bem não internalizado. */
export type ItemTributacaoRegular = {
  readonly item: number;
  readonly cst: string;
  readonly cClassTrib: string;
  readonly aliquotaIbsUf: number;
  readonly valorIbsUf: number;
  readonly aliquotaIbsMun: number;
  readonly valorIbsMun: number;
  readonly aliquotaCbs: number;
  readonly valorCbs: number;
};

/** 112124 — tributo de bem não internalizado em área incentivada (NT 2026.011). */
export type BemNaoInternalizadoInput = { readonly itens: readonly ItemTributacaoRegular[] };
export function bemNaoInternalizado(i: BemNaoInternalizadoInput, ctx: ContextoEvento): DetalheEvento {
  const g = 'gTribRegular';
  return detalhe(
    '112124',
    'Declaração de tributo de bem não internalizado em área incentivada',
    'SVRS',
    autor(ctx, '1') +
      t('indInternalizacao', '0') +
      itens(i.itens, g)
        .map(
          (x) =>
            `<${g} nItem="${x.item}">` +
            t('CSTReg', digitos(x.cst, [3], `${g}.CSTReg`)) +
            t('cClassTribReg', digitos(x.cClassTrib, [6], `${g}.cClassTribReg`)) +
            t('pAliqEfetRegIBSUF', percentual(x.aliquotaIbsUf, `${g}.pAliqEfetRegIBSUF`)) +
            t('vTribRegIBSUF', valor(x.valorIbsUf, `${g}.vTribRegIBSUF`)) +
            t('pAliqEfetRegIBSMun', percentual(x.aliquotaIbsMun, `${g}.pAliqEfetRegIBSMun`)) +
            t('vTribRegIBSMun', valor(x.valorIbsMun, `${g}.vTribRegIBSMun`)) +
            t('pAliqEfetRegCBS', percentual(x.aliquotaCbs, `${g}.pAliqEfetRegCBS`)) +
            t('vTribRegCBS', valor(x.valorCbs, `${g}.vTribRegCBS`)) +
            `</${g}>`
        )
        .join('')
  );
}

/** Item do 112130: no estoque vão também o IBS/CBS do crédito a estornar. */
export type ItemPerecimentoFornecedor = ItemIbsCbsEstoque & {
  readonly estornoIbs: number;
  readonly estornoCbs: number;
};

/** 112130 — perecimento, perda, roubo ou furto no transporte contratado pelo fornecedor. */
export type PerecimentoFornecedorInput = { readonly itens: readonly ItemPerecimentoFornecedor[] };
export function perecimentoFornecedor(i: PerecimentoFornecedorInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '112130',
    'Perecimento, perda, roubo ou furto durante o transporte contratado pelo fornecedor',
    'SVRS',
    autor(ctx, '1') +
      grupoEstoque('gPerecimento', 'qPerecimento', 'uPerecimento', i.itens, (x) => {
        const p = x as ItemPerecimentoFornecedor;
        return (
          t('vIBS', valor(p.estornoIbs, 'gControleEstoque.vIBS')) +
          t('vCBS', valor(p.estornoCbs, 'gControleEstoque.vCBS'))
        );
      })
  );
}

/** 112140 — fornecimento não realizado com pagamento antecipado. */
export type FornecimentoNaoRealizadoInput = { readonly itens: readonly ItemIbsCbsEstoque[] };
export function fornecimentoNaoRealizado(
  i: FornecimentoNaoRealizadoInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '112140',
    'Fornecimento não realizado com pagamento antecipado',
    'SVRS',
    autor(ctx, '1') + grupoEstoque('gItemNaoFornecido', 'qNaoFornecida', 'uNaoFornecida', i.itens)
  );
}

/** 112150 — atualização da data de previsão de entrega. */
export type PrevisaoEntregaInput = { readonly dataPrevista: Date | string };
export function previsaoEntrega(i: PrevisaoEntregaInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '112150',
    'Atualização da Data de Previsão de Entrega',
    'SVRS',
    autor(ctx, '1') + t('dPrevEntrega', data(i.dataPrevista, 'dPrevEntrega'))
  );
}

/** 112160 — notas de pagamento antecipado abatidas em cada item (NT 2026.011). */
export type PagamentoAntecipadoInput = {
  readonly itens: readonly { readonly item: number; readonly chavesNFe: readonly string[] }[];
};
export function pagamentoAntecipado(i: PagamentoAntecipadoInput, ctx: ContextoEvento): DetalheEvento {
  const g = 'gPagAntecipado';
  return detalhe(
    '112160',
    'Informação de Pagamento Antecipado',
    'SVRS',
    autor(ctx, '1') +
      itens(i.itens, g)
        .map((x) => {
          if (!x.chavesNFe?.length || x.chavesNFe.length > 99) {
            throw new NFeError(`${g}: informe de 1 a 99 chaves por item`);
          }
          const refs = x.chavesNFe.map((c) => `<gRefNFe>${t('refNFe', chave(c, 'refNFe'))}</gRefNFe>`);
          return `<${g} nItem="${x.item}">${refs.join('')}</${g}>`;
        })
        .join('')
  );
}

/** Item do 211110: crédito presumido por item. */
export type ItemCreditoPresumido = {
  readonly item: number;
  readonly baseCalculo: number;
  readonly codigo: string;
  readonly ibs?: { readonly aliquota: number; readonly valor: number };
  readonly cbs?: { readonly aliquota: number; readonly valor: number };
};

/** 211110 — solicitação de apropriação de crédito presumido. */
export type ApropriacaoCreditoPresumidoInput = {
  readonly tipoAutor?: TipoAutorEmpresa;
  readonly itens: readonly ItemCreditoPresumido[];
};
export function apropriacaoCreditoPresumido(
  i: ApropriacaoCreditoPresumidoInput,
  ctx: ContextoEvento
): DetalheEvento {
  const g = 'gCredPresOper';
  const sub = (nome: string, v?: { aliquota: number; valor: number }): string =>
    v
      ? `<${nome}>` +
        t('pCredPres', percentual(v.aliquota, `${nome}.pCredPres`)) +
        t('vCredPres', valor(v.valor, `${nome}.vCredPres`)) +
        `</${nome}>`
      : '';
  return detalhe(
    '211110',
    'Solicitação de Apropriação de crédito presumido',
    'SVRS',
    autor(ctx, tpAutorEmpresa(i.tipoAutor ?? 2)) +
      itens(i.itens, g)
        .map(
          (x) =>
            `<${g} nItem="${x.item}">` +
            t('vBCCredPres', valor(x.baseCalculo, `${g}.vBCCredPres`)) +
            t('cCredPres', digitos(x.codigo, [2], `${g}.cCredPres`)) +
            sub('gIBSCredPres', x.ibs) +
            sub('gCBSCredPres', x.cbs) +
            `</${g}>`
        )
        .join('')
  );
}

/** Item dos estornos de crédito presumido (211114/211118). */
export type ItemEstornoCreditoPresumido = {
  readonly item: number;
  readonly valorIbs: number;
  readonly valorCbs: number;
};

function gCredPresEstorno(lista: readonly ItemEstornoCreditoPresumido[]): string {
  const g = 'gCredPresOper';
  return itens(lista, g)
    .map(
      (x) =>
        `<${g} nItem="${x.item}">` +
        t('vCredPresIBS', valor(x.valorIbs, `${g}.vCredPresIBS`)) +
        t('vCredPresCBS', valor(x.valorCbs, `${g}.vCredPresCBS`)) +
        `</${g}>`
    )
    .join('');
}

/** 211114 — estorno de crédito presumido apropriado via nota (NT 2026.011). */
export type EstornoCreditoPresumidoNotaInput = {
  readonly tipoAutor?: TipoAutorEmpresa;
  readonly itens: readonly ItemEstornoCreditoPresumido[];
};
export function estornoCreditoPresumidoNota(
  i: EstornoCreditoPresumidoNotaInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '211114',
    'Solicitação de Estorno de Crédito presumido apropriado via nota',
    'SVRS',
    autor(ctx, tpAutorEmpresa(i.tipoAutor ?? 2)) + gCredPresEstorno(i.itens)
  );
}

/** 211118 — estorno de crédito presumido apropriado via evento (NT 2026.011). */
export type EstornoCreditoPresumidoEventoInput = EstornoCreditoPresumidoNotaInput & {
  /** Id do evento 211110 estornado: "ID" + tpEvento + chave + nSeqEvento. */
  readonly idEvento: string;
};
export function estornoCreditoPresumidoEvento(
  i: EstornoCreditoPresumidoEventoInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '211118',
    'Solicitação de Estorno de Crédito presumido apropriado via evento',
    'SVRS',
    autor(ctx, tpAutorEmpresa(i.tipoAutor ?? 2)) + t('idEvento', idEvento(i.idEvento)) + gCredPresEstorno(i.itens)
  );
}

/** 211122 — crédito de CBS de devoluções de vendas anteriores a 2027 (Ambiente Nacional). */
export type CreditoCbsDevolucaoInput = {
  readonly tipoAutor?: TipoAutorEmpresa;
  readonly itens: readonly { readonly item: number; readonly creditoCbs: number }[];
};
export function creditoCbsDevolucao(i: CreditoCbsDevolucaoInput, ctx: ContextoEvento): DetalheEvento {
  const g = 'gCreditoCBS';
  return detalhe(
    '211122',
    'Solicitação de Apropriação de Crédito de CBS relativo a bens recebidos em devolução de vendas anteriores a janeiro/2027',
    'AN',
    autor(ctx, tpAutorEmpresa(i.tipoAutor ?? 2)) +
      itens(i.itens, g)
        .map((x) => `<${g} nItem="${x.item}">${t('vCredCBS', valor(x.creditoCbs, `${g}.vCredCBS`))}</${g}>`)
        .join('')
  );
}

/** 211124 — perecimento, perda, roubo ou furto no transporte contratado pelo adquirente. */
export type PerecimentoAdquirenteInput = { readonly itens: readonly ItemIbsCbsEstoque[] };
export function perecimentoAdquirente(i: PerecimentoAdquirenteInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '211124',
    'Perecimento, perda, roubo ou furto durante o transporte contratado pelo adquirente',
    'SVRS',
    autor(ctx, '2') + grupoEstoque('gPerecimento', 'qPerecimento', 'uPerecimento', i.itens)
  );
}

/** 211128 / 211134 — aceite de débito (nota de crédito) ou de crédito (nota de débito). */
export type AceiteInput = { readonly aceito: boolean };
export function aceiteDebitoNotaCredito(i: AceiteInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '211128',
    'Aceite de débito na apuração por emissão de nota de crédito',
    'SVRS',
    autor(ctx, '2') + aceite(i.aceito)
  );
}
export function aceiteCreditoNotaDebito(i: AceiteInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '211134',
    'Aceite de crédito na apuração por emissão de nota de débito',
    'SVRS',
    autor(ctx, '2') + aceite(i.aceito)
  );
}

/** 211130 — imobilização de item. */
export type ImobilizacaoInput = { readonly itens: readonly ItemIbsCbsEstoque[] };
export function imobilizacao(i: ImobilizacaoInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '211130',
    'Imobilização de Item',
    'SVRS',
    autor(ctx, '2') + grupoEstoque('gImobilizacao', 'qImobilizado', 'uImobilizado', i.itens)
  );
}

/** 211140 — apropriação de crédito de combustível. */
export type CreditoCombustivelInput = { readonly itens: readonly ItemIbsCbsEstoque[] };
export function creditoCombustivel(i: CreditoCombustivelInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '211140',
    'Solicitação de Apropriação de Crédito de Combustível',
    'SVRS',
    autor(ctx, '2') + grupoEstoque('gConsumoComb', 'qComb', 'uComb', i.itens)
  );
}

/** 211144 — estorno de apropriação de crédito de combustível (NT 2026.011). */
export type EstornoCreditoCombustivelInput = CreditoCombustivelInput & { readonly idEvento: string };
export function estornoCreditoCombustivel(
  i: EstornoCreditoCombustivelInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '211144',
    'Solicitação de Estorno de Apropriação de Crédito de Combustível',
    'SVRS',
    autor(ctx, '2') + t('idEvento', idEvento(i.idEvento)) + grupoEstoque('gConsumoComb', 'qComb', 'uComb', i.itens)
  );
}

/** 211150 — crédito de bens e serviços que dependem de atividade do adquirente. */
export type CreditoAtividadeInput = { readonly itens: readonly ItemCredito[] };
export function creditoAtividade(i: CreditoAtividadeInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '211150',
    'Solicitação de Apropriação de Crédito para bens e serviços que dependem de atividade do adquirente',
    'SVRS',
    autor(ctx, '2') + grupoCredito('gCredito', 'vCredIBS', 'vCredCBS', i.itens)
  );
}

/** 211154 — estorno do crédito do 211150 (apropriado por solicitação) (NT 2026.011). */
export type EstornoCreditoAtividadeInput = CreditoAtividadeInput & { readonly idEvento: string };
export function estornoCreditoAtividade(
  i: EstornoCreditoAtividadeInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '211154',
    'Solicitação de Estorno de Crédito para bens e serviços que dependem de atividade do adquirente (apropriado por solicitação)',
    'SVRS',
    autor(ctx, '2') + t('idEvento', idEvento(i.idEvento)) + grupoCredito('gCredito', 'vCredIBS', 'vCredCBS', i.itens)
  );
}

/** 211158 — estorno de crédito apropriado automaticamente (NT 2026.011). */
export function estornoCreditoAtividadeAutomatico(
  i: CreditoAtividadeInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '211158',
    'Solicitação de Estorno de Crédito para bens e serviços que dependem de atividade do adquirente (apropriado automaticamente)',
    'SVRS',
    autor(ctx, '2') + grupoCredito('gCredito', 'vCredIBS', 'vCredCBS', i.itens)
  );
}

/** Item do 211170: IBS sobre a entrada do bem em área incentivada. */
export type ItemIbsAreaIncentivada = {
  readonly item: number;
  readonly baseCalculo: number;
  readonly cst: string;
  readonly cClassTrib: string;
  readonly aliquotaIbsUf: number;
  readonly valorIbsUf: number;
  readonly aliquotaIbsMun: number;
  readonly valorIbsMun: number;
};

/** 211170 — IBS incidente sobre entrada de bem em área incentivada (NT 2026.011). */
export type IbsEntradaAreaIncentivadaInput = { readonly itens: readonly ItemIbsAreaIncentivada[] };
export function ibsEntradaAreaIncentivada(
  i: IbsEntradaAreaIncentivadaInput,
  ctx: ContextoEvento
): DetalheEvento {
  const g = 'gTribIBS';
  return detalhe(
    '211170',
    'Declaração de IBS incidente sobre entrada de bem em área incentivada',
    'SVRS',
    autor(ctx, '2') +
      t('indInternalizacao', '0') +
      itens(i.itens, g)
        .map(
          (x) =>
            `<${g} nItem="${x.item}">` +
            t('vBC', valor(x.baseCalculo, `${g}.vBC`)) +
            t('CST', digitos(x.cst, [3], `${g}.CST`)) +
            t('cClassTrib', digitos(x.cClassTrib, [6], `${g}.cClassTrib`)) +
            t('pAliqEfetIBSUF', percentual(x.aliquotaIbsUf, `${g}.pAliqEfetIBSUF`)) +
            t('vTribIBSUF', valor(x.valorIbsUf, `${g}.vTribIBSUF`)) +
            t('pAliqEfetIBSMun', percentual(x.aliquotaIbsMun, `${g}.pAliqEfetIBSMun`)) +
            t('vTribIBSMun', valor(x.valorIbsMun, `${g}.vTribIBSMun`)) +
            `</${g}>`
        )
        .join('')
  );
}

/** Ente participante do consórcio: UF, município ou União (exatamente um). */
export type ParticipacaoConsorcio = {
  readonly uf?: string;
  readonly municipio?: string;
  readonly uniao?: true;
  readonly percentual: number;
};

/** 211180 — percentuais de participação na aquisição de consórcio (NT 2026.011). */
export type ParticipacaoConsorcioInput = { readonly participacoes: readonly ParticipacaoConsorcio[] };
export function participacaoConsorcio(i: ParticipacaoConsorcioInput, ctx: ContextoEvento): DetalheEvento {
  const lista = i.participacoes;
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > 6000) {
    throw new NFeError('gPercParticipacao: informe de 1 a 6000 participações');
  }
  const corpo = lista
    .map((p, n) => {
      const entes = [p.uf, p.municipio, p.uniao].filter((x) => x !== undefined);
      if (entes.length !== 1) {
        throw new NFeError('gPercParticipacao: informe só um ente (uf, municipio ou uniao)');
      }
      const ente =
        p.uf !== undefined
          ? t('cUFEnteGov', digitos(p.uf, [2], 'cUFEnteGov'))
          : p.municipio !== undefined
            ? t('cMunEnteGov', digitos(p.municipio, [7], 'cMunEnteGov'))
            : t('cUniao', '91');
      return (
        `<gPercParticipacao nOcor="${n + 1}">` +
        ente +
        t('pParticipacao', percentual(p.percentual, 'pParticipacao')) +
        '</gPercParticipacao>'
      );
    })
    .join('');
  return detalhe(
    '211180',
    'Percentuais de participação na aquisição de consórcio',
    'SVRS',
    autor(ctx, '2') + corpo
  );
}

/** 211190 — estorno de crédito (genérico) (NT 2026.011). */
export function estornoCreditoGenerico(i: CreditoAtividadeInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '211190',
    'Solicitação de Estorno de Crédito (Genérico)',
    'SVRS',
    autor(ctx, '2') + grupoCredito('gCredito', 'vCredIBS', 'vCredCBS', i.itens)
  );
}

/** 212110 / 212120 — manifestação da sucessora sobre transferência de crédito. */
export type TransferenciaCreditoInput = AceiteInput & { readonly tributo: 'IBS' | 'CBS' };
export function transferenciaCredito(i: TransferenciaCreditoInput, ctx: ContextoEvento): DetalheEvento {
  if (i.tributo !== 'IBS' && i.tributo !== 'CBS') throw new NFeError('tributo: informe IBS ou CBS');
  return detalhe(
    i.tributo === 'IBS' ? '212110' : '212120',
    `Manifestação sobre Pedido de Transferência de Crédito de ${i.tributo} em Operações de Sucessão`,
    'SVRS',
    autor(ctx, '8') + aceite(i.aceito)
  );
}

/** Eventos que o 110001 pode cancelar (enumeração do e110001_v1.00.xsd). */
export const EVENTOS_CANCELAVEIS_110001 = [
  '112120', '112124', '112130', '112140', '112160', '211122', '211124',
  '211130', '211158', '211170', '211190', '412150', '412154'
] as const;

/** 110001 — cancelamento de evento (mesmo autor e mesma sequência do evento cancelado). */
export type CancelamentoEventoInput = {
  readonly tpEventoCancelado: string;
  readonly sequenciaCancelada: number;
  readonly protocoloEvento: string;
};
export function cancelamentoEvento(i: CancelamentoEventoInput, ctx: ContextoEvento): DetalheEvento {
  if (!(EVENTOS_CANCELAVEIS_110001 as readonly string[]).includes(i.tpEventoCancelado)) {
    throw new NFeError(
      `110001 não cancela o evento ${i.tpEventoCancelado} (aceitos: ${EVENTOS_CANCELAVEIS_110001.join(', ')})`
    );
  }
  return {
    ...detalhe(
      '110001',
      'Cancelamento de Evento',
      i.tpEventoCancelado === '211122' ? 'AN' : 'SVRS',
      autor(ctx) +
        t('tpEventoAut', i.tpEventoCancelado) +
        t('nProtEvento', protocolo(i.protocoloEvento, 'nProtEvento'))
    ),
    nSeqEvento: i.sequenciaCancelada
  };
}

/** 110300 — vinculação de pagamento ao DF-e já autorizado (NT 2026.006). */
export type VinculacaoPagamentoInput = {
  readonly protocolo: string;
  readonly idTransacao: string;
  readonly meioPagamento: string;
  readonly cnpjRecebedor: string;
  readonly cnpjBasePsp: string;
};
export function vinculacaoPagamento(i: VinculacaoPagamentoInput, ctx: ContextoEvento): DetalheEvento {
  const receb = (i.cnpjRecebedor ?? '').replace(/[./-]/g, '');
  return detalhe(
    '110300',
    'Vinculação Pagamento',
    'SVRS',
    autor(ctx, '1') +
      t('nProt', protocolo(i.protocolo)) +
      `<gPgto idTransacao="${texto(i.idTransacao, 2, 35, 'idTransacao')}">` +
      t('tpMeioPgto', digitos(i.meioPagamento, [2], 'tpMeioPgto')) +
      t('CNPJReceb', cnpj(receb, 'CNPJReceb')) +
      t('CNPJBasePSP', (/^[0-9A-Z]{8}$/.test(i.cnpjBasePsp ?? '') ? i.cnpjBasePsp : cnpjBaseInvalido())) +
      '</gPgto>'
  );
}

function cnpjBaseInvalido(): never {
  throw new NFeError('CNPJBasePSP: informe os 8 primeiros caracteres do CNPJ');
}

// ---------------------------------------------------------------------------
// Eventos de operação (antes da Reforma)
// ---------------------------------------------------------------------------

/** 110112 — cancelamento por substituição (só NFC-e). */
export type CancelamentoSubstituicaoInput = {
  readonly protocolo: string;
  readonly justificativa: string;
  readonly chaveSubstituta: string;
};
export function cancelamentoSubstituicao(
  i: CancelamentoSubstituicaoInput,
  ctx: ContextoEvento
): DetalheEvento {
  if (ctx.modelo !== '65') throw new NFeError('Cancelamento por substituição é só para NFC-e (modelo 65)');
  return detalhe(
    '110112',
    'Cancelamento por substituicao',
    'UF',
    autor(ctx, '1') +
      t('nProt', protocolo(i.protocolo)) +
      t('xJust', texto(i.justificativa, 15, 255, 'xJust')) +
      t('chNFeRef', chave(i.chaveSubstituta, 'chNFeRef'))
  );
}

/** Coordenadas do local (6 casas decimais). */
export type Coordenadas = { readonly latitude: number; readonly longitude: number };

function gps(c: Coordenadas | undefined): string {
  if (!c) return '';
  const fmt = (n: number, max: number, campo: string): string => {
    if (!Number.isFinite(n) || Math.abs(n) > max) throw new NFeError(`${campo}: coordenada inválida`);
    return n.toFixed(6);
  };
  return t('latGPS', fmt(c.latitude, 90, 'latGPS')) + t('longGPS', fmt(c.longitude, 180, 'longGPS'));
}

/**
 * Hash do comprovante (SHA-1 em Base64) da chave de acesso concatenada ao Base64
 * da imagem: `base64(sha1(chNFe + base64(imagem)))`.
 */
export function hashComprovante(chaveAcesso: string, imagem: Buffer): string {
  return createHash('sha1').update(chaveAcesso + imagem.toString('base64')).digest('base64');
}

function hash(h: string | undefined, imagem: Buffer | undefined, ctx: ContextoEvento, campo: string): string {
  const v = h ?? (imagem ? hashComprovante(ctx.chaveAcesso, imagem) : undefined);
  if (!v || !/^[A-Za-z0-9+/]{27}=$/.test(v)) {
    throw new NFeError(`${campo}: informe a imagem ou o hash SHA-1 em Base64 (28 caracteres)`);
  }
  return v;
}

/** 110130 — comprovante de entrega (Ambiente Nacional). */
export type ComprovanteEntregaInput = {
  readonly dataEntrega: Date;
  readonly documentoRecebedor: string;
  readonly nomeRecebedor: string;
  readonly local?: Coordenadas;
  /** Imagem do comprovante: o hash é calculado a partir dela. */
  readonly imagem?: Buffer;
  /** Ou o hash já calculado (Base64 de 28 caracteres). */
  readonly hash?: string;
  readonly dataHash?: Date;
};
export function comprovanteEntrega(i: ComprovanteEntregaInput, ctx: ContextoEvento): DetalheEvento {
  return detalhe(
    '110130',
    'Comprovante de Entrega da NF-e',
    'AN',
    autor(ctx, '1') +
      t('dhEntrega', dataHora(i.dataEntrega)) +
      t('nDoc', texto(i.documentoRecebedor, 2, 20, 'nDoc')) +
      t('xNome', texto(i.nomeRecebedor, 2, 60, 'xNome')) +
      gps(i.local) +
      t('hashComprovante', hash(i.hash, i.imagem, ctx, 'hashComprovante')) +
      (i.dataHash ? t('dhHashComprovante', dataHora(i.dataHash)) : '')
  );
}

/** 110131 — cancelamento do comprovante de entrega. */
export type CancelamentoProtocoloEventoInput = { readonly protocoloEvento: string };
export function cancelamentoComprovanteEntrega(
  i: CancelamentoProtocoloEventoInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '110131',
    'Cancelamento Comprovante de Entrega da NF-e',
    'AN',
    autor(ctx, '1') + t('nProtEvento', protocolo(i.protocoloEvento, 'nProtEvento'))
  );
}

/** Motivo do insucesso: 1 recebedor não encontrado, 2 recusa, 3 endereço inexistente, 4 outros. */
export type MotivoInsucesso = 1 | 2 | 3 | 4;

/** 110192 — insucesso na entrega (Ambiente Nacional). */
export type InsucessoEntregaInput = {
  readonly dataTentativa: Date;
  readonly tentativa?: number;
  readonly motivo: MotivoInsucesso;
  /** Obrigatória quando motivo = 4. */
  readonly justificativa?: string;
  readonly local?: Coordenadas;
  readonly imagem?: Buffer;
  readonly hash?: string;
  readonly dataHash?: Date;
};
export function insucessoEntrega(i: InsucessoEntregaInput, ctx: ContextoEvento): DetalheEvento {
  if (![1, 2, 3, 4].includes(i.motivo)) throw new NFeError('tpMotivo: informe 1, 2, 3 ou 4');
  if (i.motivo === 4 && !i.justificativa) throw new NFeError('xJustMotivo: obrigatória para o motivo 4 (outros)');
  if (i.tentativa !== undefined && (!Number.isInteger(i.tentativa) || i.tentativa < 1 || i.tentativa > 999)) {
    throw new NFeError('nTentativa: informe de 1 a 999');
  }
  return detalhe(
    '110192',
    'Insucesso na Entrega da NF-e',
    'AN',
    autor(ctx) +
      t('dhTentativaEntrega', dataHora(i.dataTentativa)) +
      (i.tentativa !== undefined ? t('nTentativa', i.tentativa) : '') +
      t('tpMotivo', i.motivo) +
      (i.justificativa ? t('xJustMotivo', texto(i.justificativa, 25, 250, 'xJustMotivo')) : '') +
      gps(i.local) +
      t('hashTentativaEntrega', hash(i.hash, i.imagem, ctx, 'hashTentativaEntrega')) +
      (i.dataHash ? t('dhHashTentativaEntrega', dataHora(i.dataHash)) : '')
  );
}

/** 110193 — cancelamento do insucesso na entrega. */
export function cancelamentoInsucessoEntrega(
  i: CancelamentoProtocoloEventoInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '110193',
    'Cancelamento Insucesso na Entrega da NF-e',
    'AN',
    autor(ctx) + t('nProtEvento', protocolo(i.protocoloEvento, 'nProtEvento'))
  );
}

/** 110140 — EPEC (emissão em contingência). NF-e no AN; NFC-e no EPEC de SP. */
export type EpecInput = {
  readonly dataEmissao: Date;
  readonly tipoOperacao: 0 | 1;
  readonly ieEmitente: string;
  readonly destinatario: {
    readonly uf: string;
    readonly cnpj?: string;
    readonly cpf?: string;
    readonly idEstrangeiro?: string;
    readonly inscricaoEstadual?: string;
  };
  readonly valorTotal: number;
  readonly valorIcms: number;
  /** ICMS ST (só NF-e). */
  readonly valorIcmsSt?: number;
};
export function epec(i: EpecInput, ctx: ContextoEvento): DetalheEvento {
  const d = i.destinatario;
  const docs = [d.cnpj, d.cpf, d.idEstrangeiro].filter((x) => x !== undefined);
  if (docs.length !== 1) throw new NFeError('EPEC: informe um documento do destinatário (cnpj, cpf ou idEstrangeiro)');
  if (!/^[A-Z]{2}$/.test(d.uf ?? '')) throw new NFeError('EPEC: UF do destinatário inválida');
  if (!/^\d{2,14}$|^ISENTO$/.test(i.ieEmitente ?? '')) throw new NFeError('EPEC: IE do emitente inválida');
  const doc =
    d.cnpj !== undefined
      ? t('CNPJ', cnpj(d.cnpj, 'dest.CNPJ'))
      : d.cpf !== undefined
        ? t('CPF', digitos(d.cpf, [11], 'dest.CPF'))
        : t('idEstrangeiro', escapeXml(d.idEstrangeiro ?? ''));
  const totais =
    t('vNF', valor(i.valorTotal, 'vNF')) +
    t('vICMS', valor(i.valorIcms, 'vICMS')) +
    (ctx.modelo === '65' ? '' : t('vST', valor(i.valorIcmsSt ?? 0, 'vST')));
  const dest =
    '<dest>' +
    t('UF', d.uf) +
    doc +
    (d.inscricaoEstadual ? t('IE', escapeXml(d.inscricaoEstadual)) : '') +
    (ctx.modelo === '65' ? '' : totais) +
    '</dest>';
  return detalhe(
    '110140',
    'EPEC',
    'EPEC',
    autor(ctx, '1') +
      t('dhEmi', dataHora(i.dataEmissao)) +
      t('tpNF', i.tipoOperacao === 0 ? '0' : '1') +
      t('IE', i.ieEmitente) +
      dest +
      (ctx.modelo === '65' ? totais : '')
  );
}

const COND_USO_ATOR =
  'O emitente ou destinatário da NF-e, declara que permite o transportador declarado no campo ' +
  'CNPJ/CPF deste evento a autorizar os transportadores subcontratados ou redespachados a terem ' +
  'acesso ao download da NF-e';

/** 110150 — ator interessado (transportador) com acesso ao XML (Ambiente Nacional). */
export type AtorInteressadoInput = {
  /** 1 emitente, 2 destinatário, 3 transportador. */
  readonly tipoAutor: 1 | 2 | 3;
  readonly cnpj?: string;
  readonly cpf?: string;
  /**
   * Permite ao transportador autorizar subcontratados (tpAutorizacao 1 + xCondUso).
   * Default false (tpAutorizacao 0).
   */
  readonly permiteSubcontratados?: boolean;
};
export function atorInteressado(i: AtorInteressadoInput, ctx: ContextoEvento): DetalheEvento {
  if (![1, 2, 3].includes(i.tipoAutor)) throw new NFeError('tpAutor: informe 1, 2 ou 3');
  if ((i.cnpj === undefined) === (i.cpf === undefined)) throw new NFeError('autXML: informe cnpj ou cpf');
  const doc = i.cnpj !== undefined ? t('CNPJ', cnpj(i.cnpj, 'autXML.CNPJ')) : t('CPF', digitos(i.cpf!, [11], 'autXML.CPF'));
  // O XSD deixa tpAutorizacao opcional, mas o AN rejeita sem ele (827): vai sempre.
  const autorizacao =
    t('tpAutorizacao', i.permiteSubcontratados ? '1' : '0') +
    (i.permiteSubcontratados ? t('xCondUso', COND_USO_ATOR) : '');
  return detalhe(
    '110150',
    'Ator interessado na NF-e',
    'AN',
    autor(ctx, String(i.tipoAutor)) + `<autXML>${doc}</autXML>` + autorizacao
  );
}

/** Pagamento conciliado no ECONF. */
export type PagamentoConciliado = {
  readonly indicador?: 0 | 1;
  readonly forma: string;
  readonly descricao?: string;
  readonly valor: number;
  readonly data: Date | string;
  /** Pagador: CNPJ e UF (opcionais em conjunto). */
  readonly pagador?: {
    readonly cnpj: string;
    readonly uf: string;
    readonly cnpjInstituicao?: string;
    readonly bandeira?: string;
    readonly autorizacao?: string;
  };
  readonly recebedor?: { readonly cnpj: string; readonly uf: string };
};

/** 110750 — conciliação financeira (ECONF). */
export type ConciliacaoFinanceiraInput = { readonly pagamentos: readonly PagamentoConciliado[] };
export function conciliacaoFinanceira(i: ConciliacaoFinanceiraInput, ctx: ContextoEvento): DetalheEvento {
  const lista = i.pagamentos;
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > 100) {
    throw new NFeError('detPag: informe de 1 a 100 pagamentos');
  }
  const uf = (s: string, campo: string): string => {
    if (!/^[A-Z]{2}$/.test(s ?? '')) throw new NFeError(`${campo}: UF inválida`);
    return s;
  };
  const corpo = lista
    .map((p) => {
      const pg = p.pagador;
      return (
        '<detPag>' +
        (p.indicador !== undefined ? t('indPag', p.indicador) : '') +
        t('tPag', digitos(p.forma, [2], 'tPag')) +
        (p.descricao ? t('xPag', texto(p.descricao, 2, 60, 'xPag')) : '') +
        t('vPag', valor(p.valor, 'vPag')) +
        t('dPag', data(p.data, 'dPag')) +
        (pg
          ? t('CNPJPag', cnpj(pg.cnpj, 'CNPJPag')) +
            t('UFPag', uf(pg.uf, 'UFPag')) +
            (pg.cnpjInstituicao ? t('CNPJIF', cnpj(pg.cnpjInstituicao, 'CNPJIF')) : '') +
            (pg.bandeira ? t('tBand', digitos(pg.bandeira, [2], 'tBand')) : '') +
            (pg.autorizacao ? t('cAut', texto(pg.autorizacao, 1, 128, 'cAut')) : '')
          : '') +
        (p.recebedor
          ? t('CNPJReceb', cnpj(p.recebedor.cnpj, 'CNPJReceb')) + t('UFReceb', uf(p.recebedor.uf, 'UFReceb'))
          : '') +
        '</detPag>'
      );
    })
    .join('');
  return detalhe('110750', 'ECONF', 'ECONF', t('verAplic', escapeXml(ctx.verAplic)) + corpo);
}

/** 110751 — cancelamento da conciliação financeira. */
export function cancelamentoConciliacaoFinanceira(
  i: CancelamentoProtocoloEventoInput,
  ctx: ContextoEvento
): DetalheEvento {
  return detalhe(
    '110751',
    'Cancelamento Conciliação Financeira',
    'ECONF',
    t('verAplic', escapeXml(ctx.verAplic)) + t('nProtEvento', protocolo(i.protocoloEvento, 'nProtEvento'))
  );
}

/** 111500 / 111501 — pedido de prorrogação do prazo de retorno (1º ou 2º prazo). */
export type PedidoProrrogacaoInput = {
  readonly prazo: 1 | 2;
  readonly protocolo: string;
  readonly itens: readonly { readonly item: number; readonly quantidade: number }[];
};
export function pedidoProrrogacao(i: PedidoProrrogacaoInput): DetalheEvento {
  if (i.prazo !== 1 && i.prazo !== 2) throw new NFeError('prazo: informe 1 ou 2');
  const corpo = itens(i.itens, 'itemPedido')
    .map(
      (x) =>
        `<itemPedido numItem="${x.item}">${t('qtdeItem', quantidade(x.quantidade, 'qtdeItem'))}</itemPedido>`
    )
    .join('');
  return detalhe(
    i.prazo === 1 ? '111500' : '111501',
    'Pedido de Prorrogação',
    'UF',
    t('nProt', protocolo(i.protocolo)) + corpo
  );
}

/** 111502 / 111503 — cancelamento do pedido de prorrogação. */
export type CancelamentoProrrogacaoInput = {
  readonly prazo: 1 | 2;
  /** Id do pedido cancelado: "ID" + tpEvento + chave + nSeqEvento. */
  readonly idPedido: string;
  /** Protocolo do evento de pedido de prorrogação. */
  readonly protocolo: string;
};
export function cancelamentoProrrogacao(
  i: CancelamentoProrrogacaoInput
): DetalheEvento {
  if (i.prazo !== 1 && i.prazo !== 2) throw new NFeError('prazo: informe 1 ou 2');
  if (!/^ID\d{52}$/.test(i.idPedido ?? '')) throw new NFeError('idPedidoCancelado: formato ID + 52 dígitos');
  return detalhe(
    i.prazo === 1 ? '111502' : '111503',
    'Cancelamento de Pedido de Prorrogação',
    'UF',
    t('idPedidoCancelado', i.idPedido) + t('nProt', protocolo(i.protocolo))
  );
}

/** Manifestação do destinatário (Ambiente Nacional). */
export type TipoManifestacaoEvento = 'confirmacao' | 'ciencia' | 'desconhecimento' | 'naoRealizada';
const MANIFESTACOES: Record<TipoManifestacaoEvento, [string, string, boolean]> = {
  confirmacao: ['210200', 'Confirmacao da Operacao', false],
  ciencia: ['210210', 'Ciencia da Operacao', false],
  desconhecimento: ['210220', 'Desconhecimento da Operacao', false],
  naoRealizada: ['210240', 'Operacao nao Realizada', true]
};

/** 210200 / 210210 / 210220 / 210240 — manifestação do destinatário. */
export type ManifestacaoEventoInput = {
  readonly tipo: TipoManifestacaoEvento;
  /** Obrigatória na operação não realizada (15 a 255 caracteres). */
  readonly justificativa?: string;
};
export function manifestacao(i: ManifestacaoEventoInput): DetalheEvento {
  const cfg = MANIFESTACOES[i.tipo];
  if (!cfg) throw new NFeError('Manifestacao: tipo invalido');
  const [tpEvento, desc, exigeJust] = cfg;
  if (exigeJust && !i.justificativa) {
    throw new NFeError('Manifestacao: justificativa obrigatoria para operacao nao realizada');
  }
  return detalhe(
    tpEvento,
    desc,
    'AN',
    i.justificativa ? t('xJust', texto(i.justificativa, 15, 255, 'xJust')) : ''
  );
}
