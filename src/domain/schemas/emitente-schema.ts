import { z } from 'zod/v4';
import { enderecoSchema } from './endereco-schema';
import { identificacaoAdicionalSchema } from './produto-detalhes-schema';

export const emitenteSchema = z.object({
  cnpj: z.string().length(14).optional(),
  cpf: z.string().regex(/^\d{11}$/).optional(),
  razaoSocial: z.string().min(1).max(60),
  nomeFantasia: z.string().max(60).optional(),
  inscricaoEstadual: z.string().min(2).max(14).optional(),
  inscricaoEstadualST: z.string().min(2).max(14).optional(),
  inscricaoMunicipal: z.string().max(15).optional(),
  regimeTributario: z.literal(1).or(z.literal(2)).or(z.literal(3)),
  regimeIbsCbs: z.literal(1).or(z.literal(2)).or(z.literal(3)).or(z.literal(4)).optional(),
  inscricaoSuframa: z.string().regex(/^\d{8,9}$/).optional(),
  identificacaoAdicional: identificacaoAdicionalSchema.optional(),
  contranotaProdutorRural: z.literal(1).or(z.literal(2)).or(z.literal(3)).or(z.literal(4)).or(z.literal(5)).optional(),
  cnae: z.string().length(7).optional(),
  endereco: enderecoSchema
}).refine((e) => Boolean(e.cnpj) !== Boolean(e.cpf), { message: 'Informe o CNPJ ou o CPF do emitente, só um dos dois' });
