CREATE TYPE "public"."bracket_contest_entry_status" AS ENUM ('draft', 'published');

CREATE TABLE "public"."bracket_contests" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" uuid NOT NULL REFERENCES "auth"."users"("id") ON DELETE CASCADE,
    "season_id" uuid NOT NULL REFERENCES "public"."seasons"("id") ON DELETE CASCADE,
    "status" "public"."bracket_contest_entry_status" NOT NULL DEFAULT 'draft',
    "created_at" timestamp with time zone NOT NULL DEFAULT now(),
    "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT "bracket_contests_user_season_key" UNIQUE ("user_id", "season_id")
);

CREATE INDEX "bracket_contests_season_id_idx" ON "public"."bracket_contests" ("season_id");

CREATE TABLE "public"."bracket_contest_picks" (
    "contest_id" uuid NOT NULL REFERENCES "public"."bracket_contests"("id") ON DELETE CASCADE,
    "playoff_bracket_id" uuid NOT NULL REFERENCES "public"."playoff_brackets"("id") ON DELETE CASCADE,
    "team_id" uuid NOT NULL REFERENCES "public"."teams"("id"),
    PRIMARY KEY ("contest_id", "playoff_bracket_id")
);

CREATE INDEX "bracket_contest_picks_playoff_bracket_id_idx" ON "public"."bracket_contest_picks" ("playoff_bracket_id");
CREATE INDEX "bracket_contest_picks_team_id_idx" ON "public"."bracket_contest_picks" ("team_id");

CREATE OR REPLACE FUNCTION "public"."bracket_contest_status"("p_season_id" uuid)
RETURNS text
LANGUAGE sql STABLE
SET search_path = ''
AS $$
    SELECT CASE
        WHEN NOT s.playoff_started OR s.bracket_contest_closes_at IS NULL THEN 'not_open'
        WHEN s.bracket_contest_closes_at > now() THEN 'open'
        ELSE 'closed'
    END
    FROM public.seasons s
    WHERE s.id = p_season_id;
$$;

ALTER TABLE "public"."bracket_contests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."bracket_contest_picks" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "players read own bracket_contests" ON "public"."bracket_contests"
    FOR SELECT TO "authenticated"
    USING ("user_id" = (SELECT auth.uid()));

CREATE POLICY "anyone reads published bracket_contests after close" ON "public"."bracket_contests"
    FOR SELECT TO "authenticated", "anon"
    USING ("status" = 'published' AND "public"."bracket_contest_status"("season_id") = 'closed');

CREATE POLICY "super admins read bracket_contests" ON "public"."bracket_contests"
    FOR SELECT TO "authenticated"
    USING ((SELECT "public"."has_group"('super_admin')));

CREATE POLICY "super admins delete bracket_contests" ON "public"."bracket_contests"
    FOR DELETE TO "authenticated"
    USING ((SELECT "public"."has_group"('super_admin')));

CREATE POLICY "players read own bracket_contest_picks" ON "public"."bracket_contest_picks"
    FOR SELECT TO "authenticated"
    USING (EXISTS (
        SELECT 1 FROM "public"."bracket_contests" c
        WHERE c."id" = "contest_id" AND c."user_id" = (SELECT auth.uid())
    ));

CREATE POLICY "anyone reads published bracket_contest_picks after close" ON "public"."bracket_contest_picks"
    FOR SELECT TO "authenticated", "anon"
    USING (EXISTS (
        SELECT 1 FROM "public"."bracket_contests" c
        WHERE c."id" = "contest_id"
          AND c."status" = 'published'
          AND "public"."bracket_contest_status"(c."season_id") = 'closed'
    ));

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
    v_existing public.bracket_contests;
    v_row public.bracket_contests;
BEGIN
    IF public.bracket_contest_status(p_season_id) IS DISTINCT FROM 'open' THEN
        RAISE EXCEPTION 'bracket_contest_closed';
    END IF;

    SELECT * INTO v_existing
    FROM public.bracket_contests
    WHERE user_id = p_user_id AND season_id = p_season_id
    FOR UPDATE;

    IF v_existing.status = 'published' AND p_status = 'draft' THEN
        RAISE EXCEPTION 'bracket_contest_published';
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
    RETURNING * INTO v_row;

    DELETE FROM public.bracket_contest_picks WHERE contest_id = v_row.id;

    INSERT INTO public.bracket_contest_picks (contest_id, playoff_bracket_id, team_id)
    SELECT v_row.id, p.bracket_id, p.team_id
    FROM jsonb_to_recordset(p_picks) AS p(bracket_id uuid, team_id uuid);

    RETURN v_row;
END;
$$;

REVOKE EXECUTE ON FUNCTION "public"."save_bracket_contest"(uuid, uuid, "public"."bracket_contest_entry_status", jsonb) FROM "public", "anon", "authenticated";
GRANT EXECUTE ON FUNCTION "public"."save_bracket_contest"(uuid, uuid, "public"."bracket_contest_entry_status", jsonb) TO "service_role";
