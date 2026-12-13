import { DanfeData } from './xml-parser';
import { encodeChaveAcesso, getBarcodeWidth } from './barcode128';
import { formatarChave } from '@nfe/shared/helpers/documento';
import { NFeError } from '@nfe/shared/errors/NFeError';

type PdfDoc = {
  on(event: string, callback: (...args: unknown[]) => void): PdfDoc;
  end(): void;
  text(text: string, x: number, y: number, options?: Record<string, unknown>): PdfDoc;
  fontSize(size: number): PdfDoc;
  font(name: string): PdfDoc;
  rect(x: number, y: number, w: number, h: number): PdfDoc;
  fill(color?: string): PdfDoc;
  moveTo(x: number, y: number): PdfDoc;
  lineTo(x: number, y: number): PdfDoc;
  stroke(): PdfDoc;
  lineWidth(width: number): PdfDoc;
  heightOfString(text: string, options?: Record<string, unknown>): number;
};

/**
 * - `simplificado`: DANFE Simplificado (MOC Anexo II, item 3.11), para operações fora
 *   do estabelecimento — com os itens;
 * - `etiqueta`: DANFE Simplificado – Etiqueta (NT 2020.004), para venda a consumidor
 *   no comércio eletrônico/telemarketing — sem itens, com a IE do destinatário.
 */
export type FormatoDanfeSimplificado = 'simplificado' | 'etiqueta';

export type DanfeSimplificadoOpcoes = {
  readonly formato?: FormatoDanfeSimplificado;
  /** Largura do papel em mm (mínimo 55). Default 80. */
  readonly larguraMm?: number;
  /** Etiqueta: omite o valor total (§ 15-A da cláusula nona do Ajuste SINIEF 07/05). */
  readonly ocultarValorTotal?: boolean;
  /** Etiqueta em contingência EPEC: protocolo do evento EPEC (obrigatório nesse caso). */
  readonly protocoloEpec?: string;
};

export type DanfeSimplificadoData = DanfeData & {
  /** tpEmis da NF-e (4 = EPEC, 5 = FS-DA). */
  readonly tipoEmissao?: string;
};

const MM = 72 / 25.4;
const M = 6; // margem em pt
const F = 7; // fonte do conteúdo (mínimo 6 pt pelo manual)
const FT = 6; // títulos
const LH = 9;

async function loadPdfKit(): Promise<new (options: Record<string, unknown>) => PdfDoc> {
  try {
    const mod = await import('pdfkit');
    return (mod.default ?? mod) as unknown as new (options: Record<string, unknown>) => PdfDoc;
  } catch {
    throw new NFeError('pdfkit nao esta instalado. Instale com: npm install pdfkit');
  }
}

function fmtDoc(doc: string): string {
  const d = doc ?? '';
  if (/^\d{11}$/.test(d)) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (/^[0-9A-Z]{14}$/.test(d)) return d.replace(/(.{2})(.{3})(.{3})(.{4})(.{2})/, '$1.$2.$3/$4-$5');
  return d;
}

