import { EnderecoProps } from './Endereco';

export type EmitenteProps = {
  readonly cnpj: string;
  readonly razaoSocial: string;
  readonly nomeFantasia?: string;
  /**
   * IE do emitente. Omitir somente para contribuinte exclusivo do IBS/CBS (não
   * contribuinte do ICMS, NT 2026.007): a NF-e vai para a SVRS e o ICMS não é informado.
   */
  readonly inscricaoEstadual?: string;
  /** IEST — Inscricao Estadual do Substituto Tributario na UF de destino. */
  readonly inscricaoEstadualST?: string;
  readonly inscricaoMunicipal?: string;
  readonly regimeTributario: 1 | 2 | 3;
  readonly cnae?: string;
  readonly endereco: EnderecoProps;
};
