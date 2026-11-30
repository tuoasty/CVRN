import {beforeEach, describe, expect, it, vi} from "vitest";
import {Ok} from "@/shared/types/result";

const mocks = vi.hoisted(() => ({findSeasonById: vi.fn(), updateBracketContestClose: vi.fn()}));

vi.mock("@/server/db/seasons.repo", () => ({
    findSeasonById: mocks.findSeasonById,
    updateBracketContestClose: mocks.updateBracketContestClose,
}));
vi.mock("@/server/utils/logger", () => ({logger: {info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn()}}));

import {setBracketContestClose} from "../setBracketContestClose";
import type {DBClient} from "@/shared/types/db";

const db = {} as DBClient;
const seasonId = "00000000-0000-4000-8000-000000000001";
const now = Date.parse("2026-12-01T12:00:00.000Z");
const future = "2026-12-03T12:00:00.000Z";
const past = "2026-11-30T12:00:00.000Z";

function season(playoffStarted: boolean, closesAt: string | null) {
    return {id: seasonId, playoff_started: playoffStarted, bracket_contest_closes_at: closesAt};
}

describe("setBracketContestClose", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.updateBracketContestClose.mockResolvedValue(Ok(season(true, future)));
    });

    it("refuses before the bracket is generated", async () => {
        mocks.findSeasonById.mockResolvedValue(Ok(season(false, null)));

        const result = await setBracketContestClose(db, {seasonId, closesAt: future}, now);

        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("VALIDATION_ERROR");
        expect(mocks.updateBracketContestClose).not.toHaveBeenCalled();
    });

    it("refuses a missing season", async () => {
        mocks.findSeasonById.mockResolvedValue(Ok(null));

        const result = await setBracketContestClose(db, {seasonId, closesAt: future}, now);

        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("NOT_FOUND");
    });

    it("opens a contest with no close time", async () => {
        mocks.findSeasonById.mockResolvedValue(Ok(season(true, null)));

        const result = await setBracketContestClose(db, {seasonId, closesAt: future}, now);

        expect(result.ok).toBe(true);
        expect(mocks.updateBracketContestClose).toHaveBeenCalledWith(db, seasonId, future);
    });

    it("accepts a past close time while open", async () => {
        mocks.findSeasonById.mockResolvedValue(Ok(season(true, future)));

        const result = await setBracketContestClose(db, {seasonId, closesAt: past}, now);

        expect(result.ok).toBe(true);
        expect(mocks.updateBracketContestClose).toHaveBeenCalledWith(db, seasonId, past);
    });

    it("clears the close time while open", async () => {
        mocks.findSeasonById.mockResolvedValue(Ok(season(true, future)));

        const result = await setBracketContestClose(db, {seasonId, closesAt: null}, now);

        expect(result.ok).toBe(true);
        expect(mocks.updateBracketContestClose).toHaveBeenCalledWith(db, seasonId, null);
    });

    it("normalizes an offset time to UTC", async () => {
        mocks.findSeasonById.mockResolvedValue(Ok(season(true, null)));

        await setBracketContestClose(db, {seasonId, closesAt: "2026-12-03T19:00:00+07:00"}, now);

        expect(mocks.updateBracketContestClose).toHaveBeenCalledWith(db, seasonId, future);
    });

    it.each([
        ["a later time", future],
        ["an earlier time", "2026-11-29T12:00:00.000Z"],
        ["a cleared time", null],
    ])("refuses %s once closed", async (_label, closesAt) => {
        mocks.findSeasonById.mockResolvedValue(Ok(season(true, past)));

        const result = await setBracketContestClose(db, {seasonId, closesAt}, now);

        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("VALIDATION_ERROR");
        expect(mocks.updateBracketContestClose).not.toHaveBeenCalled();
    });
});
