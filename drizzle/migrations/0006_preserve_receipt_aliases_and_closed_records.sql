CREATE OR REPLACE FUNCTION public.consolidate_subscriptions(p_owner uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a record; b record;
BEGIN
 UPDATE public.subscriptions SET merchant='Lovable',plan_name=NULL WHERE user_id=p_owner AND status IN ('active','needs_review') AND merged_into IS NULL AND merchant ~* '^Lovable( Labs Incorporated)?(\s*#.*)?$';
 UPDATE public.subscriptions SET merchant='bilibili',plan_name='高档充电 (Monthly)' WHERE user_id=p_owner AND status IN ('active','needs_review') AND merged_into IS NULL AND merchant LIKE '%高档充电P9-2连续包月%';
 FOR a IN SELECT * FROM public.subscriptions WHERE user_id=p_owner AND merged_into IS NULL AND status IN ('active','needs_review') ORDER BY (status='active') DESC,(billing_source='direct') DESC,last_seen_at DESC,id LOOP
  IF EXISTS(SELECT 1 FROM public.subscriptions WHERE id=a.id AND merged_into IS NOT NULL) THEN CONTINUE; END IF;
  FOR b IN SELECT * FROM public.subscriptions s WHERE s.user_id=p_owner AND s.id<>a.id AND s.merged_into IS NULL AND s.status IN ('active','needs_review') AND s.record_kind=a.record_kind AND lower(s.merchant)=lower(a.merchant) AND ((a.receipt_number IS NOT NULL AND s.receipt_number=a.receipt_number) OR (lower(coalesce(s.plan_name,''))=lower(coalesce(a.plan_name,'')) AND a.amount IS NOT NULL AND s.amount=a.amount AND s.currency IS NOT DISTINCT FROM a.currency AND a.next_renewal_date IS NOT NULL AND s.next_renewal_date=a.next_renewal_date)) LOOP
   UPDATE public.subscriptions SET pinned_to_home=pinned_to_home OR b.pinned_to_home,possible_duplicate=false,duplicate_confidence=NULL WHERE id=a.id AND user_id=p_owner;
   UPDATE public.subscriptions SET merged_into=a.id WHERE id=b.id AND user_id=p_owner;
   UPDATE public.subscriptions SET merged_into=a.id WHERE user_id=p_owner AND merged_into=b.id;
  END LOOP;
 END LOOP;
 INSERT INTO public.subscription_evidence(user_id,subscription_id,message_id,email_subject,email_date,snippet,receipt_amount,receipt_currency,account_email,connector_id)
 SELECT e.user_id,s.merged_into,e.message_id,e.email_subject,e.email_date,e.snippet,e.receipt_amount,e.receipt_currency,e.account_email,e.connector_id FROM public.subscription_evidence e JOIN public.subscriptions s ON s.id=e.subscription_id WHERE s.user_id=p_owner AND s.merged_into IS NOT NULL
 ON CONFLICT(user_id,message_id,subscription_id) DO NOTHING;
END; $$;
REVOKE ALL ON FUNCTION public.consolidate_subscriptions(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.consolidate_subscriptions(uuid) TO service_role;