import {
  dashboardSummary,
  categoryNames,
  type DashboardData,
  type DashboardSubscription,
} from "./dashboard-data";
import { monthlyCents } from "@/lib/subscription-rules";

// Explicit Dashboard review window, independent of Home's live date and pin ordering.
export const dashboardWindow = { start: "2026-11-19", end: "2026-12-19", weekEnd: "2026-11-26" };
export function dashboardSubscriptions(data: DashboardData | undefined): DashboardSubscription[] {
  return dashboardSummary(data, dashboardWindow.start)
    .active.filter(
      (s) =>
        s.next_renewal_date &&
        s.next_renewal_date >= dashboardWindow.start &&
        s.next_renewal_date <= dashboardWindow.end,
    )
    .sort(
      (a, b) =>
        (a.next_renewal_date ?? "").localeCompare(b.next_renewal_date ?? "") ||
        a.id.localeCompare(b.id),
    );
}
export function dashboardPresentation(data: DashboardData | undefined) {
  const summary = dashboardSummary(data, dashboardWindow.start);
  const upcoming = dashboardSubscriptions(data);
  const categories = new Map<string, number>(categoryNames.map((name) => [name, 0]));
  for (const s of summary.active) {
    const amount = monthlyCents(s.amount, s.billing_period, s.period_days);
    if (amount === null || s.currency !== "USD") continue;
    const name = /claude|lovable|chatgpt|openai/i.test(s.merchant)
      ? "AI tools"
      : /youtube|spotify|bilibili|netflix|apple music/i.test(`${s.merchant} ${s.plan_name ?? ""}`)
        ? "Streaming & music"
        : /^apple$|icloud/i.test(s.merchant) || s.billing_source === "apple"
          ? "Apps"
          : /notion|canva|adobe|dropbox/i.test(s.merchant)
            ? "Productivity"
            : "Other";
    categories.set(name, (categories.get(name) ?? 0) + amount);
  }
  const youtube = (s: DashboardSubscription) => /^youtube$/i.test(s.merchant);
  const overlap = summary.insights.find(
    (i) => i.overlap && /^spotify(?: premium)?$/i.test(i.subscription.merchant),
  );
  const appleDuplicate = summary.insights.find(
    (i) => i.title === "Possible duplicates" && /^apple$/i.test(i.subscription.merchant),
  );
  const youtubeDuplicate = summary.insights.find(
    (i) => i.title === "Possible duplicates" && youtube(i.subscription),
  );
  const youtubePlan = summary.insights.find(
    (i) => i.title === "Check your plan" && youtube(i.subscription),
  );
  const insights = [overlap, appleDuplicate, youtubeDuplicate, youtubePlan].filter(
    (i) => i !== undefined,
  );
  const potential = new Map<string, number>();
  for (const i of insights)
    if (i.impact > 0 && i.currency)
      potential.set(i.currency, (potential.get(i.currency) ?? 0) + i.impact);
  return {
    ...summary,
    active: upcoming,
    activeCount: summary.active.length,
    totals: summary.totals,
    unknown: summary.unknown,
    categories,
    categoryTotal: [...categories.values()].reduce((a, b) => a + b, 0),
    renewing: upcoming.filter(
      (s) => s.next_renewal_date && s.next_renewal_date <= dashboardWindow.weekEnd,
    ),
    insights,
    potential,
    recommendations: insights.length,
    overlaps: insights.filter((i) => i.overlap).length,
  };
}
