CREATE OR REPLACE FUNCTION "public"."save_bracket_contest"(
    "p_user_id" uuid,
    "p_season_id" uuid,
    "p_status" "public"."bracket_contest_entry_status",
    "p_picks" jsonb
)
RETURNS "public"."bracket_contests"
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_row public.bracket_contests;
BEGIN
    PERFORM 1 FROM public.seasons WHERE id = p_season_id FOR SHARE;

    IF public.bracket_contest_status(p_season_id) IS DISTINCT FROM 'open' THEN
        RAISE EXCEPTION 'bracket_contest_closed';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM jsonb_to_recordset(p_picks) AS p(bracket_id uuid, team_id uuid)
        LEFT JOIN public.playoff_brackets b ON b.id = p.bracket_id
        WHERE b.id IS NULL OR b.season_id <> p_season_id
    ) THEN
        RAISE EXCEPTION 'bracket_contest_foreign_bracket';
    END IF;

    INSERT INTO public.bracket_contests (user_id, season_id, status)
    VALUES (p_user_id, p_season_id, p_status)
    ON CONFLICT (user_id, season_id)
    DO UPDATE SET status = EXCLUDED.status, updated_at = now()
    WHERE public.bracket_contests.status = 'draft' OR EXCLUDED.status = 'published'
    RETURNING * INTO v_row;

    IF v_row.id IS NULL THEN
        RAISE EXCEPTION 'bracket_contest_published';
    END IF;

    DELETE FROM public.bracket_contest_picks WHERE contest_id = v_row.id;

    INSERT INTO public.bracket_contest_picks (contest_id, playoff_bracket_id, team_id)
    SELECT v_row.id, p.bracket_id, p.team_id
    FROM jsonb_to_recordset(p_picks) AS p(bracket_id uuid, team_id uuid);

    RETURN v_row;
END;
$$;

REVOKE EXECUTE ON FUNCTION "public"."save_bracket_contest"(uuid, uuid, "public"."bracket_contest_entry_status", jsonb) FROM "public", "anon", "authenticated";
GRANT EXECUTE ON FUNCTION "public"."save_bracket_contest"(uuid, uuid, "public"."bracket_contest_entry_status", jsonb) TO "service_role";
