/**
 * Grupo IBS/CBS do item (tipo TTribNFe), da reforma tributaria do consumo
 * (EC 132/2023, LC 214/2025, NT 2025.002).
 *
 * A tributacao normal usa `gIBSCBS`. Os regimes especiais entram como
 * subgrupos: diferimento (`gDif`), reducao de aliquota (`gRed`), devolucao de
 * tributo (`gDevTrib`), tributacao regular de comparacao (`gTribRegular`) e
 * compra governamental (`gTribCompraGov`).
 *
 * Alternativas ao `gIBSCBS`, mutuamente exclusivas: monofasia
 * (`gIBSCBSMono`), transferencia de credito (`gTransfCred`) e ajuste de
 * competencia (`gAjusteCompet`).
 */

/** gDif — diferimento do tributo. */
export type DiferimentoIbsCbsProps = {
  /** pDif — percentual diferido. */
  readonly percentual: number;
  /** vDif — valor diferido. */
  readonly valor: number;
};

/** gRed — reducao de aliquota. */
export type ReducaoIbsCbsProps = {
  /** pRedAliq — percentual de reducao. */
  readonly percentualReducao: number;
  /** pAliqEfet — aliquota efetiva depois da reducao. */
  readonly aliquotaEfetiva: number;
};

/**
 * Um ente tributante do IBS/CBS (UF, municipio ou CBS) com seus regimes.
 */
export type EnteTributanteProps = {
  /** Aliquota do ente (pIBSUF, pIBSMun ou pCBS). */
  readonly aliquota: number;
  readonly diferimento?: DiferimentoIbsCbsProps;
  /** gDevTrib — vDevTrib, valor do tributo devolvido. */
  readonly tributoDevolvido?: number;
  /** gDevTrib/pDevTrib — percentual de devolução (art. 118 da LC 214/25). */
  readonly percentualDevolucao?: number;
  readonly reducao?: ReducaoIbsCbsProps;
  /** Valor do tributo. Calculado a partir da base e da aliquota quando ausente. */
  readonly valor?: number;
};

/** gTribRegular — tributacao que seria devida no regime regular. */
export type TributacaoRegularProps = {
  /** CSTReg */
  readonly cst: string;
  /** cClassTribReg */
  readonly cClassTrib: string;
  readonly aliquotaEfetivaIbsUf: number;
  readonly valorIbsUf: number;
  readonly aliquotaEfetivaIbsMun: number;
  readonly valorIbsMun: number;
  readonly aliquotaEfetivaCbs: number;
  readonly valorCbs: number;
};

/** gTribCompraGov — tributacao na compra governamental. */
export type TributacaoCompraGovProps = {
  readonly aliquotaIbsUf: number;
  readonly valorIbsUf: number;
  readonly aliquotaIbsMun: number;
  readonly valorIbsMun: number;
  readonly aliquotaCbs: number;
  readonly valorCbs: number;
};

/** gMonoPadrao — monofasia padrao. */
export type MonofasiaPadraoProps = {
  /** qBCMono — quantidade tributada. */
  readonly quantidade: number;
  /** adRemIBS — aliquota ad rem do IBS. */
  readonly aliquotaIbs: number;
  /** adRemCBS — aliquota ad rem da CBS. */
  readonly aliquotaCbs: number;
  readonly valorIbs: number;
  readonly valorCbs: number;
};

/** gMonoReten — monofasia com retencao. */
export type MonofasiaRetencaoProps = {
  readonly quantidade: number;
  readonly aliquotaIbs: number;
  readonly valorIbs: number;
  readonly aliquotaCbs: number;
  readonly valorCbs: number;
};

/**
 * gMonoDif — monofasia com diferimento.
 * @deprecated Removido do leiaute pela NT 2025.002 v1.50 (em producao desde 03/11/2026);
 * informar gera erro.
 */
export type MonofasiaDiferimentoProps = {
  readonly percentualIbs: number;
  readonly valorIbs: number;
  readonly percentualCbs: number;
  readonly valorCbs: number;
};

