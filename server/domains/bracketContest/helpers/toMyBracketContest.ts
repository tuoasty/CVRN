import type {BracketContestWithPicks} from "@/server/db/bracketContests.repo";
import type {MyBracketContest} from "../types";

export function toMyBracketContest(row: BracketContestWithPicks): MyBracketContest {
    return {
        id: row.id,
        status: row.status,
        updatedAt: row.updated_at,
        picks: Object.fromEntries(row.bracket_contest_picks.map((p) => [p.playoff_bracket_id, p.team_id])),
    };
}
