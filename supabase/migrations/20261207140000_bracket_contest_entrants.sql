DROP VIEW IF EXISTS "public"."public_profiles";

CREATE OR REPLACE FUNCTION "public"."bracket_contest_entrants"("p_season_id" uuid)
RETURNS TABLE (
    "entry_id" uuid,
    "display_name" text,
    "username" text,
    "avatar_url" text,
    "default_avatar_index" integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT c.id,
           coalesce(a.discord_display_name, a.discord_username, 'Discord user'),
           a.discord_username,
           a.discord_avatar_url,
           ((a.discord_user_id::bigint >> 22) % 6)::integer
    FROM public.bracket_contests c
    JOIN public.user_accounts a ON a.user_id = c.user_id
    WHERE c.season_id = p_season_id
      AND c.status = 'published'
      AND public.bracket_contest_status(p_season_id) = 'closed';
$$;

REVOKE EXECUTE ON FUNCTION "public"."bracket_contest_entrants"(uuid) FROM "public";
GRANT EXECUTE ON FUNCTION "public"."bracket_contest_entrants"(uuid) TO "anon", "authenticated", "service_role";
