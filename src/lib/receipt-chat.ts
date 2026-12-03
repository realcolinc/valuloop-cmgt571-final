export type ChatRecord = {
  id: string;
  merchant: string;
  plan_name: string | null;
  status: string;
  next_renewal_date: string | null;
  charge_date: string | null;
};
export function receiptChatIntent(text: string) {
  const t = text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    /how much.*(?:subscription|spend)|monthly.*(?:subscription|cost|total)|subscription.*(?:spend|cost|total)/.test(
      t,
    )
  )
    return "spending";
  if (/subscription status|how many.*subscription|active subscription/.test(t)) return "status";
  if (/renew|next charge/.test(t)) return "renewals";
  if (/why|forgot|forget|when did|what is|what s|where.*(?:find|found)|what.*charge/.test(t))
    return "evidence";
  return "fallback";
}
export function resolveReceipt(text: string, subs: ChatRecord[], context: string[]) {
  const t = text.toLowerCase();
  const named = subs.filter(
    (s) =>
      t.includes(s.merchant.toLowerCase()) ||
      (s.plan_name && t.includes(s.plan_name.toLowerCase())),
  );
  if (named.length) return named.map((s) => s.id);
  // An explicit unknown service must not be mistaken for a pronoun reference.
  if (!/\b(this|it|that|subscribe|subscribed)\b/i.test(text)) return [];
  return subs.filter((s) => context.includes(s.id)).map((s) => s.id);
}
