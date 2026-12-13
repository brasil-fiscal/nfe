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
  /**
   * tpRegimeIBSCBS (NT 2026.005): 1 = Simples Nacional com opção pelo regime regular
   * do IBS/CBS; 2, 3 e 4 = Regime Normal com opção pelo Simples pendente. Não informar
   * fora dessas situações.
   */
  readonly regimeIbsCbs?: 1 | 2 | 3 | 4;
  readonly cnae?: string;
  readonly endereco: EnderecoProps;
};
