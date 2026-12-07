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
    match_mvp_player_id = NULL,
    loser_mvp_player_id = NULL,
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

REVOKE EXECUTE ON FUNCTION "public"."clear_playoff_downstream"(uuid) FROM "public", "anon";
GRANT EXECUTE ON FUNCTION "public"."clear_playoff_downstream"(uuid) TO "authenticated", "service_role";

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
    match_mvp_player_id = NULL,
    loser_mvp_player_id = NULL,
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
    match_mvp_player_id  = p_mvp_player_id,
    loser_mvp_player_id  = p_loser_mvp_player_id,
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
