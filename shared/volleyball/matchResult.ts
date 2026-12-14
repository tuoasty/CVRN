export function isResultOpen(match: {status: string | null; is_forfeit: boolean | null}): boolean {
    return match.status === "completed" && match.is_forfeit !== true;
}

export function isMvpVisible(
    match: {status: string | null; is_forfeit: boolean | null; home_team_id: string | null; away_team_id: string | null},
    mvp: {teamId: string} | null | undefined,
): boolean {
    if (!mvp || !isResultOpen(match)) return false;
    return mvp.teamId === match.home_team_id || mvp.teamId === match.away_team_id;
}
