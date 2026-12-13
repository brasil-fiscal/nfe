import {
  declaracaoImportacaoSchema,
  detalheExportacaoSchema,
  rastroSchema,
  creditoPresumidoItemSchema,
  veiculoNovoSchema,
  medicamentoSchema,
  armamentoSchema,
  combustivelSchema,
  produtoNFFSchema,
  embalagemSchema,
  observacaoItemSchema,
  dfeReferenciadoSchema,
  identificacaoProdutoSchema
} from './produto-detalhes-schema';
import {
  DECLARACAO_PAGAMENTO_FORNECEDOR,
  DECLARACAO_PAGAMENTO_FORNECEDOR_SEM_ACENTO
} from '@nfe/domain/entities/IbsCbs';
import { z } from 'zod/v4';
import { gtinValido, SEM_GTIN } from '@nfe/shared/helpers/gtin';

/** cEAN/cEANTrib: "SEM GTIN" ou GTIN-8/12/13/14 com dígito verificador válido. */
function gtinSchema(campo: string, regra: string): z.ZodType<string> {
  return z
    .string()
    .refine((v) => v === '' || v === SEM_GTIN || gtinValido(v), {
      message: `${campo}: GTIN invalido (digito verificador ou tamanho) — regra ${regra}`
    });
}

export const icmsSchema = z.object({
  origem: z.int().min(0).max(8),
  cst: z.string().length(2).optional(),
  csosn: z.string().min(3).max(3).optional(),
  aliquota: z.number().min(0).optional(),
  baseCalculo: z.number().min(0).optional(),
  valor: z.number().min(0).optional(),

  modalidadeBaseCalculo: z.int().min(0).max(3).optional(),
  percentualReducaoBase: z.number().min(0).max(100).optional(),

  baseCalculoFcp: z.number().min(0).optional(),
  aliquotaFcp: z.number().min(0).max(100).optional(),
  valorFcp: z.number().min(0).optional(),

  modalidadeBaseCalculoST: z.int().min(0).max(5).optional(),
  percentualMva: z.number().min(0).optional(),
  percentualReducaoBaseST: z.number().min(0).max(100).optional(),
  baseCalculoST: z.number().min(0).optional(),
  aliquotaST: z.number().min(0).max(100).optional(),
  valorST: z.number().min(0).optional(),
  baseCalculoFcpST: z.number().min(0).optional(),
  aliquotaFcpST: z.number().min(0).max(100).optional(),
  valorFcpST: z.number().min(0).optional(),

  baseCalculoSTRetido: z.number().min(0).optional(),
  aliquotaSTConsumidorFinal: z.number().min(0).max(100).optional(),
  valorSTRetido: z.number().min(0).optional(),
  valorSubstituto: z.number().min(0).optional(),
  baseCalculoFcpSTRetido: z.number().min(0).optional(),
  aliquotaFcpSTRetido: z.number().min(0).max(100).optional(),
  valorFcpSTRetido: z.number().min(0).optional(),

  valorDesonerado: z.number().min(0).optional(),
  motivoDesoneracao: z.int().min(0).max(99).optional(),

  percentualDiferimento: z.number().min(0).max(100).optional(),

  aliquotaCreditoSN: z.number().min(0).max(100).optional(),
  valorCreditoSN: z.number().min(0).optional(),

  percentualBaseOperacaoPropria: z.number().min(0).max(100).optional(),
  ufSt: z.string().length(2).optional(),

  codigoBeneficioReducaoBase: z.string().min(8).max(10).optional(),
  valorOperacao: z.number().min(0).optional(),
  percentualFcpDiferido: z.number().min(0).max(100).optional(),
  valorFcpDiferido: z.number().min(0).optional(),
  valorFcpEfetivo: z.number().min(0).optional(),

  indicadorDeducaoDesoneracao: z.literal(0).or(z.literal(1)).optional(),
  valorStDesonerado: z.number().min(0).optional(),
  motivoStDesoneracao: z.int().min(0).max(99).optional(),

  baseCalculoSTDestino: z.number().min(0).optional(),
  valorSTDestino: z.number().min(0).optional(),

  efetivo: z
    .object({
      percentualReducaoBase: z.number().min(0).max(100),
      baseCalculo: z.number().min(0),
      aliquota: z.number().min(0).max(100),
      valor: z.number().min(0)
    })
    .optional(),

  monofasico: z
    .object({
      quantidade: z.number().min(0).optional(),
      aliquotaAdRem: z.number().min(0).optional(),
      valor: z.number().min(0).optional(),
      quantidadeRetencao: z.number().min(0).optional(),
      aliquotaAdRemRetencao: z.number().min(0).optional(),
      valorRetencao: z.number().min(0).optional(),
      percentualReducaoAdRem: z.number().min(0).max(100).optional(),
      motivoReducaoAdRem: z.int().min(0).max(9).optional(),
      quantidadeRetido: z.number().min(0).optional(),
      aliquotaAdRemRetido: z.number().min(0).optional(),
      valorRetido: z.number().min(0).optional(),
      valorOperacao: z.number().min(0).optional(),
      percentualDiferimento: z.number().min(0).max(100).optional(),
      valorDiferido: z.number().min(0).optional(),
      quantidadeDiferida: z.number().min(0).optional(),
      aliquotaAdRemDiferida: z.number().min(0).optional()
    })
    .optional()
});

