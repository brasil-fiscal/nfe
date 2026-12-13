import { z } from 'zod/v4';
import type { NFeProps } from '@nfe/domain/entities/NFe';
import { validarRegrasIbsCbsExclusivo } from '@nfe/domain/rules/contribuinte-exclusivo-ibscbs';
import { emitenteSchema } from './emitente-schema';
import { destinatarioSchema } from './destinatario-schema';
import { produtoSchema } from './produto-schema';
import { transporteSchema } from './transporte-schema';
import { pagamentoSchema } from './pagamento-schema';
import { cobrancaSchema } from './cobranca-schema';
import {
  localSchema,
  avulsaSchema,
  intermediadorSchema,
  exportacaoSchema,
  compraSchema
} from './local-schema';
import {
  observacaoSchema,
  processoReferenciadoSchema,
  canaSchema,
  agropecuarioSchema
} from './informacoes-adicionais-schema';

export const notaReferenciadaSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('nfe'), chaveAcesso: z.string().length(44) }),
  z.object({ tipo: z.literal('cte'), chaveAcesso: z.string().length(44) }),
  z.object({
    tipo: z.literal('nf'),
    uf: z.string().length(2),
    anoMes: z.string().length(4),
    cnpj: z.string().length(14),
    modelo: z.literal('01').or(z.literal('02')),
    serie: z.int().min(0).max(999),
    numero: z.int().min(1).max(999999999)
  }),
  z.object({
    tipo: z.literal('produtorRural'),
    uf: z.string().length(2),
    anoMes: z.string().length(4),
    cnpj: z.string().length(14).optional(),
    cpf: z.string().length(11).optional(),
    inscricaoEstadual: z.string().min(2).max(14),
    modelo: z.literal('01').or(z.literal('04')),
    serie: z.int().min(0).max(999),
    numero: z.int().min(1).max(999999999)
  }),
  z.object({
    tipo: z.literal('ecf'),
    modelo: z.literal('2B').or(z.literal('2C')).or(z.literal('2D')),
    numeroEcf: z.string().min(1).max(3),
    numeroContadorOrdem: z.string().min(1).max(6)
  })
]);

export const autorizadoXmlSchema = z
  .object({
    cnpj: z.string().length(14).optional(),
    cpf: z.string().length(11).optional()
  })
  .refine((a) => Boolean(a.cnpj) !== Boolean(a.cpf), {
    message: 'Informe CNPJ ou CPF no autorizado a baixar o XML'
  });

export const responsavelTecnicoSchema = z.object({
  cnpj: z.string().length(14),
  contato: z.string().min(2).max(60),
  email: z.email().max(60),
  telefone: z.string().min(7).max(12),
  idCSRT: z.string().length(2).optional(),
  csrt: z.string().min(1).optional()
});

export const nfeIdentificacaoSchema = z.object({
  naturezaOperacao: z.string().min(1).max(60),
  tipoOperacao: z.literal(0).or(z.literal(1)),
  destinoOperacao: z.literal(1).or(z.literal(2)).or(z.literal(3)),
  finalidade: z.literal(1).or(z.literal(2)).or(z.literal(3)).or(z.literal(4)).or(z.literal(5)).or(z.literal(6)),
  consumidorFinal: z.literal(0).or(z.literal(1)),
  presencaComprador: z
    .literal(0)
    .or(z.literal(1))
    .or(z.literal(2))
    .or(z.literal(3))
    .or(z.literal(4))
    .or(z.literal(5))
    .or(z.literal(9)),
  uf: z.string().length(2),
  municipio: z.string().length(7),
  serie: z.int().min(0).max(999),
  numero: z.int().min(1).max(999999999),
  dataEmissao: z.date().optional(),
  tipoEmissao: z
    .literal(1)
    .or(z.literal(2))
    .or(z.literal(3))
    .or(z.literal(4))
    .or(z.literal(5))
    .or(z.literal(6))
    .or(z.literal(7))
    .or(z.literal(9))
    .optional(),
  tipoImpressao: z
    .literal(0)
    .or(z.literal(1))
    .or(z.literal(2))
    .or(z.literal(3))
    .or(z.literal(4))
    .or(z.literal(5))
    .optional(),
  modelo: z.literal('55').or(z.literal('65')).optional(),
  dataSaidaEntrada: z.date().optional(),
  dataPrevistaEntrega: z.date().optional(),
  municipioFatoGeradorIbs: z.string().length(7).optional(),
  indicadorIntermediador: z.literal(0).or(z.literal(1)).optional(),
  ambiente: z.literal(1).or(z.literal(2)).optional(),
  tipoNotaDebito: z.enum(['01', '02', '03', '04', '05', '06', '07', '08', '09']).optional(),
  tipoNotaCredito: z.enum(['01', '02', '03', '04', '05', '06']).optional(),
  compraGovernamental: z
    .object({
      tipoEnte: z.literal(1).or(z.literal(2)).or(z.literal(3)).or(z.literal(4)).or(z.literal(5)).or(z.literal(6)),
      percentualRedutor: z.number().min(0).max(100),
      tipoOperacao: z.int().min(1).max(4),
      documentosAnteriores: z.array(z.string().length(44)).max(99).optional()
    })
    .optional(),
  codigoIndicadorOperacao: z.string().regex(/^\d{6}$/).optional(),
  dataHoraContingencia: z.date().optional(),
  justificativaContingencia: z.string().min(15).max(256).optional(),
  notasReferenciadas: z.array(notaReferenciadaSchema).max(500).optional(),
  pagamentosAntecipados: z.array(z.string().length(44)).max(99).optional()
});

