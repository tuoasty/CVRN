import {describe, expect, it} from "vitest";
import type {DBClient} from "@/shared/types/db";
import {findPublishedBracketContests, rpcBracketContestEntrants} from "../bracketContests.repo";

function stubClient(total: number) {
    const ranges: [number, number][] = [];
    const rows = Array.from({length: total}, (_, i) => ({
        id: `e${String(i).padStart(5, "0")}`,
        bracket_contest_picks: [{playoff_bracket_id: "b1", team_id: `t${i}`}],
    }));
    const client = {
        from: () => {
            let range: [number, number] = [0, total];
            const builder = {
                select: () => builder,
                eq: () => builder,
                order: () => builder,
                range: (from: number, to: number) => {
                    range = [from, to];
                    ranges.push(range);
                    return builder;
                },
                then(resolve: (value: {data: unknown[]; error: null}) => unknown) {
                    return Promise.resolve({data: rows.slice(range[0], range[1] + 1), error: null}).then(resolve);
                },
            };
            return builder;
        },
    } as unknown as DBClient;
    return {client, ranges};
}

describe("findPublishedBracketContests", () => {
    it("reads 2500 entries in three pages", async () => {
        const {client, ranges} = stubClient(2500);

        const result = await findPublishedBracketContests(client, "s1");

        expect(ranges).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value).toHaveLength(2500);
        expect(new Set(result.value.map((e) => e.id)).size).toBe(2500);
        expect(result.value[2499].picks).toEqual({b1: "t2499"});
    });

    it("reads one extra empty page when the count is an exact multiple", async () => {
        const {client, ranges} = stubClient(1000);

        const result = await findPublishedBracketContests(client, "s1");

        expect(ranges).toHaveLength(2);
        expect(result.ok && result.value).toHaveLength(1000);
    });
});

describe("rpcBracketContestEntrants", () => {
    it("reads past the row cap", async () => {
        const rows = Array.from({length: 1200}, (_, i) => ({entry_id: `e${i}`, display_name: "n"}));
        const client = {
            rpc: () => ({
                order: () => ({
                    range: (from: number, to: number) => Promise.resolve({data: rows.slice(from, to + 1), error: null}),
                }),
            }),
        } as unknown as DBClient;

        const result = await rpcBracketContestEntrants(client, "s1");

        expect(result.ok && result.value).toHaveLength(1200);
    });
});
