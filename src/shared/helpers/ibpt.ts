import { NFeError } from '@nfe/shared/errors/NFeError';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import type { ProdutoProps } from '@nfe/domain/entities/Produto';

/**
 * Transparência fiscal (Lei 12.741/2012, Decreto 8.264/2014): valor aproximado
 * dos tributos pela tabela do IBPT ("De Olho no Imposto"), publicada por UF em CSV
 * com as colunas codigo;ex;tipo;descricao;nacionalfederal;importadosfederal;
 * estadual;municipal;vigenciainicio;vigenciafim;chave;versao;fonte.
 */

export type AliquotasIbpt = {
  /** NCM (tipo 0), NBS (tipo 1) ou item da LC 116 (tipo 2). */
  readonly codigo: string;
  readonly ex: string;
  readonly tipo: string;
  readonly descricao: string;
  /** Percentuais. */
  readonly federalNacional: number;
  readonly federalImportado: number;
  readonly estadual: number;
  readonly municipal: number;
  readonly vigenciaInicio?: string;
  readonly vigenciaFim?: string;
  readonly chave?: string;
  readonly versao?: string;
  readonly fonte?: string;
};

function numero(v: string | undefined): number {
  const n = Number((v ?? '').trim().replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export class TabelaIbpt {
  private readonly porCodigo = new Map<string, AliquotasIbpt>();

  private constructor(linhas: readonly AliquotasIbpt[]) {
    for (const l of linhas) this.porCodigo.set(`${l.codigo}|${l.ex}`, l);
  }

  /** Lê o CSV do IBPT (separador `;`, cabeçalho na primeira linha). */
  static fromCsv(csv: string): TabelaIbpt {
    const linhas = csv.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
    if (linhas.length < 2) throw new NFeError('Tabela IBPT vazia');
    const cab = linhas[0].split(';').map((c) => c.trim().toLowerCase());
    const col = (nome: string): number => cab.indexOf(nome);
    const obrig = ['codigo', 'nacionalfederal', 'importadosfederal', 'estadual', 'municipal'];
    const falta = obrig.filter((c) => col(c) < 0);
    if (falta.length) throw new NFeError(`Tabela IBPT sem as colunas: ${falta.join(', ')}`);
    const campo = (cels: string[], nome: string): string | undefined =>
      col(nome) >= 0 ? cels[col(nome)]?.trim() : undefined;
    return new TabelaIbpt(
      linhas.slice(1).map((l) => {
        const c = l.split(';');
        return {
          codigo: (campo(c, 'codigo') ?? '').replace(/\D/g, ''),
          ex: campo(c, 'ex') ?? '',
          tipo: campo(c, 'tipo') ?? '0',
          descricao: campo(c, 'descricao') ?? '',
          federalNacional: numero(campo(c, 'nacionalfederal')),
          federalImportado: numero(campo(c, 'importadosfederal')),
          estadual: numero(campo(c, 'estadual')),
          municipal: numero(campo(c, 'municipal')),
          vigenciaInicio: campo(c, 'vigenciainicio'),
          vigenciaFim: campo(c, 'vigenciafim'),
          chave: campo(c, 'chave'),
          versao: campo(c, 'versao'),
          fonte: campo(c, 'fonte')
        };
      })
    );
  }

  /** Alíquotas do código (NCM/NBS); com `ex`, tenta a exceção e cai na regra geral. */
  buscar(codigo: string, ex = ''): AliquotasIbpt | undefined {
    const c = (codigo ?? '').replace(/\D/g, '');
    return this.porCodigo.get(`${c}|${ex}`) ?? this.porCodigo.get(`${c}|`);
  }

  get tamanho(): number {
    return this.porCodigo.size;
  }
}

/** Origens 1, 2, 6 e 7 do ICMS usam a alíquota federal de importados. */
const ORIGEM_IMPORTADA = new Set([1, 2, 6, 7]);

export type TributosItem = {
  readonly item: number;
  readonly federal: number;
  readonly estadual: number;
  readonly municipal: number;
  readonly total: number;
};

export type TributosAproximados = {
  readonly federal: number;
  readonly estadual: number;
  readonly municipal: number;
  readonly total: number;
  readonly porItem: readonly TributosItem[];
  /** Itens cujo NCM não está na tabela (ficam sem valor). */
  readonly itensSemAliquota: readonly number[];
  /** "Trib aprox R$ ... Fonte: IBPT <chave>" — para o infCpl e o cupom. */
  readonly texto: string;
};

const r2 = (n: number): number => Math.round(n * 100) / 100;
const brl = (n: number): string => n.toFixed(2).replace('.', ',');

/**
 * Valor aproximado dos tributos por item: (vProd − desconto) × alíquota federal
 * (nacional ou importada, pela origem do ICMS) + estadual + municipal.
 */
export function calcularTributosAproximados(
  produtos: readonly ProdutoProps[],
  tabela: TabelaIbpt
): TributosAproximados {
  const porItem: TributosItem[] = [];
  const itensSemAliquota: number[] = [];
  let fonte: AliquotasIbpt | undefined;
  for (const p of produtos) {
    const a = tabela.buscar(p.ncm, p.extipi ?? '');
    if (!a) {
      itensSemAliquota.push(p.numero);
      continue;
    }
    fonte ??= a;
    const base = Math.max(0, p.valorTotal - (p.valorDesconto ?? 0));
    const fed = p.icms && ORIGEM_IMPORTADA.has(p.icms.origem) ? a.federalImportado : a.federalNacional;
    const federal = r2((base * fed) / 100);
    const estadual = r2((base * a.estadual) / 100);
    const municipal = r2((base * a.municipal) / 100);
    porItem.push({ item: p.numero, federal, estadual, municipal, total: r2(federal + estadual + municipal) });
  }
  const soma = (k: keyof Omit<TributosItem, 'item'>): number => r2(porItem.reduce((s, i) => s + i[k], 0));
  const federal = soma('federal');
  const estadual = soma('estadual');
  const municipal = soma('municipal');
  const origem = [fonte?.fonte ?? 'IBPT', fonte?.chave].filter(Boolean).join(' ');
  return {
    federal,
    estadual,
    municipal,
    total: r2(federal + estadual + municipal),
    porItem,
    itensSemAliquota,
    texto:
      `Trib aprox R$ ${brl(federal)} Federal, R$ ${brl(estadual)} Estadual e ` +
      `R$ ${brl(municipal)} Municipal Fonte: ${origem}`
  };
}

/**
 * Devolve a NF-e com `tributosAproximados` (vTotTrib) em cada item e o texto da
 * Lei 12.741 acrescentado às informações complementares.
 */
export function aplicarTributosAproximados(nfe: NFeProps, tabela: TabelaIbpt): NFeProps {
  const t = calcularTributosAproximados(nfe.produtos, tabela);
  const porItem = new Map(t.porItem.map((i) => [i.item, i.total]));
  return {
    ...nfe,
    produtos: nfe.produtos.map((p) =>
      porItem.has(p.numero) ? { ...p, tributosAproximados: porItem.get(p.numero) } : p
    ),
    informacoesComplementares: [nfe.informacoesComplementares, t.texto].filter(Boolean).join(' ')
  };
}