/** gpBioDiferenca — diferenca do biocombustivel na mistura. */
export type MonofasiaBiocombustivelProps = {
  /** qBCBioComb — quantidade de biocombustivel. */
  readonly quantidade: number;
  /** vIBSDiferenca / vCBSDiferenca. */
  readonly valorDiferenca: number;
};

/** Monofasia ad rem (aliquota em R$ por unidade): gIBSMonoAdRem / gCBSMonoAdRem. */
export type MonofasiaAdRemProps = {
  readonly modalidade: 'adRem';
  /** gMonoPadrao: qBCMono, adRem*, v*Mono. */
  readonly padrao?: { readonly quantidade: number; readonly aliquota: number; readonly valor: number };
  /** gMonoReten: qBCMonoReten, adRem*Reten, v*MonoReten. */
  readonly retencao?: { readonly quantidade: number; readonly aliquota: number; readonly valor: number };
  /** gMonoRet: v*MonoRet — valor retido anteriormente. */
  readonly valorRetidoAnteriormente?: number;
  readonly biocombustivel?: MonofasiaBiocombustivelProps;
};

/** IBS ad valorem: gIBSMonoAdValorem (aliquotas percentuais de UF e Municipio). */
export type MonofasiaIbsAdValoremProps = {
  readonly modalidade: 'adValorem';
  /** gMonoPadrao: vBCMono, pAliqMonoUF, vIBSMonoUF, pAliqMonoMun, vIBSMonoMun, vIBSMono. */
  readonly padrao?: {
    readonly baseCalculo: number;
    readonly aliquotaUf: number;
    readonly valorUf: number;
    readonly aliquotaMun: number;
    readonly valorMun: number;
    readonly valor: number;
  };
  /** gMonoReten: vBCMonoReten, pAliqMonoReten, vIBSMonoReten. */
  readonly retencao?: { readonly baseCalculo: number; readonly aliquota: number; readonly valor: number };
  readonly valorRetidoAnteriormente?: number;
  readonly biocombustivel?: MonofasiaBiocombustivelProps;
};

/** CBS ad valorem: gCBSMonoAdValorem. */
export type MonofasiaCbsAdValoremProps = {
  readonly modalidade: 'adValorem';
  /** gMonoPadrao: vBCMono, pAliqMonoCBS, vCBSMono. */
  readonly padrao?: { readonly baseCalculo: number; readonly aliquota: number; readonly valor: number };
  readonly retencao?: { readonly baseCalculo: number; readonly aliquota: number; readonly valor: number };
  readonly valorRetidoAnteriormente?: number;
  readonly biocombustivel?: MonofasiaBiocombustivelProps;
};

/**
 * gIBSCBSMono — tributacao monofasica de IBS/CBS (leiaute da NT 2025.002 v1.50).
 *
 * Forma recomendada: `ibs` e `cbs`, cada um ad rem ou ad valorem. Os campos
 * `padrao`, `retencao` e `retidoAnteriormente` continuam aceitos e viram a
 * modalidade ad rem para IBS e CBS (de `retidoAnteriormente` so os valores
 * seguem no leiaute).
 */
export type MonofasiaIbsCbsProps = {
  readonly ibs?: MonofasiaAdRemProps | MonofasiaIbsAdValoremProps;
  readonly cbs?: MonofasiaAdRemProps | MonofasiaCbsAdValoremProps;
  readonly padrao?: MonofasiaPadraoProps;
  readonly retencao?: MonofasiaRetencaoProps;
  /** gMonoRet — imposto retido anteriormente (so os valores seguem no leiaute). */
  readonly retidoAnteriormente?: MonofasiaRetencaoProps;
  /** @deprecated gMonoDif saiu do leiaute (NT 2025.002 v1.50); informar gera erro. */
  readonly diferimento?: MonofasiaDiferimentoProps;
  /** vTotIBSMonoItem — total do IBS monofasico do item. */
  readonly totalIbs: number;
  /** vTotCBSMonoItem — total da CBS monofasica do item. */
  readonly totalCbs: number;
};

