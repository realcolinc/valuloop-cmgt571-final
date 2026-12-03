CREATE TABLE public.subscription_cancellations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, subscription_id uuid NOT NULL REFERENCES public.subscriptions(id), state text NOT NULL CHECK(state IN ('pending','reported','kept')), started_at timestamptz NOT NULL DEFAULT now(), reported_at timestamptz, access_end_date date, confirmation_source text, history jsonb NOT NULL DEFAULT '[]'::jsonb, UNIQUE(user_id,subscription_id)
);
GRANT SELECT ON public.subscription_cancellations TO authenticated;
GRANT ALL ON public.subscription_cancellations TO service_role;
ALTER TABLE public.subscription_cancellations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read cancellation progress" ON public.subscription_cancellations FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE FUNCTION public.record_cancellation(p_subscription uuid,p_action text,p_access_end date DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE owner_id uuid:=auth.uid(); target_id uuid:=p_subscription; next_id uuid; current_state text; stamp timestamptz:=now();
BEGIN
 IF owner_id IS NULL OR p_action NOT IN ('start','report','not_yet','keep','resume','correct') THEN RAISE EXCEPTION 'Unavailable cancellation action'; END IF;
 LOOP
 SELECT merged_into INTO next_id FROM public.subscriptions WHERE id=target_id AND user_id=owner_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Subscription unavailable'; END IF;
 EXIT WHEN next_id IS NULL; target_id:=next_id;
 END LOOP;
 PERFORM pg_advisory_xact_lock(hashtextextended(owner_id::text||target_id::text,0));
 SELECT state INTO current_state FROM public.subscription_cancellations WHERE user_id=owner_id AND subscription_id=target_id FOR UPDATE;
 IF p_action='start' AND current_state='reported' THEN RAISE EXCEPTION 'Correct or resume the reported cancellation first'; END IF;
 IF p_action IN ('report','not_yet') AND (current_state IS NULL OR current_state NOT IN ('pending','reported')) THEN RAISE EXCEPTION 'Start cancellation with the provider first'; END IF;
 IF p_action='report' AND current_state='reported' THEN RETURN; END IF;
 IF p_action<>'start' AND current_state IS NULL THEN RAISE EXCEPTION 'No cancellation attempt'; END IF;
 INSERT INTO public.subscription_cancellations(user_id,subscription_id,state,reported_at,access_end_date,confirmation_source,history)
 VALUES(owner_id,target_id,CASE WHEN p_action='report' THEN 'reported' WHEN p_action IN ('keep','resume','correct') THEN 'kept' ELSE 'pending' END,CASE WHEN p_action='report' THEN stamp ELSE NULL END,CASE WHEN p_action='report' THEN p_access_end ELSE NULL END,CASE WHEN p_action='report' THEN 'user_report' ELSE NULL END,jsonb_build_array(jsonb_build_object('action',p_action,'at',stamp,'access_end_date',p_access_end)))
 ON CONFLICT(user_id,subscription_id) DO UPDATE SET state=EXCLUDED.state,reported_at=EXCLUDED.reported_at,access_end_date=EXCLUDED.access_end_date,confirmation_source=EXCLUDED.confirmation_source,history=subscription_cancellations.history||EXCLUDED.history;
END; $$;
REVOKE ALL ON FUNCTION public.record_cancellation(uuid,text,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_cancellation(uuid,text,date) TO authenticated;