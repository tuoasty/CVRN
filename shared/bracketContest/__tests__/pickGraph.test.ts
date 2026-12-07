import {describe, expect, it} from "vitest";
import {templates} from "@/server/domains/playoff/helpers/playoffTemplates";
import {fillAll, fromTemplate, graphOf} from "./fixtures";
import {
    applyClick,
    buildPickGraph,
    entrySeeds,
    isResetNeeded,
    requiredNodeIds,
    resolveSlots,
    validatePicks,
} from "../pickGraph";

const homeAlways = (_id: string, home: string) => home;

describe("buildPickGraph", () => {
    it("takes only entry slots from match rows, never real results", () => {
        const {brackets, matches} = fromTemplate(templates["16q-lb"]);
        const played = matches.map((m) => (m.match_code === "QF1" ? {...m, home_team_id: "t1", away_team_id: "t8"} : m));
        const graph = buildPickGraph(brackets, played);
        const slots = resolveSlots(graph, {});
        expect(slots.get("QF1")).toEqual({home: null, away: null});
        expect(slots.get("W1")).toEqual({home: "t1", away: "t16"});
    });

    it("orders every node after the nodes that feed it", () => {
        const graph = graphOf("16q-lb");
        const position = new Map(graph.order.map((id, i) => [id, i]));
        expect(graph.order).toHaveLength(graph.nodes.size);
        for (const node of graph.nodes.values()) {
            for (const slot of [node.home, node.away]) {
                if (slot.kind === "feed") expect(position.get(slot.from)!).toBeLessThan(position.get(node.id)!);
            }
        }
    });

    it("maps entry teams to their seeds", () => {
        const seeds = entrySeeds(graphOf("16q-lb"));
        expect(seeds.get("t1")).toBe(1);
        expect(seeds.get("t16")).toBe(16);
    });
});

describe("applyClick", () => {
    const graph = graphOf("16q-lb");

    it("picks a team in a match with both slots resolved", () => {
        const result = applyClick(graph, {}, "W1", "t1");
        expect(result).toEqual({kind: "applied", picks: {W1: "t1"}});
        const slots = resolveSlots(graph, {W1: "t1"});
        expect(slots.get("QF1")?.home).toBe("t1");
        expect(slots.get("LB1")?.home).toBe("t16");
    });

    it("undoes when the picked team is clicked again", () => {
        expect(applyClick(graph, {W1: "t1"}, "W1", "t1")).toEqual({kind: "applied", picks: {}});
    });

    it("swaps when the other team is clicked", () => {
        expect(applyClick(graph, {W1: "t1"}, "W1", "t16")).toEqual({kind: "applied", picks: {W1: "t16"}});
    });

    it("ignores a match with an unresolved slot", () => {
        expect(applyClick(graph, {W1: "t1"}, "QF1", "t1")).toEqual({kind: "ignored"});
    });

    it("ignores a team that is not in the match", () => {
        expect(applyClick(graph, {}, "W1", "t8")).toEqual({kind: "ignored"});
    });

    it("applies a swap that leaves every later pick possible", () => {
        const picks = {W1: "t1", W2: "t8", QF1: "t1"};
        expect(applyClick(graph, picks, "W2", "t9")).toEqual({kind: "applied", picks: {W1: "t1", W2: "t9", QF1: "t1"}});
    });

    it("asks to confirm when later picks become impossible, dropping only those", () => {
        const picks = {W1: "t1", W2: "t8", QF1: "t1", LB1: "t16"};
        const result = applyClick(graph, picks, "W1", "t16");
        expect(result.kind).toBe("confirm");
        if (result.kind !== "confirm") return;
        expect(result.dropped.sort()).toEqual(["LB1", "QF1"]);
        expect(result.picks).toEqual({W1: "t16", W2: "t8"});
    });

    it("asks to confirm an undo whose winner was picked further", () => {
        const result = applyClick(graph, {W1: "t1", W2: "t8", QF1: "t1"}, "W1", "t1");
        expect(result).toEqual({kind: "confirm", picks: {W2: "t8"}, dropped: ["QF1"]});
    });
});

describe("bracket reset", () => {
    const graph = graphOf("16q-lb");

    it("is not needed when the upper bracket team wins the grand final", () => {
        const picks = fillAll(graph, homeAlways);
        expect(isResetNeeded(graph, picks)).toBe(false);
        expect(picks.BR).toBeUndefined();
        expect(validatePicks(graph, picks, {complete: true})).toEqual([]);
    });

    it("is required when the lower bracket team wins the grand final", () => {
        const picks = fillAll(graph, (id, home, away) => (id === "GF" ? away : home));
        expect(isResetNeeded(graph, picks)).toBe(true);
        expect(picks.BR).toBeDefined();
        const withoutReset: Record<string, string> = {...picks};
        delete withoutReset.BR;
        expect(validatePicks(graph, withoutReset, {complete: true})).toEqual([{bracketId: "BR", reason: "missing"}]);
        expect(validatePicks(graph, picks, {complete: true})).toEqual([]);
    });

    it("refuses a reset pick when the reset is not needed", () => {
        const picks = fillAll(graph, homeAlways);
        const issues = validatePicks(graph, {...picks, BR: picks.GF}, {complete: true});
        expect(issues).toEqual([{bracketId: "BR", reason: "unresolved"}]);
    });

    it("drops the reset pick when the grand final moves to the upper team", () => {
        const picks = fillAll(graph, (id, home, away) => (id === "GF" ? away : home));
        const gfHome = resolveSlots(graph, picks).get("GF")!.home!;
        const result = applyClick(graph, picks, "GF", gfHome);
        expect(result.kind).toBe("confirm");
        if (result.kind === "confirm") expect(result.dropped).toEqual(["BR"]);
    });
});

describe("validatePicks", () => {
    it("accepts a partial draft and flags what is missing only when complete", () => {
        const graph = graphOf("16q-lb");
        const picks = {W1: "t1", W2: "t9"};
        expect(validatePicks(graph, picks, {complete: false})).toEqual([]);
        expect(validatePicks(graph, picks, {complete: true}).every((i) => i.reason === "missing")).toBe(true);
    });

    it("flags an unknown bracket and an impossible pick", () => {
        const graph = graphOf("16q-lb");
        expect(validatePicks(graph, {nope: "t1"}, {complete: false})).toEqual([{bracketId: "nope", reason: "unknown_bracket"}]);
        expect(validatePicks(graph, {W1: "t8"}, {complete: false})).toEqual([{bracketId: "W1", reason: "not_in_match"}]);
        expect(validatePicks(graph, {QF1: "t1"}, {complete: false})).toEqual([{bracketId: "QF1", reason: "unresolved"}]);
    });

    it("completes a single elimination bracket with a third place match", () => {
        const graph = graphOf("16q");
        const picks = fillAll(graph, homeAlways);
        expect(requiredNodeIds(graph, picks)).toHaveLength(graph.nodes.size);
        expect(Object.keys(picks)).toHaveLength(graph.nodes.size);
        expect(validatePicks(graph, picks, {complete: true})).toEqual([]);
    });

    it("completes a play-in double elimination bracket", () => {
        const graph = graphOf("12q-8pi-lb");
        const picks = fillAll(graph, (_id, _home, away) => away);
        expect(validatePicks(graph, picks, {complete: true})).toEqual([]);
    });
});
