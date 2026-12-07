"use server"

import {headers} from "next/headers";
import {Err, Ok, Result} from "@/shared/types/result";
import {safeReturnPath} from "@/server/domains/auth/helpers/safeReturnPath";
import {createError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {signOut} from "@/server/domains/auth";
import {createServerSupabase} from "@/server/supabase/server";
import {getCurrentGroups} from "@/server/domains/auth/queries/getCurrentGroups";
import {devSignInSchema} from "@/server/domains/auth/types/schemas";
import {DEV_ACCOUNTS, devSignInEnabled} from "@/shared/auth/devAccounts";
import {isLocalUrl} from "@/shared/utils/localDatabase";
import {canAccessPath, landingFor} from "@/shared/auth/pageAccess";

const DEV_PASSWORD = "cvrn-local-dev";

export async function logoutAction() {
    const supabase = await createServerSupabase();
    return signOut(supabase);
}

export async function signInWithDiscordAction(returnUrl?: string | null): Promise<Result<{url: string}>> {
    const requestHeaders = await headers();
    const origin = requestHeaders.get("origin") ?? process.env.SITE_URL;
    if (!origin) return Err(createError("Missing site origin", "UNKNOWN"));

    const returnPath = safeReturnPath(returnUrl ?? null);
    const callback = new URL("/auth/callback", origin);
    if (returnPath) callback.searchParams.set("returnUrl", returnPath);

    const supabase = await createServerSupabase();
    const {data, error} = await supabase.auth.signInWithOAuth({
        provider: "discord",
        options: {redirectTo: callback.toString(), skipBrowserRedirect: true},
    });
    if (error || !data.url) {
        logger.error({error}, "Failed to start Discord sign-in");
        return Err(createError("Could not start Discord sign-in", "INTEGRATION_ERROR"));
    }
    return Ok({url: data.url});
}

export async function devSignInAction(input: unknown): Promise<Result<{target: string}>> {
    const enabled = devSignInEnabled(process.env.NODE_ENV, process.env.NEXT_PUBLIC_SUPABASE_URL)
        && isLocalUrl(process.env.SUPABASE_URL);
    if (!enabled) return Err(createError("Not found", "NOT_FOUND", 404));

    const parsed = devSignInSchema.safeParse(input);
    if (!parsed.success) {
        return Err(createError(parsed.error.issues[0]?.message ?? "Invalid input", "VALIDATION_ERROR", 400));
    }

    const account = DEV_ACCOUNTS.find(a => a.key === parsed.data.key)!;
    const supabase = await createServerSupabase();
    const {error} = await supabase.auth.signInWithPassword({email: account.email, password: DEV_PASSWORD});
    if (error) {
        logger.warn({error, account: account.key}, "Dev sign-in failed");
        return Err(createError("Dev sign-in failed. Run npx supabase db reset to seed the local accounts.", "UNAUTHORIZED", 401));
    }

    const groups = await getCurrentGroups(supabase);
    const granted = groups.ok ? groups.value : [];
    const returnPath = safeReturnPath(parsed.data.returnUrl ?? null);
    const target = returnPath && canAccessPath(granted, returnPath.split("?")[0]) ? returnPath : landingFor(granted);
    return Ok({target});
}
