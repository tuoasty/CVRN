export const MAX_TIMEOUT_MS = 2_147_483_647;

export function formatContestTime(ms: number): string {
    return new Date(ms).toLocaleString(undefined, {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short",
    });
}
