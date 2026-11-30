import {describe, expect, it} from "vitest";
import {templates} from "../playoffTemplates";
import type {PlayoffTemplate} from "../../types";

function seedValues(template: PlayoffTemplate): number[] {
    return [...template.upper, ...template.lower]
        .flatMap((round) => round.matches)
        .flatMap((match) => [match.home, match.away])
        .flatMap((slot) => (slot.type === "seed" ? [slot.value] : []));
}

describe("playoff templates", () => {
    it.each(Object.entries(templates))("%s uses seeds 1 to teams exactly once", (_key, template) => {
        const seeds = seedValues(template).sort((a, b) => a - b);
        expect(seeds).toEqual(Array.from({length: template.teams}, (_, i) => i + 1));
    });
});
