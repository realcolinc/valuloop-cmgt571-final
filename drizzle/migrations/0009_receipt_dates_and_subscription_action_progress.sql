ALTER TABLE public.subscription_evidence ADD COLUMN receipt_date date;
CREATE TABLE public.subscription_actions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, subscription_id uuid NOT NULL REFERENCES public.subscriptions(id), kind text NOT NULL CHECK(kind IN ('cancel','downgrade','pause')), state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','reported','kept','corrected','resumed')), started_at timestamptz NOT NULL DEFAULT now(), reported_at timestamptz, confirmation_year integer, effective_date date, access_end_date date, pause_end_date date, new_amount integer CHECK(new_amount>=0), new_billing_period text, new_period_days integer CHECK(new_period_days>0), new_next_charge_date date, original_amount integer, original_currency text, original_billing_period text, original_period_days integer, original_next_charge_date date, original_charge_date date, resumed_date date, history jsonb NOT NULL DEFAULT '[]'::jsonb
);
GRANT SELECT ON public.subscription_actions TO authenticated;
GRANT ALL ON public.subscription_actions TO service_role;
ALTER TABLE public.subscription_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read subscription action history" ON public.subscription_actions FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE UNIQUE INDEX one_pending_subscription_action ON public.subscription_actions(user_id,subscription_id) WHERE state='pending';
INSERT INTO public.subscription_actions(user_id,subscription_id,kind,state,started_at,reported_at,confirmation_year,access_end_date,original_amount,original_currency,original_billing_period,original_period_days,original_next_charge_date,original_charge_date,history)
SELECT c.user_id,coalesce(s.merged_into,s.id),'cancel',c.state,c.started_at,c.reported_at,extract(year from c.reported_at at time zone 'UTC'),c.access_end_date,s.amount,s.currency,s.billing_period,s.period_days,s.next_renewal_date,s.charge_date,c.history FROM public.subscription_cancellations c JOIN public.subscriptions s ON s.id=c.subscription_id WHERE s.merged_into IS NULL;
COMMENT ON TABLE public.subscription_cancellations IS 'DEPRECATED: progress now lives in subscription_actions; retained for history';
CREATE FUNCTION public.record_subscription_action(p_subscription uuid,p_kind text,p_operation text,p_attempt uuid DEFAULT NULL,p_inputs jsonb DEFAULT '{}'::jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE owner_id uuid:=auth.uid(); target_id uuid:=p_subscription; next_id uuid; s public.subscriptions; a public.subscription_actions; stamp timestamptz:=now(); result_id uuid;
BEGIN
 IF owner_id IS NULL OR p_kind NOT IN ('cancel','downgrade','pause') OR p_operation NOT IN ('start','report','not_yet','keep','correct','resume','update') THEN RAISE EXCEPTION 'Unavailable action'; END IF;
 LOOP
 SELECT * INTO s FROM public.subscriptions WHERE id=target_id AND user_id=owner_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Subscription unavailable'; END IF;
 EXIT WHEN s.merged_into IS NULL; target_id:=s.merged_into;
 END LOOP;
 PERFORM pg_advisory_xact_lock(hashtextextended(owner_id::text||target_id::text,0));
 IF p_operation='start' THEN
 SELECT * INTO a FROM public.subscription_actions WHERE user_id=owner_id AND subscription_id=target_id AND state='pending' FOR UPDATE;
 IF FOUND THEN
 IF a.kind<>p_kind THEN RAISE EXCEPTION 'Resolve the existing pending action first'; END IF; RETURN a.id;
 END IF;
 IF p_attempt IS NOT NULL THEN
 SELECT * INTO a FROM public.subscription_actions WHERE id=p_attempt AND user_id=owner_id AND subscription_id=target_id;
 IF FOUND THEN RETURN a.id; END IF;
 END IF;
 INSERT INTO public.subscription_actions(id,user_id,subscription_id,kind,original_amount,original_currency,original_billing_period,original_period_days,original_next_charge_date,original_charge_date,history)
 VALUES(coalesce(p_attempt,gen_random_uuid()),owner_id,target_id,p_kind,s.amount,s.currency,s.billing_period,s.period_days,s.next_renewal_date,s.charge_date,jsonb_build_array(jsonb_build_object('operation','start','at',stamp))) RETURNING id INTO result_id;
 RETURN result_id;
 END IF;
 SELECT * INTO a FROM public.subscription_actions WHERE user_id=owner_id AND subscription_id=target_id AND (p_attempt IS NULL OR id=p_attempt) AND (p_operation IN ('correct','resume','update') OR state IN ('pending','reported')) ORDER BY started_at DESC LIMIT 1 FOR UPDATE;
 IF NOT FOUND THEN
 IF p_operation='keep' THEN RETURN NULL; END IF; RAISE EXCEPTION 'Start this action with the provider first';
 END IF;
 IF a.kind<>p_kind THEN RAISE EXCEPTION 'Action mismatch'; END IF;
 IF p_operation='keep' AND a.state<>'pending' THEN RETURN a.id; END IF;
 IF p_operation='report' AND a.state='reported' THEN RETURN a.id; END IF;
 IF p_operation IN ('report','not_yet') AND a.state<>'pending' THEN RAISE EXCEPTION 'No pending action'; END IF;
 IF p_operation IN ('update','correct','resume') AND a.state<>'reported' THEN RAISE EXCEPTION 'No reported action'; END IF;
 UPDATE public.subscription_actions SET
 state=CASE WHEN p_operation='report' THEN 'reported' WHEN p_operation='keep' THEN 'kept' WHEN p_operation='correct' THEN 'corrected' WHEN p_operation='resume' THEN 'resumed' ELSE state END,
 reported_at=CASE WHEN p_operation='report' THEN stamp ELSE reported_at END,
 confirmation_year=CASE WHEN p_operation='report' THEN extract(year from stamp at time zone 'UTC') ELSE confirmation_year END,
 effective_date=coalesce((p_inputs->>'effective_date')::date,effective_date), access_end_date=coalesce((p_inputs->>'access_end_date')::date,access_end_date), pause_end_date=coalesce((p_inputs->>'pause_end_date')::date,pause_end_date),
 new_amount=coalesce((p_inputs->>'new_amount')::integer,new_amount),new_billing_period=coalesce(p_inputs->>'new_billing_period',new_billing_period),new_period_days=coalesce((p_inputs->>'new_period_days')::integer,new_period_days),new_next_charge_date=coalesce((p_inputs->>'new_next_charge_date')::date,new_next_charge_date),
 resumed_date=CASE WHEN p_operation='resume' THEN coalesce((p_inputs->>'effective_date')::date,stamp::date) ELSE resumed_date END,
 history=history||jsonb_build_array(jsonb_build_object('operation',p_operation,'at',stamp,'inputs',p_inputs)) WHERE id=a.id;
 IF p_operation IN ('report','keep') THEN UPDATE public.subscriptions SET user_decision=CASE WHEN p_operation='keep' THEN 'keep' ELSE p_kind END,decision_at=stamp WHERE id=target_id AND user_id=owner_id; END IF;
 RETURN a.id;
END; $$;
REVOKE ALL ON FUNCTION public.record_subscription_action(uuid,text,text,uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_subscription_action(uuid,text,text,uuid,jsonb) TO authenticated;