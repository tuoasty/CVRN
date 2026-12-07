import {describe, expect, it} from "vitest";
import {getBracketContestStatus} from "../status";

const closesAt = "2026-12-03T12:00:00.000Z";
const closeMs = Date.parse(closesAt);

describe("getBracketContestStatus", () => {
    it("is not open before the bracket exists, even with a close time", () => {
        expect(getBracketContestStatus({playoff_started: false, bracket_contest_closes_at: closesAt}, closeMs - 1000)).toBe("not_open");
    });

    it("is not open without a close time", () => {
        expect(getBracketContestStatus({playoff_started: true, bracket_contest_closes_at: null}, closeMs)).toBe("not_open");
    });

    it("is open before the close time", () => {
        expect(getBracketContestStatus({playoff_started: true, bracket_contest_closes_at: closesAt}, closeMs - 1)).toBe("open");
    });

    it("is closed at the close time exactly", () => {
        expect(getBracketContestStatus({playoff_started: true, bracket_contest_closes_at: closesAt}, closeMs)).toBe("closed");
    });

    it("is closed after the close time", () => {
        expect(getBracketContestStatus({playoff_started: true, bracket_contest_closes_at: closesAt}, closeMs + 1000)).toBe("closed");
    });
});
