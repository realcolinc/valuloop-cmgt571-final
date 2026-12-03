import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { recordSubscriptionAction } from '@/lib/cancellation.functions';
import { managementDestination } from '@/lib/subscription-rules';
import { actionLabel, type ChangeKind } from '@/lib/action-rules';
import { writeRecovery, clearRecovery, readRecovery, settlesRecovery } from '@/lib/action-recovery';
import { useAccount } from './Accounts';
import { useLiveSubscriptions } from './LiveSubscriptions';
import type { getSubscriptions } from '@/lib/subscriptions.functions';
type Sub = Awaited<ReturnType<typeof getSubscriptions>>['subscriptions'][number];
export function CancellationProgress({sub,confirm,kind='cancel',onClose,onContinue}:{sub:Sub;confirm:boolean;kind?:ChangeKind;onClose:()=>void;onContinue?:(kind:ChangeKind)=>void}) {
  const live=useLiveSubscriptions(), {account}=useAccount(), save=useServerFn(recordSubscriptionAction);
  const owner=account?.profile.id;
  const records=live.data?.actions.filter(a=>a.subscription_id===sub.id && ['pending','reported'].includes(a.state)).sort((a,b)=>b.started_at.localeCompare(a.started_at)) ?? [];
  const [selectedAttempt,setSelectedAttempt]=useState<string|null>(null);
  const [recoveredKind,setRecoveredKind]=useState<ChangeKind|null>(null);
  const c=selectedAttempt ? records.find(a=>a.id===selectedAttempt) : records[0];
  const [outcome,setOutcome]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [editing,setEditing]=useState(false),[effective,setEffective]=useState(''),[accessEnd,setAccessEnd]=useState(''),[pauseEnd,setPauseEnd]=useState(''),[amount,setAmount]=useState(''),[period,setPeriod]=useState('monthly'),[nextCharge,setNextCharge]=useState('');
  const selectedKind=outcome ? c ? c.kind as ChangeKind : recoveredKind ?? kind : kind;
  const destination=managementDestination(sub.billing_source,sub.merchant);
  const [localAttempt,setLocalAttempt]=useState<ReturnType<typeof readRecovery>>(null);
  useEffect(()=>{
    const read=()=>setLocalAttempt(owner ? readRecovery(owner) : null);
    read();window.addEventListener('focus',read);
    return ()=>window.removeEventListener('focus',read);
  },[owner,live.data,sub.id]);
  useEffect(()=>{
    if(live.recovery?.subscription!==sub.id) return;
    setSelectedAttempt(live.recovery.attempt);setRecoveredKind(live.recovery.kind);setOutcome(true); onClose(); live.handleRecovery();
  },[live.recovery?.attempt,sub.id]);
  async function persist(operation:'start'|'report'|'not_yet'|'keep'|'resume'|'correct'|'update', actionKind:ChangeKind=selectedKind, attempt?:string) {
    setBusy(true);setError('');
    try {
      if(['report','update'].includes(operation) && amount && !/^\d+(?:\.\d{1,2})?$/.test(amount)) throw new Error('Enter a price with up to two decimal places.');
      const cents=amount ? Number(amount.split('.')[0])*100+Number((amount.split('.')[1] ?? '').padEnd(2,'0')) : undefined;
      const marker=owner ? readRecovery(owner) : null;
      // Reconcile a durable local attempt before accepting an explicit report.
      let target=attempt ?? selectedAttempt ?? c?.id;
      if(operation!=='start' && !c && marker?.subscription===sub.id && marker.kind===actionKind) {
        const restored=await save({data:{id:sub.id,kind:marker.kind,operation:'start',attempt:marker.attempt}});
        target=restored.attempt ?? marker.attempt;setSelectedAttempt(target);
      }
      if(operation!=='start' && !target) throw new Error('Could not find this action. Retry saving progress.');
      const result=await save({data:{id:sub.id,kind:actionKind,operation,...(target ? {attempt:target}:{}),inputs:{...(effective?{effective_date:effective}:{}),...(accessEnd?{access_end_date:accessEnd}:{}),...(pauseEnd?{pause_end_date:pauseEnd}:{}),...(cents!==undefined?{new_amount:cents,new_billing_period:period as 'monthly'|'yearly'|'weekly'}:{}),...(nextCharge?{new_next_charge_date:nextCharge}:{})}}});
      if(operation==='start') setSelectedAttempt(result.attempt ?? target ?? null);
      await live.refresh();
      if(owner && settlesRecovery(operation) && marker?.subscription===sub.id && marker.attempt===target) clearRecovery(owner);
      return true;
    } catch(e) {setError(e instanceof Error ? e.message : 'Could not save action progress. Please retry.');return false;}
    finally {setBusy(false);}
  }
  function trackOpening(actionKind:ChangeKind) {
    if(!owner) {setError('Sign in before starting a change.');return;}
    const attempt=c?.state==='pending' && c.kind===actionKind ? c.id : crypto.randomUUID();
    try {writeRecovery({owner,subscription:sub.id,kind:actionKind,attempt,at:new Date().toISOString()});}
    catch {setError('Could not save return recovery on this device. Please retry.');return false;}
    setSelectedAttempt(attempt);setRecoveredKind(actionKind);
    // Real anchor navigation is synchronous; no await before the browser opens the provider.
    void persist('start',actionKind,attempt).then(ok=>{if(ok)onClose();});
    return true;
  }
  function manage(actionKind:ChangeKind) {return destination.url ? <Button asChild className="w-full"><a href={destination.url} target="_blank" rel="noopener noreferrer" onClick={e=>{if(busy || !owner || !trackOpening(actionKind)){e.preventDefault();}}}>Manage on {sub.billing_source==='direct'?sub.merchant:destination.place}</a></Button> : <Button disabled>Manage on Unknown</Button>;}
  return <>
    {localAttempt?.subscription===sub.id && !records.some(a=>a.id===localAttempt.attempt) && <div className="mt-3 text-xs">
      <Button variant="link" className="h-auto p-0 text-xs" onClick={()=>{setSelectedAttempt(localAttempt.attempt);setRecoveredKind(localAttempt.kind);setOutcome(true);}}>Confirm {localAttempt.kind==='cancel'?'cancellation':localAttempt.kind} outcome</Button>
    </div>}
    {records.map(a=><div key={a.id} className="mt-3 text-xs">
      {a.state==='reported' && <p role="status" className="text-primary">{actionLabel(a.kind)} reported by you</p>}
      {a.state==='reported' && <p className="text-muted-foreground">Confirmation: your report. Remaining access: {a.access_end_date ?? 'Unknown'}.</p>}
      {a.state==='pending' && <Button variant="link" className="h-auto p-0 text-xs" onClick={()=>{setOutcome(false);if(onContinue)onContinue(a.kind as ChangeKind);else window.dispatchEvent(new CustomEvent('valuloop-continue-action',{detail:{subscription:sub.id,kind:a.kind}}));}}>Continue {a.kind==='cancel'?'cancellation':a.kind}</Button>}
      <Button variant="link" className="h-auto p-0 text-xs" onClick={()=>{setSelectedAttempt(a.id);setOutcome(true);setEditing(false);}}>{a.state==='pending'?`Confirm ${a.kind==='cancel'?'cancellation':a.kind} outcome`:'Review or correct outcome'}</Button>
    </div>)}
    <Dialog open={confirm} onOpenChange={v=>{if(!v)onClose();}}><DialogContent className="max-w-sm rounded-[22px]"><DialogHeader><DialogTitle>Confirm {kind}</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">{kind==='cancel'?'Complete cancellation with your provider, then return here to confirm.':kind==='pause'?'Pause availability depends on your provider. Complete any pause with your provider, then return here to confirm.':'Complete a plan change with your provider, then return here to confirm. ValuLoop will not change anything itself.'}</p>
      <p className="text-xs text-muted-foreground">{sub.merchant} {sub.plan_name} · {sub.account_email}</p>
      {manage(kind)}
      {error && <p role="alert" className="text-xs">{error}<Button variant="link" onClick={()=>{const m=owner?readRecovery(owner):null;if(m)void persist('start',m.kind,m.attempt);}}>Retry saving progress</Button></p>}
      <Button variant="outline" onClick={onClose}>Not now</Button>
    </DialogContent></Dialog>
    <Dialog open={outcome} onOpenChange={setOutcome}><DialogContent className="max-h-[85vh] max-w-sm overflow-y-auto rounded-[22px]"><DialogHeader><DialogTitle>{c?.state==='reported'?'Review change outcome':`Did you complete ${selectedKind==='cancel'?'cancellation':selectedKind}?`}</DialogTitle></DialogHeader>
      <p className="text-xs text-muted-foreground">Only you can confirm what happened with your provider. Additional details are optional.</p>
      {(c?.state!=='reported' || editing) && <>
        <label className="text-xs">Effective date (optional)<Input type="date" value={effective} onChange={e=>setEffective(e.target.value)}/></label>
        {selectedKind==='cancel' && <label className="text-xs">Access ends (optional)<Input type="date" value={accessEnd} onChange={e=>setAccessEnd(e.target.value)}/></label>}
        {selectedKind==='pause' && <label className="text-xs">Pause ends (optional)<Input type="date" value={pauseEnd} onChange={e=>setPauseEnd(e.target.value)}/></label>}
        {selectedKind==='downgrade' && <><label className="text-xs">New recurring price ({sub.currency ?? 'Unknown currency'}, optional)<Input inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label className="text-xs">New billing period<select className="block w-full border bg-background p-2" value={period} onChange={e=>setPeriod(e.target.value)}><option value="monthly">Monthly</option><option value="yearly">Yearly</option><option value="weekly">Weekly</option></select></label><label className="text-xs">New next charge (optional)<Input type="date" value={nextCharge} onChange={e=>setNextCharge(e.target.value)}/></label></>}
      </>}
      {c?.state==='reported'?<>
        {editing?<Button disabled={busy} onClick={async()=>{if(await persist('update'))setOutcome(false);}}>Save additional details</Button>:<Button variant="outline" onClick={()=>{setEditing(true);setEffective(c.effective_date ?? '');setAccessEnd(c.access_end_date ?? '');setPauseEnd(c.pause_end_date ?? '');setAmount(c.new_amount===null?'':(c.new_amount/100).toFixed(2));setPeriod(c.new_billing_period ?? 'monthly');setNextCharge(c.new_next_charge_date ?? '');}}>Add price or date details</Button>}
        <Button disabled={busy} variant="outline" onClick={async()=>{if(await persist('correct'))setOutcome(false);}}>Correct mistaken confirmation</Button>
        <Button disabled={busy} variant="outline" onClick={async()=>{if(await persist('resume'))setOutcome(false);}}>Subscription resumed</Button>
      </>:<>
        <Button disabled={busy || (!c && !selectedAttempt)} onClick={async()=>{if(await persist('report'))setOutcome(false);}}>{selectedKind==='cancel'?'Yes, I cancelled':selectedKind==='pause'?'Yes, I paused it':'Yes, I downgraded'}</Button>
        <Button disabled={busy} variant="outline" onClick={async()=>{if(await persist('not_yet'))setOutcome(false);}}>Not yet</Button>
        <Button disabled={busy} variant="outline" onClick={async()=>{if(await persist('keep'))setOutcome(false);}}>{selectedKind==='cancel'?'I decided to keep it':selectedKind==='pause'?'I decided to keep it active':'I kept my original plan'}</Button>
        {manage(selectedKind)}
      </>}
      {error && <p role="alert" className="text-xs">{error}<Button variant="link" onClick={()=>{const m=owner?readRecovery(owner):null;if(m)void persist('start',m.kind,m.attempt);}}>Retry saving progress</Button></p>}
    </DialogContent></Dialog>
  </>;
}
