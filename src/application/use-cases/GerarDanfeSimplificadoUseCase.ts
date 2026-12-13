import { NFeError } from '@nfe/shared/errors/NFeError';
import { parseNFeXml } from '@nfe/infra/danfe/xml-parser';
import {
  DanfeSimplificadoGenerator,
  DanfeSimplificadoOpcoes
} from '@nfe/infra/danfe/DanfeSimplificadoGenerator';

export type {
  DanfeSimplificadoOpcoes,
  FormatoDanfeSimplificado
} from '@nfe/infra/danfe/DanfeSimplificadoGenerator';

/**
 * DANFE Simplificado (MOC Anexo II, 3.11) ou DANFE Simplificado – Etiqueta
 * (NT 2020.004) a partir do XML autorizado (nfeProc). Requer pdfkit.
 */
export class GerarDanfeSimplificadoUseCase {
  private readonly generator = new DanfeSimplificadoGenerator();

  async execute(xml: string, opcoes: DanfeSimplificadoOpcoes = {}): Promise<Buffer> {
    if (!xml || !xml.includes('<infNFe')) {
      throw new NFeError('XML invalido: deve conter elemento <infNFe>');
    }
    const tipoEmissao = /<tpEmis>(\d)<\/tpEmis>/.exec(xml)?.[1];
    return this.generator.generate({ ...parseNFeXml(xml), tipoEmissao }, opcoes);
  }
}
