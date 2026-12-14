import {describe, expect, it} from "vitest";
import {isMvpVisible, isResultOpen} from "../matchResult";

const done = {status: "completed", is_forfeit: false, home_team_id: "h", away_team_id: "a"};

describe("isResultOpen", () => {
    it.each([
        ["completed", false, true],
        ["completed", null, true],
        ["completed", true, false],
        ["pending", false, false],
        ["scheduled", null, false],
    ] as const)("%s, forfeit %s is %s", (status, is_forfeit, expected) => {
        expect(isResultOpen({status, is_forfeit})).toBe(expected);
    });
});

describe("isMvpVisible", () => {
    it("shows an MVP from either team", () => {
        expect(isMvpVisible(done, {teamId: "h"})).toBe(true);
        expect(isMvpVisible(done, {teamId: "a"})).toBe(true);
    });
    it("hides it when the team left the match, the match reopened, or there is none", () => {
        expect(isMvpVisible(done, {teamId: "x"})).toBe(false);
        expect(isMvpVisible({...done, home_team_id: null}, {teamId: "h"})).toBe(false);
        expect(isMvpVisible({...done, status: "pending"}, {teamId: "h"})).toBe(false);
        expect(isMvpVisible({...done, is_forfeit: true}, {teamId: "h"})).toBe(false);
        expect(isMvpVisible(done, null)).toBe(false);
        expect(isMvpVisible(done, undefined)).toBe(false);
    });
});
