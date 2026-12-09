import {describe, it, expect} from "vitest";
import type {PlayoffMatchStatRow} from "@/server/domains/matchStats";
import {buildStatsView, stepOf} from "../buildStatsView";

let n = 0;
function m(overrides: Partial<PlayoffMatchStatRow>): PlayoffMatchStatRow {
    n += 1;
    return {
        matchId: `m${n}`,
        matchCode: null,
        round: "quarterfinal",
        displayOrder: null,
        status: "completed",
        homeTeamId: "h",
        awayTeamId: "a",
        homeSets: 3,
        awaySets: 1,
        isForfeit: false,
        scheduledAt: null,
        configId: null,
        sheetId: null,
        synced: false,
        playerCount: 0,
        ...overrides,
    };
}

const codes = (rows: {match: PlayoffMatchStatRow}[]) => rows.map(r => r.match.matchCode);

describe("stepOf", () => {
    it("reads the next step from result, sheet and sync state", () => {
        expect(stepOf(m({synced: true, configId: "c"}))).toBe("synced");
        expect(stepOf(m({configId: "c"}))).toBe("ready");
        expect(stepOf(m({}))).toBe("no_sheet");
        expect(stepOf(m({status: "scheduled"}))).toBe("awaiting");
        expect(stepOf(m({status: "scheduled", awayTeamId: null}))).toBe("upcoming");
        expect(stepOf(m({status: "pending", homeTeamId: null, awayTeamId: null}))).toBe("upcoming");
    });

    it("never asks for a sheet on a forfeit", () => {
        expect(stepOf(m({isForfeit: true}))).toBe("forfeit");
    });
});

describe("buildStatsView", () => {
    it("orders Upper, then Lower, then Finals regardless of schedule order", () => {
        const view = buildStatsView([
            m({matchCode: "GF", round: "grand_final", scheduledAt: "2026-01-01"}),
            m({matchCode: "L1", round: "losers_round_1", scheduledAt: "2026-01-02"}),
            m({matchCode: "WF", round: "winners_final", scheduledAt: "2026-01-03"}),
            m({matchCode: "Q1", round: "quarterfinal", scheduledAt: "2026-01-04"}),
            m({matchCode: "LF", round: "losers_final", scheduledAt: "2026-01-05"}),
        ]);

        expect(view.all.map(s => s.label)).toEqual(["Upper bracket", "Lower bracket", "Finals"]);
        expect(view.all.flatMap(s => s.rounds.flatMap(r => codes(r.rows)))).toEqual(["Q1", "WF", "L1", "LF", "GF"]);
    });

    it("orders matches inside a round by bracket position, then code", () => {
        const view = buildStatsView([
            m({matchCode: "Q3", displayOrder: 2}),
            m({matchCode: "Q10", displayOrder: null}),
            m({matchCode: "Q1", displayOrder: 0}),
            m({matchCode: "Q2", displayOrder: null}),
        ]);
        expect(codes(view.all[0].rounds[0].rows)).toEqual(["Q1", "Q3", "Q2", "Q10"]);
    });

    it("keeps pending to unsynced and awaiting matches, and moves TBD matches to upcoming", () => {
        const view = buildStatsView([
            m({matchCode: "S", synced: true, configId: "c"}),
            m({matchCode: "R", configId: "c"}),
            m({matchCode: "N"}),
            m({matchCode: "F", isForfeit: true}),
            m({matchCode: "A", round: "winners_final", status: "scheduled"}),
            m({matchCode: "U", round: "grand_final", status: "pending", homeTeamId: null, awayTeamId: null}),
        ]);

        expect(view.pending.flatMap(s => s.rounds.flatMap(r => codes(r.rows)))).toEqual(["N", "R", "A"]);
        expect(codes(view.upcoming)).toEqual(["U"]);
        expect(view.pendingCount).toBe(3);
        expect(view.totalCount).toBe(6);
        expect(view.all.flatMap(s => s.rounds.flatMap(r => codes(r.rows)))).toContain("U");
    });

    it("drops the bracket reset once the upper side wins the grand final", () => {
        const won = buildStatsView([
            m({matchCode: "GF", round: "grand_final", homeSets: 3, awaySets: 1}),
            m({matchCode: "BR", round: "bracket_reset", status: "pending", homeTeamId: null, awayTeamId: null}),
        ]);
        expect(won.totalCount).toBe(1);
        expect(won.upcoming).toHaveLength(0);

        const reset = buildStatsView([
            m({matchCode: "GF", round: "grand_final", homeSets: 1, awaySets: 3}),
            m({matchCode: "BR", round: "bracket_reset", status: "scheduled"}),
        ]);
        expect(reset.totalCount).toBe(2);
    });

    it("titles a single-elimination bracket without an upper/lower split", () => {
        const view = buildStatsView([
            m({matchCode: "SF", round: "semifinal"}),
            m({matchCode: "F", round: "final"}),
        ]);
        expect(view.all.map(s => s.label)).toEqual(["Bracket", "Finals"]);
    });

    it("leaves sections with nothing pending out of the pending tab", () => {
        const view = buildStatsView([
            m({matchCode: "Q", synced: true, configId: "c"}),
            m({matchCode: "L", round: "losers_round_1"}),
        ]);
        expect(view.pending.map(s => s.key)).toEqual(["lower"]);
    });
});
