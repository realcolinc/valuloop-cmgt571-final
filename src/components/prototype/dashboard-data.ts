import type { getSubscriptions } from '@/lib/subscriptions.functions';
import { monthlyCents, includedInMonthlyTotal } from '@/lib/subscription-rules';
import { actionProjectsRenewal, currentAction, projectedSubscription } from '@/lib/action-rules';
import { receiptNumber } from '@/lib/subscription-identity';

export type DashboardData = Awaited<ReturnType<typeof getSubscriptions>>;
export type DashboardSubscription = DashboardData['subscriptions'][number];
export type DashboardInsight = { id: string; subscription: DashboardSubscription; title: string; text: string; impact: number; currency: string | null; overlap: boolean; recommendation: boolean; related?: DashboardSubscription; lines?: [string, string][] };
export const dashboardMoney = (cents: number | null, currency: string | null = 'USD'): string => {
  if (cents === null || !currency) return 'Unknown';
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100); } catch { return 'Unknown'; }
};
export const categoryNames = ['AI tools', 'Streaming & music', 'Productivity', 'Apps', 'Product subscriptions', 'Payment plans', 'Other'] as const;
function category(s: DashboardSubscription | undefined): string {
  if (!s) return 'Other';
  if (s.record_kind === 'payment_plan') return 'Payment plans';
  const value = `${s.category ?? ''} ${s.merchant}`;
  if (/AI assistant|AI tools|Claude|ChatGPT|OpenAI/i.test(value)) return 'AI tools';
  if (/Streaming|Music|YouTube|Spotify|Netflix|Hulu|Disney/i.test(value)) return 'Streaming & music';
  if (/Productivity|Design|Canva|Adobe|Notion|Dropbox/i.test(value)) return 'Productivity';
  if (/Product subscriptions|Lovable/i.test(value)) return 'Product subscriptions';
  if (/Apps|bilibili|Duolingo|Headspace|iCloud/i.test(value) || s.billing_source === 'apple' || s.billing_source === 'google_play') return 'Apps';
  return 'Other';
}
export function dashboardSummary(data: DashboardData | undefined, today = new Date().toISOString().slice(0, 10)) {
  const subs = data?.subscriptions ?? [];
  const actions = data?.actions ?? [];
  const projected = subs.map(s => projectedSubscription(s, actions, today)).filter(s => actionProjectsRenewal(currentAction(actions, s.id), today));
  const active = projected.filter(includedInMonthlyTotal);
  const totals = new Map<string, number>();
  let unknown = 0;
  for (const s of active) {
    const cents = monthlyCents(s.amount, s.billing_period, s.period_days);
    if (cents === null || !s.currency) { unknown++; continue; }
    totals.set(s.currency, (totals.get(s.currency) ?? 0) + cents);
  }
  const horizon = new Date(Date.parse(`${today}T00:00:00Z`) + 7 * 86400000).toISOString().slice(0, 10);
  const renewing = active.filter(s => s.next_renewal_date && s.next_renewal_date >= today && s.next_renewal_date <= horizon);
  const month = today.slice(0, 7);
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(Number(today.slice(0,4)), Number(today.slice(5,7)) - 6 + i, 1)).toISOString().slice(0,7));
  const categories = new Map<string, number>(categoryNames.map(n => [n, 0]));
  const history = new Map<string, number>(months.map(n => [n, 0]));
  const seen = new Set<string>();
  const receipts: DashboardData['evidence'] = [];
  for (const e of [...(data?.evidence ?? [])].sort((a,b) => Number(Boolean(b.receipt_date && b.receipt_amount !== null && b.receipt_currency)) - Number(Boolean(a.receipt_date && a.receipt_amount !== null && a.receipt_currency)) || a.id.localeCompare(b.id))) {
    if (!subs.some(s => s.id === e.subscription_id)) continue;
    const invoice = receiptNumber(`${e.email_subject}\n${e.snippet}`);
    const key = invoice ? `${e.subscription_id}:invoice:${invoice}` : `${e.subscription_id}:${e.receipt_date}:${e.receipt_amount}:${e.receipt_currency}:${e.snippet.trim() || e.message_id}`;
    if (seen.has(key)) continue;
    seen.add(key); receipts.push(e);
  }
  let charged = 0; let receiptCount = 0;
  for (const e of receipts) {
    if (!e.receipt_date || e.receipt_amount === null || e.receipt_currency !== 'USD') continue;
    const key = e.receipt_date.slice(0,7);
    if (history.has(key)) history.set(key, (history.get(key) ?? 0) + e.receipt_amount);
    if (key === month) { charged += e.receipt_amount; receiptCount++; const name = category(subs.find(s => s.id === e.subscription_id)); categories.set(name, (categories.get(name) ?? 0) + e.receipt_amount); }
  }
  const saved = new Map<string, number>();
  for (const s of subs) {
    const action = currentAction(actions, s.id);
    const cancelled = s.status === 'cancelled' || (action?.kind === 'cancel' && action.state === 'reported' && !actionProjectsRenewal(action, today));
    const cents = monthlyCents(s.amount, s.billing_period, s.period_days);
    if (cancelled && cents !== null && cents > 0 && s.currency) saved.set(s.currency, (saved.get(s.currency) ?? 0) + cents);
  }
  const insights: DashboardInsight[] = [];
  const unacted = (s: DashboardSubscription) => !s.user_decision && !actions.some(a => a.subscription_id === s.id && ['pending','reported'].includes(a.state));
  const add = (s: DashboardSubscription, id: string, title: string, text: string, impact = 0, recommendation = false) => {
    if (!unacted(s)) return;
    insights.push({ id: `${s.id}:${id}`, subscription: s, title, text, impact: s.must_keep ? 0 : impact, currency: s.currency, overlap: false, recommendation: recommendation && !s.must_keep });
  };
  const youtube = active.find(s => /^youtube$/i.test(s.merchant) && /premium/i.test(s.plan_name ?? ''));
  if (youtube) for (const other of active.filter(s => /^spotify(?: premium)?$|^apple(?: music)?$/i.test(s.merchant) && (/spotify|music/i.test(`${s.merchant} ${s.plan_name ?? ''}`)))) {
    if (!unacted(youtube) || !unacted(other)) continue;
    const a = monthlyCents(youtube.amount, youtube.billing_period, youtube.period_days), b = monthlyCents(other.amount, other.billing_period, other.period_days);
    const same = Boolean(youtube.currency && youtube.currency === other.currency);
    const cheaper = a !== null && b !== null ? (a <= b ? youtube : other) : null;
    const impact = same && a !== null && b !== null && cheaper && !cheaper.must_keep ? Math.min(a,b) * 12 : 0;
    insights.push({id: `${youtube.id}:${other.id}:music`, subscription: other, related: youtube, title: 'Possible music-service overlap', text: `YouTube Premium includes YouTube Music; ${other.merchant} is also active. Usage not measured yet.`, currency: same ? other.currency : null, impact, overlap: true, recommendation: impact > 0, lines: [['YouTube Premium', `${dashboardMoney(a,youtube.currency)}/mo`], [other.merchant, `${dashboardMoney(b,other.currency)}/mo`], ['Combined cost', same && a !== null && b !== null ? `${dashboardMoney(a+b,other.currency)}/mo` : 'Unknown'], ['Potential annual savings', dashboardMoney(impact, same ? other.currency : 'USD')]] });
  }
  for (const s of projected.filter(s => s.status === 'active')) {
    if (s.possible_duplicate) add(s,'duplicate','Possible duplicates','Saved receipts flag a possible duplicate. Review the source emails before making any change.');
    const paid = receipts.filter(e => e.subscription_id === s.id && e.receipt_date && e.receipt_amount !== null && e.receipt_currency === s.currency).sort((a,b) => (a.receipt_date ?? '').localeCompare(b.receipt_date ?? ''));
    const latest = paid.at(-1); const previous = latest ? paid.slice(0,-1).reverse().find(e => e.receipt_date !== latest.receipt_date && e.receipt_amount !== latest.receipt_amount) : undefined;
    if (latest && previous && latest.receipt_amount !== null && previous.receipt_amount !== null) add(s,'price','Price change between receipts',`${dashboardMoney(previous.receipt_amount,s.currency)} → ${dashboardMoney(latest.receipt_amount,s.currency)} · ${previous.receipt_date} → ${latest.receipt_date}. ${latest.receipt_amount < previous.receipt_amount ? 'Price drop · informational, no savings claimed.' : 'Check whether the plan or billing period changed.'}`);
    if (s.record_kind === 'payment_plan') { add(s,'plan','Payment plan',`Remaining balance: ${dashboardMoney(s.remaining_balance,s.currency)}. Not included in monthly subscription totals.`,0); continue; }
    const monthly = monthlyCents(s.amount,s.billing_period,s.period_days);
    const plan = (value: string) => value.toLowerCase().replace(s.merchant.toLowerCase(),'').trim();
    const listed = (data?.prices ?? []).filter(p => p.merchant.toLowerCase() === s.merchant.toLowerCase() && p.currency === s.currency).find(p => plan(p.plan_name) === plan(s.plan_name ?? '') || (/^youtube$/i.test(s.merchant) && plan(s.plan_name ?? '') === 'premium' && plan(p.plan_name) === 'premium individual'));
    const price = listed ? monthlyCents(listed.amount,listed.billing_period) : null;
    if (!s.must_keep && monthly !== null && price !== null && monthly > price && listed) add(s,'listed','Check your plan',`${dashboardMoney(monthly,s.currency)}/mo vs listed ${dashboardMoney(price,s.currency)}/mo · may include tax, a different plan or billing channel. Source: ${listed.source_url}`, (monthly-price)*12,true);
    if (renewing.some(x => x.id === s.id)) add(s,'renewal','Renewal in the next 7 days',`${s.next_renewal_date}${s.renewal_estimated ? ' · Est.' : ''} · ${dashboardMoney(s.amount,s.currency)}. Based on saved receipt evidence.`);
  }
  const potential = new Map<string, number>();
  for (const i of insights) if (i.impact > 0 && i.currency) potential.set(i.currency,(potential.get(i.currency) ?? 0)+i.impact);
  return { active, totals, unknown, renewing, charged, receiptCount, saved, categories, history, insights, potential, recommendations: insights.length, overlaps: insights.filter(i => i.overlap).length, missingReceipts: receipts.filter(e => !e.receipt_date || e.receipt_amount === null || !e.receipt_currency).length };
}
export const dashboardTotals = (totals: Map<string, number>) => [...totals].map(([c,n]) => dashboardMoney(n,c)).join(' + ') || '$0.00';