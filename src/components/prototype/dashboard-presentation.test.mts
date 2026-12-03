import { expect, test } from 'bun:test';
import { dashboardPresentation, dashboardSubscriptions } from './dashboard-presentation';
import { dashboardSummary, type DashboardData, type DashboardSubscription } from './dashboard-data';

function sub(id: string, amount: number, date: string, extra: Partial<DashboardSubscription> = {}): DashboardSubscription {
  return { id, user_id:'owner', merchant:id, plan_name:null, amount, currency:'USD', billing_period:'monthly', period_days:null, status:'active', record_kind:'subscription', must_keep:false, context_purposes:[], user_decision:null, decision_at:null, recommendation_updated_at:null, account_email:'', billing_source:'direct', category:null, charge_date:null, confidence:1, duplicate_confidence:null, group_key:id, last_seen_at:'', merged_into:null, next_renewal_date:date, payment_method:null, pinned_to_home:false, possible_duplicate:false, previous_amount:null, receipt_number:null, remaining_balance:null, renewal_estimated:false, reviewed:true, ...extra };
}
function data(): DashboardData {
  return { subscriptions:[
    sub('Claude',2000,'2026-11-27',{plan_name:'Pro'}), sub('Apple',99,'2026-11-28',{possible_duplicate:true}),
    sub('Lovable',2500,'2026-11-29'), sub('Spotify',699,'2026-12-09'), sub('bilibili',199,'2026-12-10'),
    sub('YouTube',1899,'2026-11-17',{plan_name:'YouTube Premium',possible_duplicate:true}),
  ], evidence:[], actions:[], cancellations:[], sync:null, syncs:[], prices:[{id:'yt-price',merchant:'YouTube',plan_name:'Premium Individual',amount:1599,currency:'USD',billing_period:'monthly',region:'US',source_url:'https://www.youtube.com/premium',checked_at:'2026-11-18'}] };
}
test('Dashboard lists five upcoming subscriptions in date order and totals 5497 cents', () => {
  const d=data(); const s=dashboardPresentation(d);
  expect(s.active.map(s=>s.id)).toEqual(['Claude','Apple','Lovable','Spotify','bilibili']);
  expect(s.totals.get('USD')).toBe(5497); expect(s.renewing.length).toBe(0);
  expect(dashboardSummary(d).active.length).toBe(6);
});
test('Dashboard date window excludes past, far future, closed and payment-plan records', () => {
  const d=data(); d.subscriptions.push(sub('past',10,'2026-11-18'),sub('future',10,'2026-12-20'),sub('closed',10,'2026-11-25',{status:'cancelled'}),sub('plan',10,'2026-11-25',{record_kind:'payment_plan'}));
  expect(dashboardSubscriptions(d).map(s=>s.id)).toEqual(['Claude','Apple','Lovable','Spotify','bilibili']);
});
test('monthly categories use active prices without dated receipt evidence', () => {
  const s=dashboardPresentation(data());
  expect([...s.categories]).toEqual([['AI tools',4500],['Streaming & music',2797],['Productivity',0],['Apps',99],['Product subscriptions',0],['Payment plans',0],['Other',0]]);
  expect(s.categoryTotal).toBe(7396);
});
test('only the four requested insights remain in order with 11988 cents potential', () => {
  const s=dashboardPresentation(data());
  expect(s.insights.map(i=>[i.title,i.subscription.id,i.impact])).toEqual([
    ['Possible music-service overlap','Spotify',8388],['Possible duplicates','Apple',0],['Possible duplicates','YouTube',0],['Check your plan','YouTube',3600],
  ]);
  expect(s.recommendations).toBe(4);expect(s.overlaps).toBe(1);expect(s.potential.get('USD')).toBe(11988);
  expect(s.insights[0]?.lines?.find(([label])=>label==='Combined cost')?.[1]).toBe('$25.98/mo');
});
test('presentation reads do not alter underlying Home records or order', () => {
  const d=data(); const before=JSON.stringify(d);dashboardPresentation(d);dashboardSubscriptions(d);
  expect(JSON.stringify(d)).toBe(before);
});