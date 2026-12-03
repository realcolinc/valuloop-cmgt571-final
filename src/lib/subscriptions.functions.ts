import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { connectorSchema } from "./mail-providers";
import { periodSchema, sourceSchema, parseDate, normalizeMerchant } from "./subscription-rules";
import { cleanSubscriptionIdentity } from "./subscription-identity";

type QualitySubscription = {
  id: string;
  merchant: string;
  plan_name: string | null;
  amount: number | null;
  currency: string | null;
  billing_period: string;
  account_email: string;
  next_renewal_date: string | null;
  status: string;
  confidence: number;
};
type QualityEvidence = {
  subscription_id: string;
  email_subject: string;
  snippet: string;
  receipt_amount: number | null;
  receipt_currency: string | null;
  email_date: string;
};

function refineSubscriptions<T extends QualitySubscription>(
  rows: T[],
  evidence: QualityEvidence[],
) {
  const evidenceFor = (id: string) =>
    evidence
      .filter((item) => item.subscription_id === id)
      .sort((a, b) => b.email_date.localeCompare(a.email_date));
  const strongBillingSignal =
    /(?:receipt|invoice|payment (?:confirmation|received)|amount paid|total (?:charged|paid|due)|was charged|will be charged|next charge|renews? (?:on|automatically)|renewal (?:date|confirmation)|order (?:id|number|total)|subscribe\s*&\s*save)/i;
  const nonBillingSignal =
    /(?:at no extra cost|included (?:in|with) your plan|product update|changelog|developer newsletter|special offers?|get paid to|tips? and tricks?|what'?s new)/i;

  const hydrated = rows.map((row) => {
    if (row.amount !== null) return row;
    const receipt = evidenceFor(row.id).find((item) => item.receipt_amount !== null);
    if (!receipt) return row;
    const completeRenewal = row.billing_period !== "unknown" && Boolean(row.next_renewal_date);
    return {
      ...row,
      amount: receipt.receipt_amount,
      currency: receipt.receipt_currency ?? row.currency,
      confidence: completeRenewal ? Math.max(row.confidence, 0.9) : row.confidence,
      status: row.status === "needs_review" && completeRenewal ? "active" : row.status,
    };
  });

  return hydrated.filter((row) => {
    if (row.status !== "needs_review") return true;
    const items = evidenceFor(row.id);
    const evidenceText = items.map((item) => `${item.email_subject}\n${item.snippet}`).join("\n");
    if (nonBillingSignal.test(evidenceText)) return false;
    if (row.amount === null && !strongBillingSignal.test(evidenceText)) return false;
    if (normalizeMerchant(row.merchant) === "Apple" && !row.plan_name) return false;
    if (normalizeMerchant(row.merchant) === "Apple" && row.plan_name) {
      const namedMerchant = normalizeMerchant(row.plan_name);
      const hasNamedCanonical = hydrated.some(
        (other) =>
          other.id !== row.id &&
          normalizeMerchant(other.merchant) === namedMerchant &&
          other.account_email === row.account_email &&
          other.next_renewal_date === row.next_renewal_date,
      );
      if (hasNamedCanonical) return false;
    }
    return true;
  });
}

export const getSubscriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: subscriptions, error } = await context.supabase
      .from("subscriptions")
      .select("*")
      .neq("status", "excluded")
      .is("merged_into", null)
      .order("next_renewal_date", { ascending: true, nullsFirst: false });
    if (error) throw new Error("Could not load subscriptions.");
    const { data: evidence, error: ee } = await context.supabase
      .from("subscription_evidence")
      .select(
        "id,subscription_id,message_id,email_subject,email_date,receipt_date,snippet,receipt_amount,receipt_currency,account_email,connector_id",
      )
      .order("email_date", { ascending: false });
    if (ee) throw new Error("Could not load receipt evidence.");
    const { data: prices, error: pe } = await context.supabase
      .from("plan_prices")
      .select("*")
      .eq("region", "US");
    if (pe) throw new Error("Could not load listed prices.");
    const { data: actions, error: ce } = await context.supabase
      .from("subscription_actions")
      .select("*");
    if (ce) throw new Error("Could not load action progress.");
    const { data: aliases, error: ae } = await context.supabase
      .from("subscriptions")
      .select("id,merged_into")
      .not("merged_into", "is", null);
    if (ae) throw new Error("Could not resolve receipt identities.");
    const canonical = (id: string) => aliases?.find((a) => a.id === id)?.merged_into ?? id;
    let syncs: {
      connection_id: string;
      connector_id: string;
      last_synced_at: string | null;
      phase: string;
      processed: number;
      total: number;
      error: string | null;
      reconnect_required: boolean;
    }[] = [];
    let connectedEmails: string[] | null = null;
    if (process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const [syncResult, connectionResult] = await Promise.all([
        supabaseAdmin
          .from("mail_sync_state")
          .select(
            "connection_id,connector_id,last_synced_at,phase,processed,total,error,reconnect_required",
          )
          .eq("user_id", context.userId),
        supabaseAdmin.from("app_user_connections").select("email").eq("user_id", context.userId),
      ]);
      if (syncResult.error) throw new Error("Could not load sync status.");
      if (connectionResult.error) throw new Error("Could not load connected mailboxes.");
      syncs = syncResult.data ?? [];
      connectedEmails = (connectionResult.data ?? []).map((item) => item.email.toLowerCase());
    }
    const sync =
      syncs?.find((s) => s.phase === "running" || s.reconnect_required) ?? syncs?.[0] ?? null;
    const connectedSet = connectedEmails ? new Set(connectedEmails) : null;
    const connectedSubscriptions = connectedSet
      ? (subscriptions ?? []).filter((item) => connectedSet.has(item.account_email.toLowerCase()))
      : (subscriptions ?? []);
    const visibleIds = new Set(connectedSubscriptions.map((item) => item.id));
    const connectedEvidence = (evidence ?? []).filter((item) =>
      visibleIds.has(item.subscription_id),
    );
    const refinedSubscriptions = refineSubscriptions(connectedSubscriptions, connectedEvidence);
    const visibleActions = (actions ?? [])
      .map((action) => ({
        ...action,
        subscription_id: canonical(action.subscription_id),
      }))
      .filter((action) => visibleIds.has(action.subscription_id));
    return {
      subscriptions: refinedSubscriptions,
      evidence: connectedEvidence,
      prices: prices ?? [],
      actions: visibleActions,
      cancellations: visibleActions
        .filter((a) => a.kind === "cancel")
        .map((a) => ({
          ...a,
          confirmation_source: a.reported_at ? "user_report" : null,
        })),
      sync,
      syncs: syncs ?? [],
    };
  });
