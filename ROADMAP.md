# Roadmap — @brasil-fiscal/nfe

Este documento descreve as fases de desenvolvimento do projeto. Cada fase tem um escopo bem definido e criterios de conclusao.

---

## Fase 0: Fundacao

**Status:** Concluida

**Objetivo:** Estrutura do projeto, documentacao base e contratos (interfaces).

- [x] Estrutura de diretorios
- [x] Configuracao TypeScript, ESLint, Prettier
- [x] package.json com metadados do projeto
- [x] README.md com visao geral e quick start
- [x] PROJECT.md com contexto e principios
- [x] ROADMAP.md (este arquivo)
- [x] ARCHITECTURE.md com decisoes tecnicas
- [x] CONTRIBUTING.md com guidelines
- [x] CLAUDE.md para AI agents
- [x] GLOSSARY.md com termos fiscais
- [x] Contratos (interfaces) de todos os providers
- [x] Tipos base das entidades (NFe, Emitente, Destinatario, Produto, Transporte, Pagamento, Endereco)
- [x] Schemas Zod para validacao de entrada (todos os schemas)
- [x] Classe de erros customizados (NFeError, SchemaValidationError, SefazRejectError, CertificateError)

**Criterio de conclusao:** Todos os contratos definidos, tipos compilando, testes basicos passando.

---

## Fase 1: Geracao de XML

**Status:** Concluida

**Objetivo:** Gerar XML valido de NFe a partir das entidades. Foco inicial na SEFAZ MT (Mato Grosso).

- [x] Entidades completas (NFe, Emitente, Destinatario, Produto, ICMS, PIS, COFINS, Transporte, Pagamento)
- [x] `DefaultXmlBuilder` que converte entidades em XML no layout SEFAZ (versao 4.00)
- [x] Helpers: geracao de chave de acesso (44 digitos), digito verificador (mod11)
- [x] Constantes: codigos IBGE (UF + municipio — priorizando MT), tabela CFOP, tabela CST/CSOSN, formas de pagamento
- [x] Validacao de CNPJ e CPF
- [x] Testes unitarios cobrindo geracao de XML (34 testes passando)
- [x] Validacao do XML contra XSD oficial da SEFAZ (movido para Fase 3)

**Criterio de conclusao:** XML gerado passa na validacao contra XSD oficial da SEFAZ.

---

## Fase 2: Assinatura Digital

**Status:** Concluida

**Objetivo:** Assinar o XML da NFe com certificado digital A1.

- [x] `A1CertificateProvider` para carregar .pfx/.p12
- [x] `DefaultXmlSigner` com XMLDSig (RSA-SHA1) via `node:crypto`
- [x] Canonicalizacao C14N do XML antes da assinatura
- [x] Testes com certificados de teste (18 testes — 4 certificado, 8 assinatura, 6 canonicalizacao)

**Criterio de conclusao:** XML assinado eh valido e verificavel.

---

## Fase 3: Validacao XSD

**Status:** Concluida

**Objetivo:** Validar XML contra schemas XSD oficiais da SEFAZ.

- [x] `XsdSchemaValidator` que valida XML gerado (via xmllint, mesmo approach do openssl)
- [x] Schemas XSD da NFe 4.00 incluidos (nfe_v4.00.xsd, leiauteNFe_v4.00.xsd, tiposBasico_v4.00.xsd, xmldsig-core-schema_v1.01.xsd, enviNFe_v4.00.xsd)
- [x] Erros descritivos indicando exatamente qual campo falhou
- [x] Correcoes no DefaultXmlBuilder reveladas pela validacao XSD (serie/nNF sem zero-padding, verProc <= 20 chars, PIS/COFINS CST 49 usando PISOutr/COFINSOutr)
- [x] 5 testes de validacao XSD (57 testes totais passando)

**Criterio de conclusao:** XMLs invalidos sao rejeitados com mensagens claras.

---

## Fase 4: Transmissao para SEFAZ

**Status:** Concluida

**Objetivo:** Enviar NFe assinada para a SEFAZ e processar a resposta.