export const icmsUfDestSchema = z.object({
  baseCalculo: z.number().min(0).optional(),
  baseCalculoFcp: z.number().min(0).optional(),
  aliquotaFcp: z.number().min(0).max(100).optional(),
  aliquotaInterna: z.number().min(0).max(100),
  aliquotaInterestadual: z.literal(4).or(z.literal(7)).or(z.literal(12)),
  percentualPartilha: z.number().min(0).max(100).optional()
});

export const pisSchema = z.object({
  cst: z.string().length(2),
  baseCalculo: z.number().min(0).optional(),
  aliquota: z.number().min(0).optional(),
  valor: z.number().min(0).optional(),
  quantidade: z.number().min(0).optional(),
  aliquotaPorUnidade: z.number().min(0).optional()
});

export const cofinsSchema = z.object({
  cst: z.string().length(2),
  baseCalculo: z.number().min(0).optional(),
  aliquota: z.number().min(0).optional(),
  valor: z.number().min(0).optional(),
  quantidade: z.number().min(0).optional(),
  aliquotaPorUnidade: z.number().min(0).optional()
});

export const pisCofinsStSchema = z
  .object({
    baseCalculo: z.number().min(0).optional(),
    aliquota: z.number().min(0).max(100).optional(),
    quantidade: z.number().min(0).optional(),
    aliquotaPorUnidade: z.number().min(0).optional(),
    valor: z.number().min(0),
    compoeTotal: z.literal(0).or(z.literal(1)).optional()
  })
  .refine(
    (p) =>
      (p.baseCalculo !== undefined && p.aliquota !== undefined) ||
      (p.quantidade !== undefined && p.aliquotaPorUnidade !== undefined),
    { message: 'Informe base + aliquota, ou quantidade + aliquota por unidade' }
  );

export const ipiSchema = z.object({
  cst: z.string().length(2),
  baseCalculo: z.number().min(0).optional(),
  aliquota: z.number().min(0).optional(),
  valor: z.number().min(0).optional(),
  cEnq: z.string().max(3).optional(),
  cnpjProdutor: z.string().length(14).optional(),
  codigoSelo: z.string().min(1).max(60).optional(),
  quantidadeSelo: z.number().int().min(0).optional(),
  quantidade: z.number().min(0).optional(),
  valorPorUnidade: z.number().min(0).optional()
});

const enteTributanteSchema = z.object({
  aliquota: z.number().min(0).max(100),
  diferimento: z
    .object({ percentual: z.number().min(0).max(100), valor: z.number().min(0) })
    .optional(),
  tributoDevolvido: z.number().min(0).optional(),
  percentualDevolucao: z.number().min(0).max(100).optional(),
  reducao: z
    .object({
      percentualReducao: z.number().min(0).max(100),
      aliquotaEfetiva: z.number().min(0).max(100)
    })
    .optional(),
  valor: z.number().min(0).optional()
});

