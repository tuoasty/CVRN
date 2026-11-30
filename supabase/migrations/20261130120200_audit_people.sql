CREATE OR REPLACE FUNCTION "public"."audit_people"()
RETURNS TABLE ("user_id" uuid, "discord_display_name" text, "discord_username" text)
LANGUAGE sql STABLE
SET search_path = ''
AS $$
    SELECT ua.user_id, ua.discord_display_name, ua.discord_username
    FROM public.user_accounts ua
    WHERE EXISTS (SELECT 1 FROM public.audit_log al WHERE al.user_id = ua.user_id);
$$;

REVOKE EXECUTE ON FUNCTION "public"."audit_people"() FROM "public", "anon", "authenticated";
GRANT EXECUTE ON FUNCTION "public"."audit_people"() TO "service_role";