- [x] `NodeHttpSefazTransport` com `node:https` e mTLS
- [x] URLs dos webservices da SEFAZ MT (homologacao e producao)
- [x] Mapeamento extensivel de URLs por UF e ambiente (modelo UF → Autorizador → URLs, 27 UFs mapeadas, todos os 14 autorizadores com URLs preenchidas)
- [x] Montagem do envelope SOAP para o webservice `NFeAutorizacao4` (modo sincrono, `indSinc=1`)
- [x] Parse da resposta SOAP (protocolo, status, motivo) via regex/string
- [x] `ConsultProtocolUseCase` para consulta via `NFeConsultaProtocolo4` (extrai UF da chave de acesso)
- [x] `TransmitNFeUseCase` que orquestra build → sign → envelope → envio → parse
- [x] Tratamento de erros da SEFAZ (rejeicoes com codigo e motivo via `SefazRejectError`)
- [x] 40 testes novos (97 testes totais passando)

**Criterio de conclusao:** NFe transmitida com sucesso em ambiente de homologacao da SEFAZ MT.

---

## Fase 4.5: Distribuicao DFe (Consulta de NFe recebidas)

**Status:** Concluida

**Objetivo:** Permitir que uma empresa consulte NFes emitidas contra seu CNPJ via servico `NFeDistribuicaoDFe` do Ambiente Nacional.

- [x] URLs do servico `NFeDistribuicaoDFe` (AN — Ambiente Nacional, homologacao e producao)
- [x] Montagem do envelope SOAP para `NFeDistribuicaoDFe` (consulta por ultimo NSU e por chave de acesso)
- [x] Parse da resposta (resumos `resNFe`, XMLs completos `procNFe`, paginacao via `ultNSU`/`maxNSU`)
- [x] Descompactacao dos documentos retornados (GZip base64 via `node:zlib`)
- [x] `DistribuicaoDFeUseCase` com `consultarPorNSU()` e `consultarPorChave()`
- [x] Tipos de retorno (`DFeDocument`, `DistribuicaoResult`)
- [x] Paginacao manual — caller controla o ritmo via `ultNSU`
- [x] 19 testes novos (118 testes totais passando)

**Criterio de conclusao:** Consulta de NFes recebidas funcionando em homologacao, com paginacao e descompactacao.

---

## Fase 5: Eventos NFe

**Status:** Concluida

**Objetivo:** Cancelamento, Carta de Correcao e Inutilizacao de numeracao via servico `RecepcaoEvento` da SEFAZ.

- [x] Envelope SOAP para `RecepcaoEvento4` (cancelamento e CC-e) e `NFeInutilizacao4`
- [x] `CancelaNFeUseCase` — cancelamento de NFe (evento tipo 110111)
- [x] `CartaCorrecaoUseCase` — CC-e (evento tipo 110110, com sequencia de eventos)
- [x] `InutilizaNFeUseCase` — inutilizacao de numeracao via `NFeInutilizacao4`
- [x] Parse das respostas de eventos (protocolo, status)
- [x] `DefaultXmlSigner` generalizado para assinar `infNFe`, `infEvento` e `infInut`
- [x] URLs de `RecepcaoEvento` e `NFeInutilizacao` para todos os 14 autorizadores
- [x] 25 testes novos (143 testes totais passando)

**Criterio de conclusao:** Cancelamento e CC-e funcionando em homologacao.

---

## Fase 6: Manifestacao do Destinatario

**Status:** Concluida

**Objetivo:** Permitir que o destinatario manifeste-se sobre NFes recebidas via `RecepcaoEvento` do AN.

- [x] Confirmacao da operacao (evento tipo 210200)
- [x] Ciencia da operacao (evento tipo 210210)
- [x] Desconhecimento da operacao (evento tipo 210220)
- [x] Operacao nao realizada (evento tipo 210240)
- [x] `ManifestacaoUseCase` com `confirmar()`, `ciencia()`, `desconhecer()`, `naoRealizada()`
- [x] URL do `RecepcaoEvento` do AN (homologacao e producao)
- [x] Validacao de justificativa obrigatoria para desconhecimento e nao realizada
- [x] 22 testes novos (165 testes totais passando)

