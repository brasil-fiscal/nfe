import type { NFeProps } from '@nfe/domain/entities/NFe';

/**
 * Regras da NT 2026.007 (emissão por contribuinte exclusivo do IBS/CBS) e a
 * B25-90 (ICMS ou ISSQN obrigatório para quem tem IE). Pura, sem I/O.
 *
 * Contribuinte exclusivo = NF-e sem a IE do emitente (emit/IE ausente). A
 * autorização dele é sempre na SVRS (regra C17-11).
 */
export function semIeDoEmitente(nfe: Pick<NFeProps, 'emitente'>): boolean {
  // Sem o grupo emitente (ex.: XmlBuilder próprio que monta o XML de outra fonte)
  // não há como saber: não presume contribuinte exclusivo.
  return Boolean(nfe.emitente) && !nfe.emitente.inscricaoEstadual;
}

/** Devolução (finNFe=4) e nota de crédito tipo 03 podem trazer ICMS mesmo sem IE (N01-10). */
function excecaoIcms(nfe: NFeProps): boolean {
  return nfe.identificacao.finalidade === 4 || nfe.identificacao.tipoNotaCredito === '03';
}

export function validarRegrasIbsCbsExclusivo(nfe: NFeProps): string[] {
  const erros: string[] = [];

  if (!semIeDoEmitente(nfe)) {
    nfe.produtos.forEach((p, i) => {
      if (!p.icms && !p.issqn) {
        erros.push(`produtos[${i}]: informe icms ou issqn (B25-90); só o contribuinte exclusivo do IBS/CBS, sem IE, dispensa o ICMS`);
      }
    });
    return erros;
  }

  if ((nfe.identificacao.modelo ?? '55') === '65') {
    erros.push('NFC-e não pode ser emitida sem a IE do emitente (NT 2026.007, regra C17-42)');
  }
  if (nfe.emitente.inscricaoEstadualST) {
    erros.push('emitente sem IE (contribuinte exclusivo do IBS/CBS) não pode informar IEST (regra C18-50)');
  }
  nfe.produtos.forEach((p, i) => {
    if (!p.ibsCbs) {
      erros.push(`produtos[${i}]: grupo IBS/CBS obrigatório para emitente sem IE (regra UB12-11)`);
    }
    if (!excecaoIcms(nfe) && (p.icms || p.icmsUfDest)) {
      erros.push(`produtos[${i}]: emitente sem IE não pode informar ICMS nem ICMS interestadual (regra N01-10)`);
    }
  });
  return erros;
}
