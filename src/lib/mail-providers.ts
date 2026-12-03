import { z } from "zod";
export const connectorSchema = z.enum(["google_mail", "microsoft_outlook"]);
export type MailConnector = z.infer<typeof connectorSchema>;
export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/gmail.readonly",
];
export const MICROSOFT_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "User.Read",
  "Mail.Read",
];
export function mailScopes(id: MailConnector) {
  return id === "google_mail" ? GOOGLE_SCOPES : MICROSOFT_SCOPES;
}
export function mailName(id: string) {
  return id === "microsoft_outlook" ? "Outlook" : "Gmail";
}
export const OUTLOOK_RECEIPT_SEARCH =
  '"subject:paid OR subject:收据 OR subject:付款 OR subject:订阅 OR subject:发票 OR subject:receipt OR subject:invoice OR subject:subscription OR subject:renewal OR subject:renews OR subject:your plan OR subject:payment confirmation OR subject:payment received OR subject:order confirmation"';
export function possibleDuplicate(
  a: {
    id: string;
    merchant: string;
    status: string;
    billing_source: string;
    account_email: string;
    charge_date: string | null;
    next_renewal_date: string | null;
  },
  b: typeof a,
) {
  return (
    a.id !== b.id &&
    a.status === "active" &&
    b.status === "active" &&
    a.merchant.toLowerCase() === b.merchant.toLowerCase() &&
    (a.billing_source !== b.billing_source ||
      a.account_email.toLowerCase() !== b.account_email.toLowerCase()) &&
    Boolean(
      a.charge_date &&
      a.next_renewal_date &&
      b.charge_date &&
      b.next_renewal_date &&
      a.charge_date < b.next_renewal_date &&
      b.charge_date < a.next_renewal_date,
    )
  );
}
