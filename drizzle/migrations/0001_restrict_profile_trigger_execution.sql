REVOKE EXECUTE ON FUNCTION public.create_account_profile() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.validate_profile_birthday() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_account_profile() TO service_role;
GRANT EXECUTE ON FUNCTION public.validate_profile_birthday() TO service_role;