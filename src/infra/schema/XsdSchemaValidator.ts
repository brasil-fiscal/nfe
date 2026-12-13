import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  SchemaValidator,
  ValidationResult,
  ValidationError
} from '@nfe/contracts/SchemaValidator';

const DEFAULT_SCHEMAS_DIR = resolve(__dirname, '..', '..', '..', 'schemas');

/**
 * Documentos da NFe que podem ser validados contra o XSD oficial.
 *
 * Cada tipo aponta para o schema raiz correspondente no pacote da SEFAZ. Os
 * eventos com envelope proprio (cancelamento, CC-e, manifestacao, EPEC) tem o
 * mesmo elemento raiz `envEvento`, mas schemas diferentes para o `detEvento`.
 */
export type SchemaDocument =
  | 'nfe'
  | 'enviNFe'
  | 'procNFe'
  | 'inutilizacao'
  | 'procInutNFe'
  | 'evento'
  | 'procEvento'
  | 'cancelamento'
  | 'cancelamentoSubstituicao'
  | 'cartaCorrecao'
  | 'manifestacao'
  | 'epec'
  | 'comprovanteEntrega'
  | 'insucessoEntrega'
  | 'atorInteressado'
  | 'consultaProtocolo'
  | 'consultaStatus'
  | 'consultaCadastro'
  | 'consultaRecibo'
  | 'consultaGTIN'
  | 'distribuicaoDFe'
  | 'downloadNFe';

const SCHEMA_FILES: Record<SchemaDocument, string> = {
  nfe: 'nfe_v4.00.xsd',
  enviNFe: 'enviNFe_v4.00.xsd',
  procNFe: 'procNFe_v4.00.xsd',
  inutilizacao: 'inutNFe_v4.00.xsd',
  procInutNFe: 'procInutNFe_v4.00.xsd',
  evento: 'envEvento_v1.00.xsd',
  procEvento: 'procEventoNFe_v1.00.xsd',
  cancelamento: 'envEventoCancNFe_v1.00.xsd',
  cancelamentoSubstituicao: 'envEventoCancSubst_v1.00.xsd',
  cartaCorrecao: 'envCCe_v1.00.xsd',
  manifestacao: 'envConfRecebto_v1.00.xsd',
  epec: 'envEPEC_v1.00.xsd',
  comprovanteEntrega: 'envEventoEntregaNFe_v1.00.xsd',
  insucessoEntrega: 'envEventoInsucessoNFe_v1.00.xsd',
  atorInteressado: 'envEventoAtorInteressado_v1.00.xsd',
  consultaProtocolo: 'consSitNFe_v4.00.xsd',
  consultaStatus: 'consStatServ_v4.00.xsd',
  consultaCadastro: 'consCad_v2.00.xsd',
  consultaRecibo: 'consReciNFe_v4.00.xsd',
  consultaGTIN: 'consGTIN_v1.00.xsd',
  distribuicaoDFe: 'distDFeInt_v1.01.xsd',
  downloadNFe: 'downloadNFe_v1.00.xsd'
};

export type XsdSchemaValidatorOptions = {
  readonly schemasDir?: string;
  readonly document?: SchemaDocument;
};

export class XsdSchemaValidator implements SchemaValidator {
  private readonly schemasDir: string;
  private readonly document: SchemaDocument;

  /**
   * @param options Diretorio dos schemas e documento padrao. Por compatibilidade,
   *   tambem aceita apenas o diretorio como string.
   */
  constructor(options?: string | XsdSchemaValidatorOptions) {
    const opts = typeof options === 'string' ? { schemasDir: options } : (options ?? {});

    this.schemasDir = opts.schemasDir ?? DEFAULT_SCHEMAS_DIR;
    this.document = opts.document ?? 'nfe';
  }

  /**
   * Caminho do XSD raiz de um documento.
   */
  schemaPathFor(document: SchemaDocument): string {
    const file = SCHEMA_FILES[document];

    if (!file) {
      throw new Error(`Documento sem schema mapeado: ${document}`);
    }

    return resolve(this.schemasDir, file);
  }

  /**
   * @param document Sobrescreve o documento padrao do validador.
   */
  validate(xml: string, document?: SchemaDocument): ValidationResult {
    return this.validateAgainst(xml, this.schemaPathFor(document ?? this.document));
  }

  /**
   * Valida um evento (`<evento>` ou `<envEvento>`) em duas partes: a geral, contra
   * o `envEvento_v1.00.xsd`, e o `detEvento`, contra o `eTTTTTT_v1.00.xsd` do tipo
   * de evento (EPEC usa a variante NF-e ou NFC-e pelo modelo da chave). Sem o XSD
   * específico no pacote (eventos de NT ainda sem schema), só a parte geral é
   * validada e `detEventoSemSchema` vem `true`.
   */
  validateEvento(xml: string): ValidationResult & { readonly detEventoSemSchema: boolean } {
    const ns = 'http://www.portalfiscal.inf.br/nfe';
    const evento = xml.replace(/<\?xml[^?]*\?>\s*/g, '');
    const env = evento.includes('<envEvento')
      ? evento
      : `<envEvento versao="1.00" xmlns="${ns}"><idLote>1</idLote>${evento}</envEvento>`;
    const geral = this.validate(env, 'evento');

    const tp = /<tpEvento>(\d{6})<\/tpEvento>/.exec(evento)?.[1];
    const modelo = /<chNFe>\d{20}(\d{2})/.exec(evento)?.[1];
    const det = /<detEvento\b[\s\S]*?<\/detEvento>/.exec(evento)?.[0];
    const arquivo =
      tp === '110140' ? `e110140${modelo === '65' ? 'NFCe' : 'NFe'}_v1.00.xsd` : `e${tp}_v1.00.xsd`;
    const schema = resolve(this.schemasDir, arquivo);
    if (!tp || !det || !existsSync(schema)) {
      return { ...geral, detEventoSemSchema: true };
    }

    const especifico = this.validateAgainst(
      det.replace(/^<detEvento\b(?![^>]*xmlns=)/, `<detEvento xmlns="${ns}"`),
      schema
    );
    const errors = [...geral.errors, ...especifico.errors];
    return { valid: geral.valid && especifico.valid, errors, detEventoSemSchema: false };
  }

  private validateAgainst(xml: string, schemaPath: string): ValidationResult {
    try {
      execFileSync(
        'xmllint',
        ['--noout', '--schema', schemaPath, '-'],
        {
          input: xml,
          stdio: ['pipe', 'pipe', 'pipe'],
          encoding: 'utf-8'
        }
      );

      return { valid: true, errors: [] };
    } catch (error: unknown) {
      const stderr = this.extractStderr(error);

      if (!stderr) {
        throw error;
      }

      const errors = this.parseErrors(stderr);

      if (errors.length === 0 && !stderr.includes('validates')) {
        throw error;
      }

      return { valid: false, errors };
    }
  }

  private extractStderr(error: unknown): string | null {
    if (
      error !== null &&
      typeof error === 'object' &&
      'stderr' in error &&
      typeof (error as Record<string, unknown>).stderr === 'string'
    ) {
      return (error as Record<string, unknown>).stderr as string;
    }
    return null;
  }

  private parseErrors(stderr: string): ValidationError[] {
    const errors: ValidationError[] = [];
    const lines = stderr.split('\n');

    for (const line of lines) {
      const match = line.match(
        /^-:(\d+):\s*element\s+(\S+):\s*Schemas validity error\s*:\s*(.+)$/
      );

      if (match) {
        errors.push({
          field: match[2],
          message: match[3].trim()
        });
      }
    }

    return errors;
  }
}
