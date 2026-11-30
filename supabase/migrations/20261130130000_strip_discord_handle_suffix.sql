UPDATE "public"."user_accounts"
SET "discord_username" = left("discord_username", -2)
WHERE "discord_username" LIKE '%#0';
