CREATE VIEW "public"."public_profiles" AS
SELECT "user_id",
       "discord_username",
       "discord_display_name",
       "discord_avatar_url",
       (("discord_user_id"::bigint >> 22) % 6)::int AS "default_avatar_index"
FROM "public"."user_accounts";

GRANT SELECT ON "public"."public_profiles" TO "anon", "authenticated";
