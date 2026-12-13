import { ProdutoProps } from '@nfe/domain/entities/Produto';
import {
  IBSCBSProps,
  EnteTributanteProps,
  CreditoPresumidoEnteProps,
  MonofasiaIbsCbsProps,
  MonofasiaAdRemProps,
  MonofasiaIbsAdValoremProps,
  MonofasiaCbsAdValoremProps
} from '@nfe/domain/entities/IbsCbs';
import { NFeError } from '@nfe/shared/errors/NFeError';
import { tag, tagGroup, formatNumber } from '../xml-helper';

/**
 * Grupo IBSCBS do item (NT 2025.002) com os regimes especiais.
 */

/**
 * Normaliza a forma antiga (`pIBSUF`/`pIBSMun`/`pCBS`) para os entes
 * tributantes, para nao quebrar quem ja usa a API anterior.
 */
function entes(ibs: IBSCBSProps): {
  ibsUf: EnteTributanteProps;
  ibsMun: EnteTributanteProps;
  cbs: EnteTributanteProps;
} {
  return {
    ibsUf: ibs.ibsUf ?? { aliquota: ibs.pIBSUF ?? 0 },
    ibsMun: ibs.ibsMun ?? { aliquota: ibs.pIBSMun ?? 0 },
    cbs: ibs.cbs ?? { aliquota: ibs.pCBS ?? 0 }
  };
}

/**
 * Subgrupos comuns a UF, municipio e CBS: diferimento, devolucao e reducao.
 * A ordem no XSD e gDif, gDevTrib, gRed — sempre entre a aliquota e o valor.
 */
function regimesDoEnte(ente: EnteTributanteProps): string {
  const dif = ente.diferimento
    ? tagGroup(
        'gDif',
        tag('pDif', formatNumber(ente.diferimento.percentual, 4)) +
          tag('vDif', formatNumber(ente.diferimento.valor, 2))
      )
    : '';

  const devTrib =
    ente.tributoDevolvido !== undefined
      ? tagGroup(
          'gDevTrib',
          tag('pDevTrib', ente.percentualDevolucao !== undefined ? formatNumber(ente.percentualDevolucao, 4) : undefined) +
            tag('vDevTrib', formatNumber(ente.tributoDevolvido, 2))
        )
      : '';

  const red = ente.reducao
    ? tagGroup(
        'gRed',
        tag('pRedAliq', formatNumber(ente.reducao.percentualReducao, 4)) +
          tag('pAliqEfet', formatNumber(ente.reducao.aliquotaEfetiva, 4))
      )
    : '';

  return dif + devTrib + red;
}

/**
 * Valor do tributo do ente: o informado, ou base x aliquota efetiva (quando ha
 * reducao) ou base x aliquota.
 */
function valorDoEnte(ente: EnteTributanteProps, base: number): number {
  if (ente.valor !== undefined) return ente.valor;

  const aliquota = ente.reducao?.aliquotaEfetiva ?? ente.aliquota;

  return (aliquota / 100) * base;
}

/** gIBSUF, gIBSMun ou gCBS. */
function grupoEnte(
  nome: 'gIBSUF' | 'gIBSMun' | 'gCBS',
  tagAliquota: 'pIBSUF' | 'pIBSMun' | 'pCBS',
  tagValor: 'vIBSUF' | 'vIBSMun' | 'vCBS',
  ente: EnteTributanteProps,
  base: number,
  ibs?: IBSCBSProps
): string {
  // Só na CBS: indTransicao408 logo após o pCBS e gALCZFMCBS antes do vCBS.
  const cbs = nome === 'gCBS' && ibs;
  const zfm = cbs ? ibs.cbsAreaIncentivada : undefined;
  return tagGroup(
    nome,
    tag(tagAliquota, formatNumber(ente.aliquota, 4)) +
      (cbs && ibs.transicaoArt408 ? tag('indTransicao408', '1') : '') +
      regimesDoEnte(ente) +
      (zfm
        ? tagGroup(
            'gALCZFMCBS',
            tag('tpALCZFMCBS', String(zfm.tipo)) +
              tag('nProcSuframa', zfm.processoSuframa) +
              tag('pAliqEfetRegCBS', formatNumber(zfm.aliquotaEfetivaRegular, 4)) +
              tag('vTribRegCBS', formatNumber(zfm.valorRegular, 2))
          )
        : '') +
      tag(tagValor, formatNumber(valorDoEnte(ente, base), 2))
  );
}

