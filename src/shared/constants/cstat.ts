/**
 * Códigos de status (cStat) da NF-e/NFC-e: resultado de processamento, rejeição e
 * denegação. Fonte: MOC 7.0 Anexo I (itens 4.4.1 a 4.4.3) e as tabelas de regras
 * das Notas Técnicas publicadas desde 2019 (versão mais recente de cada uma, até a
 * NT 2026.011). Quando um código aparece com textos diferentes, fica o mais usado.
 *
 * A mensagem que vale é o `xMotivo` devolvido pela SEFAZ; esta tabela serve para
 * classificar o código e descrevê-lo quando só o número está disponível.
 */

/**
 * - `sucesso`: pedido atendido (autorizada, cancelada, evento registrado...);
 * - `pendente`: lote recebido ou em processamento (consulte o recibo depois);
 * - `indisponivel`: serviço paralisado (tente mais tarde ou use contingência);
 * - `denegacao`: uso denegado — a numeração fica consumida e a nota não vale;
 * - `rejeicao`: pedido recusado — corrija e reenvie.
 */
export type TipoCStat = 'sucesso' | 'pendente' | 'indisponivel' | 'denegacao' | 'rejeicao';

export type CStatInfo = {
  readonly codigo: string;
  readonly tipo: TipoCStat;
  /** Texto do manual, sem o prefixo "Rejeição:" / "Uso Denegado:". */
  readonly mensagem: string;
};

const TIPOS: Record<string, TipoCStat> = {
  S: 'sucesso',
  P: 'pendente',
  I: 'indisponivel',
  D: 'denegacao',
  R: 'rejeicao'
};

