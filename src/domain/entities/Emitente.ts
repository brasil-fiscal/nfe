import { EnderecoProps } from './Endereco';

/** gIdentificacaoAdicional (NT 2025.002 v1.60): informe um dos dois. */
export type IdentificacaoAdicionalProps = {
  readonly cpf?: string;
  readonly cnpj?: string;
};

export type EmitenteProps = {
  /** CNPJ do emitente. Informe este ou `cpf`. */
  readonly cnpj?: string;
  /** CPF do emitente pessoa física (ex.: produtor rural). Informe este ou `cnpj`. */
  readonly cpf?: string;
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
  /** ISUFEmit — inscrição do emitente na Suframa (8 ou 9 dígitos), para a alíquota zero da CBS em ZFM/ALC. */
  readonly inscricaoSuframa?: string;
  /** gIdentificacaoAdicional — CPF de quem emite por CNPJ, ou CNPJ de quem emite por CPF. */
  readonly identificacaoAdicional?: IdentificacaoAdicionalProps;
  /**
   * gContranotaPR/cIndOpCN — tipo da contranota de produtor rural: 1 fixação, 2 simples,
   * 3 entrada de complementação, 4 entrada sem nota do produtor, 5 entrada com nota posterior.
   */
  readonly contranotaProdutorRural?: 1 | 2 | 3 | 4 | 5;
  readonly cnae?: string;
  readonly endereco: EnderecoProps;
};
