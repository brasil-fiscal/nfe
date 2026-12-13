# @brasil-fiscal/nfe

Lib open-source em TypeScript para emissao de **NFe (Nota Fiscal Eletronica)** e **NFC-e (Nota Fiscal de Consumidor Eletronica)** no Brasil. Arquitetura limpa, totalmente plugavel. Parte do ecossistema [`@brasil-fiscal`](https://github.com/brasil-fiscal).

## Instalacao

```bash
npm install @brasil-fiscal/nfe
```

Para gerar DANFE (PDF), instale tambem:

```bash
npm install pdfkit
```

> O [`@brasil-fiscal/core`](https://github.com/brasil-fiscal/core) eh instalado automaticamente como dependencia — contem certificado digital, assinatura XML, transporte mTLS e helpers compartilhados com CTe e MDFe.

## Features

### NFe (modelo 55) — Completo

- Geracao de XML da NFe (layout SEFAZ 4.00)
- Assinatura digital com certificado A1 (.pfx/.p12)
- Validacao contra schemas XSD oficiais
- Transmissao para SEFAZ via HTTPS com mTLS (modo sincrono)
- Consulta de protocolo de autorizacao
- Distribuicao DFe (consulta de NFes recebidas)
- Cancelamento de NFe
- Carta de Correcao (CC-e)
- Inutilizacao de numeracao
- Manifestacao do Destinatario (confirmacao, ciencia, desconhecimento, nao realizada)
- Geracao de DANFE em PDF (A4 retrato)
- URLs de todos os 27 estados (14 autorizadores)
- Providers plugaveis para certificado, transporte, XML e assinatura
- Responsavel tecnico (`infRespTec`), com calculo do `hashCSRT`
- Autorizados a baixar o XML (`autXML`)
- Documentos referenciados (`NFref`) — NFe, CTe, nota em papel, produtor rural e ECF
- DIFAL da EC 87/2015 (`ICMSUFDest`), com partilha e FCP
- ICMS por CST: ST (10/30/70/90), reducao de base, desoneracao, diferimento (51)
  e ST retido (60); CSOSN 101/201/202/500/900
- Campos de pagamento do split payment (`dPag`, `CNPJPag`/`UFPag`, `CNPJReceb`,
  `idTermPag`, `xPag`, `indPag`) e `gPagAntecipado`
- Tabelas IBGE completas: 5.571 municipios e 248 paises, com busca por nome
- Validacao XSD de eventos, inutilizacao, EPEC, consultas e distribuicao DFe
- Leitura dos dados do certificado (titular, CNPJ, emissor, validade)
- **Leiaute 4.00 completo**: 100% dos grupos de emissao do XSD oficial, incluindo
  importacao (DI/adicoes), exportacao, rastreabilidade por lote, veiculos novos,
  medicamentos, armas, combustiveis (CIDE/encerrante/biocombustivel), ISSQN,
  II, PIS/COFINS ST, cana, agropecuario, contingencia, avulsa, intermediador
- ICMS monofasico de combustiveis (CST 02, 15, 53, 61) e ICMS efetivo
- IBS/CBS com todos os regimes: diferimento, reducao, monofasia, credito
  presumido (inclusive ZFM), transferencia de credito, ajuste de competencia,
  estorno, tributacao regular e compra governamental
- Imposto Seletivo (IS) no item e no total

### NFC-e (modelo 65) — Completo

- Modelo configuravel (`'55' | '65'`)
- QR Code v2 da NFC-e (online e contingencia offline, hash SHA1)
- Webservices de NFC-e de todas as UFs
- Campos `qrCode` e `urlChave` no bloco `infNFeSupl`
- Destinatario opcional (consumidor nao identificado)
- Cupom termico 80mm com QR Code

### Pendencias conhecidas

- **Leiaute da NT 2026.011 nos eventos que ja tinham XSD** (112110, 112130, 112150, 211110,
  211124, 211128, 211130, 211140, 211150, 212120 e 110001): a NT muda campos desses eventos
  (ex.: `dPerda`, `vIS` e `gEstornoCred` no 112130), com testes em 08/03/2027 e producao em
  05/04/2027. A lib segue os XSDs do PL_010i, que sao os aceitos hoje; o leiaute novo entra
  quando a SEFAZ publicar os schemas.
- **Cancelamento do evento 110300 pelo 110001**: previsto na NT 2026.006, mas o XSD atual do
  110001 nao aceita o codigo 110300. A lib recusa com erro claro ate o schema mudar.
- **Prefixo GS1 do GTIN** (regras I03-20/I12-20, rejeicoes 882/884): ativas so no AM e na BA.
  Falta a "Tabela Prefixo GS1" do Portal da NF-e; o digito verificador ja e validado.
- **Cadeia ICP-Brasil**: `validarNFeRecebida` e `verificarAssinatura` conferem a assinatura com o
  certificado embutido, mas nao validam a cadeia ate a AC raiz. A garantia vem do `digVal`
  autorizado pela SEFAZ.
- **Confirmados na SEFAZ MT (homologacao, 12/2026)**: emissao de NF-e e de NFC-e com QR Code v3,
  consulta (com `nfeProc` e situacao cancelada), CC-e, cancelamento, inutilizacao de NF-e e NFC-e,
  status (NF-e, NFC-e e SVC-RS), consulta cadastro, evento 112150 na SVRS, manifestacao em lote
  no AN, validacao de NF-e recebida e DANFE Simplificado; todos os XML protocolados validos no XSD.
- **Nao confirmados**: ECONF (SVRS) e ator interessado (AN) chegam a SEFAZ, mas voltam 494 porque
  as notas de MT nao sao replicadas para a SVRS e o AN em homologacao; `ccgConsGTIN` (so ha
  endpoint de producao, e a NT 2022.001 nao informa o namespace SOAP); CSC (so AM e GO), EPEC de SP
  e transmissao em SVC (o status do SVC-RS foi confirmado).
- **Inutilizacao por CPF**: o XSD (`inutNFe_v4.00`) so aceita CNPJ.
- **Inutilizacao no AC, na BA e em SP**: servico desativado pela SEFAZ desde 11/11/2026
  (NT 2023.002 v1.02); `inutilizar` nessas UFs da erro antes do envio.
- **Lote com varias NF-e**: nao implementado de proposito. So pode ser assincrono (regra 764), e
  a autorizacao assincrona acaba em 05/04/2027 (NT 2023.002 v1.02).

## Quick Start

```typescript
import { NFeCore } from '@brasil-fiscal/nfe';
import { readFileSync } from 'node:fs';

const nfe = NFeCore.create({
  pfx: readFileSync('./certificado.pfx'),
  senha: 'senha-do-certificado',
  ambiente: 'homologacao',  // ou 'producao'
  uf: 'MT'
});
```

### Transmitir NFe

```typescript
const result = await nfe.transmitir({
  identificacao: {
    naturezaOperacao: 'Venda de mercadoria',
    tipoOperacao: 1,
    destinoOperacao: 1,
    finalidade: 1,
    consumidorFinal: 1,
    presencaComprador: 1,
    uf: 'MT',
    municipio: '5103403',
    serie: 1,
    numero: 1
  },
  emitente: {
    cnpj: '12345678000195',
    razaoSocial: 'Empresa Teste Ltda',
    inscricaoEstadual: '131234567',
    regimeTributario: 1,
    endereco: {
      logradouro: 'Rua das Flores',
      numero: '100',
      bairro: 'Centro',
      codigoMunicipio: '5103403',
      municipio: 'Cuiaba',
      uf: 'MT',
      cep: '78005000'
    }
  },
  destinatario: {
    cpf: '52998224725',
    nome: 'Joao da Silva',
    indicadorIE: 9,
    endereco: {
      logradouro: 'Av Brasil',
      numero: '500',
      bairro: 'Centro',
      codigoMunicipio: '5103403',
      municipio: 'Cuiaba',
      uf: 'MT',
      cep: '78010100'
    }
  },
  produtos: [
    {
      numero: 1,
      codigo: '001',
      descricao: 'Produto Teste',
      ncm: '84714900',
      cfop: '5102',
      unidade: 'UN',
      quantidade: 2,
      valorUnitario: 49.90,
      valorTotal: 99.80,
      icms: { origem: 0, csosn: '102' },
      pis: { cst: '49' },
      cofins: { cst: '49' }
    }
  ],
  transporte: { modalidadeFrete: 9 },
  pagamento: {
    pagamentos: [{ formaPagamento: '01', valor: 99.80 }]
  }
});

console.log(result.autorizada);   // true
console.log(result.protocolo);    // '151240000012345'
console.log(result.chaveAcesso);  // 44 digitos
```

### Transmitir NFC-e (modelo 65)

Mesma chamada da NFe: basta informar `modelo: '65'` e configurar o CSC
(`cIdToken` + `csc`, obtidos no portal da SEFAZ da sua UF).

```typescript
const nfce = NFeCore.create({
  pfx: readFileSync('./certificado.pfx'),
  senha: 'senha-do-certificado',
  ambiente: 'homologacao',
  uf: 'MT',
  cIdToken: '000001',
  csc: 'SEU-CSC'
});

const result = await nfce.transmitir({
  identificacao: {
    modelo: '65',
    // ...demais campos como na NFe; `destinatario` e opcional
  },
  // ...
});
```

O QR Code e a `urlChave` sao gerados e inseridos no `infNFeSupl` automaticamente.

### Gerar cupom NFC-e (PDF 80mm)

```typescript
import { GerarCupomUseCase } from '@brasil-fiscal/nfe';

const pdf = await new GerarCupomUseCase().execute(result.xmlProtocolado!);
writeFileSync('cupom.pdf', pdf);
```

> Requer `pdfkit` e `qrcode` instalados: `npm install pdfkit qrcode`

### Consultar protocolo

```typescript
const result = await nfe.consultarProtocolo('51240412345678000195550010000000011234567890');
console.log(result.codigoStatus); // '100'
```

### Cancelar NFe

```typescript
await nfe.cancelar({
  chaveAcesso: '51240412345678000195550010000000011234567890',
  cnpj: '12345678000195',
  protocolo: '151240000012345',
  justificativa: 'Erro na emissao da nota fiscal eletronica'
});
```

### Carta de Correcao (CC-e)

```typescript
await nfe.cartaCorrecao({
  chaveAcesso: '51240412345678000195550010000000011234567890',
  cnpj: '12345678000195',
  correcao: 'Correcao do endereco do destinatario para Rua ABC 123',
  sequencia: 1  // opcional, default 1
});
```

### Inutilizar numeracao

```typescript
await nfe.inutilizar({
  cnpj: '12345678000195',
  ano: 2024,
  serie: 1,
  numeroInicial: 10,
  numeroFinal: 20,
  justificativa: 'Numeracao pulada por erro no sistema emissor'
});
```

### Consultar NFes recebidas (Distribuicao DFe)

```typescript
// Por ultimo NSU (paginacao manual)
const result = await nfe.distribuicaoPorNSU('12345678000195');
console.log(result.documentos);  // Array de { nsu, schema, xml }
console.log(result.ultNSU);      // Usar como input da proxima chamada

// Por chave de acesso
const result2 = await nfe.distribuicaoPorChave(
  '12345678000195',
  '51240412345678000195550010000000011234567890'
);
```

### Manifestacao do Destinatario

```typescript
const input = {
  chaveAcesso: '51240412345678000195550010000000011234567890',
  cnpj: '12345678000195'
};

await nfe.manifestar.confirmar(input);
await nfe.manifestar.ciencia(input);
await nfe.manifestar.desconhecer({ ...input, justificativa: 'Nao reconheco esta operacao' });
await nfe.manifestar.naoRealizada({ ...input, justificativa: 'Mercadoria devolvida' });
```

### Servicos da SEFAZ

```typescript
// Status do webservice (107 = em operacao); NFC-e e SVC tambem
const st = await nfe.statusServico();             // { emOperacao, tempoMedio, ... }
await nfe.statusServico({ modelo: '65' });
await nfe.statusServico({ svc: true });           // SVC da UF do core

// Consulta cadastro (CNPJ, IE ou CPF) — nem toda UF oferece
const cad = await nfe.consultarCadastro({ uf: 'MT', cnpj: '12345678000195' });
cad.contribuintes[0].situacao;                    // '1' = habilitado

// Envio assincrono (indSinc=0) + consulta do recibo — OBSOLETO: a NT 2023.002 v1.02
// elimina a autorizacao assincrona (producao em 05/04/2027, rejeicao 129). consultarRecibo
// continua util para recibos de lotes ja enviados.
const nfeAsync = NFeCore.create({ ...config, sincrono: false });
const t = await nfeAsync.transmitir(nota);        // { recibo, xmlAssinado }
const r = await nfeAsync.consultarRecibo(t.recibo!, { nfesAssinadas: [t.xmlAssinado!] });
r.xmlProtocolado[t.chaveAcesso];                  // nfeProc da autorizada

// Recuperar o nfeProc de uma transmissao cuja resposta se perdeu
const c = await nfe.consultarProtocolo(chave, xmlAssinado); // c.xmlProtocolado

// CSC da NFC-e (UFs com webservice: AM, GO)
await nfe.gerenciarCsc({ cnpj: '12345678000195', operacao: 'consultar' });

// Inutilizacao de NFC-e
await nfe.inutilizar({ ...dados, modelo: '65' });
```

**Contingencia SVC (NF-e):** emita com `tipoEmissao: 6` (SVC-AN) ou `7` (SVC-RS), conforme a UF,
mais `dataHoraContingencia` e `justificativaContingencia`. A transmissao vai ao SVC e a consulta
pela chave tambem. NFC-e nao usa SVC (contingencia offline, `tipoEmissao: 9`).

**XML protocolado:** cancelamento, CC-e, manifestacao, `core.eventos.*` e inutilizacao devolvem
`xmlProtocolado` (`procEventoNFe` / `ProcInutNFe`), o XML a guardar.

### GTIN, unidade tributavel e tributos aproximados (IBPT)

```typescript
// GTIN: digito verificador validado; cEANTrib = cEAN quando a unidade e a mesma
{ ...produto, ean: '7894900011517' }

// Venda em caixa, tributacao por unidade
{ ...produto, unidade: 'CX', quantidade: 2, ean: '17894900011514',
  unidadeTributavel: 'UN', quantidadeTributavel: 24, eanTributavel: '7894900011517' }

// Consulta ao Cadastro Centralizado de GTIN
const g = await nfe.consultarGtin('7894900011517'); // { descricao, ncm, cest }

// Lei 12.741: vTotTrib por item/total + texto no infCpl
import { TabelaIbpt, aplicarTributosAproximados } from '@brasil-fiscal/nfe';
const ibpt = TabelaIbpt.fromCsv(readFileSync('TabelaIBPTaxMT26.2.A.csv', 'latin1'));
await nfe.transmitir(aplicarTributosAproximados(nota, ibpt));
```

### Validar NF-e recebida

```typescript
const v = await nfe.validarNFeRecebida(xmlDoFornecedor);
v.valida;            // assinatura integra + protocolo deste XML + autorizada na SEFAZ
v.problemas;         // ['NF-e cancelada na SEFAZ: [101] ...', 'Assinatura invalida: ...']
v.sefaz?.situacao;   // 'autorizada' | 'cancelada' | 'denegada' | 'inexistente' | 'outra'

await nfe.validarNFeRecebida(xml, { consultarSefaz: false }); // so a parte offline

import { verificarAssinatura } from '@brasil-fiscal/nfe';
verificarAssinatura(xml);                 // { valida, motivo, digestValue, certificado }
verificarAssinatura(xmlEvento, 'infEvento');
```

A cadeia do certificado ICP-Brasil nao e validada; a garantia vem de a SEFAZ ter
autorizado exatamente este XML (`digVal` do protocolo = `DigestValue` da assinatura).

### Codigos de retorno (cStat)

```typescript
import { descreverCStat, tipoCStat, SefazRejectError } from '@brasil-fiscal/nfe';

descreverCStat('539'); // { codigo, tipo: 'rejeicao', mensagem: 'Duplicidade de NF-e com diferenca na Chave...' }
tipoCStat('108');      // 'indisponivel'

try { await nfe.transmitir(nota); } catch (e) {
  if (e instanceof SefazRejectError) {
    e.tipo;       // 'rejeicao' | 'denegacao' | 'indisponivel' | ...
    e.denegada;   // numeracao consumida: nao reenviar
    e.temporaria; // servico paralisado: tentar depois ou contingencia
  }
}
```

### Outros eventos (`core.eventos`)

Todo evento leva `chaveAcesso` e `autor` (CNPJ ou CPF do certificado); opcionais:
`sequencia` (nSeqEvento, default 1), `ufAutor` (default: a UF do core), `versaoAplicativo`
e `dataHora`. A lib escolhe o destino e o `cOrgao`: SVRS (92) para os eventos da Reforma
Tributaria, Ambiente Nacional (91) para entrega, insucesso, ator interessado, EPEC da NF-e e
o 211122, e a autorizadora da UF para os demais. O retorno traz o `<evento>` assinado em `xml`.

```typescript
const base = { chaveAcesso: '5126...', autor: '12345678000195' };

// Reforma Tributaria (NT 2025.002 / 2026.011 / 2026.006)
await nfe.eventos.pagamentoIntegral(base);                                  // 112110
await nfe.eventos.previsaoEntrega({ ...base, dataPrevista: '2027-02-10' }); // 112150
await nfe.eventos.creditoCombustivel({                                      // 211140
  ...base,
  itens: [{ item: 1, valorIbs: 1.2, valorCbs: 8.8, quantidade: 100, unidade: 'L' }]
});
await nfe.eventos.aceiteDebitoNotaCredito({ ...base, aceito: true });        // 211128
await nfe.eventos.vinculacaoPagamento({                                     // 110300
  ...base, protocolo: '151260000000001', idTransacao: 'PIX123',
  meioPagamento: '17', cnpjRecebedor: '12345678000195', cnpjBasePsp: '00000000'
});
await nfe.eventos.cancelamentoEvento({                                      // 110001
  ...base, tpEventoCancelado: '211130', sequenciaCancelada: 1, protocoloEvento: '1512600...'
});

// Operacao
await nfe.eventos.comprovanteEntrega({                                      // 110130
  ...base, dataEntrega: new Date(), documentoRecebedor: '52998224725',
  nomeRecebedor: 'Fulano', imagem: fotoDoCanhoto, local: { latitude: -15.6, longitude: -56.1 }
});
await nfe.eventos.epec({ ...base, dataEmissao, tipoOperacao: 1, ieEmitente, destinatario,
  valorTotal, valorIcms });                                                 // 110140
await nfe.eventos.conciliacaoFinanceira({ ...base, pagamentos });           // 110750
await nfe.eventos.cancelamentoSubstituicao({ ...base, protocolo, justificativa,
  chaveSubstituta });                                                       // 110112 (NFC-e)

// Manifestacao de varias notas num envio (ate 20)
const lote = await nfe.manifestar.lote('12345678000195', [
  { chaveAcesso: ch1, tipo: 'ciencia' },
  { chaveAcesso: ch2, tipo: 'naoRealizada', justificativa: 'Mercadoria nao recebida' }
]);
lote.eventos.map((e) => e.registrado);

// Qualquer outro, montando o detEvento a mao
await nfe.eventos.enviar({ ...base, montar: (ctx) => ({ tpEvento, descEvento, destino: 'SVRS', corpo }) });
```

Lista completa: `pagamentoIntegral`, `importacaoZfmNaoConvertida`, `bemNaoInternalizado`,
`perecimentoFornecedor`, `fornecimentoNaoRealizado`, `previsaoEntrega`, `pagamentoAntecipado`,
`apropriacaoCreditoPresumido`, `estornoCreditoPresumidoNota`, `estornoCreditoPresumidoEvento`,
`creditoCbsDevolucao`, `perecimentoAdquirente`, `aceiteDebitoNotaCredito`, `aceiteCreditoNotaDebito`,
`imobilizacao`, `creditoCombustivel`, `estornoCreditoCombustivel`, `creditoAtividade`,
`estornoCreditoAtividade`, `estornoCreditoAtividadeAutomatico`, `ibsEntradaAreaIncentivada`,
`participacaoConsorcio`, `estornoCreditoGenerico`, `transferenciaCredito`, `cancelamentoEvento`,
`vinculacaoPagamento`, `cancelamentoSubstituicao`, `comprovanteEntrega`,
`cancelamentoComprovanteEntrega`, `insucessoEntrega`, `cancelamentoInsucessoEntrega`, `epec`,
`atorInteressado`, `conciliacaoFinanceira`, `cancelamentoConciliacaoFinanceira`,
`pedidoProrrogacao` e `cancelamentoProrrogacao`.

### Gerar DANFE (PDF)

```typescript
import { writeFileSync } from 'node:fs';

const pdf = await nfe.danfe(xmlAutorizado);
writeFileSync('danfe.pdf', pdf);
```

> Requer `pdfkit` instalado: `npm install pdfkit`

O DANFE segue a NT 2026.010 v1.10 (Reforma Tributaria): CRT do emitente, bloco
"Total do IBS / CBS / IS" (com monofasia quando houver), linhas de FCP/DIFAL e
ICMS monofasico so quando aplicaveis, e uma linha por item com cClassTrib, base,
aliquotas (efetiva quando ha `gRed`) e valores de IBS UF, IBS Municipal, CBS e IS.
Monofasia e IS especifico (ad rem) saem em R$ por unidade, sem "%". Quando o XML
traz `vNFTot`, ele e o "Valor total da nota" impresso. O preco comercial de gondola
(itens 4.8 a 4.11 da NT) nao esta no XML e por isso nao e calculado pela lib.


### DANFE Simplificado e Etiqueta

```typescript
// Operacoes fora do estabelecimento (MOC Anexo II, 3.11): bobina >= 55 mm, com os itens
const pdf = await nfe.danfeSimplificado(xmlAutorizado);                    // 80 mm
await nfe.danfeSimplificado(xmlAutorizado, { larguraMm: 58 });

// Venda a consumidor no e-commerce/telemarketing (NT 2020.004): sem itens
await nfe.danfeSimplificado(xmlAutorizado, { formato: 'etiqueta' });
await nfe.danfeSimplificado(xmlAutorizado, { formato: 'etiqueta', ocultarValorTotal: true });
await nfe.danfeSimplificado(xmlEpec, { formato: 'etiqueta', protocoloEpec: '891260000000001' });
```

A altura do papel acompanha o conteudo. O DANFE Simplificado nao e admitido em EPEC nem em
formulario de seguranca (a etiqueta pode ser usada em EPEC, com o protocolo do evento).

### Responsavel tecnico e autorizados a baixar o XML

```typescript
await nfe.transmitir({
  // ...
  responsavelTecnico: {
    cnpj: '11222333000181',
    contato: 'Suporte Tecnico',
    email: 'suporte@empresa.com.br',
    telefone: '6533334444',
    // Opcional: com o CSRT a lib calcula o hashCSRT a partir da chave de acesso
    idCSRT: '01',
    csrt: 'G8063VRTNDMPM4TG4B8ZI4GZ5XY8CQ'
  },
  // Contador e transportador podem baixar o XML (ate 10)
  autorizadosXml: [{ cnpj: '99888777000166' }, { cpf: '52998224725' }]
});
```

### Nota referenciada (devolucao, complementar, ajuste)

```typescript
await nfe.transmitir({
  identificacao: {
    // ...
    finalidade: 4, // devolucao
    notasReferenciadas: [{ tipo: 'nfe', chaveAcesso: '5126...0015' }]
  },
  // ...
});
```

Tambem aceita `{ tipo: 'cte' }`, `{ tipo: 'nf' }` (nota em papel modelo 01/02),
`{ tipo: 'produtorRural' }` e `{ tipo: 'ecf' }`.

### DIFAL — venda interestadual para consumidor final

```typescript
produtos: [
  {
    // ...
    icms: { origem: 0, cst: '00', baseCalculo: 100, aliquota: 12, valor: 12 },
    icmsUfDest: {
      aliquotaInterna: 18,        // aliquota da UF de destino
      aliquotaInterestadual: 12,  // 4, 7 ou 12
      aliquotaFcp: 2              // opcional
      // percentualPartilha: 100 (default desde 2019)
    }
  }
]
```

A lib calcula `vICMSUFDest`, `vICMSUFRemet` e `vFCPUFDest` no item e soma tudo no
grupo `ICMSTot`.

### ICMS com substituicao tributaria

```typescript
icms: {
  origem: 0,
  cst: '10',
  baseCalculo: 100,
  aliquota: 17,
  valor: 17,
  percentualMva: 40,
  baseCalculoST: 140,
  aliquotaST: 17,
  aliquotaFcpST: 2 // opcional
}
```

Para mercadoria com ST ja retido (CST 60 / CSOSN 500):

```typescript
icms: {
  origem: 0,
  cst: '60',
  baseCalculoSTRetido: 140,
  aliquotaSTConsumidorFinal: 17,
  valorSTRetido: 23.8
}
```

### Pagamento e split payment

Os campos abaixo sao os que amarram a nota a liquidacao financeira — e o que o
prestador de servico de pagamento usa para identificar o documento fiscal e
segregar IBS/CBS no split payment. Todos sao opcionais no leiaute 4.00.

```typescript
pagamento: {
  pagamentos: [
    {
      indicadorPagamento: 0,        // indPag: 0 a vista, 1 a prazo
      formaPagamento: '03',         // tPag: cartao de credito
      valor: 100,
      dataPagamento: new Date(),    // dPag
      cnpjPagador: '11222333000181', // CNPJPag — onde o pagamento foi processado
      ufPagador: 'MT',               // UFPag  — obrigatorio junto com CNPJPag
      tipoIntegracao: 1,
      cnpjCredenciadora: '99888777000166',
      bandeira: '01',
      autorizacao: 'A12345',
      cnpjRecebedor: '44555666000177', // CNPJReceb — beneficiario do pagamento
      idTerminalPagamento: 'POS-0001'  // idTermPag
    }
  ]
}
```

`CNPJPag` e `UFPag` sao uma sequencia opcional no XSD: ou os dois, ou nenhum. O
schema Zod rejeita a combinacao incompleta e o builder omite o par.

Para nota que liquida pagamento antecipado:

```typescript
identificacao: {
  // ...
  pagamentosAntecipados: ['5126...0015'] // gPagAntecipado, ate 99 chaves
}
```

### Grupos especializados de item

```typescript
produtos: [
  {
    // ... campos basicos
    // Importacao
    declaracoesImportacao: [{ numero: '2026/1234567', dataRegistro: new Date(), /* ... */ }],
    // Rastreabilidade (obrigatoria para medicamento, alimento, bebida)
    rastros: [{ lote: 'L123', quantidade: 2, dataFabricacao: new Date(), dataValidade: new Date() }],
    // Produtos com regra propria — apenas um por item
    medicamento: { codigoAnvisa: '1234567890123', precoMaximoConsumidor: 45.9 },
    // veiculoNovo, armamentos, combustivel ou recopi
  }
]
```

### IBS/CBS com regimes especiais

```typescript
ibsCbs: {
  cst: '200',
  cClassTrib: '000002',
  ibsUf: {
    aliquota: 1,
    reducao: { percentualReducao: 60, aliquotaEfetiva: 0.4 }  // gRed
  },
  ibsMun: { aliquota: 0.05, diferimento: { percentual: 50, valor: 0.02 } },  // gDif
  cbs: { aliquota: 0.9, tributoDevolvido: 0.1 },                             // gDevTrib
  creditoPresumido: {                                                        // gCredPresOper
    baseCalculo: 100,
    codigo: '01',
    ibs: { percentual: 10, valor: 0.02 }
  }
}
```

Alternativas ao `gIBSCBS`, mutuamente exclusivas: `monofasia` (gIBSCBSMono),
`transferenciaCredito` (gTransfCred, com `competencia` AAAA-MM obrigatoria) e
`ajusteCompetencia` (gAjusteCompet).

A monofasia segue o leiaute da NT 2025.002 v1.50 (em producao desde 03/11/2026):
cada tributo e ad rem ou ad valorem.

```typescript
monofasia: {
  ibs: { modalidade: 'adValorem', padrao: { baseCalculo: 1000, aliquotaUf: 0.05, valorUf: 0.5,
                                            aliquotaMun: 0.05, valorMun: 0.5, valor: 1 } },
  cbs: { modalidade: 'adRem', padrao: { quantidade: 100, aliquota: 0.09, valor: 9 },
         biocombustivel: { quantidade: 12.5, valorDiferenca: 0.03 } },   // gpBioDiferenca
  totalIbs: 1,
  totalCbs: 9
}
```

Os campos antigos (`padrao`, `retencao`, `retidoAnteriormente`) continuam aceitos e
viram ad rem para IBS e CBS. `diferimento` (gMonoDif) saiu do leiaute e gera erro.

### Valor liquido, Simples Nacional e vinculacao do pagamento

Campos das NTs 2026.008, 2026.005 e 2026.006 (producao em 14/12/2026), todos opcionais:

```typescript
emitente: { ..., regimeTributario: 1, regimeIbsCbs: 1 },           // tpRegimeIBSCBS
produtos: [{
  ...,
  valorUnitarioLiquido: 45.5,           // vUnComLiq; vProdLiq = unitario x quantidade
  valorTotalLiquido: 91,                // vProdLiq (opcional)
  atividadeSimplesNacional: '01',       // cAtivSN
  ibsCbs: {
    cst: '000', cClassTrib: '000001',
    simplesNacional: {                  // gTribSN (total somado em IBSCBSTot/gTribSN)
      ibs: { aliquota: 0.5, valor: 0.5 },
      cbs: { aliquota: 1.2, valor: 1.2 }
    }
  }
}],
vinculacaoPagamentos: [                 // gPgtoVinc (split payment, ate 99)
  { idTransacao: 'BOLETO-0001', meioPagamento: '15',
    cnpjRecebedor: '11222333000181', cnpjBasePsp: '00000000' }
]
```

`vProdLiqTot` sai no total quando algum item tem valor liquido. Em nota de pagamento
antecipado (`tipoNotaDebito: '06'` ou `tpOperGov` 4), `icmsPrevistoPagamentoAntecipado`
gera o grupo `ICMSPrevistoPagtoAntecip` no lugar do `icms`.

### QR Code v3 da NFC-e (NT 2025.001)

Sem `cIdToken`/`csc` a NFC-e sai com o QR Code **v3**, que dispensa o CSC
(`?p=chave|3|tpAmb`). Em contingencia (`tipoEmissao: 9`) a URL leva dia da emissao,
vNF, destinatario e a assinatura RSA-SHA1 feita com o proprio certificado. Com CSC
configurado o padrao continua v2; `qrCodeVersao: 3` forca a v3. Emitente pessoa
fisica (`emitente.cpf`) usa sempre a v3, como exige a SEFAZ.

### Emitente pessoa fisica

`emitente.cpf` no lugar de `emitente.cnpj` (ex.: produtor rural). A chave de acesso
leva o CPF completado com zeros, e cancelamento/CC-e aceitam o CPF no campo `cnpj`.
Emitente CPF com software proprio usa as series **920 a 969** (regra C02a-10); outra serie
da erro antes do envio.

### Leiaute completo (PL_010i)

O builder cobre todos os grupos do XSD PL_010i v1.02, incluindo nota de credito e
debito (`finalidade` 5 e 6), `codigoIndicadorOperacao` (cIndOp), documentos anteriores
na compra governamental, Suframa/identificacao adicional/contranota do emitente,
CIB-Obras do destinatario, nDPI, `identificacaoProduto` (IMEI, RENAVAM...), venda de
bens de capital (`bemMovelUsado` 2/3 com `reducaoBaseCalculo`), `pDevTrib`,
`transicaoArt408`, `cbsAreaIncentivada`, `dataPerda`, `declaracaoPagamento`
(constantes `DECLARACAO_PAGAMENTO_FORNECEDOR*`), varios `dfeReferenciado` com
`tributoPerda`, pagamento antecipado por item e `provedorAssinatura` (infPAA, assinado
pelo builder com `chavePrivadaEmitente`). O `nfeSchema` (zod) cobre todos os campos.

### Contribuinte exclusivo do IBS/CBS (sem IE)

NT 2026.007: quem nao e contribuinte do ICMS (ex.: prestador de servicos vendendo
um bem do ativo) emite NF-e sem `emitente.inscricaoEstadual`. Nesse caso a lib
omite `emit/IE`, nao exige `icms` nos produtos e envia a nota para a **SVRS**,
qualquer que seja a UF. Validacoes aplicadas antes de gerar o XML: NFC-e proibida,
IEST proibido, ICMS proibido no item (salvo devolucao ou nota de credito tipo 03) e
grupo IBS/CBS obrigatorio em todo item.

```typescript
const nfe = NFeCore.create({
  pfx, senha, ambiente: 'producao', uf: 'SP',
  contribuinteExclusivoIbsCbs: true   // consulta, cancelamento e CC-e tambem na SVRS
});
```

Os valores sao calculados pela aliquota efetiva quando ha reducao, e somados no
`IBSCBSTot`.

### Municipios e paises

```typescript
import { getMunicipio, findCodigoMunicipio, getUfDoMunicipio, getPais } from '@brasil-fiscal/nfe';

getMunicipio('5103403');                  // 'Cuiabá'
findCodigoMunicipio('SP', 'sao paulo');   // '3550308' (ignora acento e caixa)
getUfDoMunicipio('3550308');              // 'SP'
getPais('1058');                          // 'BRASIL'
```

### Dados do certificado

```typescript
const cert = await nfe.certificado();

console.log(cert.titular);        // 'EMPRESA TESTE LTDA'
console.log(cert.documento);      // '11222333000181'
console.log(cert.notAfter);       // Date
console.log(cert.diasParaVencer); // 137
```

### Validar XSD de outros documentos

```typescript
import { XsdSchemaValidator } from '@brasil-fiscal/nfe';

const validator = new XsdSchemaValidator();

validator.validateEvento(xmlEvento); // parte geral + detEvento contra o eTTTTTT_v1.00.xsd
validator.validate(xmlEvento, 'cancelamento');
validator.validate(xmlEvento, 'cartaCorrecao');
validator.validate(xmlInut, 'inutilizacao');
validator.validate(xmlConsulta, 'consultaStatus');
```

### Tratamento de erros

```typescript
import { SefazRejectError, CertificateError, NFeError } from '@brasil-fiscal/nfe';

try {
  await nfe.transmitir(nfeData);
} catch (error) {
  if (error instanceof CertificateError) {
    console.error('Certificado:', error.message);
  } else if (error instanceof SefazRejectError) {
    console.error(`[${error.cStat}] ${error.xMotivo}`);
  } else if (error instanceof NFeError) {
    console.error('Erro:', error.message);
  }
}
```

## Uso avancado

Para quem precisa de controle total, os providers e use cases individuais tambem estao disponiveis. Veja [docs/EXAMPLES.md](docs/EXAMPLES.md) para exemplos com a API de baixo nivel.

## Providers plugaveis

A lib usa o padrao Provider. Cada integracao externa eh uma interface que voce pode substituir:

| Provider | Descricao | Default | Origem |
|----------|-----------|---------|--------|
| `CertificateProvider` | Carrega certificados digitais | `A1CertificateProvider` (.pfx/.p12) | `@brasil-fiscal/core` |
| `SefazTransport` | Comunicacao HTTP com a SEFAZ | `NodeHttpSefazTransport` (mTLS) | `@brasil-fiscal/core` |
| `XmlBuilder` | Gera XML a partir das entidades | `DefaultXmlBuilder` | `@brasil-fiscal/nfe` |
| `XmlSigner` | Assina XML com certificado digital | `DefaultXmlSigner` | `@brasil-fiscal/core` |

Para criar seu proprio provider, veja [docs/PROVIDERS.md](docs/PROVIDERS.md).

## Arquitetura

Este pacote usa [`@brasil-fiscal/core`](https://github.com/brasil-fiscal/core) para infraestrutura compartilhada (certificado, assinatura, transporte mTLS, helpers). O core eh reutilizado entre NFe, CTe e MDFe.

```
@brasil-fiscal/core          Certificado A1, XMLDSig, mTLS, CNPJ/CPF, UF codes
      |
@brasil-fiscal/nfe           NFe + NFC-e (este pacote)
      |
      src/
        core/                 Fachada (NFeCore) e tipos
        domain/               Entidades puras e schemas Zod
        contracts/            Interface XmlBuilder (NFe-especifica)
        application/          Use cases (transmit, consult, cancel, etc.)
        infra/                DefaultXmlBuilder, SOAP, DANFE
        shared/               Constantes (CFOP, CST, URLs SEFAZ)
```

Para detalhes completos, veja [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Ecossistema @brasil-fiscal

| Pacote | Status | Descricao |
|--------|--------|-----------|
| [@brasil-fiscal/core](https://github.com/brasil-fiscal/core) | Estavel | Infraestrutura compartilhada |
| **@brasil-fiscal/nfe** | Estavel | NFe e NFC-e (este pacote) |
| [@brasil-fiscal/cte](https://github.com/brasil-fiscal/cte) | Beta (0.x) | CT-e normal, modal rodoviario |
| [@brasil-fiscal/mdfe](https://github.com/brasil-fiscal/mdfe) | Em desenvolvimento | MDFe |
| [@brasil-fiscal/sped-fiscal](https://github.com/brasil-fiscal/sped-fiscal) | Em desenvolvimento | EFD ICMS/IPI (SPED Fiscal) |
| [@brasil-fiscal/sped-contribuicoes](https://github.com/brasil-fiscal/sped-contribuicoes) | Em desenvolvimento | EFD Contribuicoes (PIS/COFINS) |
| [@brasil-fiscal/sintegra](https://github.com/brasil-fiscal/sintegra) | Em desenvolvimento | SINTEGRA |

## Documentacao

| Documento | Descricao |
|-----------|-----------|
| [ROADMAP.md](ROADMAP.md) | Fases e progresso do desenvolvimento |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Arquitetura detalhada |
| [docs/GLOSSARY.md](docs/GLOSSARY.md) | Glossario de termos fiscais |
| [docs/PROVIDERS.md](docs/PROVIDERS.md) | Guia para criar providers |
| [docs/EXAMPLES.md](docs/EXAMPLES.md) | Exemplos completos |

## Exemplos

Veja a pasta [`examples/`](examples/) para arquivos de exemplo:
- `nfe-exemplo.xml` — XML de NFe gerado
- `danfe-exemplo.pdf` — DANFE em PDF

Para regenerar: `npx tsx scripts/generate-examples.ts`

## Requisitos

- Node.js >= 18
- Certificado digital A1 (.pfx ou .p12)
- OpenSSL instalado (para carregar certificados e validar XSD)
- `pdfkit` (opcional, apenas para gerar DANFE)

## Desenvolvimento

```bash
git clone https://github.com/brasil-fiscal/nfe.git
cd nfe
npm install
npm test
npm run lint
npm run build
```

## Contribuindo

Contribuicoes sao bem-vindas! Veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Inspiracao

- [nfephp-org/sped-nfe](https://github.com/nfephp-org/sped-nfe) — Referencia PHP para NFe
- [nfephp-org/sped-common](https://github.com/nfephp-org/sped-common) — Base comum do sped-nfe

## Licenca

[MIT](LICENSE)