export const syncSubscriptions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        start: z.boolean(),
        connectorId: connectorSchema.optional(),
        connectionId: z.string().uuid().optional(),
        rescan: z.boolean().optional(),
      })
      .parse(v),
  )
  .handler(async ({ context, data }) => {
    const { syncGmailStep } = await import("./gmail-sync.server");
    if (data.connectionId)
      return syncGmailStep(
        context.userId,
        data.start,
        data.connectorId,
        data.rescan,
        data.connectionId,
      );
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: connections, error } = await supabaseAdmin
      .from("app_user_connections")
      .select("id,connector_id")
      .eq("user_id", context.userId);
    if (error) throw new Error("Could not load connected accounts.");
    let remaining = 0;
    let message: string | undefined;
    for (const c of connections ?? []) {
      const id = connectorSchema.safeParse(c.connector_id);
      if (!id.success) continue;
      const r = await syncGmailStep(context.userId, data.start, id.data, data.rescan, c.id);
      remaining += r.remaining ?? 0;
      if (r.error) message = r.error;
    }
    return {
      connected: Boolean(connections?.length),
      remaining,
      ...(message ? { error: message } : {}),
    };
  });
export const reviewSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        action: z.enum(["confirm", "edit", "exclude"]),
        merchant: z.string().trim().min(1).max(100).optional(),
        plan_name: z.string().max(120).nullable().optional(),
        amount: z.number().int().nonnegative().nullable().optional(),
        currency: z
          .string()
          .regex(/^[A-Z]{3}$/)
          .nullable()
          .optional(),
        billing_period: periodSchema.optional(),
        billing_source: sourceSchema.optional(),
        next_renewal_date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .nullable()
          .optional(),
      })
      .parse(v),
  )
  .handler(async ({ context, data }) => {
    const { data: own, error } = await context.supabase
      .from("subscriptions")
      .select("id,merchant,plan_name")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .is("merged_into", null)
      .single();
    if (error || !own) throw new Error("Subscription unavailable.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, action, ...fields } = data;
    const identity = cleanSubscriptionIdentity(
      fields.merchant ?? own.merchant,
      fields.plan_name !== undefined ? fields.plan_name : own.plan_name,
    );
    if (
      fields.next_renewal_date &&
      parseDate(fields.next_renewal_date) !== fields.next_renewal_date
    )
      throw new Error("Enter a valid renewal date.");
    const { error: save } = await supabaseAdmin
      .from("subscriptions")
      .update({
        ...(action === "edit"
          ? {
              merchant: identity.merchant,
              plan_name: identity.plan,
              ...(fields.amount !== undefined ? { amount: fields.amount } : {}),
              ...(fields.currency !== undefined ? { currency: fields.currency } : {}),
              ...(fields.billing_period !== undefined
                ? { billing_period: fields.billing_period }
                : {}),
              ...(fields.billing_source !== undefined
                ? { billing_source: fields.billing_source }
                : {}),
              ...(fields.next_renewal_date !== undefined
                ? { next_renewal_date: fields.next_renewal_date }
                : {}),
              renewal_estimated: false,
            }
          : {}),
        status: action === "exclude" ? "excluded" : "active",
        reviewed: true,
      })
      .eq("id", id)
      .eq("user_id", context.userId);
    if (save) throw new Error("Could not save review.");
    const { error: merge } = await supabaseAdmin.rpc("consolidate_subscriptions", {
      p_owner: context.userId,
    });
    if (merge) throw new Error("Could not finish receipt review.");
    return { ok: true };
  });
export const pinSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => z.object({ id: z.string().uuid(), pinned: z.boolean() }).parse(v))
  .handler(async ({ context, data }) => {
    const { data: own, error } = await context.supabase
      .from("subscriptions")
      .select("id")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .is("merged_into", null)
      .single();
    if (error || !own) throw new Error("Subscription unavailable.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: save } = await supabaseAdmin
      .from("subscriptions")
      .update({ pinned_to_home: data.pinned })
      .eq("id", own.id)
      .eq("user_id", context.userId);
    if (save) throw new Error("Could not save Home pin.");
    return { ok: true };
  });