**Criterio de conclusao:** Manifestacao de todos os tipos funcionando em homologacao.

---

## Fase 7: DANFE

**Status:** Concluida

**Objetivo:** Gerar o PDF do DANFE (Documento Auxiliar da NFe) a partir do XML autorizado.

- [x] Parser de XML autorizado para estrutura tipada (`DanfeData`)
- [x] Code128C implementado sem dependencias para chave de acesso (44 digitos)
- [x] Layout DANFE retrato A4 com todas as secoes (cabecalho, emitente, destinatario, produtos, totais, transporte, info complementares)
- [x] `DanfeGenerator` usando pdfkit (peerDependency opcional)
- [x] `GerarDanfeUseCase` — aceita XML autorizado (string), retorna Buffer PDF
- [x] PDF de exemplo gerado em `examples/danfe-exemplo.pdf`
- [x] 20 testes novos (185 testes totais passando)

**Criterio de conclusao:** PDF do DANFE gerado corretamente a partir de XML autorizado.

---

## Fase 8: Fachada e API Publica

**Status:** Concluida

**Objetivo:** Integrar tudo na classe `NFeCore` e estabilizar a API publica.

- [x] `NFeCore.create()` com configuracao de providers
- [x] API publica com metodos diretos: `transmitir()`, `consultarProtocolo()`, `cancelar()`, `cartaCorrecao()`, `inutilizar()`, `distribuicaoPorNSU()`, `distribuicaoPorChave()`, `danfe()`, `manifestar.*`
- [x] `index.ts` com exports publicos bem definidos
- [x] Testes de integracao end-to-end (homologacao)

**Criterio de conclusao:** Um dev consegue instalar, configurar e emitir uma NFe em homologacao seguindo apenas o README.

---

## Fase 9a: NFC-e — XML e Transmissao

**Status:** Concluida

**Objetivo:** Suporte a NFC-e (modelo 65) no mesmo projeto, reutilizando infraestrutura existente.

- [x] Modelo configuravel (`'55' | '65'`) em `NFeIdentificacao`
- [x] URLs dos webservices NFC-e por autorizador (MT inicial)
- [x] Geracao da URL do QR Code v2 da NFC-e
- [x] Campos `qrCode` e `urlChave` no bloco `infNFeSupl` do XML
- [x] Regras especificas NFC-e: `dest` opcional, roteamento por modelo
- [x] `cIdToken` e `csc` no NFeCoreConfig
- [x] Testes unitarios para modelo 65

**Criterio de conclusao:** NFC-e transmitida em homologacao com QR Code URL gerado.

---

## Fase 9b: NFC-e — Cupom Termico

**Status:** Concluida

**Objetivo:** Gerar cupom termico 80mm (PDF) com QR Code a partir de NFC-e autorizada.

- [x] Gerador de cupom termico 80mm (`CupomNFCeGenerator`) com QR Code
- [x] `GerarCupomUseCase` — aceita XML autorizado, retorna Buffer PDF (80mm)
- [x] peerDependency `qrcode` para geracao de imagem QR Code
- [x] Testes unitarios

**Criterio de conclusao:** Cupom termico PDF gerado corretamente a partir de XML autorizado de NFC-e.

---

## Fase 9c: Grupos obrigatorios, tabelas nacionais e schemas

**Status:** Concluida

**Objetivo:** Fechar as lacunas do XML que mais causam rejeicao e tirar a lib do escopo "so MT".