/** gIBSCredPres / gCBSCredPres. */
function creditoPresumidoEnte(
  nome: 'gIBSCredPres' | 'gCBSCredPres',
  credito?: CreditoPresumidoEnteProps
): string {
  if (!credito) return '';

  // vCredPres e vCredPresCondSus sao exclusivos no XSD.
  const valor =
    credito.valorCondicaoSuspensiva !== undefined
      ? tag('vCredPresCondSus', formatNumber(credito.valorCondicaoSuspensiva, 2))
      : tag('vCredPres', formatNumber(credito.valor ?? 0, 2));

  return tagGroup(nome, tag('pCredPres', formatNumber(credito.percentual, 4)) + valor);
}

type MonoIbs = MonofasiaAdRemProps | MonofasiaIbsAdValoremProps;
type MonoCbs = MonofasiaAdRemProps | MonofasiaCbsAdValoremProps;

/**
 * Normaliza a monofasia para o leiaute da NT 2025.002 v1.50: `ibs`/`cbs` quando
 * informados; senão os campos legados (`padrao`, `retencao`, `retidoAnteriormente`)
 * viram a modalidade ad rem dos dois tributos.
 */
function normalizarMonofasia(mono: MonofasiaIbsCbsProps): { ibs?: MonoIbs; cbs?: MonoCbs } {
  if (mono.diferimento) {
    throw new NFeError(
      'monofasia.diferimento (gMonoDif) saiu do leiaute da NF-e (NT 2025.002 v1.50) e não pode mais ser informado'
    );
  }
  const legado = (t: 'Ibs' | 'Cbs'): MonofasiaAdRemProps | undefined => {
    const { padrao, retencao, retidoAnteriormente } = mono;
    if (!padrao && !retencao && !retidoAnteriormente) return undefined;
    return {
      modalidade: 'adRem',
      padrao: padrao
        ? { quantidade: padrao.quantidade, aliquota: padrao[`aliquota${t}`], valor: padrao[`valor${t}`] }
        : undefined,
      retencao: retencao
        ? { quantidade: retencao.quantidade, aliquota: retencao[`aliquota${t}`], valor: retencao[`valor${t}`] }
        : undefined,
      valorRetidoAnteriormente: retidoAnteriormente?.[`valor${t}`]
    };
  };
  return { ibs: mono.ibs ?? legado('Ibs'), cbs: mono.cbs ?? legado('Cbs') };
}

/** gIBSMonoAdRem/gIBSMonoAdValorem ou gCBSMonoAdRem/gCBSMonoAdValorem. */
function grupoMonofasia(t: 'IBS' | 'CBS', m?: MonoIbs | MonoCbs): string {
  if (!m) return '';
  const q = (v: number): string => formatNumber(v, 4);
  const v2 = (v: number): string => formatNumber(v, 2);
  const bio = m.biocombustivel
    ? tagGroup(
        'gpBioDiferenca',
        tag('qBCBioComb', q(m.biocombustivel.quantidade)) + tag(`v${t}Diferenca`, v2(m.biocombustivel.valorDiferenca))
      )
    : '';
  const ret =
    m.valorRetidoAnteriormente !== undefined
      ? tagGroup('gMonoRet', tag(`v${t}MonoRet`, v2(m.valorRetidoAnteriormente)))
      : '';

  if (m.modalidade === 'adRem') {
    const padrao = m.padrao
      ? tagGroup(
          'gMonoPadrao',
          tag('qBCMono', q(m.padrao.quantidade)) + tag(`adRem${t}`, q(m.padrao.aliquota)) + tag(`v${t}Mono`, v2(m.padrao.valor))
        )
      : '';
    const reten = m.retencao
      ? tagGroup(
          'gMonoReten',
          tag('qBCMonoReten', q(m.retencao.quantidade)) +
            tag(`adRem${t}Reten`, q(m.retencao.aliquota)) +
            tag(`v${t}MonoReten`, v2(m.retencao.valor))
        )
      : '';
    return tagGroup(`g${t}MonoAdRem`, padrao + reten + ret + bio);
  }

  let padrao = '';
  if (m.padrao && t === 'IBS') {
    const p = (m as MonofasiaIbsAdValoremProps).padrao!;
    padrao = tagGroup(
      'gMonoPadrao',
      tag('vBCMono', v2(p.baseCalculo)) +
        tag('pAliqMonoUF', q(p.aliquotaUf)) +
        tag('vIBSMonoUF', v2(p.valorUf)) +
        tag('pAliqMonoMun', q(p.aliquotaMun)) +
        tag('vIBSMonoMun', v2(p.valorMun)) +
        tag('vIBSMono', v2(p.valor))
    );
  } else if (m.padrao) {
    const p = (m as MonofasiaCbsAdValoremProps).padrao!;
    padrao = tagGroup(
      'gMonoPadrao',
      tag('vBCMono', v2(p.baseCalculo)) + tag('pAliqMonoCBS', q(p.aliquota)) + tag('vCBSMono', v2(p.valor))
    );
  }
  const reten = m.retencao
    ? tagGroup(
        'gMonoReten',
        tag('vBCMonoReten', v2(m.retencao.baseCalculo)) +
          tag('pAliqMonoReten', q(m.retencao.aliquota)) +
          tag(`v${t}MonoReten`, v2(m.retencao.valor))
      )
    : '';
  return tagGroup(`g${t}MonoAdValorem`, padrao + reten + ret + bio);
}

