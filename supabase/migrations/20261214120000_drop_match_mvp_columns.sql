DROP FUNCTION public.complete_match(uuid, jsonb, int, int, numeric, numeric, numeric, numeric, numeric, numeric, numeric, uuid, uuid, bool, timestamptz);

CREATE FUNCTION public.complete_match(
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

DROP FUNCTION public.reapply_match_result(uuid, jsonb, int, int, numeric, numeric, numeric, numeric, numeric, numeric, numeric, uuid, uuid, bool);

CREATE FUNCTION public.reapply_match_result(p_match_id uuid, p_sets jsonb, p_home_sets_won integer, p_away_sets_won integer, p_home_lvr numeric DEFAULT NULL::numeric, p_away_lvr numeric DEFAULT NULL::numeric, p_home_points numeric DEFAULT NULL::numeric, p_away_points numeric DEFAULT NULL::numeric, p_home_bonus numeric DEFAULT NULL::numeric, p_away_bonus numeric DEFAULT NULL::numeric, p_point_diff numeric DEFAULT NULL::numeric, p_is_forfeit boolean DEFAULT false)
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

ALTER TABLE "public"."matches" DROP COLUMN "match_mvp_player_id", DROP COLUMN "loser_mvp_player_id";
