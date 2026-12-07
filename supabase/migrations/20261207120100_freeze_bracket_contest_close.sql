CREATE OR REPLACE FUNCTION "public"."freeze_closed_bracket_contest"()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF OLD.playoff_started
       AND OLD.bracket_contest_closes_at IS NOT NULL
       AND OLD.bracket_contest_closes_at <= now()
       AND NEW.playoff_started
       AND NEW.bracket_contest_closes_at IS DISTINCT FROM OLD.bracket_contest_closes_at THEN
        RAISE EXCEPTION 'bracket_contest_frozen';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "seasons_freeze_closed_bracket_contest"
    BEFORE UPDATE OF "bracket_contest_closes_at" ON "public"."seasons"
    FOR EACH ROW
    EXECUTE FUNCTION "public"."freeze_closed_bracket_contest"();