- [x] `infRespTec` — responsavel tecnico, com `hashCSRT` (SHA-1 de CSRT + chave, base64)
- [x] `autXML` — ate 10 autorizados a baixar o XML (CNPJ ou CPF)
- [x] `NFref` — documentos referenciados: `refNFe`, `refCTe`, `refNF`, `refNFP`, `refECF`
- [x] `ICMSUFDest` — DIFAL da EC 87/2015, com partilha, FCP e totais no `ICMSTot`
- [x] ICMS por CST: 00, 10, 20, 30, 40/41/50, 51 (diferimento), 60 (ST retido com `pST`), 70, 90
- [x] CSOSN 101, 201, 202/203, 500 e 900 com ST e credito do Simples
- [x] Totais reais de `vBCST`, `vST`, `vFCP`, `vFCPST`, `vFCPSTRet` e `vICMSDeson` (antes fixos em 0.00)
- [x] Tabelas IBGE completas — 5.571 municipios e 248 paises, com busca por nome e UF derivada do codigo
- [x] Pacote de schemas XSD completo (195 arquivos): eventos, EPEC, consultas, `procEvento`, `procInut`
- [x] `XsdSchemaValidator` com 21 tipos de documento (`validate(xml, 'cancelamento')`)
- [x] `NFeCore.certificado()` e `certInfo()` — titular, CNPJ/CPF, emissor, validade e dias para vencer
- [x] Campos de pagamento do split payment: `indPag`, `xPag`, `dPag`, `CNPJPag`/`UFPag`,
      `CNPJReceb`, `idTermPag` e `gPagAntecipado`
- [x] Helper `formatDateOnly` no core (tipo TData do leiaute)
- [x] Limpeza dos testes do nfe que duplicavam specs do core com expectativas desatualizadas
- [x] 58 testes novos no nfe e 9 no core, validando contra o XSD oficial

**Criterio de conclusao:** XMLs com os grupos novos passam na validacao XSD oficial.

---

## Fase 9d: Leiaute 4.00 completo

**Status:** Concluida

**Objetivo:** Cobrir 100% dos grupos de emissao do leiaute, medido contra o XSD oficial.

- [x] Grupos de nota: avulsa, retirada, entrega, infIntermed, exporta, compra, cana,
      agropecuario, infSolicNFF, obsCont/obsFisco/procRef
- [x] `ide` completo: dhSaiEnt, dPrevEntrega, cMunFGIBS, indIntermed, dhCont+xJust,
      tpNFDebito, tpNFCredito, gCompraGov, refNFeSig
- [x] `transp` completo: retTransp, reboques, vagao, balsa, lacres, CPF de autonomo
- [x] Grupos de item: cBarra, NVE, indEscala, CNPJFab, cBenef, gCred, EXTIPI, xPed,
      nItemPed, nFCI, DI+adi, detExport, rastro, infProdNFF, infProdEmb,
      indBemMovelUsado, veicProd, med, arma, comb (CIDE/encerrante/origComb), nRECOPI
- [x] `det`: impostoDevol, infAdProd, obsItem, vItem, DFeReferenciado
- [x] Impostos: vTotTrib, II, ISSQN, PISST/COFINSST, PIS/COFINS por quantidade,
      IPI por unidade e com selo
- [x] ICMS: CST 02/15/53/61 (monofasico), ICMSPart, ICMSST, ICMS efetivo,
      indDeduzDeson, vICMSSTDeson, cBenefRBC, FCP diferido
- [x] Totais: ISSQNtot, retTrib, ISTot, vNFTot, monofasico, vII, vIPIDevol, vTotTrib
- [x] IBS/CBS completo: gDif, gRed, gDevTrib, gTribRegular, gTribCompraGov,
      gIBSCBSMono, gTransfCred, gAjusteCompet, gEstornoCred, gCredPresOper,
      gCredPresIBSZFM, indDoacao
- [x] Imposto Seletivo (IS) no item e ISTot no total
- [x] Builder dividido em modulos (`builders/nota-groups`, `produto-groups`,
      `imposto-groups`, `ibscbs-groups`, `total-groups`)
- [x] Cobertura medida por script contra o XSD: 566/566 elementos de emissao

**Criterio de conclusao:** 100% dos elementos alcancaveis a partir de `infNFe` no
XSD oficial sao emitidos, com teste de validacao XSD por grupo.

---

## Fase 10: Contingencia e Resiliencia

**Status:** Pendente
**Depende de:** `@brasil-fiscal/core` (transport com fallback, consulta status)

**Objetivo:** Garantir que o sistema continue operando quando a SEFAZ estiver indisponivel.

