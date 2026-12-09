ALTER TABLE "public"."player_match_stats"
  ADD COLUMN "block_errors" integer NOT NULL DEFAULT 0 CHECK ("block_errors" >= 0);

CREATE OR REPLACE FUNCTION public.replace_match_player_stats(
  p_match_id uuid,
  p_rows     jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  DELETE FROM public.player_match_stats WHERE match_id = p_match_id;

  IF p_rows IS NOT NULL AND jsonb_array_length(p_rows) > 0 THEN
    INSERT INTO public.player_match_stats (
      match_id, player_id, team_id, set_number,
      position,
      ape_kills, ape_attempts, delay_kills, quick_kills, wipes_tools,
      kill_attempts, spiking_errors,
      assists, setting_errors,
      kill_blocks, block_touches,
      digs, block_follows, dives,
      aces, jump_serve_aces, float_aces, service_errors,
      misc_errors, receive_errors, block_errors
    )
    SELECT
      (r->>'match_id')::uuid,
      (r->>'player_id')::uuid,
      (r->>'team_id')::uuid,
      (r->>'set_number')::int,
      NULLIF(r->>'position', ''),
      COALESCE((r->>'ape_kills')::int, 0), COALESCE((r->>'ape_attempts')::int, 0),
      COALESCE((r->>'delay_kills')::int, 0), COALESCE((r->>'quick_kills')::int, 0), COALESCE((r->>'wipes_tools')::int, 0),
      COALESCE((r->>'kill_attempts')::int, 0), COALESCE((r->>'spiking_errors')::int, 0),
      COALESCE((r->>'assists')::int, 0), COALESCE((r->>'setting_errors')::int, 0),
      COALESCE((r->>'kill_blocks')::int, 0), COALESCE((r->>'block_touches')::int, 0),
      COALESCE((r->>'digs')::int, 0), COALESCE((r->>'block_follows')::int, 0), COALESCE((r->>'dives')::int, 0),
      COALESCE((r->>'aces')::int, 0), COALESCE((r->>'jump_serve_aces')::int, 0), COALESCE((r->>'float_aces')::int, 0), COALESCE((r->>'service_errors')::int, 0),
      COALESCE((r->>'misc_errors')::int, 0), COALESCE((r->>'receive_errors')::int, 0),
      COALESCE((r->>'block_errors')::int, 0)
    FROM jsonb_array_elements(p_rows) AS r;
  END IF;
END;
$$;

CREATE OR REPLACE VIEW "public"."v_player_match_stat_sets" AS
WITH derived AS (
  SELECT
    pms.*,
    (pms.ape_kills + pms.delay_kills + pms.quick_kills + pms.wipes_tools)            AS total_kills,
    pms.kill_attempts                                                                AS total_attempts,
    (pms.spiking_errors + pms.setting_errors + pms.service_errors + pms.misc_errors + pms.receive_errors + pms.block_errors) AS total_errors,
    (pms.kill_blocks + pms.block_touches)                                            AS total_blocks,
    (pms.serve_receives + pms.digs + pms.block_follows + pms.dives)                  AS total_receives,
    (pms.aces + pms.jump_serve_aces + pms.float_aces)                                AS total_aces
  FROM "public"."player_match_stats" pms
)
SELECT
  d.match_id,
  d.player_id,
  d.team_id,
  d.set_number,

  p.username,
  p.display_name,
  p.avatar_url,
  t.name AS team_name,

  d.ape_kills,
  d.ape_attempts,
  d.delay_kills,
  d.quick_kills,
  d.wipes_tools,
  d.kill_attempts,
  d.spiking_errors,
  d.assists,
  d.setting_errors,
  d.kill_blocks,
  d.block_touches,
  d.serve_receives,
  d.digs,
  d.block_follows,
  d.dives,
  d.aces,
  d.service_errors,
  d.misc_errors,

  d.total_kills,
  d.total_attempts,
  d.total_errors,
  d.total_blocks,
  d.total_receives,

  CASE WHEN d.total_attempts = 0 THEN NULL
       ELSE (d.total_kills - d.spiking_errors)::numeric / d.total_attempts END AS hit_eff,
  CASE WHEN (d.assists + d.setting_errors) = 0 THEN NULL
       ELSE d.assists::numeric / (d.assists + d.setting_errors) END AS set_eff,
  CASE WHEN d.total_blocks = 0 THEN NULL
       ELSE d.kill_blocks::numeric / d.total_blocks END AS kb_pct,
  (d.total_aces - d.service_errors)                                         AS service_score,
  ( d.total_kills + d.assists + d.total_blocks + d.total_receives
  + d.total_aces - d.total_errors )                                         AS contributions,
  ( d.total_kills + d.kill_blocks + d.total_aces )                          AS points,

  d.receive_errors,
  d.jump_serve_aces,
  d.float_aces,
  d.total_aces,
  d.position,
  d.block_errors
FROM derived d
JOIN "public"."players" p ON p.id = d.player_id
JOIN "public"."teams"   t ON t.id = d.team_id;

CREATE OR REPLACE VIEW "public"."v_player_match_stat_totals" AS
WITH sums AS (
  SELECT
    pms.match_id,
    pms.player_id,
    pms.team_id,
    SUM(pms.ape_kills)      AS ape_kills,
    SUM(pms.ape_attempts)   AS ape_attempts,
    SUM(pms.delay_kills)    AS delay_kills,
    SUM(pms.quick_kills)    AS quick_kills,
    SUM(pms.wipes_tools)    AS wipes_tools,
    SUM(pms.kill_attempts)  AS kill_attempts,
    SUM(pms.spiking_errors) AS spiking_errors,
    SUM(pms.assists)        AS assists,
    SUM(pms.setting_errors) AS setting_errors,
    SUM(pms.kill_blocks)    AS kill_blocks,
    SUM(pms.block_touches)  AS block_touches,
    SUM(pms.serve_receives) AS serve_receives,
    SUM(pms.digs)           AS digs,
    SUM(pms.block_follows)  AS block_follows,
    SUM(pms.dives)          AS dives,
    SUM(pms.aces)           AS aces,
    SUM(pms.service_errors) AS service_errors,
    SUM(pms.misc_errors)    AS misc_errors,
    SUM(pms.receive_errors) AS receive_errors,
    SUM(pms.block_errors)   AS block_errors,
    SUM(pms.jump_serve_aces) AS jump_serve_aces,
    SUM(pms.float_aces)      AS float_aces,

    COUNT(*) FILTER (WHERE (
      pms.ape_kills + pms.ape_attempts + pms.delay_kills + pms.quick_kills +
      pms.wipes_tools + pms.kill_attempts + pms.spiking_errors + pms.assists +
      pms.setting_errors + pms.kill_blocks + pms.block_touches + pms.serve_receives +
      pms.digs + pms.block_follows + pms.dives + pms.aces +
      pms.jump_serve_aces + pms.float_aces +
      pms.service_errors + pms.misc_errors + pms.receive_errors + pms.block_errors
    ) > 0)::int             AS sets_played
  FROM "public"."player_match_stats" pms
  GROUP BY pms.match_id, pms.player_id, pms.team_id
),
derived AS (
  SELECT
    s.*,
    (s.ape_kills + s.delay_kills + s.quick_kills + s.wipes_tools)            AS total_kills,
    s.kill_attempts                                                          AS total_attempts,
    (s.spiking_errors + s.setting_errors + s.service_errors + s.misc_errors + s.receive_errors + s.block_errors) AS total_errors,
    (s.kill_blocks + s.block_touches)                                        AS total_blocks,
    (s.serve_receives + s.digs + s.block_follows + s.dives)                  AS total_receives,
    (s.aces + s.jump_serve_aces + s.float_aces)                              AS total_aces
  FROM sums s
)
SELECT
  d.match_id,
  d.player_id,
  d.team_id,

  p.username,
  p.display_name,
  p.avatar_url,
  t.name AS team_name,

  d.ape_kills,
  d.ape_attempts,
  d.delay_kills,
  d.quick_kills,
  d.wipes_tools,
  d.kill_attempts,
  d.spiking_errors,
  d.assists,
  d.setting_errors,
  d.kill_blocks,
  d.block_touches,
  d.serve_receives,
  d.digs,
  d.block_follows,
  d.dives,
  d.aces,
  d.service_errors,
  d.misc_errors,
  d.sets_played,

  d.total_kills,
  d.total_attempts,
  d.total_errors,
  d.total_blocks,
  d.total_receives,

  CASE WHEN d.total_attempts = 0 THEN NULL
       ELSE (d.total_kills - d.spiking_errors)::numeric / d.total_attempts END AS hit_eff,
  CASE WHEN (d.assists + d.setting_errors) = 0 THEN NULL
       ELSE d.assists::numeric / (d.assists + d.setting_errors) END AS set_eff,
  CASE WHEN d.total_blocks = 0 THEN NULL
       ELSE d.kill_blocks::numeric / d.total_blocks END AS kb_pct,
  (d.total_aces - d.service_errors)                                         AS service_score,
  ( d.total_kills + d.assists + d.total_blocks + d.total_receives
  + d.total_aces - d.total_errors )                                         AS contributions,
  ( d.total_kills + d.kill_blocks + d.total_aces )                          AS points,

  d.receive_errors,
  d.jump_serve_aces,
  d.float_aces,
  d.total_aces,
  d.block_errors
FROM derived d
JOIN "public"."players" p ON p.id = d.player_id
JOIN "public"."teams"   t ON t.id = d.team_id;

CREATE OR REPLACE FUNCTION "public"."get_player_season_stats_scoped"(
  "p_season_id" "uuid" DEFAULT NULL,
  "p_from" timestamp with time zone DEFAULT NULL,
  "p_to" timestamp with time zone DEFAULT NULL,
  "p_position" "text" DEFAULT NULL
)
RETURNS TABLE (
  "player_id" "uuid",
  "season_id" "uuid",
  "sets_played" numeric,
  "matches_played" integer,
  "ape_kills_per_set" numeric,
  "ape_attempts_per_set" numeric,
  "delay_kills_per_set" numeric,
  "quick_kills_per_set" numeric,
  "wipes_tools_per_set" numeric,
  "kills_per_set" numeric,
  "kill_attempts_per_set" numeric,
  "spiking_errors_per_set" numeric,
  "assists_per_set" numeric,
  "setting_errors_per_set" numeric,
  "kill_blocks_per_set" numeric,
  "block_touches_per_set" numeric,
  "blocks_per_set" numeric,
  "serve_receives_per_set" numeric,
  "digs_per_set" numeric,
  "block_follows_per_set" numeric,
  "dives_per_set" numeric,
  "receives_per_set" numeric,
  "aces_per_set" numeric,
  "service_errors_per_set" numeric,
  "service_score" integer,
  "misc_errors_per_set" numeric,
  "errors_per_set" numeric,
  "hit_eff" numeric,
  "kb_pct" numeric,
  "set_eff" numeric,
  "points_total" integer,
  "points_per_set" numeric,
  "kill_blocks_total" integer,
  "block_touches_total" integer,
  "assists_total" integer,
  "setting_errors_total" integer,
  "serve_receives_total" integer,
  "digs_total" integer,
  "block_follows_total" integer,
  "dives_total" integer,
  "ape_kills_total" integer,
  "delay_kills_total" integer,
  "quick_kills_total" integer,
  "wipes_tools_total" integer,
  "spiking_errors_total" integer,
  "aces_total" integer,
  "service_errors_total" integer,
  "kills_total" integer,
  "blocks_total" integer,
  "receives_total" integer,
  "kill_attempts_total" integer,
  "ape_attempts_total" integer,
  "misc_errors_total" integer,
  "receive_errors_total" integer,
  "rec_eff" numeric,
  "errors_total" integer,
  "jump_serve_aces_total" integer,
  "float_aces_total" integer,
  "jump_serve_aces_per_set" numeric,
  "float_aces_per_set" numeric
)
LANGUAGE "sql"
STABLE
AS $$
WITH raw AS (
  SELECT
    pms.player_id,
    m.season_id,
    SUM(CASE WHEN pms.set_number = 5 THEN 0.5 ELSE 1 END)::numeric AS sets_played,
    COUNT(DISTINCT pms.match_id)::int         AS matches_played,
    SUM(pms.ape_kills)::int                   AS ape_kills_total,
    SUM(pms.ape_attempts)::int                AS ape_attempts_total,
    SUM(pms.delay_kills)::int                 AS delay_kills_total,
    SUM(pms.quick_kills)::int                 AS quick_kills_total,
    SUM(pms.wipes_tools)::int                 AS wipes_tools_total,
    SUM(pms.kill_attempts)::int               AS kill_attempts_total,
    SUM(pms.spiking_errors)::int              AS spiking_errors_total,
    SUM(pms.assists)::int                     AS assists_total,
    SUM(pms.setting_errors)::int              AS setting_errors_total,
    SUM(pms.kill_blocks)::int                 AS kill_blocks_total,
    SUM(pms.block_touches)::int               AS block_touches_total,
    SUM(pms.serve_receives)::int              AS serve_receives_total,
    SUM(pms.digs)::int                        AS digs_total,
    SUM(pms.block_follows)::int               AS block_follows_total,
    SUM(pms.dives)::int                       AS dives_total,
    SUM(pms.aces + pms.jump_serve_aces + pms.float_aces)::int AS aces_total,
    SUM(pms.jump_serve_aces)::int             AS jump_serve_aces_total,
    SUM(pms.float_aces)::int                  AS float_aces_total,
    SUM(pms.service_errors)::int              AS service_errors_total,
    SUM(pms.misc_errors)::int                 AS misc_errors_total,
    SUM(pms.receive_errors)::int              AS receive_errors_total,
    SUM(pms.block_errors)::int                AS block_errors_total
  FROM "public"."player_match_stats" pms
  JOIN "public"."matches" m ON m.id = pms.match_id
  WHERE m.status = 'completed'
    AND (p_season_id IS NULL OR m.season_id = p_season_id)
    AND (p_from IS NULL OR m.scheduled_at >= p_from)
    AND (p_to   IS NULL OR m.scheduled_at <  p_to)
    AND (p_position IS NULL OR pms.position = p_position OR pms.position IS NULL)
    AND (
      pms.ape_kills + pms.ape_attempts + pms.delay_kills + pms.quick_kills +
      pms.wipes_tools + pms.kill_attempts + pms.spiking_errors + pms.assists +
      pms.setting_errors + pms.kill_blocks + pms.block_touches + pms.serve_receives +
      pms.digs + pms.block_follows + pms.dives + pms.aces +
      pms.jump_serve_aces + pms.float_aces +
      pms.service_errors + pms.misc_errors + pms.receive_errors + pms.block_errors
    ) > 0
  GROUP BY pms.player_id, m.season_id
)
SELECT
  r.player_id,
  r.season_id,
  r.sets_played,
  r.matches_played,

  ROUND(r.ape_kills_total::numeric       / r.sets_played, 2) AS ape_kills_per_set,
  ROUND(r.ape_attempts_total::numeric    / r.sets_played, 2) AS ape_attempts_per_set,
  ROUND(r.delay_kills_total::numeric     / r.sets_played, 2) AS delay_kills_per_set,
  ROUND(r.quick_kills_total::numeric     / r.sets_played, 2) AS quick_kills_per_set,
  ROUND(r.wipes_tools_total::numeric     / r.sets_played, 2) AS wipes_tools_per_set,
  ROUND((r.ape_kills_total + r.delay_kills_total + r.quick_kills_total + r.wipes_tools_total)::numeric
        / r.sets_played, 2)                                   AS kills_per_set,
  ROUND(r.kill_attempts_total::numeric   / r.sets_played, 2) AS kill_attempts_per_set,
  ROUND(r.spiking_errors_total::numeric  / r.sets_played, 2) AS spiking_errors_per_set,

  ROUND(r.assists_total::numeric         / r.sets_played, 2) AS assists_per_set,
  ROUND(r.setting_errors_total::numeric  / r.sets_played, 2) AS setting_errors_per_set,

  ROUND(r.kill_blocks_total::numeric     / r.sets_played, 2) AS kill_blocks_per_set,
  ROUND(r.block_touches_total::numeric   / r.sets_played, 2) AS block_touches_per_set,
  ROUND((r.kill_blocks_total + r.block_touches_total)::numeric
        / r.sets_played, 2)                                   AS blocks_per_set,

  ROUND(r.serve_receives_total::numeric  / r.sets_played, 2) AS serve_receives_per_set,
  ROUND(r.digs_total::numeric            / r.sets_played, 2) AS digs_per_set,
  ROUND(r.block_follows_total::numeric   / r.sets_played, 2) AS block_follows_per_set,
  ROUND(r.dives_total::numeric           / r.sets_played, 2) AS dives_per_set,
  ROUND((r.serve_receives_total + r.digs_total + r.block_follows_total + r.dives_total)::numeric
        / r.sets_played, 2)                                   AS receives_per_set,

  ROUND(r.aces_total::numeric            / r.sets_played, 2) AS aces_per_set,
  ROUND(r.service_errors_total::numeric  / r.sets_played, 2) AS service_errors_per_set,
  (r.aces_total - r.service_errors_total)                    AS service_score,

  ROUND(r.misc_errors_total::numeric     / r.sets_played, 2) AS misc_errors_per_set,
  ROUND((r.spiking_errors_total + r.setting_errors_total + r.service_errors_total + r.misc_errors_total + r.receive_errors_total + r.block_errors_total)::numeric
        / r.sets_played, 2)                                   AS errors_per_set,

  CASE
    WHEN r.kill_attempts_total = 0 THEN NULL
    ELSE ROUND(
      ((r.ape_kills_total + r.delay_kills_total + r.quick_kills_total + r.wipes_tools_total)
        - r.spiking_errors_total)::numeric
      / r.kill_attempts_total, 3)
  END AS hit_eff,
  CASE
    WHEN (r.kill_blocks_total + r.block_touches_total) = 0 THEN NULL
    ELSE ROUND(r.kill_blocks_total::numeric / (r.kill_blocks_total + r.block_touches_total), 3)
  END AS kb_pct,
  CASE
    WHEN (r.assists_total + r.setting_errors_total) = 0 THEN NULL
    ELSE ROUND(r.assists_total::numeric / (r.assists_total + r.setting_errors_total), 3)
  END AS set_eff,

  (r.ape_kills_total + r.delay_kills_total + r.quick_kills_total + r.wipes_tools_total
    + r.kill_blocks_total + r.aces_total)                     AS points_total,
  ROUND((r.ape_kills_total + r.delay_kills_total + r.quick_kills_total + r.wipes_tools_total
    + r.kill_blocks_total + r.aces_total)::numeric
        / r.sets_played, 2)                                   AS points_per_set,
  r.kill_blocks_total,
  r.block_touches_total,
  r.assists_total,
  r.setting_errors_total,
  r.serve_receives_total,
  r.digs_total,
  r.block_follows_total,
  r.dives_total,
  r.ape_kills_total,
  r.delay_kills_total,
  r.quick_kills_total,
  r.wipes_tools_total,
  r.spiking_errors_total,
  r.aces_total,
  r.service_errors_total,
  (r.ape_kills_total + r.delay_kills_total + r.quick_kills_total + r.wipes_tools_total) AS kills_total,
  (r.kill_blocks_total + r.block_touches_total)                                          AS blocks_total,
  (r.serve_receives_total + r.digs_total + r.block_follows_total + r.dives_total)         AS receives_total,

  r.kill_attempts_total,
  r.ape_attempts_total,
  r.misc_errors_total,

  r.receive_errors_total,
  CASE
    WHEN (r.serve_receives_total + r.digs_total + r.block_follows_total + r.dives_total + r.receive_errors_total) = 0 THEN NULL
    ELSE ROUND(
      ((r.serve_receives_total + r.digs_total + r.block_follows_total + r.dives_total) - r.receive_errors_total)::numeric
      / (r.serve_receives_total + r.digs_total + r.block_follows_total + r.dives_total + r.receive_errors_total), 3)
  END AS rec_eff,
  (r.spiking_errors_total + r.setting_errors_total + r.service_errors_total + r.misc_errors_total + r.receive_errors_total + r.block_errors_total) AS errors_total,

  r.jump_serve_aces_total,
  r.float_aces_total,
  ROUND(r.jump_serve_aces_total::numeric / r.sets_played, 2) AS jump_serve_aces_per_set,
  ROUND(r.float_aces_total::numeric      / r.sets_played, 2) AS float_aces_per_set
FROM raw r;
$$;

CREATE OR REPLACE FUNCTION "public"."get_player_raw_stat_totals"(
    "p_roblox_user_id" text,
    "p_season_number" integer DEFAULT NULL
)
RETURNS TABLE (
    "sets_played" numeric,
    "ape_kills" integer, "ape_attempts" integer, "delay_kills" integer, "quick_kills" integer,
    "wipes_tools" integer, "kill_attempts" integer, "spiking_errors" integer,
    "assists" integer, "setting_errors" integer,
    "kill_blocks" integer, "block_touches" integer,
    "digs" integer, "block_follows" integer, "dives" integer, "receive_errors" integer, "receives" integer,
    "jump_serve_aces" integer, "float_aces" integer, "service_errors" integer
)
LANGUAGE "sql" STABLE
AS $$
    SELECT
        COALESCE(SUM(CASE WHEN pms.set_number = 5 THEN 0.5 ELSE 1 END), 0)::numeric,
        COALESCE(SUM(pms.ape_kills), 0)::int, COALESCE(SUM(pms.ape_attempts), 0)::int,
        COALESCE(SUM(pms.delay_kills), 0)::int, COALESCE(SUM(pms.quick_kills), 0)::int,
        COALESCE(SUM(pms.wipes_tools), 0)::int, COALESCE(SUM(pms.kill_attempts), 0)::int,
        COALESCE(SUM(pms.spiking_errors), 0)::int,
        COALESCE(SUM(pms.assists), 0)::int, COALESCE(SUM(pms.setting_errors), 0)::int,
        COALESCE(SUM(pms.kill_blocks), 0)::int, COALESCE(SUM(pms.block_touches), 0)::int,
        COALESCE(SUM(pms.digs), 0)::int, COALESCE(SUM(pms.block_follows), 0)::int,
        COALESCE(SUM(pms.dives), 0)::int, COALESCE(SUM(pms.receive_errors), 0)::int,
        COALESCE(SUM(pms.serve_receives + pms.digs + pms.block_follows + pms.dives), 0)::int,
        COALESCE(SUM(pms.jump_serve_aces + pms.aces), 0)::int, COALESCE(SUM(pms.float_aces), 0)::int,
        COALESCE(SUM(pms.service_errors), 0)::int
    FROM "public"."player_match_stats" pms
    JOIN "public"."players" pl ON pl.id = pms.player_id
    JOIN "public"."matches" m ON m.id = pms.match_id
    JOIN "public"."seasons" s ON s.id = m.season_id
    WHERE pl.roblox_user_id = p_roblox_user_id::bigint
      AND m.status = 'completed'
      AND (p_season_number IS NULL OR s.season_number = p_season_number)
      AND (
        pms.ape_kills + pms.ape_attempts + pms.delay_kills + pms.quick_kills +
        pms.wipes_tools + pms.kill_attempts + pms.spiking_errors + pms.assists +
        pms.setting_errors + pms.kill_blocks + pms.block_touches + pms.serve_receives +
        pms.digs + pms.block_follows + pms.dives + pms.aces +
        pms.jump_serve_aces + pms.float_aces + pms.service_errors + pms.misc_errors + pms.receive_errors + pms.block_errors
      ) > 0
$$;

CREATE OR REPLACE FUNCTION "public"."get_raw_stat_summary"("p_season_number" integer DEFAULT NULL)
RETURNS TABLE (
    "sets_played_min" numeric, "sets_played_max" numeric, "sets_played_mean" numeric,
    "ape_kills_min" integer, "ape_kills_max" integer, "ape_kills_mean" numeric,
    "ape_attempts_min" integer, "ape_attempts_max" integer, "ape_attempts_mean" numeric,
    "delay_kills_min" integer, "delay_kills_max" integer, "delay_kills_mean" numeric,
    "quick_kills_min" integer, "quick_kills_max" integer, "quick_kills_mean" numeric,
    "wipes_tools_min" integer, "wipes_tools_max" integer, "wipes_tools_mean" numeric,
    "kill_attempts_min" integer, "kill_attempts_max" integer, "kill_attempts_mean" numeric,
    "spiking_errors_min" integer, "spiking_errors_max" integer, "spiking_errors_mean" numeric,
    "assists_min" integer, "assists_max" integer, "assists_mean" numeric,
    "setting_errors_min" integer, "setting_errors_max" integer, "setting_errors_mean" numeric,
    "kill_blocks_min" integer, "kill_blocks_max" integer, "kill_blocks_mean" numeric,
    "block_touches_min" integer, "block_touches_max" integer, "block_touches_mean" numeric,
    "receives_min" integer, "receives_max" integer, "receives_mean" numeric,
    "digs_min" integer, "digs_max" integer, "digs_mean" numeric,
    "block_follows_min" integer, "block_follows_max" integer, "block_follows_mean" numeric,
    "dives_min" integer, "dives_max" integer, "dives_mean" numeric,
    "receive_errors_min" integer, "receive_errors_max" integer, "receive_errors_mean" numeric,
    "jump_serve_aces_min" integer, "jump_serve_aces_max" integer, "jump_serve_aces_mean" numeric,
    "float_aces_min" integer, "float_aces_max" integer, "float_aces_mean" numeric,
    "service_errors_min" integer, "service_errors_max" integer, "service_errors_mean" numeric,

    "points_per_set_min" numeric, "points_per_set_max" numeric, "points_per_set_mean" numeric,
    "kills_per_set_min" numeric, "kills_per_set_max" numeric, "kills_per_set_mean" numeric,
    "hit_pct_min" numeric, "hit_pct_max" numeric, "hit_pct_mean" numeric,
    "assists_per_set_min" numeric, "assists_per_set_max" numeric, "assists_per_set_mean" numeric,
    "set_pct_min" numeric, "set_pct_max" numeric, "set_pct_mean" numeric,
    "blocks_per_set_min" numeric, "blocks_per_set_max" numeric, "blocks_per_set_mean" numeric,
    "kb_pct_min" numeric, "kb_pct_max" numeric, "kb_pct_mean" numeric,
    "receives_per_set_min" numeric, "receives_per_set_max" numeric, "receives_per_set_mean" numeric,
    "rec_pct_min" numeric, "rec_pct_max" numeric, "rec_pct_mean" numeric,
    "aces_per_set_min" numeric, "aces_per_set_max" numeric, "aces_per_set_mean" numeric
)
LANGUAGE "sql" STABLE
AS $$
    WITH per_player AS (
        SELECT
            pms.player_id,
            SUM(CASE WHEN pms.set_number = 5 THEN 0.5 ELSE 1 END)::numeric AS sets_played,
            SUM(pms.ape_kills)::int AS ape_kills, SUM(pms.ape_attempts)::int AS ape_attempts,
            SUM(pms.delay_kills)::int AS delay_kills, SUM(pms.quick_kills)::int AS quick_kills,
            SUM(pms.wipes_tools)::int AS wipes_tools, SUM(pms.kill_attempts)::int AS kill_attempts,
            SUM(pms.spiking_errors)::int AS spiking_errors,
            SUM(pms.assists)::int AS assists, SUM(pms.setting_errors)::int AS setting_errors,
            SUM(pms.kill_blocks)::int AS kill_blocks, SUM(pms.block_touches)::int AS block_touches,
            SUM(pms.serve_receives + pms.digs + pms.block_follows + pms.dives)::int AS receives,
            SUM(pms.digs)::int AS digs, SUM(pms.block_follows)::int AS block_follows,
            SUM(pms.dives)::int AS dives, SUM(pms.receive_errors)::int AS receive_errors,
            SUM(pms.jump_serve_aces + pms.aces)::int AS jump_serve_aces, SUM(pms.float_aces)::int AS float_aces,
            SUM(pms.service_errors)::int AS service_errors
        FROM "public"."player_match_stats" pms
        JOIN "public"."matches" m ON m.id = pms.match_id
        JOIN "public"."seasons" s ON s.id = m.season_id
        WHERE m.status = 'completed'
          AND (p_season_number IS NULL OR s.season_number = p_season_number)
          AND (
            pms.ape_kills + pms.ape_attempts + pms.delay_kills + pms.quick_kills +
            pms.wipes_tools + pms.kill_attempts + pms.spiking_errors + pms.assists +
            pms.setting_errors + pms.kill_blocks + pms.block_touches + pms.serve_receives +
            pms.digs + pms.block_follows + pms.dives + pms.aces +
            pms.jump_serve_aces + pms.float_aces + pms.service_errors + pms.misc_errors + pms.receive_errors + pms.block_errors
          ) > 0
        GROUP BY pms.player_id
    ),
    qualified AS (
        SELECT
            *,
            (ape_kills + delay_kills + quick_kills + wipes_tools) AS kills,
            (kill_blocks + block_touches) AS blocks,
            (jump_serve_aces + float_aces) AS aces
        FROM per_player
    ),
    rated AS (
        SELECT *, (kills + kill_blocks + aces) AS points
        FROM qualified
    ),
    league AS (
        SELECT
            SUM(points)::numeric / SUM(sets_played) AS points_mu,
            SUM(kills)::numeric / SUM(sets_played) AS kills_mu,
            SUM(assists)::numeric / SUM(sets_played) AS assists_mu,
            SUM(blocks)::numeric / SUM(sets_played) AS blocks_mu,
            SUM(receives)::numeric / SUM(sets_played) AS receives_mu,
            SUM(aces)::numeric / SUM(sets_played) AS aces_mu
        FROM rated
    ),
    shrinkage AS (
        SELECT
            1.2::numeric AS points_k,
            1.2::numeric AS kills_k,
            0.1::numeric AS assists_k,
            0.6::numeric AS blocks_k,
            0.9::numeric AS receives_k,
            3.6::numeric AS aces_k
    ),
    gated AS (
        SELECT
            r.*,
            ROUND((r.points + sh.points_k * lg.points_mu) / (r.sets_played + sh.points_k), 3) AS points_per_set,
            ROUND((r.kills + sh.kills_k * lg.kills_mu) / (r.sets_played + sh.kills_k), 3) AS kills_per_set,
            CASE WHEN r.sets_played >= 4 AND r.kill_attempts >= 10
                THEN ROUND((r.kills - r.spiking_errors)::numeric / r.kill_attempts, 3) END AS hit_pct,
            ROUND((r.assists + sh.assists_k * lg.assists_mu) / (r.sets_played + sh.assists_k), 3) AS assists_per_set,
            CASE WHEN r.sets_played >= 4 AND (r.assists + r.setting_errors) >= 10
                THEN ROUND(r.assists::numeric / (r.assists + r.setting_errors), 3) END AS set_pct,
            ROUND((r.blocks + sh.blocks_k * lg.blocks_mu) / (r.sets_played + sh.blocks_k), 3) AS blocks_per_set,
            CASE WHEN r.sets_played >= 4 AND r.blocks >= 5
                THEN ROUND(r.kill_blocks::numeric / r.blocks, 3) END AS kb_pct,
            ROUND((r.receives + sh.receives_k * lg.receives_mu) / (r.sets_played + sh.receives_k), 3) AS receives_per_set,
            CASE WHEN r.sets_played >= 4 AND (r.receives + r.receive_errors) >= 5
                THEN ROUND((r.receives - r.receive_errors)::numeric / (r.receives + r.receive_errors), 3) END AS rec_pct,
            ROUND((r.aces + sh.aces_k * lg.aces_mu) / (r.sets_played + sh.aces_k), 3) AS aces_per_set
        FROM rated r
        CROSS JOIN league lg
        CROSS JOIN shrinkage sh
    )
    SELECT
        MIN(sets_played), MAX(sets_played), ROUND(AVG(sets_played), 2),
        MIN(ape_kills), MAX(ape_kills), ROUND(AVG(ape_kills), 2),
        MIN(ape_attempts), MAX(ape_attempts), ROUND(AVG(ape_attempts), 2),
        MIN(delay_kills), MAX(delay_kills), ROUND(AVG(delay_kills), 2),
        MIN(quick_kills), MAX(quick_kills), ROUND(AVG(quick_kills), 2),
        MIN(wipes_tools), MAX(wipes_tools), ROUND(AVG(wipes_tools), 2),
        MIN(kill_attempts), MAX(kill_attempts), ROUND(AVG(kill_attempts), 2),
        MIN(spiking_errors), MAX(spiking_errors), ROUND(AVG(spiking_errors), 2),
        MIN(assists), MAX(assists), ROUND(AVG(assists), 2),
        MIN(setting_errors), MAX(setting_errors), ROUND(AVG(setting_errors), 2),
        MIN(kill_blocks), MAX(kill_blocks), ROUND(AVG(kill_blocks), 2),
        MIN(block_touches), MAX(block_touches), ROUND(AVG(block_touches), 2),
        MIN(receives), MAX(receives), ROUND(AVG(receives), 2),
        MIN(digs), MAX(digs), ROUND(AVG(digs), 2),
        MIN(block_follows), MAX(block_follows), ROUND(AVG(block_follows), 2),
        MIN(dives), MAX(dives), ROUND(AVG(dives), 2),
        MIN(receive_errors), MAX(receive_errors), ROUND(AVG(receive_errors), 2),
        MIN(jump_serve_aces), MAX(jump_serve_aces), ROUND(AVG(jump_serve_aces), 2),
        MIN(float_aces), MAX(float_aces), ROUND(AVG(float_aces), 2),
        MIN(service_errors), MAX(service_errors), ROUND(AVG(service_errors), 2),
        MIN(points_per_set), MAX(points_per_set), ROUND(AVG(points_per_set), 3),
        MIN(kills_per_set), MAX(kills_per_set), ROUND(AVG(kills_per_set), 3),
        MIN(hit_pct), MAX(hit_pct), ROUND(AVG(hit_pct), 3),
        MIN(assists_per_set), MAX(assists_per_set), ROUND(AVG(assists_per_set), 3),
        MIN(set_pct), MAX(set_pct), ROUND(AVG(set_pct), 3),
        MIN(blocks_per_set), MAX(blocks_per_set), ROUND(AVG(blocks_per_set), 3),
        MIN(kb_pct), MAX(kb_pct), ROUND(AVG(kb_pct), 3),
        MIN(receives_per_set), MAX(receives_per_set), ROUND(AVG(receives_per_set), 3),
        MIN(rec_pct), MAX(rec_pct), ROUND(AVG(rec_pct), 3),
        MIN(aces_per_set), MAX(aces_per_set), ROUND(AVG(aces_per_set), 3)
    FROM gated;
$$;

CREATE OR REPLACE FUNCTION "public"."player_category_ranks"(
    "p_season_number" integer DEFAULT NULL
)
RETURNS TABLE (
    "player_id" uuid,
    "roblox_user_id" bigint,
    "sets_played" numeric,
    "points_per_set" numeric,
    "kills_per_set" numeric,
    "assists_per_set" numeric,
    "blocks_per_set" numeric,
    "receives_per_set" numeric,
    "digs_per_set" numeric,
    "aces_per_set" numeric,
    "net_serve_per_set" numeric,
    "scoring_rank" numeric,
    "spiking_rank" numeric,
    "setting_rank" numeric,
    "blocking_rank" numeric,
    "receiving_rank" numeric,
    "serving_rank" numeric
)
LANGUAGE "sql" STABLE
AS $$
    WITH played AS (
        SELECT
            pms.player_id,
            pms.set_number,
            m.season_id,
            CASE WHEN pms.team_id = m.home_team_id THEN m.away_team_id ELSE m.home_team_id END AS opp_id,
            pms.ape_kills, pms.delay_kills, pms.quick_kills, pms.wipes_tools,
            pms.kill_attempts, pms.spiking_errors,
            pms.assists, pms.setting_errors,
            pms.kill_blocks, pms.block_touches,
            pms.serve_receives, pms.digs, pms.block_follows, pms.dives,
            pms.jump_serve_aces, pms.aces, pms.float_aces, pms.service_errors
        FROM "public"."player_match_stats" pms
        JOIN "public"."matches" m ON m.id = pms.match_id
        JOIN "public"."seasons" s ON s.id = m.season_id
        WHERE m.status = 'completed'
          AND (p_season_number IS NULL OR s.season_number = p_season_number)
          AND (
            pms.ape_kills + pms.ape_attempts + pms.delay_kills + pms.quick_kills +
            pms.wipes_tools + pms.kill_attempts + pms.spiking_errors + pms.assists +
            pms.setting_errors + pms.kill_blocks + pms.block_touches + pms.serve_receives +
            pms.digs + pms.block_follows + pms.dives + pms.aces +
            pms.jump_serve_aces + pms.float_aces + pms.service_errors + pms.misc_errors + pms.receive_errors + pms.block_errors
          ) > 0
    ),
    strength AS (
        SELECT * FROM "public"."team_strength_ratings"(p_season_number)
    ),
    schedule AS (
        SELECT 0.5::numeric AS beta, 0.25::numeric AS factor_min, 1.75::numeric AS factor_max
    ),
    faced AS (
        SELECT p.*, COALESCE(st.rating, 0) AS opp_rating
        FROM played p
        LEFT JOIN strength st ON st.season_id = p.season_id AND st.team_id = p.opp_id
    ),
    spreads AS (
        SELECT DISTINCT st.season_id, st.spread
        FROM strength st
    ),
    season_scale AS (
        SELECT f.season_id, AVG(f.opp_rating) AS center, sp.spread
        FROM faced f
        LEFT JOIN spreads sp ON sp.season_id = f.season_id
        GROUP BY f.season_id, sp.spread
    ),
    weighted AS (
        SELECT
            f.*,
            CASE WHEN ss.spread IS NULL OR ss.spread = 0 THEN 1::numeric
                ELSE LEAST(sc.factor_max, GREATEST(sc.factor_min,
                    1 + sc.beta * (f.opp_rating - ss.center) / ss.spread))
            END AS factor
        FROM faced f
        JOIN season_scale ss ON ss.season_id = f.season_id
        CROSS JOIN schedule sc
    ),
    per_player AS (
        SELECT
            w.player_id,
            pl.roblox_user_id,
            SUM(CASE WHEN w.set_number = 5 THEN 0.5 ELSE 1 END)::numeric AS sets_played,
            SUM(w.factor * w.ape_kills) AS ape_kills, SUM(w.factor * w.delay_kills) AS delay_kills,
            SUM(w.factor * w.quick_kills) AS quick_kills, SUM(w.factor * w.wipes_tools) AS wipes_tools,
            SUM(w.kill_attempts)::int AS kill_attempts, SUM(w.spiking_errors)::int AS spiking_errors,
            SUM(w.factor * w.assists) AS assists, SUM(w.setting_errors)::int AS setting_errors,
            SUM(w.factor * w.kill_blocks) AS kill_blocks, SUM(w.factor * w.block_touches) AS block_touches,
            SUM(w.factor * (w.serve_receives + w.digs + w.block_follows + w.dives)) AS receives,
            SUM(w.factor * w.digs) AS digs,
            SUM(w.factor * (w.jump_serve_aces + w.aces)) AS jump_serve_aces, SUM(w.factor * w.float_aces) AS float_aces,
            SUM(w.service_errors)::int AS service_errors
        FROM weighted w
        JOIN "public"."players" pl ON pl.id = w.player_id
        GROUP BY w.player_id, pl.roblox_user_id
    ),
    primary_pos AS (
        SELECT DISTINCT ON (pc.player_id) pc.player_id, pc.position
        FROM (
            SELECT pms.player_id, pms.position, count(*) AS sets
            FROM "public"."player_match_stats" pms
            JOIN "public"."matches" m ON m.id = pms.match_id
            WHERE m.status = 'completed' AND pms.position IS NOT NULL
            GROUP BY pms.player_id, pms.position
        ) pc
        ORDER BY pc.player_id, pc.sets DESC, array_position(ARRAY['OUT','OPP','MID','SET','LIB'], pc.position)
    ),
    qualified AS (
        SELECT
            *,
            (ape_kills + delay_kills + quick_kills + wipes_tools) AS kills,
            (kill_blocks + block_touches) AS blocks,
            (jump_serve_aces + float_aces) AS aces
        FROM per_player
    ),
    rated AS (
        SELECT *, (kills + kill_blocks + aces) AS points, (aces - service_errors) AS net_serve
        FROM qualified
    ),
    league AS (
        SELECT
            SUM(points)::numeric / SUM(sets_played) AS points_mu,
            SUM(kills)::numeric / SUM(sets_played) AS kills_mu,
            SUM(assists)::numeric / SUM(sets_played) AS assists_mu,
            SUM(blocks)::numeric / SUM(sets_played) AS blocks_mu,
            SUM(kill_blocks)::numeric / SUM(sets_played) AS kill_blocks_mu,
            SUM(receives)::numeric / SUM(sets_played) AS receives_mu,
            SUM(digs)::numeric / SUM(sets_played) AS digs_mu,
            SUM(aces)::numeric / SUM(sets_played) AS aces_mu,
            SUM(net_serve)::numeric / SUM(sets_played) AS net_serve_mu
        FROM rated
    ),
    shrinkage AS (
        SELECT
            1.2::numeric AS points_k,
            1.2::numeric AS kills_k,
            0.1::numeric AS assists_k,
            0.6::numeric AS blocks_k,
            2.85::numeric AS kill_blocks_k,
            0.9::numeric AS receives_k,
            2.24::numeric AS digs_k,
            3.6::numeric AS aces_k,
            19.46::numeric AS net_serve_k,
            10.299::numeric AS set_assists_mu,
            1.94::numeric AS set_assists_k
    ),
    gated AS (
        SELECT
            r.player_id, r.roblox_user_id, r.sets_played,
            ROUND((r.points + sh.points_k * lg.points_mu) / (r.sets_played + sh.points_k), 3) AS points_per_set,
            ROUND((r.kills + sh.kills_k * lg.kills_mu) / (r.sets_played + sh.kills_k), 3) AS kills_per_set,
            CASE WHEN r.sets_played >= 4 AND r.kill_attempts >= 10
                THEN ROUND((r.kills - r.spiking_errors)::numeric / r.kill_attempts, 3) END AS hit_pct,
            ROUND(CASE WHEN pp.position = 'SET' AND (p_season_number IS NULL OR p_season_number >= 2)
                THEN (r.assists + sh.set_assists_k * sh.set_assists_mu) / (r.sets_played + sh.set_assists_k)
                ELSE (r.assists + sh.assists_k * lg.assists_mu) / (r.sets_played + sh.assists_k)
            END, 3) AS assists_per_set,
            CASE WHEN r.sets_played >= 4 AND (r.assists + r.setting_errors) >= 10
                THEN ROUND(r.assists::numeric / (r.assists + r.setting_errors), 3) END AS set_pct,
            ROUND((r.blocks + sh.blocks_k * lg.blocks_mu) / (r.sets_played + sh.blocks_k), 3) AS blocks_per_set,
            ROUND((r.kill_blocks + sh.kill_blocks_k * lg.kill_blocks_mu) / (r.sets_played + sh.kill_blocks_k), 3) AS kill_blocks_per_set,
            ROUND((r.receives + sh.receives_k * lg.receives_mu) / (r.sets_played + sh.receives_k), 3) AS receives_per_set,
            ROUND((r.digs + sh.digs_k * lg.digs_mu) / (r.sets_played + sh.digs_k), 3) AS digs_per_set,
            ROUND((r.aces + sh.aces_k * lg.aces_mu) / (r.sets_played + sh.aces_k), 3) AS aces_per_set,
            ROUND((r.net_serve + sh.net_serve_k * lg.net_serve_mu) / (r.sets_played + sh.net_serve_k), 3) AS net_serve_per_set
        FROM rated r
        LEFT JOIN primary_pos pp ON pp.player_id = r.player_id
        CROSS JOIN league lg
        CROSS JOIN shrinkage sh
    ),
    ranked AS (
        SELECT
            player_id, roblox_user_id, sets_played,
            points_per_set, kills_per_set, assists_per_set, blocks_per_set,
            receives_per_set, digs_per_set, aces_per_set, net_serve_per_set,
            PERCENT_RANK() OVER (ORDER BY points_per_set) AS points_per_set_rank,
            PERCENT_RANK() OVER (ORDER BY kills_per_set) AS kills_per_set_rank,
            CASE WHEN hit_pct IS NULL THEN NULL ELSE
                PERCENT_RANK() OVER (PARTITION BY (hit_pct IS NOT NULL) ORDER BY hit_pct) END AS hit_pct_rank,
            PERCENT_RANK() OVER (ORDER BY assists_per_set) AS assists_per_set_rank,
            CASE WHEN set_pct IS NULL THEN NULL ELSE
                PERCENT_RANK() OVER (PARTITION BY (set_pct IS NOT NULL) ORDER BY set_pct) END AS set_pct_rank,
            PERCENT_RANK() OVER (ORDER BY blocks_per_set) AS blocks_per_set_rank,
            PERCENT_RANK() OVER (ORDER BY kill_blocks_per_set) AS kill_blocks_per_set_rank,
            PERCENT_RANK() OVER (ORDER BY receives_per_set) AS receives_per_set_rank,
            PERCENT_RANK() OVER (ORDER BY digs_per_set) AS digs_per_set_rank,
            PERCENT_RANK() OVER (ORDER BY aces_per_set) AS aces_per_set_rank,
            PERCENT_RANK() OVER (ORDER BY net_serve_per_set) AS net_serve_per_set_rank
        FROM gated
    )
    SELECT
        player_id, roblox_user_id, sets_played,
        points_per_set, kills_per_set, assists_per_set, blocks_per_set,
        receives_per_set, digs_per_set, aces_per_set, net_serve_per_set,
        points_per_set_rank::numeric AS scoring_rank,
        (PERCENT_RANK() OVER (ORDER BY (kills_per_set_rank + COALESCE(hit_pct_rank, 0)) / 2))::numeric AS spiking_rank,
        (PERCENT_RANK() OVER (ORDER BY (assists_per_set_rank + COALESCE(set_pct_rank, 0)) / 2))::numeric AS setting_rank,
        (PERCENT_RANK() OVER (ORDER BY (blocks_per_set_rank + 2 * kill_blocks_per_set_rank) / 3))::numeric AS blocking_rank,
        (PERCENT_RANK() OVER (ORDER BY (receives_per_set_rank + digs_per_set_rank) / 2))::numeric AS receiving_rank,
        (PERCENT_RANK() OVER (ORDER BY (aces_per_set_rank + net_serve_per_set_rank) / 2))::numeric AS serving_rank
    FROM ranked
$$;

DROP VIEW IF EXISTS "public"."v_records";

DROP MATERIALIZED VIEW IF EXISTS "public"."mv_records";

CREATE MATERIALIZED VIEW "public"."mv_records" AS
WITH "base" AS (
    SELECT
        pms.match_id,
        pms.player_id,
        pms.team_id,
        pms.set_number,
        pms.position,
        m.season_id,
        s.region_id,
        COALESCE(m.scheduled_at, m.created_at) AS played_at,
        CASE WHEN pms.team_id = m.home_team_id THEN m.away_team_id ELSE m.home_team_id END AS opponent_team_id,
        (pms.ape_kills + pms.delay_kills + pms.quick_kills + pms.wipes_tools) AS kills,
        pms.ape_kills,
        pms.delay_kills,
        pms.quick_kills,
        pms.wipes_tools,
        pms.assists,
        (pms.kill_blocks + pms.block_touches) AS blocks,
        pms.kill_blocks,
        pms.block_touches,
        (pms.serve_receives + pms.digs + pms.block_follows + pms.dives) AS receives,
        pms.digs,
        pms.dives,
        (pms.aces + pms.jump_serve_aces + pms.float_aces) AS aces,
        (pms.spiking_errors + pms.setting_errors + pms.service_errors + pms.misc_errors + pms.receive_errors + pms.block_errors) AS errors
    FROM "public"."player_match_stats" pms
    JOIN "public"."matches" m ON m.id = pms.match_id
    JOIN "public"."seasons" s ON s.id = m.season_id
    WHERE m.status = 'completed'
      AND m.is_forfeit IS NOT TRUE
      AND (
        pms.ape_kills + pms.ape_attempts + pms.delay_kills + pms.quick_kills +
        pms.wipes_tools + pms.kill_attempts + pms.spiking_errors + pms.assists +
        pms.setting_errors + pms.kill_blocks + pms.block_touches + pms.serve_receives +
        pms.digs + pms.block_follows + pms.dives + pms.aces +
        pms.jump_serve_aces + pms.float_aces +
        pms.service_errors + pms.misc_errors + pms.receive_errors + pms.block_errors
      ) > 0
),
"player_match_positions" AS (
    SELECT x.player_id, x.match_id, jsonb_object_agg(x.position, x.sets) AS position_counts
    FROM (
        SELECT player_id, match_id, position, count(*)::int AS sets
        FROM "base"
        WHERE position IS NOT NULL
        GROUP BY player_id, match_id, position
    ) x
    GROUP BY x.player_id, x.match_id
),
"player_season_positions" AS (
    SELECT x.player_id, x.season_id, jsonb_object_agg(x.position, x.sets) AS position_counts
    FROM (
        SELECT player_id, season_id, position, count(*)::int AS sets
        FROM "base"
        WHERE position IS NOT NULL
        GROUP BY player_id, season_id, position
    ) x
    GROUP BY x.player_id, x.season_id
),
"player_season_team" AS (
    SELECT DISTINCT ON (player_id, season_id) player_id, season_id, team_id
    FROM "base"
    GROUP BY player_id, season_id, team_id
    ORDER BY player_id, season_id, count(*) DESC, max(played_at) DESC
),
"grains" AS (
    SELECT
        'set'::text AS grain,
        'player'::text AS subject,
        b.player_id,
        b.team_id,
        b.opponent_team_id,
        b.match_id,
        b.set_number,
        b.season_id,
        b.region_id,
        b.played_at,
        1 AS sets_played,
        1 AS matches_played,
        CASE WHEN b.position IS NOT NULL THEN jsonb_build_object(b.position, 1) END AS position_counts,
        (b.kills + b.kill_blocks + b.aces) AS points,
        b.kills, b.ape_kills, b.delay_kills, b.quick_kills, b.wipes_tools, b.assists,
        b.blocks, b.kill_blocks, b.block_touches, b.receives, b.digs, b.dives, b.aces, b.errors
    FROM "base" b

    UNION ALL

    SELECT
        'match', 'player',
        g.player_id, g.team_id, g.opponent_team_id, g.match_id, NULL::int,
        g.season_id, g.region_id, g.played_at,
        g.sets_played, 1,
        CASE WHEN g.all_positioned THEN pmp.position_counts END,
        g.points, g.kills, g.ape_kills, g.delay_kills, g.quick_kills, g.wipes_tools, g.assists,
        g.blocks, g.kill_blocks, g.block_touches, g.receives, g.digs, g.dives, g.aces, g.errors
    FROM (
        SELECT
            b.player_id, b.team_id, b.opponent_team_id, b.match_id,
            b.season_id, b.region_id, b.played_at,
            count(*)::int AS sets_played,
            bool_and(b.position IS NOT NULL) AS all_positioned,
            sum(b.kills + b.kill_blocks + b.aces)::int AS points,
            sum(b.kills)::int AS kills, sum(b.ape_kills)::int AS ape_kills, sum(b.delay_kills)::int AS delay_kills,
            sum(b.quick_kills)::int AS quick_kills, sum(b.wipes_tools)::int AS wipes_tools, sum(b.assists)::int AS assists,
            sum(b.blocks)::int AS blocks, sum(b.kill_blocks)::int AS kill_blocks, sum(b.block_touches)::int AS block_touches,
            sum(b.receives)::int AS receives, sum(b.digs)::int AS digs, sum(b.dives)::int AS dives,
            sum(b.aces)::int AS aces, sum(b.errors)::int AS errors
        FROM "base" b
        GROUP BY b.player_id, b.team_id, b.opponent_team_id, b.match_id, b.season_id, b.region_id, b.played_at
    ) g
    LEFT JOIN "player_match_positions" pmp ON pmp.player_id = g.player_id AND pmp.match_id = g.match_id

    UNION ALL

    SELECT
        'season', 'player',
        g.player_id, pst.team_id, NULL::uuid, NULL::uuid, NULL::int,
        g.season_id, g.region_id, g.played_at,
        g.sets_played, g.matches_played,
        CASE WHEN g.all_positioned THEN psp.position_counts END,
        g.points, g.kills, g.ape_kills, g.delay_kills, g.quick_kills, g.wipes_tools, g.assists,
        g.blocks, g.kill_blocks, g.block_touches, g.receives, g.digs, g.dives, g.aces, g.errors
    FROM (
        SELECT
            b.player_id, b.season_id, b.region_id,
            max(b.played_at) AS played_at,
            count(*)::int AS sets_played,
            count(DISTINCT b.match_id)::int AS matches_played,
            bool_and(b.position IS NOT NULL) AS all_positioned,
            sum(b.kills + b.kill_blocks + b.aces)::int AS points,
            sum(b.kills)::int AS kills, sum(b.ape_kills)::int AS ape_kills, sum(b.delay_kills)::int AS delay_kills,
            sum(b.quick_kills)::int AS quick_kills, sum(b.wipes_tools)::int AS wipes_tools, sum(b.assists)::int AS assists,
            sum(b.blocks)::int AS blocks, sum(b.kill_blocks)::int AS kill_blocks, sum(b.block_touches)::int AS block_touches,
            sum(b.receives)::int AS receives, sum(b.digs)::int AS digs, sum(b.dives)::int AS dives,
            sum(b.aces)::int AS aces, sum(b.errors)::int AS errors
        FROM "base" b
        GROUP BY b.player_id, b.season_id, b.region_id
    ) g
    JOIN "player_season_team" pst ON pst.player_id = g.player_id AND pst.season_id = g.season_id
    LEFT JOIN "player_season_positions" psp ON psp.player_id = g.player_id AND psp.season_id = g.season_id

    UNION ALL

    SELECT
        'set', 'team',
        NULL::uuid, b.team_id, b.opponent_team_id, b.match_id, b.set_number,
        b.season_id, b.region_id, b.played_at,
        1, 1,
        NULL::jsonb,
        sum(b.kills + b.kill_blocks + b.aces)::int,
        sum(b.kills)::int, sum(b.ape_kills)::int, sum(b.delay_kills)::int,
        sum(b.quick_kills)::int, sum(b.wipes_tools)::int, sum(b.assists)::int,
        sum(b.blocks)::int, sum(b.kill_blocks)::int, sum(b.block_touches)::int,
        sum(b.receives)::int, sum(b.digs)::int, sum(b.dives)::int,
        sum(b.aces)::int, sum(b.errors)::int
    FROM "base" b
    GROUP BY b.team_id, b.opponent_team_id, b.match_id, b.set_number, b.season_id, b.region_id, b.played_at

    UNION ALL

    SELECT
        'match', 'team',
        NULL::uuid, b.team_id, b.opponent_team_id, b.match_id, NULL::int,
        b.season_id, b.region_id, b.played_at,
        count(DISTINCT b.set_number)::int, 1,
        NULL::jsonb,
        sum(b.kills + b.kill_blocks + b.aces)::int,
        sum(b.kills)::int, sum(b.ape_kills)::int, sum(b.delay_kills)::int,
        sum(b.quick_kills)::int, sum(b.wipes_tools)::int, sum(b.assists)::int,
        sum(b.blocks)::int, sum(b.kill_blocks)::int, sum(b.block_touches)::int,
        sum(b.receives)::int, sum(b.digs)::int, sum(b.dives)::int,
        sum(b.aces)::int, sum(b.errors)::int
    FROM "base" b
    GROUP BY b.team_id, b.opponent_team_id, b.match_id, b.season_id, b.region_id, b.played_at

    UNION ALL

    SELECT
        'season', 'team',
        NULL::uuid, b.team_id, NULL::uuid, NULL::uuid, NULL::int,
        b.season_id, b.region_id, max(b.played_at),
        count(DISTINCT (b.match_id, b.set_number))::int, count(DISTINCT b.match_id)::int,
        NULL::jsonb,
        sum(b.kills + b.kill_blocks + b.aces)::int,
        sum(b.kills)::int, sum(b.ape_kills)::int, sum(b.delay_kills)::int,
        sum(b.quick_kills)::int, sum(b.wipes_tools)::int, sum(b.assists)::int,
        sum(b.blocks)::int, sum(b.kill_blocks)::int, sum(b.block_touches)::int,
        sum(b.receives)::int, sum(b.digs)::int, sum(b.dives)::int,
        sum(b.aces)::int, sum(b.errors)::int
    FROM "base" b
    GROUP BY b.team_id, b.season_id, b.region_id
),
"unpivoted" AS (
    SELECT
        sc.scope_key, sc.scope_kind, sc.scope_region_id, sc.scope_season_id, sc.scope_season_number,
        g.grain, g.subject, c.category, c.value,
        g.player_id, g.team_id, g.opponent_team_id, g.match_id, g.set_number,
        g.season_id, g.region_id, g.played_at, g.sets_played, g.matches_played,
        CASE WHEN g.grain = 'season' AND sc.scope_kind NOT IN ('season', 'season_number') THEN NULL ELSE g.position_counts END AS position_counts
    FROM "grains" g
    JOIN "public"."seasons" gs ON gs.id = g.season_id
    CROSS JOIN LATERAL (VALUES
        ('all'::text, 'all'::text, NULL::uuid, NULL::uuid, NULL::int),
        ('r:' || g.region_id::text, 'region', g.region_id, NULL::uuid, NULL::int),
        ('s:' || g.season_id::text, 'season', g.region_id, g.season_id, gs.season_number),
        ('n:' || gs.season_number::text, 'season_number', NULL::uuid, NULL::uuid, gs.season_number)
    ) sc(scope_key, scope_kind, scope_region_id, scope_season_id, scope_season_number)
    CROSS JOIN LATERAL (VALUES
        ('points'::text, g.points),
        ('kills', g.kills),
        ('ape_kills', g.ape_kills),
        ('delay_kills', g.delay_kills),
        ('quick_kills', g.quick_kills),
        ('wipes_tools', g.wipes_tools),
        ('assists', g.assists),
        ('blocks', g.blocks),
        ('kill_blocks', g.kill_blocks),
        ('block_touches', g.block_touches),
        ('receives', g.receives),
        ('digs', g.digs),
        ('dives', g.dives),
        ('aces', g.aces),
        ('errors', g.errors)
    ) c(category, value)
    WHERE c.value > 0
      AND NOT (g.subject = 'team' AND c.category = 'points')
),
"ranked" AS (
    SELECT
        u.*,
        rank() OVER (
            PARTITION BY u.scope_key, u.grain, u.subject, u.category
            ORDER BY u.value DESC
        )::int AS rank,
        row_number() OVER (
            PARTITION BY u.scope_key, u.grain, u.subject, u.category
            ORDER BY u.value DESC, u.played_at ASC, COALESCE(u.player_id, u.team_id), u.match_id NULLS LAST, u.set_number NULLS LAST
        )::int AS row_num,
        count(*) OVER (
            PARTITION BY u.scope_key, u.grain, u.subject, u.category, u.value
        )::int AS value_count
    FROM "unpivoted" u
)
SELECT
    r.scope_key,
    r.scope_kind,
    r.scope_region_id,
    r.scope_season_id,
    r.scope_season_number,
    r.grain,
    r.subject,
    r.category,
    r.row_num,
    r.rank,
    r.value,
    GREATEST(0, r.rank + r.value_count - 1 - 5) AS tied_beyond,
    r.player_id,
    r.team_id,
    r.opponent_team_id,
    r.match_id,
    r.set_number,
    r.season_id AS record_season_id,
    r.region_id AS record_region_id,
    r.played_at,
    r.sets_played,
    r.matches_played,
    r.position_counts
FROM "ranked" r
WHERE r.row_num <= 5;

ALTER MATERIALIZED VIEW "public"."mv_records" OWNER TO "postgres";

CREATE UNIQUE INDEX "mv_records_scope_rank_key"
    ON "public"."mv_records" ("scope_key", "grain", "subject", "category", "row_num");

CREATE OR REPLACE VIEW "public"."v_records" AS
SELECT
    r.scope_key,
    r.scope_kind,
    r.scope_region_id,
    r.scope_season_id,
    r.scope_season_number,
    r.grain,
    r.subject,
    r.category,
    r.row_num,
    r.rank,
    r.value,
    r.tied_beyond,
    r.player_id,
    p.username AS player_username,
    p.display_name AS player_display_name,
    p.avatar_url AS player_avatar_url,
    r.team_id,
    t.name AS team_name,
    t.slug AS team_slug,
    t.logo_url AS team_logo_url,
    t.logo_bg_removed AS team_logo_bg_removed,
    r.opponent_team_id,
    o.name AS opponent_team_name,
    o.slug AS opponent_team_slug,
    r.match_id,
    m.match_code,
    r.set_number,
    r.record_season_id,
    s.name AS season_name,
    s.slug AS season_slug,
    s.season_number,
    (s.end_date IS NULL OR s.end_date > now()) AS season_active,
    r.record_region_id,
    rg.code AS region_code,
    r.played_at,
    r.sets_played,
    r.matches_played,
    r.position_counts
FROM "public"."mv_records" r
LEFT JOIN "public"."players" p ON p.id = r.player_id
LEFT JOIN "public"."teams" t ON t.id = r.team_id
LEFT JOIN "public"."teams" o ON o.id = r.opponent_team_id
LEFT JOIN "public"."matches" m ON m.id = r.match_id
LEFT JOIN "public"."seasons" s ON s.id = r.record_season_id
LEFT JOIN "public"."regions" rg ON rg.id = r.record_region_id;

ALTER VIEW "public"."v_records" OWNER TO "postgres";

REVOKE ALL ON TABLE "public"."mv_records" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."mv_records" TO "anon", "authenticated";
GRANT ALL ON TABLE "public"."mv_records" TO "service_role";

REVOKE ALL ON TABLE "public"."v_records" FROM "anon", "authenticated";
GRANT SELECT ON TABLE "public"."v_records" TO "anon", "authenticated";
GRANT ALL ON TABLE "public"."v_records" TO "service_role";
