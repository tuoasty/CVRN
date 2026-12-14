CREATE TABLE "public"."match_mvps" (
    "match_id" uuid PRIMARY KEY REFERENCES "public"."matches"("id") ON DELETE CASCADE,
    "player_id" uuid NOT NULL REFERENCES "public"."players"("id") ON DELETE CASCADE,
    "team_id" uuid NOT NULL REFERENCES "public"."teams"("id") ON DELETE CASCADE,
    "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX "match_mvps_player_id_idx" ON "public"."match_mvps" ("player_id");

ALTER TABLE "public"."match_mvps" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone can read match_mvps" ON "public"."match_mvps"
  FOR SELECT TO "authenticated", "anon" USING (true);

CREATE POLICY "admin, graphics insert match_mvps" ON "public"."match_mvps"
  FOR INSERT TO "authenticated"
  WITH CHECK ((SELECT "public"."has_any_group"(ARRAY['admin','graphics']::"public"."access_group"[])));

CREATE POLICY "admin, graphics update match_mvps" ON "public"."match_mvps"
  FOR UPDATE TO "authenticated"
  USING ((SELECT "public"."has_any_group"(ARRAY['admin','graphics']::"public"."access_group"[])))
  WITH CHECK ((SELECT "public"."has_any_group"(ARRAY['admin','graphics']::"public"."access_group"[])));

CREATE POLICY "admin, graphics delete match_mvps" ON "public"."match_mvps"
  FOR DELETE TO "authenticated"
  USING ((SELECT "public"."has_any_group"(ARRAY['admin','graphics']::"public"."access_group"[])));

INSERT INTO "public"."match_mvps" ("match_id", "player_id", "team_id")
SELECT
  s.id,
  s.match_mvp_player_id,
  CASE
    WHEN NOT EXISTS (SELECT 1 FROM "public"."player_team_seasons" p WHERE p.player_id = s.match_mvp_player_id AND p.team_id = s.winner_id)
     AND EXISTS (SELECT 1 FROM "public"."player_team_seasons" p WHERE p.player_id = s.match_mvp_player_id AND p.team_id = s.loser_id)
    THEN s.loser_id
    ELSE s.winner_id
  END
FROM (
  SELECT
    m.id,
    m.match_mvp_player_id,
    CASE WHEN m.home_sets_won > m.away_sets_won THEN m.home_team_id ELSE m.away_team_id END AS winner_id,
    CASE WHEN m.home_sets_won > m.away_sets_won THEN m.away_team_id ELSE m.home_team_id END AS loser_id
  FROM "public"."matches" m
  WHERE m.match_mvp_player_id IS NOT NULL
    AND m.home_team_id IS NOT NULL
    AND m.away_team_id IS NOT NULL
    AND m.home_sets_won <> m.away_sets_won
) s;

ALTER TABLE "public"."media_posts"
    DROP CONSTRAINT "media_posts_type_check",
    ADD CONSTRAINT "media_posts_type_check"
        CHECK (type IN ('gfx', 'video', 'news', 'recap', 'clip', 'totw', 'potw', 'article', 'champion', 'feature', 'results'));

CREATE UNIQUE INDEX "media_posts_one_match_results"
    ON "public"."media_posts" ("match_id")
    WHERE "type" = 'results' AND "match_id" IS NOT NULL;

CREATE OR REPLACE FUNCTION "public"."can_write_media_type"("t" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" = ''
    AS $$
  SELECT "public"."has_group"('admin')
    OR ("public"."has_group"('graphics') AND "t" IN ('gfx', 'totw', 'potw', 'champion', 'feature', 'results'))
    OR ("public"."has_group"('media') AND "t" = 'video')
    OR ("public"."has_group"('articles') AND "t" = 'article')
$$;

CREATE OR REPLACE FUNCTION complete_match(
  p_match_id            uuid,
  p_sets                jsonb,
  p_home_sets_won       int,
  p_away_sets_won       int,
  p_home_lvr            numeric     DEFAULT NULL,
  p_away_lvr            numeric     DEFAULT NULL,
  p_home_points         numeric     DEFAULT NULL,
  p_away_points         numeric     DEFAULT NULL,
  p_home_bonus          numeric     DEFAULT NULL,
  p_away_bonus          numeric     DEFAULT NULL,
  p_point_diff          numeric     DEFAULT NULL,
  p_mvp_player_id       uuid        DEFAULT NULL,
  p_loser_mvp_player_id uuid        DEFAULT NULL,
  p_is_forfeit          bool        DEFAULT false,
  p_scheduled_at        timestamptz DEFAULT NULL
)
RETURNS matches
LANGUAGE plpgsql
AS $$
DECLARE
  v_match matches%ROWTYPE;
BEGIN
  INSERT INTO match_sets (match_id, set_number, home_score, away_score)
  SELECT
    p_match_id,
    (s->>'set_number')::int,
    (s->>'home_score')::int,
    (s->>'away_score')::int
  FROM jsonb_array_elements(p_sets) AS s;

  UPDATE matches SET
    status               = 'completed',
    home_sets_won        = p_home_sets_won,
    away_sets_won        = p_away_sets_won,
    home_team_lvr        = p_home_lvr,
    away_team_lvr        = p_away_lvr,
    home_team_points     = p_home_points,
    away_team_points     = p_away_points,
    home_team_bonus      = p_home_bonus,
    away_team_bonus      = p_away_bonus,
    point_diff           = p_point_diff,
    is_forfeit           = p_is_forfeit,
    scheduled_at         = p_scheduled_at
  WHERE id = p_match_id;

  SELECT * INTO v_match FROM matches WHERE id = p_match_id;

  IF v_match.match_type = 'playoffs'
     AND v_match.home_team_id IS NOT NULL
     AND v_match.away_team_id IS NOT NULL
  THEN
    PERFORM advance_playoff_winner(p_match_id);
  END IF;

  SELECT * INTO v_match FROM matches WHERE id = p_match_id;
  RETURN v_match;
END;
$$;

CREATE OR REPLACE FUNCTION "public"."clear_playoff_downstream"("p_bracket_id" uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_brackets uuid[];
  v_matches  uuid[];
BEGIN
  WITH RECURSIVE downstream(bracket_id, match_id, next_bracket_id, loser_next_bracket_id) AS (
    SELECT pb.id, pb.match_id, pb.next_bracket_id, pb.loser_next_bracket_id
    FROM public.playoff_brackets pb
    JOIN public.playoff_brackets s ON s.id = p_bracket_id
    WHERE pb.id = s.next_bracket_id OR pb.id = s.loser_next_bracket_id

    UNION

    SELECT pb.id, pb.match_id, pb.next_bracket_id, pb.loser_next_bracket_id
    FROM public.playoff_brackets pb
    JOIN downstream d ON pb.id = d.next_bracket_id OR pb.id = d.loser_next_bracket_id
  )
  SELECT array_agg(bracket_id), array_agg(match_id) INTO v_brackets, v_matches FROM downstream;

  IF v_brackets IS NULL THEN RETURN; END IF;

  DELETE FROM public.match_sets      WHERE match_id = ANY (v_matches);
  DELETE FROM public.match_officials WHERE match_id = ANY (v_matches);

  UPDATE public.matches m SET
    status              = 'pending',
    home_team_id        = CASE WHEN fed.home THEN NULL ELSE m.home_team_id END,
    away_team_id        = CASE WHEN fed.away THEN NULL ELSE m.away_team_id END,
    home_sets_won       = NULL,
    away_sets_won       = NULL,
    home_team_lvr       = NULL,
    away_team_lvr       = NULL,
    home_team_points    = NULL,
    away_team_points    = NULL,
    home_team_bonus     = NULL,
    away_team_bonus     = NULL,
    point_diff          = NULL,
    is_forfeit          = false,
    scheduled_at        = NULL
  FROM (
    SELECT b.match_id,
      EXISTS (SELECT 1 FROM public.playoff_brackets f WHERE (f.next_bracket_id = b.id AND f.winner_position = 'home') OR (f.loser_next_bracket_id = b.id AND f.loser_position = 'home')) AS home,
      EXISTS (SELECT 1 FROM public.playoff_brackets f WHERE (f.next_bracket_id = b.id AND f.winner_position = 'away') OR (f.loser_next_bracket_id = b.id AND f.loser_position = 'away')) AS away
    FROM public.playoff_brackets b
    WHERE b.id = ANY (v_brackets)
  ) fed
  WHERE m.id = fed.match_id;

  UPDATE public.playoff_brackets b SET
    seed_home = CASE WHEN EXISTS (SELECT 1 FROM public.playoff_brackets f WHERE (f.next_bracket_id = b.id AND f.winner_position = 'home') OR (f.loser_next_bracket_id = b.id AND f.loser_position = 'home')) THEN NULL ELSE b.seed_home END,
    seed_away = CASE WHEN EXISTS (SELECT 1 FROM public.playoff_brackets f WHERE (f.next_bracket_id = b.id AND f.winner_position = 'away') OR (f.loser_next_bracket_id = b.id AND f.loser_position = 'away')) THEN NULL ELSE b.seed_away END
  WHERE b.id = ANY (v_brackets);
END;
$$;

CREATE OR REPLACE FUNCTION public.void_match(p_match_id uuid)
 RETURNS matches
 LANGUAGE plpgsql
AS $function$
DECLARE
  v_start_bracket playoff_brackets%ROWTYPE;
  v_match         matches%ROWTYPE;
  v_season_id     uuid;
  r               record;
BEGIN
  DELETE FROM match_sets      WHERE match_id = p_match_id;
  DELETE FROM match_officials WHERE match_id = p_match_id;

  SELECT * INTO v_start_bracket FROM playoff_brackets WHERE match_id = p_match_id;

  IF FOUND THEN
    PERFORM public.clear_playoff_downstream(v_start_bracket.id);
  END IF;

  UPDATE matches SET
    status              = 'pending',
    home_sets_won       = NULL,
    away_sets_won       = NULL,
    home_team_lvr       = NULL,
    away_team_lvr       = NULL,
    home_team_points    = NULL,
    away_team_points    = NULL,
    home_team_bonus     = NULL,
    away_team_bonus     = NULL,
    point_diff          = NULL,
    is_forfeit          = false,
    scheduled_at        = NULL
  WHERE id = p_match_id;

  IF v_start_bracket.id IS NOT NULL THEN
    SELECT season_id INTO v_season_id FROM matches WHERE id = p_match_id;

    FOR r IN
      SELECT pb.match_id
      FROM playoff_brackets pb
      JOIN matches m ON m.id = pb.match_id
      WHERE pb.season_id = v_season_id
        AND m.status = 'completed'
        AND m.home_team_id IS NOT NULL
        AND m.away_team_id IS NOT NULL
      ORDER BY pb.display_order
    LOOP
      PERFORM advance_playoff_winner(r.match_id);
    END LOOP;
  END IF;

  SELECT * INTO v_match FROM matches WHERE id = p_match_id;
  RETURN v_match;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reapply_match_result(p_match_id uuid, p_sets jsonb, p_home_sets_won integer, p_away_sets_won integer, p_home_lvr numeric DEFAULT NULL::numeric, p_away_lvr numeric DEFAULT NULL::numeric, p_home_points numeric DEFAULT NULL::numeric, p_away_points numeric DEFAULT NULL::numeric, p_home_bonus numeric DEFAULT NULL::numeric, p_away_bonus numeric DEFAULT NULL::numeric, p_point_diff numeric DEFAULT NULL::numeric, p_mvp_player_id uuid DEFAULT NULL::uuid, p_loser_mvp_player_id uuid DEFAULT NULL::uuid, p_is_forfeit boolean DEFAULT false)
 RETURNS matches
 LANGUAGE plpgsql
AS $function$
DECLARE
  v_start_bracket playoff_brackets%ROWTYPE;
  v_match         matches%ROWTYPE;
  v_season_id     uuid;
  v_old_home_won  boolean;
  v_new_home_won  boolean;
  r               record;
BEGIN
  SELECT (home_sets_won > away_sets_won) INTO v_old_home_won
  FROM matches WHERE id = p_match_id;

  DELETE FROM match_sets WHERE match_id = p_match_id;

  INSERT INTO match_sets (match_id, set_number, home_score, away_score)
  SELECT
    p_match_id,
    (s->>'set_number')::int,
    (s->>'home_score')::int,
    (s->>'away_score')::int
  FROM jsonb_array_elements(p_sets) AS s;

  UPDATE matches SET
    home_sets_won        = p_home_sets_won,
    away_sets_won        = p_away_sets_won,
    home_team_lvr        = p_home_lvr,
    away_team_lvr        = p_away_lvr,
    home_team_points     = p_home_points,
    away_team_points     = p_away_points,
    home_team_bonus      = p_home_bonus,
    away_team_bonus      = p_away_bonus,
    point_diff           = p_point_diff,
    is_forfeit           = p_is_forfeit
  WHERE id = p_match_id;

  v_new_home_won := (p_home_sets_won > p_away_sets_won);

  SELECT * INTO v_start_bracket FROM playoff_brackets WHERE match_id = p_match_id;

  IF FOUND THEN
    IF v_old_home_won IS DISTINCT FROM v_new_home_won THEN

      SELECT season_id INTO v_season_id FROM matches WHERE id = p_match_id;

      PERFORM public.clear_playoff_downstream(v_start_bracket.id);

      FOR r IN
        SELECT pb.match_id
        FROM playoff_brackets pb
        JOIN matches m ON m.id = pb.match_id
        WHERE pb.season_id = v_season_id
          AND m.status = 'completed'
          AND m.home_team_id IS NOT NULL
          AND m.away_team_id IS NOT NULL
        ORDER BY pb.display_order
      LOOP
        PERFORM advance_playoff_winner(r.match_id);
      END LOOP;
    ELSE

      PERFORM advance_playoff_winner(p_match_id);
    END IF;
  END IF;

  SELECT * INTO v_match FROM matches WHERE id = p_match_id;
  RETURN v_match;
END;
$function$;
