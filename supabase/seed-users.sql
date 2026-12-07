DO $$
DECLARE
    account record;
    account_id uuid;
BEGIN
    FOR account IN
        SELECT *
        FROM (VALUES
            (1, 'owner', NULL, '365390125602963467'),
            (2, 'admin', 'admin', '900000000000000002'),
            (3, 'transaction', 'transaction', '900000000000000003'),
            (4, 'graphics', 'graphics', '900000000000000004'),
            (5, 'media', 'media', '900000000000000005'),
            (6, 'articles', 'articles', '900000000000000006'),
            (7, 'information', 'information', '900000000000000007'),
            (8, 'statistics', 'statistics', '900000000000000008'),
            (9, 'specs', 'specs', '900000000000000009'),
            (10, 'player_cards', 'player_cards', '900000000000000010'),
            (11, 'awards', 'awards', '900000000000000011'),
            (12, 'player', NULL, '900000000000000012')
        ) AS v(n, key, group_name, discord_id)
    LOOP
        account_id := ('00000000-0000-4000-8000-' || lpad(account.n::text, 12, '0'))::uuid;

        INSERT INTO "auth"."users" (
            "instance_id", "id", "aud", "role", "email", "encrypted_password", "email_confirmed_at",
            "raw_app_meta_data", "raw_user_meta_data", "created_at", "updated_at",
            "confirmation_token", "recovery_token", "email_change_token_new", "email_change"
        ) VALUES (
            '00000000-0000-0000-0000-000000000000', account_id, 'authenticated', 'authenticated',
            account.key || '@cvrn.test', "extensions"."crypt"('cvrn-local-dev', "extensions"."gen_salt"('bf')), now(),
            '{"provider": "email", "providers": ["email", "discord"]}'::jsonb,
            jsonb_build_object('full_name', 'Dev ' || account.key, 'name', 'dev_' || account.key),
            now(), now(), '', '', '', ''
        );

        INSERT INTO "auth"."identities" ("provider_id", "user_id", "identity_data", "provider", "created_at", "updated_at")
        VALUES (
            account_id::text, account_id,
            jsonb_build_object('sub', account_id::text, 'email', account.key || '@cvrn.test', 'email_verified', true),
            'email', now(), now()
        );

        INSERT INTO "auth"."identities" ("provider_id", "user_id", "identity_data", "provider", "created_at", "updated_at")
        VALUES (
            account.discord_id, account_id,
            jsonb_build_object('sub', account.discord_id, 'provider_id', account.discord_id, 'full_name', 'Dev ' || account.key, 'name', 'dev_' || account.key),
            'discord', now(), now()
        );

        IF account.group_name IS NOT NULL THEN
            INSERT INTO "public"."discord_role_groups" ("role_id", "group_name")
            VALUES ('dev-' || account.group_name, account.group_name::"public"."access_group")
            ON CONFLICT DO NOTHING;
        END IF;

        INSERT INTO "public"."user_accounts" (
            "user_id", "discord_user_id", "discord_username", "discord_display_name",
            "role_ids", "roles_verified_at", "roles_valid_until"
        ) VALUES (
            account_id, account.discord_id, 'dev_' || account.key, 'Dev ' || account.key,
            CASE WHEN account.group_name IS NULL THEN '{}'::text[] ELSE ARRAY['dev-' || account.group_name] END,
            now(), '2099-01-01T00:00:00Z'
        );
    END LOOP;
END
$$;
