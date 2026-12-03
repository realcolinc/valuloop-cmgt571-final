export type ChangeKind = 'cancel' | 'downgrade' | 'pause';
export type ActionRecord = {
  id: string; subscription_id: string; kind: string; state: string;
  reported_at: string | null; confirmation_year: number | null; effective_date: string | null;
  access_end_date: string | null; pause_end_date: string | null; resumed_date: string | null;
  original_amount: number | null; original_currency: string | null; original_billing_period: string | null;
  original_period_days: number | null; original_next_charge_date: string | null;
  new_amount: number | null; new_billing_period: string | null; new_period_days: number | null; new_next_charge_date: string | null;
};
const iso = (d: Date) => d.toISOString().slice(0, 10);
/** Expand from the original anchor, preserving month-end rather than drifting after February. */
export function scheduledCharges(anchor: string | null, period: string | null, days: number | null, from: string, through: string): string[] | null {
  if (!anchor || !/^\d{4}-\d{2}-\d{2}$/.test(anchor) || (!days && !['monthly','yearly','weekly'].includes(period ?? ''))) return null;
  const start = new Date(`${anchor}T00:00:00Z`);
  if (!Number.isFinite(start.getTime())) return null;
  const result: string[] = [];
  for (let n = 0; n < 20000; n++) {
    let date: Date;
    if (days || period === 'weekly') date = new Date(start.getTime() + n * (days ?? 7) * 86400000);
    else {
      date = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + n * (period === 'yearly' ? 12 : 1), 1));
      date.setUTCDate(Math.min(start.getUTCDate(), new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth()+1, 0)).getUTCDate()));
    }
    const value = iso(date);
    if (value > through) return result;
    if (value >= from) result.push(value);
  }
  return null;
}
export function confirmedSavings(actions: ActionRecord[], year = new Date().getUTCFullYear()) {
  const totals = new Map<string, number>();
  const items: {id:string;subscription_id:string;kind:string;currency:string|null;cents:number|null;month:string}[] = [];
  const avoided = new Map<string, number>();
  const through = `${year}-12-31`;
  // Earliest reported change owns each avoided charge; later changes claim only the remaining difference.
  const unique = [...new Map(actions.map(a=>[a.id,a])).values()].sort((a,b)=>(a.reported_at ?? '').localeCompare(b.reported_at ?? '') || a.id.localeCompare(b.id));
  for (const a of unique) {
    if (!['reported','resumed'].includes(a.state) || a.confirmation_year !== year || !a.reported_at) continue;
    const confirmed = a.reported_at.slice(0,10);
    const effective = a.effective_date ?? (a.kind === 'cancel' ? a.access_end_date : null);
    const from = effective && effective > confirmed ? effective : confirmed;
    const until = a.resumed_date && a.resumed_date <= through ? iso(new Date(Date.parse(a.resumed_date+'T00:00:00Z')-86400000)) : through;
    const dates = scheduledCharges(a.original_next_charge_date,a.original_billing_period,a.original_period_days,from,until);
    let cents: number | null = null;
    if (effective && a.original_amount !== null && a.original_currency && dates &&
      (a.kind !== 'pause' || a.pause_end_date) && (a.kind !== 'downgrade' || (a.new_amount !== null && a.new_billing_period))) {
      const samePeriod = a.new_billing_period === a.original_billing_period && a.new_period_days === a.original_period_days;
      const replacement = a.kind === 'downgrade' && !samePeriod ? scheduledCharges(a.new_next_charge_date,a.new_billing_period,a.new_period_days,from,until) : [];
      if (replacement !== null) {
        cents = 0;
        const eligibleDates=dates.filter(date=>a.kind!=='pause' || !a.pause_end_date || date<a.pause_end_date);
        let netRemaining=a.kind==='downgrade' && !samePeriod ? Math.max(0,eligibleDates.length*a.original_amount-replacement.length*(a.new_amount ?? 0)) : null;
        for (const date of eligibleDates) {
          if (a.kind === 'pause' && a.pause_end_date && date >= a.pause_end_date) continue;
          const proposed = netRemaining!==null ? Math.min(a.original_amount,netRemaining) : a.kind === 'downgrade' && samePeriod ? Math.max(0,a.original_amount-(a.new_amount ?? 0)) : a.original_amount;
          if(netRemaining!==null)netRemaining-=proposed;
          const key = `${a.subscription_id}:${a.original_currency}:${date}`;
          const prior = avoided.get(key) ?? 0;
          const contribution = Math.max(0,proposed-prior);
          avoided.set(key,Math.max(prior,proposed));
          cents += contribution;
        }
      }
    }
    if (cents !== null && a.original_currency) totals.set(a.original_currency,(totals.get(a.original_currency) ?? 0)+cents);
    items.push({id:a.id,subscription_id:a.subscription_id,kind:a.kind,currency:a.original_currency,cents,month:new Date(a.reported_at).toLocaleDateString('en-US',{month:'short',timeZone:'UTC'})});
  }
  return {year,totals,items,unavailable:items.filter(i=>i.cents===null).length};
}
export const actionLabel = (kind: string) => kind === 'cancel' ? 'Cancellation' : kind === 'downgrade' ? 'Downgrade' : 'Pause';
export function subscriptionActionStatus(actions: ActionRecord[], id: string) {
  const a = currentAction(actions, id);
  return a?.state === 'reported' ? `${actionLabel(a.kind)} reported by you` : 'Subscribed';
}
export function currentAction(actions:ActionRecord[],id:string) {
  return actions.filter(a=>a.subscription_id===id && ['reported','resumed'].includes(a.state)).sort((a,b)=>(b.reported_at ?? '').localeCompare(a.reported_at ?? ''))[0];
}
export function projectedSubscription<T extends {id:string;amount:number|null;billing_period:string;period_days:number|null;next_renewal_date:string|null}>(sub:T,actions:ActionRecord[],today=new Date().toISOString().slice(0,10)):T {
  const a=currentAction(actions,sub.id);
  if(a?.state==='reported' && a.kind==='downgrade' && a.effective_date && a.effective_date<=today && a.new_amount!==null && a.new_billing_period && a.new_billing_period!=='unknown') return {...sub,amount:a.new_amount,billing_period:a.new_billing_period,period_days:a.new_period_days,next_renewal_date:a.new_next_charge_date ?? (a.new_billing_period===a.original_billing_period?sub.next_renewal_date:null)};
  return sub;
}
export function actionProjectsRenewal(a: ActionRecord | undefined, today = new Date().toISOString().slice(0,10)) {
  if (!a || a.state !== 'reported') return true;
  if (a.kind === 'cancel') return Boolean((a.effective_date ?? a.access_end_date) && (a.effective_date ?? a.access_end_date ?? '') > today);
  if (a.kind === 'pause') return !a.effective_date || !a.pause_end_date || today < a.effective_date || today >= a.pause_end_date;
  return true;
}