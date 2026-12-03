import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { parseDate } from './subscription-rules';
export const recordSubscriptionAction = createServerFn({method:'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator((v:unknown)=>z.object({
    id:z.string().uuid(),kind:z.enum(['cancel','downgrade','pause']),operation:z.enum(['start','report','not_yet','keep','correct','resume','update']),attempt:z.string().uuid().optional(),
    inputs:z.object({effective_date:z.string().optional(),access_end_date:z.string().optional(),pause_end_date:z.string().optional(),new_amount:z.number().int().nonnegative().optional(),new_billing_period:z.enum(['monthly','yearly','weekly','unknown']).optional(),new_period_days:z.number().int().positive().optional(),new_next_charge_date:z.string().optional()}).optional()
  }).parse(v))
  .handler(async({context,data})=>{
    for(const [key,value] of Object.entries(data.inputs ?? {})) if(key.endsWith('date') && typeof value==='string' && parseDate(value)!==value) throw new Error('Enter a valid date.');
    if(data.inputs?.effective_date && data.inputs.pause_end_date && data.inputs.pause_end_date<=data.inputs.effective_date) throw new Error('Pause ends must be after its start.');
    const {data:attempt,error}=await context.supabase.rpc('record_subscription_action',{p_subscription:data.id,p_kind:data.kind,p_operation:data.operation,...(data.attempt?{p_attempt:data.attempt}:{}),p_inputs:data.inputs ?? {}});
    if(error) throw new Error('Could not save action progress. Please retry.');
    return {attempt};
  });