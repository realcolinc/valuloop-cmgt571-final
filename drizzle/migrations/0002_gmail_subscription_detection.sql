CREATE TABLE public.subscriptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 merchant text NOT NULL, plan_name text, amount integer CHECK(amount >= 0), currency text,
 billing_period text NOT NULL DEFAULT 'unknown' CHECK(billing_period IN ('monthly','yearly','weekly','unknown')),
 charge_date date, next_renewal_date date, renewal_estimated boolean NOT NULL DEFAULT false,
 billing_source text NOT NULL DEFAULT 'unknown' CHECK(billing_source IN ('apple','google_play','direct','paypal','unknown')),
 account_email text NOT NULL, status text NOT NULL DEFAULT 'needs_review' CHECK(status IN ('active','cancelled','needs_review','excluded')),
 confidence double precision NOT NULL DEFAULT 0, possible_duplicate boolean NOT NULL DEFAULT false,
 duplicate_confidence double precision, last_seen_at timestamptz NOT NULL, group_key text NOT NULL,
 reviewed boolean NOT NULL DEFAULT false, UNIQUE(user_id,group_key)
);
COMMENT ON COLUMN public.subscriptions.amount IS 'Integer minor currency units; never floating point money';
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_subscriptions ON public.subscriptions FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.subscription_evidence (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 subscription_id uuid NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE, message_id text NOT NULL,
 email_subject text NOT NULL, email_date timestamptz NOT NULL, snippet text NOT NULL CHECK(length(snippet)<=200),
 extracted_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,message_id,subscription_id)
);
GRANT SELECT ON public.subscription_evidence TO authenticated;
GRANT ALL ON public.subscription_evidence TO service_role;
ALTER TABLE public.subscription_evidence ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_evidence ON public.subscription_evidence FOR SELECT TO authenticated USING(user_id=auth.uid() AND EXISTS(SELECT 1 FROM public.subscriptions s WHERE s.id=subscription_id AND s.user_id=auth.uid()));
CREATE TABLE public.gmail_sync_state (
 user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, last_synced_at timestamptz,
 phase text NOT NULL DEFAULT 'idle', processed integer NOT NULL DEFAULT 0, total integer NOT NULL DEFAULT 0,
 pending_ids jsonb NOT NULL DEFAULT '[]', reconnect_required boolean NOT NULL DEFAULT false,
 locked_until timestamptz, error text, updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.gmail_sync_state TO service_role;
ALTER TABLE public.gmail_sync_state ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.gmail_processed_messages (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, message_id text NOT NULL,
 processed_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,message_id)
);
GRANT ALL ON public.gmail_processed_messages TO service_role;
ALTER TABLE public.gmail_processed_messages ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.claim_gmail_sync(p_user_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 INSERT INTO public.gmail_sync_state(user_id) VALUES(p_user_id) ON CONFLICT DO NOTHING;
 UPDATE public.gmail_sync_state SET locked_until=now()+interval '5 minutes' WHERE user_id=p_user_id AND (locked_until IS NULL OR locked_until<now());
 RETURN FOUND;
END; $$;
REVOKE ALL ON FUNCTION public.claim_gmail_sync(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_gmail_sync(uuid) TO service_role;