/** Valores de padrão, retenção e retido anteriormente de um tributo monofásico (para os totais). */
function valoresMonofasia(m?: MonoIbs | MonoCbs): { padrao: number; reten: number; ret: number } {
  return {
    padrao: m?.padrao?.valor ?? 0,
    reten: m?.retencao?.valor ?? 0,
    ret: m?.valorRetidoAnteriormente ?? 0
  };
}

/** gIBSCBSMono — tributacao monofasica (NT 2025.002 v1.50). */
function monofasia(ibs: IBSCBSProps): string {
  const mono = ibs.monofasia;
  if (!mono) return '';
  const n = normalizarMonofasia(mono);
  return tagGroup(
    'gIBSCBSMono',
    grupoMonofasia('IBS', n.ibs) +
      grupoMonofasia('CBS', n.cbs) +
      tag('vTotIBSMonoItem', formatNumber(mono.totalIbs, 2)) +
      tag('vTotCBSMonoItem', formatNumber(mono.totalCbs, 2))
  );
}

/**
 * Grupo `IBSCBS` do item.
 */
export function buildIBSCBS(prod: ProdutoProps): string {
  const ibs = prod.ibsCbs;
  if (!ibs) return '';

  const base = ibs.baseCalculo ?? prod.valorTotal;
  const { ibsUf, ibsMun, cbs } = entes(ibs);

  // gIBSCBS, gIBSCBSMono, gTransfCred e gAjusteCompet sao alternativos.
  let principal: string;

  if (ibs.monofasia) {
    principal = monofasia(ibs);
  } else if (ibs.transferenciaCredito) {
    // competApur obrigatório no leiaute a partir do PL_010i (NT 2025.002 v1.60).
    if (!ibs.transferenciaCredito.competencia) {
      throw new NFeError('transferenciaCredito.competencia (competApur, AAAA-MM) é obrigatória no gTransfCred');
    }
    principal = tagGroup(
      'gTransfCred',
      tag('competApur', ibs.transferenciaCredito.competencia) +
        tag('vIBS', formatNumber(ibs.transferenciaCredito.valorIbs, 2)) +
        tag('vCBS', formatNumber(ibs.transferenciaCredito.valorCbs, 2))
    );
  } else if (ibs.ajusteCompetencia) {
    principal = tagGroup(
      'gAjusteCompet',
      tag('competApur', ibs.ajusteCompetencia.competencia) +
        tag('vIBS', formatNumber(ibs.ajusteCompetencia.valorIbs, 2)) +
        tag('vCBS', formatNumber(ibs.ajusteCompetencia.valorCbs, 2))
    );
  } else {
    const vIbsUf = valorDoEnte(ibsUf, base);
    const vIbsMun = valorDoEnte(ibsMun, base);

    const tribRegular = ibs.tributacaoRegular
      ? tagGroup(
          'gTribRegular',
          tag('CSTReg', ibs.tributacaoRegular.cst) +
            tag('cClassTribReg', ibs.tributacaoRegular.cClassTrib) +
            tag('pAliqEfetRegIBSUF', formatNumber(ibs.tributacaoRegular.aliquotaEfetivaIbsUf, 4)) +
            tag('vTribRegIBSUF', formatNumber(ibs.tributacaoRegular.valorIbsUf, 2)) +
            tag(
              'pAliqEfetRegIBSMun',
              formatNumber(ibs.tributacaoRegular.aliquotaEfetivaIbsMun, 4)
            ) +
            tag('vTribRegIBSMun', formatNumber(ibs.tributacaoRegular.valorIbsMun, 2)) +
            tag('pAliqEfetRegCBS', formatNumber(ibs.tributacaoRegular.aliquotaEfetivaCbs, 4)) +
            tag('vTribRegCBS', formatNumber(ibs.tributacaoRegular.valorCbs, 2))
        )
      : '';

    const tribCompraGov = ibs.tributacaoCompraGov
      ? tagGroup(
          'gTribCompraGov',
          tag('pAliqIBSUF', formatNumber(ibs.tributacaoCompraGov.aliquotaIbsUf, 4)) +
            tag('vTribIBSUF', formatNumber(ibs.tributacaoCompraGov.valorIbsUf, 2)) +
            tag('pAliqIBSMun', formatNumber(ibs.tributacaoCompraGov.aliquotaIbsMun, 4)) +
            tag('vTribIBSMun', formatNumber(ibs.tributacaoCompraGov.valorIbsMun, 2)) +
            tag('pAliqCBS', formatNumber(ibs.tributacaoCompraGov.aliquotaCbs, 4)) +
            tag('vTribCBS', formatNumber(ibs.tributacaoCompraGov.valorCbs, 2))
        )
      : '';

    principal = tagGroup(
      'gIBSCBS',
      tag('vBC', formatNumber(base, 2)) +
        (ibs.reducaoBaseCalculo
          ? tagGroup(
              'gRedBC',
              tag('vRedBCIBS', ibs.reducaoBaseCalculo.valorIbs !== undefined ? formatNumber(ibs.reducaoBaseCalculo.valorIbs, 2) : undefined) +
                tag('vRedBCCBS', ibs.reducaoBaseCalculo.valorCbs !== undefined ? formatNumber(ibs.reducaoBaseCalculo.valorCbs, 2) : undefined)
            )
          : '') +
        grupoEnte('gIBSUF', 'pIBSUF', 'vIBSUF', ibsUf, base) +
        grupoEnte('gIBSMun', 'pIBSMun', 'vIBSMun', ibsMun, base) +
        tag('vIBS', formatNumber(vIbsUf + vIbsMun, 2)) +
        grupoEnte('gCBS', 'pCBS', 'vCBS', cbs, base, ibs) +
        tribRegular +
        tribCompraGov
    );
  }

  // gTribSN (NT 2026.005): vem depois do choice principal e antes do gEstornoCred.
  const sn = ibs.simplesNacional;
  const tribSN = sn
    ? tagGroup(
        'gTribSN',
        (sn.ibs
          ? tagGroup(
              'gIBSSN',
              tag('pIBSSN', formatNumber(sn.ibs.aliquota, 4)) + tag('vIBSSN', formatNumber(sn.ibs.valor, 2))
            )
          : '') +
          tagGroup(
            'gCBSSN',
            tag('pCBSSN', formatNumber(sn.cbs.aliquota, 4)) + tag('vCBSSN', formatNumber(sn.cbs.valor, 2))
          )
      )
    : '';

  const estorno = ibs.estornoCredito
    ? tagGroup(
        'gEstornoCred',
        tag('vIBSEstCred', formatNumber(ibs.estornoCredito.valorIbs, 2)) +
          tag('vCBSEstCred', formatNumber(ibs.estornoCredito.valorCbs, 2)) +
          tag('dPerda', ibs.estornoCredito.dataPerda)
      )
    : '';

  // gCredPresOper e gCredPresIBSZFM sao alternativos.
  const credito = ibs.creditoPresumido
    ? tagGroup(
        'gCredPresOper',
        tag('vBCCredPres', formatNumber(ibs.creditoPresumido.baseCalculo, 2)) +
          tag('cCredPres', ibs.creditoPresumido.codigo) +
          tag('xDecPag', ibs.creditoPresumido.declaracaoPagamento) +
          creditoPresumidoEnte('gIBSCredPres', ibs.creditoPresumido.ibs) +
          creditoPresumidoEnte('gCBSCredPres', ibs.creditoPresumido.cbs)
      )
    : ibs.creditoPresumidoZfm
      ? tagGroup(
          'gCredPresIBSZFM',
          tag('competApur', ibs.creditoPresumidoZfm.competencia) +
            tag('tpCredPresIBSZFM', ibs.creditoPresumidoZfm.tipo) +
            tag('vCredPresIBSZFM', formatNumber(ibs.creditoPresumidoZfm.valor, 2))
        )
      : '';

  return tagGroup(
    'IBSCBS',
    tag('CST', ibs.cst) +
      tag('cClassTrib', ibs.cClassTrib) +
      tag('indDoacao', ibs.doacao ? '1' : undefined) +
      principal +
      tribSN +
      estorno +
      credito
  );
}

