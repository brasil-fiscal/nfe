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

/** Item com o grupo ICMS: o normal ou o ICMS previsto do pagamento antecipado. */
const temIcms = (p: NFeProps['produtos'][number]): boolean =>
  p.icms !== undefined || p.icmsPrevistoPagamentoAntecipado !== undefined;

/** NT 2026.008: grupo ICMSPrevistoPagtoAntecip (regras NB01-10 e NB01-20). */
export function validarPagamentoAntecipado(nfe: NFeProps): string[] {
  const erros: string[] = [];
  const usa = nfe.produtos.some((p) => p.icmsPrevistoPagamentoAntecipado !== undefined);
  if (!usa) return erros;
  if ((nfe.identificacao.modelo ?? '55') === '65') {
    erros.push('icmsPrevistoPagamentoAntecipado não pode ser usado em NFC-e (regra NB01-10)');
  }
  const antecipado =
    nfe.identificacao.tipoNotaDebito === '06' || nfe.identificacao.compraGovernamental?.tipoOperacao === 4;
  if (!antecipado) {
    erros.push(
      'icmsPrevistoPagamentoAntecipado só em nota de pagamento antecipado: tipoNotaDebito 06 ou tpOperGov 4 (regra NB01-20)'
    );
  }
  return erros;
}

export function validarRegrasIbsCbsExclusivo(nfe: NFeProps): string[] {
  const erros: string[] = [...validarPagamentoAntecipado(nfe)];
  if (nfe.emitente && Boolean(nfe.emitente.cnpj) === Boolean(nfe.emitente.cpf)) {
    erros.push('emitente: informe o CNPJ ou o CPF, só um dos dois');
  }

  if (!semIeDoEmitente(nfe)) {
    nfe.produtos.forEach((p, i) => {
      if (!temIcms(p) && !p.issqn) {
        erros.push(`produtos[${i}]: informe icms ou issqn (B25-90); só o contribuinte exclusivo do IBS/CBS, sem IE, dispensa o ICMS`);
      }
    });
    return erros;
  }

  if ((nfe.identificacao.modelo ?? '55') === '65') {
    erros.push('NFC-e não pode ser emitida sem a IE do emitente (NT 2026.007, regra C17-42)');
  }
  if (!nfe.emitente.cnpj) {
    erros.push('emitente sem IE (contribuinte exclusivo do IBS/CBS) precisa do CNPJ (regra C17-43)');
  }
  if (nfe.emitente.inscricaoEstadualST) {
    erros.push('emitente sem IE (contribuinte exclusivo do IBS/CBS) não pode informar IEST (regra C18-50)');
  }
  nfe.produtos.forEach((p, i) => {
    if (!p.ibsCbs) {
      erros.push(`produtos[${i}]: grupo IBS/CBS obrigatório para emitente sem IE (regra UB12-11)`);
    }
    if (!excecaoIcms(nfe) && (temIcms(p) || p.icmsUfDest)) {
      erros.push(`produtos[${i}]: emitente sem IE não pode informar ICMS nem ICMS interestadual (regra N01-10)`);
    }
  });
  return erros;
}