- [x] Consulta Status SEFAZ (`NFeStatusServico4`) — `core.statusServico()`, NF-e, NFC-e e SVC
- [x] Contingencia SVC-AN / SVC-RS — `tipoEmissao` 6/7 + `dataHoraContingencia`/`justificativaContingencia`
      roteiam a transmissao (e a consulta pela chave) ao SVC da UF; tpEmis errado para a UF da erro
- [x] EPEC para NFe mod55 (evento 110140) — `core.eventos.epec()`, no Ambiente Nacional
- [x] EPEC para NFCe mod65 (SP) — mesmo metodo, roteado para o `RecepcaoEPEC` de SP
- [x] Consulta Recibo de Lote (`NFeRetAutorizacao4`) — `sincrono: false` no core + `core.consultarRecibo()`,
      com `nfeProc` das autorizadas; cStat 103 na transmissao devolve o recibo em vez de erro

**Criterio de conclusao:** Sistema capaz de emitir NFe/NFC-e em contingencia quando SEFAZ esta fora.

---

## Fase 11: Servicos Complementares

**Status:** Pendente

**Objetivo:** Implementar servicos auxiliares da SEFAZ que complementam o fluxo principal.

- [x] Gerenciamento de CSC (`CscNFCe`) — `core.gerenciarCsc()` (AM e GO; demais UFs so pelo portal)
- [x] Consulta Cadastro (`NfeConsultaCadastro`) — `core.consultarCadastro()` por CNPJ, IE ou CPF
- [x] Cancelamento por Substituicao (evento 110112) — cancela NFC-e referenciando a nova que substitui
- [x] Manifestacao em Lote — `core.manifestar.lote()` e `core.eventos.lote()` (ate 20, resultado por evento)
- [x] Tabela cStat completa — 1122 codigos (MOC 7.0 + NTs ate 2026.011) com descricao e tipo;
      `descreverCStat()`, `tipoCStat()` e `SefazRejectError` com `tipo`, `descricao`, `denegada`, `temporaria`
      (fica no nfe: a tabela do CT-e e outra)
- [x] Validacao de NFe recebida — `core.validarNFeRecebida(xml)`: assinatura XMLDSig, certificado do emitente,
      protocolo do XML (digVal) e situacao atual na SEFAZ; `verificarAssinatura()` avulso

**Criterio de conclusao:** Todos os servicos complementares funcionando em homologacao.

---

## Fase 12: Eventos Avancados

**Status:** Pendente

**Objetivo:** Implementar eventos adicionais do ciclo de vida da NFe.

- [x] Comprovante de Entrega (evento 110130) — registra entrega com hash de imagem, GPS, dados do recebedor
- [x] Cancelamento de Comprovante de Entrega (evento 110131)
- [x] Insucesso de Entrega (evento 110192) — registra tentativa fracassada de entrega
- [x] Cancelamento de Insucesso de Entrega (evento 110193)
- [x] Ator Interessado (evento 110150) — autoriza transportador a acessar XML
- [x] Conciliacao Financeira (eventos 110750/110751) — registra/cancela conciliacao de pagamentos (NT 2024.002)

**Criterio de conclusao:** Eventos avancados funcionando em homologacao.

---

## Fase 13: QR Code v3 e Reforma Tributaria

**Status:** Pendente

**Objetivo:** Adequacao a novas normas tecnicas da SEFAZ.

- [x] QR Code v3 (NT 2025.001) — online sem CSC e contingencia com assinatura RSA-SHA1
- [x] Grupo IBS/CBS na emissao (item gIBSCBS + total IBSCBSTot) — tributacao integral CST 000, valores por aliquota configuravel
- [x] Regimes especiais no item IBS/CBS (diferimento gDif, reducao gRed, monofasico, credito presumido)
- [x] Eventos IBS/CBS (NT 2025.002 / 2026.011) — os 29 eventos de empresa em `core.eventos.*`
      (SVRS; 211122 no Ambiente Nacional). Os de autoria do Fisco (412xxx) ficam de fora.
- [ ] Leiaute NT 2026.011 nos eventos que ja tinham XSD (112110, 112130, 112150, 211110,
      211124, 211128, 211130, 211140, 211150, 212120: testes 08/03/2027, producao 05/04/2027)
      — aguardando os XSDs novos; hoje a lib segue os XSDs do PL_010i
