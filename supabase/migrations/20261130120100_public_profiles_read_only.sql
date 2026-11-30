REVOKE ALL ON "public"."public_profiles" FROM "anon", "authenticated", "public";
GRANT SELECT ON "public"."public_profiles" TO "anon", "authenticated";
