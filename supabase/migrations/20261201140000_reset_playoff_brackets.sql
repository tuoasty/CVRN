CREATE OR REPLACE FUNCTION "public"."reset_playoff_brackets"("p_season_id" uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET "search_path" = ''
AS $$
DECLARE
    v_entries integer;
BEGIN
    IF NOT "public"."has_group"('super_admin') THEN
        RAISE EXCEPTION 'Only super admins can reset playoff brackets' USING ERRCODE = '42501';
    END IF;

    PERFORM 1 FROM "public"."seasons" WHERE "id" = "p_season_id" FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'season_not_found';
    END IF;

    DELETE FROM "public"."bracket_contests" WHERE "season_id" = "p_season_id";
    GET DIAGNOSTICS v_entries = ROW_COUNT;

    DELETE FROM "public"."matches" WHERE "season_id" = "p_season_id" AND "match_type" = 'playoffs';

    UPDATE "public"."seasons"
    SET "playoff_started" = false, "bracket_contest_closes_at" = NULL
    WHERE "id" = "p_season_id";

    RETURN v_entries;
END;
$$;

REVOKE EXECUTE ON FUNCTION "public"."reset_playoff_brackets"(uuid) FROM "public", "anon";
GRANT EXECUTE ON FUNCTION "public"."reset_playoff_brackets"(uuid) TO "authenticated";
