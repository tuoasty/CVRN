import {describe, expect, it} from "vitest";
import type {DBClient} from "@/shared/types/db";
import {findPlayoffMatchesBySeason} from "../matches.repo";

function stubClient(rows: Record<string, unknown>[]) {
    const builder = {
        select: () => builder,
        eq: () => builder,
        order: () => builder,
        then(resolve: (value: {data: unknown; error: null}) => unknown) {
            return Promise.resolve({data: rows, error: null}).then(resolve);
        },
    };
    return {from: () => builder} as unknown as DBClient;
}

const base = {
    home_team_id: null,
    away_team_id: null,
    match_code: "QF1",
    scheduled_at: null,
    status: "pending",
    home_sets_won: null,
    away_sets_won: null,
    is_forfeit: false,
};

describe("findPlayoffMatchesBySeason", () => {
    it("reads the one-to-one bracket embed that PostgREST returns as an object", async () => {
        const result = await findPlayoffMatchesBySeason(stubClient([
            {...base, id: "a", playoff_brackets: {round: "quarterfinal", display_order: 9}},
        ]), "s");

        expect(result.ok && result.value[0].playoff_bracket).toEqual({round: "quarterfinal", display_order: 9});
    });

    it("still reads an array embed and a missing bracket", async () => {
        const result = await findPlayoffMatchesBySeason(stubClient([
            {...base, id: "a", playoff_brackets: [{round: "semifinal", display_order: 13}]},
            {...base, id: "b", playoff_brackets: null},
        ]), "s");

        expect(result.ok && result.value.map(r => r.playoff_bracket)).toEqual([{round: "semifinal", display_order: 13}, null]);
    });
});
