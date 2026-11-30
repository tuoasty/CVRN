import {describe, expect, it} from "vitest";
import {templates} from "@/server/domains/playoff/helpers/playoffTemplates";
import {seedEntryRounds} from "../seedEntryRounds";

describe("seedEntryRounds", () => {
    it.each(Object.entries(templates))("%s shows every seed exactly once", (_key, template) => {
        const seeds = seedEntryRounds(template)
            .flatMap((r) => r.matches)
            .flatMap((m) => m.slots)
            .flatMap((s) => (s.kind === "seed" ? [s.seed] : []))
            .sort((a, b) => a - b);
        expect(seeds).toEqual(Array.from({length: template.teams}, (_, i) => i + 1));
    });

    it("groups the play-in template by entry round with feeder labels", () => {
        const rounds = seedEntryRounds(templates["12q-8pi-lb"]);
        expect(rounds.map((r) => r.label)).toEqual(["Play-in", "Round of 16"]);
        const w1 = rounds[1].matches.find((m) => m.code === "W1");
        expect(w1?.slots).toEqual([{kind: "seed", seed: 1}, {kind: "feeder", label: "Winner of P1"}]);
    });

    it("includes lower-bracket entry rounds", () => {
        const rounds = seedEntryRounds(templates["12q-lb"]);
        expect(rounds.map((r) => r.key)).toEqual(["upper:quarterfinal", "lower:losers_round_1"]);
    });
});
