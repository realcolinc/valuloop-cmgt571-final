import { monthlyCents } from "./subscription-rules";
export const contextPurposes = [
  "Work",
  "School",
  "Family sharing",
  "Storage",
  "Occasional essential use",
] as const;
export type Decision = "keep" | "downgrade" | "pause" | "cancel";
export function decisionIsApproved(decision: Decision | undefined, approved: boolean | undefined) {
  return !decision || decision === "keep" || approved === true;
}
export type ReceiptSubscription = {
  id: string;
  merchant: string;
  plan_name: string | null;
  amount: number | null;
  currency: string | null;
  billing_period: string;
  period_days: number | null;
  category: string | null;
  status: string;
  must_keep: boolean;
  context_purposes: string[];
};
export type PlanPrice = {
  merchant: string;
  plan_name: string;
  amount: number;
  currency: string;
  billing_period: string;
  source_url: string;
};
export function hasRecommendationDetail(s: Pick<ReceiptSubscription, "merchant" | "plan_name">) {
  return (
    /^(youtube|claude|spotify)$/i.test(s.merchant) &&
    (s.merchant.toLowerCase() !== "claude" || /pro/i.test(s.plan_name ?? ""))
  );
}
export function recommendation(
  s: ReceiptSubscription,
  all: ReceiptSubscription[],
  prices: PlanPrice[],
) {
  const monthly = monthlyCents(s.amount, s.billing_period, s.period_days);
  const official = prices.find(
    (p) => p.merchant.toLowerCase() === s.merchant.toLowerCase() && p.currency === s.currency,
  );
  const listed = official ? monthlyCents(official.amount, official.billing_period) : null;
  const overlap = s.category
    ? all.filter((x) => x.id !== s.id && x.status === "active" && x.category === s.category).length
    : 0;
  const score = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        70 +
          (monthly !== null && listed !== null ? (monthly <= listed ? 10 : -20) : 0) -
          Math.min(overlap, 3) * 10 +
          Math.min(s.context_purposes.length, 5) * 4 +
          (s.must_keep ? 30 : 0),
      ),
    ),
  );
  let title = "Keep";
  let explanation = "No change suggested. Confirm your plan and context before the next renewal.";
  let impact = 0;
  let decision: Decision = "keep";
  const name = s.merchant.toLowerCase();
  if (name === "youtube" && monthly !== null && listed !== null) {
    title = "Check your plan";
    decision = "downgrade";
    impact = Math.max(0, monthly - listed) * 12;
    explanation = `You're charged $${(monthly / 100).toFixed(2)}/mo. The listed US web price for YouTube Premium Individual is $${(listed / 100).toFixed(2)}/mo — the difference may be tax, a different plan, or app-store billing.`;
  } else if (name === "claude" && monthly !== null && listed === monthly) {
    title = "Tell us how you use it";
    explanation =
      "This matches the official Claude Pro price. We can't measure your usage yet, so mark what it's important for.";
  } else if (name === "spotify" && monthly !== null && listed !== null && monthly < listed) {
    title = "Keep — you're on a lower-priced plan";
    explanation = `You pay $${(monthly / 100).toFixed(2)}/mo, below Spotify's standard Individual price, likely a discounted or student plan. Check eligibility before it renews.`;
  } else if (monthly !== null && listed !== null && monthly > listed) {
    title = "Check your plan";
    decision = "downgrade";
    impact = (monthly - listed) * 12;
  } else if (monthly !== null) {
    const cheaper = prices
      .filter(
        (p) => p.merchant.toLowerCase() === name && p.currency === s.currency && p.amount < monthly,
      )
      .sort((a, b) => a.amount - b.amount)[0];
    if (cheaper) {
      title = "Consider downgrading";
      decision = "downgrade";
      impact = (monthly - cheaper.amount) * 12;
    }
  }
  if (s.must_keep) {
    title = "Keep";
    explanation = "You marked this subscription Must keep. No change is suggested.";
    impact = 0;
    decision = "keep";
  }
  const losses =
    name === "youtube"
      ? [
          "Ad-free viewing, background play and downloads may change with your plan.",
          "Your actual plan, tax and billing channel need confirmation before changing anything.",
        ]
      : name === "claude"
        ? [
            "Changing or cancelling may remove Pro limits and paid features.",
            "No loss is expected from keeping your current plan.",
          ]
        : [
            "Changing plans may affect Premium listening and downloads.",
            "A discounted price may not be available again if eligibility changes.",
          ];
  return {
    score,
    overlap,
    monthly,
    listed,
    official,
    title,
    explanation,
    impact,
    decision,
    losses,
  };
}
