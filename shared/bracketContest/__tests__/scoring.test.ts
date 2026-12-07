import {describe, expect, it} from "vitest";
import {templates} from "@/server/domains/playoff/helpers/playoffTemplates";
import {fillAll, graphOf} from "./fixtures";
import {type PickGraph, type Picks, prunePicks, resolveSlots} from "../pickGraph";
import {buildActualState, buildScoringModel, rankEntries, type ResultMatch, scoreEntry} from "../scoring";

const seedOf = (team: string) => Number(team.slice(1));
const chalk = (_id: string, home: string, away: string) => (seedOf(home) < seedOf(away) ? home : away);

function play(graph: PickGraph, truth: Picks, played: (id: string) => boolean = () => true): ResultMatch[] {
    const slots = resolveSlots(graph, truth);
    const isPlayed = (id: string) => id in truth && played(id);
    return [...graph.nodes.values()].map((node) => {
        const resolved = slots.get(node.id)!;
        const known = (side: "home" | "away") => {
            const source = node[side];
            if (source.kind === "entry") return source.teamId;
            return isPlayed(source.from) ? resolved[side] : null;
        };
        const home = known("home");
        const away = known("away");
        const done = isPlayed(node.id) && !!home && !!away;
        const homeWon = truth[node.id] === home;
        return {
            id: node.matchId,
            status: done ? "completed" : "pending",
            home_team_id: home,
            away_team_id: away,
            home_sets_won: done ? (homeWon ? 2 : 0) : null,
            away_sets_won: done ? (homeWon ? 0 : 2) : null,
        };
    });
}

function setup(key: keyof typeof templates) {
    const graph = graphOf(key);
    return {graph, model: buildScoringModel(graph)};
}

function nodeIn(graph: PickGraph, round: string, index = 0): string {
    return [...graph.nodes.values()].filter((n) => n.round === round)[index].id;
}

describe("buildScoringModel", () => {
    const table: [keyof typeof templates, number, number, number][] = [
        ["16q-lb", 2400, 76, 3008],
        ["12q-lb", 1920, 68, 2396],
        ["12q-lb-SA-S2", 1920, 68, 2396],
        ["12q-8pi-lb", 2640, 72, 3288],
        ["16q", 720, 32, 912],
        ["12q-8pi", 960, 32, 1184],
        ["28q", 960, 24, 1128],
    ];

    it.each(table)("%s: advancement %i, band total %i, max %i, whole values", (key, advancement, bandTotal, max) => {
        const {model} = setup(key);
        expect(model.advancementMax).toBe(advancement);
        expect(model.bandTotal).toBe(bandTotal);
        expect(model.max).toBe(max);
        const values = [...model.upperStages, ...model.aliveStages, ...model.bands].map((s) => s.value);
        expect(values.every(Number.isInteger)).toBe(true);
        expect(model.bands.reduce((sum, b) => sum + b.size, 0)).toBe(model.entryTeams.length);
    });

    it("scores lower rounds as alive stages and every upper round except the finals as upper stages", () => {
        const {model} = setup("16q-lb");
        expect(model.upperStages.map((s) => s.size)).toEqual([8, 4, 2, 1]);
        expect(model.aliveStages.map((s) => s.size)).toEqual([12, 8, 6, 4, 3, 2]);
    });

    it("has no alive stages in single elimination", () => {
        expect(setup("16q").model.aliveStages).toEqual([]);
        expect(setup("12q-8pi").model.upperStages.map((s) => s.round)).toEqual(["play_in", "round_of_16", "quarterfinal", "semifinal"]);
    });
});

