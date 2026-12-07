import {beforeEach, describe, expect, it, vi} from "vitest";
import {Ok} from "@/shared/types/result";

const mocks = vi.hoisted(() => ({
    findPublishedBracketContest: vi.fn(),
    rpcBracketContestStatus: vi.fn(),
}));

vi.mock("@/server/db/bracketContests.repo", () => ({
    findPublishedBracketContest: mocks.findPublishedBracketContest,
    findPublishedBracketContests: vi.fn(),
    rpcBracketContestEntrants: vi.fn(),
    rpcBracketContestStatus: mocks.rpcBracketContestStatus,
}));
vi.mock("@/server/utils/logger", () => ({logger: {info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn()}}));

import {getBracketContestEntry} from "../getBracketContestEntry";
import type {DBClient} from "@/shared/types/db";

const db = {} as DBClient;

describe("getBracketContestEntry", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.rpcBracketContestStatus.mockResolvedValue(Ok("closed"));
    });

    it("refuses before close without reading the entry", async () => {
        mocks.rpcBracketContestStatus.mockResolvedValue(Ok("open"));
        const result = await getBracketContestEntry(db, "s1", "e1");
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("CONFLICT");
        expect(mocks.findPublishedBracketContest).not.toHaveBeenCalled();
    });

    it("returns the published entry", async () => {
        mocks.findPublishedBracketContest.mockResolvedValue(Ok({id: "e1", picks: {b1: "t1"}}));
        expect(await getBracketContestEntry(db, "s1", "e1")).toEqual(Ok({id: "e1", picks: {b1: "t1"}}));
        expect(mocks.findPublishedBracketContest).toHaveBeenCalledWith(db, "s1", "e1");
    });

    it("returns null for an entry that is absent or not visible", async () => {
        mocks.findPublishedBracketContest.mockResolvedValue(Ok(null));
        expect(await getBracketContestEntry(db, "s1", "e1")).toEqual(Ok(null));
    });
});
