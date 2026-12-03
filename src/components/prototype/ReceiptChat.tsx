import { firstReceipt } from '@/lib/receipt-dates';
import { currentAction, subscriptionActionStatus } from '@/lib/action-rules';
import { receiptPresentation } from '@/lib/receipt-presentation';
import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { saveReceiptContext } from '@/lib/receipt-context.functions';
import { useLiveSubscriptions, currencyMoney } from './LiveSubscriptions';
import { receiptName } from './ReceiptDetail';
export type ReceiptReply = {text:string;ids:string[];card:boolean};
export function ReceiptChat({reply,onOpen,onList,onSelect}:{reply:ReceiptReply;onOpen:(id:string)=>void;onList:()=>void;onSelect:(id:string)=>void}) {
  const live=useLiveSubscriptions(),save=useServerFn(saveReceiptContext);
  const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const sub=reply.ids.length===1 ? live.data?.subscriptions.find(s=>s.id===reply.ids[0]):undefined;
   const c=sub ? currentAction(live.data?.actions ?? [],sub.id) : undefined;
   const preset=sub ? receiptPresentation(sub) : null;
   const first=preset?.firstReceipt ?? firstReceipt(live.data?.evidence.filter(e=>e.subscription_id===sub?.id) ?? []);
  return <div className="rounded-[20px] border border-primary/25 bg-card p-3.5 text-sm">
    <p>{reply.text}</p>
    {sub && reply.card ? <>
      <p className="mt-2 font-bold">{receiptName(sub)}</p>
      <p>{currencyMoney(sub.amount,sub.currency)} · {sub.period_days ? `every ${sub.period_days} days` : sub.billing_period} · {sub.currency ?? 'Unknown currency'}</p>
      <p className="text-xs text-muted-foreground">First receipt: {first?new Date(first+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'Unknown'}</p>
       <p className="text-xs text-muted-foreground">Payment: {preset?.payment ?? sub.payment_method ?? 'Unknown'}</p>
      <p className="text-xs text-muted-foreground">Next renewal: {sub.next_renewal_date ?? 'Unknown'}{sub.renewal_estimated?' · Estimated':''}</p>
       <p className="mt-2 text-xs text-primary">{subscriptionActionStatus(live.data?.actions ?? [],sub.id)}</p>
       {c?.state==='reported'?<><Button variant="link" onClick={()=>onOpen(sub.id)}>Review / resume</Button></>:<div className="mt-2 flex gap-2">
        <Button disabled={busy} onClick={async()=>{setBusy(true);try{await save({data:{id:sub.id,decision:'keep'}});await live.refresh();setNotice("Saved. We'll check again before the next renewal.");}catch{setNotice('Could not save your choice. Try again.');}finally{setBusy(false);}}}>Keep</Button>
        <Button variant="outline" onClick={()=>onOpen(sub.id)}>Cancel</Button>
      </div>}
      <Button variant="link" className="h-auto p-0 text-xs" onClick={()=>onOpen(sub.id)}>View details</Button>
    </>:reply.ids.length?<div className="mt-2 flex flex-wrap gap-2">{reply.ids.map(id=>{const s=live.data?.subscriptions.find(s=>s.id===id);return s?<Button key={id} variant="outline" className="h-auto whitespace-normal text-xs" onClick={()=>onSelect(id)}>{receiptName(s)} · {s.next_renewal_date ?? 'Unknown'}</Button>:null;})}</div>:<Button variant="link" onClick={onList}>View subscriptions</Button>}
    {notice && <p role="status" className="mt-2 text-xs">{notice}</p>}
  </div>;
}