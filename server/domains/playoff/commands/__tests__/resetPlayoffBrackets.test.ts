import {beforeEach, describe, expect, it, vi} from "vitest";
import {Ok} from "@/shared/types/result";

const mocks = vi.hoisted(() => ({
    findSeasonById: vi.fn(),
    deletePlayoffMatchesBySeasonId: vi.fn(),
    updateSeasonPlayoffStatus: vi.fn(),
}));

vi.mock("@/server/db/seasons.repo", () => ({findSeasonById: mocks.findSeasonById}));
vi.mock("@/server/db/playoff.repo", () => ({
    deletePlayoffMatchesBySeasonId: mocks.deletePlayoffMatchesBySeasonId,
    updateSeasonPlayoffStatus: mocks.updateSeasonPlayoffStatus,
}));
vi.mock("@/server/utils/logger", () => ({logger: {info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn()}}));

import {resetPlayoffBracketsService} from "../resetPlayoffBrackets";
import type {DBClient} from "@/shared/types/db";

const db = {} as DBClient;

describe("resetPlayoffBracketsService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.findSeasonById.mockResolvedValue(Ok({id: "s1", playoff_started: true, bracket_contest_closes_at: "2026-12-03T12:00:00.000Z"}));
        mocks.deletePlayoffMatchesBySeasonId.mockResolvedValue(Ok(true));
        mocks.updateSeasonPlayoffStatus.mockResolvedValue(Ok({}));
    });

    it("clears the bracket contest close time with the playoff flag", async () => {
        const result = await resetPlayoffBracketsService(db, "s1");

        expect(result.ok).toBe(true);
        expect(mocks.updateSeasonPlayoffStatus).toHaveBeenCalledWith(db, "s1", {
            playoffStarted: false,
            bracketContestClosesAt: null,
        });
    });
});