- [x] Schemas PL_010i v1.02 (07/12/2026) em `schemas/`
- [x] Monofasia IBS/CBS no leiaute da NT 2025.002 v1.50 (ad rem / ad valorem, gpBioDiferenca)
- [x] gTransfCred com competApur e IS com adRemIS (NT 2025.002 v1.60)
- [x] Contribuinte exclusivo do IBS/CBS sem IE, autorizado na SVRS (NT 2026.007)
- [x] DANFE com IBS/CBS/IS (NT 2026.010 v1.10)
- [x] Valor liquido: vUnComLiq, vProdLiq, vProdLiqTot e ICMSPrevistoPagtoAntecip (NT 2026.008)
- [x] Simples Nacional no IBS/CBS: tpRegimeIBSCBS, cAtivSN, gTribSN (NT 2026.005)
- [x] Vinculacao com a transacao de pagamento: gPgtoVinc (NT 2026.006)
- [x] Evento 110300 (vinculacao de pagamento) e 110001 (cancelamento de evento)
- [x] Campos novos da NT 2025.002 v1.60 — builder cobre 100% dos caminhos do PL_010i
- [x] Emitente pessoa fisica (CPF)
- [x] Schemas zod cobrindo todos os campos das entidades
- [x] finNFe 5 (nota de credito) e 6 (nota de debito)
- [x] ECONF — Conciliacao Financeira (110750/110751): NF-e na SVRS, NFC-e na UF
- [x] Protocolacao — `xmlProtocolado` com `procEventoNFe` (cancelamento, CC-e, manifestacao, eventos),
      `ProcInutNFe` (inutilizacao) e `nfeProc` na consulta de protocolo e de recibo

**Criterio de conclusao:** Lib compativel com as NTs mais recentes.

---

## Futuro

Funcionalidades planejadas sem fase definida.

### Outros documentos fiscais
- `@brasil-fiscal/cte` — CTe (Conhecimento de Transporte Eletronico): versao beta publicada
  com o CT-e normal rodoviario; demais modais e eventos no [roadmap do cte](https://github.com/brasil-fiscal/cte/blob/main/ROADMAP.md)
- `@brasil-fiscal/mdfe` — MDFe (Manifesto Eletronico de Documentos Fiscais)
- `@brasil-fiscal/nfse` — NFSe (Nota Fiscal de Servico Eletronica) — Padrao Nacional (ADN), API REST

### Transparencia Fiscal (Lei 12.741/2012) — feito
- [x] `TabelaIbpt.fromCsv()` le o CSV do IBPT; `calcularTributosAproximados()` e
      `aplicarTributosAproximados()` preenchem vTotTrib (item e total) e o texto no infCpl

### DANFE Simplificado — feito
- [x] DANFE Simplificado (MOC Anexo II 3.11) e DANFE Simplificado – Etiqueta (NT 2020.004):
      `core.danfeSimplificado(xml, { formato })`

### NT 2023.002 v1.02 — feito
- [x] Emitente CPF so nas series 890-899/910-969 (C02a-10, 495)
- [x] Inutilizacao desativada no AC, BA e SP (I01a, 998) — erro antes do envio
- [x] `sincrono: false` obsoleto: autorizacao assincrona eliminada (producao 05/04/2027);
      lote com varias NF-e nao implementado por isso

### GTIN — feito
- [x] Digito verificador de cEAN/cEANTrib (I03-10/I12-10), cEANTrib herda o cEAN na mesma
      unidade, regras I12-30/I12-40 com o codigo no erro (NT 2021.003)
- [x] Unidade tributavel propria: `unidadeTributavel`, `quantidadeTributavel`, `valorUnitarioTributavel`
- [x] Consulta ao CCG (`core.consultarGtin`, NT 2022.001)
- [ ] Prefixo GS1 (I03-20/I12-20, so AM e BA): falta a "Tabela Prefixo GS1" do portal

---

## Como acompanhar

Cada fase sera desenvolvida em uma branch dedicada com PR para `main`. Issues no GitHub vao rastrear tarefas individuais dentro de cada fase.
