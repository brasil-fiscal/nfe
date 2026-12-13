import { SAMPLE_NFE_XML } from './sample-nfe';

/**
 * Mesma NF-e de exemplo com os grupos da Reforma Tributária (NT 2025.002/2026.010):
 * item 1 com redução de alíquota (gRed), item 2 com Imposto Seletivo, totais com
 * FCP, IBSCBSTot (incluindo monofasia) e ISTot. Valores fictícios.
 */
const IBSCBS_ITEM1 =
  '<IBSCBS><CST>200</CST><cClassTrib>200001</cClassTrib><gIBSCBS><vBC>1500.00</vBC>' +
  '<gIBSUF><pIBSUF>0.10</pIBSUF><gRed><pRedAliq>60.00</pRedAliq><pAliqEfet>0.04</pAliqEfet></gRed><vIBSUF>0.60</vIBSUF></gIBSUF>' +
  '<gIBSMun><pIBSMun>0.00</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>0.60</vIBS>' +
  '<gCBS><pCBS>0.90</pCBS><gRed><pRedAliq>60.00</pRedAliq><pAliqEfet>0.36</pAliqEfet></gRed><vCBS>5.40</vCBS></gCBS>' +
  '</gIBSCBS></IBSCBS>';

const IS_E_IBSCBS_ITEM2 =
  '<IS><CSTIS>000</CSTIS><cClassTribIS>000001</cClassTribIS><vBCIS>1000.00</vBCIS><pIS>2.50</pIS>' +
  '<uTrib>UN</uTrib><qTrib>5.0000</qTrib><vIS>25.00</vIS></IS>' +
  '<IBSCBS><CST>000</CST><cClassTrib>000001</cClassTrib><gIBSCBS><vBC>1000.00</vBC>' +
  '<gIBSUF><pIBSUF>0.10</pIBSUF><vIBSUF>1.00</vIBSUF></gIBSUF>' +
  '<gIBSMun><pIBSMun>0.00</pIBSMun><vIBSMun>0.00</vIBSMun></gIBSMun><vIBS>1.00</vIBS>' +
  '<gCBS><pCBS>0.90</pCBS><vCBS>9.00</vCBS></gCBS></gIBSCBS></IBSCBS>';

const TOTAIS_RTC =
  '<ISTot><vIS>25.00</vIS></ISTot>' +
  '<IBSCBSTot><vBCIBSCBS>2500.00</vBCIBSCBS>' +
  '<gIBS><gIBSUF><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vIBSUF>1.60</vIBSUF></gIBSUF>' +
  '<gIBSMun><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vIBSMun>0.00</vIBSMun></gIBSMun>' +
  '<vIBS>1.60</vIBS><vCredPres>0.00</vCredPres><vCredPresCondSus>0.00</vCredPresCondSus></gIBS>' +
  '<gCBS><vDif>0.00</vDif><vDevTrib>0.00</vDevTrib><vCBS>14.40</vCBS><vCredPres>0.00</vCredPres>' +
  '<vCredPresCondSus>0.00</vCredPresCondSus></gCBS>' +
  '<gMono><vIBSMono>3.00</vIBSMono><vCBSMono>7.00</vCBSMono><vIBSMonoReten>0.00</vIBSMonoReten>' +
  '<vCBSMonoReten>0.00</vCBSMonoReten><vIBSMonoRet>0.00</vIBSMonoRet><vCBSMonoRet>0.00</vCBSMonoRet></gMono>' +
  '</IBSCBSTot>';

let xml = SAMPLE_NFE_XML;
let n = 0;
xml = xml.replace(/<\/COFINS>\n<\/imposto>/g, () => {
  n += 1;
  return n === 1 ? `</COFINS>\n${IBSCBS_ITEM1}\n</imposto>` : `</COFINS>\n${IS_E_IBSCBS_ITEM2}\n</imposto>`;
});
xml = xml.replace('<vFCP>0.00</vFCP>', '<vFCP>12.34</vFCP>');
xml = xml.replace('</ICMSTot>\n</total>', `</ICMSTot>\n${TOTAIS_RTC}\n</total>`);
xml = xml.replace('<CRT>1</CRT>', '<CRT>3</CRT>');

export const SAMPLE_NFE_RTC_XML = xml;
