import {beforeEach, describe, expect, it, vi} from "vitest";
import {Err, Ok} from "@/shared/types/result";

const mocks = vi.hoisted(() => ({
    findPlayoffBracketsBySeasonId: vi.fn(),
    findPlayoffMatchesFullBySeason: vi.fn(),
    rpcSaveBracketContest: vi.fn(),
}));

vi.mock("@/server/db/playoff.repo", () => ({findPlayoffBracketsBySeasonId: mocks.findPlayoffBracketsBySeasonId}));
vi.mock("@/server/db/matches.repo", () => ({findPlayoffMatchesFullBySeason: mocks.findPlayoffMatchesFullBySeason}));
vi.mock("@/server/db/bracketContests.repo", () => ({rpcSaveBracketContest: mocks.rpcSaveBracketContest}));
vi.mock("@/server/utils/logger", () => ({logger: {info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn()}}));

import {saveBracketContest} from "../saveBracketContest";
import type {DBClient} from "@/shared/types/db";

const db = {} as DBClient;
const admin = {} as DBClient;
const userId = "user-1";
const seasonId = "00000000-0000-4000-8000-000000000001";

function bracket(id: string, next: string | null, position: "home" | "away" | null, round = "semifinal") {
    return {
        id, match_id: `m-${id}`, round, seed_home: null, seed_away: null,
        next_bracket_id: next, winner_position: position, loser_next_bracket_id: null, loser_position: null,
    };
}

const brackets = [bracket("A", "F", "home"), bracket("B", "F", "away"), bracket("F", null, null, "final")];
const matches = [
    {id: "m-A", match_code: "SF1", home_team_id: "t1", away_team_id: "t2"},
    {id: "m-B", match_code: "SF2", home_team_id: "t3", away_team_id: "t4"},
    {id: "m-F", match_code: "F", home_team_id: "t1", away_team_id: "t4"},
];

function picks(entries: Record<string, string>) {
    return Object.entries(entries).map(([bracketId, teamId]) => ({bracketId, teamId}));
}

describe("saveBracketContest", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.findPlayoffBracketsBySeasonId.mockResolvedValue(Ok(brackets));
        mocks.findPlayoffMatchesFullBySeason.mockResolvedValue(Ok(matches));
        mocks.rpcSaveBracketContest.mockImplementation(async (_admin, row) =>
            Ok({id: "entry-1", status: row.status, updated_at: "2026-12-01T00:00:00Z"}));
    });

    it("saves a partial draft for the session user", async () => {
        const result = await saveBracketContest(db, admin, userId, {seasonId, picks: picks({A: "t2"}), publish: false});

        expect(result.ok).toBe(true);
        expect(mocks.rpcSaveBracketContest).toHaveBeenCalledWith(admin, {
            userId, seasonId, status: "draft", picks: [{bracket_id: "A", team_id: "t2"}],
        });
    });

    it("refuses an impossible pick", async () => {
        const result = await saveBracketContest(db, admin, userId, {seasonId, picks: picks({A: "t1", F: "t4"}), publish: false});

        expect(result.ok).toBe(false);
        expect(mocks.rpcSaveBracketContest).not.toHaveBeenCalled();
    });

    it("ignores real results when checking a later pick", async () => {
        const result = await saveBracketContest(db, admin, userId, {seasonId, picks: picks({A: "t2", B: "t3", F: "t2"}), publish: true});

        expect(result.ok).toBe(true);
        expect(mocks.rpcSaveBracketContest.mock.calls[0][1].status).toBe("published");
    });

    it("refuses to publish an incomplete bracket", async () => {
        const result = await saveBracketContest(db, admin, userId, {seasonId, picks: picks({A: "t1", B: "t3"}), publish: true});

        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.message).toBe("Pick every match before publishing.");
        expect(mocks.rpcSaveBracketContest).not.toHaveBeenCalled();
    });

    it("passes the closed refusal through", async () => {
        mocks.rpcSaveBracketContest.mockResolvedValue(Err({message: "The bracket contest is closed.", code: "BRACKET_CONTEST_CLOSED"}));

        const result = await saveBracketContest(db, admin, userId, {seasonId, picks: picks({A: "t1"}), publish: false});

        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("BRACKET_CONTEST_CLOSED");
    });
});