const creditoPresumidoEnteSchema = z
  .object({
    percentual: z.number().min(0).max(100),
    valor: z.number().min(0).optional(),
    valorCondicaoSuspensiva: z.number().min(0).optional()
  })
  .refine((c) => c.valor !== undefined || c.valorCondicaoSuspensiva !== undefined, {
    message: 'Informe vCredPres ou vCredPresCondSus no credito presumido'
  });

const biocombustivelSchema = z.object({
  quantidade: z.number().min(0),
  valorDiferenca: z.number().min(0)
});

/** Monofasia de um tributo (IBS ou CBS): ad rem ou ad valorem (NT 2025.002 v1.50). */
function monofasiaTributoSchema(ibs: boolean): z.ZodType {
  const adRem = z.object({
    modalidade: z.literal('adRem'),
    padrao: z
      .object({ quantidade: z.number().min(0), aliquota: z.number().min(0), valor: z.number().min(0) })
      .optional(),
    retencao: z
      .object({ quantidade: z.number().min(0), aliquota: z.number().min(0), valor: z.number().min(0) })
      .optional(),
    valorRetidoAnteriormente: z.number().min(0).optional(),
    biocombustivel: biocombustivelSchema.optional()
  });
  const padraoAdValorem = ibs
    ? z.object({
        baseCalculo: z.number().min(0),
        aliquotaUf: z.number().min(0),
        valorUf: z.number().min(0),
        aliquotaMun: z.number().min(0),
        valorMun: z.number().min(0),
        valor: z.number().min(0)
      })
    : z.object({ baseCalculo: z.number().min(0), aliquota: z.number().min(0), valor: z.number().min(0) });
  const adValorem = z.object({
    modalidade: z.literal('adValorem'),
    padrao: padraoAdValorem.optional(),
    retencao: z
      .object({ baseCalculo: z.number().min(0), aliquota: z.number().min(0), valor: z.number().min(0) })
      .optional(),
    valorRetidoAnteriormente: z.number().min(0).optional(),
    biocombustivel: biocombustivelSchema.optional()
  });
  return z.discriminatedUnion('modalidade', [adRem, adValorem]);
}

