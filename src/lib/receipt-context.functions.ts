import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { contextPurposes, hasRecommendationDetail, decisionIsApproved } from "./receipt-recommendations";
export const saveReceiptContext = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        mustKeep: z.boolean().optional(),
        purposes: z.array(z.enum(contextPurposes)).max(5).optional(),
        decision: z.enum(["keep", "downgrade", "pause", "cancel"]).optional(),
        approved: z.boolean().optional(),
      })
      .parse(v),
  )
  .handler(async ({ context, data }) => {
    const { data: sub, error } = await context.supabase
      .from("subscriptions")
      .select("id,merchant,plan_name")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .is("merged_into", null)
      .single();
    if (error || !sub || (!hasRecommendationDetail(sub) && data.decision !== "keep"))
      throw new Error("Subscription unavailable.");
    if (!decisionIsApproved(data.decision, data.approved))
      throw new Error("Confirm your decision first.");
    if (data.decision === 'keep') {
      const {data:pending,error:pe}=await context.supabase.from('subscription_actions').select('id,kind').eq('subscription_id',sub.id).eq('state','pending');
      if(pe) throw new Error('Could not load pending progress.');
      for(const attempt of pending ?? []) {
        const {error:ke}=await context.supabase.rpc('record_subscription_action',{p_subscription:sub.id,p_kind:attempt.kind,p_operation:'keep',p_attempt:attempt.id});
        if(ke) throw new Error('Could not close pending progress. Please retry.');
      }
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    const { error: save } = await supabaseAdmin
      .from("subscriptions")
      .update({
        ...(data.mustKeep !== undefined ? { must_keep: data.mustKeep } : {}),
        ...(data.purposes !== undefined ? { context_purposes: [...new Set(data.purposes)] } : {}),
        ...(data.decision ? { user_decision: data.decision, decision_at: now } : {}),
        recommendation_updated_at: now,
      })
      .eq("id", sub.id)
      .eq("user_id", context.userId);
    if (save) throw new Error("Could not save your choice.");
    return { ok: true };
  });