function fmtNum(v: string | number, casas = 2): string {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return String(v ?? '');
  return n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

/**
 * DANFE Simplificado e DANFE Simplificado – Etiqueta em bobina/etiqueta (largura ≥ 55 mm),
 * fonte ≥ 6 pt e títulos em negrito/caixa alta, com chave, código de barras e protocolo.
 */
export class DanfeSimplificadoGenerator {
  async generate(d: DanfeSimplificadoData, opcoes: DanfeSimplificadoOpcoes = {}): Promise<Buffer> {
    const formato = opcoes.formato ?? 'simplificado';
    const larguraMm = opcoes.larguraMm ?? 80;
    if (larguraMm < 55) throw new NFeError('DANFE Simplificado: largura minima de 55 mm');
    if (formato === 'simplificado' && (d.tipoEmissao === '4' || d.tipoEmissao === '5')) {
      throw new NFeError(
        'DANFE Simplificado nao e admitido em contingencia EPEC ou formulario de seguranca (MOC Anexo II, 3.11); use a etiqueta ou o DANFE normal'
      );
    }
    if (formato === 'etiqueta' && d.tipoEmissao === '4' && !opcoes.protocoloEpec) {
      throw new NFeError('DANFE Simplificado - Etiqueta em EPEC: informe protocoloEpec (NT 2020.004)');
    }
    if (d.tipoEmissao !== '4' && !d.protocolo) {
      throw new NFeError('DANFE Simplificado: XML sem protocolo de autorizacao (use o nfeProc)');
    }

    const PdfDocument = await loadPdfKit();
    const largura = larguraMm * MM;
    // 1ª passada num papel alto para medir; a 2ª gera o PDF com a altura exata (bobina).
    const medida = new PdfDocument({ size: [largura, 14400], margin: 0 });
    const altura = this.render(medida, d, formato, opcoes, largura) + M;
    medida.end();
    const doc = new PdfDocument({ size: [largura, altura], margin: 0, autoFirstPage: true });
    const chunks: Buffer[] = [];
    doc.on('data', (c: unknown) => chunks.push(c as Buffer));
    const fim = new Promise<Buffer>((ok) => doc.on('end', () => ok(Buffer.concat(chunks))));
    this.render(doc, d, formato, opcoes, largura);
    doc.end();
    return fim;
  }

  private render(
    doc: PdfDoc,
    d: DanfeSimplificadoData,
    formato: FormatoDanfeSimplificado,
    o: DanfeSimplificadoOpcoes,
    largura: number
  ): number {
    const W = largura - M * 2;
    let y = M;
    const titulo = (t: string): void => {
      doc.font('Helvetica-Bold').fontSize(FT).text(t.toUpperCase(), M, y, { width: W });
      y += LH - 1;
    };
    const linha = (t: string, bold = false): void => {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(F);
      doc.text(t, M, y, { width: W });
      y += doc.heightOfString(t, { width: W }) + 1;
    };
    const separador = (): void => {
      y += 2;
      doc.lineWidth(0.5).moveTo(M, y).lineTo(M + W, y).stroke();
      y += 3;
    };

    doc.font('Helvetica-Bold').fontSize(9);
    const cab = formato === 'etiqueta' ? 'DANFE SIMPLIFICADO - ETIQUETA' : 'DANFE SIMPLIFICADO';
    doc.text(cab, M, y, { width: W, align: 'center' });
    y += 12;

    // Chave, código de barras e protocolo (canto superior)
    titulo('Chave de acesso');
    linha(formatarChave(d.chaveAcesso));
    this.codigoBarras(doc, d.chaveAcesso, M, y, W, 28);
    y += 32;
    if (d.tipoEmissao === '4') {
      titulo('Protocolo de autorizacao do EPEC');
      linha(o.protocoloEpec ?? '');
    } else {
      titulo('Protocolo de autorizacao de uso');
      linha(`${d.protocolo} ${d.dataAutorizacao}`.trim());
    }
    separador();

    titulo('Emitente');
    linha(d.emitente.nome, true);
    linha(`CNPJ/CPF ${fmtDoc(d.emitente.cnpj)}  IE ${d.emitente.ie || 'ISENTO'}  UF ${d.emitente.uf}`);
    separador();

    titulo('Dados da NF-e');
    linha(`${d.tipoOperacao === 'ENTRADA' ? '0 - ENTRADA' : '1 - SAIDA'}   SERIE ${d.serie}   N. ${d.numero}`);
    linha(`EMISSAO ${d.dataEmissao}`);
    separador();

    titulo('Destinatario / remetente');
    linha(d.destinatario.nome || 'CONSUMIDOR NAO IDENTIFICADO', true);
    const ie = formato === 'etiqueta' && d.destinatario.ie ? `  IE ${d.destinatario.ie}` : '';
    linha(`CNPJ/CPF ${fmtDoc(d.destinatario.cnpjCpf)}${ie}  UF ${d.destinatario.uf}`);

    if (formato === 'simplificado') {
      separador();
      titulo('Produtos / servicos');
      for (const p of d.produtos) {
        linha(p.descricao);
        linha(`${fmtNum(p.quantidade, 4)} ${p.unidade} x ${fmtNum(p.valorUnitario, 2)} = ${fmtNum(p.valorTotal, 2)}`);
      }
    }

    if (!(formato === 'etiqueta' && o.ocultarValorTotal)) {
      separador();
      doc.font('Helvetica-Bold').fontSize(8);
      // vNFTot, quando informado, é o valor total da nota (NT 2026.010, item 4.11).
      const total = d.totais.valorTotalComTributos ?? d.totais.valorNfe;
      doc.text(`VALOR TOTAL DA NOTA  R$ ${fmtNum(total, 2)}`, M, y, { width: W });
      y += 11;
    }
    return y;
  }

  private codigoBarras(doc: PdfDoc, chave: string, x: number, y: number, maxW: number, h: number): void {
    const bars = encodeChaveAcesso(chave);
    const s = maxW / getBarcodeWidth(bars);
    for (const bar of bars) {
      if (bar.isBar) doc.rect(x + bar.x * s, y, bar.width * s, h).fill('black');
    }
  }
}
