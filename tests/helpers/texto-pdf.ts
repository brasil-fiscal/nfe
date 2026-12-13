import { inflateSync } from 'node:zlib';

/** Linhas de texto do PDF (pdfkit grava fontes padrão em hex WinAnsi, em streams deflate). */
export function textoDoPdf(pdf: Buffer): string[] {
  const s = pdf.toString('latin1');
  const linhas: string[] = [];
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const ini = m.index + m[0].length;
    let conteudo: string;
    try {
      conteudo = inflateSync(pdf.subarray(ini, s.indexOf('endstream', ini))).toString('latin1');
    } catch {
      continue;
    }
    for (const tj of conteudo.match(/\[[^\]]*\]\s*TJ/g) ?? []) {
      const hex = (tj.match(/<([0-9a-f]+)>/g) ?? []).map((h) => h.slice(1, -1)).join('');
      linhas.push(Buffer.from(hex, 'hex').toString('latin1'));
    }
  }
  return linhas;
}