/**
 * Numeros de IBS/CBS de um item, para compor o `IBSCBSTot` da nota.
 */
export type TotaisIbsCbsItem = {
  base: number;
  ibsUf: number;
  ibsMun: number;
  cbs: number;
  difUf: number;
  difMun: number;
  difCbs: number;
  devUf: number;
  devMun: number;
  devCbs: number;
  credPresIbs: number;
  credPresCondSusIbs: number;
  credPresCbs: number;
  credPresCondSusCbs: number;
  estornoIbs: number;
  estornoCbs: number;
  monoIbs: number;
  monoCbs: number;
  monoIbsReten: number;
  monoCbsReten: number;
  monoIbsRet: number;
  monoCbsRet: number;
  temMono: boolean;
  /** gTribSN no item: o total gTribSN só existe com pelo menos um (W59h-10/20). */
  temSimples: boolean;
  ibsSN: number;
  cbsSN: number;
  /** O grupo gIBS/gCBS do total so existe quando o item usa o gIBSCBS. */
  temTributacao: boolean;
};

export function totaisIbsCbsDoItem(prod: ProdutoProps): TotaisIbsCbsItem | null {
  const ibs = prod.ibsCbs;
  if (!ibs) return null;

  const base = ibs.baseCalculo ?? prod.valorTotal;
  const { ibsUf, ibsMun, cbs } = entes(ibs);
  const mono = ibs.monofasia;
  const monoN = mono ? normalizarMonofasia(mono) : {};
  const monoIbs = valoresMonofasia(monoN.ibs);
  const monoCbs = valoresMonofasia(monoN.cbs);
  const cred = ibs.creditoPresumido;

  // gTransfCred e gAjusteCompet nao entram nos totais de tributacao.
  const temTributacao = !mono && !ibs.transferenciaCredito && !ibs.ajusteCompetencia;

  return {
    base: temTributacao ? base : 0,
    ibsUf: temTributacao ? valorDoEnte(ibsUf, base) : 0,
    ibsMun: temTributacao ? valorDoEnte(ibsMun, base) : 0,
    cbs: temTributacao ? valorDoEnte(cbs, base) : 0,
    difUf: temTributacao ? (ibsUf.diferimento?.valor ?? 0) : 0,
    difMun: temTributacao ? (ibsMun.diferimento?.valor ?? 0) : 0,
    difCbs: temTributacao ? (cbs.diferimento?.valor ?? 0) : 0,
    devUf: temTributacao ? (ibsUf.tributoDevolvido ?? 0) : 0,
    devMun: temTributacao ? (ibsMun.tributoDevolvido ?? 0) : 0,
    devCbs: temTributacao ? (cbs.tributoDevolvido ?? 0) : 0,
    credPresIbs: cred?.ibs?.valor ?? 0,
    credPresCondSusIbs: cred?.ibs?.valorCondicaoSuspensiva ?? 0,
    credPresCbs: cred?.cbs?.valor ?? 0,
    credPresCondSusCbs: cred?.cbs?.valorCondicaoSuspensiva ?? 0,
    estornoIbs: ibs.estornoCredito?.valorIbs ?? 0,
    estornoCbs: ibs.estornoCredito?.valorCbs ?? 0,
    monoIbs: monoIbs.padrao,
    monoCbs: monoCbs.padrao,
    monoIbsReten: monoIbs.reten,
    monoCbsReten: monoCbs.reten,
    monoIbsRet: monoIbs.ret,
    monoCbsRet: monoCbs.ret,
    temMono: Boolean(mono),
    temSimples: Boolean(ibs.simplesNacional),
    ibsSN: ibs.simplesNacional?.ibs?.valor ?? 0,
    cbsSN: ibs.simplesNacional?.cbs.valor ?? 0,
    temTributacao
  };
}