export const nfeSchema = z
  .object({
  identificacao: nfeIdentificacaoSchema,
  emitente: emitenteSchema,
  destinatario: destinatarioSchema.optional(),
  produtos: z.array(produtoSchema).min(1),
  transporte: transporteSchema,
  cobranca: cobrancaSchema.optional(),
  pagamento: pagamentoSchema,
  informacoesComplementares: z.string().max(5000).optional(),
  informacoesFisco: z.string().max(2000).optional(),
  autorizadosXml: z.array(autorizadoXmlSchema).max(10).optional(),
  responsavelTecnico: responsavelTecnicoSchema.optional(),
  avulsa: avulsaSchema.optional(),
  retirada: localSchema.optional(),
  entrega: localSchema.optional(),
  intermediador: intermediadorSchema.optional(),
  valorTotalNota: z.number().min(0).optional(),
  totaisServico: z
    .object({
      valorServicos: z.number().min(0).optional(),
      baseCalculo: z.number().min(0).optional(),
      valorIss: z.number().min(0).optional(),
      valorPis: z.number().min(0).optional(),
      valorCofins: z.number().min(0).optional(),
      dataCompetencia: z.date(),
      valorDeducao: z.number().min(0).optional(),
      outrasRetencoes: z.number().min(0).optional(),
      descontoIncondicionado: z.number().min(0).optional(),
      descontoCondicionado: z.number().min(0).optional(),
      valorIssRetido: z.number().min(0).optional(),
      regimeTributacao: z.int().min(1).max(6).optional()
    })
    .optional(),
  retencoesTributos: z
    .object({
      valorRetidoPis: z.number().min(0).optional(),
      valorRetidoCofins: z.number().min(0).optional(),
      valorRetidoCsll: z.number().min(0).optional(),
      baseCalculoIrrf: z.number().min(0).optional(),
      valorIrrf: z.number().min(0).optional(),
      baseCalculoRetencaoPrevidencia: z.number().min(0).optional(),
      valorRetencaoPrevidencia: z.number().min(0).optional()
    })
    .optional(),
  provedorAssinatura: z
    .object({
      cnpj: z.string().length(14),
      chavePrivadaEmitente: z.string().min(1).optional(),
      assinatura: z.string().min(1).optional(),
      modulo: z.string().min(1).optional(),
      expoente: z.string().min(1).optional()
    })
    .optional(),
  vinculacaoPagamentos: z
    .array(
      z.object({
        numero: z.int().min(1).max(990).optional(),
        idTransacao: z.string().min(2).max(35),
        meioPagamento: z.string().regex(/^\d{2}$/),
        cnpjRecebedor: z.string().min(14).max(18),
        cnpjBasePsp: z.string().length(8)
      })
    )
    .max(99)
    .optional(),
  exportacao: exportacaoSchema.optional(),
  compra: compraSchema.optional(),
  cana: canaSchema.optional(),
  observacoesContribuinte: z.array(observacaoSchema).max(10).optional(),
  observacoesFisco: z.array(observacaoSchema).max(10).optional(),
  processosReferenciados: z.array(processoReferenciadoSchema).max(100).optional(),
  solicitacaoNFF: z.string().min(1).max(5000).optional(),
  agropecuario: agropecuarioSchema.optional()
  })
  .superRefine((nfe, ctx) => {
    for (const message of validarRegrasIbsCbsExclusivo(nfe as unknown as NFeProps)) {
      ctx.addIssue({ code: 'custom', message });
    }
  });

export type NFeInput = z.infer<typeof nfeSchema>;
