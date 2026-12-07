const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);
const URL_KEYS = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"] as const;

export function isLocalUrl(url: string | undefined): boolean {
    if (!url) return false;
    try {
        return LOCAL_HOSTS.has(new URL(url).hostname);
    } catch {
        return false;
    }
}

export function remoteDatabaseProblem(env: Record<string, string | undefined>): string | null {
    if (env.ALLOW_REMOTE_DB === "1") return null;
    const remote = URL_KEYS.filter((key) => env[key] && !isLocalUrl(env[key]));
    if (remote.length === 0) return null;
    return `${remote.join(", ")} points at a remote Supabase project. Development and tests only run against the local stack (npx supabase start). Set ALLOW_REMOTE_DB=1 for one run to override.`;
}
