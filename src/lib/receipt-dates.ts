import { parseDate } from './subscription-rules';
/** Only a labelled receipt/invoice/payment date; forwarding headers and delivery dates are not receipt facts. */
export function extractReceiptDate(text: string): string | null {
  const lines = [...text.matchAll(/(?:receipt date|invoice date|date (?:paid|of (?:payment|issue))|paid on|charged on|payment date|收据日期|发票日期|付款日期)\s*[:：\-]?\s*([^\n]+)/gi)];
  return lines.map(m=>parseDate(m[1] ?? '')).find((date):date is string=>Boolean(date)) ?? null;
}
export function firstReceipt(evidence: {receipt_date:string|null}[]) {
  return evidence.flatMap(e=>e.receipt_date ? [e.receipt_date] : []).sort()[0] ?? null;
}