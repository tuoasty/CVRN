"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { devSignInAction, signInWithDiscordAction } from "@/app/actions/auth.actions";
import { Button } from "@/app/components/ui/button";
import { DEV_ACCOUNTS, devSignInEnabled, type DevAccountKey } from "@/shared/auth/devAccounts";

const ERROR_COPY: Record<string, string> = {
    failed: "Sign-in failed. Try again.",
};

const SHOW_DEV_ACCOUNTS = process.env.NODE_ENV === "development"
    && devSignInEnabled(process.env.NODE_ENV, process.env.NEXT_PUBLIC_SUPABASE_URL);

export default function LoginPage() {
    const searchParams = useSearchParams();
    const returnUrl = searchParams.get("returnUrl");
    const errorKey = searchParams.get("error");

    const [discordLoading, setDiscordLoading] = useState(false);
    const [devLoading, setDevLoading] = useState<DevAccountKey | null>(null);
    const [startError, setStartError] = useState<string | null>(null);

    async function handleDiscord() {
        setStartError(null);
        setDiscordLoading(true);
        const result = await signInWithDiscordAction(returnUrl);
        if (!result.ok) {
            setStartError(ERROR_COPY.failed);
            setDiscordLoading(false);
            return;
        }
        window.location.href = result.value.url;
    }

    async function handleDevAccount(key: DevAccountKey) {
        setStartError(null);
        setDevLoading(key);
        const result = await devSignInAction({ key, returnUrl });
        if (!result.ok) {
            setStartError(result.error.message);
            setDevLoading(null);
            return;
        }
        window.location.href = result.value.target;
    }

    const message = startError ?? (errorKey ? ERROR_COPY[errorKey] ?? ERROR_COPY.failed : null);

    return (
        <div className="page-narrow flex min-h-[calc(100vh-6rem)] items-center">
            <div className="w-full max-w-sm">
                <h1 className="text-2xl font-semibold">Sign in</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Sign in with your Discord account.
                </p>

                <Button onClick={handleDiscord} disabled={discordLoading || devLoading !== null} className="mt-6 w-full rounded-sm">
                    {discordLoading ? "Opening Discord..." : "Log in with Discord"}
                </Button>

                {message && (
                    <p role="alert" className="mt-4 text-sm text-destructive">
                        {message}
                    </p>
                )}

                {SHOW_DEV_ACCOUNTS && (
                    <section className="mt-10" aria-labelledby="dev-accounts-heading">
                        <h2 id="dev-accounts-heading" className="text-sm font-semibold">Local accounts</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Development only. Signs in as a seeded account with that access group.
                        </p>
                        <div className="mt-4 grid grid-cols-2 gap-2">
                            {DEV_ACCOUNTS.map(account => (
                                <Button
                                    key={account.key}
                                    variant="outline"
                                    className="justify-start rounded-sm"
                                    disabled={discordLoading || devLoading !== null}
                                    onClick={() => handleDevAccount(account.key)}
                                >
                                    {devLoading === account.key ? "Signing in..." : account.label}
                                </Button>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
