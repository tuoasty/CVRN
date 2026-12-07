import {beforeEach, describe, expect, it, vi} from "vitest";
import {Err, Ok} from "@/shared/types/result";

const mocks = vi.hoisted(() => ({
    findSeasonById: vi.fn(),
    rpcResetPlayoffBrackets: vi.fn(),
}));

vi.mock("@/server/db/seasons.repo", () => ({findSeasonById: mocks.findSeasonById}));
vi.mock("@/server/db/playoff.repo", () => ({rpcResetPlayoffBrackets: mocks.rpcResetPlayoffBrackets}));
vi.mock("@/server/utils/logger", () => ({logger: {info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn()}}));

import {resetPlayoffBracketsService} from "../resetPlayoffBrackets";
import type {DBClient} from "@/shared/types/db";

const db = {} as DBClient;

describe("resetPlayoffBracketsService", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.findSeasonById.mockResolvedValue(Ok({id: "s1", playoff_started: true, bracket_contest_closes_at: "2026-12-03T12:00:00.000Z"}));
        mocks.rpcResetPlayoffBrackets.mockResolvedValue(Ok(3));
    });

    it("resets through the single database function and returns the deleted entry count", async () => {
        const result = await resetPlayoffBracketsService(db, "s1");

        expect(result).toEqual(Ok({entriesDeleted: 3}));
        expect(mocks.rpcResetPlayoffBrackets).toHaveBeenCalledWith(db, "s1");
    });

    it("refuses when playoffs have not started", async () => {
        mocks.findSeasonById.mockResolvedValue(Ok({id: "s1", playoff_started: false}));

        const result = await resetPlayoffBracketsService(db, "s1");

        expect(result.ok).toBe(false);
        expect(mocks.rpcResetPlayoffBrackets).not.toHaveBeenCalled();
    });

    it("returns the database error when the reset fails", async () => {
        mocks.rpcResetPlayoffBrackets.mockResolvedValue(Err({message: "boom", code: "DB_ERROR"}));

        const result = await resetPlayoffBracketsService(db, "s1");

        expect(result.ok).toBe(false);
    });
});
