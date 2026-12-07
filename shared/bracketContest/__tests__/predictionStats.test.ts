import {describe, expect, it} from "vitest";
import {templates} from "@/server/domains/playoff/helpers/playoffTemplates";
import {fillAll, graphOf} from "./fixtures";
import {buildPickGraph, type GraphBracket, type PickGraph, type Picks, prunePicks} from "../pickGraph";
import {buildScoringModel} from "../scoring";
import {averageFinish, buildPredictionStats, placementGroups} from "../predictionStats";

const DOUBLE_12 = ["1st", "2nd", "3rd", "4th", "5th-6th", "7th-8th", "9th-12th"];

const seedOf = (team: string) => Number(team.slice(1));
const chalk = (_id: string, home: string, away: string) => (seedOf(home) < seedOf(away) ? home : away);
const upsets = (_id: string, home: string, away: string) => (seedOf(home) < seedOf(away) ? away : home);

function node(id: string, round: string, finals: boolean, seeds: [number, number] | null = null): GraphBracket {
    return {
        id, match_id: `m-${id}`, round, playoff_group: "upper", seed_home: seeds?.[0] ?? null, seed_away: seeds?.[1] ?? null,
        next_bracket_id: finals ? null : "F",
        winner_position: finals ? null : id === "S1" ? "home" : "away",
        loser_next_bracket_id: finals ? null : "T",
        loser_position: finals ? null : id === "S1" ? "home" : "away",
    };
}

function fourTeams(): PickGraph {
    return buildPickGraph(
        [
            node("S1", "semifinal", false, [1, 4]),
            node("S2", "semifinal", false, [2, 3]),
            node("F", "final", true),
            node("T", "third_place", true),
        ],
        [
            {id: "m-S1", match_code: "S1", home_team_id: "A", away_team_id: "D"},
            {id: "m-S2", match_code: "S2", home_team_id: "B", away_team_id: "C"},
        ],
    );
}

function finishing(first: string, second: string, third: string): Picks {
    const top = [first, second];
    return {
        S1: top.find((team) => team === "A" || team === "D")!,
        S2: top.find((team) => team === "B" || team === "C")!,
        F: first,
        T: third,
    };
}

const times = (n: number, picks: Picks) => Array.from({length: n}, () => picks);

const fourTeamEntries: Picks[] = [
    ...times(7, finishing("A", "B", "C")),
    ...times(1, finishing("A", "C", "B")),
    ...times(7, finishing("B", "A", "C")),
    ...times(1, finishing("C", "A", "B")),
    ...times(4, finishing("D", "C", "A")),
];

function fourTeamStats(entries: Picks[] = fourTeamEntries) {
    const graph = fourTeams();
    return buildPredictionStats(buildScoringModel(graph), graph, entries);
}

const placed = (stats: ReturnType<typeof fourTeamStats>) => stats.byPlacement.map((p) => p.teams.map((t) => [t.teamId, t.count]));
const totalPlaced = (stats: ReturnType<typeof fourTeamStats>) =>
    stats.byPlacement.reduce((sum, p) => sum + p.teams.reduce((inner, t) => inner + t.count, 0), 0);

describe("placementGroups", () => {
    const table: [keyof typeof templates, string[]][] = [
        ["12q-lb", DOUBLE_12],
        ["12q-lb-SA-S2", DOUBLE_12],
        ["16q-lb", [...DOUBLE_12, "13th-16th"]],
        ["12q-8pi-lb", [...DOUBLE_12, "13th-16th", "17th-20th"]],
        ["16q", ["1st", "2nd", "3rd", "4th", "5th-8th", "9th-16th"]],
        ["12q-8pi", ["1st", "2nd", "3rd", "4th", "5th-8th", "9th-16th", "17th-20th"]],
        ["28q", ["1st", "2nd", "3rd", "4th", "5th-8th", "9th-16th", "17th-28th"]],
    ];

    it.each(table)("%s labels every group best first", (key, labels) => {
        expect(placementGroups(buildScoringModel(graphOf(key))).map((g) => g.label)).toEqual(labels);
    });
});

describe("buildPredictionStats", () => {
    it("returns groups and placements only", () => {
        expect(Object.keys(fourTeamStats()).sort()).toEqual(["byPlacement", "groups"]);
    });

    it.each(Object.keys(templates) as (keyof typeof templates)[])("%s: complete entries fill every group", (key) => {
        const graph = graphOf(key);
        const entries = [fillAll(graph, chalk), fillAll(graph, upsets), fillAll(graph, chalk)];
        const model = buildScoringModel(graph);
        const stats = buildPredictionStats(model, graph, entries);

        expect(totalPlaced(stats)).toBe(entries.length * model.entryTeams.length);
        for (const group of stats.groups) {
            const placement = stats.byPlacement.find((p) => p.groupKey === group.key)!;
            expect(placement.teams.reduce((sum, t) => sum + t.count, 0)).toBe(entries.length * group.size);
        }
    });

    it("leaves out the teams a pruned entry no longer places", () => {
        const graph = graphOf("16q-lb");
        const model = buildScoringModel(graph);
        const full = fillAll(graph, chalk);
        const first = graph.order[0];
        const rest = Object.fromEntries(Object.entries(full).filter(([id]) => id !== first));
        const stats = buildPredictionStats(model, graph, [prunePicks(graph, rest).picks]);

        expect(totalPlaced(stats)).toBeLessThan(model.entryTeams.length);
        for (const placement of stats.byPlacement) {
            for (const team of placement.teams) expect(team.count).toBe(1);
        }
    });

    it("lists every non-zero team per placement, so a team that never leads still shows", () => {
        expect(placed(fourTeamStats())).toEqual([
            [["A", 8], ["B", 7], ["D", 4], ["C", 1]],
            [["A", 8], ["B", 7], ["C", 5]],
            [["C", 14], ["A", 4], ["B", 2]],
            [["D", 16], ["B", 4]],
        ]);
    });

    it("breaks equal counts in a placement by average finish before seed", () => {
        const stats = fourTeamStats([finishing("A", "C", "B"), finishing("B", "D", "C")]);
        expect(stats.byPlacement[0].teams.map((t) => t.teamId)).toEqual(["B", "A"]);
    });

    it("breaks equal counts and equal average finishes by seed", () => {
        const stats = fourTeamStats([finishing("C", "A", "B"), finishing("B", "A", "C")]);
        expect(stats.byPlacement[0].teams.map((t) => t.teamId)).toEqual(["B", "C"]);
    });

    it("drops teams no entry places, and empties groups nobody filled", () => {
        expect(placed(fourTeamStats([{S1: "A"}]))).toEqual([[], [], [], []]);
        expect(placed(fourTeamStats([{S1: "D", S2: "C", F: "C"}]))).toEqual([[["C", 1]], [["D", 1]], [], []]);
    });
});

describe("averageFinish", () => {
    const groups = placementGroups(buildScoringModel(graphOf("12q-lb")));
    const key = (label: string) => groups.find((g) => g.label === label)!.key;

    it("uses the midpoint of a range group", () => {
        expect(averageFinish(groups, {[key("5th-6th")]: 2})).toBe(5.5);
        expect(averageFinish(groups, {[key("1st")]: 1, [key("9th-12th")]: 1})).toBe(5.75);
    });

    it("is null when nothing places the team", () => {
        expect(averageFinish(groups, {})).toBeNull();
    });
});