/** xDecPag (NT 2025.002 v1.60): texto literal exigido pelo XSD, com acentos. */
export const DECLARACAO_PAGAMENTO_FORNECEDOR =
  'Declaro, para fins de apropriação do crédito presumido solicitado, relativo à operação registrada no documento fiscal eletrônico: I - já ter efetuado o pagamento integral do valor da operação ao fornecedor, nos termos do art. 126, § 5º, II, da Lei Complementar nº 214, de 16 de janeiro de 2025; II - estar ciente de que a prestação de declaração falsa sujeita-me às penalidades administrativas e sanções penais previstas na legislação, sem prejuízo do estorno do crédito indevidamente apropriado com os acréscimos legais.' as const;

/** xDecPag sem acentos (o XSD aceita as duas formas). */
export const DECLARACAO_PAGAMENTO_FORNECEDOR_SEM_ACENTO =
  'Declaro, para fins de apropriacao do credito presumido solicitado, relativo a operacao registrada no documento fiscal eletronico: I - ja ter efetuado o pagamento integral do valor da operacao ao fornecedor, nos termos do art. 126, paragrafo 5o, II, da Lei Complementar no 214, de 16 de janeiro de 2025; II - estar ciente de que a prestacao de declaracao falsa sujeita-me as penalidades administrativas e sancoes penais previstas na legislacao, sem prejuizo do estorno do credito indevidamente apropriado com os acrescimos legais.' as const;

/** gTribSN — composição do IBS/CBS para o Simples Nacional (NT 2026.005). */
export type TributacaoSimplesNacionalProps = {
  /** gIBSSN: pIBSSN (alíquota efetiva) e vIBSSN. */
  readonly ibs?: { readonly aliquota: number; readonly valor: number };
  /** gCBSSN: pCBSSN (alíquota efetiva) e vCBSSN. */
  readonly cbs: { readonly aliquota: number; readonly valor: number };
};

/** gTransfCred — transferencia de credito. */
export type TransferenciaCreditoProps = {
  /**
   * competApur — periodo de apuracao (AAAA-MM). Obrigatorio no leiaute a partir
   * do PL_010i (NT 2025.002 v1.60, producao em 14/12/2026).
   */
  readonly competencia?: string;
  readonly valorIbs: number;
  readonly valorCbs: number;
};

/** gAjusteCompet — ajuste de competencia. */
export type AjusteCompetenciaProps = {
  /** competApur — competencia de apuracao, no formato AAAA-MM. */
  readonly competencia: string;
  readonly valorIbs: number;
  readonly valorCbs: number;
};

/** gEstornoCred — estorno de credito. */
export type EstornoCreditoProps = {
  readonly valorIbs: number;
  readonly valorCbs: number;
  /** dPerda — data do perecimento, perda, roubo ou furto (AAAA-MM-DD); exigida no tpNFDebito 07. */
  readonly dataPerda?: string;
};

/** gIBSCredPres / gCBSCredPres — credito presumido de um ente. */
export type CreditoPresumidoEnteProps = {
  /** pCredPres — percentual do credito presumido. */
  readonly percentual: number;
  /** vCredPres — valor do credito. Exclusivo com `valorCondicaoSuspensiva`. */
  readonly valor?: number;
  /** vCredPresCondSus — valor sob condicao suspensiva. */
  readonly valorCondicaoSuspensiva?: number;
};

/** gCredPresOper — credito presumido da operacao. */
export type CreditoPresumidoOperacaoProps = {
  /** vBCCredPres — base de calculo do credito presumido. */
  readonly baseCalculo: number;
  /** cCredPres — codigo do credito presumido. */
  readonly codigo: string;
  readonly ibs?: CreditoPresumidoEnteProps;
  readonly cbs?: CreditoPresumidoEnteProps;
  /** xDecPag — declaração de pagamento ao fornecedor: um dos dois literais oficiais (com ou sem acento). */
  readonly declaracaoPagamento?: typeof DECLARACAO_PAGAMENTO_FORNECEDOR | typeof DECLARACAO_PAGAMENTO_FORNECEDOR_SEM_ACENTO;
};

