import { test, expect } from 'bun:test';
import { dashboardSummary, type DashboardData, type DashboardSubscription } from './dashboard-data';

const today = '2026-11-18';
function sub(id: string, overrides: Partial<DashboardSubscription> = {}): DashboardSubscription {
  return { id, user_id:'owner', merchant:id, plan_name:null, amount:2000, currency:'USD', billing_period:'monthly', period_days:null, status:'active', record_kind:'subscription', must_keep:false, context_purposes:[], user_decision:null, decision_at:null, recommendation_updated_at:null, account_email:'', billing_source:'direct', category:null, charge_date:null, confidence:1, duplicate_confidence:null, group_key:id, last_seen_at:'', merged_into:null, next_renewal_date:'2026-11-25', payment_method:null, pinned_to_home:false, possible_duplicate:false, previous_amount:null, receipt_number:null, remaining_balance:null, renewal_estimated:false, reviewed:true, ...overrides };
}
function data(subscriptions: DashboardSubscription[]): DashboardData { return { subscriptions,evidence:[],prices:[],actions:[],cancellations:[],sync:null,syncs:[] }; }
function receipt(id: string, subscription_id: string, receipt_amount: number | null, receipt_date: string | null, extras: Partial<DashboardData['evidence'][number]> = {}): DashboardData['evidence'][number] {
  return { id, subscription_id, receipt_amount,receipt_date,receipt_currency:'USD',email_date:'2026-11-18T00:00:00Z',message_id:id,email_subject:'Receipt',snippet:id,account_email:'',connector_id:'gmail', ...extras };
}
test('monthly total follows Home rules and keeps currencies separate', () => {
  const d=data([sub('Spotify',{amount:699}),sub('annual',{amount:12000,billing_period:'yearly'}),sub('plan',{record_kind:'payment_plan',amount:9000}),sub('closed',{status:'cancelled'}),sub('CAD',{amount:500,currency:'CAD'}),sub('unknown',{amount:null})]);
  const s=dashboardSummary(d,today); expect(s.totals.get('USD')).toBe(1699);expect(s.totals.get('CAD')).toBe(500);expect(s.unknown).toBe(1);
});
test('renewal window includes today and day seven, not past dates or day eight', () => {
  const s=dashboardSummary(data([sub('today',{next_renewal_date:today}),sub('seven',{next_renewal_date:'2026-11-25'}),sub('eight',{next_renewal_date:'2026-11-26'}),sub('past',{next_renewal_date:'2026-11-17'}),sub('unknown',{next_renewal_date:null})]),today);
  expect(s.renewing.map(x=>x.id)).toEqual(['today','seven']);
});
test('monthly spending counts USD receipt dates, deduplicates invoices and never substitutes email dates', () => {
  const d=data([sub('Claude',{category:'AI assistant'})]);d.evidence=[receipt('a','Claude',2000,'2026-11-01',{email_subject:'Invoice #2731-0742-2036'}),receipt('b','Claude',2000,'2026-11-01',{email_subject:'Forwarded invoice #2731-0742-2036'}),receipt('unknown','Claude',2000,null),receipt('oct','Claude',2000,'2026-10-01'),receipt('cad','Claude',3000,'2026-11-01',{receipt_currency:'CAD'})];
  const s=dashboardSummary(d,today);expect(s.charged).toBe(2000);expect(s.receiptCount).toBe(1);expect(s.categories.get('AI tools')).toBe(2000);expect(s.history.get('2026-10')).toBe(2000);expect([...s.history.keys()]).toEqual(['2026-06','2026-07','2026-08','2026-09','2026-10','2026-11']);
});
test('music overlap shows both prices and cheaper monthly price times twelve', () => {
  const s=dashboardSummary(data([sub('youtube',{merchant:'YouTube',plan_name:'YouTube Premium',amount:1899}),sub('spotify',{merchant:'Spotify',amount:699})]),today);
  const i=s.insights.find(i=>i.overlap);expect(i?.impact).toBe(8388);expect(i?.lines?.find(([label])=>label==='Combined cost')?.[1]).toBe('$25.98/mo');
});
test('Must keep subscriptions receive no savings suggestions', () => {
  const d=data([sub('youtube',{merchant:'YouTube',plan_name:'YouTube Premium',amount:1899,must_keep:true}),sub('spotify',{merchant:'Spotify',amount:699,must_keep:true})]);d.prices=[{id:'youtube-price',merchant:'YouTube',plan_name:'Premium Individual',amount:1599,currency:'USD',billing_period:'monthly',region:'US',source_url:'https://www.youtube.com/premium',checked_at:'2026-11-18'}];
  expect(dashboardSummary(d,today).insights.some(i=>i.impact>0)).toBe(false);
});
test('above listed YouTube price suggests the 300-cent difference times twelve', () => {
  const d=data([sub('youtube',{merchant:'YouTube',plan_name:'YouTube Premium',amount:1899})]);d.prices=[{id:'youtube-price',merchant:'YouTube',plan_name:'Premium Individual',amount:1599,currency:'USD',billing_period:'monthly',region:'US',source_url:'https://www.youtube.com/premium',checked_at:'2026-11-18'}];
  expect(dashboardSummary(d,today).insights.find(i=>i.title==='Check your plan')?.impact).toBe(3600);
});
test('price drop between real receipts is informational with zero savings', () => {
  const d=data([sub('spotify',{merchant:'Spotify',amount:699})]);d.evidence=[receipt('old','spotify',1299,'2026-10-09'),receipt('new','spotify',699,'2026-11-09')];
  const i=dashboardSummary(d,today).insights.find(i=>i.title==='Price change between receipts');expect(i).toBeDefined();expect(i?.impact).toBe(0);expect(i?.text).toContain('$12.99 → $6.99');
});
test('payment plans show remaining balance and never savings', () => {
  const s=dashboardSummary(data([sub('plan',{record_kind:'payment_plan',remaining_balance:12000})]),today);expect(s.insights[0]?.impact).toBe(0);expect(s.insights[0]?.text).toContain('$120.00');expect(s.totals.size).toBe(0);
});
test('possible duplicates appear but acted-on insights do not', () => {
  const s=dashboardSummary(data([sub('duplicate',{possible_duplicate:true}),sub('kept',{possible_duplicate:true,user_decision:'keep'})]),today);expect(s.insights.filter(i=>i.title==='Possible duplicates').map(i=>i.subscription.id)).toEqual(['duplicate']);expect(s.insights.some(i=>i.subscription.id==='kept')).toBe(false);
});
test('saved strip uses cancelled monthly prices and never a pending Cancel decision', () => {
  const s=dashboardSummary(data([sub('cancelled',{status:'cancelled',amount:699}),sub('pending',{user_decision:'cancel',amount:1899}),sub('zero',{status:'cancelled',amount:0})]),today);expect(s.saved.get('USD')).toBe(699);
});