CREATE OR REPLACE FUNCTION "public"."publish_bracket_contest"("p_user_id" uuid, "p_season_id" uuid)
RETURNS "public"."bracket_contests"
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_row public.bracket_contests;
BEGIN
    PERFORM 1 FROM public.seasons WHERE id = p_season_id FOR SHARE;

    IF public.bracket_contest_status(p_season_id) IS DISTINCT FROM 'closed' THEN
        RAISE EXCEPTION 'bracket_contest_not_closed';
    END IF;

    UPDATE public.bracket_contests
    SET status = 'published', updated_at = now()
    WHERE user_id = p_user_id AND season_id = p_season_id AND status = 'draft'
    RETURNING * INTO v_row;

    IF v_row.id IS NULL THEN
        RAISE EXCEPTION 'bracket_contest_no_draft';
    END IF;

    RETURN v_row;
END;
$$;

REVOKE EXECUTE ON FUNCTION "public"."publish_bracket_contest"(uuid, uuid) FROM "public", "anon", "authenticated";
GRANT EXECUTE ON FUNCTION "public"."publish_bracket_contest"(uuid, uuid) TO "service_role";
