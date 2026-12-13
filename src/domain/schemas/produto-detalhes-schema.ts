import { z } from 'zod/v4';

/**
 * Schemas dos grupos de detalhe do produto (espelham `ProdutoDetalhes.ts`).
 * Sem eles o `z.object` do produto descartaria esses campos em silêncio.
 */

const dinheiro = z.number().min(0);

export const declaracaoImportacaoSchema = z.object({
  numero: z.string().min(1).max(15),
  dataRegistro: z.date(),
  localDesembaraco: z.string().min(1).max(60),
  ufDesembaraco: z.string().length(2),
  dataDesembaraco: z.date(),
  viaTransporte: z.int().min(1).max(99),
  valorAfrmm: dinheiro.optional(),
  tipoIntermediacao: z.literal(1).or(z.literal(2)).or(z.literal(3)),
  cnpj: z.string().length(14).optional(),
  cpf: z.string().length(11).optional(),
  ufTerceiro: z.string().length(2).optional(),
  codigoExportador: z.string().min(1).max(60),
  adicoes: z
    .array(
      z.object({
        numero: z.int().min(1).max(999).optional(),
        sequencial: z.int().min(1).max(99999),
        codigoFabricante: z.string().min(1).max(60),
        desconto: dinheiro.optional(),
        drawback: z.string().min(1).max(20).optional()
      })
    )
    .min(1)
    .max(999)
});

export const detalheExportacaoSchema = z.object({
  drawback: z.string().min(1).max(20).optional(),
  exportacaoIndireta: z
    .object({
      registroExportacao: z.string().regex(/^\d{0,12}$/),
      chaveAcesso: z.string().length(44),
      quantidade: dinheiro
    })
    .optional()
});

export const rastroSchema = z.object({
  lote: z.string().min(1).max(20),
  quantidade: dinheiro,
  dataFabricacao: z.date(),
  dataValidade: z.date(),
  codigoAgregacao: z.string().min(1).max(20).optional()
});

export const creditoPresumidoItemSchema = z.object({
  codigo: z.string().regex(/^(.{8}|.{10})$/),
  percentual: dinheiro,
  valor: dinheiro
});

export const veiculoNovoSchema = z.object({
  tipoOperacao: z.literal(0).or(z.literal(1)).or(z.literal(2)).or(z.literal(3)),
  chassi: z.string().length(17),
  codigoCor: z.string().min(1).max(4),
  cor: z.string().min(1).max(40),
  potencia: z.string().min(1).max(4),
  cilindrada: z.string().min(1).max(4),
  pesoLiquido: z.string().min(1).max(9),
  pesoBruto: z.string().min(1).max(9),
  numeroSerie: z.string().min(1).max(9),
  tipoCombustivel: z.string().min(1).max(2),
  numeroMotor: z.string().min(1).max(21),
  capacidadeMaximaTracao: z.string().min(1).max(9),
  distanciaEixos: z.string().min(1).max(4),
  anoModelo: z.int(),
  anoFabricacao: z.int(),
  tipoPintura: z.string().length(1),
  tipoVeiculo: z.int().min(0).max(99),
  especieVeiculo: z.int().min(0).max(9),
  vin: z.literal('R').or(z.literal('N')),
  condicaoVeiculo: z.literal(1).or(z.literal(2)).or(z.literal(3)),
  codigoModelo: z.string().regex(/^\d{1,6}$/),
  codigoCorDenatran: z.string().regex(/^\d{1,2}$/),
  lotacao: z.int().min(0).max(999),
  tipoRestricao: z.int().min(0).max(9)
});

export const medicamentoSchema = z.object({
  codigoAnvisa: z.string().regex(/^(\d{11}|\d{13}|ISENTO)$/),
  motivoIsencao: z.string().max(255).optional(),
  precoMaximoConsumidor: dinheiro
});

export const armamentoSchema = z.object({
  tipo: z.literal(0).or(z.literal(1)),
  numeroSerie: z.string().min(1).max(15),
  numeroSerieCano: z.string().min(1).max(15),
  descricao: z.string().min(1).max(256)
});

export const combustivelSchema = z.object({
  codigoAnp: z.string().length(9),
  descricaoAnp: z.string().min(2).max(95),
  percentualGlp: dinheiro.optional(),
  percentualGasNacional: dinheiro.optional(),
  percentualGasImportado: dinheiro.optional(),
  valorPartida: dinheiro.optional(),
  codif: z.string().regex(/^\d{1,21}$/).optional(),
  quantidadeTemperaturaAmbiente: dinheiro.optional(),
  ufConsumo: z.string().length(2),
  cide: z.object({ quantidade: dinheiro, aliquota: dinheiro, valor: dinheiro }).optional(),
  encerrante: z
    .object({
      bico: z.int().min(0).max(999),
      bomba: z.int().min(0).max(999).optional(),
      tanque: z.int().min(0).max(999),
      valorInicial: dinheiro,
      valorFinal: dinheiro
    })
    .optional(),
  percentualBiocombustivel: dinheiro.optional(),
  origens: z
    .array(
      z.object({
        indicadorImportacao: z.literal(0).or(z.literal(1)),
        uf: z.string().length(2),
        percentual: dinheiro
      })
    )
    .optional()
});

export const produtoNFFSchema = z.object({
  codigoFisco: z.string().length(14),
  codigoOperacao: z.string().regex(/^\d{1,5}$/)
});

export const embalagemSchema = z.object({
  identificacao: z.string().min(1).max(8),
  volume: dinheiro,
  unidade: z.string().min(1).max(8)
});

const observacao = z.object({ campo: z.string().min(1).max(20), texto: z.string().min(1).max(60) });
export const observacaoItemSchema = z.object({
  contribuinte: observacao.optional(),
  fisco: observacao.optional()
});

export const dfeReferenciadoSchema = z.object({
  chaveAcesso: z.string().length(44),
  numeroItem: z.int().min(1).max(990).optional(),
  tributoPerda: z.literal(1).or(z.literal(2)).or(z.literal(3)).optional()
});

export const identificacaoProdutoSchema = z.object({
  tipo: z.enum(['01', '02', '03', '04', '05', '90', '91', '99']).optional(),
  codigo: z.string().min(2).max(50).optional(),
  automotor: z.literal(0).or(z.literal(1)).optional()
});

export const identificacaoAdicionalSchema = z
  .object({ cpf: z.string().length(11).optional(), cnpj: z.string().length(14).optional() })
  .refine((d) => Boolean(d.cpf) !== Boolean(d.cnpj), { message: 'Informe cpf ou cnpj, só um dos dois' });