export const ibsCbsSchema = z.object({
  cst: z.string().min(1).max(3),
  cClassTrib: z.string().min(1).max(6),
  doacao: z.boolean().optional(),
  baseCalculo: z.number().min(0).optional(),
  pIBSUF: z.number().min(0).optional(),
  pIBSMun: z.number().min(0).optional(),
  pCBS: z.number().min(0).optional(),
  ibsUf: enteTributanteSchema.optional(),
  ibsMun: enteTributanteSchema.optional(),
  cbs: enteTributanteSchema.optional(),
  tributacaoRegular: z
    .object({
      cst: z.string().min(1).max(3),
      cClassTrib: z.string().min(1).max(6),
      aliquotaEfetivaIbsUf: z.number().min(0),
      valorIbsUf: z.number().min(0),
      aliquotaEfetivaIbsMun: z.number().min(0),
      valorIbsMun: z.number().min(0),
      aliquotaEfetivaCbs: z.number().min(0),
      valorCbs: z.number().min(0)
    })
    .optional(),
  tributacaoCompraGov: z
    .object({
      aliquotaIbsUf: z.number().min(0),
      valorIbsUf: z.number().min(0),
      aliquotaIbsMun: z.number().min(0),
      valorIbsMun: z.number().min(0),
      aliquotaCbs: z.number().min(0),
      valorCbs: z.number().min(0)
    })
    .optional(),
  monofasia: z
    .object({
      ibs: monofasiaTributoSchema(true).optional(),
      cbs: monofasiaTributoSchema(false).optional(),
      padrao: z
        .object({
          quantidade: z.number().min(0),
          aliquotaIbs: z.number().min(0),
          aliquotaCbs: z.number().min(0),
          valorIbs: z.number().min(0),
          valorCbs: z.number().min(0)
        })
        .optional(),
      retencao: z
        .object({
          quantidade: z.number().min(0),
          aliquotaIbs: z.number().min(0),
          valorIbs: z.number().min(0),
          aliquotaCbs: z.number().min(0),
          valorCbs: z.number().min(0)
        })
        .optional(),
      retidoAnteriormente: z
        .object({
          quantidade: z.number().min(0),
          aliquotaIbs: z.number().min(0),
          valorIbs: z.number().min(0),
          aliquotaCbs: z.number().min(0),
          valorCbs: z.number().min(0)
        })
        .optional(),
      diferimento: z
        .object({
          percentualIbs: z.number().min(0).max(100),
          valorIbs: z.number().min(0),
          percentualCbs: z.number().min(0).max(100),
          valorCbs: z.number().min(0)
        })
        .optional(),
      totalIbs: z.number().min(0),
      totalCbs: z.number().min(0)
    })
    .optional(),
  transferenciaCredito: z
    .object({
      competencia: z.string().regex(/^\d{4}-\d{2}$/, 'Use o formato AAAA-MM').optional(),
      valorIbs: z.number().min(0),
      valorCbs: z.number().min(0)
    })
    .optional(),
  ajusteCompetencia: z
    .object({
      competencia: z.string().regex(/^\d{4}-\d{2}$/, 'Use o formato AAAA-MM'),
      valorIbs: z.number().min(0),
      valorCbs: z.number().min(0)
    })
    .optional(),
  estornoCredito: z
    .object({
      valorIbs: z.number().min(0),
      valorCbs: z.number().min(0),
      dataPerda: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
    })
    .optional(),
  reducaoBaseCalculo: z
    .object({ valorIbs: z.number().min(0).optional(), valorCbs: z.number().min(0).optional() })
    .optional(),
  transicaoArt408: z.boolean().optional(),
  cbsAreaIncentivada: z
    .object({
      tipo: z.literal(1).or(z.literal(2)),
      processoSuframa: z.string().min(8).max(12).optional(),
      aliquotaEfetivaRegular: z.number().min(0),
      valorRegular: z.number().min(0)
    })
    .optional(),
  simplesNacional: z
    .object({
      ibs: z.object({ aliquota: z.number().min(0), valor: z.number().min(0) }).optional(),
      cbs: z.object({ aliquota: z.number().min(0), valor: z.number().min(0) })
    })
    .optional(),
  creditoPresumido: z
    .object({
      baseCalculo: z.number().min(0),
      codigo: z.string().min(1).max(10),
      ibs: creditoPresumidoEnteSchema.optional(),
      cbs: creditoPresumidoEnteSchema.optional(),
      declaracaoPagamento: z
        .enum([DECLARACAO_PAGAMENTO_FORNECEDOR, DECLARACAO_PAGAMENTO_FORNECEDOR_SEM_ACENTO])
        .optional()
    })
    .optional(),
  creditoPresumidoZfm: z
    .object({
      competencia: z.string().regex(/^\d{4}-\d{2}$/, 'Use o formato AAAA-MM'),
      tipo: z.string().min(1).max(2),
      valor: z.number().min(0)
    })
    .optional()
});

