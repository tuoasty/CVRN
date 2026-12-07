import {beforeEach, describe, expect, it, vi} from "vitest";
import {Ok} from "@/shared/types/result";

const mocks = vi.hoisted(() => ({
    getBracketContestWindow: vi.fn(),
    getCachedBracketContestBoard: vi.fn(),
    getCachedBracketContestEntry: vi.fn(),
}));

vi.mock("@/server/domains/bracketContest", async () => {
    const {GetBracketContestEntrySchema} = await import("@/server/domains/bracketContest/types/schemas");
    return {
        GetBracketContestEntrySchema,
        BRACKET_CONTEST_NOT_CLOSED: "The bracket contest has not closed.",
        BRACKET_NOT_PUBLIC: "This bracket is not public.",
        getBracketContestWindow: mocks.getBracketContestWindow,
    };
});
vi.mock("@/server/cache/publicReads", () => ({
    getCachedBracketContestBoard: mocks.getCachedBracketContestBoard,
    getCachedBracketContestEntry: mocks.getCachedBracketContestEntry,
}));
vi.mock("@/server/cache/revalidate", () => ({revalidatePublicData: vi.fn()}));
vi.mock("@/server/domains/auth", () => ({requireGroups: vi.fn(), requireUser: vi.fn()}));
vi.mock("@/server/supabase/server", () => ({createServerSupabase: vi.fn()}));
vi.mock("@/server/supabase/server-public", () => ({createPublicClient: vi.fn(() => ({}))}));
vi.mock("@/server/supabase/admin", () => ({getSupabaseAdmin: vi.fn()}));

import {getBracketContestEntryAction} from "../bracketContest.actions";

const seasonId = "00000000-0000-4000-8000-000000000001";
const entryId = "00000000-0000-4000-8000-000000000002";
const row = {entryId, displayName: "Aaa", points: 10};

describe("getBracketContestEntryAction", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.getBracketContestWindow.mockResolvedValue(Ok("closed"));
        mocks.getCachedBracketContestBoard.mockResolvedValue({max: 100, nodeCount: 3, rows: [row], stats: {groups: [], byPlacement: [], byTeam: []}});
        mocks.getCachedBracketContestEntry.mockResolvedValue({id: entryId, picks: {b1: "t1"}});
    });

    it("rejects a bad id without reading anything", async () => {
        const result = await getBracketContestEntryAction({seasonId, entryId: "nope"});
        expect(!result.ok && result.error.code).toBe("VALIDATION_ERROR");
        expect(mocks.getBracketContestWindow).not.toHaveBeenCalled();
    });

    it("touches no cache before close", async () => {
        mocks.getBracketContestWindow.mockResolvedValue(Ok("open"));
        const result = await getBracketContestEntryAction({seasonId, entryId});
        expect(!result.ok && result.error.code).toBe("CONFLICT");
        expect(mocks.getCachedBracketContestBoard).not.toHaveBeenCalled();
        expect(mocks.getCachedBracketContestEntry).not.toHaveBeenCalled();
    });

    it("does not read or cache an entry that is not on the board", async () => {
        mocks.getCachedBracketContestBoard.mockResolvedValue({max: 100, nodeCount: 3, rows: []});
        const result = await getBracketContestEntryAction({seasonId, entryId});
        expect(!result.ok && result.error.code).toBe("NOT_FOUND");
        expect(mocks.getCachedBracketContestEntry).not.toHaveBeenCalled();
    });

    it("is not found when the entry read is empty", async () => {
        mocks.getCachedBracketContestEntry.mockResolvedValue(null);
        const result = await getBracketContestEntryAction({seasonId, entryId});
        expect(!result.ok && result.error.code).toBe("NOT_FOUND");
    });

    it("returns the board row with the picks", async () => {
        const result = await getBracketContestEntryAction({seasonId, entryId});
        expect(result).toEqual(Ok({row, entries: 1, picks: {b1: "t1"}}));
    });
});
