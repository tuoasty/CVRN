import {beforeEach, describe, expect, it, vi} from "vitest";
import {Ok} from "@/shared/types/result";

const mocks = vi.hoisted(() => ({
    findPlayoffBracketsBySeasonId: vi.fn(),
    findPlayoffMatchesFullBySeason: vi.fn(),
    findOwnBracketContest: vi.fn(),
    rpcPublishBracketContest: vi.fn(),
}));

vi.mock("@/server/db/playoff.repo", () => ({findPlayoffBracketsBySeasonId: mocks.findPlayoffBracketsBySeasonId}));
vi.mock("@/server/db/matches.repo", () => ({findPlayoffMatchesFullBySeason: mocks.findPlayoffMatchesFullBySeason}));
vi.mock("@/server/db/bracketContests.repo", () => ({
    findOwnBracketContest: mocks.findOwnBracketContest,
    rpcPublishBracketContest: mocks.rpcPublishBracketContest,
}));
vi.mock("@/server/utils/logger", () => ({logger: {info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn()}}));

import {publishBracketContest} from "../publishBracketContest";
import type {DBClient} from "@/shared/types/db";

const db = {} as DBClient;
const seasonId = "00000000-0000-4000-8000-000000000001";
const brackets = [{
    id: "F", match_id: "m-F", round: "final", seed_home: null, seed_away: null,
    next_bracket_id: null, winner_position: null, loser_next_bracket_id: null, loser_position: null,
}];
const matches = [{id: "m-F", match_code: "F", home_team_id: "t1", away_team_id: "t2"}];

function draft(picks: {playoff_bracket_id: string; team_id: string}[]) {
    return Ok({id: "entry-1", status: "draft", updated_at: "2026-12-01T00:00:00Z", bracket_contest_picks: picks});
}

describe("publishBracketContest", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.findPlayoffBracketsBySeasonId.mockResolvedValue(Ok(brackets));
        mocks.findPlayoffMatchesFullBySeason.mockResolvedValue(Ok(matches));
        mocks.rpcPublishBracketContest.mockResolvedValue(Ok({status: "published", updated_at: "2026-12-09T00:00:00Z"}));
    });

    it("publishes a complete draft with its saved picks", async () => {
        mocks.findOwnBracketContest.mockResolvedValue(draft([{playoff_bracket_id: "F", team_id: "t2"}]));

        const result = await publishBracketContest(db, db, "user-1", {seasonId});

        expect(result.ok && result.value.status).toBe("published");
        expect(result.ok && result.value.picks).toEqual({F: "t2"});
    });

    it("refuses an unfinished draft", async () => {
        mocks.findOwnBracketContest.mockResolvedValue(draft([]));

        const result = await publishBracketContest(db, db, "user-1", {seasonId});

        expect(result.ok).toBe(false);
        expect(mocks.rpcPublishBracketContest).not.toHaveBeenCalled();
    });

    it("refuses when there is no draft", async () => {
        mocks.findOwnBracketContest.mockResolvedValue(Ok(null));

        const result = await publishBracketContest(db, db, "user-1", {seasonId});

        expect(result.ok).toBe(false);
        expect(mocks.rpcPublishBracketContest).not.toHaveBeenCalled();
    });
});
