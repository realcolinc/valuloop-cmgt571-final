/** Receipt identifiers are evidence, never part of the service's display name. */
export function cleanSubscriptionIdentity(merchant: string, plan: string | null) {
  const clean = (value: string) => value.replace(/\s*#\s*[\w-]+.*$/, "").trim();
  if (/^lovable(?:\b|$)/i.test(merchant)) return { merchant: "Lovable", plan: null };
  if (/高档充电P9-2连续包月/.test(`${merchant} ${plan ?? ""}`))
    return { merchant: "bilibili", plan: "高档充电 (Monthly)" };
  return { merchant: clean(merchant), plan: plan ? clean(plan) || null : null };
}
export function receiptNumber(text: string) {
  return /(?:invoice|receipt)\s*(?:number|no\.?|#|id)\s*[:#]?\s*([\w-]+)/i.exec(text)?.[1] ?? null;
}
export function mayRefreshReceipt(status: string | undefined) {
  return status === undefined || status === "active" || status === "needs_review";
}
type Charge = { id: string; pinned_to_home: boolean; next_renewal_date: string | null };
export function sortCharges<T extends Charge>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      (a.next_renewal_date ?? "9999-12-31").localeCompare(b.next_renewal_date ?? "9999-12-31") ||
      a.id.localeCompare(b.id),
  );
}
export function homeCharges<T extends Charge>(items: T[]): T[] {
  const sorted = sortCharges(items);
  const pinned = sorted.filter((s) => s.pinned_to_home).slice(0, 3);
  return sortCharges([
    ...pinned,
    ...sorted.filter((s) => !s.pinned_to_home).slice(0, 3 - pinned.length),
  ]);
}
