export type BracketContestStatus = "not_open" | "open" | "closed";

export interface BracketContestSeason {
    playoff_started: boolean;
    bracket_contest_closes_at: string | null;
}

export function getBracketContestStatus(season: BracketContestSeason, now: number): BracketContestStatus {
    if (!season.playoff_started || !season.bracket_contest_closes_at) return "not_open";
    return Date.parse(season.bracket_contest_closes_at) > now ? "open" : "closed";
}