export const produtoSchema = z.object({
  numero: z.int().min(1),
  codigo: z.string().min(1).max(60),
  descricao: z.string().min(1).max(120),
  ncm: z.string().length(8),
  cest: z.string().length(7).optional(),
  cfop: z.string().length(4),
  unidade: z.string().min(1).max(6),
  quantidade: z.number().positive(),
  valorUnitario: z.number().min(0),
  valorTotal: z.number().min(0),
  valorDesconto: z.number().min(0).optional(),
  valorFrete: z.number().min(0).optional(),
  valorSeguro: z.number().min(0).optional(),
  outrasDespesas: z.number().min(0).optional(),
  ean: gtinSchema('cEAN', 'I03-10 (611)').optional(),
  eanTributavel: gtinSchema('cEANTrib', 'I12-10 (612)').optional(),
  unidadeTributavel: z.string().min(1).max(6).optional(),
  quantidadeTributavel: z.number().positive().optional(),
  valorUnitarioTributavel: z.number().min(0).optional(),
  icms: icmsSchema.optional(),
  pis: pisSchema,
  cofins: cofinsSchema,
  ipi: ipiSchema.optional(),
  icmsUfDest: icmsUfDestSchema.optional(),
  ibsCbs: ibsCbsSchema.optional(),
  valorUnitarioLiquido: z.number().min(0).optional(),
  valorTotalLiquido: z.number().min(0).optional(),
  atividadeSimplesNacional: z.enum(['01', '02', '03', '04', '90']).optional(),
  icmsPrevistoPagamentoAntecipado: z.number().min(0).optional(),
  impostoSeletivo: z
    .object({
      cst: z.string().min(1).max(3),
      cClassTrib: z.string().min(1).max(6),
      baseCalculo: z.number().min(0),
      aliquota: z.number().min(0).max(100),
      aliquotaEspecifica: z.number().min(0).optional(),
      unidadeTributavel: z.string().min(1).max(6),
      quantidadeTributavel: z.number().min(0),
      valor: z.number().min(0)
    })
    .optional(),
  ii: z
    .object({
      baseCalculo: z.number().min(0),
      despesasAduaneiras: z.number().min(0),
      valor: z.number().min(0),
      valorIof: z.number().min(0)
    })
    .optional(),
  issqn: z
    .object({
      baseCalculo: z.number().min(0),
      aliquota: z.number().min(0).max(100),
      valor: z.number().min(0),
      codigoMunicipioFatoGerador: z.string().length(7),
      itemListaServicos: z.string().min(4).max(5),
      valorDeducao: z.number().min(0).optional(),
      outrasRetencoes: z.number().min(0).optional(),
      descontoIncondicionado: z.number().min(0).optional(),
      descontoCondicionado: z.number().min(0).optional(),
      valorRetido: z.number().min(0).optional(),
      exigibilidade: z.int().min(1).max(7),
      codigoServico: z.string().min(1).max(20).optional(),
      codigoMunicipio: z.string().length(7).optional(),
      codigoPais: z.string().min(1).max(4).optional(),
      numeroProcesso: z.string().min(1).max(30).optional(),
      incentivoFiscal: z.literal(1).or(z.literal(2))
    })
    .optional(),
  pisSt: pisCofinsStSchema.optional(),
  cofinsSt: pisCofinsStSchema.optional(),
  tributosAproximados: z.number().min(0).optional(),
  impostoDevolvido: z
    .object({
      percentualDevolvido: z.number().min(0).max(100),
      valorIpiDevolvido: z.number().min(0)
    })
    .optional(),
  informacoesAdicionais: z.string().max(500).optional(),
  observacaoItem: observacaoItemSchema.optional(),
  dfeReferenciado: dfeReferenciadoSchema.or(z.array(dfeReferenciadoSchema).max(99)).optional(),
  codigoBarras: z.string().min(3).max(30).optional(),
  codigoBarrasTributavel: z.string().min(3).max(30).optional(),
  nve: z.array(z.string().regex(/^[A-Z]{2}\d{4}$/)).max(8).optional(),
  indicadorEscala: z.enum(['S', 'N']).optional(),
  cnpjFabricante: z.string().length(14).optional(),
  codigoBeneficioFiscal: z.string().min(8).max(10).optional(),
  creditosPresumidos: z.array(creditoPresumidoItemSchema).max(4).optional(),
  tipoCreditoPresumidoIbsZfm: z.enum(['0', '1', '2', '3', '4']).optional(),
  extipi: z.string().regex(/^\d{2,3}$/).optional(),
  bemMovelUsado: z.boolean().or(z.literal(1)).or(z.literal(2)).or(z.literal(3)).optional(),
  numeroDPI: z.string().regex(/^20\d{13}$/).optional(),
  identificacaoProduto: identificacaoProdutoSchema.optional(),
  pagamentosAntecipados: z.array(z.string().length(44)).max(99).optional(),
  pedido: z.string().min(1).max(15).optional(),
  itemPedido: z.int().min(0).max(999999).optional(),
  fci: z.string().length(36).optional(),
  declaracoesImportacao: z.array(declaracaoImportacaoSchema).max(100).optional(),
  detalhesExportacao: z.array(detalheExportacaoSchema).max(500).optional(),
  rastros: z.array(rastroSchema).max(500).optional(),
  produtoNFF: produtoNFFSchema.optional(),
  embalagem: embalagemSchema.optional(),
  veiculoNovo: veiculoNovoSchema.optional(),
  medicamento: medicamentoSchema.optional(),
  armamentos: z.array(armamentoSchema).max(500).optional(),
  combustivel: combustivelSchema.optional(),
  recopi: z.string().length(20).optional(),
  valorItem: z.number().min(0).optional()
});