const CSTAT: Record<number, [string, string]> = {
  100: ['S', 'Autorizado o uso da NF-e'],
  101: ['S', 'Cancelamento de NF-e homologado'],
  102: ['S', 'Inutilização de número homologado'],
  103: ['P', 'Lote recebido com sucesso'],
  104: ['S', 'Lote processado'],
  105: ['P', 'Lote em processamento'],
  106: ['R', 'Lote não localizado'],
  107: ['S', 'Serviço em Operação'],
  108: ['I', 'Serviço Paralisado Momentaneamente (curto prazo)'],
  109: ['I', 'Serviço Paralisado sem Previsão'],
  110: ['D', 'Uso Denegado'],
  111: ['S', 'Consulta cadastro com uma ocorrência'],
  112: ['S', 'Consulta cadastro com mais de uma ocorrência'],
  124: ['S', 'EPEC Autorizado'],
  126: ['R', 'Enviado lote com mais de 1 NFC-e'],
  127: ['R', 'Enviado lote com mais de 1 NF-e'],
  128: ['S', 'Lote de Evento Processado'],
  129: ['R', 'A autorização deve ser solicitada de forma síncrona'],
  135: ['S', 'Evento registrado e vinculado a NF-e'],
  136: ['S', 'Evento registrado, mas não vinculado a NF-e'],
  137: ['S', 'Nenhum documento localizado para o Destinatário'],
  138: ['S', 'Documento localizado para o Destinatário'],
  139: ['S', 'Pedido de Download processado'],
  140: ['S', 'Download disponibilizado'],
  142: ['R', 'Ambiente de Contingência EPEC bloqueado para o Emitente'],
  150: ['S', 'Autorizado o uso da NF-e, autorização fora de prazo'],
  151: ['S', 'Cancelamento de NF-e homologado fora de prazo'],
  155: ['S', 'Cancelamento de NF-e homologado fora de prazo'],
  156: ['R', 'NFC-e não pode ser emitida por contribuinte exclusivo do IBS/CBS'],
  157: ['R', 'Obrigatório informar CNPJ do emitente para contribuinte exclusivo do IBS/CBS'],
  158: ['R', 'Proibido informar IEST para contribuinte exclusivo do IBS/CBS'],
  159: ['R', 'Operação não permitida para contribuinte exclusivo do IBS/CBS. [nItem:999]'],
  161: ['R', 'Proibido informar ICMS para contribuinte exclusivo do IBS/CBS [nItem:999]'],
  162: ['R', 'Grupo IBS/CBS obrigatório para contribuinte exclusivo do IBS/CBS [nItem:999]'],
  163: ['R', 'Emitente possui inscrição estadual ativa no cadastro da UF'],
  164: ['R', 'Emitente com situação irregular na UF'],
  166: ['R', 'UF de autorização não permitida para contribuinte exclusivo do IBS/CBS'],
  170: ['R', 'CNPJ do Autor de Evento com situação irregular na Receita Federal'],
  178: ['R', 'CNPJ [XX.XXX.XXX/XXXX-DV] do emitente não cadastrado na Receita Federal'],
  179: ['R', 'CNPJ [XX.XXX.XXX/XXXX-DV] do emitente com situação irregular na Receita Federal'],
  180: ['R', 'Código Regime Tributário do emitente diverge do cadastro na Receita Federal'],
  181: ['R', 'CNPJ [XX.XXX.XXX/XXXX-DV] do destinatário não cadastrado na Receita Federal'],
  182: ['R', 'CNPJ [XX.XXX.XXX/XXXX-DV] do Destinatário com situação irregular na Receita Federal'],
  183: ['R', 'CNPJ [XX.XXX.XXX/XXXX-DV] do Local de Retirada não cadastrado na Receita Federal'],
  184: [
    'R',
    'CNPJ [XX.XXX.XXX/XXXX-DV] do Local de Retirada com situação irregular na Receita Federal'
  ],
  185: ['R', 'CNPJ [XX.XXX.XXX/XXXX-DV] do Local de Entrega não cadastrado na Receita Federal'],
  186: [
    'R',
    'CNPJ [XX.XXX.XXX/XXXX-DV] do Local de Entrega com situação irregular na Receita Federal'
  ],
  187: ['R', 'CNPJ [XX.XXX.XXX/XXXX-DV] do Autor de Evento não cadastrado na Receita Federal'],
  188: ['R', 'Evento de NF-e de contribuinte exclusivo do IBS/CBS deve ser autorizado na SVRS'],
  201: ['R', 'Número máximo de numeração a inutilizar ultrapassou o limite'],
  203: ['R', 'Emissor não habilitado para emissão de NF-e'],
  204: ['R', 'Duplicidade de NF-e [nRec:999999999999999]'],
  205: ['R', 'NF-e está denegada na base de dados da SEFAZ [nRec:999999999999999]'],
  206: ['R', 'Numeração da NF-e já está inutilizada na Base de Dados da SEFAZ'],
  207: ['R', 'CNPJ do emitente inválido'],
  208: ['R', 'CNPJ do destinatário inválido'],
  209: ['R', 'IE do emitente inválida'],
  210: ['R', 'IE do destinatário inválida'],
  211: ['R', 'IE do substituto inválida'],
  212: ['R', 'Data de emissão NF-e posterior a data de recebimento'],
  213: ['R', 'CNPJ-Base do Emitente difere do CNPJ-Base do Certificado Digital'],
  214: ['R', 'Tamanho da mensagem excedeu o limite estabelecido'],
  215: ['R', 'Falha no esquema XML'],
  217: ['R', 'NF-e não consta na base de dados da SEFAZ'],
  218: ['R', 'NF-e já está cancelada na base de dados da SEFAZ [nRec:999999999999999]'],
  219: ['R', 'Circulação da NF-e verificada'],
  220: ['R', 'Destinatário com identificação igual à identificação do emitente'],
  221: ['R', 'Confirmado o recebimento da NF-e pelo destinatário'],
  222: ['R', 'Protocolo de Autorização de Uso difere do cadastrado'],
  223: ['R', 'CNPJ/CPF do transmissor do lote difere do CNPJ/CPF do transmissor da consulta'],
  224: ['R', 'A faixa inicial é maior que a faixa final'],
  225: ['R', 'Falha no Schema XML do lote de NFe'],
  226: ['R', 'Código da UF do Emitente diverge da UF autorizadora'],
  227: ['R', 'CPF do Emitente difere do CPF do Certificado Digital'],
  228: ['R', 'Data de Emissão muito atrasada'],
  229: ['R', 'IE do emitente não informada'],
  230: ['R', 'IE do emitente não cadastrada'],
  231: ['R', 'IE do emitente não vinculada ao CNPJ'],
  232: ['R', 'IE do destinatário não informada'],
  233: ['R', 'IE do destinatário não cadastrada'],
  234: ['R', 'IE do destinatário não vinculada ao CNPJ'],
  235: ['R', 'Inscrição SUFRAMA inválida'],
  236: ['R', 'Chave de Acesso com dígito verificador inválido'],
  237: ['R', 'CPF do destinatário inválido'],
  239: ['R', 'Versão do arquivo XML não suportada'],
  240: ['R', 'Irregularidade fiscal do emitente'],
  241: ['R', 'Um número da faixa já foi utilizado'],
  242: ['R', 'Mensagem SOAP inválida'],
  243: ['R', 'XML Mal Formado'],
  244: ['R', 'Processo de Emissão pelo Contribuinte incompatível com a Série da NF'],
  245: ['R', 'CNPJ Emitente não cadastrado'],
  246: ['R', 'CNPJ Destinatário não cadastrado'],
  247: ['R', 'Sigla da UF do Emitente diverge da UF autorizadora'],
  248: ['R', 'UF do Recibo diverge da UF autorizadora'],
  249: ['R', 'UF da Chave de Acesso diverge da UF autorizadora'],
  250: ['R', 'UF diverge da UF autorizadora'],
  251: ['R', 'UF/Município destinatário não pertence a SUFRAMA'],
  252: ['R', 'Ambiente informado diverge do Ambiente de recebimento'],
  253: ['R', 'Digito Verificador da chave de acesso composta inválida'],
  254: ['R', 'NF-e complementar não possui NF referenciada'],
  255: ['R', 'NF-e complementar possui mais de uma NF referenciada'],
  256: ['R', 'Uma NF-e da faixa já está inutilizada na Base de dados da SEFAZ'],
  257: ['R', 'Solicitante não habilitado para emissão da NF-e'],
  258: ['R', 'CNPJ da consulta inválido'],
  259: ['R', 'CNPJ da consulta não cadastrado como contribuinte na UF'],
  260: ['R', 'IE da consulta inválida'],
  261: ['R', 'IE da consulta não cadastrada como contribuinte na UF'],
  262: ['R', 'UF não fornece consulta por CPF'],
  263: ['R', 'CPF da consulta inválido'],
  264: ['R', 'CPF da consulta não cadastrado como contribuinte na UF'],
  265: ['R', 'Sigla da UF da consulta difere da UF do Web Service'],
  266: ['R', 'Série utilizada não permitida no Web Service'],
  267: ['R', 'Chave de Acesso referenciada inexistente [nRef: xxx]'],
  268: ['R', 'NF Complementar referencia uma outra NF-e Complementar'],
  269: ['R', 'CNPJ/CPF Emitente da NF Complementar difere do CNPJ/CPF da NF Referenciada'],
  270: ['R', 'Código Município do Fato Gerador de ICMS inexistente'],
  271: ['R', 'Código Município do Fato Gerador: difere da UF do emitente'],
  272: ['R', 'Código Município do Emitente inexistente'],
  273: ['R', 'Código Município do Emitente: difere da UF do emitente'],
  274: ['R', 'Código Município do Destinatário inexistente'],
  275: ['R', 'Código Município do Destinatário: difere da UF do Destinatário'],
  276: ['R', 'Código Município do Local de Retirada inexistente'],
  277: ['R', 'Código Município do Local de Retirada: difere da UF do Local de Retirada'],
  278: ['R', 'Código Município do Local de Entrega inexistente'],
  279: ['R', 'Código Município do Local de Entrega: difere da UF do Local de Entrega'],
  280: ['R', 'Certificado Transmissor inválido'],
  281: ['R', 'Certificado Transmissor Data Validade'],
  282: ['R', 'Certificado Transmissor sem CNPJ/CPF'],
  283: ['R', 'Certificado Transmissor - erro Cadeia de Certificação'],
  284: ['R', 'Certificado Transmissor revogado'],
  285: ['R', 'Certificado Transmissor difere ICP-Brasil'],
  286: ['R', 'Certificado Transmissor erro no acesso a LCR'],
  287: ['R', 'Código Município do Fato Gerador de ISSQN inexistente [nItem:nnn]'],
  288: ['R', 'Código Município do Fato Gerador do Transporte inexistente'],
  289: ['R', 'Código da UF informada diverge da UF solicitada'],
  290: ['R', 'Certificado Assinatura inválido'],
  291: ['R', 'Certificado Assinatura Data Validade'],
  292: ['R', 'Certificado de Assinatura sem CNPJ/CPF'],
  293: ['R', 'Certificado Assinatura - erro Cadeia de Certificação'],
  294: ['R', 'Certificado Assinatura revogado'],
  295: ['R', 'Certificado Assinatura difere ICP-Brasil'],
  296: ['R', 'Certificado Assinatura erro no acesso a LCR'],
  297: ['R', 'Assinatura difere do calculado'],
  298: ['R', 'Assinatura difere do padrão do Sistema'],
  300: ['R', 'Tipo da IE do Destinatário difere de Não Contribuinte no cadastro da UF'],
  301: ['D', 'Irregularidade fiscal do emitente'],
  302: ['D', 'Irregularidade fiscal do destinatário'],
  303: ['D', 'Destinatário não habilitado a operar na UF'],
  304: ['R', 'Pedido de Cancelamento para NF-e com evento da Suframa'],
  305: ['R', 'Destinatário bloqueado na UF'],
  306: ['R', 'IE do destinatário não está ativa na UF'],
  307: ['D', 'Emitente bloqueado pela UF de destino, em operação com consumidor final'],
  308: ['R', 'CPF inválido para Responsável Técnico do'],
  309: ['R', 'Nenhum item da NF-e é defensivo agrícola e informada receita de agrotóxico'],
  310: ['R', 'Informação indevida de Guia de Trânsito Animal'],
  311: ['R', 'Não Informada Guia de Trânsito Vegetal [nItem: 999]'],
  312: ['R', 'Informação Indevida de Guia de Trânsito Vegetal'],
  315: ['R', 'Data de Emissão anterior ao início da autorização de Nota Fiscal na UF'],
  316: ['R', 'Chave de Acesso referenciada com a mesma Chave de Acesso da'],
  317: ['R', 'NF modelo 1 referenciada com data de emissão inválida [nOcor:nnn]'],
  318: ['R', 'Contranota de Produtor sem Nota Fiscal referenciada'],
  319: ['R', 'Contranota de Produtor não pode referenciar somente Nota Fiscal de entrada'],
  320: ['R', 'Contranota de Produtor referencia somente NF de outro emitente'],
  321: ['R', 'NF-e de devolução de mercadoria não possui documento fiscal referenciado'],
  322: ['R', 'NF de produtor referenciada com data de emissão inválida [nOcor:nnn]'],
  323: ['R', 'CNPJ autorizado para download inválido'],
  324: ['R', 'CNPJ do destinatário já autorizado para download'],
  325: ['R', 'CPF autorizado para download inválido'],
  326: ['R', 'CPF do destinatário já autorizado para download'],
  327: ['R', 'CFOP inválido para Nota Fiscal com finalidade de devolução de mercadoria[nItem:nnn]'],
  328: [
    'R',
    'CFOP de devolução de mercadoria para NF-e que não tem finalidade de devolução de mercadoria [nItem:nnn]'
  ],
  329: ['R', 'Número da DI /DSI inválido'],
  330: ['R', 'Informar o Valor da AFRMM na importação por via marítima'],
  331: ['R', 'Informar o CNPJ do adquirente ou do encomendante nesta forma de importação'],
  332: ['R', 'CNPJ do adquirente ou do encomendante da importação inválido'],
  333: ['R', 'Informar a UF do adquirente ou do encomendante nesta forma de importação'],
  334: ['R', 'Número do processo de drawback não informado na importação'],
  335: ['R', 'Número do processo de drawback na importação inválido'],
  336: [
    'R',
    'Informado o grupo de exportação no item em operação que não é com exterior [nItem: nnn]'
  ],
  337: ['R', 'NFC-e para emitente pessoa física'],
  338: ['R', 'Número do processo de drawback não informado na exportação'],
  339: ['R', 'Número do processo de drawback na exportação inválido'],
  340: ['R', 'Não informado o grupo de exportação indireta no item'],
  341: ['R', 'Número do registro de exportação inválido'],
  342: ['R', 'Chave de Acesso informada na Exportação Indireta com DV inválido'],
  343: ['R', 'Modelo da NF-e informada na Exportação Indireta diferente de 55'],
  344: [
    'R',
    'Duplicidade de NF-e informada na Exportação Indireta (Chave de Acesso informada mais de uma vez)'
  ],
  345: ['R', 'Chave de Acesso informada na Exportação Indireta não consta como NF-e referenciada'],
  346: [
    'R',
    'Somatório das quantidades informadas na Exportação Indireta não corresponde a quantidade total do item'
  ],
  347: ['R', 'Informada IE do substituto tributário em operação que não é interestadual'],
  348: ['R', 'NFC-e com grupo RECOPI'],
  349: ['R', 'Número RECOPI não informado'],
  350: ['R', 'Número RECOPI inválido'],
  351: ['R', 'Valor do ICMS da Operação no CST=51 difere do produto BC e Alíquota [nItem: 999]'],
  352: [
    'R',
    'Valor do ICMS Diferido no CST=51 difere do produto Valor ICMS Operação e percentual diferimento [nItem: 999]'
  ],
  353: [
    'R',
    'Valor do ICMS no CST=51 não corresponde a diferença do ICMS operação e ICMS diferido [nItem: 999]'
  ],
  354: [
    'R',
    'Informado grupo de devolução de tributos para NF-e que não tem finalidade de devolução de mercadoria'
  ],
  355: ['R', 'Informar o local de saída do Pais no caso da exportação'],
  356: ['R', 'Informar o local de saída do Pais somente no caso da exportação'],
  357: ['R', 'Chave de Acesso do grupo de Exportação Indireta inexistente [nRef: xxx]'],
  358: ['R', 'Chave de Acesso do grupo de Exportação Indireta cancelada ou denegada [nRef: xxx]'],
  359: ['R', 'NF-e de venda a Órgão Público sem informar a Nota de Empenho'],
  360: ['R', 'NF-e com Nota de Empenho inválida para a UF'],
  361: ['R', 'NF-e com Nota de Empenho inexistente na UF'],
  362: ['R', 'Venda de combustível sem informação do Transportador'],
  363: ['R', 'IE do substituto tributário idêntica à IE do emitente ou do destinatário'],
  364: ['R', 'Total do valor da dedução do ISS difere do somatório dos itens'],
  365: ['R', 'Total de outras retenções difere do somatório dos itens'],
  366: ['R', 'Total do desconto incondicionado ISS difere do somatório dos itens'],
  367: ['R', 'Total do desconto condicionado ISS difere do somatório dos itens'],
  368: ['R', 'Total de ISS retido difere do somatório dos itens'],
  369: ['R', 'Não informado o grupo avulsa na emissão pelo Fisco'],
  370: ['R', 'Processo de emissão pelo Fisco com Tipo de Emissão inválido'],
  371: ['R', 'CNPJ/CPF Autorizado não é emitente de CT-e'],
  372: ['R', 'Destinatário com identificação de estrangeiro com caracteres inválidos'],
  373: [
    'R',
    'Descrição do primeiro item diferente de NOTA FISCAL EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL [nItem:nnn]'
  ],
  374: ['R', 'CFOP incompatível com o grupo de tributação [nItem:999]'],
  375: ['R', 'NF-e com lançamento relativo a Cupom Fiscal referencia uma NFC-e [nItem: nnn]'],
  376: ['R', 'Data do Desembaraço Aduaneiro inválida [nItem: nnn]'],
  377: ['R', 'Código de País do destinatário inexistente'],
  378: ['R', 'Grupo de Combustível sem a informação de Encerrante [nItem: nnn]'],
  379: [
    'R',
    'Grupo de Encerrante na NF-e (modelo 55) para CFOP diferente de venda de combustível para consumidor final [nItem:nnn]'
  ],
  380: ['R', 'Valor do Encerrante final não é superior ao Encerrante inicial [nItem: nnn]'],
  381: ['R', 'Grupo de tributação ICMS90, informando dados do ICMS-ST [nItem:nnn]'],
  382: ['R', 'CFOP não permitido para o CST informado [nItem:nnn]'],
  383: ['R', 'Item com CSOSN indevido [nItem: nnn]'],
  384: ['R', 'CSOSN não permitido para a UF [nItem: nnn]'],
  385: ['R', 'Grupo de tributação ICMSSN900, informando dados do ICMS-ST [nItem: nnn]'],
  386: ['R', 'CFOP não permitido para o CSOSN informado [nItem: nnn]'],
  387: ['R', 'Código de Enquadramento Legal do IPI inválido [nItem:nnn]'],
  388: [
    'R',
    'Código de Situação Tributária do IPI incompatível com o Código de Enquadramento Legal do IPI [nItem: nnn]'
  ],
  389: ['R', 'Código Município ISSQN inexistente [nItem:nnn]'],
  390: ['R', 'Nota Fiscal com grupo de devolução de Tributos [nItem: nnn]'],
  391: [
    'R',
    'Não informados os dados do cartão de crédito / débito nas Formas de Pagamento da Nota Fiscal [nOcor:999]'
  ],
  392: ['R', 'Não informados os dados da operação de pagamento por cartão de crédito / débito'],
  393: ['R', 'NF-e com o grupo de Informações Suplementares'],
  394: ['R', 'Nota Fiscal sem a informação do QR-Code'],
  395: ['R', 'Endereço do site da UF da Consulta via QR-Code diverge do previsto'],
  396: ['R', 'Parâmetro do QR-Code inexistente: [Param: xxx]'],
  397: ['R', 'Parâmetro do QR-Code divergente da Nota Fiscal: [Param: xxx]'],
  398: ['R', 'Parâmetro Versão informada no QR-Code diverge do previsto [Param: xxx]'],
  399: [
    'R',
    'Parâmetro de Identificação do destinatário no QR-Code para Nota Fiscal sem identificação do destinatário'
  ],
  400: ['R', 'Parâmetro do QR-Code não está no formato hexadecimal (dhEmi)'],
  401: ['R', 'CPF do emitente inválido'],
  402: ['R', 'XML da área de dados com codificação diferente de UTF-8'],
  403: ['R', 'O grupo de informações da NF-e avulsa é de uso exclusivo do Fisco'],
  404: ['R', 'Uso de prefixo de namespace não permitido'],
  407: ['R', 'CPF do Emitente somente no serviço de Nota Fiscal Avulsa no site do Fisco'],
  408: ['R', 'Evento não disponível para Autor pessoa física'],
  410: ['R', 'UF informada no campo cUF não é atendida pelo WebService'],
  417: ['R', 'Total do ICMS superior ao valor limite estabelecido'],
  418: ['R', 'Total do ICMS ST superior ao valor limite estabelecido'],
  421: ['R', 'Informado o CNPJ/CPF do Emitente'],
  422: ['R', 'Informado o CNPJ/CPF do Destinatário'],
  423: ['R', 'CNPJ/CPF já está autorizado a acessar o XML da NF-e'],
  434: ['R', 'NF-e sem indicativo do intermediador'],
  435: ['R', 'NF-e não pode ter o indicativo do intermediador'],
  436: ['R', 'Informado 99-Outros como meio de pagamento'],
  437: ['R', 'CNPJ da instituição de pagamento inválido'],
  438: [
    'R',
    'Obrigatória as informações do intermediador da transação para operação por site de terceiros'
  ],
  439: [
    'R',
    'Informações do intermediador da transação para operação por site de terceiros preenchido indevidamente'
  ],
  440: ['R', 'CNPJ do intermediador da transação inválido'],
  441: ['R', 'Descrição do pagamento obrigatória para meio de pagamento 99- outros'],
  443: ['R', 'Código da bandeira de cartão de crédito e/ou débito inexistente'],
  444: ['R', 'NFC-e com qrCode na versão 2 para Pessoa Física'],
  445: ['R', 'Parâmetro assinatura não deve ser informado no qrCode'],
  446: ['R', 'Informado CEST inexistente [nItem:999]'],
  448: ['R', 'CNPJ/CPF Autor não é emitente de CT-e'],
  449: ['R', 'Modalidade de Frete não é por conta do Destinatário'],
  450: ['R', 'Modelo da NF-e diferente de 55'],
  451: ['R', 'Processo de Emissão pelo Fisco incompatível com a Série da NF'],
  452: ['R', 'Solicitada resposta assíncrona para Lote com somente 1 (uma) NF-e'],
  453: ['R', 'Ano de inutilização não pode ser superior ao Ano atual'],
  454: ['R', 'Ano de inutilização não pode ser inferior a 2006'],
  455: ['R', 'Órgão Autor do evento difere da UF da Chave de Acesso'],
  459: ['R', 'Cancelamento de Evento inexistente'],
  460: ['R', 'Protocolo do Evento difere do cadastrado'],
  461: [
    'R',
    'Informado campos de percentual de GLP e/ou GLGNn e/ou GLGNi para produto diferente de GLP [nItem: 999]'
  ],
  462: ['R', 'Código Identificador do CSC no QR-Code não cadastrado na SEFAZ'],
  463: ['R', 'Código Identificador do CSC no QR-Code foi revogado pela empresa'],
  464: ['R', 'Código de Hash no QR-Code difere do calculado'],
  465: ['R', 'Número de Controle da FCI inexistente'],
  466: ['R', 'Evento com Tipo de Autor incompatível'],
  467: ['R', 'Dados da NF-e divergentes do EPEC [tag: xxxx]'],
  468: ['R', 'NF-e com Tipo Emissão = 4, sem EPEC correspondente'],
  471: ['R', 'Informado NCM=00 indevidamente (NT 2014/004) [nItem: 999]'],
  472: ['R', 'CPF consultado difere do CPF do Certificado Digital'],
  474: ['R', 'Parâmetro assinatura deve ser informado no qrCode'],
  475: ['R', 'Operação não permitida para não contribuinte [nItem:999]'],
  476: ['R', 'Código da UF diverge da UF da primeira NF-e do Lote'],
  477: ['R', 'Código do órgão diverge do órgão do primeiro evento do Lote'],
  478: ['R', 'Local da entrega não informado para faturamento direto de veículos novos'],
  479: [
    'R',
    'Data de Emissão anterior a data de credenciamento ou anterior a Data de Abertura do estabelecimento'
  ],
  480: ['R', 'Código Município do Emitente diverge do cadastrado na UF'],
  481: ['R', 'Código Regime Tributário do emitente diverge do cadastro na SEFAZ'],
  482: ['R', 'Código do Município do Destinatário diverge do cadastrado na UF'],
  483: ['R', 'Valor do desconto maior que valor do produto [nItem: nnn]'],
  484: ['R', 'Chave de Acesso com tipo de emissão diferente de 4 (posição 35 da Chave de Acesso)'],
  485: ['R', 'Duplicidade de numeração do EPEC (Modelo, CNPJ ou CPF, Série e Número)'],
  486: [
    'R',
    'Não informado o Grupo de Autorização para UF que exige a identificação do Escritório de Contabilidade na Nota Fiscal'
  ],
  487: ['R', 'Escritório de Contabilidade não cadastrado na SEFAZ'],
  488: ['R', 'Vendas do Emitente incompatíveis com o Porte da Empresa'],
  489: ['R', 'CNPJ informado inválido (DV ou zeros)'],
  490: ['R', 'CPF informado inválido (DV ou zeros)'],
  491: ['R', 'Tipo de Evento inválido para o ambiente de autorização'],
  492: ['R', 'O verEvento informado inválido'],
  493: ['R', 'Evento não atende o Schema XML específico'],
  494: ['R', 'Chave de Acesso Inexistente [chNFe:999...999]'],
  495: ['R', 'CPF do Emitente com Série incompatível'],
  496: ['R', 'A chave de acesso da NF-e informada no evento está com código de tpEmis inválido'],
  501: ['R', 'Prazo de cancelamento superior ao previsto na Legislação'],
  502: [
    'R',
    'Erro na Chave de Acesso - Campo Id não corresponde à concatenação dos campos correspondentes'
  ],
  503: ['R', 'CNPJ do emitente com Série incompatível'],
  504: ['R', 'Data de Entrada/Saída posterior ao permitido'],
  505: ['R', 'Data de Entrada/Saída anterior ao permitido'],
  506: ['R', 'Data de Saída menor que a Data de Emissão'],
  508: ['R', 'CST incompatível na operação com Não Contribuinte [nItem: 999]'],
  509: ['R', 'Informado código de município diferente de “9999999” para operação com o exterior'],
  510: ['R', 'Operação com Exterior e Código País destinatário é 1058 (Brasil) ou não informado'],
  511: ['R', 'Não é de Operação com Exterior e Código País destinatário difere de 1058 (Brasil)'],
  512: ['R', 'CNPJ do Local de Retirada inválido'],
  513: ['R', 'Código Município do Local de Retirada deve ser 9999999 para UF retirada = “EX”'],
  514: ['R', 'CNPJ do Local de Entrega inválido'],
  515: ['R', 'Código Município do Local de Entrega deve ser 9999999 para UF entrega = “EX”'],
  516: ['R', 'Falha no schema XML – inexiste a tag raiz esperada para a mensagem'],
  517: ['R', 'Falha no schema XML – inexiste atributo versao na tag raiz da mensagem'],
  518: ['R', 'CFOP de entrada para NF-e de saída'],
  519: ['R', 'CFOP de saída para NF-e de entrada'],
  520: ['R', 'CFOP de Operação com Exterior e UF destinatário difere de “EX”'],
  521: [
    'R',
    'Operação Interna e UF do emitente difere da UF do destinatário/remetente contribuinte do ICMS'
  ],
  522: ['R', 'Chave de Acesso referenciada com UF inválida[nOcor:nnn]'],
  523: ['R', 'CFOP não é de Operação Estadual e UF emitente igual à UF destinatário [nItem: 999]'],
  524: ['R', 'Chave de Acesso referenciada com Ano-Mês inválido[nOcor:nnn]'],
  525: ['R', 'CFOP de Importação e não informado dados da DI [nItem: 999]'],
  526: ['R', 'Consulta a uma Chave de Acesso muito antiga'],
  527: ['R', 'Operação de Exportação com informação de ICMS incompatível'],
  528: ['R', 'Valor do ICMS difere do produto BC e Alíquota [nItem: 999]'],
  529: [
    'R',
    'CST incompatível na operação com Contribuinte Isento de Inscrição Estadual [nItem: 999]'
  ],
  530: ['R', 'Operação com tributação de ISSQN sem informar a Inscrição Municipal'],
  531: ['R', 'Total da BC ICMS difere do somatório dos itens'],
  532: ['R', 'Total do ICMS difere do somatório dos itens'],
  533: ['R', 'Total da BC ICMS-ST difere do somatório dos itens'],
  534: ['R', 'Total do ICMS-ST difere do somatório dos itens'],
  535: ['R', 'Total do Frete difere do somatório dos itens'],
  536: ['R', 'Total do Seguro difere do somatório dos itens'],
  537: ['R', 'Total do Desconto difere do somatório dos itens'],
  538: ['R', 'Total do IPI difere do somatório dos itens'],
  539: [
    'R',
    'Duplicidade de NF-e com diferença na Chave de Acesso [chNFe: 99999999999999999999999999999999999999999999][nRec:9999999999999 99]'
  ],
  540: ['R', 'CPF do Local de Retirada inválido'],
  541: ['R', 'CPF do Local de Entrega inválido'],
  542: ['R', 'CNPJ do Transportador inválido'],
  543: ['R', 'CPF do Transportador inválido'],
  544: ['R', 'IE do Transportador inválida'],
  545: ['R', 'NF-e de devolução com valor total superior a NF-e devolvida'],
  546: ['R', 'NF-e de devolução com valor do ICMS superior a NF-e devolvida'],
  547: ['R', 'Chave de Acesso referenciada com Dígito Verificador inválido[nOcor:nnn]'],
  548: ['R', 'NF modelo 1 referenciada com data de emissão inválida [nOcor:nnn]'],
  549: ['R', 'CNPJ da NF referenciada de produtor inválido [nOcor: 999]'],
  550: ['R', 'CPF da NF referenciada de produtor inválido'],
  551: ['R', 'IE da NF referenciada de produtor inválido'],
  552: ['R', 'Chave de Acesso referenciada com CNPJ/CPF inválido[nOcor:nnn]'],
  553: ['R', 'Tipo autorizador do recibo diverge do Órgão Autorizador'],
  554: ['R', 'IE do Emitente informada como ISENTO indevidamente'],
  556: [
    'R',
    'Justificativa de entrada em contingência não deve ser informada para tipo de emissão normal'
  ],
  557: ['R', 'A Justificativa de entrada em contingência deve ser informada'],
  558: ['R', 'Data de entrada em contingência posterior a data de recebimento'],
  559: ['R', 'UF do Transportador não informada'],
  560: ['R', 'CNPJ Base/CPF do emitente difere do CNPJ Base/CPF da primeira NF-e do lote recebido'],
  561: ['R', 'Mês de Emissão informado na Chave de Acesso difere do Mês de Emissão da NF-e'],
  562: ['R', 'Código Numérico informado na Chave de Acesso difere do Código Numérico da NF-e'],
  563: ['R', 'Já existe pedido de Inutilização com a mesma faixa de inutilização'],
  564: ['R', 'Total do Produto / Serviço difere do somatório dos itens'],
  565: ['R', 'Falha no schema XML – inexiste a tag raiz esperada para o lote de NF-e'],
  566: ['R', 'NF-e de devolução com valor do FCP superior a NF-e devolvida'],
  567: ['R', 'NF-e de devolução com valor do ICMS da UF Destino superior a NF-e devolvida'],
  568: ['R', 'Falha no schema XML – inexiste atributo versao na tag raiz do lote de NF- e'],
  569: ['R', 'Data de entrada em contingência muito atrasada'],
  570: ['R', 'Tipo de Emissão 3, 6 ou 7 só é válido nas contingências SCAN/SVC'],
  571: ['R', 'Processo de emissão pelo Fisco com Certificado de Transmissão incompatível'],
  572: [
    'R',
    'Erro Atributo ID do evento não corresponde a concatenação dos campos (“ID” + tpEvento + chNFe + nSeqEvento)'
  ],
  573: ['R', 'Duplicidade de Evento'],
  574: ['R', 'Autor do evento diverge do emitente da NF-e'],
  575: ['R', 'Autor do evento diverge do destinatário da NF-e'],
  576: ['R', 'O autor do evento não é um órgão autorizado a gerar o evento'],
  577: ['R', 'A data do evento não pode ser menor que a data de emissão da NF-e'],
  578: ['R', 'A data do evento não pode ser maior que a data do processamento'],
  579: ['R', 'A data do evento não pode ser menor que a data de autorização da NF-e'],
  580: ['R', 'Evento exige uma NF-e autorizada'],
  581: ['R', 'NF-e de devolução com valor do FCP da UF Destino superior a NF-e devolvida'],
  583: ['R', 'Valor da assinatura do qrCode difere do valor calculado'],
  585: ['R', 'Transportador não autorizado a emitir evento para esse documento fiscal'],
  587: ['R', 'Usar somente o namespace padrão da NF-e'],
  588: [
    'R',
    'Não é permitida a presença de caracteres de edição no início/fim da mensagem ou entre as tags da mensagem'
  ],
  589: ['R', 'Número do NSU informado superior ao maior NSU do Ambiente Nacional'],
  590: ['R', 'Informado CST para emissor do Simples Nacional (CRT=1)'],
  591: ['R', 'Informado CSOSN para emissor que não é do Simples Nacional (CRT diferente de 1)'],
  592: ['R', 'A NF-e deve ter pelo menos um item de produto sujeito ao ICMS'],
  593: ['R', 'CNPJ-Base consultado difere do CNPJ-Base do Certificado Digital'],
  594: ['R', 'O número de sequencia do evento informado é maior que o permitido'],
  595: ['R', 'Obrigatória a informação da justificativa do evento'],
  596: ['R', 'Evento apresentado fora do prazo: [prazo vigente]'],
  597: ['R', 'CFOP de Importação e não informado dados de IPI'],
  598: [
    'R',
    'NF-e emitida em ambiente de homologação com Razão Social do destinatário diferente de NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL'
  ],
  599: ['R', 'CFOP de Importação e não informado dados de II [nItem: 999]'],
  600: ['R', 'CSOSN incompatível na operação com Não Contribuinte [nItem: 999]'],
  601: ['R', 'Total do II difere do somatório dos itens'],
  602: ['R', 'Total do PIS difere do somatório dos itens sujeitos ao ICMS'],
  603: ['R', 'Total da COFINS difere do somatório dos itens sujeitos ao ICMS'],
  604: ['R', 'Total do vOutro difere do somatório dos itens'],
  605: ['R', 'Total do vServ difere do somatório do vProd dos itens sujeitos ao ISSQN'],
  606: ['R', 'Total do vBC do ISS difere do somatório dos itens'],
  607: ['R', 'Total do ISS difere do somatório dos itens'],
  608: ['R', 'Total do PIS difere do somatório dos itens sujeitos ao ISSQN'],
  609: ['R', 'Total da COFINS difere do somatório dos itens sujeitos ao ISSQN'],
  610: ['R', 'Total da NF difere do somatório dos Valores compõe o valor Total da NF'],
  611: ['R', 'GTIN (cEAN) inválido [nItem:999]'],
  612: ['R', 'GTIN da unidade tributável (cEANTrib) inválido [nItem:999]'],
  613: ['R', 'Chave de Acesso difere da existente em BD'],
  614: ['R', 'Chave de Acesso inválida (Código UF inválido)'],
  615: ['R', 'Chave de Acesso inválida (Ano < 06 ou Ano maior que Ano corrente)'],
  616: ['R', 'Chave de Acesso inválida (Mês < 1 ou Mês > 12)'],
  617: ['R', 'Chave de Acesso inválida (CNPJ/CPF zerado ou dígito inválido)'],
  618: ['R', 'Chave de Acesso inválida (modelo diferente de 55 e 65)'],
  619: ['R', 'Chave de Acesso inválida (número NF = 0)'],
  621: ['R', 'CPF Emitente não cadastrado'],
  622: ['R', 'IE emitente não vinculada ao CPF'],
  623: ['R', 'CPF Destinatário não cadastrado'],
  624: ['R', 'IE Destinatário não vinculada ao CPF'],
  625: ['R', 'Inscrição SUFRAMA deve ser informada na venda com isenção para ZFM [nItem: 999]'],
  626: ['R', 'CFOP de operação isenta para ZFM diferente do previsto [nItem: 999]'],
  627: ['R', 'O valor do ICMS desonerado deve ser informado [nItem: 999]'],
  628: ['R', 'Total da NF superior ao valor limite estabelecido pela SEFAZ [Limite]'],
  629: [
    'R',
    'Valor do Produto difere do produto Valor Unitário de Comercialização e Quantidade Comercial [nItem: 999]'
  ],
  630: [
    'R',
    'Valor do Produto difere do produto Valor Unitário de Tributação e Quantidade Tributável [nItem: 999]'
  ],
  631: ['R', 'Ambiente de autorização não suporta esta operação'],
  632: ['R', 'Solicitação fora de prazo, a NF-e não está mais disponível para download'],
  633: ['R', 'NF-e indisponível para download devido a ausência de Manifestação do Destinatário'],
  634: ['R', 'Destinatário da NF-e não tem o mesmo CNPJ raiz do solicitante do download'],
  635: ['R', 'NF-e com mesmo número e série já transmitida e aguardando processamento'],
  636: ['R', 'O tipo do evento de cancelamento não corresponde ao tipo do evento a ser cancelado'],
  638: [
    'R',
    'A quantidade de Pedidos de Prorrogação 1º prazo excede o valor limite de 20 Pedidos de Prorrogação autorizados e sem resposta do Fisco'
  ],
  639: [
    'R',
    'A quantidade de Pedidos de Prorrogação 2° prazo excede o valor limite de 20 Pedidos de Prorrogação autorizados e sem resposta do Fisco'
  ],
  640: ['R', 'CNPJ/CPF do interessado não possui permissão para consultar esta NF-e'],
  641: ['R', 'A data do evento não pode ser menor que a data de autorização para o evento'],
  650: ['R', 'Evento de "Ciência da Emissão" para NF-e Cancelada ou Denegada'],
  651: ['R', 'Evento de "Desconhecimento da Operação" para NF-e Cancelada ou Denegada'],
  652: ['R', 'NF-e para emitente pessoa física'],
  653: ['R', 'NF-e Cancelada, arquivo indisponível para download'],
  654: ['R', 'NF-e Denegada, arquivo indisponível para download'],
  655: ['R', 'Evento de Ciência da Emissão informado após a manifestação final do destinatário'],
  656: ['R', 'Consumo indevido pelo aplicativo da empresa [det: DESC_ERRO]'],
  657: ['R', 'Data de Pagamento inválida [nOcor:999]'],
  658: ['R', 'UF do destinatário da Chave de Acesso diverge da UF autorizadora'],
  659: ['R', 'Ano-Mês da Data de Emissão diverge do Ano_Mês da Chave de Acesso'],
  660: ['R', 'CFOP de Combustível e não informado grupo de combustível da NF- e [nItem: nnn]'],
  661: ['R', 'NF-e já existente para o número do EPEC informado'],
  662: ['R', 'Numeração do EPEC está inutilizada na Base de Dados da SEFAZ'],
  663: [
    'R',
    'Alíquota do ICMS com valor superior a 4 por cento na operação de saída interestadual com produtos importados [nItem: 999]'
  ],
  664: [
    'R',
    'Informado código de crédito presumido (cCredPresumido) incorreto, inexistente ou incompatível na UF [nItem: nnn]'
  ],
  665: [
    'R',
    'Não informado código de benefício fiscal de redução de BC (cBenefRBC) quando percentual de redução de BC for maior que zero'
  ],
  666: [
    'R',
    'Informado código de benefício fiscal de redução de BC (cBenefRBC) incorreto, inexistente ou incompatível na UF [nItem: nnn]'
  ],
  667: ['R', 'Processo de Emissão pelo PAA incompatível com a Série da NF'],
  669: ['R', 'Ambiente de autorização inválido para'],
  670: ['R', 'CNPJ do PAA inválido'],
  671: ['R', 'Provedor de Assinatura e Autorização não existe na base da SEFAZ'],
  672: ['R', 'NF-e com DANFE Simplificado Tipo 2 com versão de qrCode não permitida'],
  678: ['R', 'NF referenciada com UF diferente da NF-e complementar'],
  679: ['R', 'Chave de Acesso referenciada com Modelo inválido[nOcor:nnn]'],
  680: ['R', 'Chave de Acesso referenciada em duplicidade na NF-e [nOcor:nnn]'],
  681: ['R', 'Duplicidade de NF Modelo 1 referenciada (CNPJ, Modelo, Série e Número) [nOcor: nnn]'],
  682: [
    'R',
    'Duplicidade de NF de Produtor referenciada (IE, Modelo, Série e Número) [nOcor: 999]'
  ],
  683: ['R', 'Chave de Acesso referenciada com Número inválido[nOcor:nnn]'],
  684: [
    'R',
    'Duplicidade de Cupom Fiscal referenciado (Modelo, Número de Ordem e COO) [nOcor: 999]'
  ],
  685: ['R', 'Total do Valor Aproximado dos Tributos difere do somatório dos itens'],
  686: ['R', 'NF Complementar referencia uma NF-e cancelada'],
  687: ['R', 'NF Complementar referencia uma NF-e denegada'],
  688: ['R', 'NF referenciada de Produtor com IE inexistente [nRef: xxx]'],
  689: ['R', 'NF referenciada de Produtor com IE não vinculada ao CNPJ/CPF informado [nRef: xxx]'],
  690: ['R', 'Pedido de Cancelamento para NF-e com CT-e ou MDF-e'],
  691: ['R', 'Chave de Acesso da NF-e diverge da Chave de Acesso do EPEC [Chave EPEC: xxxxxxxxx]'],
  692: ['R', 'Existe EPEC registrado para esta Série e Número [Chave EPEC: xxxxxxxxxxx]'],
  693: ['R', 'Alíquota de ICMS superior à definida para a operação interestadual [nItem: 999]'],
  694: ['R', 'Não informado o grupo de ICMS para a UF de destino [nItem: 999]'],
  695: ['R', 'Informado indevidamente o grupo de ICMS para a UF de destino [nItem:999]'],
  696: ['R', 'Operação com não contribuinte deve indicar operação com consumidor final'],
  697: ['R', 'Alíquota interestadual do ICMS com origem diferente do previsto [nItem:999]'],
  698: [
    'R',
    'Alíquota interestadual do ICMS incompatível com as UF envolvidas na operação [nItem:999]'
  ],
  699: [
    'R',
    'Percentual do ICMS Interestadual para a UF de destino difere do previsto para o ano da Data de Emissão [nItem: 999]'
  ],
  700: [
    'R',
    'Total da quantidade tributada do ICMS monofásico próprio difere do somatório dos itens'
  ],
  701: [
    'R',
    'Não informado Nota Fiscal referenciada (Lançamento relativo a Cupom Fiscal) [nItem: nnn]'
  ],
  702: ['R', 'NFC-e não é aceita pela UF do Emitente'],
  703: ['R', 'Data-Hora de Emissão posterior ao horário de recebimento'],
  704: ['R', 'NFC-e com Data-Hora de emissão atrasada'],
  705: ['R', 'NFC-e com data de entrada/saída'],
  706: ['R', 'NFC-e para operação de entrada'],
  707: ['R', 'NFC-e para operação interestadual ou com o exterior'],
  708: ['R', 'NFC-e ou NF-e com DANFE Simplificado Tipo 2 não pode referenciar documento fiscal'],
  709: ['R', 'NFC-e com formato de DANFE inválido'],
  710: ['R', 'NF-e com formato de DANFE inválido'],
  711: ['R', 'NF-e com contingência off-line'],
  712: ['R', 'NFC-e com contingência off-line para a UF'],
  713: ['R', 'Tipo de Emissão diferente de 6 ou 7 para contingência da SVC acessada'],
  714: ['R', 'NFC-e com contingência inválida (tpEmis=2, 4 (a critério da UF) ou 5)'],
  715: ['R', 'NFC-e com finalidade inválida'],
  716: ['R', 'NFC-e em operação não destinada a consumidor final'],
  717: ['R', 'NFC-e em operação não presencial'],
  718: ['R', 'NFC-e não deve informar IE de Substituto Tributário'],
  719: ['R', 'NF-e sem a identificação do destinatário'],
  720: ['R', 'Na operação com Exterior deve ser informada tag idEstrangeiro'],
  721: ['R', 'Informado idEstrangeiro e Operação não é com consumidor final'],
  722: ['R', 'CFOP de Transporte Inexistente'],
  723: [
    'R',
    'Total da quantidade tributada do ICMS monofásico sujeito a retenção difere do somatório dos itens'
  ],
  724: ['R', 'NF-e sem o nome do destinatário'],
  725: ['R', 'NFC-e com CFOP inválido[nItem:nnn]'],
  726: ['R', 'NF-e sem a informação de endereço do destinatário'],
  727: ['R', 'Operação com Exterior e UF diferente de EX'],
  728: ['R', 'NF-e sem informação da IE do destinatário'],
  729: ['R', 'NFC-e com informação da IE do destinatário'],
  730: ['R', 'NFC-e com Inscrição Suframa'],
  731: ['R', 'CFOP de operação com Exterior e idDest <> 3'],
  732: ['R', 'CFOP de operação interestadual e idDest <> 2'],
  733: ['R', 'CFOP de operação interna e idDest <> 1'],
  734: ['R', 'NFC-e com Unidade de Comercialização inválida [nItem: 999]'],
  735: ['R', 'NFC-e com Unidade de Tributação inválida [nItem: 999]'],
  736: ['R', 'NFC-e com grupo de Veículos novos'],
  737: ['R', 'Pagamento com cartão de crédito em sistema de automação não integrado'],
  738: ['R', 'NFC-e com grupo de Armamentos'],
  739: ['R', 'Código de País do ISSQN Inexistente'],
  740: ['R', 'Item com Repasse de ICMS retido por Substituto Tributário [nItem: nnn]'],
  741: ['R', 'NFC-e com Partilha de ICMS entre UF'],
  742: ['R', 'NFC-e com grupo do IPI'],
  743: ['R', 'NFC-e com grupo do II'],
  744: [
    'R',
    'Total da quantidade tributada do ICMS monofásico retido anteriormente difere do somatório dos itens'
  ],
  745: ['R', 'NF-e sem grupo do PIS'],
  746: ['R', 'NFC-e com grupo do PIS-ST'],
  747: ['R', 'Não permitido o preenchimento do grupo de UF de origem do combustível [nItem:999]'],
  748: ['R', 'NF-e sem grupo da COFINS'],
  749: ['R', 'NFC-e com grupo da COFINS-ST'],
  750: [
    'R',
    'NFC-e com valor total superior ao permitido para destinatário não identificado (Código) [Limite]'
  ],
  751: [
    'R',
    'NFC-e com valor total superior ao permitido para destinatário não identificado (Nome) [Limite]'
  ],
  752: [
    'R',
    'NFC-e com valor total superior ao permitido para destinatário não identificado (Endereço) [Limite]'
  ],
  753: ['R', 'NFC-e com Frete'],
  754: ['R', 'NFC-e com dados do Transportador'],
  755: ['R', 'NFC-e com dados de Retenção do ICMS no Transporte'],
  756: ['R', 'NFC-e com dados do veículo de Transporte'],
  757: ['R', 'NFC-e com dados de Reboque do veículo de Transporte'],
  758: ['R', 'NFC-e com dados do Vagão de Transporte'],
  759: ['R', 'NFC-e com dados da Balsa de Transporte'],
  760: ['R', 'NFC-e com dados de cobrança (Fatura, Duplicata)'],
  761: ['R', 'Código de Produto ANP inexistente [nItem: 999]'],
  762: ['R', 'NFC-e com dados de compras (Empenho, Pedido, Contrato)'],
  763: ['R', 'NFC-e com dados de aquisição de Cana'],
  764: ['R', 'Solicitada resposta síncrona para Lote com mais de uma NF-e (indSinc=1)'],
  765: ['R', 'Lote só poderá conter NF-e ou NFC-e'],
  766: ['R', 'Item com CST indevido [nItem:nnn]'],
  767: ['R', 'Obrigatório o preenchimento da Quantidade tributada [nItem:999]'],
  768: ['R', 'Obrigatório o preenchimento da Quantidade tributada sujeita a retenção [nItem:999]'],
  769: [
    'R',
    'Obrigatório o preenchimento da Quantidade tributada retida anteriormente [nItem:999]'
  ],
  770: ['R', 'CFOP Inexistente [nItem:nnn]'],
  771: ['R', 'Informado idEstrangeiro em operação interestadual'],
  772: ['R', 'Operação Interestadual e UF de destino igual à UF de origem'],
  773: ['R', 'Operação Interna e UF de destino difere da UF de origem'],
  774: [
    'R',
    'NFC-e ou NF-e com DANFE Simplificado Tipo 2 (tag:tpImp=6) com indicador de item não participante do total [nItem: 999]'
  ],
  775: ['R', 'Modelo da NFC-e diferente de 65'],
  776: ['R', 'Emissão por PAA deve ser assinada pelo CNPJ do Provedor de Assinatura'],
  777: [
    'R',
    'Obrigatória a informação do NCM completo (redação dada pela NT 2013/005 v 1.20) [nItem: 999]'
  ],
  778: ['R', 'Informado NCM inexistente[nItem:nnn]'],
  779: ['R', 'NFC-e com NCM incompatível [nItem: 999]'],
  780: ['R', 'Total da NFC-e superior ao valor limite estabelecido pela SEFAZ [Limite]'],
  781: ['R', 'Emissor não habilitado para emissão da NFC-e'],
  782: ['R', 'CSOSN inválido para emitente MEI (CRT=4) [nItem:nnn]'],
  783: ['R', 'NFC-e não é autorizada pela SVC'],
  784: ['R', 'NFC-e não permite o evento de Carta de Correção'],
  785: ['R', 'NFC-e com entrega a domicílio não permitida pela UF'],
  786: ['R', 'NFC-e de entrega a domicílio sem dados do Transportador'],
  787: ['R', 'NFC-e de entrega a domicílio sem a identificação do destinatário'],
  788: ['R', 'NFC-e de entrega a domicílio sem o endereço do destinatário'],
  789: ['R', 'NFC-e para destinatário contribuinte de ICMS'],
  790: ['R', 'Operação com Exterior para destinatário Contribuinte de ICMS'],
  791: [
    'R',
    'NF-e com indicação de destinatário isento de IE, com a informação da IE do destinatário'
  ],
  792: ['R', 'Informada a IE do destinatário para operação com destinatário no Exterior'],
  793: [
    'R',
    'Valor do ICMS relativo ao Fundo de Combate à Pobreza na UF de destino difere do calculado [nItem: 999]'
  ],
  794: ['R', 'NF-e com indicativo de NFC-e com entrega a domicílio'],
  795: ['R', 'Total do ICMS desonerado difere do somatório dos itens'],
  797: ['R', 'Data de vencimento da parcela superior a 10 anos da data atual [nOcor: 999]'],
  798: [
    'R',
    'Valor total do ICMS relativo Fundo de Combate à Pobreza (FCP) da UF de destino difere do somatório do valor dos itens'
  ],
  799: ['R', 'Valor total do ICMS Interestadual da UF de destino difere do somatório dos itens'],
  800: ['R', 'Valor total do ICMS Interestadual da UF do remetente difere do somatório dos itens'],
  805: ['R', 'A SEFAZ do destinatário não permite Contribuinte Isento de Inscrição Estadual'],
  806: ['R', 'Operação com ICMS-ST sem informação do CEST [nItem: 999]'],
  807: ['R', 'NFC-e com grupo de ICMS para a UF do destinatário'],
  811: ['R', 'Pedido de Prorrogação deferido impede o cancelamento da NF-e'],
  812: [
    'R',
    'Regime Tributário SN, com excesso de sublimite não é permitido para Emitentes desta UF'
  ],
  813: ['R', 'QR-Code com sequência de escape para o e-comercial. Usar CDATA'],
  814: ['R', 'Nota Fiscal com grupo de comércio exterior'],
  815: [
    'R',
    'Valor do ICMS Interestadual para UF de Destino difere do calculado [nItem: 999] (Valor Informado: XXX, Valor Calculado:XXX)'
  ],
  816: [
    'R',
    'Valor do ICMS Interestadual para UF do Remetente difere do calculado [nItem: 999] (Valor Informado: XXX, Valor Calculado:XXX)'
  ],
  817: [
    'R',
    'Unidade Tributável incompatível com o NCM informado na operação com Comércio Exterior [nItem: 999]'
  ],
  818: ['R', 'CNPJ incorreto na assinatura da NFF'],
  819: ['R', 'Informação de Solicitação de NFF não pode estar preenchido'],
  820: ['R', 'Informado produto fiscal de NFF'],
  821: ['R', 'Data-Hora de Entrega superior a data de emissão do evento'],
  822: ['R', 'Data-Hora do Hash do Comprovante de Entrega superior a data de emissão do evento'],
  823: ['R', 'Data-Hora de Entrega inferior a data de emissão da NF-e'],
  824: ['R', 'Data-Hora do Hash do Comprovante de Entrega inferior a data de emissão da NF-e'],
  825: ['R', 'Não permitido mais de um Evento deste tipo para a NF-e'],
  826: ['R', 'Pedido de Cancelamento para NF-e com evento de registro de Entrega'],
  827: ['R', 'Obrigatório informar o tipo de autorização'],
  828: ['R', 'Não permitido informar o campo tipo de autorização'],
  829: ['R', 'Condição de uso não informado para o tipo de autorização de uso'],
  830: ['R', 'Não permitido preencher o campo Condição de Uso'],
  831: ['R', 'Transportador Contratado não autorizado a a liberar acesso a NF-e'],
  832: ['R', 'CNPJ incorreto na transmissão da NFF'],
  833: ['R', 'Informada embalagem do produto'],
  834: ['R', 'Informação de Solicitação de NFF não preenchida'],
  835: ['R', 'Em algum item da NF-e foi informado produto'],
  836: ['R', 'Não informada Guia de Trânsito Animal [nItem: 999]'],
  837: ['R', 'Guia de trânsito inválida'],
  838: ['R', 'Guia de trânsito já utilizada'],
  839: ['R', 'Madeira sem documento de origem'],
  840: ['R', 'NCM de medicamento e não informado o grupo de medicamento (med) [nItem:nnn]'],
  841: ['R', 'Código do Tipo de Veículo Inexistente [nItem:nnn]'],
  842: ['R', 'Código da espécie de Veículo Inexistente [nItem:nnn]'],
  843: ['R', 'Código da espécie de Veículo incompatível com o tipo do Veículo. [nItem:nnn]'],
  844: ['R', 'Código de Item da Lista de Serviços inexistente. [nItem:nnn]'],
  845: ['R', 'O Grupo Transportador não pode ser preenchido para Modalidade do frete informada'],
  846: [
    'R',
    'Transporte próprio por conta do Remetente e CNPJ Base ou CPF do Transportador difere do CNPJ Base ou CPF do Remetente'
  ],
  847: [
    'R',
    'Transporte não é próprio por conta do Remetente e CNPJ Base ou CPF do Transportador igual ao CNPJ Base ou CPF do Remetente'
  ],
  848: [
    'R',
    'Transporte próprio por conta do Destinatário e CNPJ Base ou CPF do Transportador difere do CNPJ Base ou CPF do Destinatário'
  ],
  849: [
    'R',
    'Transporte não é próprio por conta do Destinatário e CNPJ Base ou CPF do Transportador igual ao CNPJ Base ou CPF do Destinatário'
  ],
  850: [
    'R',
    'Data de vencimento da parcela não informada ou menor que a Data de vencimento da parcela anterior [nOcor: 999]'
  ],
  851: ['R', 'Soma do valor das parcelas difere do Valor Líquido da Fatura'],
  852: ['R', 'Número da parcela inválido ou não informado [nOcor: 999]'],
  853: ['R', 'Dados de cobrança não devem ser informados para pagamento à vista'],
  854: ['R', 'Unidade Tributável (tag:uTrib) incompatível com produto informado [nItem: 999]'],
  855: [
    'R',
    'Somatório percentuais de GLP derivado do petróleo, GLGNn e GLGNi diferente de 100 [nItem: 999]'
  ],
  856: ['R', 'Campo valor de partida não preenchido para produto GLP [nItem: 999]'],
  857: ['R', 'Informado Duplicata Mercantil como Forma de Pagamento'],
  858: ['R', 'Grupo de Tributação informado indevidamente [nItem: 999]'],
  859: [
    'R',
    'Total do FCP retido anteriormente por Substituição Tributária difere do somatório dos itens'
  ],
  860: ['R', 'Valor do FCP informado difere de base de cálculo*alíquota [nItem: 999]'],
  861: ['R', 'Total do FCP difere do somatório dos itens'],
  862: ['R', 'Total do FCP ST difere do somatório dos itens'],
  863: ['R', 'Total do IPI devolvido difere do somatório dos itens'],
  864: [
    'R',
    'NF-e com indicativo de Operação presencial, fora do estabelecimento e não informada NF referenciada'
  ],
  865: ['R', 'Total dos pagamentos menor que o total da nota'],
  866: [
    'R',
    'Ausência de troco quando o valor dos pagamentos informados for maior que o total da nota'
  ],
  867: ['R', 'Grupo de informações do Provedor de Assinatura e Autorização não informado'],
  868: ['R', 'Grupos Veiculo Transporte e Reboque não devem ser informados'],
  869: ['R', 'Valor do troco incorreto'],
  870: ['R', 'Data de validade incompatível com data de fabricação [nItem: 999]'],
  871: ['R', 'O campo Meio de Pagamento deve ser preenchido com a opção Sem Pagamento'],
  872: ['R', 'Série da NF difere da estipulada para este Emitente no PAA'],
  873: ['R', 'Operação com medicamentos e não informado os campos de rastreabilidade [nItem: 999]'],
  874: ['R', 'Percentual de FCP inválido [nItem: 999]'],
  875: ['R', 'Percentual de FCPST inválido [nItem: 999]'],
  876: [
    'R',
    'Operação interestadual para Consumidor Final e valor do FCP informado em campo diferente de vFCPUFDest (id:NA13) [nItem: 999]'
  ],
  877: ['R', 'Data de fabricação maior que a data de processamento [nItem: 999]'],
  878: ['R', 'Endereço do site da UF da Consulta por chave de acesso diverge do previsto'],
  879: [
    'R',
    'Informado item “Produzido em Escala NÃO Relevante” e não informado CNPJ do Fabricante [nItem: 999]'
  ],
  880: ['R', 'Percentual de FCP igual a zero [nItem: 999]'],
  881: ['R', 'Percentual de FCPST igual a zero [nItem: 999]'],
  882: ['R', 'GTIN (cEAN) com prefixo inválido [nItem:999]'],
  883: ['R', 'GTIN (cEAN) sem informação [nItem: 999]'],
  884: ['R', 'GTIN da unidade tributável (cEANTrib) com prefixo inválido [nItem:999]'],
  885: ['R', 'GTIN informado, mas não informado o GTIN da unidade tributável [nItem:999]'],
  886: ['R', 'GTIN da unidade tributável informado, mas não informado o GTIN [nItem:999]'],
  887: ['R', 'Item de Serviço e informado GTIN diferente de SEM GTIN [nItem: 999]'],
  888: ['R', 'GTIN da unidade tributável (cEANTrib) sem informação [nItem:999]'],
  889: ['R', 'Obrigatória a informação do GTIN para o produto [nItem: 999]'],
  890: ['R', 'GTIN inexistente no Cadastro Centralizado de GTIN (CCG) [nItem:999]'],
  891: ['R', 'GTIN incompatível com a NCM [nItem:999; NCM esperada: 99999999]'],
  892: ['R', 'GTIN incompatível com CEST [nItem:999; CEST esperado: 9999999]'],
  893: [
    'R',
    'GTIN da unidade tributável diverge do GTIN Contido cadastrado no CCG [nItem:999; GTIN Contido esperado: 99999999999999]'
  ],
  894: [
    'R',
    'GTIN da unidade tributável inexistente no Cadastro Centralizado de GTIN (CCG) [nItem:999]'
  ],
  895: [
    'R',
    'GTIN da unidade tributável incompatível com a NCM [nItem:999; NCM esperada: 99999999]'
  ],
  896: [
    'R',
    'GTIN da unidade tributável incompatível com CEST [nItem:999; CEST esperado: 9999999]'
  ],
  897: ['R', 'Código numérico em formato inválido'],
  899: ['R', 'Informado incorretamente o campo meio de pagamento'],
  900: [
    'R',
    'Data de vencimento da parcela não informada ou menor que Data de Emissão [nOcor: 999]'
  ],
  901: ['R', 'Valor do Desconto da Fatura maior que Valor Original da Fatura'],
  902: ['R', 'Valor Liquido da Fatura difere do Valor Original menos o Valor do Desconto'],
  904: ['R', 'Informado indevidamente campo valor de pagamento'],
  905: ['R', 'Campos do grupo Fatura não informados'],
  906: ['R', 'Não informados os campos para informações do ICMS Efetivo. [nItem: nnn]'],
  907: [
    'R',
    'Grupo de combustível não pode ter o índice de mistura do Biocombustível. [nItem:999]'
  ],
  908: ['R', 'Obrigatório o preenchimento do índice de mistura do Biocombustível. [nItem:999]'],
  909: ['R', 'Obrigatório o preenchimento do grupo de UF de origem do combustível [nItem:999]'],
  910: ['R', 'Chave de Acesso NF-e Substituta inválida (CNPJ/CPF)'],
  911: ['R', 'Chave de Acesso NF-e Substituta incorreta (CNPJ/CPF)'],
  912: ['R', 'NF-e Substituta inexistente [NT 2018.004]'],
  913: ['R', 'NF-e Substituta Denegada ou Cancelada [NT 2018.004]'],
  914: [
    'R',
    'Data de emissão da NF-e Substituta maior que 2 horas da data de emissão da NF-e a ser cancelada [NT 2018.004]'
  ],
  915: [
    'R',
    'Valor total da NF-e Substituta difere do valor da NF-e a ser cancelada [NT 2018.004]'
  ],
  916: [
    'R',
    'Valor total do ICMS da NF-e Substituta difere do valor da NF-e a ser cancelada [NT 2018.004]'
  ],
  917: [
    'R',
    'Identificação do destinatário da NF-e Substituta difere da identificação do destinatário da NF-e a ser cancelada. [NT 2018.004]'
  ],
  918: [
    'R',
    'Quantidade de itens da NF-e Substituta difere da quantidade de itens da NF-e a ser cancelada. [NT 2018.004]'
  ],
  919: ['R', 'Item da NF-e Substituta difere do mesmo item da NF-e a ser cancelada. [NT 2018.004]'],
  920: ['R', 'Tipo de Emissão inválido no Cancelamento por Substituição [NT 2018.004]'],
  922: ['R', 'Contranota de Produtor só pode referenciar NF-e ou NF de Produtor Modelo 4'],
  923: [
    'R',
    'Referenciado documento de operação interna em operação interestadual ou com o exterior'
  ],
  924: ['R', 'Informado Cupom Fiscal referenciado'],
  925: [
    'R',
    'NF-e com identificação de estrangeiro e inscrição estadual informada para destinatário'
  ],
  926: ['R', 'Operação com Exterior e país de destino igual a Brasil'],
  927: ['R', 'Número do item fora da ordem sequencial'],
  928: ['R', 'Informado código de benefício fiscal para CST sem benefício fiscal [nItem: nnn]'],
  929: ['R', 'Informado CST de diferimento sem as informações de diferimento [nItem: nnn]'],
  930: ['R', 'CST com benefício fiscal e não informado o código de benefício fiscal [nItem: nnn]'],
  931: ['R', 'CST não corresponde ao tipo de código de benefício fiscal [nItem: nnn]'],
  932: [
    'R',
    'Informada modalidade de determinação da BC da ST como MVA e não informado o campo pMVAST [nItem: nnn]'
  ],
  933: [
    'R',
    'Informada modalidade de determinação da BC da ST diferente de MVA e informado o campo pMVAST [nItem: nnn]'
  ],
  934: ['R', 'Não informado valor do ICMS desonerado ou o Motivo de desoneração [nItem: nnn]'],
  935: [
    'R',
    'Valor total da Base de Cálculo superior ao valor limite estabelecido [Valor Limite: R$ XXX.XXX,XX] (valor definido pela UF)'
  ],
  936: ['R', 'Razão Social do emitente diverge do informado no cadastro da SEFAZ'],
  938: ['R', 'Não informada BCST, pST e ICMSST retido na operação anterior [nItem: 999]'],
  939: ['R', 'Pedido de Cancelamento para NF-e com evento de Averbação para Exportação'],
  940: ['R', 'Pedido de Cancelamento para NF-e com evento Financeiro'],
  941: ['R', 'Número do Regime especial inválido'],
  942: ['R', 'IE do local de retirada não cadastrada'],
  943: ['R', 'IE do local de retirada não vinculada ao CNPJ'],
  944: ['R', 'IE do local de retirada não vinculada ao CPF'],
  945: ['R', 'IE do local de entrega não cadastrada'],
  946: ['R', 'Informado código de benefício fiscal incorreto ou inexistente na UF [nItem: nnn]'],
  947: ['R', 'IE do local de entrega não vinculada ao CNPJ'],
  948: ['R', 'IE do local de entrega não vinculada ao CPF'],
  949: ['R', 'NFC-e sem preenchimento das Informações Adicionais de Interesse do Fisco'],
  950: [
    'R',
    'Informações Adicionais de Interesse do Fisco abaixo do tamanho mínimo exigido pela UF'
  ],
  951: [
    'R',
    'Chave de Acesso referenciada com código numérico zerado não permitida para finalidade diferente de normal. [nOcor:nnn]'
  ],
  952: ['R', 'Chave de Acesso referenciada com a mesma Chave Natural da'],
  953: ['R', 'Informado ECF referenciado para CFOP 5.929 em UF que não permite essa referência'],
  954: ['R', 'Chave de Acesso referenciada não permitida para esta operação[nOcor:nnn]'],
  955: ['R', 'Chave de Acesso referenciada com código numérico não zerado [nOcor:nnn]'],
  956: [
    'R',
    'Chave de Acesso referenciada com código numérico zerado não permitida na UF [nOcor:nnn]'
  ],
  957: ['R', 'Tipo de emissão incompatível com o Processo de Emissão'],
  958: [
    'R',
    'Somatório dos percentuais originários para a UF do combustível diverge de 100. [nItem:999]'
  ],
  959: [
    'R',
    'NF-e não pode ter preenchimento de Grupo de Tributação do ICMS monofásica sobre combustíveis. [nItem:999]'
  ],
  960: [
    'R',
    'Obrigatório o preenchimento de Grupo de Tributação do ICMS monofásica sobre combustíveis. [nItem: 999]'
  ],
  961: [
    'R',
    'Alíquota adrem do imposto difere do definido na legislação para o produto. [nItem:999]'
  ],
  962: ['R', 'Valor do ICMS próprio difere do calculado. [nItem:999]'],
  963: [
    'R',
    'Alíquota adrem do imposto com retenção difere do definido na legislação para o produto. [nItem:999]'
  ],
  964: ['R', 'Valor do ICMS com retenção difere do calculado. [nItem:999]'],
  965: [
    'R',
    'Alíquota adrem do imposto retido anteriormente difere do definido na legislação para o produto. [nItem:999]'
  ],
  966: ['R', 'Obrigatório o preenchimento da origem da mercadoria [nItem: 999]'],
  967: ['R', 'Total do ICMS monofásico próprio difere do somatório dos itens'],
  968: ['R', 'Total do ICMS monofásico sujeito a retenção difere do somatório dos itens'],
  969: ['R', 'Total do ICMS monofásico retido anteriormente difere do somatório dos itens'],
  970: ['R', 'Código de País inexistente [local de retirada/entrega]'],
  971: ['R', 'IE inválida [local de retirada/entrega]'],
  972: ['R', 'Obrigatória as informações do responsável técnico'],
  973: ['R', 'CNPJ do responsável técnico inválido'],
  974: ['R', 'CNPJ do responsável técnico diverge do cadastrado'],
  975: ['R', 'Obrigatória a informação do identificador do CSRT e do Hash do CSRT'],
  976: ['R', 'Identificador do CSRT não cadastrado na SEFAZ'],
  977: ['R', 'Identificador do CSRT revogado'],
  978: ['R', 'Hash do CSRT diverge do calculado'],
  998: ['R', 'Serviço Desativado'],
  999: [
    'R',
    'Erro não catalogado (informar a mensagem de erro capturado no tratamento da exceção)'
  ],
  1000: ['R', 'Município do fato gerador do IBS informado indevidamente'],
  1001: ['R', 'NF-e com finalidade de débito ou crédito somente para IBS/CBS'],
  1002: ['R', 'NF-e sem informação de ICMS / ISSQN'],
  1003: ['R', 'NF-e de crédito faz referência a documento fiscal diferente de NF-e modelo 55'],
  1004: ['R', 'Valor total da NF-e com IBS / CBS / IS (vNFTot) não informado'],
  1005: [
    'R',
    'Operação presencial fora do estabelecimento sem informação do município do fato gerador do IBS'
  ],
  1006: ['R', 'NFCe com grupo de compra governamental'],
  1007: [
    'R',
    'CST do IBS/CBS informado não permite informação de redução de alíquota municipal [nItem: 999]'
  ],
  1008: ['R', 'Nota de compra governamental e alíquota dos outros entes informada incorretamente'],
  1009: ['R', 'Não informado tipo de nota de débito'],
  1010: [
    'R',
    'NF-e com referenciamento de documento a nível de nota e a nível de item [nItem: 999]'
  ],
  1011: [
    'R',
    'Não é permitido uso do Imposto Seletivo para esta classificação da operação [nItem: 999]'
  ],
  1012: [
    'R',
    'É exigido o uso do Imposto Seletivo para esta classificação da operação [nItem: 999]'
  ],
  1013: [
    'R',
    'É exigido o uso do Imposto Seletivo para esta classificação da operação para este NCM [nItem: 999]'
  ],
  1014: ['R', 'CST do Imposto Seletivo informado inexistente [nItem: 999]'],
  1015: ['R', 'Classificação Tributária do Imposto Seletivo informada inexistente [nItem: 999]'],
  1016: [
    'R',
    'CST do Imposto Seletivo obriga informação de alíquota de Imposto Seletivo [nItem: 999]'
  ],
  1017: ['R', 'Obrigatório informação de alíquota específica de Imposto Seletivo [nItem: 999]'],
  1018: [
    'R',
    'Unidade tributável (uTrib) e Quantidade tributável (qTrib) do imposto seletivo não informados [nItem: 999]'
  ],
  1019: ['R', 'Valor do Imposto Seletivo difere do calculado [nItem: 999]'],
  1020: ['R', 'CST do IBS/CBS informado inexistente [nItem: 999]'],
  1021: ['R', 'Grupo gIBSCBS informado indevidamente [nItem: 999]'],
  1022: ['R', 'Grupo gIBSCBS não informado [nItem: 999]'],
  1023: ['R', 'Classificação Tributária do IBS/CBS informada inexistente [nItem: 999]'],
  1024: [
    'R',
    'Classificação Tributária do IBS e da CBS incompatível com o CST informado [nItem: 999]'
  ],
  1025: ['R', 'cClassTrib do IBS/CBS não permitido neste modelo de DFe [nItem: 999]'],
  1026: ['R', 'Alíquota do IBS da UF inválida [nItem: 999]'],
  1027: ['R', 'NF referenciada informada indevidamente'],
  1028: [
    'R',
    'CST do IBS/CBS informado não permite informação de redução de alíquota da CBS [nItem: 999]'
  ],
  1029: [
    'R',
    'CST do IBS/CBS informado não permite informação de diferimento Estadual [nItem: 999]'
  ],
  1030: ['R', 'CST do IBS/CBS informado obriga informação de diferimento Estadual [nItem: 999]'],
  1031: ['R', 'Valor do Diferimento da UF difere do calculado [nItem: 999]'],
  1032: [
    'R',
    'CST do IBS/CBS informado não permite informação de redução de alíquota Estadual [nItem: 999]'
  ],
  1033: ['R', 'Não informado o grupo de redução de alíquota Estadual [nItem: 999]'],
  1034: [
    'R',
    'Percentual de redução de alíquota da UF não é válido para este cClassTrib [nItem: 999]'
  ],
  1035: ['R', 'Valor da Alíquota Efetiva do IBS da UF calculado incorretamente [nItem: 999]'],
  1036: ['R', 'Alíquota do IBS do Município inválida [nItem: 999]'],
  1037: ['R', 'Alíquota da CBS inválida [nItem: 999]'],
  1038: ['R', 'DFeReferenciado não informado [nItem: 999]'],
  1039: ['R', 'nItem do DFeReferenciado informado indevidamente [nItem: 999]'],
  1040: ['R', 'Valor do Tributo Regular da UF difere do calculado [nItem: 999]'],
  1041: ['R', 'Valor do IBS da UF difere do calculado [nItem: 999]'],
  1042: ['R', 'NF-e com referenciamento a nível de item informado indevidamente [nItem: 999]'],
  1043: [
    'R',
    'Índice de mistura do Biocombustível inferior ao obrigatório para esta Classificação Tributária do IBS e CBS [nItem: 999]'
  ],
  1044: ['R', 'CST do IBS/CBS informado obriga informação de diferimento Municipal [nItem: 999]'],
  1045: ['R', 'Valor do Diferimento do Município difere do calculado [nItem: 999]'],
  1046: [
    'R',
    'Percentual de redução de alíquota do Município não é válido para este cClassTrib [nItem: 999]'
  ],
  1047: [
    'R',
    'Valor da Alíquota Efetiva do IBS do Município calculado incorretamente [nItem: 999]'
  ],
  1048: ['R', 'nItem do DFeReferenciado não informado [nItem: 999]'],
  1049: ['R', 'Não é permitido o uso de Crédito Presumido na NFC-e modelo 65 [nItem: 999]'],
  1050: ['R', 'Crédito Presumido para a CBS informado indevidamente [nItem: 999]'],
  1051: ['R', 'Valor do Tributo Regular do Município difere do calculado [nItem: 999]'],
  1052: ['R', 'Valor do IBS Municipal difere do calculado [nItem: 999]'],
  1053: ['R', 'Crédito Presumido para o IBS informado indevidamente [nItem: 999]'],
  1054: ['R', 'Crédito Presumido para o IBS não informado [nItem: 999]'],
  1055: ['R', 'Código de Crédito Presumido (cCredPres) da Operação inexistente [nItem: 999]'],
  1056: [
    'R',
    'Valor do Crédito Presumido em condição suspensiva do IBS informado indevidamente [nItem: 999]'
  ],
  1058: ['R', 'Crédito Presumido para a CBS não informado [nItem: 999]'],
  1059: [
    'R',
    'Índice de mistura do Biocombustível superior ao obrigatório para esta Classificação Tributária do IBS e CBS [nItem: 999]'
  ],
  1060: ['R', 'Valor do Crédito Presumido da CBS informado indevidamente [nItem: 999]'],
  1061: ['R', 'CST do IBS/CBS informado obriga informação de diferimento da CBS [nItem: 999]'],
  1062: ['R', 'Valor do Diferimento da CBS difere do calculado [nItem: 999]'],
  1063: [
    'R',
    'Percentual de redução de alíquota da CBS não é válido para este cClassTrib [nItem: 999]'
  ],
  1064: ['R', 'Valor da Alíquota Efetiva da CBS calculado incorretamente [nItem: 999]'],
  1065: [
    'R',
    'Classificação Tributária do IBS e da CBS informada obriga informação da tributação regular [nItem: 999]'
  ],
  1066: [
    'R',
    'CST do IBS e da CBS informado no grupo de tributação regular inexistente [nItem: 999]'
  ],
  1067: [
    'R',
    'Classificação Tributária do IBS e da CBS informada no grupo de tributação regular inexistente [nItem: 999]'
  ],
  1068: ['R', 'Valor do Tributo Regular da CBS difere do calculado [nItem: 999]'],
  1069: ['R', 'Valor da CBS difere do calculado [nItem: 999]'],
  1070: ['R', 'Valor do IBS monofásico difere do calculado [nItem: 999]'],
  1071: ['R', 'Valor da CBS monofásico difere do calculado [nItem: 999]'],
  1072: ['R', 'DFe/Item referenciado em duplicidade [nItem: 999]'],
  1073: ['R', 'Total de IS informado indevidamente'],
  1074: ['R', 'Não informado o grupo de redução de alíquota Municipal [nItem: 999]'],
  1075: ['R', 'Total do Imposto Seletivo difere da soma dos itens'],
  1076: ['R', 'Total da BC do IBS e da CBS difere da soma dos itens'],
  1077: ['R', 'Total de Diferimento do IBS UF difere da soma dos itens'],
  1078: ['R', 'Total Devolvido do IBS UF difere da soma dos itens'],
  1079: ['R', 'Não informado o grupo de redução de alíquota da CBS [nItem: 999]'],
  1080: ['R', 'Total de IBS UF difere da soma dos itens'],
  1081: ['R', 'Total de Diferimento do IBS Municipal difere da soma dos itens'],
  1082: ['R', 'Total Devolvido do IBS Municipal difere da soma dos itens'],
  1083: [
    'R',
    'CST do IBS/CBS informado não permite informação de diferimento Municipal [nItem: 999]'
  ],
  1084: ['R', 'Total de IBS Municipal difere da soma dos itens'],
  1085: ['R', 'Total do IBS difere da soma do vIBS dos itens'],
  1086: ['R', 'Total de Crédito Presumido do IBS UF difere da soma dos itens'],
  1087: ['R', 'Total de Crédito Presumido da CBS difere da soma dos itens'],
  1088: ['R', 'Total de Diferimento da CBS difere da soma dos itens'],
  1089: ['R', 'Total Devolvido da CBS difere da soma dos itens'],
  1090: ['R', 'CST do IBS/CBS informado não permite informação de diferimento da CBS [nItem: 999]'],
  1091: ['R', 'Total de CBS difere da soma dos itens'],
  1092: ['R', 'Total do IBS monofásico difere da soma dos itens'],
  1093: ['R', 'Total da CBS monofásica difere da soma dos itens'],
  1094: ['R', 'Total da NFe difere da soma do total dos itens da Nota'],
  1095: ['R', 'Chave de acesso referenciada deve existir e não estar cancelada [nRef: xxx]'],
  1099: [
    'R',
    'Não é permitido o uso do código indicador do local da operação de fornecimento na NFC-e modelo 65'
  ],
  1102: [
    'R',
    'Código indicador do local de operação de fornecimento não permitido neste modelo de DFe'
  ],
  1103: [
    'R',
    'Valor da Base de cálculo do Imposto Seletivo difere do somatório dos valores que a compõem [nItem: 999]'
  ],
  1105: [
    'R',
    'Valor total do Item (vItem) difere do somatório dos valores que o compõem [nItem: 999]'
  ],
  1106: ['R', 'Não informado grupo de combustível para cClassTrib de Combustível [nItem: 999]'],
  1107: ['R', 'Valor do Crédito Presumido do IBS não pode ser superior a vProd [nItem: 999]'],
  1108: [
    'R',
    'Não informada a Tributação Monofásica Retida Anteriormente do IBS Ad Rem [nItem: 999]'
  ],
  1109: [
    'R',
    'Informada indevidamente a Tributação Monofásica Retida Anteriormente do IBS Ad Rem [nItem: 999]'
  ],
  1110: ['R', 'Local de Retirada não informado'],
  1111: ['R', 'Grupo de Devolução do IBS da UF informado indevidamente [nItem: 999]'],
  1112: ['R', 'Grupo de Devolução do IBS do Município informado indevidamente [nItem: 999]'],
  1113: ['R', 'Autor do Evento de Cancelamento diverge do Autor do Evento a ser cancelado'],
  1114: [
    'R',
    'Classificação Tributária do IBS e da CBS informada não permite informação da tributação regular [nItem: 999]'
  ],
  1115: ['R', 'Grupo IBSCBS não informado [nItem: 999]'],
  1116: ['R', 'Grupo gIBSCBSMono não informado [nItem: 999]'],
  1117: ['R', 'Total de IS não informado'],
  1118: ['R', 'Total de IBS e CBS informado indevidamente'],
  1119: ['R', 'Total de IBS e CBS não informado'],
  1120: ['R', 'Total do IBS monofásico sujeito a retenção difere da soma dos itens'],
  1121: ['R', 'Total da CBS monofásica sujeita a retenção difere da soma dos itens'],
  1122: ['R', 'Total do IBS monofásico retido anteriormente difere da soma dos itens'],
  1123: ['R', 'Total da CBS monofásica retida anteriormente difere da soma dos itens'],
  1124: ['R', 'Valor do Crédito Presumido da CBS não pode ser superior a vProd [nItem: 999]'],
  1125: [
    'R',
    'Não informada a Tributação Monofásica Padrão de Combustível do IBS Ad Rem [nItem: 999]'
  ],
  1126: [
    'R',
    'Informada indevidamente a Tributação Monofásica Padrão de Combustível do IBS Ad Rem [nItem: 999]'
  ],
  1127: [
    'R',
    'Não informada a Tributação Monofásica de Combustível com Retenção do IBS Ad Rem [nItem: 999]'
  ],
  1128: [
    'R',
    'Informada indevidamente a Tributação Monofásica de Combustível com Retenção do IBS Ad Rem [nItem: 999]'
  ],
  1129: [
    'R',
    'Valor do IBS ou da CBS deve ser maior que zero na transferência de crédito. [nItem: 999]'
  ],
  1130: ['R', 'Mais de um documento fiscal referenciado [nItem: 999]'],
  1131: ['R', 'Grupo de transferência de crédito incompatível com o CST [nItem: 999]'],
  1132: ['R', 'Grupo de transferência de crédito não informado [nItem: 999]'],
  1133: [
    'R',
    'Finalidade de Emissão da Nota Fiscal incompatível com o Grupo de Transferência de Crédito [nItem: 999]'
  ],
  1134: [
    'R',
    'CST do IBS/CBS informado não permite informação do grupo para apropriação de crédito presumido de IBS sobre o saldo devedor na ZFM [nItem: 999]'
  ],
  1135: [
    'R',
    'CST do IBS/CBS informado exige a informação do grupo para apropriação de crédito presumido de IBS sobre o saldo devedor na ZFM [nItem: 999]'
  ],
  1136: [
    'R',
    'Não é possível repetir o Tipo de Classificação para o cálculo do crédito presumido na ZFM neste DFe [nItem: 999]'
  ],
  1137: ['R', 'Valor total do Item (vItem) não informado [nItem: 999]'],
  1138: ['R', 'Não é permitido o uso de Crédito Presumido ZFM na NFC-e modelo 65 [nItem: 999]'],
  1139: ['R', 'Tipo de nota de débito informado indevidamente'],
  1140: [
    'R',
    'NF-e de recebimento de pagamento do ente governamental sem nota de fornecimento referenciada'
  ],
  1141: [
    'R',
    'Grupo de informações da composição do valor do IBS e da CBS em compras governamentais não informado [nItem: 999]'
  ],
  1142: ['R', 'Soma dos valores de IBS e CBS em compras governamentais divergente [nItem: 999]'],
  1143: [
    'R',
    'NF-e referenciada de pagamento antecipado deve ser do tipo débito, pagamento antecipado [nOcor:nnn]'
  ],
  1144: [
    'R',
    'Grupo de informações da composição do valor do IBS e da CBS em compras governamentais informado indevidamente [nItem: 999]'
  ],
  1145: ['R', 'Tipo de nota de crédito só pode ser usado a partir de janeiro/2029'],
  1146: ['R', 'Nota Fiscal de Antecipação de Pagamento referenciada indevidamente [nItem: 999]'],
  1147: ['R', 'NF-e referenciada de pagamento antecipado inexistente ou cancelada [nOcor:nnn]'],
  1148: [
    'R',
    'Não informado o grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório da CBS Monofásica Ad Rem [nItem: 999]'
  ],
  1149: [
    'R',
    'Informado indevidamente o grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório da CBS Monofásica Ad Rem [nItem: 999]'
  ],
  1150: ['R', 'Valor do IBS do Item (vIBS) difere do calculado [nItem: 999]'],
  1151: ['R', 'Grupo gIBSCBSMono informado indevidamente [nItem: 999]'],
  1152: ['R', 'Tipo de Operação incompatível com NF-e de Crédito do tipo Retorno'],
  1153: ['R', 'NFC-e com data de previsão de entrega'],
  1154: ['R', 'Data de previsão de entrega posterior ao permitido'],
  1155: ['R', 'Data de previsão de entrega anterior ao permitido'],
  1156: ['R', 'Data de previsão de entrega não permitida para a finalidade de emissão informada'],
  1157: ['R', 'Data de previsão de entrega não permitida para a modalidade de frete informada'],
  1158: [
    'R',
    'Tipo de Nota de Crédito não permite o grupo para apropriação de crédito presumido de IBS sobre o saldo devedor na ZFM [nItem: 999]'
  ],
  1159: [
    'R',
    'Tipo de Nota de Crédito exige o grupo para apropriação de crédito presumido de IBS sobre o saldo devedor na ZFM [nItem: 999]'
  ],
  1160: [
    'R',
    'Ano e mês referência do período de apuração superior ao ano e mês atual [nItem: 999]'
  ],
  1161: ['R', 'Tipo de Operação incompatível com NF-e de Crédito'],
  1162: ['R', 'Tipo de Operação incompatível com NF-e de Débito'],
  1163: ['R', 'Tipo de nota de crédito informado indevidamente'],
  1164: ['R', 'Não informado tipo de nota de crédito'],
  1165: [
    'R',
    'Não é permitido informar a classificação para subapuração do IBS na ZFM na NFC-e modelo 65 [nItem: 999]'
  ],
  1166: ['R', 'Classificação para subapuração do IBS na ZFM informado indevidamente. [nItem: 999]'],
  1167: ['R', 'Classificação para subapuração do IBS na ZFM não informada [nItem: 999]'],
  1168: [
    'R',
    'Tipo de Nota de Débito ou Crédito incompatível com o Grupo de Transferência de Crédito [nItem: 999]'
  ],
  1169: ['R', 'Grupo de Ajuste de Competência informado indevidamente [nItem: 999]'],
  1170: ['R', 'Grupo de Ajuste de Competência não informado [nItem: 999]'],
  1171: [
    'R',
    'Valor do IBS ou da CBS deve ser maior que zero no ajuste de competência [nItem: 999]'
  ],
  1172: ['R', 'Grupo de Estorno de Crédito informado indevidamente [nItem: 999]'],
  1173: ['R', 'Grupo de Estorno de Crédito não informado [nItem: 999]'],
  1174: ['R', 'Valor do IBS ou da CBS deve ser maior que zero no estorno de crédito [nItem: 999]'],
  1175: ['R', 'Grupo de Crédito Presumido na Operação informado indevidamente [nItem: 999]'],
  1176: ['R', 'Total do IBS estornado difere da soma dos itens'],
  1177: ['R', 'Total da CBS estornada difere da soma dos itens'],
  1178: [
    'R',
    'Órgão do Autor do Evento de Cancelamento diverge do órgão do Autor do Evento a ser cancelado'
  ],
  1179: [
    'R',
    'CFOP inválido para Nota Fiscal de devolução ou de retorno de mercadoria emitida por MEI [nItem: 999]'
  ],
  1180: ['R', 'CNPJ do PAA inválido'],
  1181: ['R', 'Provedor de Assinatura e Autorização'],
  1182: ['R', 'Emitente não associado ao PAA'],
  1183: ['R', 'Emissão por PAA deve ser assinada'],
  1184: ['R', 'Emissão por PAA com Assinatura'],
  1185: ['R', 'Município do Emitente não pertence à área incentivada - CBS'],
  1186: ['R', 'Inscrição do emitente na Suframa com dígito verificador inválido'],
  1187: ['R', 'Grupo de Devolução da CBS informado indevidamente [nItem: 999]'],
  1188: ['R', 'Percentual de devolução da CBS não informado [nItem: 999]'],
  1189: ['R', 'Valor da CBS devolvida difere do calculado [nItem: 999]'],
  1190: ['R', 'Inscrição do emitente na Suframa não informado'],
  1191: [
    'R',
    'Grupo de operações em áreas incentivadas (ALC/ZFM) - CBS (alíquota zero) não permitido [nItem: 999]'
  ],
  1192: ['R', 'Número do processo na Suframa não informado [nItem: 999]'],
  1193: ['R', 'Emitente das NFe Referenciadas deve ser o mesmo em todos os itens [nItem: 999]'],
  1194: ['R', 'Destinatário da NF-e deve ser igual ao Emitente da NF referenciada [nItem: 999]'],
  1195: [
    'R',
    'Referenciado indevidamente DFe anterior em operação com ente governamental na operação de fornecimento com pagamento posterior'
  ],
  1196: [
    'R',
    'Não referenciado DFe anterior em operação com ente governamental na operação de recebimento do pagamento com fornecimento já realizado'
  ],
  1197: [
    'R',
    'Referenciado mais de um DFe anterior em operação com ente governamental na operação de recebimento do pagamento com fornecimento já realizado'
  ],
  1198: [
    'R',
    'Não referenciado DFe anterior em operação com ente governamental na operação de fornecimento com pagamento já realizado'
  ],
  1199: [
    'R',
    'Referenciado indevidamente DFe anterior em operação com ente governamental na operação de recebimento do pagamento com fornecimento posterior'
  ],
  1200: ['R', 'cClassTrib incompatível com o tipo de Nota de Débito [nItem: 999]'],
  1201: ['R', 'cClassTrib incompatível com o tipo de Nota de Crédito [nItem: 999]'],
  1202: [
    'R',
    'cClassTrib incompatível com a finalidade da nota ou com o tipo de Nota de Débito ou Crédito [nItem: 999]'
  ],
  1203: [
    'R',
    'DFe referenciado em operação com ente governamental com tamanho inválido [nOcor:nnn]'
  ],
  1204: [
    'R',
    'DFe referenciado em operação com ente governamental com Dígito Verificador inválido [nOcor:nnn]'
  ],
  1205: ['R', 'DFe referenciado em operação com ente governamental com UF inválida [nOcor:nnn]'],
  1206: ['R', 'DFe referenciado em operação com ente governamental com Ano inválido [nOcor:nnn]'],
  1207: ['R', 'DFe referenciado em operação com ente governamental com Mês inválido [nOcor:nnn]'],
  1208: [
    'R',
    'DFe referenciado em operação com ente governamental com CNPJ/CPF inválido [nOcor:nnn]'
  ],
  1209: [
    'R',
    'DFe referenciado em operação com ente governamental com Modelo inválido [nOcor:nnn]'
  ],
  1210: [
    'R',
    'DFe referenciado em operação com ente governamental com Número inválido [nOcor:nnn]'
  ],
  1211: ['R', 'DFe referenciado em operação com ente governamental em duplicidade [nOcor:nnn]'],
  1212: ['R', 'DFe referenciado em operação com ente governamental com a mesma Chave de Acesso da'],
  1213: [
    'R',
    'DFe referenciado em operação com ente governamental com tipo de emissão inválido [nOcor:nnn]'
  ],
  1214: [
    'R',
    'DFe referenciado em operação com ente governamental deve existir e não estar cancelada [nOcor:nnn]'
  ],
  1215: [
    'R',
    'DFe referenciado em operação com ente governamental deve possuir o mesmo CNPJ base ou CPF do emitente do documento [nOcor:nnn]'
  ],
  1216: [
    'R',
    'DFe referenciado em operação com ente governamental deve ser de fornecimento com pagamento posterior [nOcor:nnn]'
  ],
  1217: [
    'R',
    'DFe referenciado em operação com ente governamental deve ser de recebimento do pagamento com fornecimento posterior [nOcor:nnn]'
  ],
  1218: [
    'R',
    'Valor da CBS para operação fora de áreas ou regimes incentivado difere do calculado [nItem: 999]'
  ],
  1219: ['R', 'Tributação Monofásica Ad Rem do IBS informada indevidamente [nItem: 999]'],
  1220: ['R', 'Não informada Tributação Monofásica Ad Rem do IBS [nItem: 999]'],
  1221: ['R', 'Valor do IBS Monofásico Padrão Ad Rem difere do calculado [nItem: 999]'],
  1222: ['R', 'Valor do IBS Monofásico Ad Rem com Retenção difere do calculado [nItem: 999]'],
  1223: [
    'R',
    'Valor do IBS Monofásico Ad Rem retido anteriormente difere do calculado [nItem: 999]'
  ],
  1224: [
    'R',
    'Não informado o grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório do IBS Monofásico Ad Rem [nItem: 999]'
  ],
  1225: [
    'R',
    'Informado indevidamente o grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório do IBS Monofásico Ad Rem [nItem: 999]'
  ],
  1226: [
    'R',
    'Quantidade de Biocombustível (EAC) a recolher ou a ressarcir do IBS Monofásico Ad Rem difere do calculado [nItem: 999]'
  ],
  1227: [
    'R',
    'Valor do IBS Monofásico Ad Rem correspondente a diferença em relação ao pBioObrigatorio difere do calculado [nItem: 999]'
  ],
  1228: ['R', 'Tributação Monofásica Ad Valorem do IBS informada indevidamente [nItem: 999]'],
  1229: ['R', 'Não informada Tributação Monofásica Ad Valorem do IBS [nItem: 999]'],
  1230: [
    'R',
    'Não informada a Tributação Monofásica Padrão de Combustível do IBS Ad Valorem [nItem: 999]'
  ],
  1231: [
    'R',
    'Informada indevidamente a Tributação Monofásica Padrão de Combustível do IBS Ad Valorem [nItem: 999]'
  ],
  1232: [
    'R',
    'Valor do IBS Monofásico Padrão Ad Valorem Estadual difere do calculado [nItem: 999]'
  ],
  1233: [
    'R',
    'Valor do IBS Monofásico Padrão Ad Valorem Municipal difere do calculado [nItem: 999]'
  ],
  1234: ['R', 'Valor do IBS Monofásico Padrão Ad Valorem difere do calculado [nItem: 999]'],
  1235: [
    'R',
    'Não informada a Tributação Monofásica de Combustível com Retenção do IBS Ad Valorem [nItem: 999]'
  ],
  1236: [
    'R',
    'Informada indevidamente a Tributação Monofásica de Combustível com Retenção do IBS Ad Valorem [nItem: 999]'
  ],
  1237: ['R', 'Valor do IBS Monofásico Ad Valorem com Retenção difere do calculado [nItem: 999]'],
  1238: [
    'R',
    'Não informada a Tributação Monofásica Retida Anteriormente do IBS Ad Valorem [nItem: 999]'
  ],
  1239: [
    'R',
    'Informada indevidamente a Tributação Monofásica Retida Anteriormente do IBS Ad Valorem [nItem: 999]'
  ],
  1240: [
    'R',
    'Valor do IBS Monofásico Ad Valorem retido anteriormente difere do calculado [nItem: 999]'
  ],
  1241: [
    'R',
    'Não informado o grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório do IBS Monofásico Ad Valorem [nItem: 999]'
  ],
  1242: [
    'R',
    'Informado indevidamente o grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório do IBS Monofásico Ad Valorem [nItem: 999]'
  ],
  1243: [
    'R',
    'Quantidade de Biocombustível (EAC) a recolher ou a ressarcir do IBS Monofásico Ad Valorem difere do calculado [nItem: 999]'
  ],
  1244: [
    'R',
    'Valor do IBS Monofásico Ad Valorem correspondente a diferença em relação ao pBioObrigatorio difere do calculado [nItem: 999]'
  ],
  1245: ['R', 'Tributação Monofásica Ad Rem da CBS informada indevidamente [nItem: 999]'],
  1246: ['R', 'Não informada Tributação Monofásica Ad Rem da CBS [nItem: 999]'],
  1247: [
    'R',
    'Não informada a Tributação Monofásica Padrão de Combustível da CBS Ad Rem [nItem: 999]'
  ],
  1248: [
    'R',
    'Informada indevidamente a Tributação Monofásica Padrão de Combustível da CBS Ad Rem [nItem: 999]'
  ],
  1249: ['R', 'Valor da CBS Monofásica Padrão Ad Rem difere do calculado [nItem: 999]'],
  1250: [
    'R',
    'Não informada a Tributação Monofásica de Combustível com Retenção da CBS Ad Rem [nItem: 999]'
  ],
  1251: [
    'R',
    'Informada indevidamente a Tributação Monofásica de Combustível com Retenção da CBS Ad Rem [nItem: 999]'
  ],
  1252: ['R', 'Valor da CBS Monofásica Ad Rem com Retenção difere do calculado [nItem: 999]'],
  1253: [
    'R',
    'Não informada a Tributação Monofásica Retida Anteriormente da CBS Ad Rem [nItem: 999]'
  ],
  1254: [
    'R',
    'Informada indevidamente a Tributação Monofásica Retida Anteriormente da CBS Ad Rem [nItem: 999]'
  ],
  1255: [
    'R',
    'Valor da CBS Monofásica Ad Rem retido anteriormente difere do calculado [nItem: 999]'
  ],
  1256: [
    'R',
    'Quantidade de Biocombustível (EAC) a recolher ou a ressarcir da CBS Monofásica Ad Rem difere do calculado [nItem: 999]'
  ],
  1257: [
    'R',
    'Valor da CBS Monofásica Ad Rem correspondente a diferença em relação ao pBioObrigatorio difere do calculado [nItem: 999]'
  ],
  1258: ['R', 'Tributação Monofásica Ad Valorem da CBS informada indevidamente [nItem: 999]'],
  1259: ['R', 'Não informada Tributação Monofásica Ad Valorem da CBS [nItem: 999]'],
  1260: [
    'R',
    'Não informada a Tributação Monofásica Padrão de Combustível da CBS Ad Valorem [nItem: 999]'
  ],
  1261: [
    'R',
    'Informada indevidamente a Tributação Monofásica Padrão de Combustível da CBS Ad Valorem [nItem: 999]'
  ],
  1262: ['R', 'Valor da CBS Monofásica Padrão Ad Valorem difere do calculado [nItem: 999]'],
  1263: [
    'R',
    'Não informada a Tributação Monofásica de Combustível com Retenção da CBS Ad Valorem [nItem: 999]'
  ],
  1264: [
    'R',
    'Informada indevidamente a Tributação Monofásica de Combustível com Retenção da CBS Ad Valorem [nItem: 999]'
  ],
  1265: ['R', 'Valor da CBS Monofásica Ad Valorem com Retenção difere do calculado [nItem: 999]'],
  1266: [
    'R',
    'Não informada a Tributação Monofásica Retida Anteriormente da CBS Ad Valorem [nItem: 999]'
  ],
  1267: [
    'R',
    'Informada indevidamente a Tributação Monofásica Retida Anteriormente da CBS Ad Valorem [nItem: 999]'
  ],
  1268: [
    'R',
    'Valor da CBS Monofásica Ad Valorem retido anteriormente difere do calculado [nItem: 999]'
  ],
  1269: [
    'R',
    'Não informado o grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório da CBS Monofásica Ad Valorem [nItem: 999]'
  ],
  1270: [
    'R',
    'Informado indevidamente o grupo de informações sobre mistura de EAC com gasolina A em percentual inferior ou superior ao obrigatório da CBS Monofásica Ad Valorem [nItem: 999]'
  ],
  1271: [
    'R',
    'Quantidade de Biocombustível (EAC) a recolher ou a ressarcir da CBS Monofásica Ad Valorem difere do calculado [nItem: 999]'
  ],
  1272: [
    'R',
    'Valor da CBS Monofásica Ad Valorem correspondente a diferença em relação ao pBioObrigatorio difere do calculado [nItem: 999]'
  ],
  1273: ['R', 'Meio de pagamento inválido [nPag: 999]'],
  1274: ['R', 'CNPJ do recebedor do pagamento inválido [nPag: 999]'],
  1275: ['R', 'Grupo de totais do IBS e da CBS para o Simples Nacional não informado'],
  1276: ['R', 'Grupo de totais do IBS e da CBS para o Simples Nacional informado indevidamente'],
  1277: ['R', 'Total do IBS para o Simples Nacional difere da soma dos itens'],
  1278: ['R', 'Valor Líquido do Produto não informado [nItem: 999]'],
  1279: ['R', 'Valor Líquido do Produto difere do calculado [nItem: 999]'],
  1280: [
    'R',
    'Grupo do ICMS Previsto no Pagamento Antecipado informado indevidamente [nItem: 999]'
  ],
  1281: ['R', 'Grupo do ICMS Previsto no Pagamento Antecipado não informado [nItem: 999]'],
  1282: ['R', 'Total Líquido não informado'],
  1283: ['R', 'Total Líquido difere do somatório dos itens'],
  1289: ['R', 'Tipo de nota de débito bloqueado'],
  1290: ['R', 'Grupo de notas de antecipação de pagamento do cabeçalho informado indevidamente'],
  1291: ['R', 'CPF adicional do Emitente informado indevidamente'],
  1292: ['R', 'CPF adicional do Emitente inválido'],
  1293: ['R', 'CNPJ adicional do Emitente informado indevidamente'],
  1294: ['R', 'CNPJ adicional do Emitente inválido'],
  1295: [
    'R',
    'Não é permitido o uso do Grupo de informações de Contranota de Produtor Rural na NFC-e modelo 65'
  ],
  1296: ['R', 'Grupo de informações de Contranota de Produtor Rural informado indevidamente'],
  1297: [
    'R',
    'Indicador do tipo de operação da contranota de produtor rural exige Nota Fiscal referenciada de saída'
  ],
  1298: [
    'R',
    'CNPJ Base ou CPF do Emitente da NF-e Referenciada difere do CNPJ Base ou CPF do Destinatário da NF-e atual'
  ],
  1299: ['R', 'CPF adicional do Destinatário informado indevidamente'],
  1300: ['R', 'CPF adicional do Destinatário inválido'],
  1301: ['R', 'CNPJ adicional do Destinatário informado indevidamente'],
  1302: ['R', 'CNPJ adicional do Destinatário inválido'],
  1303: ['R', 'Número do DPI não permitido na NFC-e modelo 65 [nItem: 999]'],
  1304: ['R', 'Número do DPI inválido [nItem: 999]'],
  1305: ['R', 'Grupo do Imposto de Importação não informado [nItem: 999]'],
  1306: ['R', 'Indicador de Bem Móvel Usado não permitido na NFC-e modelo 65 [nItem: 999]'],
  1307: ['R', 'Grupo IBSCBS informado indevidamente [nItem: 999]'],
  1308: ['R', 'Grupo de Redução da Base de Cálculo informado indevidamente [nItem: 999]'],
  1309: ['R', 'Grupo de Redução da Base de Cálculo não informado [nItem: 999]'],
  1310: [
    'R',
    'Nenhum valor informado no Grupo de Redução da Base de Cálculo do IBS e CBS [nItem: 999]'
  ],
  1311: [
    'R',
    'Valor da Redução da Base de Cálculo do IBS maior que a base de cálculo do IBS [nItem: 999]'
  ],
  1312: [
    'R',
    'Valor da Redução da Base de Cálculo da CBS maior que a base de cálculo da CBS [nItem: 999]'
  ],
  1313: ['R', 'Alíquota do IBS da UF inválida na compra governamental [nItem: 999]'],
  1314: ['R', 'Alíquota do IBS do Município inválida na compra governamental [nItem: 999]'],
  1315: [
    'R',
    'Indicador de enquadramento no Artigo 408 da LC 214/25 informado indevidamente [nItem: 999]'
  ],
  1316: [
    'R',
    'Indicador de enquadramento no Artigo 408 da LC 214/25 não permitido para a finalidade de emissão informada [nItem: 999]'
  ],
  1317: [
    'R',
    'Nota de Perda em Estoque sem informação de estorno de crédito e sem informação de ICMS [nItem: 999]'
  ],
  1318: ['R', 'Data da perda não informada [nItem: 999]'],
  1319: ['R', 'Data da perda informada indevidamente [nItem: 999]'],
  1320: ['R', 'Data da perda menor que a data permitida [nItem: 999]'],
  1321: ['R', 'Data da perda maior que a data atual [nItem: 999]'],
  1322: ['R', 'cClassTrib incompatível com o cCredPres informado [nItem: 999]'],
  1323: ['R', 'cCredPres informado exige indBemMovelUsado igual a 1 [nItem: 999]'],
  1324: ['R', 'Declaração de pagamento ao fornecedor informada indevidamente [nItem: 999]'],
  1325: ['R', 'Declaração de pagamento ao fornecedor não informada [nItem: 999]'],
  1326: ['R', 'Informado mais de uma ocorrência do grupo DFeReferenciado [nItem: 999]'],
  1327: [
    'R',
    'DFeReferenciado não informado para IBS/CBS na Nota de Perda em Estoque [nItem: 999]'
  ],
  1328: ['R', 'DFe referenciado no item com a mesma Chave de Acesso do DFe atual [nItem: 999]'],
  1329: ['R', 'Chave de Acesso do DFe referenciado no item inválida [nItem: 999]'],
  1330: ['R', 'Emitente da NF-e deve ser igual ao Emitente da NF referenciada [nItem: 999]'],
  1331: [
    'R',
    'Indicador do tributo a ser estornado do DF-e referenciado informado indevidamente [nItem: 999]'
  ],
  1332: [
    'R',
    'Indicador do tributo a ser estornado do DF-e referenciado não informado [nItem: 999]'
  ],
  1333: [
    'R',
    'Indicador do tributo a ser estornado do DF-e referenciado exige grupo IBSCBS [nItem: 999]'
  ],
  1334: [
    'R',
    'Indicador do tributo a ser estornado do DF-e referenciado incompatível com o cClassTrib [nItem: 999]'
  ],
  1335: [
    'R',
    'Indicador do tributo a ser estornado do DF-e referenciado exige grupo ICMS [nItem: 999]'
  ],
  1336: [
    'R',
    'Indicador do tributo a ser estornado do DF-e referenciado incompatível com o grupo IBSCBS [nItem: 999]'
  ],
  1337: [
    'R',
    'Indicador do tributo a ser estornado do DF-e referenciado incompatível com o grupo ICMS [nItem: 999]'
  ],
  1338: [
    'R',
    'Informada Nota Fiscal de Antecipação de Pagamento no item e no cabeçalho [nItem: 999]'
  ],
  1339: [
    'R',
    'Informado mais de uma vez uma mesma chave de acesso de Antecipação de Pagamento [nItem: 999]'
  ],
  1340: ['R', 'Nota Fiscal de Antecipação de Pagamento com Chave de Acesso inválida [nItem: 999]'],
  1341: [
    'R',
    'Chave de Acesso da Nota Fiscal de Antecipação de Pagamento com modelo diferente de 55 [nItem: 999]'
  ],
  1342: [
    'R',
    'Referenciada Nota Fiscal de antecipação de pagamento com a mesma Chave de Acesso da Nota Fiscal atual [nItem: 999]'
  ],
  1343: ['R', 'DF-e Referenciado inexistente ou cancelado [nItem: 999]'],
  1344: [
    'R',
    'NF-e de devolução referencia outra NF-e de devolução ou nota de débito ou nota de crédito ou nota cancelada [nItem: 999]'
  ],
  1345: ['R', 'Grupo de informações de Contranota de Produtor Rural não informado'],
  1346: [
    'R',
    'Informado grupo de informações de Contranota de Produtor Rural para Destinatário não Produtor Rural'
  ],
  1347: ['R', 'Autor do evento incompatível com a operação'],
  1348: ['R', 'Chave de Acesso referenciada inválida [nOcor:nnn]'],
  1349: ['R', 'Nota referenciada não é de antecipação de pagamento [nOcor:nnn]'],
  1350: ['R', 'Chave de Acesso do idEvento difere da Chave de Acesso da NF-e'],
  1351: ['R', 'Tipo de Evento do idEvento não permitido'],
  1352: ['R', 'Evento informado não existe ou está cancelado'],
  1353: ['R', 'Evento incompatível com o tipo da NF-e'],
  1354: ['R', 'Evento não disponível'],
  1355: ['R', 'Ambiente de Autorização difere de Ambiente Nacional'],
  1356: ['R', 'Ambiente de Autorização difere de SVRS'],
  1357: ['R', 'Valor do IBS maior que zero em ano anterior a 2029'],
  1358: ['R', 'Valor do crédito presumido do IBS difere do calculado [nItem: 999]'],
  1359: ['R', 'Valor do crédito presumido da CBS difere do calculado [nItem: 999]'],
  1360: ['R', 'NF-e emitida há mais de 5 anos'],
  1361: ['R', 'Nota referenciada na nota de devolução/recusa não é anterior a 2027'],
  1362: ['R', 'Código IBGE da UF repetido'],
  1363: ['R', 'Código IBGE do Município repetido'],
  1364: ['R', 'Código da União repetido'],
  1365: ['R', 'A soma dos percentuais de participação deve ser 100'],
  1366: ['R', 'Código do Órgão do Autor do Evento não autorizado'],
  1367: ['R', 'CNPJ não autorizado'],
  1368: ['R', 'Código de Crédito Presumido (cCredPres) da Operação não permitido [nItem: 999]'],
  9491: ['R', 'GTIN com dígito verificador inválido'],
  9492: ['R', 'GTIN não possui prefixo 789 ou 790 (Brasil)'],
  9493: ['R', 'CNPJ/CPF do Certificado de Transmissão não é emitente de NF-e ou NFC-e'],
  9494: ['R', 'GTIN inexistente no Cadastro Centralizado de GTIN (CCG)'],
  9495: [
    'R',
    'GTIN existe no CCG com situação inválida. Solicitar ao dono da marca que entre em contato com a GS1'
  ],
  9496: [
    'R',
    'GTIN existe no CCG, mas dono da marca não autorizou a publicação das informações. Entrar em'
  ],
  9497: ['R', 'GTIN existe no CCG com NCM não cadastrado'],
  9498: ['R', 'GTIN existe no CCG com NCM inválido'],
};

/** Descrição e tipo do cStat; `undefined` para código fora da tabela. */
export function descreverCStat(cStat: string | number): CStatInfo | undefined {
  const codigo = Number(cStat);
  const item = Number.isInteger(codigo) ? CSTAT[codigo] : undefined;
  if (!item) return undefined;
  return { codigo: String(codigo), tipo: TIPOS[item[0]], mensagem: item[1] };
}

/** Tipo do cStat. Código fora da tabela: 1xx conta como sucesso; o resto, rejeição. */
export function tipoCStat(cStat: string | number): TipoCStat {
  const info = descreverCStat(cStat);
  if (info) return info.tipo;
  const n = Number(cStat);
  return n >= 100 && n < 200 ? 'sucesso' : 'rejeicao';
}

/** Todos os códigos da tabela (para listas e validação). */
export function codigosCStat(): readonly string[] {
  return Object.keys(CSTAT);
}