describe("scoreEntry", () => {
    it.each(Object.keys(templates) as (keyof typeof templates)[])("%s: a perfect bracket scores the max and every node correct", (key) => {
        const {graph, model} = setup(key);
        const truth = fillAll(graph, chalk);
        const score = scoreEntry(model, graph, buildActualState(model, graph, play(graph, truth)), truth);
        expect(score.points).toBe(model.max);
        expect(score.correct).toBe(score.total);
    });

    it("P1/P3: a played upper match scores its winner, who is also safe from LB1, before the rest of the round", () => {
        const {graph, model} = setup("16q-lb");
        const truth = fillAll(graph, chalk);
        const first = nodeIn(graph, "round_of_16");
        const actual = buildActualState(model, graph, play(graph, truth, (id) => id === first));
        const score = scoreEntry(model, graph, actual, truth);
        expect(score.upperPoints).toBe(30);
        expect(score.alivePoints).toBe(20);
        expect(score.points).toBe(50);
    });

    it("P3/P4: survival lands for teams that can no longer drop into a round, and waits for the rest", () => {
        const {graph, model} = setup("16q-lb");
        const truth = fillAll(graph, chalk);
        const played = new Set([...graph.nodes.values()].filter((n) => n.round === "round_of_16" || n.round === "quarterfinal").map((n) => n.id));
        const actual = buildActualState(model, graph, play(graph, truth, (id) => played.has(id)));
        expect(actual.aliveCertain.get("losers_round_1")!.size).toBe(8);
        expect(actual.aliveCertain.get("losers_round_2")!.size).toBe(4);
        expect(actual.aliveCertain.get("losers_round_3")!.size).toBe(4);
        expect(actual.aliveCertain.get("losers_quarterfinal")!.size).toBe(0);
        const score = scoreEntry(model, graph, actual, truth);
        expect(score.upperPoints).toBe(8 * 30 + 4 * 60);
        expect(score.alivePoints).toBe(8 * 20 + 4 * 30 + 4 * 40);
        expect(score.placementPoints).toBe(0);
    });

    it("P8: a pruned pick scores nothing for the teams it no longer places", () => {
        const {graph, model} = setup("16q-lb");
        const truth = fillAll(graph, chalk);
        const r16 = nodeIn(graph, "round_of_16");
        const actual = buildActualState(model, graph, play(graph, truth, (id) => graph.nodes.get(id)!.round === "round_of_16"));
        const rest = Object.fromEntries(Object.entries(truth).filter(([id]) => id !== r16));
        const pruned = prunePicks(graph, rest).picks;

        expect(scoreEntry(model, graph, actual, truth).alivePoints).toBe(8 * 20);
        expect(scoreEntry(model, graph, actual, pruned).alivePoints).toBe(7 * 20);
    });

    it("P5: placement lands as soon as a team is eliminated", () => {
        const {graph, model} = setup("16q-lb");
        const truth = fillAll(graph, chalk);
        const lb1 = nodeIn(graph, "losers_round_1");
        const actual = buildActualState(model, graph, play(graph, truth, (id) => graph.nodes.get(id)!.round === "round_of_16" || id === lb1));
        expect(scoreEntry(model, graph, actual, truth).placementPoints).toBe(19);
    });

    it("P6: the same final winner scores the same points with or without the reset", () => {
        const {graph, model} = setup("16q-lb");
        const gf = nodeIn(graph, "grand_final");
        const reset = nodeIn(graph, "bracket_reset");
        const base = fillAll(graph, chalk);
        const upper = resolveSlots(graph, base).get(gf)!.home!;
        const lower = resolveSlots(graph, base).get(gf)!.away!;
        const truth = {...base, [gf]: lower, [reset]: upper};
        const actual = buildActualState(model, graph, play(graph, truth));

        const direct = {...base, [gf]: upper};
        const viaReset = truth;
        const directScore = scoreEntry(model, graph, actual, direct);
        const resetScore = scoreEntry(model, graph, actual, viaReset);

        expect(directScore.points).toBe(resetScore.points);
        expect(resetScore.correct).toBe(resetScore.total);
        expect(directScore.grades.get(gf)).toMatchObject({grade: "incorrect", reason: "lost_to"});
        expect(directScore.grades.get(reset)).toMatchObject({grade: "incorrect", reason: "reset_played"});
    });
});

describe("grades", () => {
    it("C4: a pick turns incorrect before its match when the team is already out", () => {
        const {graph, model} = setup("16q-lb");
        const truth = fillAll(graph, chalk);
        const r16 = nodeIn(graph, "round_of_16");
        const {home, away} = resolveSlots(graph, truth).get(r16)!;
        const favourite = truth[r16];
        const underdog = favourite === home ? away! : home!;
        const entry = fillAll(graph, (id, h, a) => (h === underdog || a === underdog ? underdog : chalk(id, h, a)));
        const actual = buildActualState(model, graph, play(graph, truth, (id) => id === r16));
        const qf = [...graph.nodes.values()].find((n) => n.round === "quarterfinal" && entry[n.id] === underdog)!.id;

        const score = scoreEntry(model, graph, actual, entry);
        expect(score.grades.get(r16)).toMatchObject({grade: "incorrect", reason: "lost_to", winner: favourite});
        expect(score.grades.get(qf)).toMatchObject({grade: "incorrect", reason: "cant_reach"});
        expect(score.correct).toBe(0);
        expect(score.incorrect).toBeGreaterThan(1);
    });

    it("C3: an unplayed pick that can still happen is pending", () => {
        const {graph, model} = setup("16q-lb");
        const truth = fillAll(graph, chalk);
        const score = scoreEntry(model, graph, buildActualState(model, graph, play(graph, truth, () => false)), truth);
        expect(score.pending).toBe(score.total);
        expect(score.points).toBe(0);
    });

    it("C5/C6: no reset played", () => {
        const {graph, model} = setup("16q-lb");
        const gf = nodeIn(graph, "grand_final");
        const reset = nodeIn(graph, "bracket_reset");
        const truth = fillAll(graph, chalk);
        const actual = buildActualState(model, graph, play(graph, truth));
        const lower = resolveSlots(graph, truth).get(gf)!.away!;
        const upper = resolveSlots(graph, truth).get(gf)!.home!;

        expect(scoreEntry(model, graph, actual, truth).grades.get(reset)).toMatchObject({grade: "correct", reason: "no_reset_as_picked"});
        const predictedReset = {...truth, [gf]: lower, [reset]: upper};
        expect(scoreEntry(model, graph, actual, predictedReset).grades.get(reset)).toMatchObject({grade: "incorrect", reason: "no_reset_played"});
    });

    it("C9: before the Grand Final, a no-reset prediction is pending", () => {
        const {graph, model} = setup("16q-lb");
        const gf = nodeIn(graph, "grand_final");
        const reset = nodeIn(graph, "bracket_reset");
        const truth = fillAll(graph, chalk);
        const actual = buildActualState(model, graph, play(graph, truth, (id) => id !== gf && id !== reset));
        expect(scoreEntry(model, graph, actual, truth).grades.get(reset)).toMatchObject({grade: "pending"});
    });
});

describe("rankEntries", () => {
    it("shares ranks on ties and sorts ties by name", () => {
        const ranked = rankEntries([
            {name: "b", points: 10},
            {name: "a", points: 10},
            {name: "c", points: 30},
            {name: "d", points: 5},
        ], (e) => e.name);
        expect(ranked.map((r) => [r.name, r.rank, r.ahead])).toEqual([
            ["c", 1, 0],
            ["a", 2, 1],
            ["b", 2, 1],
            ["d", 4, 3],
        ]);
    });
});