/** gCredPresIBSZFM — credito presumido de IBS na Zona Franca de Manaus. */
export type CreditoPresumidoZfmProps = {
  /** competApur — competencia de apuracao (AAAA-MM). */
  readonly competencia: string;
  /** tpCredPresIBSZFM — tipo do credito presumido. */
  readonly tipo: string;
  /** vCredPresIBSZFM — valor do credito. */
  readonly valor: number;
};

/**
 * Grupo IBSCBS completo do item.
 *
 * Retrocompatibilidade: a forma antiga (`pIBSUF`, `pIBSMun`, `pCBS` no nivel
 * de cima) continua valendo e e convertida internamente para `ibsUf`, `ibsMun`
 * e `cbs`.
 */
export type IBSCBSProps = {
  /** CST do IBS/CBS. */
  readonly cst: string;
  /** cClassTrib — classificacao tributaria (6 digitos). */
  readonly cClassTrib: string;
  /** indDoacao — marca a operacao como doacao. */
  readonly doacao?: boolean;

  /** Base de calculo do grupo. Default: o valor total do item. */
  readonly baseCalculo?: number;
  /** gRedBC — redução da base de cálculo na venda/revenda de bens de capital (arts. 406 e 407). */
  readonly reducaoBaseCalculo?: { readonly valorIbs?: number; readonly valorCbs?: number };
  /** gCBS/indTransicao408 — fornecimento tributado por PIS/COFINS (art. 408); a pCBS pode ser zero. */
  readonly transicaoArt408?: boolean;
  /** gCBS/gALCZFMCBS — alíquota zero da CBS em área incentivada (ALC/ZFM). */
  readonly cbsAreaIncentivada?: {
    /** tpALCZFMCBS: 1 sem processo industrial aprovado, 2 com processo aprovado na Suframa. */
    readonly tipo: 1 | 2;
    /** nProcSuframa — processo na Suframa (8 a 12 caracteres). */
    readonly processoSuframa?: string;
    /** pAliqEfetRegCBS — alíquota efetiva fora da área incentivada. */
    readonly aliquotaEfetivaRegular: number;
    /** vTribRegCBS — CBS fora da área incentivada. */
    readonly valorRegular: number;
  };

  /** @deprecated Use `ibsUf.aliquota`. */
  readonly pIBSUF?: number;
  /** @deprecated Use `ibsMun.aliquota`. */
  readonly pIBSMun?: number;
  /** @deprecated Use `cbs.aliquota`. */
  readonly pCBS?: number;

  readonly ibsUf?: EnteTributanteProps;
  readonly ibsMun?: EnteTributanteProps;
  readonly cbs?: EnteTributanteProps;

  readonly tributacaoRegular?: TributacaoRegularProps;
  readonly tributacaoCompraGov?: TributacaoCompraGovProps;

  /** Alternativa ao gIBSCBS: tributacao monofasica. */
  readonly monofasia?: MonofasiaIbsCbsProps;
  /** Alternativa ao gIBSCBS: transferencia de credito. */
  readonly transferenciaCredito?: TransferenciaCreditoProps;
  /** Alternativa ao gIBSCBS: ajuste de competencia. */
  readonly ajusteCompetencia?: AjusteCompetenciaProps;

  readonly estornoCredito?: EstornoCreditoProps;
  /**
   * gTribSN — IBS e CBS do Simples Nacional (NT 2026.005). `cbs` é obrigatório no
   * grupo; `ibs` quando o IBS também é apurado pelo Simples.
   */
  readonly simplesNacional?: TributacaoSimplesNacionalProps;
  readonly creditoPresumido?: CreditoPresumidoOperacaoProps;
  readonly creditoPresumidoZfm?: CreditoPresumidoZfmProps;
};
