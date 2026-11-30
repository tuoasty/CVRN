import type {PlayoffTemplate, PlayoffTeamSlot} from "@/server/domains/playoff/types";
import type {PlayoffRound} from "@/server/domains/playoff/types/schemas";
import {ROUND_LABEL_LONG} from "@/app/utils/playoffRounds";

export type SeedEntrySlot =
    | {kind: "seed"; seed: number}
    | {kind: "feeder"; label: string};

export type SeedEntryMatch = {code: string; slots: [SeedEntrySlot, SeedEntrySlot]};

export type SeedEntryRound = {key: string; label: string; matches: SeedEntryMatch[]};

function toEntrySlot(slot: PlayoffTeamSlot): SeedEntrySlot {
    if (slot.type === "seed") return {kind: "seed", seed: slot.value};
    return {kind: "feeder", label: `${slot.result === "winner" ? "Winner" : "Loser"} of ${slot.code}`};
}

export function seedEntryRounds(template: PlayoffTemplate): SeedEntryRound[] {
    const tracks = [
        {group: "upper", rounds: template.upper},
        {group: "lower", rounds: template.lower},
    ] as const;

    return tracks.flatMap(({group, rounds}) =>
        rounds.flatMap((round) => {
            const matches = round.matches
                .filter((m) => m.home.type === "seed" || m.away.type === "seed")
                .map((m): SeedEntryMatch => ({code: m.code, slots: [toEntrySlot(m.home), toEntrySlot(m.away)]}));
            if (matches.length === 0) return [];
            const label = ROUND_LABEL_LONG[round.round as PlayoffRound] ?? round.round;
            return [{key: `${group}:${round.round}`, label, matches}];
        }),
    );
}
