import {beforeEach, describe, expect, it, vi} from "vitest";
import {Ok} from "@/shared/types/result";

const mocks = vi.hoisted(() => ({
    findPlayoffBracketsBySeasonId: vi.fn(),
    findPlayoffMatchesFullBySeason: vi.fn(),
    findPublishedBracketContests: vi.fn(),
    rpcBracketContestEntrants: vi.fn(),
    rpcBracketContestStatus: vi.fn(),
}));

vi.mock("@/server/db/playoff.repo", () => ({findPlayoffBracketsBySeasonId: mocks.findPlayoffBracketsBySeasonId}));
vi.mock("@/server/db/matches.repo", () => ({findPlayoffMatchesFullBySeason: mocks.findPlayoffMatchesFullBySeason}));
vi.mock("@/server/db/bracketContests.repo", () => ({
    findPublishedBracketContests: mocks.findPublishedBracketContests,
    rpcBracketContestEntrants: mocks.rpcBracketContestEntrants,
    rpcBracketContestStatus: mocks.rpcBracketContestStatus,
}));
vi.mock("@/server/utils/logger", () => ({logger: {info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn()}}));

import {getBracketContestBoard} from "../getBracketContestBoard";
import type {DBClient} from "@/shared/types/db";

const db = {} as DBClient;
const seasonId = "00000000-0000-4000-8000-000000000001";

function bracket(id: string, next: string | null, position: "home" | "away" | null, round = "semifinal") {
    return {
        id, match_id: `m-${id}`, round, playoff_group: "upper", seed_home: null, seed_away: null,
        next_bracket_id: next, winner_position: position, loser_next_bracket_id: null, loser_position: null,
    };
}

const brackets = [bracket("A", "F", "home"), bracket("B", "F", "away"), bracket("F", null, null, "final")];
const matches = [
    {id: "m-A", status: "completed", home_team_id: "t1", away_team_id: "t2", home_sets_won: 2, away_sets_won: 0, match_code: "SF1"},
    {id: "m-B", status: "scheduled", home_team_id: "t3", away_team_id: "t4", home_sets_won: null, away_sets_won: null, match_code: "SF2"},
    {id: "m-F", status: "pending", home_team_id: "t1", away_team_id: null, home_sets_won: null, away_sets_won: null, match_code: "F"},
];

function profile(entryId: string, displayName: string) {
    return {entryId, displayName, username: displayName.toLowerCase(), avatarUrl: null, defaultAvatarIndex: 0};
}

describe("getBracketContestBoard", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.rpcBracketContestStatus.mockResolvedValue(Ok("closed"));
        mocks.findPlayoffBracketsBySeasonId.mockResolvedValue(Ok(brackets));
        mocks.findPlayoffMatchesFullBySeason.mockResolvedValue(Ok(matches));
    });

    it("refuses before close without reading entries", async () => {
        mocks.rpcBracketContestStatus.mockResolvedValue(Ok("open"));
        const result = await getBracketContestBoard(db, seasonId);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("CONFLICT");
        expect(mocks.findPublishedBracketContests).not.toHaveBeenCalled();
    });

    it("scores, ranks with shared ranks, and drops entries without a profile", async () => {
        const right = {A: "t1", B: "t4", F: "t1"};
        mocks.findPublishedBracketContests.mockResolvedValue(Ok([
            {id: "e1", picks: right},
            {id: "e2", picks: {A: "t2", B: "t3", F: "t3"}},
            {id: "e3", picks: right},
            {id: "e4", picks: right},
        ]));
        mocks.rpcBracketContestEntrants.mockResolvedValue(Ok([profile("e1", "Bbb"), profile("e2", "Ccc"), profile("e4", "Aaa")]));

        const result = await getBracketContestBoard(db, seasonId);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value.rows.map((r) => [r.entryId, r.rank, r.points, r.correct, r.decided])).toEqual([
            ["e4", 1, 130, 1, 1],
            ["e1", 1, 130, 1, 1],
            ["e2", 3, 0, 0, 1],
        ]);
        expect(result.value.max).toBe(240 + 20 * 3);

        const {stats} = result.value;
        expect(stats.groups.map((g) => g.label)).toEqual(["1st", "2nd", "3rd-4th"]);
        expect(stats.byPlacement[0].teams).toEqual([{teamId: "t1", count: 2}, {teamId: "t3", count: 1}]);
        for (const row of stats.byTeam) {
            expect(Object.values(row.counts).reduce((a, b) => a + b, row.noPick)).toBe(3);
        }
    });
});
