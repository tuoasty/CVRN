DO $$
DECLARE
    fk record;
BEGIN
    FOR fk IN
        SELECT c.conrelid::regclass AS table_name, a.attname AS column_name
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE c.contype = 'f'
          AND c.confrelid = 'auth.users'::regclass
          AND n.nspname = 'public'
          AND array_length(c.conkey, 1) = 1
    LOOP
        EXECUTE format(
            'UPDATE %s SET %I = %L WHERE %I IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "auth"."users" u WHERE u.id = %I)',
            fk.table_name, fk.column_name, '00000000-0000-4000-8000-000000000001', fk.column_name, fk.column_name
        );
    END LOOP;
END
$$;
